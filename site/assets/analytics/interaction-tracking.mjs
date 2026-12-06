import { thresholds, workIds, workParameters } from './analytics-core.mjs';

const cases = {
  '/work/hamilton-island': workIds['hamilton-island'],
  '/case-studies/roseville': workIds['roseville-avenue'],
};
const scenes = {
  'Spot3.webp': 'scene_001',
  'Spot5.webp': 'scene_002',
  'Spot6.webp': 'scene_003',
  'Spot7-A.webp': 'scene_004',
  'Spot7-B.webp': 'scene_005',
  'Spot8.webp': 'scene_006',
};
const experience = Object.freeze({ experience_id: 'experience_001' });

export function identifyPage(view) {
  const { pathname } = view.location;
  const cleaned = pathname.replace(/^\/zh(?=\/|$)/, '').replace(/\/index\.html$/, '').replace(/\/$/, '');
  const caseId = Object.hasOwn(cases, cleaned) ? cases[cleaned] : null;
  if (caseId) return { pageType: 'case_study', caseId };
  if (view.document.documentElement?.dataset.pageType === 'not-found') return { pageType: 'not_found' };
  return { pageType: cleaned ? 'other' : 'home' };
}

function observeCase(view, tracker, caseId, options) {
  const parameters = { project_id: caseId };
  let viewed = false;
  let started = null;
  let accrued = 0;
  function start() {
    if (view.document.hidden || !tracker.canTrack()) return;
    if (!viewed) viewed = tracker.track('case_study_view', parameters);
    started ??= view.performance.now();
  }
  function pause() {
    if (started === null) return;
    if (tracker.canTrack()) {
      accrued += view.performance.now() - started;
      if (accrued >= thresholds.engagementMs) {
        tracker.track('case_study_engagement', {
          ...parameters, duration_ms: Math.min(3600000, Math.round(accrued)),
        });
        accrued = 0;
      }
    } else {
      accrued = 0;
    }
    started = null;
  }
  view.document.addEventListener('visibilitychange', () => {
    if (view.document.hidden) pause();
    else start();
  }, options);
  view.addEventListener('pagehide', pause, options);
  view.addEventListener('pageshow', start, options);
  start();
}

function observeExperience(view, tracker, options) {
  const section = view.document.getElementById('experiences');
  const still = section?.querySelector('#park-view');
  if (!section || !still) return () => {};
  let opened = false;
  let current = still.getAttribute('src');
  function open() {
    if (!opened && !view.document.hidden) opened = tracker.track('digital_experience_open', experience);
  }
  const observer = typeof view.IntersectionObserver === 'function' ? new view.IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= 0.5)) open();
  }, { threshold: 0.5 }) : null;
  observer?.observe(section.querySelector('h2') || still);
  section.addEventListener('click', event => {
    const button = event.target.closest?.('button[data-src]');
    const source = button?.dataset.src;
    const file = source?.split('/').pop();
    if (!Object.hasOwn(scenes, file)) return;
    const map = Boolean(button.closest('.park-map'));
    const parameters = { ...experience, scene_id: scenes[file] };
    open();
    if (map) tracker.track('digital_hotspot_click', parameters);
    if (current !== source && button.getAttribute('aria-pressed') === 'true' && still.getAttribute('src') === source) {
      tracker.track('digital_scene_change', { ...parameters, entry_point: map ? 'map' : 'list' });
      current = source;
    }
  }, options);
  const film = section.querySelector('#park-film video');
  if (film) {
    let origin = 0;
    let recorded = false;
    film.addEventListener('play', () => {
      origin = film.currentTime;
      recorded = false;
    }, options);
    film.addEventListener('seeking', () => { origin = film.currentTime; }, options);
    film.addEventListener('timeupdate', () => {
      if (recorded || film.paused || film.seeking || view.document.hidden) return;
      if ((film.currentTime - origin) * 1000 >= thresholds.playbackProgressMs) {
        open();
        recorded = tracker.track('film_play', experience);
      }
    }, options);
  }
  return () => observer?.disconnect();
}

export function observeInteractions(view, tracker, { pageType, caseId } = identifyPage(view)) {
  if (tracker?.environment !== 'test') return () => {};
  const doc = view.document;
  const controller = new view.AbortController();
  const options = { signal: controller.signal };
  if (caseId) observeCase(view, tracker, caseId, options);
  if (pageType === 'not_found') tracker.track('page_not_found');
  const stopExperience = observeExperience(view, tracker, options);
  doc.addEventListener('click', event => {
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    const href = link.getAttribute('href');
    if (href === '#contact') tracker.track('contact_click', { entry_point: 'navigation' });
    if (/^mailto:/i.test(href)) {
      const entryPoint = link.closest('#contact') ? 'contact' : link.closest('#services') ? 'services' : 'other';
      tracker.track('email_click', { entry_point: entryPoint });
    }
    if (link.closest('.lang,[aria-label="Language"]') && link.origin === view.location.origin) {
      const target = /^\/zh(?:\/|$)/.test(link.pathname) ? 'zh' : 'en';
      const current = /^\/zh(?:\/|$)/.test(view.location.pathname) ? 'zh' : 'en';
      if (target !== current) tracker.track('language_switch', { target_language: target });
    }
  }, { ...options, capture: true });
  doc.addEventListener('dblclick', event => {
    const image = event.target.closest?.('img');
    if (!image || doc.querySelector('.nflab-lightbox.open')) return;
    const card = image.closest('#work [data-project-id][data-category]');
    const project = card ? workParameters(card)?.project_id : caseId;
    if (!project) return;
    view.setTimeout(() => {
      if (!controller.signal.aborted && doc.querySelector('.nflab-lightbox.open')) {
        tracker.track('image_lightbox_open', { project_id: project });
      }
    }, 0);
  }, { ...options, capture: true });
  return () => {
    stopExperience();
    controller.abort();
  };
}
