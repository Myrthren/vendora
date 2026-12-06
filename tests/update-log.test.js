'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const log = require('../bot/update-log');

test('verifies GitHub signatures with a timing-safe comparison', () => {
  const body = Buffer.from('{"ref":"refs/heads/main"}');
  const secret = 'test-secret';
  const signature = 'sha256=' + crypto.createHmac('sha256', secret).update(body).digest('hex');
  assert.equal(log.validSignature(body, signature, secret), true);
  assert.equal(log.validSignature(body, signature.replace(/.$/, '0'), secret), false);
  assert.equal(log.validSignature(body, 'sha1=bad', secret), false);
});

test('groups conventional commits and selects the highest semantic bump', () => {
  const commits = [
    { message: 'fix: handle expired inventory snapshots' },
    { message: 'feat: add release digest' },
    { message: 'docs: describe webhook setup' },
  ];
  assert.equal(log.requiredBump(commits), 'minor');
  assert.deepEqual(log.releaseNotes(commits), [
    { label: 'Fixes', items: ['Handle expired inventory snapshots'] },
    { label: 'Features', items: ['Add release digest'] },
    { label: 'Documentation', items: ['Describe webhook setup'] },
  ]);
});

test('breaking changes take precedence and versions roll correctly', () => {
  assert.equal(log.parseCommit('feat!: replace webhook protocol').bump, 'major');
  assert.equal(log.parseCommit('fix: compatibility\n\nBREAKING CHANGE: old clients fail').bump, 'major');
  assert.equal(log.bumpVersion('6.153.0', 'patch'), '6.153.1');
  assert.equal(log.bumpVersion('6.153.0', 'minor'), '6.154.0');
  assert.equal(log.bumpVersion('6.153.0', 'major'), '7.0.0');
});

test('uses the established Vendora message layout with the role mention last', () => {
  const message = log.messageForRelease({ version: '6.155.0', correlation: 'release-1', commits: [
    { message: 'feat: run Intel and Vendex web features on Netlify Functions' },
    { message: 'style: tint Intel launcher effects pink' },
  ] }, '1505563141088743464');
  assert.match(message, /^📦 \*\*Vendora v6\.155\*\* — Run Intel and Vendex web features on Netlify Functions\n\n• Run Intel and Vendex web features on Netlify Functions\n• Tint Intel launcher effects pink\n\n<@&1505563141088743464>/);
  assert.equal(message.includes(log.hiddenMarker('release-1')), true);
});

test('only compare statuses with the tracked commit behind the head are reachable', () => {
  assert.equal(log.reachableCompareStatus('ahead'), true);
  assert.equal(log.reachableCompareStatus('identical'), true);
  assert.equal(log.reachableCompareStatus('diverged'), false);
  assert.equal(log.reachableCompareStatus('behind'), false);
});


test('accepts empty successful PostgREST bodies', async () => {
  const store = log.createStore({ url: 'https://example.supabase.co', key: 'test-key', request: async () => new Response('', { status: 201 }) });
  await assert.doesNotReject(store.addCommit({ batch_id: 'b', sha: 'a', message: 'fix: retry', committed_at: new Date().toISOString() }));
});

test('releases a failed delivery so GitHub redelivery can retry', async () => {
  let failures = 1;
  let released = 0;
  const store = {
    claimDelivery: async () => true,
    releaseDelivery: async () => { released++; },
    openBatch: async () => null,
    createBatch: async row => ({ ...row, id: 'batch-1' }),
    addCommit: async () => { if (failures--) throw new Error('temporary storage failure'); },
  };
  const secret = 'test-secret';
  const raw = Buffer.from(JSON.stringify({ ref: 'refs/heads/main', before: 'a', after: 'b', commits: [{ id: 'b', message: 'feat!: launch Vendora v7', timestamp: new Date().toISOString() }] }));
  const headers = {
    'x-github-event': 'push', 'x-github-delivery': 'delivery-1',
    'x-hub-signature-256': 'sha256=' + crypto.createHmac('sha256', secret).update(raw).digest('hex'),
  };
  const release = log.createReleaseLog({ store, client: { isReady: () => true }, config: { secret, channelId: 'channel-1', initialVersion: '6.183.0', branch: 'main', windowHours: 4 } });
  await assert.rejects(release.receive(raw, headers), /temporary storage failure/);
  assert.equal(released, 1);
  assert.equal((await release.receive(raw, headers)).status, 202);
});

test('replays a claimed delivery if its commit was never recorded', async () => {
  let added = 0;
  const store = {
    claimDelivery: async () => false,
    batchesWithCommit: async () => [],
    openBatch: async () => null,
    createBatch: async row => ({ ...row, id: 'batch-1' }),
    addCommit: async () => { added++; },
  };
  const secret = 'test-secret';
  const raw = Buffer.from(JSON.stringify({ ref: 'refs/heads/main', before: 'a', after: 'b', commits: [{ id: 'b', message: 'feat!: launch Vendora v7', timestamp: new Date().toISOString() }] }));
  const headers = {
    'x-github-event': 'push', 'x-github-delivery': 'delivery-1',
    'x-hub-signature-256': 'sha256=' + crypto.createHmac('sha256', secret).update(raw).digest('hex'),
  };
  const release = log.createReleaseLog({ store, client: { isReady: () => true }, config: { secret, channelId: 'channel-1', initialVersion: '6.183.0', branch: 'main', windowHours: 4 } });
  assert.equal((await release.receive(raw, headers)).body.accepted, true);
  assert.equal(added, 1);
});
