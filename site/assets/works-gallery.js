(() => {
  import('./analytics/ga4-preview-entry.mjs');
  // Discourage casual saving while preserving the gallery's hover/touch motion.
  // This is not DRM: once media is delivered to a browser it can still be captured.
  function installMediaProtection() {
    if (window.NFLABMediaProtection) return;
    window.NFLABMediaProtection = true;
    const isMedia = target => target instanceof Element && !!target.closest('img,video');
    document.addEventListener('contextmenu', event => { if (isMedia(event.target)) event.preventDefault(); }, true);
    document.addEventListener('dragstart', event => { if (isMedia(event.target)) event.preventDefault(); }, true);
    document.addEventListener('keydown', event => {
      if ((event.ctrlKey || event.metaKey) && (event.key.toLowerCase() === 's' || event.key.toLowerCase() === 'u')) event.preventDefault();
    }, true);
    const protect = video => {
      video.removeAttribute('controls');
      video.setAttribute('controlsList', 'nodownload noplaybackrate');
      video.setAttribute('disablePictureInPicture', '');
      video.setAttribute('disableremoteplayback', '');
      video.addEventListener('contextmenu', event => event.preventDefault(), true);
    };
    document.querySelectorAll('img,video').forEach(media => {
      media.setAttribute('draggable', 'false');
      if (media instanceof HTMLVideoElement) protect(media);
    });
    new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(node => {
      if (!(node instanceof Element)) return;
      if (node.matches('img,video')) { node.setAttribute('draggable', 'false'); if (node instanceof HTMLVideoElement) protect(node); }
      node.querySelectorAll?.('img,video').forEach(media => { media.setAttribute('draggable', 'false'); if (media instanceof HTMLVideoElement) protect(media); });
    }))).observe(document.documentElement, {childList: true, subtree: true});
  }
  installMediaProtection();
  function installImageLightbox() {
    if (window.NFLABImageLightbox) return;
    window.NFLABImageLightbox = true;
    const overlay = document.createElement('div');
    overlay.className = 'nflab-lightbox';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.innerHTML = '<button type="button" class="nflab-lightbox-close" aria-label="Close image">×</button><img alt="">';
    document.body.append(overlay);
    const preview = overlay.querySelector('img');
    const close = () => { overlay.classList.remove('open'); preview.removeAttribute('src'); document.body.style.overflow = ''; };
    overlay.addEventListener('click', event => { if (event.target === overlay || event.target === overlay.querySelector('.nflab-lightbox-close')) close(); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && overlay.classList.contains('open')) close(); });
    const open = image => { preview.src = image.dataset.nflabStillSrc || image.currentSrc || image.src; preview.alt = image.alt || ''; overlay.classList.add('open'); document.body.style.overflow = 'hidden'; };
    document.querySelectorAll('#work img, #case-studies img').forEach(image => {
      let pointerType;
      image.addEventListener('pointerdown', event => { pointerType = event.pointerType; });
      image.addEventListener('dblclick', event => {
        if (image.closest('#work') && pointerType && pointerType !== 'mouse') return;
        event.preventDefault();
        event.stopPropagation();
        open(image);
      });
      const link = image.closest('a');
      if (!link || !link.href || link.dataset.nflabClickDelay) return;
      link.dataset.nflabClickDelay = 'true';
      let timer = null;
      image.addEventListener('click', event => {
        event.preventDefault();
        if (!link.href) return;
        if (timer) clearTimeout(timer);
        if (event.detail === 1) timer = setTimeout(() => { window.location.href = link.href; }, 280);
      });
      image.addEventListener('dblclick', () => { if (timer) { clearTimeout(timer); timer = null; } });
    });
  }
  installImageLightbox();
  const data = window.NFLAB_WORKS;
  const work = document.getElementById('work');
  const featured = document.getElementById('work-grid');
  const archive = work && work.querySelector('.album:not(#work-grid)');
  if (!Array.isArray(data) || !featured || !archive) return;

  const lang = document.documentElement.lang.startsWith('zh') ? 'zh' : 'en';
  const prefix = lang === 'zh' ? '../' : '';
  const path = value => value ? prefix + value : '';
  const buttons = [...work.querySelectorAll('.filter')];
  const featuredNodes = [...featured.querySelectorAll('article')];
  const archiveNodes = [...archive.querySelectorAll('figure')];
  const entries = data.filter(item => item.layoutKey === 'selected' || item.layoutKey === 'archive');
  // Ordinary Work items are visual/motion-only. The two formal case studies
  // remain reachable from the dedicated Case Studies section in the homepage.
  // Keep projectLink in the data for archival/reference purposes, but never
  // expose it as a normal Work-card navigation target.
  const canNavigate = () => false;
  const nodes = {selected: [], archive: []};
  let selectedIndex = 0, archiveIndex = 0;
  let activeMotion = null;

  function reportMotion(stage, entry, detail) {
    try { window.NFLABWorkMotionObserver?.(stage, entry, detail); } catch {}
  }

  function createItem(item) {
    const el = document.createElement(item.layoutKey === 'selected' ? 'article' : 'figure');
    const media = item.projectLink && canNavigate(item) ? document.createElement('a') : document.createElement('div');
    if (item.projectLink) media.href = path(item.projectLink);
    const picture = document.createElement('picture');
    picture.append(document.createElement('img')); media.append(picture); el.append(media);
    el.append(document.createElement('figcaption'));
    return el;
  }
  function updateItem(el, item) {
    el.dataset.projectId = item.projectId;
    el.dataset.category = item.category;
    const image = el.querySelector('img');
    if (!image) return;
    const source = item.cover;
    image.dataset.nflabStillSrc = path(source);
    image.src = path(source);
    image.alt = item.title[lang] || item.title.en;
    image.width = item.width;
    image.height = item.height;
    // Dynamic width/height attributes alone do not reserve a box reliably for
    // lazy images after a restored scroll position. Keep the final ratio fixed.
    image.style.aspectRatio = `${item.width} / ${item.height}`;
    image.style.objectPosition = item.objectPosition || 'center';
    // Correct stale metadata as soon as the actual media is available.
    image.onload = () => {
      if (image.naturalWidth && image.naturalHeight && activeMotion?.image !== image)
        image.style.aspectRatio = `${image.naturalWidth} / ${image.naturalHeight}`;
    };
    image.onerror = () => {
      if (activeMotion?.image === image) { stopMotion(); return; }
      image.onerror = null;
      if (item.fallbackImage && item.fallbackImage !== source) image.src = path(item.fallbackImage);
    };
    const anchor = el.querySelector('a');
    if (anchor && item.projectLink && canNavigate(item)) anchor.href = path(item.projectLink);
    if (anchor && !canNavigate(item)) {
      anchor.removeAttribute('href');
      anchor.setAttribute('aria-disabled', 'true');
    }
    const caption = el.querySelector('figcaption');
    if (caption) {
      let label = caption.querySelector('a') || caption;
      if (label.tagName === 'A' && !canNavigate(item)) {
        label.removeAttribute('href');
        label.setAttribute('aria-disabled', 'true');
      }
      label.textContent = item.title[lang] || item.title.en;
      if (label !== caption && item.projectLink && canNavigate(item)) label.href = path(item.projectLink);
    }
    const aspect = Math.max(.55, Math.min(2.5, item.width / item.height));
    el.style.flexGrow = String(aspect);
    if (!item.motionPreview || item.motionEnabled === false) return;
    let touchTapConsumed = false;
    function startMotion(pointerType) {
      stopMotion();
      const entry = {el, image, still: path(source)};
      activeMotion = entry;
      if (/\.mp4(?:\?|$)/i.test(item.motionPreview)) {
        const video = document.createElement('video'); entry.video = video;
        reportMotion('video', entry, pointerType);
        const playRejected = error => {
          if (activeMotion === entry) {
            reportMotion('play-rejected', entry, error?.name);
            stopMotion();
          }
        };
        video.className = 'gallery-motion'; video.muted = true; video.loop = true;
        video.autoplay = true; video.playsInline = true; video.preload = 'metadata';
        // iOS Safari is stricter with dynamically-created video elements.
        // Keep both the DOM attributes and JS properties in sync so muted
        // inline playback remains eligible after a touch gesture.
        video.setAttribute('muted', '');
        video.setAttribute('autoplay', '');
        video.setAttribute('playsinline', '');
        video.setAttribute('webkit-playsinline', '');
        video.defaultPlaybackRate = 1; video.playbackRate = 1;
        video.setAttribute('aria-hidden','true'); video.style.opacity = '0';
        const parent = image.closest('a, .gallery-media') || image.parentElement;
        parent.classList.add('gallery-media');
        // Keep the motion layer inside the exact still-image box. Without a
        // positioned, clipped parent, the video's intrinsic dimensions can
        // briefly change the visual size when hover/click starts.
        parent.style.position = 'relative';
        parent.style.display = 'block';
        parent.style.overflow = 'hidden';
        parent.style.lineHeight = '0';
        Object.assign(video.style, {
          position: 'absolute', inset: '0', width: '100%', height: '100%',
          objectFit: 'cover', pointerEvents: 'none', display: 'block'
        });
        const tryPlay = () => {
          if (activeMotion === entry) video.play().catch(playRejected);
        };
        video.addEventListener('loadedmetadata', () => {
          const stillRatio = image.naturalWidth / image.naturalHeight || item.width / item.height;
          const movingRatio = video.videoWidth / video.videoHeight;
          if (!movingRatio) {
            if (activeMotion === entry) stopMotion(); return;
          }
          if (activeMotion === entry && el.isConnected && el.matches(':hover'))
            tryPlay();
          if (activeMotion === entry && pointerType !== 'mouse')
            tryPlay();
        });
        video.addEventListener('canplay', tryPlay, {once: true});
        video.addEventListener('playing', () => {
          if (activeMotion === entry && (pointerType !== 'mouse' || el.matches(':hover'))) video.style.opacity = '1';
        });
        video.addEventListener('error', () => {
          if (activeMotion === entry) {
            reportMotion('media-error', entry, video.error?.code);
            stopMotion();
          }
        });
        parent.append(video); video.src = path(item.motionPreview); video.load();
        if (pointerType !== 'mouse') tryPlay();
        return;
      }
      entry.preload = new Image();
      entry.preload.onload = () => {
        const stillRatio = image.naturalWidth / image.naturalHeight || item.width / item.height;
        const motionRatio = entry.preload.naturalWidth / entry.preload.naturalHeight;
        if (!motionRatio || Math.abs(motionRatio / stillRatio - 1) > .025) {
          if (activeMotion === entry) stopMotion();
          return;
        }
        if (activeMotion === entry && el.isConnected && (pointerType !== 'mouse' || el.matches(':hover'))) {
          reportMotion('webp', entry, { pointerType, source: path(item.motionPreview) });
          image.src = path(item.motionPreview);
        }
      };
      entry.preload.onerror = () => { if (activeMotion === entry) stopMotion(); };
      entry.preload.src = path(item.motionPreview);
    }
    el.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse') return;
      startMotion('mouse');
    });
    el.addEventListener('pointerup', event => {
      if (event.pointerType === 'mouse') return;
      if (activeMotion?.el === el) {
        stopMotion();
        return;
      }
      event.preventDefault();
      touchTapConsumed = true;
      startMotion(event.pointerType);
    });
    // Older iOS WebKit builds may expose touch events without a reliable
    // pointerup for dynamically layered gallery content.
    el.addEventListener('touchend', event => {
      if (activeMotion?.el === el) return;
      event.preventDefault();
      touchTapConsumed = true;
      startMotion('touch');
    }, {passive: false});
    el.addEventListener('click', event => {
      if (touchTapConsumed) {
        event.preventDefault();
        touchTapConsumed = false;
      }
    });
    el.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'mouse') return;
      if (activeMotion?.el === el) stopMotion();
    });
  }
  function stopMotion() {
    if (!activeMotion) return;
    reportMotion('stop', activeMotion);
    const {image, still, preload, video} = activeMotion;
    activeMotion = null;
    if (preload) { preload.onload = null; preload.onerror = null; }
    if (video) { video.pause(); video.removeAttribute('src'); video.load(); video.remove(); }
    if (image.getAttribute('src') !== still) image.src = still;
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopMotion(); });
  window.addEventListener('scroll', () => {
    if (activeMotion) {
      const box = activeMotion.el.getBoundingClientRect();
      if (box.bottom <= 0 || box.top >= innerHeight) stopMotion();
    }
  }, {passive: true});
  for (const item of entries) {
    const isFeatured = item.layoutKey === 'selected';
    const existing = isFeatured ? featuredNodes[selectedIndex++] : archiveNodes[archiveIndex++];
    const el = existing || createItem(item);
    updateItem(el, item);
    nodes[item.layoutKey].push({item, el});
  }

  const originalArchiveSizes = [...archive.querySelectorAll(':scope > .picture-row')].map(row => row.children.length);
  function groupSizes(count, original) {
    if (original && original.reduce((a,b) => a+b, 0) === count) return original;
    const sizes = [];
    while (count > 0) {
      const size = count === 1 ? 1 : count === 2 || count === 4 ? 2 : (sizes.length % 2 === 0 && count >= 3 ? 3 : 2);
      sizes.push(size); count -= size;
    }
    return sizes;
  }
  function render(container, list, kind, originalSizes) {
    const rows = [];
    let offset = 0;
    for (const size of groupSizes(list.length, originalSizes)) {
      const row = document.createElement('div');
      row.className = kind === 'selected' ? 'spread' : 'picture-row';
      row.append(...list.slice(offset, offset + size).map(entry => entry.el));
      rows.push(row); offset += size;
    }
    container.replaceChildren(...rows);
  }
  function filter(key) {
    stopMotion();
    const visible = kind => nodes[kind].filter(({item}) => key === 'all' || item.category === key);
    featured.classList.toggle('gallery-filtered', key !== 'all');
    archive.classList.toggle('gallery-filtered', key !== 'all');
    render(featured, visible('selected'), 'selected', key === 'all' ? Array(10).fill(2) : null);
    render(archive, visible('archive'), 'archive', key === 'all' ? originalArchiveSizes : null);
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === key)));
  }
  const requested = new URLSearchParams(location.search).get('filter');
  filter(buttons.some(button => button.dataset.filter === requested) ? requested : 'all');
  const returnStateKey = 'nflabWorkReturnState';
  const savedReturn = (() => {
    try { return JSON.parse(sessionStorage.getItem(returnStateKey) || 'null'); } catch { return null; }
  })();
  if (savedReturn?.fromCaseStudy) {
    sessionStorage.removeItem(returnStateKey);
    if (buttons.some(button => button.dataset.filter === savedReturn.filter)) filter(savedReturn.filter);
    requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo(0, Number(savedReturn.scrollY) || 0)));
  }
  document.querySelectorAll('#case-studies a[href]').forEach(link => link.addEventListener('click', () => {
    try {
      sessionStorage.setItem(returnStateKey, JSON.stringify({
        fromCaseStudy: true,
        filter: buttons.find(button => button.getAttribute('aria-pressed') === 'true')?.dataset.filter || 'all',
        scrollY: window.scrollY
      }));
    } catch {}
  }));
  buttons.forEach(button => button.addEventListener('click', () => {
    filter(button.dataset.filter);
    const url = new URL(location.href); url.searchParams.set('filter', button.dataset.filter);
    try { history.replaceState(null, '', url); } catch {}
  }));
  window.NFLABWorksGallery = {filter};
})();
