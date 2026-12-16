import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import SmartLearning from '../src/components/SmartLearning';
import {QuizSidebar} from '../src/components/QuizSidebar';
import {QuizNavControls} from '../src/components/QuizNavControls';
import {QuizMobileTopBar} from '../src/components/QuizMobileTopBar';
import {QuizQuestionPanel} from '../src/components/QuizQuestionPanel';
import {DashboardPage} from '../src/components/DashboardPage';
import {DashboardNavActions} from '../src/components/DashboardNav';
import {NavBar} from '../src/components/layout/NavBar.jsx';
import {Button} from '../src/components/ui/Button.jsx';
import {HashRouter} from 'react-router-dom';
import {DashboardMainContentShell} from '../src/components/DashboardMainContentShell';
import {StudyCompletion} from '../src/components/StudyCompletion';
import {DashboardSearchPanel} from '../src/components/DashboardSearchPanel';
import {QuestionBankBrowse} from '../src/components/QuestionBankBrowse';
import {FeatureGuide,useFeatureGuide} from '../src/components/FeatureGuide.jsx';
import {UpdateNoticeModal} from '../src/components/UpdateNoticeModal';
import '../src/index.css';
import {useQuestionScrollReset} from '../src/utils/studyMotion';
import {installPointerGuard} from '../src/utils/pointerGuard.js';
installPointerGuard();
const bank={1:[
{id:'MG-1',type:'single',question:'测试单选：首题',options:['正确选项甲','错误选项乙'],rawAnswer:[0],explanation:'测试解析甲',category:'第一章'},
{id:'MG-2',type:'multiple',question:'测试多选：第二题',options:['正确选项丙','正确选项丁','错误选项戊'],rawAnswer:[0,1],explanation:'测试解析丙',category:'第一章'},
{id:'MG-3',type:'fill',question:'测试填空：第三题___',options:['答案庚'],rawAnswer:[0],explanation:'测试解析庚',category:'第二章'},
{id:'MG-4',type:'big',question:'测试简答：第四题',options:['参考要点辛'],rawAnswer:[0],explanation:'测试解析辛',category:'第二章'},
{id:'MG-5',type:'judgment',question:'测试判断：第五题',options:['正确','错误'],rawAnswer:[1],explanation:'测试解析壬',category:'第二章'}
]};
if(new URLSearchParams(location.search).has('large')){
  for(let i=6;i<=100;i++)bank[1].push({id:'MG-'+i,type:'single',question:'测试题 '+i,options:['正确','错误'],rawAnswer:[0],explanation:'测试解析',category:'第二章'});
}
if(new URLSearchParams(location.search).has('keywords')){
  bank[1][0].memoryKeywords=['首题','正确选项甲','测试解析甲'];
  bank[1][3].memoryKeywords=['第四题','参考要点辛','测试解析辛'];
}
const translationMode=new URLSearchParams(location.search).get('translation');
const subject=translationMode==='english'?'english-culture':'maogai';
if(translationMode==='english'){
  bank[1].forEach((q,i)=>{q.id='ENG-CUL-'+(i+1);});
  bank[1][0].question='Scotland was unified with England.';
  bank[1][0].memoryKeywords=['Scotland','England'];
}else if(translationMode==='chinese'){
  bank[1][0].question='测试单选：SWOT 分析';
  bank[1][0].memoryKeywords=['SWOT'];
}
const empty=new Set();
window.__learningAttempts=[];
function Fixture(){
  const [favoriteIds,setFavoriteIds]=useState(new Set());
  const [attemptHistory,setAttemptHistory]=useState([]);
  const echoHistory=new URLSearchParams(location.search).has('cram-history');
  if(echoHistory)window.__clearCramHistory=()=>setAttemptHistory([]);
  function recordAttempt(a){
    window.__learningAttempts.push(a);
    if(echoHistory)setAttemptHistory(prev=>[{id:a.attemptId,questionId:a.questionId,action:'answer',source:a.source,exam:a.exam,isCorrect:a.personalCorrect,timestamp:a.timestamp},...prev]);
  }
  function toggleFavorite(id){
    setFavoriteIds(prev=>{const next=new Set(prev);if(next.has(id))next.delete(id);else next.add(id);return next;});
  }
  return <SmartLearning subject={subject} subjectName="测试题库" bank={bank} user={null} wrongIds={empty} brushedIds={empty} favoriteIds={favoriteIds} onToggleFavorite={toggleFavorite} onBack={()=>{}} attemptHistory={attemptHistory} onAttempt={recordAttempt}/>;
}
function WideQuizFixture(){
  const [index,setIndex]=useState(0);
  const [selection,setSelection]=useState([]);
  const [mobileFooter,setMobileFooter]=useState(null),[mobileAnswered,setMobileAnswered]=useState(false);
  const actualPanel=new URLSearchParams(location.search).has('motion-demo');
  const longPanel=new URLSearchParams(location.search).has('long-panel');
  const mobileLayout=new URLSearchParams(location.search).has('mobile-layout');
  const privateLoadDemo=new URLSearchParams(location.search).has('private-load-demo');
  const scrollRef=useQuestionScrollReset(index);
  const preserveAnswers=new URLSearchParams(location.search).has('preserve-answers');
  const [storedSelections,setStoredSelections]=useState({});
  const [privateLoading,setPrivateLoading]=useState(false);
  const go=i=>{
    setSelection(preserveAnswers?(storedSelections[i]||[]):[]);setMobileAnswered(false);setIndex(i);
    if(privateLoadDemo){setPrivateLoading(true);window.setTimeout(()=>setPrivateLoading(false),160);}
  };
  const choose=i=>{setSelection([i]);if(preserveAnswers)setStoredSelections(prev=>({...prev,[index]:[i]}));};
  const isQuiz=new URLSearchParams(location.search).get('wide-quiz')!=='memorize';
  const next=()=>go(Math.min(bank[1].length-1,index+1));
  const mobileQ=bank[1][index];
  const chooseMobile=i=>{if(!isQuiz||mobileAnswered)return;if(mobileQ.type==='multiple')setSelection(prev=>prev.includes(i)?prev.filter(x=>x!==i):[...prev,i]);else{setSelection([i]);setMobileAnswered(true);}};
  const toggleAllMobile=()=>{if(!isQuiz||mobileAnswered||mobileQ.type!=='multiple')return;const indices=mobileQ.options.map((_,i)=>i);setSelection(prev=>indices.every(i=>prev.includes(i))?[]:indices);};
  const submitMobile=()=>{if(selection.length)setMobileAnswered(true);};
  if(mobileLayout)return <div data-wide-study="quiz" className="h-screen flex flex-col md:flex-row">
    <QuizSidebar questions={bank[1]} currentIndex={index} answerResults={{}} currentMode={isQuiz?'quiz':'memorize'} isQuiz={isQuiz} onExit={()=>{}} onChangeQuestion={go}/>
    <div className="flex-1 flex flex-col h-full min-h-0 relative">
      <QuizMobileTopBar currentIndex={index} total={bank[1].length} onExit={()=>{}}/>
      <div ref={scrollRef} data-testid="quiz-question-scroll" className="flex-1 min-h-0 overflow-y-auto p-4 md:p-8 lg:p-12 flex items-start justify-center">
        <div className="w-full max-w-5xl space-y-6 md:space-y-8">
          <div data-wide-study-grid className="grid md:grid-cols-3 gap-4 md:gap-6 items-start">
            <QuizQuestionPanel currentQ={mobileQ} motionIndex={index} isQuiz={isQuiz} isAnswered={mobileAnswered} selectedIndices={selection} onOptionClick={chooseMobile} onToggleAll={toggleAllMobile} onSubmit={submitMobile}/>
            <QuizNavControls currentIndex={index} total={bank[1].length} isQuiz={isQuiz} onPrev={()=>go(Math.max(0,index-1))} onNext={next} onMemorizeNext={next} mobileFooter={mobileFooter} questionType={mobileQ.type} optionCount={mobileQ.options?.length||0} selectedIndices={selection} isAnswered={mobileAnswered} onOptionClick={chooseMobile} onToggleAll={toggleAllMobile} onSubmit={submitMobile}/>
          </div>
          {longPanel&&<div style={{height:1600}} data-testid="long-question-tail"/>}
        </div>
      </div>
      <div ref={setMobileFooter} data-testid="quiz-mobile-footer" className="md:hidden shrink-0 z-10 empty:hidden"/>
    </div>
  </div>;
  return <div data-wide-study="quiz" className="h-screen flex flex-col md:flex-row">
    <QuizSidebar questions={bank[1]} currentIndex={index} answerResults={{}} currentMode={isQuiz?"quiz":"memorize"} isQuiz={isQuiz} onExit={()=>{}} onChangeQuestion={go}/>
    <div ref={scrollRef} data-testid="quiz-question-scroll" className={'flex-1 p-4 '+(longPanel?'overflow-y-auto min-h-0':'')}>
      {privateLoading?(
        <div data-testid="private-question-loading" role="status" className="min-h-[55vh] flex items-center justify-center text-sm text-slate-500">正在从私密题库安全读取当前题目…</div>
      ):(
        <>
          <div data-wide-study-grid className="grid md:grid-cols-3 gap-4 md:gap-6 items-start">
            {actualPanel?<QuizQuestionPanel currentQ={bank[1][index]} motionIndex={index} onSwipeQuestion={d=>{const i=index+d;if(i>=0&&i<bank[1].length)go(i);}} isQuiz={isQuiz} isAnswered={selection.length>0} selectedIndices={selection} onOptionClick={choose}/>:<div className="md:col-span-2"><h2>测试第{index+1}题</h2></div>}
            <QuizNavControls currentIndex={index} total={bank[1].length} isQuiz={isQuiz} onPrev={()=>go(Math.max(0,index-1))} onNext={next} onMemorizeNext={next}/>
          </div>
          {longPanel&&<div style={{height:1600}} aria-hidden="true"/>}
        </>
      )}
    </div>
  </div>;
}
function ToolbarFixture(){
  const [favorite,setFavorite]=useState(false),[mastered,setMastered]=useState(false);
  const currentQ={...bank[1][0],category:'第一章 基础知识综合训练'};
  return <div className="mx-auto w-full max-w-[800px] p-2">
    <QuizQuestionPanel currentQ={currentQ} isQuiz={false} isAnswered selectedIndices={[]}
      isFavorited={favorite} onToggleFavorite={()=>setFavorite(v=>!v)}
      isMastered={mastered} onToggleMastered={()=>setMastered(v=>!v)} correctStreak={1} masterThreshold={3}
      headerAction={<button type="button" className="shrink-0 rounded-xl border px-3 py-1.5 text-xs">题库搜索</button>}/>
  </div>;
}
const fixtureBanks=[
  {id:'course-1',name:'测试课程',fullName:'测试课程完整名称'},
  {id:'course-2',name:'创新创业',fullName:'创新创业基础题库'},
  {id:'course-3',name:'文物精品',fullName:'文物精品与中国文化'},
];
// 与 App.jsx 的课程主页结构一致：全局导航栏（课程标题 + 右侧操作区）固定在顶部，内容区随 #root 统一滚动。
function DashboardFixture(){
  const [show,setShow]=useState(false);
  const [activeId,setActiveId]=useState('course-1');
  const [backCount,setBackCount]=useState(0);
  const activeBank=fixtureBanks.find(item=>item.id===activeId)||fixtureBanks[0];
  return <HashRouter><div className="flex min-h-full flex-col" data-bank-back-count={backCount}>
    <NavBar fullscreen={false} activeTab="/square" currentBank={{...activeBank,banks:fixtureBanks,onSelect:setActiveId,onBack:()=>setBackCount(n=>n+1)}}
      actions={<DashboardNavActions currentUser={{username:'测试用户'}} onToggleSearch={()=>setShow(true)} setThemeMode={()=>{}}/>}/>
    <div className="min-h-0 flex-1">
    <DashboardPage>
    <DashboardMainContentShell><div style={{minHeight:1500}}>课程练习内容</div></DashboardMainContentShell>
  </DashboardPage>
  <UpdateNoticeModal open={show} currentVersion="5.9.1" remoteVersionInfo={{version:'5.10.0',log:'<!-- internal release marker -->\n\n### 新功能\n- **题库速览** by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/91\n\n<details><summary>详细说明</summary><p>安全 HTML</p></details>\n\n<script>window.qbankUnsafeRelease = true</script>\n\n'+('- 测试日志\n'.repeat(80))+'\n**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.9.1...v5.10.0'}} onClose={()=>setShow(false)}/>
    </div>
  </div></HashRouter>;
}
const emptyHistory=[];
const privateBrowseProvider={
  browse:async ({options})=>{
    const rows=bank[1].map((q,index)=>({q,id:q.id,chapterId:1,number:index+1}));
    const result=rows.filter(({q,number})=>(options.type==='all'||q.type===options.type)&&
      (options.chapter==='all'||options.chapter==='1')&&(!options.keyword||String(number)===options.keyword||q.question.includes(options.keyword)));
    return {total:result.length,rows:result.map(({id,chapterId,number})=>({id,chapterId,number,groupLabel:null}))};
  },
  getQuestion:async id=>{window.__privateBrowseReads.push(id);return bank[1].find(q=>q.id===id)||null;}
};
window.__privateBrowseReads=[];
function BrowseFixture(){
  const [favoriteIds,setFavoriteIds]=useState(new Set());
  function toggleFavorite(id){setFavoriteIds(prev=>{const next=new Set(prev);if(next.has(id))next.delete(id);else next.add(id);return next;});}
  const isPrivate=new URLSearchParams(location.search).has('private-browse');
  return <div className="h-screen w-full"><QuestionBankBrowse provider={isPrivate?privateBrowseProvider:undefined} chapterOptions={[{id:1,name:'第一章'}]} bank={isPrivate?undefined:bank} subject={subject} subjectName="测试题库" user={{id:'guide-test-user'}} favoriteIds={favoriteIds} wrongIds={empty} masteredIds={empty} attemptHistory={emptyHistory} onToggleFavorite={toggleFavorite} onBack={()=>{}}/></div>;
}
function ContextGuidesFixture(){
  const wrongGuide=useFeatureGuide('wrong-notebook','guide-test-user');
  const favoriteGuide=useFeatureGuide('favorite-notebook','guide-test-user');
  return <div className="min-h-screen p-4">
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={wrongGuide.showOnce}>模拟答错</button>
      <button type="button" onClick={favoriteGuide.showOnce}>模拟收藏</button>
    </div>
    <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2">
      <FeatureGuide variant="toast" visible={wrongGuide.visible} title="错题会自动收录" description="答错的题目会进入「错题攻坚」，回到课程主页即可集中复习。" actionLabel="知道了" onAction={wrongGuide.dismiss} onDismiss={wrongGuide.dismiss} testId="guide-wrong"/>
      <FeatureGuide variant="toast" visible={favoriteGuide.visible} title="收藏的题目可以集中复习" description="收藏会在课程主页的「我的收藏」中统一展示，适合整理考前重点。" actionLabel="知道了" onAction={favoriteGuide.dismiss} onDismiss={favoriteGuide.dismiss} testId="guide-favorite"/>
    </div>
  </div>;
}
function MotionFixture(){
  const [results,setResults]=useState(bank[1].slice(0,3)),[open,setOpen]=useState(false);
  const [keyword,setKeyword]=useState(''),[filters,setFilters]=useState({lectureId:0,type:'all',includeAnswered:true,includeUnanswered:true});
  return <div className="p-4">
    <button onClick={()=>setResults(r=>[...r].reverse())}>重排结果</button>
    <button onClick={()=>setOpen(true)}>打开结算</button>
    <DashboardSearchPanel open embedded searchKeyword={keyword} setSearchKeyword={setKeyword} searchFilters={filters} setSearchFilters={setFilters} chapterOptions={[]} performSearch={()=>{}} searchResults={results} showSearchResults setSearchResults={setResults} setShowSearchResults={()=>{}} openSearchQuestion={()=>{}} favoriteIds={empty}/>
    {open&&<StudyCompletion summary={{total:5,correct:3,wrong:1,memorize:false}} onClose={()=>setOpen(false)}/>}
  </div>;
}
const params=new URLSearchParams(location.search);
createRoot(document.getElementById('root')).render(<React.StrictMode>{params.has('motion-fixture')?<MotionFixture/>:params.has('dashboard')?<DashboardFixture/>:params.has('toolbar')?<ToolbarFixture/>:params.has('wide-quiz')?<WideQuizFixture/>:params.has('browse')?<BrowseFixture/>:params.has('guide-actions')?<ContextGuidesFixture/>:<Fixture/>}</React.StrictMode>);
