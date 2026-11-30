import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hungerLevel, sickLevel, dirtyLevel, joyLevel, loveScore, assess, roomFor } from '../src/state/scoring.mjs';

test('hunger levels', () => {
  for (const [days, level] of [[null, 'unknown'], [0, 'fed'], [30, 'fed'], [31, 'peckish'], [90, 'peckish'],
    [91, 'hungry'], [365, 'hungry'], [366, 'starving']]) {
    assert.equal(hungerLevel(days), level, `days=${days}`);
  }
});

test('sick levels', () => {
  for (const [input, level] of [
    [{}, 'unknown'], [{ majorBehind: 1, botPrs: 2 }, 'healthy'], [{ majorBehind: 2 }, 'sick'],
    [{ botPrs: 3 }, 'sick'], [{ majorBehind: 6 }, 'very-sick'], [{ botPrs: 10 }, 'very-sick'],
    [{ majorBehind: null, botPrs: 0 }, 'healthy'],
  ]) assert.equal(sickLevel(input), level, JSON.stringify(input));
});

test('dirty levels, Copilot-assigned issues count half', () => {
  for (const [input, level] of [
    [{}, 'unknown'], [{ openIssues: 2 }, 'clean'], [{ openIssues: 3 }, 'dirty'], [{ openIssues: 8 }, 'filthy'],
    [{ openIssues: 3, copilotAssignedOpen: 1 }, 'clean'], [{ openIssues: 8, copilotAssignedOpen: 1 }, 'dirty'],
  ]) assert.equal(dirtyLevel(input), level, JSON.stringify(input));
});

test('joy levels', () => {
  for (const [score, level] of [[0, 'neutral'], [9, 'neutral'], [10, 'curious'], [34, 'curious'],
    [35, 'happy'], [64, 'happy'], [65, 'very-happy'], [100, 'very-happy']]) {
    assert.equal(joyLevel(score), level, `score=${score}`);
  }
});

test('love score saturates and stays within 0-100', () => {
  assert.equal(loveScore({}), 0);
  const max = loveScore({ prs: 2000, prsMerged: 2000, assignedIssues: 500, reviewedPrs: 500,
    files: { instructions: true, agentsMd: true, agentsDir: true, instructionsDir: true, promptsDir: true, setupSteps: true } });
  assert.equal(max, 100);
  const some = loveScore({ prs: 5, prsMerged: 5 });
  assert.ok(some > 10 && some < 45, `got ${some}`);
});

const now = Date.parse('2026-11-30T00:00:00Z');
const base = { lastCommitAt: '2026-11-20T00:00:00Z', openIssues: 0, deps: { majorBehind: 0, botPrs: 0 },
  copilot: { prs: 0, prsMerged: 0, assignedIssues: 0, assignedOpen: 0, reviewedPrs: 0, files: {} } };

test('needs stack, pose follows the most severe one, smile survives problems', () => {
  const a = assess({ ...base, lastCommitAt: '2026-08-01T00:00:00Z', openIssues: 9, deps: { majorBehind: 0, botPrs: 4 },
    copilot: { ...base.copilot, prs: 20, prsMerged: 18, assignedIssues: 10 } }, { now });
  assert.deepEqual(a.needs, { hunger: 'hungry', sick: 'sick', dirty: 'filthy' });
  assert.equal(a.pose, 'dirty');
  assert.equal(a.joy, 'very-happy');
  assert.equal(a.smiling, true);
  assert.equal(roomFor(a), 'lounge');
});

test('rooms and special states', () => {
  assert.equal(roomFor(assess(base, { now })), 'garden');
  assert.equal(roomFor(assess({ ...base, lastCommitAt: '2020-01-01T00:00:00Z' }, { now })), 'nap');
  assert.equal(roomFor(assess({ ...base, isArchived: true }, { now })), 'hibernation');
  assert.equal(roomFor(assess({ ...base, isEmpty: true, lastCommitAt: null }, { now })), 'nursery');
  assert.equal(roomFor(assess({ ...base, deps: { botPrs: 12 } }, { now })), 'sickbay');
});

test('missing data is unknown, never healthy', () => {
  const a = assess({ lastCommitAt: null, openIssues: null, deps: {} }, { now });
  assert.deepEqual(a.unknown.sort(), ['copilot', 'dirty', 'hunger', 'sick']);
});
