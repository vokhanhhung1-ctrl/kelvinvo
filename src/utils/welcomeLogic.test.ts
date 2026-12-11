import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldSkipWelcome } from './welcomeLogic';

test('shouldSkipWelcome defaults to false on normal visit', () => {
  assert.equal(shouldSkipWelcome(''), false);
  assert.equal(shouldSkipWelcome('?tab=home'), false);
  assert.equal(shouldSkipWelcome('?autostart=0'), false);
});

test('shouldSkipWelcome returns true only when autostart=1', () => {
  assert.equal(shouldSkipWelcome('?autostart=1'), true);
  assert.equal(shouldSkipWelcome('?foo=bar&autostart=1'), true);
});
