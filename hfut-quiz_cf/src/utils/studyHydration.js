// Reading durable study data must not silently turn storage failures into empty progress.
// Migration is deferred to normal persistence, after the complete snapshot was read.
export async function readStudyValue(key, fallback, {readIndexed, readLegacy}) {
  const stored=await readIndexed(key);
  const raw=stored==null?readLegacy(key):null;
  const value=stored??(raw==null?fallback:JSON.parse(raw));
  const valid=Array.isArray(fallback)
    ? Array.isArray(value)||(key.endsWith('Ids')&&value instanceof Set)
    : value!==null&&typeof value==='object'&&!Array.isArray(value);
  if(!valid)throw new Error('Invalid local study data: '+key);
  return value;
}
export async function readStudySnapshot(defaults, readers, onProgress) {
  let completed=0;
  const total=Object.keys(defaults).length;
  const entries=await Promise.all(Object.entries(defaults).map(async ([key,fallback])=>{
    try {
      return [key,await readStudyValue(key,fallback,readers)];
    } finally {
      completed++;
      onProgress?.({key,completed,total});
    }
  }));
  return Object.fromEntries(entries);
}
