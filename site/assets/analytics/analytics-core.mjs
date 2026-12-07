const testHosts = new Set([
  'nflab-website.pages.dev',
  '47ceaf71.nflab-website.pages.dev',
  'e0af58c5.nflab-website.pages.dev',
]);
const localHosts = new Set(['localhost', '127.0.0.1', '[::1]']);

export const thresholds = Object.freeze({
  exposureRatio: 0.5,
  exposureMs: 1000,
  motionIntentMs: 180,
  playbackProgressMs: 120,
  engagementMs: 1000,
  maxErrorsPerType: 3,
});

export function resolveEnvironment(url, { localDebug = false } = {}) {
  if (!url || typeof url.hostname !== 'string') return 'disabled';
  const host = url.hostname.toLowerCase();
  if (localDebug && localHosts.has(host) && ['http:', 'https:'].includes(url.protocol)) {
    return 'test';
  }
  if (url.protocol !== 'https:') return 'disabled';
  if (host === 'nflabviz.com') return 'production';
  return testHosts.has(host) || host.endsWith('.nflab-website.pages.dev') ? 'test' : 'disabled';
}

// Permanent map for the V4 baseline. Assign unused values to new projects.
export const workIds = Object.freeze({
  'hamilton-island': 'work_001',
  'fairmont-empress': 'work_002',
  'chatswood': 'work_003',
  'roseville-avenue': 'work_004',
  '5-martin-place': 'work_005',
  'site-a': 'work_006',
  'site-b': 'work_007',
  'site-c': 'work_008',
  'parramatta': 'work_009',
  'westmead': 'work_010',
  'airlie-beach': 'work_011',
  '42-manning': 'work_012',
  'luminaqua': 'work_013',
  'lot8440': 'work_014',
  'smoker-park': 'work_015',
  '367-collins-street': 'work_016',
  'normandy': 'work_017',
  'selected-018': 'work_018',
  'selected-019': 'work_019',
  'selected-020': 'work_020',
  'archive-001': 'work_021',
  'archive-002': 'work_022',
  'archive-003': 'work_023',
  'archive-004': 'work_024',
  'archive-005': 'work_025',
  'archive-006': 'work_026',
  'archive-007': 'work_027',
  'archive-008': 'work_028',
  'archive-009': 'work_029',
  'archive-010': 'work_030',
  'archive-011': 'work_031',
  'archive-012': 'work_032',
  'archive-013': 'work_033',
  'archive-014': 'work_034',
  'archive-015': 'work_035',
  'archive-016': 'work_036',
  'archive-017': 'work_037',
  'archive-018': 'work_038',
  'archive-019': 'work_039',
  'archive-020': 'work_040',
  'archive-021': 'work_041',
  'archive-022': 'work_042',
  'archive-023': 'work_043',
  'archive-024': 'work_044',
  'archive-025': 'work_045',
  'archive-026': 'work_046',
  'archive-027': 'work_047',
  'archive-028': 'work_048',
  'archive-029': 'work_049',
  'archive-030': 'work_050',
  'archive-031': 'work_051',
  'archive-032': 'work_052',
  'archive-033': 'work_053',
  'archive-034': 'work_054',
  'archive-035': 'work_055',
  'archive-036': 'work_056',
  'archive-037': 'work_057',
  'archive-038': 'work_058',
  'archive-039': 'work_059',
  'archive-040': 'work_060',
  'archive-041': 'work_061',
  'archive-042': 'work_062',
  'archive-043': 'work_063',
  'archive-044': 'work_064',
  'archive-045': 'work_065',
  'archive-046': 'work_066',
  'archive-047': 'work_067',
  'archive-048': 'work_068',
  'archive-049': 'work_069',
  'archive-050': 'work_070',
  'archive-051': 'work_071',
  'archive-052': 'work_072',
  'archive-053': 'work_073',
  'archive-054': 'work_074',
  'archive-055': 'work_075',
  'archive-056': 'work_076',
  'archive-057': 'work_077',
  'archive-058': 'work_078',
  'archive-059': 'work_079',
  'archive-060': 'work_080',
  'archive-061': 'work_081',
  'archive-062': 'work_082',
});

const categories = new Set(['architecture', 'interiors', 'digital']);
const interactions = new Set(['mouse', 'touch', 'pen', 'keyboard']);
const filters = new Set(['all', 'architecture', 'interiors']);
const validProjectId = value => typeof value === 'string' && /^work_[0-9]{3}$/.test(value);
const validCategory = value => categories.has(value);
const motionParameters = {
  project_id: validProjectId,
  category: validCategory,
  interaction_type: value => interactions.has(value),
};
const errorTypes = new Set(['network', 'decode', 'unsupported', 'blocked', 'play_rejected']);
const entryPoints = new Set(['navigation', 'contact', 'services', 'other']);
const languages = new Set(['zh', 'en']);
const pageTypes = new Set(['home', 'case_study', 'other', 'not_found']);
const validExperience = value => value === 'experience_001';
const validScene = value => /^scene_00[1-6]$/.test(value);
const validDuration = value => Number.isInteger(value) && value > 0 && value <= 3600000;
const rules = Object.freeze({
  work_impression: { project_id: validProjectId, category: validCategory },
  work_click: { project_id: validProjectId, category: validCategory, interaction_type: value => interactions.has(value) },
  work_filter: { filter: value => filters.has(value) },
  animated_image_display: motionParameters,
  video_play_attempt: motionParameters,
  video_play_success: motionParameters,
  video_play_cancelled: motionParameters,
  video_play_failed: { ...motionParameters, error_type: value => errorTypes.has(value) },
  video_load_error: { ...motionParameters, error_type: value => errorTypes.has(value) },
  video_engagement: { ...motionParameters, duration_ms: validDuration },
  case_study_view: { project_id: validProjectId },
  case_study_engagement: { project_id: validProjectId, duration_ms: validDuration },
  digital_experience_open: { experience_id: validExperience },
  digital_hotspot_click: { experience_id: validExperience, scene_id: validScene },
  digital_scene_change: { experience_id: validExperience, scene_id: validScene, entry_point: value => value === 'map' || value === 'list' },
  film_play: { experience_id: validExperience },
  image_lightbox_open: { project_id: validProjectId },
  contact_click: { entry_point: value => entryPoints.has(value) },
  email_click: { entry_point: value => entryPoints.has(value) },
  language_switch: { target_language: value => languages.has(value) },
  image_load_error: {},
  resource_load_error: { resource_type: value => ['script', 'stylesheet', 'media'].includes(value) },
  javascript_error: { error_type: value => value === 'runtime' || value === 'promise_rejection' },
  page_not_found: {},
});

