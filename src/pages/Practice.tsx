import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BrainCircuit, Clock3, Footprints, ListTodo, MessageCircleMore, Sparkles } from 'lucide-react';
import { FocusShell } from '../components/Layout';
import { getTrainingItem } from '../lib/data';
import { createId } from '../lib/helpers';
import { evaluatePractice, normalizeAnswerText } from '../lib/scoring';
import { useApp } from '../lib/storage';
import type { PracticeRecord } from '../lib/types';

const MODE_COPY = {
  talk: { title: '写下你具体会怎么说', placeholder: '写下你具体会怎么说…', icon: MessageCircleMore, label: '说一说' },
  think: { title: '写下你的思路和结论', placeholder: '写下你的思路和结论…', icon: BrainCircuit, label: '想一想' },
  act: { title: '写下你的判断和下一步', placeholder: '写下你的判断和下一步…', icon: Footprints, label: '做一做' },
} as const;

export default function Practice() {
  const { itemKey, sceneKey } = useParams<{ itemKey: string; sceneKey: string }>();
  const navigate = useNavigate();
  const { addPractice } = useApp();
  const [answer, setAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const item = itemKey ? getTrainingItem(itemKey) : undefined;
  const scene = item?.scenes.find((s) => s.key === sceneKey);
  const copy = item ? MODE_COPY[item.mode] : null;
  const Icon = copy?.icon || MessageCircleMore;
  const normalized = useMemo(() => normalizeAnswerText(answer).length, [answer]);
  const valid = normalized >= 12;
  const question = scene?.question;

  if (!item || !scene || !question) {
    return (
      <FocusShell title="情境训练">
        <div className="not-found"><h1>没有找到这个情境</h1><Link className="btn btn-primary" to="/train">回到训练</Link></div>
      </FocusShell>
    );
  }

  const close = () => navigate(`/train/${item.key}`);
  const placeholder = copy?.placeholder || '写下你的回答…';
  const sceneIndex = item.scenes.findIndex((s) => s.key === scene.key) + 1;

  const submit = () => {
    if (!valid || submitting) return;
    setSubmitting(true);
    const evaluation = evaluatePractice(answer, scene);
    const record: PracticeRecord = {
      id: createId('practice'),
      type: 'practice',
      ts: Date.now(),
      dim: item.key,
      dimName: item.name,
      sceneKey: scene.key,
      sceneName: scene.name,
      questionTitle: question.title,
      answer: answer.trim(),
      evaluation,
    };
    addPractice(record);
    navigate(`/practice-result/${record.id}`, { replace: true });
  };

  return (
    <FocusShell title={`${item.name} · ${scene.name}`} eyebrow="情境训练" onClose={close}>
      <div className="practice-page">
        <div className="practice-topline">
          <Link to={`/train/${item.key}`} className="text-link"><ArrowLeft size={15} /> 换一个情境</Link>
          <span className="practice-count">情境 {String(sceneIndex).padStart(2, '0')} <i>/ {String(item.scenes.length).padStart(2, '0')}</i></span>
        </div>

        <section className="paper-card practice-scene-card">
          <div className="practice-mode"><Icon size={15} /> {copy?.label} · 约 {question.minutes} 分钟</div>
          <h1>{question.title}</h1>
          <p className="practice-story">{question.scene}</p>
          <div className="task-box">
            <span className="task-label"><ListTodo size={16} /> 你的任务</span>
            <p>{question.task}</p>
          </div>
        </section>

        <section className="paper-card practice-answer-card">
          <label htmlFor="practice-answer">
            <span className="section-kicker"><Sparkles size={15} /> 你的回答</span>
            <h2>{copy?.title}</h2>
          </label>
          <textarea
            id="practice-answer"
            autoFocus
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder={placeholder}
            rows={6}
            maxLength={1200}
          />
          <div className="practice-answer-foot">
            <span className={`char-count ${valid ? 'is-ready' : ''}`}>{valid ? `${normalized} 字` : `还差 ${12 - normalized} 字`}</span>
            <span className="practice-time"><Clock3 size={14} /> 写具体一点，按 Enter 可换行</span>
            <button className="btn btn-primary" onClick={submit} disabled={!valid || submitting}>
              看看我的回答 <ArrowRight size={17} />
            </button>
          </div>
        </section>
      </div>
    </FocusShell>
  );
}
