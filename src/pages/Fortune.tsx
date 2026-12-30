import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';
import FortuneDirectory from '../components/FortuneDirectory';
import FortuneGlyph from '../components/FortuneGlyph';
import { PageIntro } from '../components/Layout';
import { FORTUNE_GROUPS, FORTUNE_ITEMS } from '../lib/fortune';

export default function Fortune() {
  const [params] = useSearchParams();
  const requested = params.get('group') || '';
  const group = FORTUNE_GROUPS.some((g) => g.key === requested) ? requested : 'life';
  const openGroup = FORTUNE_GROUPS.find((g) => g.key === group);

  return (
    <div className="fortune-page page-enter">
      <PageIntro
        kicker={`传统文化视角 · 8 个类别 · ${FORTUNE_ITEMS.length} 项`}
        title="占卜与术数"
        description={openGroup ? openGroup.sub : '按类别选择占卜与术数的事项。'}
        action={<Link to="/assess" className="btn btn-ghost btn-sm"><ArrowLeft size={16} /> 回到测评</Link>}
      />

      <section className="fortune-hub-band">
        <span className="fortune-hub-mark"><Sparkles size={25} /></span>
        <div>
          <strong>问一件此刻在意的事</strong>
          <span>传统文化视角，仅供娱乐与自我观照。</span>
        </div>
        <div className="fortune-hub-groups">
          {FORTUNE_GROUPS.map((g) => (
            <Link key={g.key} to={`/fortune?group=${g.key}`} className={g.key === group ? 'is-active' : ''}>
              <FortuneGlyph group={g.key} size={16} />
              {g.name}
            </Link>
          ))}
        </div>
      </section>

      <FortuneDirectory key={group} initialOpen={[group]} />

      <div className="fortune-end-note">
        <Sparkles size={15} />
        <span>所有解读都来自传统文化文本与象征体系，不替代现实判断。</span>
        <Link to="/assess" className="text-link">去看测评 <ArrowRight size={14} /></Link>
      </div>
    </div>
  );
}
