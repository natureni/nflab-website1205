(() => {
  try {
    const campaigns = window.NFLAB_SEASONAL_CAMPAIGNS || [];
    const params = new URLSearchParams(location.search);
    const previewId = params.get('seasonalPreview');
    const now = Date.now();
    const campaign = previewId
      ? campaigns.find(item => item.campaignId === previewId)
      : campaigns.find(item => item.enabled && now >= Date.parse(item.startAt) && now < Date.parse(item.endAt));
    if (!campaign || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const storageKey = `nflab-seasonal-seen:${campaign.campaignId}`;
    let alreadySeen = false;
    try { alreadySeen = localStorage.getItem(storageKey) === '1'; } catch {}
    if (!previewId && campaign.showOnce && alreadySeen) return;
    if (!previewId && campaign.showOnce) { try { localStorage.setItem(storageKey, '1'); } catch {} }
    const lang = document.documentElement.lang.startsWith('zh') ? 'zh' : 'en';
    const overlay = document.createElement('div');
    overlay.className = 'seasonal-intro';
    overlay.setAttribute('role', 'presentation');
    overlay.innerHTML = `<button class="seasonal-skip" type="button" aria-label="${lang === 'zh' ? '跳过节日动画' : 'Skip seasonal intro'}">${lang === 'zh' ? '跳过' : 'Skip'}</button>
      <div class="seasonal-content" aria-hidden="true">
        <svg class="seasonal-tree" viewBox="0 0 260 270" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path class="seasonal-line l1" d="M130 25 94 65 118 65 65 121 105 121 35 198 130 198"/>
          <path class="seasonal-line l2" d="M130 25 166 65 142 65 195 121 155 121 225 198 130 198"/>
          <path class="seasonal-line l3" d="M130 198V235M95 235H165M68 198H192"/>
          <path class="seasonal-line l4" d="M96 65H164M65 121H195M35 198H225"/>
          <circle class="seasonal-light a" cx="130" cy="25" r="3"/><circle class="seasonal-light b" cx="96" cy="65" r="2.5"/>
          <circle class="seasonal-light c" cx="182" cy="121" r="2.5"/><circle class="seasonal-light d" cx="70" cy="198" r="2.5"/>
        </svg>
        <p class="seasonal-message"></p><span class="seasonal-wordmark">NFLAB</span>
      </div>`;
    if (campaign.theme === 'new-year') {
      overlay.querySelector('.seasonal-tree').outerHTML = '<span class="seasonal-year" aria-hidden="true">2027</span>';
    }
    overlay.querySelector('.seasonal-message').textContent = lang === 'zh' ? campaign.messageZH : campaign.messageEN;
    document.body.append(overlay);
    let timer;
    const finish = () => {
      clearTimeout(timer);
      overlay.classList.add('seasonal-out');
      setTimeout(() => overlay.remove(), 280);
      document.removeEventListener('keydown', onKey);
    };
    const onKey = event => { if (event.key === 'Escape') finish(); };
    overlay.querySelector('.seasonal-skip').addEventListener('click', finish);
    document.addEventListener('keydown', onKey);
    timer = setTimeout(finish, Math.max(1800, Math.min(2500, Number(campaign.duration) || 2200)));
  } catch (error) {
    document.querySelector('.seasonal-intro')?.remove();
  }
})();
