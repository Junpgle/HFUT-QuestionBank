export const MAX_UPLOAD_FILE_BYTES = 5 * 1024 * 1024;

const DEFAULT_MAX_ENTRIES = 500;
const DEFAULT_MAX_UNCOMPRESSED_BYTES = 25 * 1024 * 1024;
const DEFAULT_MAX_ROWS = 50000;
const DEFAULT_MAX_COLS = 256;

const NAMED_ENTITIES = {
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
};

function decodeCodePoint(value, fallback) {
  if (!Number.isInteger(value) || value <= 0 || value > 0x10ffff) return fallback;
  if (value >= 0xd800 && value <= 0xdfff) return fallback;
  try {
    return String.fromCodePoint(value);
  } catch {
    return fallback;
  }
}

function decodeOoxmlEscapes(text) {
  return text.replace(/_x([0-9A-Fa-f]{4})_/g, (match, hex) => {
    const code = Number.parseInt(hex, 16);
    if (!code) return '';
    return decodeCodePoint(code, match);
  });
}

function decodeXmlEntities(raw) {
  if (!raw) return '';
  const decoded = String(raw)
    .replace(/&#x([0-9A-Fa-f]+);/g, (match, hex) => decodeCodePoint(Number.parseInt(hex, 16), match))
    .replace(/&#(\d+);/g, (match, dec) => decodeCodePoint(Number.parseInt(dec, 10), match))
    .replace(/&(lt|gt|quot|apos);/g, (_, name) => NAMED_ENTITIES[name])
    .replace(/&amp;/g, '&');
  return decodeOoxmlEscapes(decoded);
}

function getAttr(attrs, name) {
  if (!attrs) return '';
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = attrs.match(new RegExp(`(?:^|\\s)${escaped}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`));
  return match ? (match[1] ?? match[2] ?? '') : '';
}

function colLettersToIndex(letters) {
  let index = 0;
  for (let i = 0; i < letters.length; i += 1) {
    const code = letters.charCodeAt(i);
    if (code < 65 || code > 90) return -1;
    index = index * 26 + (code - 64);
  }
  return index - 1;
}

function normalizeZipPath(target, baseDir = 'xl/') {
  let cleaned = decodeXmlEntities(String(target || '')).replace(/\\/g, '/').trim();
  if (!cleaned) return '';
  const isAbsolute = cleaned.startsWith('/');
  if (isAbsolute) cleaned = cleaned.slice(1);
  const parts = (isAbsolute ? [] : baseDir.split('/')).concat(cleaned.split('/'));
  const resolved = [];
  for (const part of parts) {
    if (!part || part === '.') continue;
    if (part === '..') {
      if (!resolved.length) throw new Error('工作簿内部路径异常，已拒绝读取');
      resolved.pop();
      continue;
    }
    resolved.push(part);
  }
  return resolved.join('/');
}

function findZipEntry(zip, targetPath) {
  if (zip.files[targetPath]) return zip.files[targetPath];
  const lower = targetPath.toLowerCase();
  const matchedKey = Object.keys(zip.files).find((key) => key.toLowerCase() === lower);
  return matchedKey ? zip.files[matchedKey] : null;
}

function extractTextRuns(xmlFragment) {
  const withoutPhonetic = xmlFragment.replace(
    /<(?:[a-zA-Z0-9_-]+:)?rPh\b[^>]*>[\s\S]*?<\/(?:[a-zA-Z0-9_-]+:)?rPh>/g,
    ''
  );
  const parts = [];
  const tRegex = /<(?:[a-zA-Z0-9_-]+:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:[a-zA-Z0-9_-]+:)?t>/g;
  let match;
  while ((match = tRegex.exec(withoutPhonetic)) !== null) {
    parts.push(decodeXmlEntities(match[1]));
  }
  return parts.join('');
}

function extractValueTag(xmlFragment) {
  const match = xmlFragment.match(/<(?:[a-zA-Z0-9_-]+:)?v(?:\s[^>]*)?>([\s\S]*?)<\/(?:[a-zA-Z0-9_-]+:)?v>/);
  return match ? match[1] : null;
}

function parseSharedStrings(xml) {
  if (!xml) return [];
  const strings = [];
  const siRegex = /<(?:[a-zA-Z0-9_-]+:)?si\b[^>]*>([\s\S]*?)<\/(?:[a-zA-Z0-9_-]+:)?si>/g;
  let match;
  while ((match = siRegex.exec(xml)) !== null) {
    strings.push(extractTextRuns(match[1]));
  }
  return strings;
}

function resolveFirstSheetPath(workbookXml, relsXml) {
  if (!workbookXml || !relsXml) return 'xl/worksheets/sheet1.xml';
  const sheetMatch = workbookXml.match(/<(?:[a-zA-Z0-9_-]+:)?sheet\b([^>]*?)\/?>/);
  if (!sheetMatch) return 'xl/worksheets/sheet1.xml';
  const attrs = sheetMatch[1];
  const relId = getAttr(attrs, 'r:id') || getAttr(attrs, 'id');
  if (!relId) return 'xl/worksheets/sheet1.xml';

  const relRegex = /<(?:[a-zA-Z0-9_-]+:)?Relationship\b([^>]*?)\/?>/g;
  let match;
  while ((match = relRegex.exec(relsXml)) !== null) {
    const relAttrs = match[1];
    if (getAttr(relAttrs, 'Id') === relId) {
      const target = getAttr(relAttrs, 'Target');
      const normalized = normalizeZipPath(target, 'xl/');
      if (normalized) return normalized;
    }
  }
  return 'xl/worksheets/sheet1.xml';
}

function parseCellValue(cellType, body, sharedStrings) {
  if (cellType === 's') {
    const rawIndex = extractValueTag(body);
    if (rawIndex == null) return '';
    const idx = Number.parseInt(rawIndex.trim(), 10);
    return Number.isInteger(idx) && idx >= 0 && idx < sharedStrings.length ? sharedStrings[idx] : '';
  }
  if (cellType === 'inlineStr') {
    return extractTextRuns(body);
  }
  if (cellType === 'str' || cellType === 'e') {
    const raw = extractValueTag(body);
    return raw == null ? '' : decodeXmlEntities(raw);
  }
  if (cellType === 'b') {
    const raw = extractValueTag(body);
    return raw != null && raw.trim() === '1';
  }
  const raw = extractValueTag(body);
  if (raw == null || raw.trim() === '') return undefined;
  const decoded = decodeXmlEntities(raw).trim();
  const num = Number(decoded);
  return Number.isFinite(num) ? num : decoded;
}

function parseSheetRows(sheetXml, sharedStrings, { maxRows, maxCols }) {
  const rows = [];
  const rowRegex = /<(?:[a-zA-Z0-9_-]+:)?row\b[^>]*>([\s\S]*?)<\/(?:[a-zA-Z0-9_-]+:)?row>/g;
  const cellRegex = /<(?:[a-zA-Z0-9_-]+:)?c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:[a-zA-Z0-9_-]+:)?c>)/g;
  let rowMatch;

  while ((rowMatch = rowRegex.exec(sheetXml)) !== null) {
    if (rows.length >= maxRows) {
      throw new Error(`工作表行数超过上限（最多 ${maxRows} 行），请拆分后再导入`);
    }
    const rowBody = rowMatch[1];
    const rowValues = [];
    let nextCol = 0;
    let lastDefinedCol = -1;
    let cellMatch;
    cellRegex.lastIndex = 0;

    while ((cellMatch = cellRegex.exec(rowBody)) !== null) {
      const attrs = cellMatch[1] || '';
      const body = cellMatch[2];
      const ref = getAttr(attrs, 'r');
      let colIdx = nextCol;
      if (ref) {
        const letterMatch = ref.match(/^([A-Za-z]+)\d+$/);
        if (letterMatch) {
          const parsed = colLettersToIndex(letterMatch[1].toUpperCase());
          if (parsed >= 0) colIdx = parsed;
        }
      }
      nextCol = colIdx + 1;

      if (body === undefined || body === '') continue;
      const cellType = getAttr(attrs, 't');
      const value = parseCellValue(cellType, body, sharedStrings);
      if (value !== undefined) {
        if (colIdx >= maxCols) {
          throw new Error(`工作表列数超过上限（最多 ${maxCols} 列），请精简后再导入`);
        }
        rowValues[colIdx] = value;
        if (colIdx > lastDefinedCol) lastDefinedCol = colIdx;
      }
    }

    if (lastDefinedCol >= 0) {
      rows.push(Array.from({ length: lastDefinedCol + 1 }, (_, i) => rowValues[i]));
    }
  }
  return rows;
}

