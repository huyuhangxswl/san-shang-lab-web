import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown } from 'lucide-react';
import FortuneGlyph from './FortuneGlyph';
import { FORTUNE_AVAILABLE_IDS, FORTUNE_GROUPS } from '../lib/fortune';

export default function FortuneDirectory({ initialOpen = ['life'] }: { initialOpen?: string[] }) {
  const [open, setOpen] = useState<Record<string, boolean>>(() =>
    initialOpen.reduce((acc, key) => ({ ...acc, [key]: true }), {} as Record<string, boolean>)
  );

  return (
    <div className="fortune-directory">
      {FORTUNE_GROUPS.map((group) => {
        const expanded = !!open[group.key];
        return (
          <section className={`fortune-group ${expanded ? 'is-open' : ''}`} key={group.key}>
            <button
              className="fortune-group-head"
              type="button"
              aria-expanded={expanded}
              onClick={() => setOpen((prev) => ({ ...prev, [group.key]: !prev[group.key] }))}
            >
              <span className="fortune-group-icon"><FortuneGlyph group={group.key} size={21} /></span>
              <span className="fortune-group-main">
                <strong>{group.name}</strong>
                <small>{group.sub}</small>
              </span>
              <span className="fortune-group-count">{group.items.length}</span>
              <ChevronDown size={17} className="fortune-group-chevron" />
            </button>
            {expanded && (
              <div className="fortune-tool-grid">
                {group.items.map((item) => {
                  const available = FORTUNE_AVAILABLE_IDS.has(item.id);
                  return (
                    <Link key={item.id} to={`/fortune/${item.id}`} className={`fortune-tool-card ${available ? '' : 'is-planned'}`}>
                      <span className="fortune-tool-icon"><FortuneGlyph id={item.id} size={22} /></span>
                      <span className="fortune-tool-copy">
                        <span className="fortune-tool-title"><strong>{item.name}</strong><em>{item.tag}</em></span>
                        <span className="fortune-tool-intro">{item.intro}</span>
                      </span>
                      <span className="fortune-tool-side">
                        {!available && <small>即将开放</small>}
                        <ArrowRight size={15} />
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
