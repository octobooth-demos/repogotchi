import { t, daysAgo } from '../i18n/index.mjs';
import { copilotIssues } from '../state/scoring.mjs';

const isProblem = {
  hunger: (v) => v === 'peckish' || v === 'hungry' || v === 'starving',
  sick: (v) => v === 'sick' || v === 'very-sick',
  dirty: (v) => v === 'dirty' || v === 'filthy',
};

// Short state words, joy first then problems, e.g. "very happy, very sick, filthy".
export function stateWords(a) {
  if (a.special) return t(`level.special.${a.special}`).toLowerCase();
  const words = [];
  if (a.joy !== 'neutral') words.push(t(`level.joy.${a.joy}`));
  for (const need of ['sick', 'dirty', 'hunger']) {
    if (isProblem[need](a.needs[need])) words.push(t(`level.${need}.${a.needs[need]}`));
  }
  if (!words.length) words.push(t('status.content'));
  return words.map((w) => w.toLowerCase()).join(', ');
}

export function hasProblem(a, need) { return isProblem[need](a.needs[need]); }

// The creature's one-line speech: Copilot joy explains itself first.
export function speechFor(repo, a) {
  if (a.special === 'archived') return t('say.archived');
  if (a.special === 'egg') return t('say.egg');
  const c = repo.copilot ?? {};
  if (a.smiling) {
    if (c.prs > 0) return t('say.copilot.prs', { n: c.prs });
    if (copilotIssues(c) > 0) return t('say.copilot.assigned', { n: copilotIssues(c) });
    return t('say.copilot.generic');
  }
  const d = repo.deps ?? {};
  switch (a.pose) {
    case 'sick':
      return (d.majorBehind ?? 0) >= 2 ? t('say.sick', { n: d.majorBehind }) : t('say.sick.bots', { n: d.botPrs ?? 0 });
    case 'dirty': return t('say.dirty', { n: repo.openIssues });
    case 'hungry': return t('say.hungry', { n: a.days });
    case 'peckish': return t('say.peckish', { ago: daysAgo(a.days) });
    case 'starving': return t('say.starving', { ago: daysAgo(a.days) });
    default:
      if (a.days == null) return t('say.unknown');
      return t('say.content', { ago: daysAgo(a.days) });
  }
}
