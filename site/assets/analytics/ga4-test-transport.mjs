import { resolveEnvironment, workIds } from './analytics-core.mjs';
import { identifyPage } from './interaction-tracking.mjs';
import { startPreviewAnalytics } from './analytics-preview.mjs';
import { campaignFields, createCampaignAttribution } from './campaign-attribution.mjs';

const sessions = new WeakMap();
const denied = Object.freeze({
  analytics_storage: 'denied', ad_storage: 'denied',
  ad_user_data: 'denied', ad_personalization: 'denied',
});

function pageDimensions(view) {
  const page = identifyPage(view);
  const language = view.document.documentElement?.lang.toLowerCase().startsWith('zh') ? 'zh' : 'en';
  const languagePath = language === 'zh' ? '/zh' : '';
  let path = '/unclassified';
  if (page.pageType === 'home') path = '/';
  if (page.caseId === workIds['hamilton-island']) path = '/work/hamilton-island/';
  if (page.caseId === workIds['roseville-avenue']) path = '/case-studies/roseville/';
  if (page.pageType === 'not_found') path = '/404';
  return {
    page_location: view.location.origin + languagePath + path,
    page_referrer: '',
    page_title: 'NFLAB ' + page.pageType,
    page_language: language,
    page_type: page.pageType,
    environment: 'test',
  };
}

// Instantiate only when the operator has verified that the ID belongs to the
// independent TEST stream and disabled its Enhanced Measurement.
export function createGa4TestSession(view, { measurementId, testStreamVerified, consent } = {}) {
  if (resolveEnvironment(view.location) !== 'test' ||
      testStreamVerified !== true || typeof consent !== 'function' ||
      typeof measurementId !== 'string' || !/^G-[A-Z0-9]{6,20}$/.test(measurementId) ||
      sessions.has(view) || view.gtag || (view.dataLayer != null && !Array.isArray(view.dataLayer)) ||
      view.document.querySelector('script[src*="googletagmanager.com/"]')) return null;

  const document = view.document;
  const disableKey = 'ga-disable-' + measurementId;
  const attribution = createCampaignAttribution(view);
  let state = 'idle';
  let configured = false;
  let viewed = false;
  let off = null;
  let gtag = null;
  let fields;

  function consentStatus() {
    try { return consent(); } catch { return null; }
  }
  const allowed = () => consentStatus() === true;

  function record({ name, ...parameters }) {
    if (state !== 'ready' || !allowed() || view[disableKey]) return;
    gtag('event', name, {
      ...parameters, ...fields, send_to: measurementId, debug_mode: true,
    });
  }

  function activate() {
    if (!allowed() || state !== 'ready') return;
    fields = { ...pageDimensions(view), ...campaignFields(attribution.active()) };
    view[disableKey] = false;
    gtag('consent', 'update', { analytics_storage: 'granted' });
    if (!viewed) {
      viewed = true;
      record({ name: 'page_view' });
    }
    if (!off) off = startPreviewAnalytics(view, { consent: allowed, record });
  }

  function load() {
    if (document.querySelector('script[src*="googletagmanager.com/"]') || view.gtag) {
      state = 'blocked';
      return;
    }
    state = 'loading';
    view.dataLayer ??= [];
    gtag = function () { view.dataLayer.push(arguments); };
    view.gtag = gtag;
    fields = { ...pageDimensions(view), ...campaignFields(attribution.active()) };
    const privacy = { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false };
    gtag('consent', 'default', denied);
    gtag('set', { ...fields, ...privacy });
    gtag('js', new Date());
    gtag('config', measurementId, { ...fields, ...privacy });
    configured = true;
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(measurementId);
    script.addEventListener('load', () => {
      state = 'ready';
      activate();
    }, { once: true });
    script.addEventListener('error', () => { state = 'blocked'; }, { once: true });
    document.head.append(script);
  }

  function syncConsent() {
    const decision = consentStatus();
    if (decision !== true) {
      // Leave the existing tag disabled and detach local observers.
      view[disableKey] = true;
      off?.();
      off = null;
      if (decision === false || configured) attribution.clear();
      return;
    }
    if (state === 'idle') load();
    else activate();
  }

  const session = Object.freeze({ syncConsent });
  sessions.set(view, session);
  view[disableKey] = true;
  return session;
}
