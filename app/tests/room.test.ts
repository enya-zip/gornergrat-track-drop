import { describe, expect, it } from 'vitest';
import * as rules from '../src/logic.js';
// Track Drop deliberately runs solo on the device; no network roundtrip in its input path.
describe('Track Drop rules', () => {
 it('rejects spectators and out-of-range pieces', () => {
  const s = rules.applyAction(rules.setup(['pilot']), 'pilot', { type: 'start', mode: 'journey', seed: 3100 });
  expect(rules.validateAction(s, 'other', {type:'place',x:2,y:6,turn:0}).ok).toBe(false);
  expect(rules.validateAction(s, 'pilot', {type:'place',x:2,y:6,turn:9}).ok).toBe(false);
 });
 it('gives all daily players the same map', () => {
  const a = rules.applyAction(rules.setup(['pilot']), 'pilot', {type:'start',mode:'daily',seed:20261031});
  const b = rules.applyAction(rules.setup(['pilot']), 'pilot', {type:'start',mode:'daily',seed:20261031});
  expect(a).toEqual(b);
 });
 it('rejects construction while paused', () => {
  const s = rules.applyAction(rules.setup(['pilot']), 'pilot', {type:'start',mode:'journey',seed:3100});
  const paused = rules.applyAction(s, 'pilot', {type:'pause'});
  expect(rules.validateAction(paused, 'pilot', {type:'place',x:2,y:6,turn:0}).ok).toBe(false);
 });
});
