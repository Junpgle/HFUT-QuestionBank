import {mergeJournalWrite} from './progressSync.js';

// 由串行写队列调用。前一次写入失败时，内存里的 previous 已超前于磁盘。
// 只记住失败前已处理的操作编号，下一次以最新快照补写，避免重放已撤销的编辑。
export async function writeJournalWithRecovery(failures, previous, next, mode, cloud, ack, write, normalizeView=view=>view) {
  const uid = String(next.userId);
  const failed = failures.get(uid);
  const base = failed ? failed.base : previous;
  const confirmed = failed ? [...new Set([...failed.ack, ...ack])] : ack;
  const remote = mode === 'remote' ? {cloud, lastPull: next.lastPull} : failed?.remote;
  try {
    const result = await write(stored => {
      // 另一标签页已经拉取更新的云端快照时，不能用较早的失败响应覆盖它。
      if (remote && (mode === 'remote' || !(stored?.lastPull > remote.lastPull))) {
        return mergeJournalWrite(stored, base, next, 'remote', remote.cloud, confirmed, normalizeView);
      }
      const local = stored?.lastPull > next.lastPull ? {...next, lastPull: stored.lastPull} : next;
      return mergeJournalWrite(stored, base, local, mode, cloud, ack, normalizeView);
    });
    failures.delete(uid);
    return result;
  } catch (error) {
    failures.set(uid, {
      base: failed ? base : {pending: (previous?.pending || []).map(({id}) => ({id}))},
      ack: confirmed,
      remote,
    });
    throw error;
  }
}
