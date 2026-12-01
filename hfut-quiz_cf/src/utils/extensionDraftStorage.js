// Extension handoff data is shared through localStorage across tabs/PWA contexts.
// sessionStorage remains the preferred same-tab path for backward compatibility.
export function readExtensionDraftValue(key,sessionStore=globalThis.sessionStorage,localStore=globalThis.localStorage){
 for(const store of [sessionStore,localStore]){
  try{const value=store?.getItem(key);if(value)return value;}catch{}
 }
 return null;
}
export function clearExtensionDraftValue(key,sessionStore=globalThis.sessionStorage,localStore=globalThis.localStorage){
 for(const store of [sessionStore,localStore]){
  try{store?.removeItem(key);}catch{}
 }
}
