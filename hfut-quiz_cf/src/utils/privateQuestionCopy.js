const COPY_NOISE_CHARS='▒▓░█╳※⌁⟡¤§∆Ж';

export function blockPrivateQuestionCopy(event){
  event.preventDefault();
  const length=Math.max(64,Math.min(1600,String(event.currentTarget?.textContent||'').length));
  const noise=Array.from({length},()=>COPY_NOISE_CHARS[Math.floor(Math.random()*COPY_NOISE_CHARS.length)]).join('');
  event.clipboardData?.setData('text/plain',noise);
}
