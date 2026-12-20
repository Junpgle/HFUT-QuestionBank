import {useModalExit} from './utils/studyMotion';
import { useRef, useState } from 'react';
import { AlertCircle, Copy, FileUp, Loader2, UploadCloud, Wand2, X } from 'lucide-react';
import { parseCustomJson } from './utils/customParser.js';
import { loadApiSettings } from './utils/apiSettings.js';

const extractJsonFromText = (text) => {
    const source = String(text || '').trim();
    if (!source) throw new Error('模型返回为空');
    try { return JSON.parse(source); } catch { /* ignore */ }
    const fenced = source.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (fenced?.[1]) {
        try { return JSON.parse(fenced[1]); } catch { /* ignore */ }
    }
    const firstBrace = source.indexOf('{');
    const lastBrace = source.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
        try { return JSON.parse(source.slice(firstBrace, lastBrace + 1)); } catch { /* ignore */ }
    }
    const firstBracket = source.indexOf('[');
    const lastBracket = source.lastIndexOf(']');
    if (firstBracket >= 0 && lastBracket > firstBracket) {
        try { return JSON.parse(source.slice(firstBracket, lastBracket + 1)); } catch { /* ignore */ }
    }
    throw new Error('无法从模型输出中提取 JSON，请让模型仅输出 JSON');
};

