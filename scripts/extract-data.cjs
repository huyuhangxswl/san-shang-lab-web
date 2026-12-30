/**
 * 从原始微信小程序中抽取纯数据（题库、解释、训练情境），供 Web 版离线使用。
 * 用法：node scripts/extract-data.cjs [源目录]
 */
const fs = require('fs');
const path = require('path');

const src = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', 'san-shang-lab'));
const out = path.join(__dirname, '..', 'src', 'data');
fs.mkdirSync(out, { recursive: true });

const dataLib = require(path.join(src, 'lib/data'));
const assessLib = require(path.join(src, 'lib/assessments'));
const sets = require(path.join(src, 'lib/bank-sets'));
const introsLib = require(path.join(src, 'lib/profiles/intros'));
const mbtiLib = require(path.join(src, 'lib/profiles/mbti16'));
const catalog = require(path.join(src, 'lib/train-catalog'));
const trainBank = require(path.join(src, 'packages/train/lib/train-bank'));
const actionsLib = require(path.join(src, 'lib/actions'));
const fortuneMeta = require(path.join(src, 'lib/fortune/meta.js'));

function write(name, value) {
  fs.writeFileSync(path.join(out, name), JSON.stringify(value), 'utf8');
  const kb = Math.round(fs.statSync(path.join(out, name)).size / 1024);
  console.log(name.padEnd(24), kb + ' KB');
}

const quotientMeta = assessLib.listQuotients().map((item) => {
  const b = dataLib.BANKS[item.key];
  return {
    key: item.key,
    name: item.name,
    code: item.code,
    tagline: item.tagline,
    desc: b.desc || '',
    subs: b.subs,
    suggestions: b.suggestions || {},
    actionBank: actionsLib.BANK_ACTIONS[item.key] || null,
    intro: introsLib.getIntro('quotient', item.key),
  };
});
write('quotients.json', quotientMeta);

function slimQuestion(q, group) {
  const out = { id: q.id, text: q.text, reverse: !!q.reverse, group };
  return out;
}

const quotientBanks = {};
for (const item of assessLib.listQuotients()) {
  const key = item.key;
  quotientBanks[key] = sets.quotients[key].map((set) =>
    set.map((q) => {
      const item = { id: q.id, sub: q.sub, text: q.text, reverse: !!q.reverse };
      return item;
    })
  );
}
write('quotient-banks.json', quotientBanks);

const extMeta = assessLib.ASSESSMENTS.map((a) => {
  const raw = Object.assign({}, a);
  delete raw.questions;
  return Object.assign(raw, { intro: introsLib.getIntro('assess', a.id) });
});
write('assessments.json', extMeta);

const extBanks = {};
for (const a of assessLib.ASSESSMENTS) {
  extBanks[a.id] = sets.assess[a.id].map((set) =>
    set.map((q) => {
      if (a.mode === 'mbti') return { id: q.id, axis: q.axis, text: q.text, options: q.options };
      if (a.mode === 'scale') return { id: q.id, text: q.text, reverse: !!q.reverse };
      return { id: q.id, trait: q.trait, text: q.text, reverse: !!q.reverse };
    })
  );
}
write('assessment-banks.json', extBanks);

const types = mbtiLib.listTypes().map((t) => ({
  code: t.code,
  cn: t.cn,
  en: t.en,
  group: t.group,
  groupName: t.groupName,
  tagline: t.tagline,
  desc: t.desc,
  strengths: t.strengths,
  watch: t.watch,
  fit: t.fit,
  img: t.img,
  color: t.color,
  soft: t.soft,
}));
write('mbti-types.json', { types, groups: mbtiLib.GROUPS });

const trainSections = catalog.listSections();
const trainItems = catalog.TRAIN_ITEMS.map((it) => {
  const meta = trainSections.find((s) => s.key === it.section);
  return {
    key: it.key,
    kind: it.kind,
    section: it.section,
    sectionName: meta ? meta.name : it.section,
    name: it.name,
    code: it.code,
    mode: it.mode,
    focus: it.focus,
    desc: it.desc,
    scenes: it.scenes.map((s) => {
      const q = trainBank.fallbackFor(it.key, s.key, { random: () => 0 });
      return {
        key: s.key,
        name: s.name,
        hint: s.hint,
        question: q
          ? {
              title: q.title || s.name,
              scene: q.scene || '',
              task: q.task || '',
              minutes: q.minutes || 3,
              cues: (q.cues || []).map((c) => ({ key: c.key, label: c.label, note: c.note, patterns: c.patterns || [], weight: c.weight || 1 })),
              risks: (q.risks || []).map((r) => ({ key: r.key, label: r.label, note: r.note, patterns: r.patterns || [] })),
              model: q.model || { say: '', think: '', tip: '' },
              matched: q.matched !== false,
            }
          : null,
      };
    }),
  };
});
write('training.json', { sections: trainSections, items: trainItems });
write('fortune.json', {
  section: fortuneMeta.FORTUNE_SECTION,
  groups: fortuneMeta.listGroups(),
});

console.log('Extracted from', src);