function toUint8Array(input) {
  if (input instanceof Uint8Array) return input;
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  if (ArrayBuffer.isView(input)) return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  throw new Error('不支持的文件数据格式');
}

export async function readXlsxRows(input, options = {}) {
  const maxBytes = options.maxBytes ?? MAX_UPLOAD_FILE_BYTES;
  const maxEntries = options.maxEntries ?? DEFAULT_MAX_ENTRIES;
  const maxUncompressedBytes = options.maxUncompressedBytes ?? DEFAULT_MAX_UNCOMPRESSED_BYTES;
  const maxRows = options.maxRows ?? DEFAULT_MAX_ROWS;
  const maxCols = options.maxCols ?? DEFAULT_MAX_COLS;

  const bytes = toUint8Array(input);
  if (bytes.byteLength > maxBytes) {
    throw new Error(`文件过大：${bytes.byteLength} 字节（最大允许 ${maxBytes} 字节）`);
  }
  if (bytes.byteLength >= 4 && bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0) {
    throw new Error('暂不支持旧版二进制 .xls 文件，请用 Excel 或 WPS 另存为 .xlsx 后再导入');
  }
  if (bytes.byteLength < 4 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
    throw new Error('文件不是有效的 .xlsx 工作簿');
  }

  const { default: JSZip } = await import('jszip');
  const zip = await JSZip.loadAsync(bytes);
  const entries = Object.values(zip.files);
  if (entries.length > maxEntries) {
    throw new Error(`工作簿内部文件数量过多（最多 ${maxEntries} 个），已拒绝读取`);
  }

  const decoder = new TextDecoder('utf-8');
  let totalUncompressed = 0;

  const readEntryText = async (path, required = false) => {
    const entry = findZipEntry(zip, path);
    if (!entry || entry.dir) {
      if (required) throw new Error(`工作簿缺少必要文件：${path}`);
      return '';
    }
    const declaredSize = entry._data?.uncompressedSize;
    if (typeof declaredSize === 'number' && declaredSize >= 0 && totalUncompressed + declaredSize > maxUncompressedBytes) {
      throw new Error('工作簿解压后体积超过安全上限，已拒绝读取');
    }
    const content = await entry.async('uint8array');
    totalUncompressed += content.byteLength;
    if (totalUncompressed > maxUncompressedBytes) {
      throw new Error('工作簿解压后体积超过安全上限，已拒绝读取');
    }
    return decoder.decode(content);
  };

  const workbookXml = await readEntryText('xl/workbook.xml', false);
  const relsXml = await readEntryText('xl/_rels/workbook.xml.rels', false);
  const firstSheetPath = resolveFirstSheetPath(workbookXml, relsXml);

  const sharedStringsXml = await readEntryText('xl/sharedStrings.xml', false);
  const sheetXml = await readEntryText(firstSheetPath, true);
  const sharedStrings = parseSharedStrings(sharedStringsXml);

  return parseSheetRows(sheetXml, sharedStrings, { maxRows, maxCols });
}
