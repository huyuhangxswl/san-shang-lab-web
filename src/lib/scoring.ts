import type {
  AssessmentMeta,
  AssessmentResult,
  Level,
  MbtiResult,
  PracticeEvaluation,
  Question,
  QuotientMeta,
  QuotientResult,
  ScaleResult,
  TraitResult,
  TraitScore,
  TrainingScene,
} from './types';

export const LEVELS: Level[] = [
  { min: 0, max: 39, label: '起步区', text: '该习惯尚未建立，很少主动运用，需要从基础动作开始练习。' },
  { min: 40, max: 59, label: '成长区', text: '已有初步意识，偶尔能够做到，稳定性不足，需要持续刻意练习。' },
  { min: 60, max: 79, label: '稳定区', text: '习惯基本成型，多数场景下可以自然运用，偶尔会出现波动。' },
  { min: 80, max: 100, label: '优势区', text: '习惯内化成熟，能稳定、灵活地使用，可作为自身优势持续发挥。' },
];

const LEVEL_COLORS: Record<string, string> = {
  起步区: '#c79246',
  成长区: '#7191b6',
  稳定区: '#4d9c7a',
  优势区: '#287e5d',
  易分心: '#c79246',
  时好时坏: '#7191b6',
  较稳定: '#4d9c7a',
  专注扎实: '#287e5d',
};

export function levelColor(label: string): string {
  return LEVEL_COLORS[label] || '#4d9c7a';
}

export function toPercent(sum: number, count: number): number {
  if (!count) return 0;
  const avg = sum / count;
  return Math.round(Math.min(100, Math.max(0, ((avg - 1) / 4) * 100)));
}

export function scoreOf(question: Question, value: number | string): number {
  const v = Number(value);
  if (!Number.isFinite(v)) return 0;
  const clamped = Math.min(5, Math.max(1, Math.round(v)));
  return question.reverse ? 6 - clamped : clamped;
}

export function quotientLevel(percent: number): Level {
  return LEVELS.find((l) => percent >= l.min! && percent <= l.max!) || LEVELS[LEVELS.length - 1];
}

export function computeQuotientResult(
  meta: QuotientMeta,
  questions: Question[],
  answers: Record<string, number>
): QuotientResult {
  const subs = meta.subs
    .map((sub) => {
      const list = questions.filter((q) => q.sub === sub.key);
      const answered = list.filter((q) => typeof answers[q.id] === 'number');
      let sum = 0;
      answered.forEach((q) => (sum += scoreOf(q, answers[q.id])));
      const percent = toPercent(sum, answered.length);
      return { key: sub.key, name: sub.name, count: answered.length, percent, level: quotientLevel(percent) };
    })
    .filter((s) => s.count > 0);
  const overall = subs.length ? Math.round(subs.reduce((s, d) => s + d.percent, 0) / subs.length) : 0;
  const sorted = subs.slice().sort((a, b) => a.percent - b.percent);
  const weakest = sorted[0];
  const strongest = sorted[sorted.length - 1];
  return {
    mode: 'quotient',
    kind: 'quotient',
    overall,
    level: quotientLevel(overall),
    subs,
    strongest: strongest?.key || '',
    weakest: weakest?.key || '',
    weakestName: weakest?.name || '',
  };
}

function traitLabel(percent: number): string {
  if (percent >= 70) return '偏强';
  if (percent >= 40) return '居中';
  return '偏弱';
}

function bandOf(levels: Level[], percent: number): Level {
  const list = (levels || []).slice().sort((a, b) => (a.min || 0) - (b.min || 0));
  return list.find((l) => percent >= (l.min ?? 0) && percent <= (l.max ?? 100)) || list[list.length - 1] || {
    label: '',
    text: '',
    advice: '',
  };
}

