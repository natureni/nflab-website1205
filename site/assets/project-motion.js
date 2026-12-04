(() => {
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
      video.muted = true;video.loop = true;video.playsInline = true;video.preload = 'metadata';
      video.defaultPlaybackRate = 1; video.playbackRate = 1;
      video.setAttribute('aria-hidden','true');
      Object.assign(video.style,{position:'absolute',inset:'0',width:'100%',height:'100%',objectFit:'cover',opacity:'0',pointerEvents:'none',display:'block'});
      figure.style.position = 'relative'; figure.style.overflow = 'hidden'; figure.append(video);
      video.addEventListener('loadedmetadata', () => {
        const a=img.naturalWidth/img.naturalHeight,b=video.videoWidth/video.videoHeight;
        if (!a || !b) {if(active===entry)stop();return;}
        if (active===entry && figure.matches(':hover')) video.play().catch(() => {if(active===entry)stop()});
        if (active===entry && pointerType !== 'mouse') video.play().catch(() => {if(active===entry)stop()});
      });
      video.addEventListener('playing',()=>{if(active===entry && (pointerType !== 'mouse' || figure.matches(':hover')))video.style.opacity='1'});
      video.addEventListener('error',()=>{if(active===entry)stop()});
      video.src=prefix+files[name];video.load();
      if (pointerType !== 'mouse') video.play().catch(() => {if(active===entry)stop()});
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
    figure.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse' && active?.figure===figure)stop()});
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
})();
