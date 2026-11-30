// Explicit redirect context, limited to known in-app routes.
export function privacyReturnPath(hash){
 const [path,query='']=String(hash||'').replace(/^#/,'').split('?');
 const params=new URLSearchParams(query);
 if(path==='/'&&params.get('import')==='extension')return '/?import=extension';
 if(path==='/'&&params.get('view')==='bank-square'&&params.get('contribute')==='extension')return '/?view=bank-square&contribute=extension';
 return path==='/report'?'/report':'/';
}
export function privacyRedirect(){
 if(window.location.hash.startsWith('#/account'))return;
 const from=privacyReturnPath(window.location.hash);
 window.location.hash='/account?reason=privacy&return='+encodeURIComponent(from);
}
export function privacyNavigation(hash){
 const query=new URLSearchParams(String(hash||'').split('?')[1]||'');
 return {required:query.get('reason')==='privacy',returnTo:privacyReturnPath(query.get('return'))};
}
