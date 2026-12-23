import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { stagger } from 'animejs';
import {useQuestionMotion,useQuestionSwipe} from '../utils/studyMotion';
import {SPRING_POP,SPRING_SNAPPY,runAnime,triggerCelebrateBurst,triggerMicroPop} from '../utils/animeMotion';
import { QuestionFavoriteButton } from './QuestionFavoriteButton';
import { buttonClasses } from './ui/styles.js';
import { QuestionStatusButton } from './QuestionStatusButton';
import { useQuestionToolbarDensity } from '../utils/useQuestionToolbarDensity';
import { MemoryKeywordText, memoryKeywordClass } from './MemoryKeywordText';
import { splitMemoryKeywords } from '../utils/memoryKeywords.js';
import { getQuestionSubjectId } from '../utils/questionId.js';
import { BookOpen, CheckCircle, CheckSquare, Download, Lightbulb, Loader2, X, XCircle } from 'lucide-react';
import { getQuestionTypeBadgeClass, getQuestionTypeLabel } from '../utils/questionType';
import { getFillHint, gradeFill, parseFillAnswer } from '../utils/fillAnswer';
import {
  downloadFullOfflineDict,
  getTranslateEnabled,
  loadOfflineDict,
  lookupOfflineText,
  setTranslateEnabled,
} from '../utils/offlineDict';

