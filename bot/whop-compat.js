'use strict';

// Keep Vendora's checkout request and membership parser on the same Whop API
// version. Whop retains plan_ IDs while naming the resource "variant".
const WHOP_API_VERSION = '2026-10-27-2';

function buildWhopCheckout({ accountId, planId, discordId, redirectUrl }) {
  if (!accountId || !planId || !discordId || !redirectUrl) {
    throw new Error('Whop checkout configuration is incomplete');
  }
  return {
    account_id: accountId,
    variant_id: planId,
    metadata: { discord_id: discordId, source: 'vendora_dashboard' },
    redirect_url: redirectUrl,
  };
}

function parseWhopMembership(data, planTiers) {
  const pick = (...values) => values.find(v => typeof v === 'string' && v) || null;
  const planId = pick(data?.variant?.id, data?.variant_id, data?.plan?.id, data?.plan_id, data?.plan);
  return {
    membership_id: pick(data?.id, data?.membership_id, data?.membership?.id),
    whop_user_id: pick(data?.user?.id, data?.user_id, data?.user),
    whop_email: pick(data?.user?.email, data?.email),
    plan_id: planId, // existing Supabase column name
    product_id: pick(data?.product?.id, data?.product_id, data?.access_pass?.id),
    status: pick(data?.status, data?.membership?.status),
    tier: planId ? (planTiers[planId] || null) : null,
    metadata: data?.metadata || {},
  };
}

module.exports = { WHOP_API_VERSION, buildWhopCheckout, parseWhopMembership };
