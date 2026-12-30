import { useState } from 'react';
import type { CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpenText,
  BriefcaseBusiness,
  HeartHandshake,
  Layers3,
  Minus,
  PenLine,
  Plus,
  Shuffle,
  Sparkles,
  Sprout,
} from 'lucide-react';
import { PageIntro } from '../components/Layout';
import { PAPER_SCOPES, createPaperDraft, poolCount, readPaperDraft, savePaperDraft, type PaperScope } from '../lib/paper';

const SCOPE_ICONS = {
  all: Layers3,
  quotient: Sprout,
  career: BriefcaseBusiness,
  study: BookOpenText,
  social: HeartHandshake,
} as const;

const SCOPE_COLORS: Record<PaperScope, string> = {
  all: '#a05e45',
  quotient: '#287e5d',
  career: '#426fa9',
  study: '#b87328',
  social: '#7756b3',
};

export default function Builder() {
  const navigate = useNavigate();
  const [scope, setScope] = useState<PaperScope>('all');
  const [count, setCount] = useState(10);
  const [draft, setDraft] = useState(() => readPaperDraft());
  const available = poolCount(scope);
  const safeCount = Math.max(1, Math.min(50, available, count || 1));
  const minutes = Math.max(2, Math.ceil(safeCount * 0.25));
  const scopeInfo = PAPER_SCOPES.find((s) => s.key === scope)!;
  const DraftIcon = SCOPE_ICONS[scope];

  const changeCount = (next: number) => setCount(Math.max(1, Math.min(50, next)));
  const start = () => {
    const fresh = createPaperDraft(scope, safeCount);
    savePaperDraft(fresh);
    navigate('/paper-run');
  };

  return (
    <div className="builder-page page-enter">
      <PageIntro
        kicker="自己定一张卷"
        title="自主出题"
        description="从本地题库里按自己的节奏拼一张练习卷。"
        action={<Link to="/assess" className="btn btn-ghost btn-sm">回到测评 <ArrowRight size={16} /></Link>}
      />

      {draft && (
        <div className="paper-resume-banner">
          <span className="resume-icon"><PenLine size={20} /></span>
          <div><strong>上次的卷还没做完</strong><span>{draft.title} · 已答 {Object.keys(draft.answers).length} / {draft.questions.length} 题</span></div>
          <button className="btn btn-primary btn-sm" onClick={() => navigate('/paper-run')}>继续答题 <ArrowRight size={16} /></button>
        </div>
      )}

      <div className="builder-layout">
        <div className="builder-main">
          <section className="paper-card builder-step">
            <div className="builder-step-head"><span>01</span><div><h2>选择范围</h2><p>选一个方向，或者把四个方向都放进来。</p></div></div>
            <div className="scope-grid">
              {PAPER_SCOPES.map((item) => {
                const Icon = SCOPE_ICONS[item.key];
                const active = scope === item.key;
                return (
                  <button
                    key={item.key}
                    className={`scope-option ${active ? 'is-active' : ''}`}
                    style={{ '--scope-color': SCOPE_COLORS[item.key] } as CSSProperties}
                    onClick={() => setScope(item.key)}
                    aria-pressed={active}
                  >
                    <span className="scope-check">{active && <Sparkles size={13} />}</span>
                    <span className="scope-icon"><Icon size={22} strokeWidth={1.7} /></span>
                    <span className="scope-copy"><strong>{item.name}</strong><small>{item.sub}</small></span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="paper-card builder-step">
            <div className="builder-step-head"><span>02</span><div><h2>定题量</h2><p>题量越多，看见的侧面也越多。</p></div></div>
            <div className="count-controls">
              <div className="count-stepper">
                <button onClick={() => changeCount(safeCount - 1)} aria-label="少一题" disabled={safeCount <= 1}><Minus size={19} /></button>
                <div><input
                  type="number"
                  min={1}
                  max={Math.min(50, available)}
                  value={count}
                  onChange={(e) => changeCount(Number(e.target.value) || 1)}
                  onBlur={() => setCount(safeCount)}
                  aria-label="题目数量"
                /><span>题</span></div>
                <button onClick={() => changeCount(safeCount + 1)} aria-label="多一题" disabled={safeCount >= Math.min(50, available)}><Plus size={19} /></button>
              </div>
              <div className="count-presets">
                {[5, 10, 20, 30].map((n) => (
                  <button key={n} className={safeCount === n ? 'is-active' : ''} onClick={() => changeCount(n)}>{n} 题</button>
                ))}
              </div>
            </div>
            <div className="pool-line"><Shuffle size={14} /> 当前范围有 {available} 道本地题目，随机抽取</div>
          </section>
        </div>

        <aside className="builder-summary-wrap">
          <section className="paper-card builder-summary" style={{ '--scope-color': SCOPE_COLORS[scope] } as CSSProperties}>
            <p className="section-kicker"><Sparkles size={15} /> 这张卷</p>
            <div className="summary-scope-icon"><DraftIcon size={27} strokeWidth={1.6} /></div>
            <h2>{scopeInfo.name}</h2>
            <p className="builder-summary-desc">{scopeInfo.sub}</p>
            <div className="builder-summary-count"><strong>{safeCount}</strong><span>道题</span></div>
            <div className="builder-summary-meta"><span>约 {minutes} 分钟</span><i /><span>做完立即生成画像</span></div>
            <button className="btn btn-primary btn-wide" onClick={start}>开始组卷 <ArrowRight size={17} /></button>
            <p className="builder-local-note">题目来自本地题库，不上传作答</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
