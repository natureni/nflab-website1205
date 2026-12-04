(() => {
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
  const nodes = {selected: [], archive: []};
  let selectedIndex = 0, archiveIndex = 0;
  let activeMotion = null;

  function createItem(item) {
    const el = document.createElement(item.layoutKey === 'selected' ? 'article' : 'figure');
    const media = item.projectLink ? document.createElement('a') : document.createElement('div');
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
    if (anchor && item.projectLink) anchor.href = path(item.projectLink);
    const caption = el.querySelector('figcaption');
    if (caption) {
      const label = caption.querySelector('a') || caption;
      label.textContent = item.title[lang] || item.title.en;
      if (label !== caption && item.projectLink) label.href = path(item.projectLink);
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
        video.className = 'gallery-motion'; video.muted = true; video.loop = true;
        video.playsInline = true; video.preload = 'metadata';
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
        video.addEventListener('loadedmetadata', () => {
          const stillRatio = image.naturalWidth / image.naturalHeight || item.width / item.height;
          const movingRatio = video.videoWidth / video.videoHeight;
          if (!movingRatio) {
            if (activeMotion === entry) stopMotion(); return;
          }
          if (activeMotion === entry && el.isConnected && el.matches(':hover'))
            video.play().catch(() => { if (activeMotion === entry) stopMotion(); });
          if (activeMotion === entry && pointerType !== 'mouse')
            video.play().catch(() => { if (activeMotion === entry) stopMotion(); });
        });
        video.addEventListener('playing', () => {
          if (activeMotion === entry && (pointerType !== 'mouse' || el.matches(':hover'))) video.style.opacity = '1';
        });
        video.addEventListener('error', () => { if (activeMotion === entry) stopMotion(); });
        parent.append(video); video.src = path(item.motionPreview); video.load();
        if (pointerType !== 'mouse') video.play().catch(() => { if (activeMotion === entry) stopMotion(); });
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
        if (!item.projectLink) stopMotion();
        return;
      }
      event.preventDefault();
      touchTapConsumed = true;
      startMotion(event.pointerType);
    });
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
  buttons.forEach(button => button.addEventListener('click', () => {
    filter(button.dataset.filter);
    const url = new URL(location.href); url.searchParams.set('filter', button.dataset.filter);
    try { history.replaceState(null, '', url); } catch {}
  }));
  window.NFLABWorksGallery = {filter};
})();
