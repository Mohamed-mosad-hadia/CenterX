import test from 'node:test';
import assert from 'node:assert/strict';
import { getStudentDashboardData } from '../src/services/studentDashboardService.js';
test('student portal uses only the authenticated dashboard endpoint', async t => {
  const fetch = t.mock.method(globalThis,'fetch', async () => Response.json({records:[],payments:[]}));
  const data = await getStudentDashboardData({studentId:'unused'});
  assert.equal(fetch.mock.calls[0].arguments[0],'/api/dashboard');
  assert.deepEqual(data.records,[]);
  assert.deepEqual(data.payments,[]);
});
