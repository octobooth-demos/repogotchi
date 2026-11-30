import { CONFIG } from '../config.mjs';
import { createCreature } from '../creature/mascot.mjs';
import { t, formatDate, formatNumber, daysAgo } from '../i18n/index.mjs';
import { copilotIssues } from '../state/scoring.mjs';
import { h, link, icon, safeGithubUrl } from './dom.mjs';
import { speechFor, hasProblem } from './describe.mjs';

const FILE_LABELS = {
  instructions: '.github/copilot-instructions.md',
  agentsMd: 'AGENTS.md',
  agentsDir: '.github/agents/',
  instructionsDir: '.github/instructions/',
  promptsDir: '.github/prompts/',
  setupSteps: 'copilot-setup-steps.yml',
};

function badges(repo, a) {
  const out = [];
  if (repo.live) out.push(['live', t('badge.live')]);
  if (a.special === 'archived') out.push(['lock', t('badge.archived')]);
  if (a.special === 'egg') out.push(['egg', t('badge.empty')]);
  if (repo.isFork) out.push(['fork', t('badge.fork')]);
  if (a.unknown.length && !a.special) out.push(['unknown', t('badge.unknown')]);
  if (a.partialDeps && !a.special) out.push(['partial', t('badge.partial')]);
  return out.map(([ic, label]) => h('li', { class: `badge badge--${ic}` }, icon(ic), h('span', { text: label })));
}

function needChips(a) {
  const chips = [
    ['hunger', 'hunger', a.needs.hunger, hasProblem(a, 'hunger')],
    ['sick', 'sick', a.needs.sick, hasProblem(a, 'sick')],
    ['dirty', 'dirty', a.needs.dirty, hasProblem(a, 'dirty')],
  ];
  const items = chips.map(([need, ic, level, bad]) =>
    h('li', { class: `need need--${need}${bad ? ' is-bad' : ''}${level === 'unknown' ? ' is-unknown' : ''}`, 'data-level': level },
      icon(level === 'unknown' ? 'unknown' : ic),
      h('span', { class: 'need-k', text: t(`need.${need}`) }),
      h('span', { class: 'need-v', text: t(`level.${need}.${level}`) })));
  const joyUnknown = a.unknown.includes('copilot');
  items.push(h('li', { class: `need need--joy joy-${a.joy}${joyUnknown ? ' is-unknown' : ''}`, 'data-level': a.joy },
    icon(joyUnknown ? 'unknown' : 'joy'),
    h('span', { class: 'need-k', text: t('need.joy') }),
    h('span', { class: 'need-v', text: joyUnknown ? t('level.hunger.unknown') : `${t(`level.joy.${a.joy}`)} · ${a.score}` })));
  return items;
}

function careActions(repo, a) {
  const base = safeGithubUrl(repo.url);
  if (!base) return [];
  if (a.special === 'archived') {
    return [link(base, { class: 'care care--open' }, icon('external'), h('span', { text: t('stage.open') }))];
  }
  const d = repo.deps ?? {};
  const branch = encodeURIComponent(repo.defaultBranch || 'main');
  const healUrl = (d.botPrs ?? 0) > 0
    ? `${base}/pulls?q=${encodeURIComponent('is:pr is:open author:app/dependabot')}`
    : d.manifests?.length ? `${base}/blob/HEAD/${d.manifests[0].split('/').map(encodeURIComponent).join('/')}` : `${base}/network/dependencies`;
  const newIssue = `${base}/issues/new?title=${encodeURIComponent(t('care.newIssueTitle'))}&body=${encodeURIComponent(t('care.newIssueBody'))}`;
  // Only the care for the worst need is the primary button.
  const worst = a.special === 'egg' ? 'feed'
    : a.pose === 'sick' ? 'heal' : a.pose === 'dirty' ? 'clean'
    : hasProblem(a, 'hunger') ? 'feed' : 'happy';
  const actions = [
    ['feed', 'commit', `${base}/new/${branch}`, hasProblem(a, 'hunger') || a.special === 'egg'],
    ['heal', 'sick', healUrl, hasProblem(a, 'sick')],
    ['clean', 'dirty', `${base}/issues`, hasProblem(a, 'dirty')],
    ['happy', 'copilot', newIssue, !a.smiling],
  ];
  return actions.map(([k, ic, url, needed]) => {
    const cls = ['care', `care--${k}`];
    if (k === worst) cls.push('is-urgent');
    if (k === 'happy' && !needed) cls.push('is-hidden');
    return link(url, { class: cls.join(' ') }, icon(ic), h('span', { text: t(`care.${k}`) }));
  });
}

function piles(repo, a) {
  if (a.special || !repo.openIssues) return null;
  const max = CONFIG.live.maxIssuePiles;
  const issues = (repo.issues ?? []).filter((i) => safeGithubUrl(i.url)).slice(0, max);
  const list = h('ul', { class: 'piles', 'aria-label': t('piles.label', { name: repo.name }) });
  issues.forEach((issue, i) => {
    const label = issue.copilot
      ? `${t('piles.issue', { n: issue.number, title: issue.title })} (${t('piles.copilot')})`
      : t('piles.issue', { n: issue.number, title: issue.title });
    list.append(h('li', { style: { '--i': String(i) } },
      link(issue.url, { class: `pile${issue.copilot ? ' pile--copilot' : ''}`, 'aria-label': label, title: label },
        h('span', { class: 'pile-mound', 'aria-hidden': 'true' }),
        h('span', { class: 'pile-tag', 'aria-hidden': 'true', text: `#${issue.number}` }))));
  });
  const rest = repo.openIssues - issues.length;
  if (rest > 0) {
    const label = t('piles.more', { n: rest });
    list.append(h('li', { style: { '--i': String(issues.length) } },
      link(`${repo.url}/issues`, { class: 'pile pile--more', 'aria-label': label, title: label },
        h('span', { class: 'pile-more', 'aria-hidden': 'true', text: `+${rest}` }))));
  }
  return list;
}

