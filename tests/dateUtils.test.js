import test from 'node:test';
import assert from 'node:assert/strict';
import { getCallStatus, getDaysSinceCall } from '../src/utils/dateUtils.js';

const now = new Date(2026, 10, 13, 12);

test('contact status uses the original 3-day and 7-day boundaries', () => {
  assert.equal(getDaysSinceCall('2026-11-10', now), 3);
  assert.equal(getCallStatus('2026-11-10', now).status, 'RECENT');
  assert.equal(getCallStatus('2026-11-06', now).status, 'MEDIUM');
  assert.equal(getCallStatus('2026-11-05', now).status, 'LATE');
  assert.equal(getCallStatus('', now).status, 'NEVER');
});

test('future dates remain recent, matching the source behavior', () => {
  assert.equal(getCallStatus('2026-11-14', now).status, 'RECENT');
});
