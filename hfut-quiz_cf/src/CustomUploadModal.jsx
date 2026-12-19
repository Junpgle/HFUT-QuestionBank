import {useModalExit} from './utils/studyMotion';
import { useState, useRef } from 'react';
import { readCustomExtensionDraft } from './utils/extensionCustomImport.js';
import {
  UploadCloud, X, FileUp, AlertCircle, Loader2, ExternalLink, FileJson
} from 'lucide-react';
import {
  parseCustomJson,
  parseCustomExcel,
  extractDocxRawTextFallback,
  parseCustomDocxText,
  decodeLegacyDocBuffer,
} from './utils/customParser';

const buildPreview = (parsedBank) => {
    const all = Object.values(parsedBank).flat();
    const rows = all.slice(0, 10).map((q) => {
      let ans = '';
      if (q.type === 'judgment') ans = q.rawAnswer?.[0] === 0 ? '正确' : '错误';
      else if (q.type === 'fill' || q.type === 'big') ans = q.options?.[0] || '';
      else ans = (q.rawAnswer || []).map((i) => String.fromCharCode(65 + i)).join('');
      return { id: q.id, type: q.type, category: q.category, question: q.question, answer: ans };
    });
    return { rows, total: all.length, chapters: Object.keys(parsedBank).length };
  };

function prepareExtensionImport(fromExtension) {
  if (!fromExtension) return {draft:null,file:null,preview:null,error:''};
  const result=readCustomExtensionDraft();
  if(!result.draft) return {...result,file:null,preview:null};
  try {
    const {draft}=result;
    const parsed=parseCustomJson(draft.questions,'preview');
    const preview=buildPreview(parsed);
    if(preview.total!==draft.questions.length) throw Error('题量校验失败，请重新交接或使用 JSON 文件');
    const file=new File([JSON.stringify(draft.questions)],'Qbank Collector.json',{type:'application/json'});
    return {...result,file,preview};
  }catch(e){return {draft:null,file:null,preview:null,error:e.message};}
}

