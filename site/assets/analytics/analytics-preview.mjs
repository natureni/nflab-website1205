import { createPreviewTracker, observeWork } from './analytics-core.mjs';
import { identifyPage, observeInteractions } from './interaction-tracking.mjs';
import { observePageErrors } from './error-tracking.mjs';
import { observeWorkMotion } from './works-motion-tracking.mjs';

export function startPreviewAnalytics(view, { consent, record, localDebug = false } = {}) {
  const page = identifyPage(view);
  const document = view.document;
  const tracker = createPreviewTracker({
    url: view.location, localDebug, consent, record, pageType: page.pageType,
    language: document.documentElement?.lang.toLowerCase().startsWith('zh') ? 'zh' : 'en',
  });
  if (!tracker.canTrack()) return () => {};
  const stop = [
    observeWork(document.getElementById('work'), tracker),
    observeWorkMotion(view, tracker),
    observeInteractions(view, tracker, page),
    observePageErrors(view, tracker),
  ];
  return () => stop.forEach(disconnect => disconnect());
}
