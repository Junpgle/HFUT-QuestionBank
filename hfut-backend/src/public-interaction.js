// All legacy public discussion endpoints are retired for both guests and signed-in users.
export function publicInteractionRetired(path) {
  let decoded=String(path);
  try{decoded=decodeURIComponent(decoded);}catch{}
  return /^\/api\/(?:comments|explanations|thread|batch-threads)(?:\/|$)/i.test(decoded);
}
