import { allQuotientQuestions, getAssessment, getQuotient, QUOTIENTS } from './data';
import type { AnyRecord, AppState, AssessmentRecord, Question, QuotientResult } from './types';

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function dayKey(ts = Date.now()): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function localDateLabel(ts = Date.now()): string {
  const d = new Date(ts);
  const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  return `${d.getMonth() + 1}月${d.getDate()}日 · ${weekdays[d.getDay()]}`;
}

export function formatTime(ts: number): string {
  const d = new Date(ts);
  return `${d.getMonth() + 1}月${d.getDate()}日 ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function relativeTime(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  if (dayKey(ts) === dayKey(now.getTime())) return `今天 ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  const y = new Date(now.getTime() - 24 * 3600 * 1000);
  if (dayKey(ts) === dayKey(y.getTime())) return `昨天 ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  if (d.getFullYear() === now.getFullYear()) return `${d.getMonth() + 1}月${d.getDate()}日`;
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
}

export function greetingOf(hour = new Date().getHours()): string {
  if (hour < 5) return '夜深了';
  if (hour < 11) return '早上好';
  if (hour < 14) return '中午好';
  if (hour < 18) return '下午好';
  return '晚上好';
}

export function createId(prefix = 'r'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return `${prefix}_${crypto.randomUUID()}`;
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function activeDays(state: AppState): Set<string> {
  const days = new Set<string>();
  state.records.forEach((r) => days.add(dayKey(r.ts)));
  state.practice.forEach((p) => days.add(dayKey(p.ts)));
  Object.values(state.daily).forEach((d) => days.add(dayKey(d.ts)));
  return days;
}

export function currentStreak(state: AppState): number {
  const days = activeDays(state);
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  if (!days.has(dayKey(cursor.getTime()))) cursor.setDate(cursor.getDate() - 1);
  let count = 0;
  while (days.has(dayKey(cursor.getTime()))) {
    count += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return count;
}

export function activityCounts(state: AppState, days = 30): { date: string; day: number; count: number; today: boolean }[] {
  const counts: Record<string, number> = {};
  state.records.forEach((r) => (counts[dayKey(r.ts)] = (counts[dayKey(r.ts)] || 0) + 1));
  state.practice.forEach((p) => (counts[dayKey(p.ts)] = (counts[dayKey(p.ts)] || 0) + 1));
  Object.values(state.daily).forEach((d) => (counts[dayKey(d.ts)] = (counts[dayKey(d.ts)] || 0) + 1));
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const out = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = dayKey(d.getTime());
    out.push({ date: key, day: d.getDate(), count: counts[key] || 0, today: i === 0 });
  }
  return out;
}

export function sortedRecords(state: AppState): AnyRecord[] {
  return [...state.records, ...state.practice, ...state.papers].sort((a, b) => b.ts - a.ts);
}

export function latestQuotientRecords(records: AssessmentRecord[]): Record<string, AssessmentRecord> {
  const latest: Record<string, AssessmentRecord> = {};
  records
    .filter((r) => r.kind === 'quotient')
    .sort((a, b) => a.ts - b.ts)
    .forEach((r) => (latest[r.assessmentId] = r));
  return latest;
}

export function latestAssessmentRecords(records: AssessmentRecord[]): Record<string, AssessmentRecord> {
  const latest: Record<string, AssessmentRecord> = {};
  records
    .sort((a, b) => a.ts - b.ts)
    .forEach((r) => (latest[r.assessmentId] = r));
  return latest;
}

export function quotientCoverage(records: AssessmentRecord[]): number {
  return Object.keys(latestQuotientRecords(records)).filter((key) => QUOTIENTS.some((q) => q.key === key)).length;
}

export function displayRecordValue(record: AnyRecord): string {
  if (record.type === 'practice') return `${record.evaluation.score} 分`;
  if (record.type === 'paper') return `${record.count} 题`;
  const result = record.result;
  if (result.mode === 'quotient') return `${result.overall}`;
  if (result.mode === 'mbti') return result.type || '已测';
  if (result.mode === 'scale') return result.level?.label || '已测';
  if (result.mode === 'trait') {
    const top = [...result.traits].sort((a, b) => b.percent - a.percent)[0];
    return top ? `${top.name} ${top.percent}` : '已测';
  }
  return '已测';
}

export function recordKindLabel(record: AnyRecord): string {
  if (record.type === 'practice') return '情境训练';
  if (record.type === 'paper') return '自主出题';
  if (record.kind === 'quotient') {
    const q = getQuotient(record.assessmentId);
    return `商值 · ${q ? q.code : '自评'}`;
  }
  const a = getAssessment(record.assessmentId);
  return a ? `${a.tag}` : '拓展测评';
}

export function recordAccent(record: AnyRecord): string {
  if (record.type === 'practice') return '#a16f2e';
  if (record.type === 'paper') return '#a05e45';
  if (record.kind === 'quotient') return '#287e5d';
  const section = record.section;
  if (section === 'career') return '#426fa9';
  if (section === 'study') return '#b87328';
  return '#7756b3';
}

export function dailyQuestionFor(date: string): { quotientKey: string; question: Question; subName: string } {
  const all = allQuotientQuestions();
  let hash = 0;
  for (let i = 0; i < date.length; i += 1) hash = (hash * 31 + date.charCodeAt(i)) >>> 0;
  return all[hash % all.length];
}

export function compareDayKeys(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function scoreTone(percent: number): string {
  if (percent >= 80) return 'strong';
  if (percent >= 60) return 'steady';
  if (percent >= 40) return 'growing';
  return 'starting';
}
