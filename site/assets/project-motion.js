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
    document.querySelectorAll('main figure img').forEach(image => { image.dataset.nflabStillSrc = image.currentSrc || image.src; image.addEventListener('dblclick', event => { event.preventDefault(); event.stopPropagation(); open(image); }); });
  }
  installImageLightbox();
  const all = window.NFLAB_PROJECT_MOTION || {};
  const parts = location.pathname.split('/').filter(Boolean);
  const sectionIndex = parts.findIndex((part) => part === 'work' || part === 'case-studies');
  const slug = sectionIndex >= 0 ? parts[sectionIndex + 1] : '';
  const project = sectionIndex >= 0 && parts[sectionIndex] === 'case-studies'
    ? `${slug}-avenue`
    : slug;
  const files = all[project];
  if (!files) return;
  const canHover = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const prefix = location.pathname.includes('/zh/work/') || location.pathname.includes('/zh/case-studies/') ? '../../../' : '../../';
  let active = null;
  function stop() {
    if (!active) return;
    const {video} = active; active = null;
    video.pause(); video.removeAttribute('src'); video.load(); video.remove();
  }
  document.querySelectorAll('main figure img').forEach(img => {
    const name = img.getAttribute('src')?.split('/').pop();
    if (!files[name]) return;
    const figure = img.closest('figure');
    function startMotion(pointerType) {
      stop();
      const video = document.createElement('video');
      const entry = {figure,video,pointerType}; active = entry;
      video.muted = true;video.loop = true;video.autoplay = true;video.playsInline = true;video.preload = 'metadata';
      video.setAttribute('muted',''); video.setAttribute('autoplay','');
      video.setAttribute('playsinline',''); video.setAttribute('webkit-playsinline','');
      video.defaultPlaybackRate = 1; video.playbackRate = 1;
      video.setAttribute('aria-hidden','true');
      Object.assign(video.style,{position:'absolute',inset:'0',width:'100%',height:'100%',objectFit:'cover',opacity:'0',pointerEvents:'none',display:'block'});
      figure.style.position = 'relative'; figure.style.overflow = 'hidden'; figure.append(video);
      const tryPlay = () => { if (active === entry) video.play().catch(() => {if(active===entry)stop()}); };
      video.addEventListener('loadedmetadata', () => {
        const a=img.naturalWidth/img.naturalHeight,b=video.videoWidth/video.videoHeight;
        if (!a || !b) {if(active===entry)stop();return;}
        if (active===entry && figure.matches(':hover')) tryPlay();
        if (active===entry && pointerType !== 'mouse') tryPlay();
      });
      video.addEventListener('canplay', tryPlay, {once:true});
      video.addEventListener('playing',()=>{if(active===entry && (pointerType !== 'mouse' || figure.matches(':hover')))video.style.opacity='1'});
      video.addEventListener('error',()=>{if(active===entry)stop()});
      video.src=prefix+files[name];video.load();
      if (pointerType !== 'mouse') tryPlay();
    }
    figure.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse' || !canHover) return;
      startMotion('mouse');
    });
    figure.addEventListener('pointerup', event => {
      if (event.pointerType === 'mouse') return;
      if (active?.figure === figure) { stop(); return; }
      event.preventDefault();
      startMotion(event.pointerType);
    });
    figure.addEventListener('touchend', event => {
      if (active?.figure === figure) return;
      event.preventDefault();
      startMotion('touch');
    }, {passive:false});
    figure.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse' && active?.figure===figure)stop()});
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
})();
