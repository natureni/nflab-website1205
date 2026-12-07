import { createGa4TestSession } from './ga4-test-transport.mjs';

// Preview-only test collection. The production domain is rejected by the
// environment guard in analytics-core.mjs.
const measurementId = 'G-LDRGRZQX0V';
const isPreview = location.protocol === 'https:' &&
  (location.hostname === 'nflab-website.pages.dev' || location.hostname.endsWith('.nflab-website.pages.dev'));

if (isPreview) {
  const session = createGa4TestSession(window, {
    measurementId,
    testStreamVerified: true,
    consent: () => true,
  });
  session?.syncConsent();
}
