import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Info, Save } from 'lucide-react';
import { FocusShell } from '../components/Layout';
import { ProgressBar } from '../components/UI';
import {
  ASSESSMENT_BANKS,
  getAssessment,
  getQuotient,
  pickQuestions,
  QUOTIENT_BANKS,
  SECTION_MAP,
} from '../lib/data';
import { createId } from '../lib/helpers';
import { computeAssessmentResult, computeQuotientResult } from '../lib/scoring';
import { clearDraft, getDraft, saveDraft, useApp } from '../lib/storage';
import type { AssessmentRecord, Question, QuizDraft, Tier } from '../lib/types';

const LIKERT_LABELS = ['很不符合', '不太符合', '一般', '比较符合', '非常符合'];

function groupLabel(q: Question, draft: QuizDraft): string {
  if (q.axis) {
    const ai = draft.kind === 'assess' ? getAssessment(draft.id)?.intro.axes.find((a) => a.axis === q.axis) : null;
    return ai ? `${ai.leftName} / ${ai.rightName}` : q.axis;
  }
  if (q.sub) {
    if (draft.kind === 'quotient') return getQuotient(draft.id)?.subs.find((s) => s.key === q.sub)?.name || '自我描述';
    return '';
  }
  if (q.trait) return getAssessment(draft.id)?.traits.find((t) => t.key === q.trait)?.name || '';
  return '日常状态';
}

