import { test } from 'node:test';
import assert from 'node:assert/strict';
import { variationFor, STRAPS, ACCESSORIES } from '../src/creature/mascot.mjs';
import en from '../src/i18n/en.mjs';
import fr from '../src/i18n/fr.mjs';

test('creature variation is deterministic and stays in range', () => {
  assert.deepEqual(variationFor('unconference-me'), variationFor('Unconference-Me'));
  assert.notDeepEqual(variationFor('unconference-me'), variationFor('Unconference3'));
  for (const name of ['a', 'repogotchi', 'dotnet/runtime', '.github']) {
    const v = variationFor(name);
    assert.ok(v.hue >= -22 && v.hue <= 22);
    assert.ok(STRAPS.includes(v.strap) && ACCESSORIES.includes(v.accessory));
  }
});

test('EN and FR dictionaries have the same keys and placeholders', () => {
  assert.deepEqual(Object.keys(fr).sort(), Object.keys(en).sort());
  const vars = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
  for (const k of Object.keys(en)) assert.deepEqual(vars(fr[k]), vars(en[k]), k);
});
