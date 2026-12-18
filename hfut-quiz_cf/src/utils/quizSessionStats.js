export function formatQuizDuration(totalSeconds) {
  const safeSeconds = Number.isFinite(totalSeconds) && totalSeconds > 0 ? Math.floor(totalSeconds) : 0;
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function computeQuizSessionStats(questions, answerResults) {
  const list = Array.isArray(questions) ? questions : [];
  const results = answerResults && typeof answerResults === 'object' ? answerResults : {};
  let correct = 0;
  let wrong = 0;
  for (const question of list) {
    const status = question?.id != null ? results[question.id] : undefined;
    if (status === 'correct') correct += 1;
    else if (status === 'wrong') wrong += 1;
  }
  const total = list.length;
  const answered = correct + wrong;
  const remaining = Math.max(0, total - answered);
  const accuracy = answered > 0 ? Math.round((correct / answered) * 100) : null;
  return { total, correct, wrong, answered, remaining, accuracy };
}

export function formatAvgPace(elapsedSeconds, answeredCount) {
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds < 0 || !Number.isFinite(answeredCount) || answeredCount <= 0) {
    return '—';
  }
  const avgSeconds = Math.round(elapsedSeconds / answeredCount);
  if (avgSeconds < 60) {
    return `${avgSeconds}秒/题`;
  }
  const minutes = Math.floor(avgSeconds / 60);
  const remSeconds = avgSeconds % 60;
  return `${minutes}分${String(remSeconds).padStart(2, '0')}秒/题`;
}
