// Literal, longest-first matching. No HTML insertion, regular-expression
// interpolation, case folding or changes to original question text.
export function splitMemoryKeywords(value,keywords){
  const text=String(value??'');
  if(!Array.isArray(keywords)||!keywords.length||!text)return [{text,highlight:false}];
  const terms=[...new Set(keywords.filter(k=>typeof k==='string'&&k.trim()))].sort((a,b)=>b.length-a.length);
  const parts=[];
  let at=0;
  while(at<text.length){
    let index=-1,term='';
    for(const k of terms){let i=text.indexOf(k,at);while(i>=0&&((/^[A-Za-z0-9]/.test(k)&&/[A-Za-z0-9]/.test(text[i-1]||''))||(/[A-Za-z0-9]$/.test(k)&&/[A-Za-z0-9]/.test(text[i+k.length]||''))))i=text.indexOf(k,i+1);if(i>=0&&(index<0||i<index)){index=i;term=k;}}
    if(index<0){parts.push({text:text.slice(at),highlight:false});break;}
    if(index>at)parts.push({text:text.slice(at,index),highlight:false});
    parts.push({text:term,highlight:true});
    at=index+term.length;
  }
  return parts;
}

// Transform only Markdown text nodes. Links, code and image alt text are
// deliberately untouched so citations, URLs and Markdown syntax stay intact.
export function remarkMemoryKeywords({keywords}={}){
  return tree=>{
    if(!Array.isArray(keywords)||!keywords.length)return;
    function visit(node){
      if(!node||!Array.isArray(node.children)||['link','linkReference','definition','code','inlineCode','image','imageReference','html'].includes(node.type))return;
      node.children=node.children.flatMap(child=>{
        if(child.type!=='text'){visit(child);return [child];}
        const parts=splitMemoryKeywords(child.value,keywords);
        if(!parts.some(p=>p.highlight))return [child];
        return parts.map(p=>p.highlight?{type:'emphasis',data:{hName:'mark'},children:[{type:'text',value:p.text}]}:{type:'text',value:p.text});
      });
    }
    visit(tree);
  };
}
