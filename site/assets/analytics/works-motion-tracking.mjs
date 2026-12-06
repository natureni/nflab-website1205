import { thresholds, workParameters } from './analytics-core.mjs';

function visible(view, element) {
  if (view.document.visibilityState !== 'visible' || !element.isConnected) return false;
  const rect = element.getBoundingClientRect();
  return rect.bottom > 0 && rect.top < view.innerHeight && rect.right > 0 && rect.left < view.innerWidth;
}

function classifyError(stage, detail) {
  if (stage === 'media-error') return ({ 2: 'network', 3: 'decode', 4: 'unsupported' })[detail];
  if (detail === 'AbortError') return undefined;
  if (detail === 'NotAllowedError') return 'blocked';
  return detail === 'NotSupportedError' ? 'unsupported' : 'play_rejected';
}

export function observeWorkMotion(view, tracker) {
  if (tracker?.environment !== 'test' || view.NFLABWorkMotionObserver) return () => {};
  const sessions = new Map();
  const now = () => view.performance.now();
  const emit = (session, name, extra) => tracker.track(name, { ...session.parameters, ...extra });

  function attempt(session) {
    if (session.attempted) return;
    session.attempted = true;
    emit(session, 'video_play_attempt');
  }

  function sample(session) {
    const { video, entry } = session;
    const wall = now();
    const time = video.currentTime;
    const previous = session.sample;
    session.sample = { time, wall };
    if (!previous || !session.playing || video.paused || video.seeking ||
        video.readyState < 2 || video.style.opacity !== '1' || !visible(view, entry.el)) return;
    let change = time - previous.time;
    if (change < 0 && video.loop && Number.isFinite(video.duration)) change += video.duration;
    const wallTime = (wall - previous.wall) / 1000;
    if (change <= 0 || change > wallTime + 0.25) return;
    session.elapsedMs += change * 1000;
    if (!session.success && session.elapsedMs >= thresholds.playbackProgressMs) {
      attempt(session);
      session.success = true;
      emit(session, 'video_play_success');
    }
  }

  function finish(entry) {
    const session = sessions.get(entry);
    if (!session) return;
    sessions.delete(entry);
    session.abort.abort();
    if (!session.video) return;
    sample(session);
    if (session.success) {
      const duration = Math.min(3600000, Math.round(session.elapsedMs));
      emit(session, 'video_engagement', { duration_ms: duration });
    } else if (!session.failed && now() - session.started >= thresholds.motionIntentMs) {
      attempt(session);
      emit(session, 'video_play_cancelled');
    }
  }

  function start(stage, entry, detail) {
    const work = workParameters(entry.el);
    if (!work) return;
    const interaction = stage === 'video' ? detail : detail.pointerType;
    const parameters = { ...work, interaction_type: interaction };
    const abort = new view.AbortController();
    const options = { signal: abort.signal };
    const session = { entry, parameters, abort };
    sessions.set(entry, session);

    if (stage === 'webp') {
      const expected = new URL(detail.source, view.location.href).href;
      entry.image.addEventListener('load', () => {
        if (entry.image.currentSrc === expected && entry.image.naturalWidth && visible(view, entry.el)) {
          emit(session, 'animated_image_display');
          finish(entry);
        }
      }, options);
      return;
    }

    const video = entry.video;
    Object.assign(session, { video, started: now(), elapsedMs: 0, playing: false });
    video.addEventListener('playing', () => {
      session.playing = true;
      session.sample = { time: video.currentTime, wall: now() };
    }, options);
    video.addEventListener('timeupdate', () => sample(session), options);
    for (const name of ['waiting', 'pause', 'seeking', 'ended']) {
      video.addEventListener(name, () => {
        session.playing = false;
        session.sample = null;
      }, options);
    }
    view.document.addEventListener('visibilitychange', () => { session.sample = null; }, options);
  }

  function receive(stage, entry, detail) {
    if (stage === 'stop') {
      finish(entry);
      return;
    }
    if (stage === 'video' || stage === 'webp') {
      start(stage, entry, detail);
      return;
    }
    const session = sessions.get(entry);
    const errorType = classifyError(stage, detail);
    if (!session?.video || !errorType || session.failed) return;
    session.failed = true;
    attempt(session);
    emit(session, session.success ? 'video_load_error' : 'video_play_failed', { error_type: errorType });
  }

  view.NFLABWorkMotionObserver = receive;
  return () => {
    if (view.NFLABWorkMotionObserver === receive) delete view.NFLABWorkMotionObserver;
    for (const session of sessions.values()) session.abort.abort();
    sessions.clear();
  };
}
