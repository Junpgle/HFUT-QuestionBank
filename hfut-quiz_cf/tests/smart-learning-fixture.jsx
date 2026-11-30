import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import SmartLearning from '../src/components/SmartLearning';
import '../src/index.css';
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
  function toggleFavorite(id){
    setFavoriteIds(prev=>{const next=new Set(prev);if(next.has(id))next.delete(id);else next.add(id);return next;});
  }
  return <SmartLearning subject={subject} subjectName="测试题库" bank={bank} user={null} wrongIds={empty} brushedIds={empty} favoriteIds={favoriteIds} onToggleFavorite={toggleFavorite} onBack={()=>{}} onAttempt={a=>window.__learningAttempts.push(a)}/>;
}
createRoot(document.getElementById('root')).render(<React.StrictMode><Fixture/></React.StrictMode>);
