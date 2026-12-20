// Extension handoff data is shared through localStorage across tabs/PWA contexts.
// sessionStorage remains the preferred same-tab path for backward compatibility.
export function readExtensionDraftValue(key,sessionStore=globalThis.sessionStorage,localStore=globalThis.localStorage){
 try{const value=sessionStore?.getItem(key);if(value)return value;}catch{ /* ignore */ }
 try{
  const value=localStore?.getItem(key);
  if(!value)return null;
  // Promote the persistent fallback into this tab so later same-tab reads stay consistent.
  try{sessionStore?.setItem(key,value)}catch{ /* ignore */ }
  return value;
 }catch{return null;}
}
export function clearExtensionDraftValue(key,sessionStore=globalThis.sessionStorage,localStore=globalThis.localStorage){
 for(const store of [sessionStore,localStore]){
  try{store?.removeItem(key);}catch{ /* ignore */ }
 }
}
