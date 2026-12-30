import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, Check, Sparkles } from 'lucide-react';
import { Modal } from '../components/UI';
import { MBTI_GROUPS, MBTI_TYPES } from '../lib/data';
import type { MbtiType } from '../lib/types';

export default function MbtiTypes() {
  const [group, setGroup] = useState<string>('all');
  const [selected, setSelected] = useState<MbtiType | null>(null);
  const groups = ['all', ...Object.keys(MBTI_GROUPS)];
  const visible = group === 'all' ? MBTI_TYPES : MBTI_TYPES.filter((t) => t.group === group);

  return (
    <div className="types-page page-enter">
      <nav className="crumbs">
        <Link to="/assess/assess/mbti"><ArrowLeft size={15} /> MBTI 测评</Link>
        <ArrowRight size={14} />
        <span>16 型图鉴</span>
      </nav>
      <header className="types-heading">
        <p className="page-kicker">四种气质 · 十六种偏好</p>
        <h1>16 型人格图鉴</h1>
        <p>偏好不是边界，先读懂自己，再练习另一侧的能力。</p>
      </header>

      <div className="type-filter" role="tablist" aria-label="人格家族">
        {groups.map((g) => {
          const info = g === 'all' ? null : MBTI_GROUPS[g];
          return (
            <button key={g} className={group === g ? 'is-active' : ''} onClick={() => setGroup(g)} role="tab" aria-selected={group === g}>
              {g === 'all' ? '全部' : `${info?.name} ${g}`}
            </button>
          );
        })}
      </div>

      <div className="type-grid">
        {visible.map((type) => (
          <button
            key={type.code}
            className="type-card"
            onClick={() => setSelected(type)}
            style={{ '--type-color': type.color, '--type-soft': type.soft } as CSSProperties}
          >
            <span className="type-card-art"><img src={type.img} alt="" /></span>
            <span className="type-card-copy">
              <span className="type-card-meta">{type.groupName} · {type.en}</span>
              <strong>{type.code}</strong>
              <span className="type-card-cn">{type.cn}</span>
              <small>{type.tagline}</small>
            </span>
            <ArrowRight size={15} className="type-card-arrow" />
          </button>
        ))}
      </div>

      <p className="disclaimer-line">人格类型描述的是偏好，不是能力高低；本页不是官方 MBTI 测评，也不用于招聘筛选或诊断。</p>

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected ? `${selected.code} · ${selected.cn}` : ''} width={560}>
        {selected && (
          <div className="type-detail" style={{ '--type-color': selected.color, '--type-soft': selected.soft } as CSSProperties}>
            <div className="type-detail-top">
              <img src={selected.img} alt="" />
              <div><p>{selected.groupName} · {selected.en}</p><h2>{selected.code}</h2><span>{selected.tagline}</span></div>
            </div>
            <p className="type-detail-desc">{selected.desc}</p>
            <div className="type-detail-grid">
              <section><h3><Sparkles size={15} /> 常见优势</h3><ul>{selected.strengths.map((s) => <li key={s}><Check size={13} /> {s}</li>)}</ul></section>
              <section><h3>容易踩的坑</h3><ul>{selected.watch.map((s) => <li key={s}>{s}</li>)}</ul></section>
            </div>
            <div className="soft-note"><Sparkles size={15} /><p>{selected.fit}</p></div>
            <div className="modal-actions">
              <Link to="/assess/assess/mbti" className="btn btn-primary" onClick={() => setSelected(null)}>去测一测 MBTI <ArrowRight size={16} /></Link>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
