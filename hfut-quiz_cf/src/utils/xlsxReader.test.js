import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { readXlsxRows } from './xlsxReader.js';

async function buildXlsx(files) {
  const zip = new JSZip();
  for (const [name, content] of Object.entries(files)) {
    zip.file(name, content);
  }
  return zip.generateAsync({ type: 'uint8array' });
}

test('解析 sharedStrings、富文本、拼音节点过滤、XML 实体、内联字符串、布尔值、数字与稀疏列', async () => {
  const bytes = await buildXlsx({
    'xl/workbook.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"
                xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
        <sheets>
          <sheet name="主表" sheetId="1" r:id="rId2"/>
        </sheets>
      </workbook>`,
    'xl/_rels/workbook.xml.rels': `<?xml version="1.0" encoding="UTF-8"?>
      <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
        <Relationship Id="rId2" Target="worksheets/sheet2.xml"/>
      </Relationships>`,
    'xl/sharedStrings.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
        <si><t>题干 &amp; &lt;说明&gt; &quot;A&quot;&#x20;_x000A_第二行</t></si>
        <si>
          <r><t>富文本</t></r>
          <r><t>内容</t></r>
          <rPh sb="0" eb="2"><t>fuwenben</t></rPh>
        </si>
        <si><t>尾列</t></si>
      </sst>`,
    'xl/worksheets/sheet2.xml': `<?xml version="1.0" encoding="UTF-8"?>
      <worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
        <sheetData>
          <row r="1">
            <c r="A1" t="s"><v>0</v></c>
            <c r="B1"/>
            <c r="C1" t="s"><v>1</v></c>
            <c r="D1" t="s"><v>2</v></c>
          </row>
          <row r="2">
            <c r="A2" t="inlineStr"><is><t>内联&apos;文本&apos;</t></is></c>
            <c r="B2" t="str"><f>A2</f><v>公式结果</v></c>
            <c r="C2" t="b"><v>1</v></c>
            <c r="D2"><v>42.5</v></c>
          </row>
          <row r="3">
            <c r="A3"><v>1</v></c>
            <c r="D3" t="b"><v>0</v></c>
          </row>
          <row r="4">
            <c r="A4"/>
          </row>
        </sheetData>
      </worksheet>`,
  });

  const rows = await readXlsxRows(bytes);
  assert.deepEqual(rows, [
    ['题干 & <说明> "A" \n第二行', undefined, '富文本内容', '尾列'],
    ["内联'文本'", '公式结果', true, 42.5],
    [1, undefined, undefined, false],
  ]);
});

test('拒绝旧版二进制 .xls、非 ZIP、超大文件、过多条目和解压炸弹', async () => {
  const xlsBytes = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
  await assert.rejects(() => readXlsxRows(xlsBytes), /暂不支持旧版二进制 \.xls/);

  const junkBytes = new Uint8Array([1, 2, 3, 4, 5]);
  await assert.rejects(() => readXlsxRows(junkBytes), /不是有效的 \.xlsx/);

  const validBytes = await buildXlsx({
    'xl/worksheets/sheet1.xml': '<worksheet><sheetData><row r="1"><c r="A1"><v>1</v></c></row></sheetData></worksheet>',
  });
  await assert.rejects(() => readXlsxRows(validBytes, { maxBytes: 10 }), /文件过大/);

  const manyEntries = {};
  for (let i = 0; i < 6; i += 1) manyEntries[`f${i}.txt`] = 'x';
  manyEntries['xl/worksheets/sheet1.xml'] = '<worksheet><sheetData/></worksheet>';
  const manyBytes = await buildXlsx(manyEntries);
  await assert.rejects(() => readXlsxRows(manyBytes, { maxEntries: 5 }), /文件数量过多/);

  const bombBytes = await buildXlsx({
    'xl/worksheets/sheet1.xml': `<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>${'A'.repeat(2000)}</t></is></c></row></sheetData></worksheet>`,
  });
  await assert.rejects(() => readXlsxRows(bombBytes, { maxUncompressedBytes: 500 }), /解压后体积超过安全上限/);
});

test('拒绝包含路径穿越的 worksheet Target', async () => {
  const bytes = await buildXlsx({
    'xl/workbook.xml': '<workbook><sheets><sheet name="S" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Id="rId1" Target="../../etc/passwd"/></Relationships>',
    'xl/worksheets/sheet1.xml': '<worksheet><sheetData/></worksheet>',
  });
  await assert.rejects(() => readXlsxRows(bytes), /路径异常/);
});
