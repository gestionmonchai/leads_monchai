(function () {
  'use strict';
  window.monchaiStartDiagnosticPopup = function (config, root) {
    const privacy = window.MonChaiDiagnosticPrivacy;
    const p = config.popup;
    let timer, card, previous, shown = false, dismissed = false, scrollReached = false, stopped = false;
    const started = Date.now();
    const css = document.createElement('link'); css.rel = 'stylesheet';
    css.href = new URL('assets/css/autodiagnostic-popup.css?v=20261208-organisation-v2', root).href; document.head.append(css);
    function visible(el) { return el && !el.hidden && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden'; }
    function busy() {
      return document.visibilityState === 'hidden' ||
        Array.from(document.querySelectorAll('#cookieBanner,#cookieModal,[aria-modal="true"],dialog[open],.hd.est-deploye,.mc-cta')).some(visible) ||
        document.activeElement?.matches('input,select,textarea,[contenteditable="true"]') ||
        Array.from(document.querySelectorAll('video,audio')).some(el => !el.paused);
    }
    function el(tag, text, cls) {
      const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e;
    }
    function close(navigate = false) {
      if (!card || card.hidden) return;
      const inside = card.contains(document.activeElement);
      card.hidden = true; dismissed = true;
      privacy.sessionRemember('closed', p.rememberDays);
      if (inside && !navigate) {
        const target = previous?.isConnected && previous !== document.body ? previous : document.querySelector('main h1,h1,main');
        if (target) {
          const tab = target.getAttribute('tabindex'); target.setAttribute('tabindex', '-1'); target.focus({preventScroll: true});
          if (tab === null) target.removeAttribute('tabindex'); else target.setAttribute('tabindex', tab);
        }
      }
      if (!navigate) privacy.measure(config, 'popup_ferme');
    }
    function show() {
      clearTimeout(timer);
      if (stopped || shown || dismissed || privacy.remembered('closed') || privacy.remembered('completed')) return;
      if (!css.sheet || busy()) { timer = setTimeout(show, 1000); return; }
      shown = true; previous = document.activeElement;
      card = el('aside', null, 'mc-cta mc-diagnostic-popup'); card.setAttribute('aria-labelledby', 'mc-diagnostic-popup-title');
      const closeButton = el('button', '×', 'mc-diagnostic-popup__close'); closeButton.type = 'button'; closeButton.setAttribute('aria-label', 'Fermer cette invitation');
      closeButton.addEventListener('click', () => close());
      const title = el('h2', p.title); title.id = 'mc-diagnostic-popup-title';
      const link = el('a', p.cta, 'mc-diagnostic-popup__cta'); link.href = new URL('autodiagnostic.html', root).href;
      link.addEventListener('click', () => close(true));
      const label = el('label', null, 'mc-diagnostic-popup__remember'); const check = el('input'); check.type = 'checkbox';
      label.append(check, el('span', 'Ne plus proposer pendant ' + p.rememberDays + ' jours sur cet appareil.'));
      const feedback = el('span', 'La fermeture est retenue pour cette session.', 'mc-diagnostic-popup__feedback'); feedback.setAttribute('role', 'status');
      check.addEventListener('change', () => {
        const ok = check.checked ? privacy.remember('closed', p.rememberDays) : privacy.forget('closed');
        feedback.textContent = ok ? (check.checked ? 'Choix mémorisé.' : 'Mémorisation effacée.') : 'Ce navigateur ne permet pas de mémoriser ce choix.';
        if (!ok) check.checked = false;
      });
      const content = el('div', null, 'mc-diagnostic-popup__content');
      const picture = el('figure', null, 'mc-diagnostic-popup__visual');
      const image = el('img'); image.src = new URL('assets/img/vignes_2.webp', root).href;
      image.alt = ''; image.width = 380; image.height = 100; picture.append(image);
      content.append(picture, el('p', p.kicker || 'Un moment pour votre domaine', 'mc-diagnostic-popup__eyebrow'), title,
        el('p', p.subtitle), link, el('p', p.meta || 'Gratuit · Sans inscription', 'mc-diagnostic-popup__meta'), label, feedback);
      card.append(closeButton, content);
      document.body.append(card); privacy.measure(config, 'popup_affiche');
    }
    function onScroll() {
      const distance = document.documentElement.scrollHeight - innerHeight;
      if (distance > 0 && scrollY / distance >= p.scrollRatio) scrollReached = true;
      if (scrollReached) {
        const remaining = p.minScrollMs - (Date.now() - started);
        if (remaining <= 0) show();
        else { clearTimeout(timer); timer = setTimeout(show, remaining); }
      }
    }
    document.addEventListener('scroll', onScroll, {passive: true});
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !Array.from(document.querySelectorAll('[aria-modal="true"],dialog[open]')).some(visible)) close();
    });
    timer = setTimeout(show, p.delayMs);
    window.addEventListener('pagehide', () => { stopped = true; clearTimeout(timer); });
    window.addEventListener('pageshow', event => {
      if (event.persisted && !shown && !dismissed) { stopped = false; timer = setTimeout(show, p.delayMs); }
    });
  };
}());