function computeTrait(meta: AssessmentMeta, questions: Question[], answers: Record<string, number>): TraitResult {
  const traits: TraitScore[] = meta.traits
    .map((trait) => {
      const list = questions.filter((q) => q.trait === trait.key);
      const answered = list.filter((q) => typeof answers[q.id] === 'number');
      let sum = 0;
      answered.forEach((q) => (sum += scoreOf(q, answers[q.id])));
      const percent = toPercent(sum, answered.length);
      const weak = percent < 50;
      return {
        key: trait.key,
        name: trait.name,
        percent,
        count: answered.length,
        total: list.length,
        label: traitLabel(percent),
        text: weak ? trait.low : trait.high,
        advice: weak ? trait.adviceLow : trait.adviceHigh,
      };
    })
    .filter((t) => t.count > 0);
  const sorted = traits.slice().sort((a, b) => b.percent - a.percent);
  const strongest = sorted[0];
  const weakest = sorted[sorted.length - 1];
  let summary = '还没有作答，无法给出结果。';
  if (traits.length === 1) {
    summary = `你的「${traits[0].name}」得分为 ${traits[0].percent}，${traits[0].text}`;
  } else if (strongest && weakest && strongest.percent === weakest.percent) {
    summary = `几个维度得分接近（都在 ${strongest.percent} 左右），更像混合型：不必把自己框在某一类里，按下面每一条建议各取一点，组合着用。`;
  } else if (strongest && weakest && strongest.percent - weakest.percent <= 5) {
    summary = `「${strongest.name}」略高（${strongest.percent}），「${weakest.name}」略低（${weakest.percent}），差距不大。可以两套方式交替用，先按${strongest.name}入手。`;
  } else if (strongest && weakest) {
    summary = `你在「${strongest.name}」上最突出（${strongest.percent}），在「${weakest.name}」上相对弱（${weakest.percent}）。先把${strongest.name}这一套方式用足，再用下面针对${weakest.name}的动作补短板。`;
  }
  return {
    mode: 'trait',
    complete: questions.length > 0 && questions.every((q) => typeof answers[q.id] === 'number'),
    traits,
    strongest: strongest?.key || '',
    weakest: weakest?.key || '',
    summary,
    tip: meta.tip,
    styleNote: meta.styleNote,
    matchNote: meta.matchNote,
  };
}

function computeScale(meta: AssessmentMeta, questions: Question[], answers: Record<string, number>): ScaleResult {
  let sum = 0;
  let count = 0;
  questions.forEach((q) => {
    if (typeof answers[q.id] === 'number') {
      sum += scoreOf(q, answers[q.id]);
      count += 1;
    }
  });
  const percent = toPercent(sum, count);
  const level = bandOf(meta.levels, percent);
  return {
    mode: 'scale',
    complete: questions.length > 0 && questions.every((q) => typeof answers[q.id] === 'number'),
    percent,
    level,
    summary: count ? `${level.label}：${level.text}` : '还没有作答，无法给出结果。',
    tip: meta.tip,
  };
}

function computeMbti(meta: AssessmentMeta, questions: Question[], answers: Record<string, number>): MbtiResult {
  const axes: Record<string, { axis: string; left: string; right: string; leftCount: number; rightCount: number; total: number }> = {};
  questions.forEach((q) => {
    if (!q.axis || !q.options || q.options.length !== 2) return;
    const value = answers[q.id];
    if (typeof value !== 'number') return;
    const chosen = q.options[Math.min(1, Math.max(0, Math.round(value) - 1))];
    if (!chosen) return;
    if (!axes[q.axis]) {
      axes[q.axis] = {
        axis: q.axis,
        left: String(q.options[0].value || '').charAt(0),
        right: String(q.options[1].value || '').charAt(0),
        leftCount: 0,
        rightCount: 0,
        total: 0,
      };
    }
    const bucket = axes[q.axis];
    bucket.total += 1;
    const letter = String(chosen.value || '').charAt(0);
    if (letter === bucket.left) bucket.leftCount += 1;
    else if (letter === bucket.right) bucket.rightCount += 1;
  });

  const letters = meta.letters || {};
  const axisResults = ['EI', 'SN', 'TF', 'JP'].flatMap((axisKey) => {
    const bucket = axes[axisKey];
    if (!bucket) return [];
    const picked = bucket.leftCount >= bucket.rightCount ? bucket.left : bucket.right;
    const pickedInfo = letters[picked] || { name: '', desc: '', strength: '', weakness: '' };
    return [
      {
        axis: axisKey,
        left: bucket.left,
        right: bucket.right,
        leftName: letters[bucket.left]?.name || bucket.left,
        rightName: letters[bucket.right]?.name || bucket.right,
        leftCount: bucket.leftCount,
        rightCount: bucket.rightCount,
        percentLeft: bucket.total ? Math.round((bucket.leftCount / bucket.total) * 100) : 0,
        picked,
        pickedName: pickedInfo.name || '',
        desc: pickedInfo.desc || '',
        strength: pickedInfo.strength || '',
        weakness: pickedInfo.weakness || '',
      },
    ];
  });
  const type = axisResults.map((a) => a.picked).join('');
  const names = axisResults.map((a) => a.pickedName).join('、');
  return {
    mode: 'mbti',
    complete: questions.length > 0 && questions.every((q) => typeof answers[q.id] === 'number'),
    type,
    axes: axisResults,
    summary: type ? `你的类型是 ${type}：${names}。${meta.advice || ''}` : '还没有作答，无法给出类型。',
    advice: meta.advice || '',
  };
}

export function computeAssessmentResult(
  meta: AssessmentMeta,
  questions: Question[],
  answers: Record<string, number>
): Exclude<AssessmentResult, QuotientResult> {
  if (meta.mode === 'mbti') return computeMbti(meta, questions, answers);
  if (meta.mode === 'scale') return computeScale(meta, questions, answers);
  return computeTrait(meta, questions, answers);
}