export default function AIQuestionModal({ show, onClose, onUploadComplete, existingCategories }) {
    const [subjectName, setSubjectName] = useState('');
    const [shortName, setShortName] = useState('');
    const [category, setCategory] = useState('自建题库');
    const [icon, setIcon] = useState('🤖');
    const [questionCount, setQuestionCount] = useState('20');
    const [materialText, setMaterialText] = useState('');
    const [generatedText, setGeneratedText] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const materialInputRef = useRef(null);

  const {panelRef,backdropRef,close}=useModalExit(show);
    const reset = () => {
        setSubjectName('');
        setShortName('');
        setCategory('自建题库');
        setIcon('🤖');
        setQuestionCount('20');
        setMaterialText('');
        setGeneratedText('');
        setError('');
        setLoading(false);
        if (materialInputRef.current) materialInputRef.current.value = '';
    };

    const getPrompt = () => `请根据我提供的资料，生成 ${Math.max(1, Number(questionCount) || 20)} 道中文题目用于大学生刷题。只输出 JSON。
格式：
{
  "questions": [{
    "type": "single | multiple | judgment | fill | big",
    "question": "题干",
    "options": ["选项A", "选项B", "选项C", "选项D"],
    "answer": "A 或 AB 或 正确/错误 或 填空答案文本",
    "explanation": "解析",
    "category": "章节或知识点"
  }]
}
规则：single/multiple 用字母答案；judgment 只能正确/错误；fill/big 必须给答案；尽量按章节分类，避免重复。
资料：
${materialText || '（无资料，请基于创新创业基础常见知识点生成）'}`;

    const handleCopyPrompt = async () => {
        try {
            await navigator.clipboard.writeText(getPrompt());
            alert('提示词已复制');
        } catch {
            setError('复制失败，请手动复制');
        }
    };

    const MAX_MATERIAL_BYTES = 5 * 1024 * 1024;
    const handleMaterialUpload = async (file) => {
        if (!file) return;
        try {
            if (file.size > MAX_MATERIAL_BYTES) {
                throw new Error('资料文件不能超过 5 MB');
            }
            const fileName = String(file.name || '').toLowerCase();
            let text = '';
            if (fileName.endsWith('.docx')) {
                const [arrayBuffer, mammoth] = await Promise.all([
                    file.arrayBuffer(),
                    import('mammoth/mammoth.browser'),
                ]);
                const result = await mammoth.extractRawText({ arrayBuffer });
                text = String(result?.value || '').trim();
                if (!text) throw new Error('DOCX 未提取到有效文本');
            } else {
                text = await file.text();
            }
            setMaterialText(prev => prev ? `${prev}\n\n${text}` : text);
        } catch (err) {
            setError(err?.message && err.message.includes('5 MB') ? err.message : '资料读取失败，请上传 txt/md/json/csv/docx 文件');
        } finally {
            if (materialInputRef.current) materialInputRef.current.value = '';
        }
    };

    const handleGenerate = async () => {
        if (!subjectName.trim()) return setError('请输入学科名称');
        const cfg = loadApiSettings();
        if (!cfg?.apiBaseUrl || !cfg?.apiKey || !cfg?.apiModel) return setError('请先在“API 设置”里完成配置');
        const base = String(cfg.apiBaseUrl).replace(/\/+$/, '');
        const endpoint = base.endsWith('/chat/completions') ? base : `${base}/chat/completions`;
        let parsedUrl;
        try {
            parsedUrl = new URL(endpoint);
        } catch {
            return setError('API 地址格式无效');
        }
        const isLocalHttp = parsedUrl.protocol === 'http:' && (parsedUrl.hostname === 'localhost' || parsedUrl.hostname === '127.0.0.1');
        if (parsedUrl.protocol !== 'https:' && !isLocalHttp) {
            return setError('为保护 API Key 安全，仅支持 HTTPS 地址（或本机 localhost）');
        }
        setLoading(true);
        setError('');
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 60_000);
        try {
            const resp = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${String(cfg.apiKey).trim()}`
                },
                body: JSON.stringify({
                    model: String(cfg.apiModel).trim(),
                    temperature: Number(cfg.apiTemperature) || 0.7,
                    max_tokens: Number(cfg.apiMaxTokens) || 4096,
                    messages: [
                        { role: 'system', content: '你是出题助手。只返回 JSON。' },
                        { role: 'user', content: getPrompt() }
                    ]
                }),
                signal: controller.signal
            });
            const rawText = await resp.text();
            let data = null;
            try { data = JSON.parse(rawText); } catch { /* non-JSON error body */ }
            if (!resp.ok) throw new Error(data?.error?.message || `请求失败 (${resp.status})`);
            const content = data?.choices?.[0]?.message?.content || '';
            if (!content) throw new Error('模型没有返回内容');
            setGeneratedText(content);
        } catch (err) {
            setError(err?.name === 'AbortError' ? '请求超时，请检查网络或 API 服务' : (err?.message || '生成失败'));
        } finally {
            window.clearTimeout(timer);
            setLoading(false);
        }
    };

    const handleImport = async () => {
        if (!subjectName.trim()) return setError('请输入学科名称');
        if (!generatedText.trim()) return setError('请先生成或粘贴模型输出');
        try {
            const subjectId = 'custom_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
            const parsedBank = parseCustomJson(extractJsonFromText(generatedText), subjectId);
            const totalQ = Object.values(parsedBank).flat().length;
            if (!totalQ) throw new Error('未解析到有效题目');
            const numericBank = {};
            const lectures = Object.entries(parsedBank).map(([catName, questions], idx) => {
                const chId = idx + 1;
                numericBank[chId] = questions.map(q => ({ ...q, category: catName, lectureId: chId }));
                return { id: chId, name: catName };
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
            onClose();
            setTimeout(() => alert(`AI 题库导入成功：${displayName}，共 ${totalQ} 题`), 100);
        } catch (err) {
            setError(err?.message || '导入失败');
        }
    };

    if (!show) return null;

    return (
        <div ref={backdropRef} style={{ viewTransitionName: 'modal-backdrop' }} className="qbank-modal-backdrop fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60" onClick={()=>close(onClose,{shared:true})}>
            <div ref={panelRef} style={{ viewTransitionName: 'modal' }} className="qbank-modal-panel bg-white dark:bg-slate-900 w-full h-[100dvh] sm:h-auto sm:max-w-lg md:max-w-4xl sm:max-h-[90vh] overflow-y-auto rounded-none sm:rounded-card shadow-2xl" onClick={e => e.stopPropagation()}>
                <div className="sticky top-0 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 p-5 sm:p-6 flex justify-between items-start z-10">
                    <div className="flex items-center gap-3">
                        <div className="w-11 h-11 sm:w-12 sm:h-12 bg-blue-100 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center shrink-0">
                            <Wand2 size={22} className="sm:w-6 sm:h-6" />
                        </div>
                        <div>
                            <h2 className="text-lg sm:text-xl font-bold text-slate-800 dark:text-slate-100">AI 出题导入</h2>
                            <p className="text-xs sm:text-sm text-slate-400 dark:text-slate-500">基于资料生成题目并导入本地题库</p>
                        </div>
                    </div>
                    <button type="button" aria-label="关闭" onClick={()=>close(onClose,{shared:true})} className="-m-1 p-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors shrink-0"><X size={20} className="text-slate-400" aria-hidden="true" /></button>
                </div>
                <div className="p-5 sm:p-6 flex flex-col md:grid md:grid-cols-2 md:gap-8 md:items-start space-y-5 md:space-y-0">
                    {error && <div className="md:col-span-2 p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 text-red-700 dark:text-red-400 rounded-xl text-sm flex items-center gap-3"><AlertCircle size={18} className="shrink-0" />{error}</div>}

                    <div className="space-y-4">
                        <div className="space-y-1.5">
                            <label className="text-[0.8125rem] font-medium text-slate-600 dark:text-slate-400 ml-1">学科名称 *</label>
                            <input value={subjectName} onChange={e => setSubjectName(e.target.value)} placeholder="例如：创新创业AI模拟题" className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[0.8125rem] font-medium text-slate-600 dark:text-slate-400 ml-1">简称（可选）</label>
                            <input value={shortName} onChange={e => setShortName(e.target.value)} placeholder="例如：AI题库" className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all" />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[0.8125rem] font-medium text-slate-600 dark:text-slate-400 ml-1">分类名称 *</label>
                            <input value={category} onChange={e => setCategory(e.target.value)} placeholder="例如：自建题库、公共课程" required className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all" />
                            {existingCategories && existingCategories.length > 0 && (
                                <div className="mt-1.5 flex flex-wrap gap-1 items-center">
                                    <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase ml-1">推荐:</span>
                                    {existingCategories.filter(c => c !== '全部').map(c => (
                                        <button
                                            key={c}
                                            type="button"
                                            onClick={() => setCategory(c)}
                                            className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-md text-xs font-semibold border-0 cursor-pointer transition-colors"
                                        >
                                            {c}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[0.8125rem] font-medium text-slate-600 dark:text-slate-400 ml-1">图标（可选）</label>
                            <div className="flex gap-2 flex-wrap max-h-[120px] overflow-y-auto p-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl no-scrollbar">
                                {['📚', '📖', '📝', '✏️', '🔬', '🧮', '💻', '⚛️', '🎨', '🌍', '📐', '🔭', '🧬', '🏛️', '📊'].map(emoji => (
                                    <button key={emoji} type="button" onClick={() => setIcon(emoji)}
                                            className={'w-9 h-9 rounded-xl text-base flex items-center justify-center transition-all ' + (icon === emoji ? 'bg-blue-100 dark:bg-blue-950/60 border-2 border-blue-500 scale-105 shadow-sm' : 'hover:bg-slate-200/60 dark:hover:bg-slate-700')}>
                                        {emoji}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5">
                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                                API 参数请先在首页顶部“API 设置”中保存。这里仅负责资料、提示词、生成与导入。
                            </p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="space-y-1.5">
                            <label className="text-[0.8125rem] font-medium text-slate-600 dark:text-slate-400 ml-1">出题数量</label>
                            <input value={questionCount} onChange={e => setQuestionCount(e.target.value)} placeholder="默认 20" className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                        </div>
                        <label className={'block border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ' + (materialText.trim() ? 'border-blue-400 bg-blue-50 dark:bg-blue-950/20 dark:border-blue-800/60' : 'border-slate-300 dark:border-slate-700 hover:border-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800/60')}>
                            <input ref={materialInputRef} type="file" className="hidden" onChange={e => handleMaterialUpload(e.target.files?.[0])} />
                            {materialText.trim() ? (
                                <div className="space-y-1">
                                    <FileUp size={24} className="mx-auto text-blue-500" />
                                    <p className="text-sm font-bold text-slate-700 dark:text-slate-200">资料已载入</p>
                                    <p className="text-xs text-slate-400 dark:text-slate-500">可继续点击追加更多文本文件</p>
                                </div>
                            ) : (
                                <div className="space-y-1">
                                    <UploadCloud size={24} className="mx-auto text-slate-400 dark:text-slate-500" />
                                    <p className="text-sm font-bold text-slate-600 dark:text-slate-300">点击上传资料文本</p>
                                    <p className="text-xs text-slate-400 dark:text-slate-500">支持 txt / md / json / csv / docx，可多次追加</p>
                                </div>
                            )}
                        </label>
                        <textarea value={materialText} onChange={e => setMaterialText(e.target.value)} placeholder="资料文本（可手动粘贴）" rows={4} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
                        <div className="flex gap-2">
                            <button onClick={handleCopyPrompt} className="flex-1 min-h-11 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-sm font-bold flex items-center justify-center gap-1 transition-colors"><Copy size={14} />复制提示词</button>
                            <button onClick={handleGenerate} disabled={loading} className="flex-1 min-h-11 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold flex items-center justify-center gap-1 disabled:opacity-50 transition-colors">{loading ? <Loader2 size={14} className="animate-spin" /> : <Wand2 size={14} />}直连生成</button>
                        </div>
                        <textarea value={generatedText} onChange={e => setGeneratedText(e.target.value)} placeholder="粘贴模型输出（支持 ```json）" rows={8} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
                        <button onClick={handleImport} className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold">导入模型输出为题库</button>
                    </div>
                </div>
            </div>
        </div>
    );
}