// The preview only emits to an explicitly supplied test receiver.
export function createPreviewTracker({ url, localDebug, consent, record, language, pageType = 'other' } = {}) {
  const environment = resolveEnvironment(url, { localDebug });
  const pageLanguage = language === 'zh' ? 'zh' : 'en';
  const page = pageTypes.has(pageType) ? pageType : 'other';
  function canTrack() {
    try {
      return environment === 'test' && typeof consent === 'function' &&
        typeof record === 'function' && consent() === true;
    } catch {
      return false;
    }
  }
  return Object.freeze({
    environment,
    canTrack,
    track(name, parameters = {}) {
      const schema = Object.hasOwn(rules, name) && rules[name];
      if (!schema || !canTrack()) return false;
      try {
        if (!parameters || typeof parameters !== 'object') return false;
        const event = { name, environment, page_language: pageLanguage, page_type: page };
        for (const [key, validate] of Object.entries(schema)) {
          if (!validate(parameters[key])) return false;
          event[key] = parameters[key];
        }
        record(Object.freeze(event));
        return true;
      } catch {
        return false;
      }
    },
  });
}

export function workParameters(card) {
  const id = card.dataset.projectId;
  if (!Object.hasOwn(workIds, id)) return null;
  return { project_id: workIds[id], category: card.dataset.category };
}

export function observeWork(root, tracker) {
  if (!root || tracker?.environment !== 'test') return () => {};
  const cardSelector = '[data-project-id][data-category]';
  const doc = root.ownerDocument;
  const view = doc.defaultView;
  const seen = new Set();
  const watched = new Set();
  const visible = new Set();
  const timers = new Map();

  function cancel(card) {
    view.clearTimeout(timers.get(card));
    timers.delete(card);
  }

  function schedule(card) {
    const parameters = workParameters(card);
    if (!parameters || seen.has(parameters.project_id) || timers.has(card) || doc.visibilityState !== 'visible') return;
    const timer = view.setTimeout(() => {
      timers.delete(card);
      if (!root.contains(card) || !visible.has(card) || doc.visibilityState !== 'visible') return;
      if (tracker.track('work_impression', parameters)) seen.add(parameters.project_id);
    }, thresholds.exposureMs);
    timers.set(card, timer);
  }

  const observer = typeof view.IntersectionObserver === 'function'
    ? new view.IntersectionObserver(entries => {
      for (const entry of entries) {
        const card = entry.target;
        if (root.contains(card) && entry.isIntersecting && entry.intersectionRatio >= thresholds.exposureRatio) {
          visible.add(card);
          schedule(card);
        } else {
          visible.delete(card);
          cancel(card);
        }
      }
    }, { threshold: thresholds.exposureRatio })
    : null;

  function registerCards() {
    if (!observer) return;
    for (const card of watched) {
      if (root.contains(card)) continue;
      observer.unobserve(card);
      watched.delete(card);
      visible.delete(card);
      cancel(card);
    }
    for (const card of root.querySelectorAll(cardSelector)) {
      if (watched.has(card)) continue;
      watched.add(card);
      observer.observe(card);
    }
  }

  function visibilityChanged() {
    for (const card of timers.keys()) cancel(card);
    if (doc.visibilityState === 'visible') {
      for (const card of watched) {
        observer.unobserve(card);
        observer.observe(card);
      }
      visible.clear();
    }
  }

  function captureClick(event) {
    const control = event.target.closest?.('button[data-filter]');
    if (control) {
      tracker.track('work_filter', { filter: control.dataset.filter });
      return;
    }
    const card = event.target.closest?.(cardSelector);
    const parameters = card && workParameters(card);
    if (!parameters) return;
    const interaction = event.detail === 0 ? 'keyboard' : (event.pointerType || 'mouse');
    tracker.track('work_click', { ...parameters, interaction_type: interaction });
  }

  const filterChanges = new view.MutationObserver(registerCards);
  registerCards();
  filterChanges.observe(root, { childList: true, subtree: true });
  root.addEventListener('click', captureClick, true);
  doc.addEventListener('visibilitychange', visibilityChanged);

  return () => {
    observer?.disconnect();
    filterChanges.disconnect();
    for (const card of timers.keys()) cancel(card);
    root.removeEventListener('click', captureClick, true);
    doc.removeEventListener('visibilitychange', visibilityChanged);
  };
}