export const QuizQuestionPanel = memo(function QuizQuestionPanel({
  currentQ,
  revisionNotice=null,
  isQuiz,
  isAnswered,
  selectedIndices,
  fillInputs = [],
  isFavorited,
  onToggleFavorite,
  isMastered,
  onToggleMastered,
  correctStreak = 0,
  masterThreshold = 2,
  suppressAnswerFeedback = false,
  onOptionClick,
  onToggleAll,
  onSubmit,
  onFillInputChange,
  onFillSubmit,
  headerAction,
  motionIndex,
  motionManaged=false,
  onSwipeQuestion,
}) {
  const inputRefs = useRef([]);
  const toolbarRef = useQuestionToolbarDensity();
  const memoryKeywords = (!isQuiz || isAnswered) ? currentQ.memoryKeywords : undefined;
  const questionKey = currentQ?.id ?? currentQ?.question ?? '';
  const motionRef=useQuestionMotion(motionManaged?null:questionKey,motionIndex);
  const swipe=useQuestionSwipe(onSwipeQuestion,questionKey);
  const answerFeedbackRef=useRef({key:questionKey,answered:isAnswered});
  const [feedbackKey,setFeedbackKey]=useState(null);
  const contentRef=useRef(null);
  useLayoutEffect(()=>{
    const previous=answerFeedbackRef.current;
    answerFeedbackRef.current={key:questionKey,answered:isAnswered};
    if(previous.key===questionKey&&!previous.answered&&isAnswered&&isQuiz)setFeedbackKey(questionKey);
    else if(previous.key!==questionKey||!isAnswered||!isQuiz)setFeedbackKey(null);
  },[questionKey,isAnswered,isQuiz]);
  useLayoutEffect(()=>{
    if(!contentRef.current||isAnswered)return undefined;
    const options=contentRef.current.querySelectorAll('[data-quiz-option]');
    if(!options.length)return undefined;
    return runAnime(options,{
      opacity:[0,1],
      translateY:[12,0],
      duration:240,
      delay:stagger(28),
      ease:'outQuart',
    });
  },[questionKey,isAnswered]);
  const [hintState, setHintState] = useState({ key: questionKey, count: 0 });
  const [lookupState, setLookupState] = useState({ key: questionKey, tokenIndex: null, result: null });
  // Translation is a bank capability, not a detection of isolated Latin letters.
  const supportsTranslation = getQuestionSubjectId(currentQ?.id) === 'english-culture';
  const [translatePreference, setTranslateEnabledState] = useState(() => getTranslateEnabled());
  const translateEnabled = supportsTranslation && translatePreference;
  const [dictDownloadState, setDictDownloadState] = useState('idle'); // 'idle' | 'downloading' | 'ready' | 'fallback'
  const hintCount = hintState.key === questionKey ? hintState.count : 0;
  const activeLookup = lookupState.key === questionKey ? lookupState : { key: questionKey, tokenIndex: null, result: null };
  const allOptionsSelected = !!currentQ.options?.length && currentQ.options.every((_, i) => selectedIndices.includes(i));
  const isFillQuiz = isQuiz && currentQ.type === 'fill';
  const blanks = isFillQuiz ? parseFillAnswer(currentQ.options?.[0], currentQ.question) : [];
  const hintInfo = isFillQuiz ? getFillHint(blanks, hintCount) : { hints: [], revealedCount: 0, totalChars: 0, hasMore: false };
  const fillResult = isFillQuiz && isAnswered
    ? gradeFill(blanks.map((_, i) => fillInputs[i] || ''), blanks)
    : { isCorrect: false, perBlank: [] };
  const hasAnyFillInput = isFillQuiz && blanks.some((_, i) => String(fillInputs[i] || '').trim().length > 0);
  const multipleCorrect = currentQ.type === 'multiple' && Array.isArray(currentQ.rawAnswer) ? currentQ.rawAnswer.map(Number) : [];
  const multipleMissing = multipleCorrect.filter(i => !selectedIndices.includes(i));
  const multipleWrong = selectedIndices.filter(i => !multipleCorrect.includes(i));
  const multipleLetters = indices => indices.map(i => String.fromCharCode(65 + i)).join('、');
  const multipleFeedback = isQuiz && isAnswered && currentQ.type === 'multiple';

  useEffect(()=>{
    if(feedbackKey!==questionKey||!isQuiz||!isAnswered||!contentRef.current)return undefined;
    const cleanups=[];
    const correctOption=contentRef.current.querySelector('[data-qbank-option-result="correct"]');
    const wrongOption=contentRef.current.querySelector('[data-qbank-option-result="wrong"]');
    const missedOption=contentRef.current.querySelector('[data-qbank-option-result="missed"]');
    if(correctOption){
      cleanups.push(triggerMicroPop(correctOption,{scale:[0.95,1],ease:SPRING_POP()}));
      if(!wrongOption&&!missedOption){
        const icon=correctOption.querySelector('svg')||correctOption;
        cleanups.push(triggerCelebrateBurst(icon,{count:8,radius:34}));
      }
    }
    if(wrongOption){
      cleanups.push(runAnime(wrongOption,{
        translateX:[0,-7,6,-4,2,0],
        duration:360,
        ease:'outQuad',
      }));
    }
    const feedbackCards=contentRef.current.querySelectorAll('[data-anime-feedback-card]');
    if(feedbackCards.length){
      cleanups.push(runAnime(feedbackCards,{
        opacity:[0,1],
        translateY:[18,0],
        scale:[0.96,1],
        ease:SPRING_SNAPPY(),
      }));
      if(currentQ.type==='fill'&&fillResult.isCorrect){
        cleanups.push(triggerCelebrateBurst(feedbackCards[0],{count:8,radius:36}));
      }
    }
    return ()=>{for(const fn of cleanups)fn();};
  },[feedbackKey,questionKey,isQuiz,isAnswered,currentQ.type,fillResult.isCorrect]);

  const handleToggleTranslate = async () => {
    if (!supportsTranslation) return;
    if (translateEnabled) {
      setTranslateEnabledState(false);
      setTranslateEnabled(false);
      setLookupState({ key: questionKey, tokenIndex: null, result: null });
      return;
    }
    setTranslateEnabledState(true);
    setTranslateEnabled(true);
    setDictDownloadState('downloading');
    try {
      await downloadFullOfflineDict();
      setDictDownloadState('ready');
    } catch {
      await loadOfflineDict();
      setDictDownloadState('fallback');
    }
  };

  const handleTranslateText = async (rawText, tokenIndex = null) => {
    if (!translateEnabled) return;
    const { dict, source } = await loadOfflineDict();
    if (source === 'full') setDictDownloadState('ready');
    const result = lookupOfflineText(rawText, dict);
    if (!result) return;
    setLookupState({ key: questionKey, tokenIndex, result: { ...result, source } });
  };

  const handleQuestionMouseUp = () => {
    if (!translateEnabled) return;
    const selected = window.getSelection?.()?.toString().trim() || '';
    if (!selected || !/[A-Za-z]/.test(selected)) return;
    handleTranslateText(selected, null);
  };

  const translateLabel = dictDownloadState === 'downloading'
    ? '下载词典...'
    : translateEnabled ? (dictDownloadState === 'fallback' ? '划词翻译(基础)' : '划词翻译')
    : '划词翻译';
  const questionSegments = translateEnabled
    ? splitMemoryKeywords(currentQ?.question || '',memoryKeywords).flatMap(part=>part.text.split(/([A-Za-z]+(?:'[A-Za-z]+)?)/g).filter(Boolean).map(seg=>({seg,highlight:part.highlight})))
    : [];

  return (
    <div className="md:col-span-2 bg-white rounded-card p-5 md:p-8 shadow-card border border-slate-200/90 h-full flex flex-col dark:bg-slate-900 dark:border-slate-800">
      <div ref={toolbarRef} data-testid="question-card-toolbar" className="flex flex-wrap items-center justify-between gap-x-2 sm:gap-x-3 gap-y-2 mb-4 md:mb-6">
        {/* 左组占满剩余宽度：空间不足时截断章节名，而不是把操作按钮挤到第二行。 */}
        <div className="flex flex-1 items-center gap-1.5 sm:gap-3 min-w-0 overflow-hidden">
          <span className={`px-2 sm:px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wider shrink-0 ${getQuestionTypeBadgeClass(currentQ.type)}`}>
            {getQuestionTypeLabel(currentQ.type)}
          </span>
          {currentQ.isNew===true&&<span data-new-question-badge className="shrink-0 rounded-md border border-blue-100 bg-blue-50 px-2 py-1 text-xs font-bold text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-300">新增</span>}
          <span className="min-w-0 text-slate-400 text-xs md:text-sm font-medium truncate dark:text-slate-500">{currentQ.category}</span>
          {currentQ.masteryEligible === false && <span className="rounded-lg bg-amber-50 px-2 py-1 text-xs font-bold text-amber-700 dark:bg-amber-950/30 dark:text-amber-300">答案有争议 · 不计掌握度</span>}
          {currentQ.source==='智慧马院'&&<span title="题源：学习通·学生自测，HFUT-CS-Online 整理" className="text-xs text-slate-500 dark:text-slate-400 shrink-0">智慧马院</span>}
        </div>
        <div data-question-toolbar-actions className="ml-auto flex flex-wrap justify-end items-center gap-1.5 sm:gap-2 min-w-0 max-w-full">
          {headerAction}
          {supportsTranslation && (
            <button
              type="button"
              onClick={handleToggleTranslate}
              aria-pressed={translateEnabled}
              aria-label={translateLabel}
              data-question-translate
              title={translateEnabled ? '点击关闭划词翻译' : '开启后将下载完整离线词典（约2MB，仅首次需要）'}
              className={`shrink-0 min-h-10 [@media(pointer:coarse)]:min-h-11 inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-bold border transition-all
                ${translateEnabled
                  ? 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/30 dark:border-blue-800/70 dark:text-blue-300 dark:hover:bg-blue-950/50'
                  : 'bg-slate-50 border-slate-200 text-slate-500 hover:text-blue-600 hover:border-blue-200 hover:bg-blue-50/60 dark:bg-slate-800/70 dark:border-slate-700 dark:text-slate-400 dark:hover:text-blue-300 dark:hover:border-blue-800/60'}`}
            >
              {dictDownloadState === 'downloading' ? (
                <Loader2 size={14} className="animate-spin" aria-hidden="true" />
              ) : translateEnabled ? (
                <BookOpen size={14} aria-hidden="true" />
              ) : (
                <Download size={14} aria-hidden="true" />
              )}
              <span>{translateLabel}</span>
            </button>
          )}
          {onToggleMastered && (
            <QuestionStatusButton
              key={'mastered:'+questionKey}
              label={isMastered
                ? '已掌握'
                : correctStreak > 0 && masterThreshold > 1
                  ? `标记掌握 (${correctStreak}/${masterThreshold})`
                  : '标记掌握'}
              onClick={event => {
                if (!isMastered) {
                  triggerCelebrateBurst(event.currentTarget, { count: 6, radius: 24, colors: ['#10b981', '#34d399', '#6ee7b7'] });
                }
                onToggleMastered(event);
              }}
              aria-pressed={!!isMastered}
              aria-label={isMastered ? '取消标记已掌握' : '标记为已掌握'}
              aria-keyshortcuts="M"
              title={
                isMastered
                  ? '点击取消已掌握标记'
                  : masterThreshold > 1
                    ? `当前连对 ${correctStreak}/${masterThreshold} 遍，点击可手动标记为已掌握`
                    : '点击标记为已掌握'
              }
              className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all
                ${isMastered
                  ? 'bg-green-50 border-green-200 text-green-700 hover:bg-green-100 dark:bg-green-950/30 dark:border-green-800/70 dark:text-green-300 dark:hover:bg-green-950/50'
                  : 'bg-slate-50 border-slate-200 text-slate-500 hover:text-green-600 hover:border-green-200 hover:bg-green-50/60 dark:bg-slate-800/70 dark:border-slate-700 dark:text-slate-400 dark:hover:text-green-300 dark:hover:border-green-800/60'}`}
            >
              <CheckCircle size={15} aria-hidden="true" className={isMastered ? 'text-green-600 dark:text-green-400' : ''} />
            </QuestionStatusButton>
          )}
          {onToggleFavorite && <QuestionFavoriteButton key={'favorite:'+questionKey} isFavorited={isFavorited} onToggleFavorite={onToggleFavorite}/>}
        </div>
      </div>
      {revisionNotice&&<div role="note" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-6 text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200"><strong>教师修正版提醒 · 此前学过</strong><p>旧版：{revisionNotice.oldAnswer}</p>{(!isQuiz||isAnswered)?<p>新版：{revisionNotice.newAnswer}</p>:<p>正确答案或选项已更新，请重新判断；作答后显示新版答案。</p>}</div>}
      <div ref={el=>{contentRef.current=el;if(motionRef)motionRef.current=el;}} data-qbank-question-content>
      <h2
        {...swipe}
        data-qbank-swipe={onSwipeQuestion?true:undefined}
        onMouseUp={translateEnabled ? handleQuestionMouseUp : undefined}
        className="text-lg md:text-2xl font-bold text-slate-900 leading-relaxed mb-4 dark:text-slate-100"
      >
        {translateEnabled ? (
          questionSegments.map(({seg,highlight}, idx) => {
            if (!seg) return null;
            if (/^[A-Za-z]+(?:'[A-Za-z]+)?$/.test(seg)) {
              const isSelectedWord = activeLookup.tokenIndex === idx;
              return (
                <span
                  key={idx}
                  onClick={() => {
                    const sel = window.getSelection?.()?.toString().trim() || '';
                    if (sel && sel.toLowerCase() !== seg.toLowerCase()) return;
                    if (isSelectedWord) {
                      setLookupState({ key: questionKey, tokenIndex: null, result: null });
                    } else {
                      handleTranslateText(seg, idx);
                    }
                  }}
                  data-memory-keyword={highlight?true:undefined}
                  title="点击查看离线翻译"
                  className={`cursor-pointer rounded px-0.5 transition-colors ${highlight?memoryKeywordClass:''} ${
                    isSelectedWord
                      ? 'bg-blue-100 text-blue-700 underline decoration-blue-400 decoration-dotted underline-offset-4 dark:bg-blue-900/60 dark:text-blue-200'
                      : 'hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-900/40 dark:hover:text-blue-300'
                  }`}
                >
                  {seg}
                </span>
              );
            }
            return highlight?<mark key={idx} data-memory-keyword className={memoryKeywordClass}>{seg}</mark>:<span key={idx}>{seg}</span>;
          })
        ) : (
          <MemoryKeywordText text={currentQ.question} keywords={memoryKeywords}/>
        )}
      </h2>
      {translateEnabled && activeLookup.result && (
        <div className="mb-4 rounded-xl border border-blue-200 bg-blue-50/80 px-4 py-3 text-sm text-slate-800 animate-enter dark:border-blue-800/70 dark:bg-blue-950/30 dark:text-slate-200">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <BookOpen size={15} className="text-blue-600 dark:text-blue-400 shrink-0" />
                <span className="font-bold text-blue-900 dark:text-blue-200">{activeLookup.result.query}</span>
                {activeLookup.result.headword &&
                  activeLookup.result.headword.toLowerCase() !== activeLookup.result.query.toLowerCase() && (
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      → {activeLookup.result.headword}
                    </span>
                  )}
                {activeLookup.result.phonetic && (
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    /{activeLookup.result.phonetic}/
                  </span>
                )}
                <span className="rounded bg-blue-100 px-1.5 py-0.5 text-xs font-semibold text-blue-700 dark:bg-blue-900/60 dark:text-blue-300">
                  {activeLookup.result.source === 'full' ? '完整离线词典' : '基础离线词典'}
                </span>
              </div>
              <div className="leading-relaxed text-slate-700 dark:text-slate-300">
                {activeLookup.result.meaning}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLookupState({ key: questionKey, tokenIndex: null, result: null })}
              aria-label="关闭翻译"
              className="shrink-0 -m-1.5 rounded-lg p-2 text-slate-400 hover:bg-blue-100 hover:text-slate-600 dark:hover:bg-blue-900/50 dark:hover:text-slate-200"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}
      {isFillQuiz ? (
        <>
          <div className="grid gap-3">
            {blanks.map((_, idx) => (
              <div key={idx} className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400">
                  {blanks.length === 1 ? '答案' : `填空${idx + 1}`}
                </label>
                <div className="relative flex items-center">
                  <input
                    ref={(el) => { inputRefs.current[idx] = el; }}
                    type="text"
                    aria-label={`填空 ${idx+1}`}
                    value={fillInputs[idx] || ''}
                    disabled={isAnswered}
                    autoComplete="off"
                    placeholder="请输入答案"
                    onChange={(e) => onFillInputChange?.(idx, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.nativeEvent?.isComposing && e.keyCode!==229 && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
                        e.preventDefault();
                        if (idx < blanks.length - 1) {
                          inputRefs.current[idx + 1]?.focus();
                        } else if (!isAnswered) {
                          if(hasAnyFillInput){onFillSubmit?.({ usedHint: hintInfo.revealedCount > 0 });e.currentTarget.blur();}
                        }
                      }
                    }}
                    className={`w-full rounded-xl border-2 px-4 py-3 text-sm sm:text-base md:text-lg transition-all outline-none
                      ${isAnswered ? 'pr-11' : ''}
                      ${!isAnswered
                        ? 'border-slate-200 bg-white text-slate-800 focus:border-blue-500 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-100 dark:focus:border-blue-500 dark:placeholder:text-slate-500'
                        : fillResult.perBlank[idx]
                          ? 'border-green-500 bg-green-50 text-green-900 dark:border-green-800/80 dark:bg-green-950/20 dark:text-green-200'
                          : 'border-red-600 bg-red-100 text-red-950 shadow-[inset_0_0_0_1px_rgba(220,38,38,0.18)] dark:border-red-500 dark:bg-red-950/60 dark:text-red-100'}`}
                  />
                  {isAnswered && (
                    fillResult.perBlank[idx]
                      ? <CheckCircle className="absolute right-3.5 text-green-500 shrink-0 w-5 h-5 md:w-6 md:h-6 dark:text-green-400" />
                      : <XCircle className="absolute right-3.5 text-red-500 shrink-0 w-5 h-5 md:w-6 md:h-6 dark:text-red-400" />
                  )}
                </div>
              </div>
            ))}
          </div>
          {!isAnswered && hintInfo.revealedCount > 0 && (
            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm text-amber-900 animate-enter dark:border-amber-800/70 dark:bg-amber-950/30 dark:text-amber-200">
              <div className="flex items-center gap-2 font-bold mb-1">
                <Lightbulb size={16} className="text-amber-500 dark:text-amber-400 shrink-0" />
                <span>提示（已显示 {hintInfo.revealedCount}/{hintInfo.totalChars} 个字符）</span>
              </div>
              <div className="space-y-1 font-mono text-sm sm:text-base tracking-wide">
                {blanks.length === 1 ? (
                  <div>{hintInfo.hints[0]}</div>
                ) : (
                  hintInfo.hints.map((h, idx) =>
                    h ? <div key={idx}>{`填空${idx + 1}：${h}`}</div> : null
                  )
                )}
              </div>
            </div>
          )}
          {!isAnswered && (
            <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 animate-enter pt-4">
              <button
                type="button"
                data-quiz-fill-hint
                aria-keyshortcuts="H"
                onClick={() =>
                  setHintState((prev) => ({
                    key: questionKey,
                    count: (prev.key === questionKey ? prev.count : 0) + 1,
                  }))
                }
                disabled={!hintInfo.hasMore}
                className={`w-full sm:w-auto px-5 py-3 rounded-xl font-bold border transition-all flex items-center justify-center gap-2
                  ${hintInfo.hasMore
                    ? 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100 dark:bg-amber-950/30 dark:border-amber-800/70 dark:text-amber-300 dark:hover:bg-amber-950/50'
                    : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed dark:bg-slate-800/60 dark:border-slate-700 dark:text-slate-600'}`}
              >
                <Lightbulb size={18} />
                <span>{hintInfo.revealedCount === 0 ? '提示' : hintInfo.hasMore ? '再提示一个' : '已全部提示'}</span>
              </button>
              <button
                type="button"
                data-quiz-fill-submit
                data-quiz-action
                onClick={() => onFillSubmit?.({ usedHint: hintInfo.revealedCount > 0 })}
                disabled={!hasAnyFillInput}
                className={buttonClasses(hasAnyFillInput ? 'primary' : 'secondary', 'lg', 'w-full sm:w-auto min-w-36 shadow-pop')}
              >
                确认提交 <CheckSquare size={18} />
              </button>
            </div>
          )}
          {isAnswered && (
            <div data-anime-feedback-card className={`mt-4 rounded-xl border-2 p-4 space-y-2 animate-enter ${
              fillResult.isCorrect
                ? 'border-green-500 bg-green-50 text-green-900 dark:border-green-800/80 dark:bg-green-950/20 dark:text-green-200'
                : 'border-red-500 bg-red-50 text-red-900 dark:border-red-800/80 dark:bg-red-950/20 dark:text-red-200'
            }`}>
              <div className="flex items-center gap-2 font-bold text-sm sm:text-base">
                {fillResult.isCorrect
                  ? <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 shrink-0" />
                  : <XCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0" />}
                <span>
                  {fillResult.isCorrect
                    ? (hintInfo.revealedCount > 0 ? '回答正确（已使用提示，不计入掌握）' : '回答正确')
                    : '回答错误'}
                </span>
              </div>
              <div className="text-sm leading-relaxed space-y-1">
                <div className="font-semibold">正确答案：</div>
                {blanks.map((accepted, idx) => (
                  <div key={idx}>
                    <MemoryKeywordText text={blanks.length === 1 ? accepted.join(' / ') : `填空${idx + 1}：${accepted.join(' / ')}`} keywords={memoryKeywords}/>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="grid gap-3">
            {currentQ.options.map((opt, idx) => {
              let status = 'default';
              if (isQuiz) {
                if (isAnswered) {
                  const isCorrectOption = currentQ.rawAnswer?.includes(idx);
                  const isSelectedOption = selectedIndices.includes(idx);
                  if (currentQ.type === 'multiple') {
                    if (isCorrectOption && isSelectedOption) status = 'correct';
                    else if (!isCorrectOption && isSelectedOption) status = 'wrong';
                    else if (isCorrectOption && !isSelectedOption) status = 'missed';
                    else status = 'default';
                  } else if (isCorrectOption) status = 'correct';
                  else if (isSelectedOption) status = 'wrong';
                  else status = 'dimmed';
                } else if (selectedIndices.includes(idx)) {
                  status = 'selected';
                }
              } else if (suppressAnswerFeedback) {
                if (selectedIndices.includes(idx)) status = 'selected';
              } else if (currentQ.rawAnswer?.includes(idx)) {
                status = 'correct';
              }

              return (
                <button
                  key={idx}
                  data-quiz-option
                  data-qbank-option-result={status}
                  data-qbank-live-feedback={feedbackKey===questionKey&&isQuiz&&isAnswered?true:undefined}
                  aria-keyshortcuts={isQuiz&&!isAnswered&&idx<8?`${idx+1} ${String.fromCharCode(65+idx)}`:undefined}
                  aria-pressed={isQuiz&&!isAnswered?selectedIndices.includes(idx):undefined}
                  onClick={() => onOptionClick(idx)}
                  className={`w-full p-3.5 sm:p-4 md:p-5 rounded-xl text-left border-2 flex items-start gap-3 md:gap-4 group relative
                    ${status === 'default' ? 'border-slate-100 bg-white hover:border-blue-200 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-blue-900/60 dark:hover:bg-slate-850' : ''}
                    ${status === 'selected' ? 'border-blue-500 bg-blue-50 text-blue-900 dark:border-blue-800/80 dark:bg-blue-950/20 dark:text-blue-200' : ''}
                    ${status === 'correct' ? 'border-green-500 bg-green-50 text-green-900 dark:border-green-800/80 dark:bg-green-950/20 dark:text-green-200' : ''}
                    ${status === 'wrong' ? 'border-red-500 bg-red-50 text-red-900 dark:border-red-800/80 dark:bg-red-950/20 dark:text-red-200' : ''}
                    ${status === 'missed' ? 'border-amber-500 bg-amber-100 text-amber-950 shadow-[inset_0_0_0_1px_rgba(217,119,6,0.18)] dark:border-amber-500 dark:bg-amber-950/60 dark:text-amber-100' : ''}
                    ${status === 'dimmed' ? 'bg-white border-slate-100 text-slate-400 dark:bg-slate-900/40 dark:border-slate-850 dark:text-slate-500' : ''}
                    ${status === 'default' ? 'text-slate-700 dark:text-slate-300' : ''}`}
                >
                  <div className={`mt-0.5 w-7 h-7 sm:w-6 sm:h-6 rounded-full flex items-center justify-center text-xs font-bold border transition-colors shrink-0
                    ${status === 'selected' ? 'bg-blue-500 border-blue-500 text-white dark:bg-blue-600 dark:border-blue-600' : ''}
                    ${status === 'correct' ? 'bg-green-500 border-green-500 text-white dark:bg-green-600 dark:border-green-600' : ''}
                    ${status === 'wrong' ? 'bg-red-500 border-red-500 text-white dark:bg-red-600 dark:border-red-600' : ''}
                    ${status === 'default' || status === 'dimmed' ? 'bg-white border-slate-300 text-slate-500 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-400' : ''}`}
                  >
                    {String.fromCharCode(65 + idx)}
                  </div>
                  <span className="flex-1 text-sm sm:text-base md:text-lg leading-snug"><MemoryKeywordText text={opt} keywords={status==='correct'?memoryKeywords:undefined}/></span>
                  {status === 'correct' && <span className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-green-700 dark:text-green-300"><CheckCircle className={(feedbackKey===questionKey?'qbank-result-icon ':'')+'w-5 h-5 dark:text-green-400'} />正确</span>}
                  {status === 'wrong' && <span className="ml-auto inline-flex items-center gap-1 rounded-lg border border-red-400 bg-red-200 px-2 py-1 text-xs font-extrabold text-red-950 dark:border-red-700 dark:bg-red-900 dark:text-red-100"><XCircle className={(feedbackKey===questionKey?'qbank-result-icon ':'')+'w-5 h-5 dark:text-red-400'} />错选</span>}
                  {status === 'missed' && <span className="ml-auto rounded-lg border border-amber-500 bg-amber-200 px-2 py-1 text-xs font-extrabold text-amber-950 dark:border-amber-700 dark:bg-amber-900 dark:text-amber-100">! 漏选</span>}
                </button>
              );
            })}
          </div>
          {multipleFeedback && (
            <div role="status" aria-live="polite" data-multiple-answer-feedback data-anime-feedback-card
              className={`mt-4 rounded-2xl border-2 p-4 sm:p-5 animate-enter ${
                multipleMissing.length === 0 && multipleWrong.length === 0
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-100'
                  : 'border-amber-500 bg-amber-50 text-amber-950 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100'
              }`}>
              <div className="flex items-center gap-2 text-base sm:text-lg font-extrabold">
                {multipleMissing.length === 0 && multipleWrong.length === 0 ? <CheckCircle className="w-6 h-6 shrink-0 text-emerald-600 dark:text-emerald-400"/> : <XCircle className="w-6 h-6 shrink-0 text-amber-600 dark:text-amber-400"/>}
                <span>{multipleMissing.length === 0 && multipleWrong.length === 0 ? '回答完全正确' : multipleWrong.length && multipleMissing.length ? '漏选且错选' : multipleWrong.length ? '存在错选' : '回答不完整 · 漏选'}</span>
              </div>
              {multipleWrong.length > 0 && <p className="mt-2 text-sm font-semibold">错选：{multipleLetters(multipleWrong)}</p>}
              {multipleMissing.length > 0 && <p className="mt-1 text-sm font-semibold">漏选：{multipleLetters(multipleMissing)}</p>}
              <p className="mt-2 text-sm">正确答案：{multipleLetters(multipleCorrect)}</p>
            </div>
          )}
          {isQuiz && !isAnswered && currentQ.type === 'multiple' && (
            <div className="flex justify-end gap-2 animate-enter pt-4">
              {onToggleAll && !!currentQ.options.length && (
                <button type="button" data-quiz-action aria-keyshortcuts="0 Q" onClick={onToggleAll}
                  className={buttonClasses('secondary', 'lg', 'flex-1 sm:flex-none whitespace-nowrap')}>
                  {allOptionsSelected ? '取消全选' : '一键全选'}
                </button>
              )}
              <button
                type="button"
                data-quiz-action
                aria-keyshortcuts="Enter"
                onClick={() => onSubmit()}
                className={buttonClasses(selectedIndices.length > 0 ? 'primary' : 'secondary', 'lg', 'flex-1 sm:flex-none whitespace-nowrap sm:min-w-36 shadow-pop')}
              >
                确认提交 <CheckSquare size={18} />
              </button>
            </div>
          )}
        </>
      )}
      </div>
    </div>
  );
});
