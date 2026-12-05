'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { WHOP_API_VERSION, buildWhopCheckout, parseWhopMembership } = require('../bot/whop-compat');

const tiers = { plan_basic: 'basic', plan_pro: 'pro', plan_elite: 'elite' };

test('checkout pins variant request and carries the Discord identity', () => {
  assert.equal(WHOP_API_VERSION, '2026-10-27-2');
  assert.deepEqual(buildWhopCheckout({
    accountId: 'biz_vendora', planId: 'plan_pro', discordId: '123', redirectUrl: 'https://vendora.site/dashboard'
  }), {
    account_id: 'biz_vendora',
    variant_id: 'plan_pro',
    metadata: { discord_id: '123', source: 'vendora_dashboard' },
    redirect_url: 'https://vendora.site/dashboard'
  });
});

test('current membership fields map to a paid tier and identity', () => {
  const m = parseWhopMembership({
    id: 'mem_1', user_id: 'user_1', variant_id: 'plan_elite',
    product_id: 'prod_vendora', status: 'active', metadata: { discord_id: '123' }
  }, tiers);
  assert.equal(m.tier, 'elite');
  assert.equal(m.whop_user_id, 'user_1');
  assert.equal(m.product_id, 'prod_vendora');
  assert.equal(m.metadata.discord_id, '123');
});

test('legacy membership fields remain supported', () => {
  const m = parseWhopMembership({
    id: 'mem_2', user: { id: 'user_2', email: 'buyer@example.com' },
    plan: { id: 'plan_basic' }, product: { id: 'prod_vendora' }, status: 'canceling'
  }, tiers);
  assert.equal(m.tier, 'basic');
  assert.equal(m.whop_email, 'buyer@example.com');
  assert.equal(m.plan_id, 'plan_basic');
});

test('unmapped membership cannot accidentally grant a tier', () => {
  const m = parseWhopMembership({
    id: 'mem_3', user_id: 'user_3', variant_id: 'plan_other',
    product_id: 'prod_vendora', status: 'active'
  }, tiers);
  assert.equal(m.tier, null);
});
