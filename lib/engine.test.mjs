// Run with: node --test lib/engine.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { runPipeline, verdict, nextRun, TESTS, FAULTS } from './engine.js';

const expected = { none: [], leak: ['leak'], codes: ['codes'], copies: ['copies'], unstable: ['waves'], typo: ['report'] };
const failed = r => r.checks.filter(c => !c.passed).map(c => c.id);

for (const [fault, ids] of Object.entries(expected))
  test(`${fault}: only the right check fails, on 10 datasets`, () => {
    for (let seed = 21; seed < 31; seed++) assert.deepEqual(failed(runPipeline({ seed, fault })), ids);
  });
test('every fix leads to a run with no failed checks', () => {
  for (const { id } of FAULTS) { const next = nextRun(runPipeline({ fault: id })); if (next) assert.deepEqual(failed(runPipeline(next)), []); }
});
test('patternless data is rejected at the default seed', () => assert.equal(verdict(runPipeline({ fault: 'noise' }), true), 'Reject'));
test('approval needs a human sign-off', () => {
  const r = runPipeline();
  assert.equal(verdict(r, false), 'Approve with changes');
  assert.equal(verdict(r, true), 'Approve');
});
test('twelve tests are described', () => assert.equal(TESTS.length, 12));
