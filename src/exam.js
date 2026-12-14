// The IoT endterm this revision is built for: Thursday 17 December 2026
export const EXAM = { date: new Date(2026, 11, 17), label: 'Thursday 17/12' };

export function daysLeft(now = new Date()) {
  const a = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((EXAM.date - a) / 86400000);
}

export function countdownText(now) {
  const d = daysLeft(now);
  if (d > 1) return `${d} days left`;
  if (d === 1) return 'Tomorrow';
  if (d === 0) return 'Today. Good luck';
  return 'Exam done';
}

export function examBadge(cls = '') {
  return `<div class="exam ${cls}"><span class="exam__k">IOT ENDTERM REVISION</span><b class="exam__d">${EXAM.label}</b><em class="exam__c">${countdownText()}</em></div>`;
}
