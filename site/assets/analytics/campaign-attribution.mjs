const storageKey = 'nflab-test-campaign-v1';
const lifetimeMs = 30 * 60 * 1000;
const allowed = {
  utm_source: new Set(['email', 'linkedin', 'instagram', 'youtube', 'pinterest', 'newsletter', 'direct_outreach']),
  utm_medium: new Set(['email', 'organic_social', 'social', 'referral', 'qr']),
  utm_campaign: new Set([
    'client_outreach', 'christmas_2026', 'linkedin_organic', 'dubai_visit_2027',
    'australia_visit_2027', 'existing_client_reactivation',
  ]),
  utm_content: new Set(['cta', 'hero', 'work', 'case_study', 'signature', 'variant_a', 'variant_b']),
  utm_term: new Set(['architecture', 'interiors', 'visualisation', 'digital_experience']),
};

export function readCampaign(params) {
  const campaign = {};
  for (const [key, choices] of Object.entries(allowed)) {
    const entries = params.getAll(key);
    if (entries.length === 1 && choices.has(entries[0])) campaign[key] = entries[0];
  }
  return campaign.utm_campaign ? campaign : {};
}

export function createCampaignAttribution(view) {
  const firstQuery = new URLSearchParams(view.location.search);
  let landing = readCampaign(firstQuery);
  let ephemeral = null;

  function active() {
    const now = Date.now();
    if (landing.utm_campaign) {
      ephemeral = { campaign: landing, expires: now + lifetimeMs };
      landing = {};
      try { view.sessionStorage.setItem(storageKey, JSON.stringify(ephemeral)); } catch {}
    }
    if (!ephemeral) {
      try { ephemeral = JSON.parse(view.sessionStorage.getItem(storageKey) || 'null'); } catch {}
    }
    if (!ephemeral || !Number.isFinite(ephemeral.expires) || ephemeral.expires <= now ||
        ephemeral.expires > now + lifetimeMs || !ephemeral.campaign || typeof ephemeral.campaign !== 'object') return {};
    try { return readCampaign(new URLSearchParams(ephemeral.campaign)); } catch { return {}; }
  }

  return {
    active,
    clear() {
      landing = {};
      ephemeral = null;
      try { view.sessionStorage.removeItem(storageKey); } catch {}
    },
  };
}

export function campaignFields(campaign) {
  return Object.fromEntries(Object.entries(campaign).map(([key, value]) => [
    key === 'utm_campaign' ? 'campaign_name' : key.replace(/^utm_/, 'campaign_'),
    value,
  ]));
}
