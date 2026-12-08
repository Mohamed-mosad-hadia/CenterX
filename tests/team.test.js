import test from 'node:test';
import assert from 'node:assert/strict';
import { listTeamUsers, updateAssistantPermissions } from '../src/services/teamService.js';

test('team changes and reads use authenticated API requests', async t => {
  const calls = [];
  t.mock.method(globalThis,'fetch',async (url,options) => {
    calls.push({url,...options});
    return Response.json([]);
  });
  await listTeamUsers();
  await updateAssistantPermissions('helper',['students.delete']);
  assert.equal(calls[0].url,'/api/team');
  assert.equal(calls[1].method,'PUT');
  assert.deepEqual(JSON.parse(calls[1].body),{permissions:['students.delete']});
  assert.equal(calls[1].credentials,'same-origin');
});
