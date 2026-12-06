import { thresholds } from './analytics-core.mjs';

export function observePageErrors(view, tracker) {
  if (tracker?.environment !== 'test') return () => {};
  const controller = new view.AbortController();
  const options = { signal: controller.signal, capture: true };
  const seenResources = new WeakSet();
  const counts = new Map();
  function send(eventName, field = null, value = null) {
    const key = field ? eventName + '/' + value : eventName;
    const count = counts.get(key) || 0;
    if (count >= thresholds.maxErrorsPerType) return;
    if (tracker.track(eventName, field ? { [field]: value } : {})) counts.set(key, count + 1);
  }

  view.addEventListener('error', event => {
    if (event.target === view) {
      send('javascript_error', 'error_type', 'runtime');
      return;
    }
    const element = event.target;
    if (!(element instanceof view.Element) || seenResources.has(element)) return;
    // Work motion failures have their own lifecycle and cancellation classification.
    if (element.matches('#work .gallery-motion')) return;
    const type = element.tagName;
    if (type === 'LINK' && !element.relList.contains('stylesheet')) return;
    const resource = ({ SCRIPT: 'script', LINK: 'stylesheet', VIDEO: 'media', SOURCE: 'media' })[type];
    if (type !== 'IMG' && !resource) return;
    if (type === 'VIDEO' && (element.error?.code === 1 || !element.getAttribute('src') && !element.currentSrc)) return;
    seenResources.add(element);
    if (type === 'IMG') send('image_load_error');
    else send('resource_load_error', 'resource_type', resource);
  }, options);
  view.addEventListener('unhandledrejection', event => {
    if (event.reason?.name !== 'AbortError') send('javascript_error', 'error_type', 'promise_rejection');
  }, options);
  return () => controller.abort();
}
