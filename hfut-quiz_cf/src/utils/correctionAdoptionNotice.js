// Read receipts belong to the current account and this browser, not study sync.
const prefix='qbank_correction_adopted_seen_v1:';
const validId=id=>typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id);
export const correctionNoticeKey=uid=>prefix+String(uid);
const memorySeen=new Map();
export function readSeenCorrections(uid,storage){
 const key=correctionNoticeKey(uid),seen=new Set(memorySeen.get(key)||[]);
 try{
  const raw=JSON.parse(storage.getItem(key)||'[]');
  if(Array.isArray(raw))for(const id of raw)if(validId(id))seen.add(id);
 }catch{ /* ignore */ }
 return seen;
}
export function unseenAdoptedIds(rows,seen){
 return Array.isArray(rows)?[...new Set(rows.filter(r=>r?.status==='merged'&&validId(r.id)&&!seen.has(r.id)).map(r=>r.id))]:[];
}
export function acknowledgeCorrections(uid,ids,storage){
 const key=correctionNoticeKey(uid),seen=readSeenCorrections(uid,storage);
 for(const id of ids)if(validId(id))seen.add(id);
 memorySeen.set(key,seen);
 try{storage.setItem(key,JSON.stringify([...seen]));}catch{ /* ignore */ }
 return seen;
}
export const correctionsLink='#/account?section=corrections';
export function shouldFocusCorrections(hash){
 return new URLSearchParams(String(hash||'').split('?')[1]||'').get('section')==='corrections';
}
