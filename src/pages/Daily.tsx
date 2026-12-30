import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, Check, Leaf, Quote, Sparkles } from 'lucide-react';
import { PageIntro } from '../components/Layout';
import { getQuotient } from '../lib/data';
import { currentStreak, dailyQuestionFor, dayKey, localDateLabel } from '../lib/helpers';
import { useApp } from '../lib/storage';

const ANSWER_LABELS = ['很不符合', '不太符合', '一般', '比较符合', '非常符合'];

export default function Daily() {
  const { state, saveDaily } = useApp();
  const date = dayKey();
  const entry = dailyQuestionFor(date);
  const answer = state.daily[date];
  const meta = getQuotient(entry.quotientKey)!;
  const sub = entry.question.sub || meta.subs[0]?.key;
  const effective = answer ? (entry.question.reverse ? 6 - answer.value : answer.value) : 0;
  const suggestion = answer ? meta.suggestions[sub]?.[effective >= 4 ? 'up' : 'low'] : '';
  const streak = currentStreak(state);
  const answeredDays = Object.keys(state.daily).length;

  return (
    <div className="daily-page page-enter">
      <PageIntro
        kicker={localDateLabel()}
        title="每日一题"
        description="用半分钟，和自己对一次话。"
        action={<div className="daily-streak-chip"><Leaf size={16} /> 连续练习 <strong>{streak}</strong> 天</div>}
      />

      <div className="daily-layout">
        <section className="daily-main-card paper-card">
          <span className="daily-card-corner" aria-hidden="true"><Quote size={75} strokeWidth={0.7} /></span>
          <div className="daily-tags">
            <span className="daily-tag"><Sparkles size={14} /> {meta.name}</span>
            <span className="daily-tag soft">{entry.subName}</span>
          </div>
          <blockquote className="daily-big-question">{entry.question.text}</blockquote>
          <div className="daily-options" role="group" aria-label="选择符合程度">
            {ANSWER_LABELS.map((label, i) => {
              const value = i + 1;
              const selected = answer?.value === value;
              return (
                <button
                  key={label}
                  className={`daily-option ${selected ? 'is-selected' : ''}`}
                  disabled={!!answer}
                  onClick={() => saveDaily(date, { questionId: entry.question.id, quotientKey: entry.quotientKey, value, ts: Date.now() })}
                  aria-pressed={selected}
                >
                  <span className="daily-option-number">{value}</span>
                  <span>{label}</span>
                  <span className="daily-option-check">{selected && <Check size={17} />}</span>
                </button>
              );
            })}
          </div>
          {!answer && <p className="daily-footnote">没有标准答案，选此刻最像你的那一项。</p>}
        </section>

        <aside className="daily-side">
          {answer ? (
            <section className="paper-card daily-response-card">
              <p className="section-kicker"><Check size={15} /> 今天的你</p>
              <h2>已记下这一笔</h2>
              <div className="daily-answer-row">
                <span>{ANSWER_LABELS[answer.value - 1]}</span>
                <div className="daily-answer-dots">{[1, 2, 3, 4, 5].map((n) => <i key={n} className={n === answer.value ? 'is-on' : ''} />)}</div>
              </div>
              <div className="daily-suggestion">
                <span>今天的小动作</span>
                <p>{suggestion || '给自己留一分钟，感受一下刚才的选择。'}</p>
              </div>
              <div className="daily-response-links">
                <Link to={`/assess/quotient/${entry.quotientKey}`} className="btn btn-primary btn-wide">测完整份{meta.name} <ArrowRight size={17} /></Link>
                <Link to="/records" className="text-link">查看记录 <ArrowRight size={14} /></Link>
              </div>
            </section>
          ) : (
            <section className="paper-card daily-response-card is-waiting">
              <p className="section-kicker"><CalendarDays size={15} /> 每日一题</p>
              <h2>答案没有好坏</h2>
              <p>选一个最接近当下状态的选项，会得到一条今天就能做的小建议。</p>
            </section>
          )}
          <section className="paper-card daily-totals-card">
            <div><strong>{answeredDays}</strong><span>天留下回答</span></div>
            <i />
            <div><strong>{streak}</strong><span>天连续练习</span></div>
          </section>
        </aside>
      </div>
    </div>
  );
}