export default function Quiz() {
  const params = useParams<{ kind: 'quotient' | 'assess'; id: string }>();
  const navigate = useNavigate();
  const { addAssessment } = useApp();
  const kind = params.kind === 'quotient' ? 'quotient' : 'assess';
  const id = params.id || '';
  const key = `${kind}:${id}`;
  const meta = kind === 'quotient' ? getQuotient(id) : getAssessment(id);
  const [draft, setDraft] = useState<QuizDraft | null>(() => getDraft(key));
  const submitted = useRef(false);

  useEffect(() => {
    if (draft || !meta) return;
    const tier: Tier = 'basic';
    const setIndex = Math.floor(Math.random() * 3);
    const questions = pickQuestions(kind, id, tier, setIndex).questions;
    const next: QuizDraft = {
      key,
      kind,
      id,
      tier,
      setIndex,
      questions,
      answers: {},
      index: 0,
      startedAt: Date.now(),
    };
    saveDraft(next);
    setDraft(next);
  }, [draft, id, key, kind, meta]);

  const current = draft?.questions[draft.index];
  const currentAnswer = current && draft ? draft.answers[current.id] : undefined;
  const total = draft?.questions.length || 0;
  const answeredCount = draft ? Object.keys(draft.answers).length : 0;
  const isLast = draft ? draft.index === total - 1 : false;
  const currentIndex = draft?.index ?? 0;
  const minutesLeft = Math.max(1, Math.ceil((total - currentIndex) * 0.25));
  const section = meta ? SECTION_MAP[kind === 'quotient' ? 'quotient' : getAssessment(id)!.section] : null;

  const updateDraft = (next: QuizDraft) => {
    setDraft(next);
    saveDraft(next);
  };

  const selectAnswer = (value: number) => {
    if (!draft || !current || submitted.current) return;
    updateDraft({ ...draft, answers: { ...draft.answers, [current.id]: value } });
  };

  const goTo = (index: number) => {
    if (!draft) return;
    const safe = Math.max(0, Math.min(draft.questions.length - 1, index));
    updateDraft({ ...draft, index: safe });
  };

  const submit = () => {
    if (!draft || !meta || submitted.current) return;
    const unanswered = draft.questions.filter((q) => typeof draft.answers[q.id] !== 'number');
    if (unanswered.length) {
      const firstIndex = draft.questions.findIndex((q) => typeof draft.answers[q.id] !== 'number');
      goTo(firstIndex);
      return;
    }
    submitted.current = true;
    let result;
    if (kind === 'quotient') {
      result = computeQuotientResult(getQuotient(id)!, draft.questions, draft.answers);
    } else {
      result = computeAssessmentResult(getAssessment(id)!, draft.questions, draft.answers);
    }
    const record: AssessmentRecord = {
      id: createId('assess'),
      type: 'assessment',
      kind,
      assessmentId: id,
      name: meta.name,
      code: meta.code,
      section: kind === 'quotient' ? 'quotient' : getAssessment(id)!.section,
      ts: Date.now(),
      tier: draft.tier,
      setIndex: draft.setIndex,
      answers: draft.answers,
      result,
    };
    addAssessment(record);
    clearDraft(key);
    navigate(`/result/${record.id}`, { replace: true });
  };

  const next = () => {
    if (!draft || !currentAnswer) return;
    if (isLast) submit();
    else goTo(draft.index + 1);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!draft || !current || e.metaKey || e.ctrlKey || e.altKey) return;
      const number = Number(e.key);
      if (number >= 1 && number <= (current.options ? 2 : 5)) {
        e.preventDefault();
        selectAnswer(number);
        return;
      }
      if (e.key === 'Enter' && currentAnswer) {
        e.preventDefault();
        next();
      }
      if (e.key === 'ArrowLeft') goTo(draft.index - 1);
      if (e.key === 'ArrowRight' && currentAnswer) goTo(draft.index + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const title = meta?.name || '测评';
  const back = () => navigate(`/assess/${kind}/${id}`);

  if (!meta) {
    return (
      <FocusShell title="测评">
        <div className="not-found"><h1>没有找到这项测评</h1><button className="btn btn-primary" onClick={() => navigate('/assess')}>回到测评</button></div>
      </FocusShell>
    );
  }
  if (!draft || !current) {
    return (
      <FocusShell title={title} onClose={back}>
        <div className="loading-panel">正在准备题目…</div>
      </FocusShell>
    );
  }

  const qIndex = draft.index;
  const group = groupLabel(current, draft);

  return (
    <FocusShell title={title} eyebrow={draft.tier === 'detail' ? '详尽版' : '精简版'} onClose={back}>
      <div className="quiz-page" style={{ '--sec': section?.color || 'var(--brand)' } as React.CSSProperties}>
        <div className="quiz-progress-row">
          <span className="quiz-count"><strong>{String(qIndex + 1).padStart(2, '0')}</strong><i>/ {String(total).padStart(2, '0')}</i></span>
          <div className="quiz-progress">
            <ProgressBar value={((qIndex + 1) / total) * 100} color={section?.color || 'var(--brand)'} />
          </div>
          <span className="quiz-time">约剩 {minutesLeft} 分钟</span>
        </div>

        <div className="quiz-layout">
          <main className="quiz-card">
            <div className="quiz-watermark" aria-hidden="true">{String(qIndex + 1).padStart(2, '0')}</div>
            {group && <p className="quiz-group">{group}</p>}
            <h1 className="quiz-question">{current.text}</h1>

            {current.options ? (
              <div className="binary-options" role="group" aria-label="选择更符合的一项">
                {current.options.map((opt, i) => (
                  <button
                    key={opt.value}
                    className={`binary-option ${currentAnswer === i + 1 ? 'is-selected' : ''}`}
                    onClick={() => selectAnswer(i + 1)}
                    aria-pressed={currentAnswer === i + 1}
                  >
                    <span className="binary-key">{i + 1}</span>
                    <span>{opt.label}</span>
                    <span className="binary-check">{currentAnswer === i + 1 && <Check size={18} />}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="likert-options" role="group" aria-label="选择符合程度">
                {LIKERT_LABELS.map((label, i) => {
                  const value = i + 1;
                  const selected = currentAnswer === value;
                  return (
                    <button
                      key={label}
                      className={`likert-option ${selected ? 'is-selected' : ''}`}
                      onClick={() => selectAnswer(value)}
                      aria-pressed={selected}
                    >
                      <span className="likert-number">{value}</span>
                      <span className="likert-label">{label}</span>
                      <span className="likert-radio">{selected && <span />}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="quiz-actions">
              <button className="btn btn-ghost" onClick={() => goTo(draft.index - 1)} disabled={draft.index === 0}>
                <ArrowLeft size={17} /> 上一题
              </button>
              <button className="btn btn-primary" onClick={next} disabled={!currentAnswer}>
                {isLast ? '提交并查看结果' : '下一题'} {isLast ? <CheckCircle2 size={17} /> : <ArrowRight size={17} />}
              </button>
            </div>
            <p className="quiz-save-state"><Save size={13} /> 已自动保存</p>
          </main>

          <aside className="answer-sheet">
            <header className="answer-sheet-head">
              <div><p className="section-kicker">答题卡</p><h2>{answeredCount}<span> / {total}</span></h2></div>
              <span className="sheet-ring">{Math.round((answeredCount / total) * 100)}%</span>
            </header>
            <div className="sheet-grid" role="group" aria-label="题目导航">
              {draft.questions.map((q, i) => {
                const answered = typeof draft.answers[q.id] === 'number';
                return (
                  <button
                    key={q.id}
                    className={`${i === draft.index ? 'is-current' : ''} ${answered ? 'is-answered' : ''}`}
                    onClick={() => goTo(i)}
                    aria-label={`第 ${i + 1} 题${answered ? '，已答' : '，未答'}`}
                    aria-current={i === draft.index ? 'step' : undefined}
                  >
                    {answered ? <Check size={13} /> : i + 1}
                  </button>
                );
              })}
            </div>
            <div className="sheet-legend">
              <span><i className="is-current" /> 当前</span>
              <span><i className="is-answered" /> 已答</span>
            </div>
            <p className="sheet-note"><Info size={13} /> 可以用键盘 1–{current.options ? '2' : '5'} 作答</p>
          </aside>
        </div>
      </div>
    </FocusShell>
  );
}
