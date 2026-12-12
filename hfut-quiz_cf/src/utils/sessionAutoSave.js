// 每个快照只能提交一次。切题、重置或退出时可取消，防止旧快照覆盖新进度。
export function scheduleSessionSave(save, doc = document, win = window) {
  let pending = true;
  const onVisibility = () => {
    if (doc.hidden) flush();
  };
  function cancel() {
    if (!pending) return;
    pending = false;
    win.clearTimeout(timer);
    doc.removeEventListener('visibilitychange', onVisibility);
    win.removeEventListener('pagehide', flush);
  }
  function flush() {
    if (!pending) return;
    cancel();
    save();
  }
  const timer = win.setTimeout(flush, 500);
  doc.addEventListener('visibilitychange', onVisibility);
  win.addEventListener('pagehide', flush);
  if (doc.hidden) flush();
  return cancel;
}