function whySection(kind, title, lines, rule) {
  return h('section', { class: `why-part why--${kind}` },
    h('h3', {}, icon(kind === 'joy' ? 'joy' : kind), h('span', { text: title })),
    h('ul', {}, lines.filter(Boolean).map((l) => (l instanceof Node ? h('li', {}, l) : h('li', { text: l })))),
    rule ? h('p', { class: 'why-rule', text: rule }) : null);
}

function whyPanel(repo, a) {
  const c = CONFIG;
  const d = repo.deps ?? {};
  const cop = repo.copilot;

  const hunger = [repo.lastCommitAt
    ? t('why.hunger.days', { branch: repo.defaultBranch ?? 'HEAD', ago: daysAgo(a.days), date: formatDate(repo.lastCommitAt) })
    : t('why.hunger.none')];

  const sick = [];
  if (d.majorBehind == null && (d.manifests?.length ?? 0) > 0) sick.push(t('why.sick.depsUnknown'));
  else if (!d.manifests?.length) sick.push(t('why.sick.depsNone'));
  else sick.push(t('why.sick.deps', { n: d.majorBehind ?? 0, total: d.total ?? 0 }));
  if (d.unknown) sick.push(t('why.sick.unknownCount', { n: d.unknown }));
  if (d.partialEcosystems?.length) sick.push(t('why.sick.partial', { list: d.partialEcosystems.join(', ') }));
  sick.push(t('why.sick.bots', { n: d.botPrs ?? '?' }));
  const outdated = (d.outdated ?? []).filter((o) => o.majorsBehind > 0).slice(0, 6);
  if (outdated.length) {
    sick.push(h('ul', { class: 'deps' }, outdated.map((o) =>
      h('li', {}, h('code', { text: o.name }), ' ', h('span', { class: 'mono', text: `${o.spec} → ${o.latest}` })))));
  }

  const dirty = repo.openIssues == null ? [t('why.dirty.unknown')] : [t('why.dirty.issues', { n: repo.openIssues })];
  if (cop?.assignedOpen) dirty.push(t('why.dirty.copilot', { n: cop.assignedOpen }));

  let joy;
  if (!cop) joy = [t('why.joy.unknown')];
  else {
    const files = Object.entries(cop.files ?? {}).filter(([, v]) => v).map(([k]) => FILE_LABELS[k]).filter(Boolean);
    joy = [
      h('strong', { text: t('why.joy.score', { n: a.score }) }),
      t('why.joy.prs', { n: formatNumber(cop.prs), m: formatNumber(cop.prsMerged) }),
      cop.lastPrAt ? t('why.joy.last', { date: formatDate(cop.lastPrAt) }) : null,
      t('why.joy.assigned', { n: formatNumber(copilotIssues(cop)) }),
      t('why.joy.reviews', { n: formatNumber(cop.reviewedPrs) }),
      files.length ? t('why.joy.files', { list: files.join(', ') }) : t('why.joy.noFiles'),
    ];
  }

  return h('details', { class: 'why', open: true },
    h('summary', {}, h('span', { text: t('why.title') })),
    h('div', { class: 'why-grid' },
      whySection('joy', t('need.joy'), joy),
      whySection('hunger', t('need.hunger'), hunger,
        t('why.hunger.rule', { a: c.hunger.fedMaxDays, b: c.hunger.peckishMaxDays, c: c.hunger.hungryMaxDays })),
      whySection('sick', t('need.sick'), sick,
        t('why.sick.rule', { a: c.sick.sick.majorBehind, b: c.sick.sick.botPrs, c: c.sick.verySick.majorBehind, d: c.sick.verySick.botPrs })),
      whySection('dirty', t('need.dirty'), dirty, t('why.dirty.rule', { a: c.dirty.dirty, b: c.dirty.filthy }))));
}

export function renderStage(root, repo, a) {
  const creature = createCreature(repo, a, { stage: true });
  const figure = h('div', { class: 'stage-figure' },
    h('div', { class: 'stage-floor', 'aria-hidden': 'true' }),
    h('div', { class: 'creature' }, creature),
    piles(repo, a),
    h('p', { class: `speech${a.smiling ? ' speech--joy' : ''}`, text: speechFor(repo, a) }));

  const owner = h('span', { class: 'stage-owner', text: `${repo.owner}/` });
  const title = h('h2', { class: 'stage-name', id: 'stage-name' }, owner, h('span', { text: repo.name }));
  const id = h('div', { class: 'stage-id' },
    h('ul', { class: 'badges' }, badges(repo, a)),
    h('div', { class: 'stage-title' }, title,
      link(repo.url, { class: 'stage-open' }, icon('external'), h('span', { text: t('stage.open') }))),
    repo.description ? h('p', { class: 'stage-desc', text: repo.description }) : null);

  root.replaceChildren(
    figure,
    id,
    h('ul', { class: 'needs' }, needChips(a)),
    h('div', { class: 'cares' }, careActions(repo, a)),
    whyPanel(repo, a));
  return creature;
}
