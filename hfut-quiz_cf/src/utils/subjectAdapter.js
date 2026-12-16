export const getSubjectById = (subjects, subjectId) => {
  if (!subjectId) return null;
  return subjects.find((s) => s.id === subjectId) || null;
};

export const getSubjectChapterOptions = (subject, privateBankSummary) => {
  if (!subject) return [];
  // The authorized Worker is authoritative, including when the bank opens offline.
  if (subject.privateBank && subject.bankId && privateBankSummary?.bankId === subject.bankId && Array.isArray(privateBankSummary.chapters)) {
    return privateBankSummary.chapters.map(({id, name, count}) => ({id, name, count}));
  }
  if (Array.isArray(subject.lectures)) {
    return subject.lectures.map((x) => ({ id: x.id, name: x.name }));
  }
  if (Array.isArray(subject.chapters)) {
    return subject.chapters.map((x) => ({ id: x.id, name: x.name }));
  }
  return [];
};