export interface QuotientAction {
  text: string;
  tag: string;
}

export function quotientActions(meta: QuotientMeta, result: QuotientResult): QuotientAction[] {
  const bank = meta.actionBank;
  if (!bank) return [];
  const ordered = result.subs.slice().sort((a, b) => a.percent - b.percent);
  const chosen: QuotientAction[] = [];
  const used = new Set<string>();
  ordered.slice(0, 2).forEach((sub) => {
    const text = bank.subs[sub.key];
    if (text && !used.has(text)) {
      chosen.push({ text, tag: `针对「${sub.name}」` });
      used.add(text);
    }
  });
  const common = (bank.common || []).filter((t) => !used.has(t));
  const start = Math.max(0, Math.min(common.length - 1, Math.floor(result.overall / 34)));
  for (let i = 0; i < common.length && chosen.length < 3; i += 1) {
    chosen.push({ text: common[(start + i) % common.length], tag: '通用' });
  }
  return chosen.slice(0, 3);
}

export function normalizeAnswerText(text: string): string {
  return String(text || '')
    .replace(/\s+/g, '')
    .replace(/[，。！？、；：""''（）《》…—,.!?;:"'()]/g, '')
    .toLowerCase();
}

function firstMatch(text: string, patterns: string[]): string {
  for (const raw of patterns) {
    const p = String(raw).replace(/\s+/g, '').toLowerCase();
    if (p && text.includes(p)) return raw;
  }
  return '';
}

export function practiceLevel(score: number): { label: string; text: string } {
  if (score >= 80) return { label: '很到位', text: '关键动作基本都做到了，可以直接拿去用。' };
  if (score >= 60) return { label: '基本可行', text: '方向对了，还差一两个关键动作，补上会更稳。' };
  if (score >= 40) return { label: '有改进空间', text: '能开口已经不错，但现在的说法容易把事推到对抗上。' };
  return { label: '建议重写', text: '这一版大概率会把关系弄僵，建议按下面的思路重写一遍。' };
}

export function evaluatePractice(text: string, scene: TrainingScene): PracticeEvaluation {
  if (!scene.question) throw new Error('这道情境还没有准备好');
  const raw = String(text || '').trim();
  const normalized = normalizeAnswerText(raw);
  const tooShort = normalized.length < 12;
  const cues = scene.question.cues;
  const risks = scene.question.risks;
  const hits: PracticeEvaluation['hits'] = [];
  const misses: PracticeEvaluation['misses'] = [];
  let matchedWeight = 0;
  let totalWeight = 0;

  cues.forEach((cue) => {
    const weight = typeof cue.weight === 'number' ? cue.weight : 1;
    totalWeight += weight;
    const evidence = tooShort ? '' : firstMatch(normalized, cue.patterns || []);
    if (evidence) {
      matchedWeight += weight;
      hits.push({ key: cue.key, label: cue.label, note: cue.note, evidence });
    } else {
      misses.push({ key: cue.key, label: cue.label, note: cue.note });
    }
  });

  const riskHits: PracticeEvaluation['risks'] = [];
  if (!tooShort) {
    risks.forEach((risk) => {
      const evidence = firstMatch(normalized, risk.patterns || []);
      if (evidence) riskHits.push({ key: risk.key, label: risk.label, note: risk.note, evidence });
    });
  }

  let score = 0;
  if (!tooShort && totalWeight > 0) {
    score = Math.round((matchedWeight / totalWeight) * 100) - riskHits.length * 15;
    score = Math.max(5, Math.min(100, score));
  }
  const level = practiceLevel(tooShort ? 0 : score);
  let summary = '';
  if (tooShort) {
    summary = `回答只有 ${normalized.length} 个字，还没法判断思路。写下你具体会说的话，至少一两句。`;
  } else if (riskHits.length && score < 60) {
    summary = `这段回答里有让对话变糟的表达，先把「${riskHits[0].label}」去掉，再补上「${misses[0] ? misses[0].label : '收尾的请求'}」。`;
  } else if (misses.length) {
    summary = `思路方向可以，补上「${misses[0].label}」，整段话就完整了。`;
  } else if (riskHits.length) {
    summary = `关键动作都做到了，只要避开「${riskHits[0].label}」，这版就能直接用。`;
  } else {
    summary = '要点都覆盖了，也没有踩到常见坑，这版可以照着说。';
  }

  return {
    tooShort,
    charCount: normalized.length,
    score,
    level,
    hits,
    misses,
    risks: riskHits,
    summary,
    model: scene.question.model,
    coverage: { hit: hits.length, total: cues.length },
  };
}