export default function CustomUploadModal({ show, onClose, onUploadComplete, existingCategories, fromExtension=false }) {
  const [extension] = useState(() => prepareExtensionImport(fromExtension));
  const [subjectName, setSubjectName] = useState(extension.draft?.name || '');
  const [shortName, setShortName] = useState('');
  const [category, setCategory] = useState('自建题库');
  const [icon, setIcon] = useState('📚');
  const [file, setFile] = useState(extension.file);
  const [previewRows, setPreviewRows] = useState(extension.preview?.rows || []);
  const [previewMeta, setPreviewMeta] = useState(extension.preview ? {total:extension.preview.total,chapters:extension.preview.chapters} : null);
  const [error, setError] = useState(extension.error);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const {panelRef,backdropRef,close}=useModalExit(show);
  const reset = () => {
    setSubjectName('');
    setShortName('');
    setCategory('自建题库');
    setIcon('📚');
    setFile(null);
    setPreviewRows([]);
    setPreviewMeta(null);
    setError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const parseFileToBank = async (targetFile, subjectId) => {
    const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
    if (targetFile.size > MAX_UPLOAD_BYTES) {
      throw new Error('题库文件过大（最大支持 5 MB），请拆分或压缩后再导入');
    }
    const fileName = targetFile.name.toLowerCase();
    if (fileName.endsWith('.json')) {
      const text = await targetFile.text();
      const jsonData = JSON.parse(text);
      return parseCustomJson(jsonData, subjectId);
    }
    if (fileName.endsWith('.xls')) {
      throw new Error('暂不支持旧版 .xls 文件，请用 Excel 或 WPS 另存为 .xlsx 后再导入');
    }
    if (fileName.endsWith('.xlsx')) {
      const [buf, { readXlsxRows }] = await Promise.all([
        targetFile.arrayBuffer(),
        import('./utils/xlsxReader.js'),
      ]);
      const raw = await readXlsxRows(buf, { maxBytes: MAX_UPLOAD_BYTES });
      return parseCustomExcel(raw, subjectId);
    }
    if (fileName.endsWith('.docx')) {
      const [buf, mammoth] = await Promise.all([
        targetFile.arrayBuffer(),
        import('mammoth/mammoth.browser'),
      ]);
      const result = await mammoth.extractRawText({ arrayBuffer: buf });
      let docText = String(result?.value || '').trim();
      if (!docText) {
        docText = await extractDocxRawTextFallback(buf);
      }
      return parseCustomDocxText(docText, subjectId);
    }
    if (fileName.endsWith('.doc')) {
      const buf = await targetFile.arrayBuffer();
      return parseCustomDocxText(decodeLegacyDocBuffer(buf), subjectId);
    }
    throw new Error('不支持的文件格式，请使用 JSON (.json)、Excel (.xlsx) 或 Word (.docx / .doc) 文件');
  };



  const handlePreview = async () => {
    if (!file) { setError('请先选择题库文件'); return; }
    setUploading(true);
    setError('');
    try {
      const parsedBank = await parseFileToBank(file, 'preview');
      const totalQ = Object.values(parsedBank).flat().length;
      if (totalQ === 0) throw new Error('未解析到有效题目，请检查文件内容格式');
      const { rows, total, chapters } = buildPreview(parsedBank);
      setPreviewRows(rows);
      setPreviewMeta({ total, chapters });
    } catch (err) {
      setPreviewRows([]);
      setPreviewMeta(null);
      setError(err.message || '预览失败');
    } finally {
      setUploading(false);
    }
  };

  const handleClose = () => {
    if (uploading) return;
    close(()=>{reset();onClose();},{shared:true});
  };

  const handleUpload = async () => {
    if (!file) { setError('请选择题库文件'); return; }
    if (!subjectName.trim()) { setError('请输入学科名称'); return; }

    setUploading(true);
    setError('');

    try {
      const subjectId = 'custom_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
      const parsedBank = await parseFileToBank(file, subjectId);

      const totalQ = Object.values(parsedBank).flat().length;
      if (totalQ === 0) throw new Error('未解析到有效题目，请检查文件内容格式');

      const chapterEntries = Object.entries(parsedBank);
      const numericBank = {};
      const lectures = [];
      chapterEntries.forEach(([catName, questions], idx) => {
        const chId = idx + 1;
        numericBank[chId] = questions.map((q) => ({ ...q, category: catName, lectureId: chId }));
        lectures.push({ id: chId, name: catName });
      });

      const displayName = subjectName.trim();
      await onUploadComplete({
        id: subjectId,
        name: displayName,
        shortName: shortName.trim() || displayName,
        icon,
        category: category.trim() || '自建题库',
        isCustom: true,
        lectures,
        questionCount: totalQ
      }, numericBank);

      reset();
      if (!fromExtension) onClose();
      setTimeout(() => alert('成功导入"' + displayName + '"，共 ' + totalQ + ' 道题目（' + lectures.length + ' 个章节）'), 100);
    } catch (err) {
      setError(err.message || '上传失败');
    } finally {
      setUploading(false);
    }
  };

  if (!show) return null;

  return (
    <div ref={backdropRef} style={{ viewTransitionName: 'modal-backdrop' }} className="qbank-modal-backdrop fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60" onClick={handleClose}>
      <div ref={panelRef} style={{ viewTransitionName: 'modal' }} className="qbank-modal-panel bg-white dark:bg-slate-900 w-full h-[100dvh] sm:h-auto sm:max-w-lg md:max-w-4xl sm:max-h-[90vh] overflow-y-auto rounded-none sm:rounded-card shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 p-5 sm:p-6 flex justify-between items-start z-10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 sm:w-12 sm:h-12 bg-blue-100 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center shrink-0">
              <UploadCloud size={22} className="sm:w-6 sm:h-6" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-800 dark:text-slate-100">{fromExtension?'从扩展导入自定义题库':'上传自定义题库'}</h2>
              <p className="text-xs sm:text-sm text-slate-400 dark:text-slate-500">{fromExtension?'题目已交接至本页，确认后保存为个人题库，不会公开投稿':'纯离线解析，数据安全地保存在本地'}</p>
            </div>
          </div>
          <button type="button" aria-label="关闭" title="关闭" onClick={handleClose} disabled={uploading} className="-m-1.5 p-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors shrink-0 disabled:opacity-40">
            <X size={20} className="text-slate-400" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-6 flex flex-col md:grid md:grid-cols-2 md:gap-8 md:items-start space-y-5 md:space-y-0">
          {error && (
            <div className="md:col-span-2 p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 text-red-700 dark:text-red-400 rounded-xl text-sm flex items-center gap-3">
              <AlertCircle size={18} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* 左侧栏：学科配置栏 */}
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[0.8125rem] font-medium text-slate-600 dark:text-slate-400 ml-1">学科名称 *</label>
              <input type="text" placeholder="例如：高等数学、大学物理" value={subjectName} onChange={(e) => setSubjectName(e.target.value)} disabled={uploading}
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all" />
            </div>

            <div className="space-y-1.5">
              <label className="text-[0.8125rem] font-medium text-slate-600 dark:text-slate-400 ml-1">简称（可选）</label>
              <input type="text" placeholder="例如：高数、大物" value={shortName} onChange={(e) => setShortName(e.target.value)} disabled={uploading}
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all" />
            </div>

            <div className="space-y-1.5">
              <label className="text-[0.8125rem] font-medium text-slate-600 dark:text-slate-400 ml-1">分类名称 *</label>
              <input type="text" placeholder="例如：自建题库、公共课程、专业课" value={category} onChange={(e) => setCategory(e.target.value)} disabled={uploading} required
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all" />
              {existingCategories && existingCategories.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1 items-center">
                  <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase ml-1">推荐:</span>
                  {existingCategories.filter((c) => c !== '全部').map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCategory(c)}
                      disabled={uploading}
                      className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-md text-xs font-semibold border-0 cursor-pointer transition-colors"
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-[0.8125rem] font-medium text-slate-600 dark:text-slate-400 ml-1">图标选择（可选）</label>
              <div className="flex gap-2 flex-wrap max-h-[120px] overflow-y-auto p-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl no-scrollbar">
                {['📚', '📖', '📝', '✏️', '🔬', '🧮', '💻', '⚛️', '🎨', '🌍', '📐', '🔭', '🧬', '🏛️', '📊'].map((emoji) => (
                  <button key={emoji} type="button" onClick={() => setIcon(emoji)} disabled={uploading}
                    className={'w-9 h-9 rounded-xl text-base flex items-center justify-center transition-all ' + (icon === emoji ? 'bg-blue-100 dark:bg-blue-950/60 border-2 border-blue-500 scale-105 shadow-sm' : 'hover:bg-slate-200/60 dark:hover:bg-slate-700')}>
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 右侧栏：文件与提交区 */}
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[0.8125rem] font-medium text-slate-600 dark:text-slate-400 ml-1">题库文件 *</label>
              <label className={'block border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ' + (file ? 'border-blue-400 bg-blue-50 dark:bg-blue-950/20 dark:border-blue-800/60' : 'border-slate-300 dark:border-slate-700 hover:border-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800/50')}>
                <input ref={fileInputRef} type="file" accept=".json,.xlsx,.docx,.doc" onChange={(e) => {setFile(e.target.files[0] || null);setPreviewRows([]);setPreviewMeta(null);setError('');}} disabled={uploading} className="hidden" />
                {file ? (
                  <div className="space-y-1">
                    <FileUp size={24} className="mx-auto text-blue-500 animate-bounce" />
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-200 truncate max-w-[220px] mx-auto">{file.name}</p>
                    <p className="text-xs text-slate-400 dark:text-slate-500">{(file.size / 1024).toFixed(1)} KB</p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <UploadCloud size={24} className="mx-auto text-slate-400 dark:text-slate-500" />
                    <p className="text-sm font-bold text-slate-600 dark:text-slate-300">点击选择文件</p>
                    <p className="text-xs text-slate-400 dark:text-slate-500">支持 JSON、Excel (.xlsx)、Word (.docx / .doc)（最大 5 MB）</p>
                  </div>
                )}
              </label>
            </div>

            <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-xl p-3.5 space-y-0.5">
              <p className="text-xs font-bold text-amber-800 dark:text-amber-400 flex items-center gap-1">
                <AlertCircle size={12} />
                <span>导入指南</span>
              </p>
              <p className="text-xs text-amber-700 dark:text-amber-500 leading-relaxed">
                首次导入建议先看图文教程。支持 JSON、Excel（.xlsx）和 Word（.docx / .doc）；预览后请核对题量、章节、题干、选项与答案，确认无误再导入。
              </p>
              <div className="flex flex-wrap gap-x-3 gap-y-1">
                <a href="https://docs.qq.com/aio/DRkJyT2V2aWZFbWpX" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 hover:underline dark:text-amber-300">
                  查看图文导入教程 <ExternalLink size={11} aria-hidden="true" />
                </a>
                <a href="https://github.com/Junpgle/HFUT-QuestionBank/blob/main/docs/import-schema.md" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 hover:underline dark:text-amber-300">
                  查看格式规范与 JSON Schema <ExternalLink size={11} aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <FileJson size={15} className="shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                  从学习平台导入
                </p>
                <a href="https://github.com/Junpgle/Qbank-Collector" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400">
                  Qbank Collector <ExternalLink size={12} aria-hidden="true" />
                </a>
              </div>
              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Qbank Collector 支持学习通和雨课堂。完成个人自测后提取并核对题目，点击「导入自定义题库」即可自动载入本页预览，无需下载文件；也可手动导出 Qbank JSON。
              </p>
            </div>

            {previewMeta && (
              <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 space-y-2">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">导入预览（前10题）</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">共 {previewMeta.total} 题，{previewMeta.chapters} 个章节</p>
                <div className="max-h-44 overflow-y-auto space-y-1.5">
                  {previewRows.map((row, idx) => (
                    <div key={row.id || idx} className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                      <p className="text-xs text-slate-500">{row.category} · {row.type}</p>
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 line-clamp-2">{idx + 1}. {row.question}</p>
                      <p className="text-xs text-emerald-600 dark:text-emerald-400">答案：{row.answer || '（空）'}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-3 pt-1">
              <button onClick={handleClose} disabled={uploading}
                className="flex-1 py-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-all text-sm">
                取消
              </button>
              <button onClick={handlePreview} disabled={uploading || !file}
                className="flex-1 py-3 bg-blue-100 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 rounded-xl font-bold hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-all text-sm disabled:opacity-50">
                预览解析
              </button>
              <button onClick={handleUpload} disabled={uploading || !file || !subjectName.trim()}
                className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all text-sm disabled:opacity-50 flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 dark:shadow-blue-900/20">
                {uploading ? <><Loader2 size={16} className="animate-spin" /> 正在解析...</> : <><UploadCloud size={16} /> {fromExtension?'确认导入':'上传并解析'}</>}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
