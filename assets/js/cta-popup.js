/* Invitation SIVAL 2027, dates : https://www.sival-angers.com/.
   Une apparition par session, après 20 secondes, hors des parcours engagés. */
(function () {
  'use strict';
  if (window.self !== window.top || window.monchaiCtaContextuelle) return;
  window.monchaiCtaContextuelle = true;
  window.monchaiCadeauVinitech = true;
  var script = document.currentScript;
  if (!script || !script.src) return;
  var root = new URL('../../', script.src);
  var path = decodeURIComponent(location.pathname).slice(root.pathname.length)
    .replace(/^(en|de|it|zh)\//, '').replace(/\/$/, '/index.html');
  if (/^(autodiagnostic|connexion|inscription|login|register|contact|essai-gratuit|cgu|mentions-legales|politique-confidentialite|monchainotes)\.html$/.test(path) ||
      /^(demonstration(?:-2)?|visite-interactive|developpeurs|concours)\//.test(path)) return;
  // Sélection indépendante : aucune modification des pages ni de leur navigation.
  // Le démarrage SIVAL historique reste le repli si l'expérience est désactivée.
  function loadScript(name) {
    return new Promise(function (resolve, reject) {
      var el = document.createElement('script');
      el.src = new URL('assets/js/' + name, root).href;
      el.onload = resolve; el.onerror = reject; document.head.appendChild(el);
    });
  }
  async function choose() {
    var lang = (document.documentElement.lang || 'fr').slice(0, 2);
    if (lang === 'fr' && (path === '' || /^[a-z0-9-]+\.html$/.test(path))) {
      try {
        var response = await fetch(new URL('assets/data/autodiagnostic.json', root), {cache:'no-store', credentials:'omit'});
        if (!response.ok) throw new Error('Configuration indisponible');
        var config = await response.json();
        if (config.enabled === true) {
          await loadScript('autodiagnostic-engine.js?v=20261208-interface-diagnostic');
          window.MonChaiDiagnostic.validate(config);
          if (!config.popup.enabled || !window.MonChaiDiagnostic.eligible(path, lang)) return;
          await loadScript('autodiagnostic-shared.js?v=20261208-interface-diagnostic');
          await loadScript('autodiagnostic-popup.js?v=20261208-interface-diagnostic');
          window.monchaiStartDiagnosticPopup(config, root);
          return;
        }
      } catch (_) { /* La campagne historique reste disponible. */ }
    }
    sival();
  }
  choose();
  function sival() {
  var END = Date.parse('2027-01-15T00:00:00+01:00');
  if (Date.now() >= END) return;
  var KEY = 'monchai_popup_sival_20261204';
  var lang = (document.documentElement.lang || 'fr').slice(0, 2).toLowerCase();
  var TEXT = {
    fr: {close:'Fermer cette invitation',eyebrow:'Rencontrons-nous',heading:'Mon Chai sera au',date:'12 au 14 janvier 2027',place:'Parc des Expositions · Angers',title:'Et si on parlait de votre domaine ?',copy:'Venez rencontrer l’équipe Mon Chai et découvrir une gestion plus simple, de la vigne aux ventes.',action:'Nous contacter avant le salon'},
    en: {close:'Close this invitation',eyebrow:'Let’s meet',heading:'Meet Mon Chai at',date:'12–14 January 2027',place:'Exhibition Centre · Angers, France',title:'Let’s talk about your vineyard.',copy:'Meet the Mon Chai team and discover simpler management, from the vineyard to sales.',action:'Contact us before the show'},
    de: {close:'Diese Einladung schließen',eyebrow:'Lernen wir uns kennen',heading:'Mon Chai ist auf der',date:'12. bis 14. Januar 2027',place:'Messegelände · Angers, Frankreich',title:'Sprechen wir über Ihr Weingut.',copy:'Treffen Sie das Mon Chai Team und entdecken Sie eine einfachere Verwaltung, vom Weinberg bis zum Verkauf.',action:'Kontakt vor der Messe'},
    it: {close:'Chiudi questo invito',eyebrow:'Incontriamoci',heading:'Mon Chai sarà al',date:'Dal 12 al 14 gennaio 2027',place:'Parc des Expositions · Angers, Francia',title:'Parliamo della vostra azienda.',copy:'Incontrate il team Mon Chai e scoprite una gestione più semplice, dalla vigna alle vendite.',action:'Contattaci prima della fiera'},
    zh: {close:'关闭此邀请',eyebrow:'期待与您相见',heading:'Mon Chai 将亮相',date:'2027年1月12日至14日',place:'法国昂热 · 展览中心',title:'聊聊您的葡萄酒庄园',copy:'与 Mon Chai 团队见面，了解从葡萄园到销售的更简便管理方式。',action:'展会前联系我们'}
  };
  var t = TEXT[lang] || TEXT.fr;
  var locale = /^(en|de|it|zh)$/.test(lang) ? lang + '/' : '';
  var contact = new URL(locale + 'contact.html?objet=autre#formulaire', root).href;
  var vineyard = new URL('assets/img/vignes_2.webp', root).href;
  var card = null, before = null, timer = null, done = false;
  var CSS = [
    '.mc-sival{position:fixed;right:20px;bottom:20px;z-index:290;display:flex;flex-direction:column;box-sizing:border-box;width:min(380px,calc(100vw - 40px));max-height:calc(100dvh - 32px);overflow:hidden;border:1px solid #d5bd98;border-radius:16px;background:#faf5eb;color:#681d2c;box-shadow:0 16px 54px #28131838;font-family:Inter,system-ui,sans-serif;isolation:isolate;animation:mc-sival-entree .25s ease-out}.mc-sival[hidden]{display:none}.mc-sival *{box-sizing:border-box}',
    '.mc-sival__header{display:flex;align-items:center;justify-content:space-between;flex-shrink:0;min-height:52px;padding:4px 8px 4px 22px;background:#faf5eb}.mc-sival__brand{font:600 16px/1.4 Inter,system-ui,sans-serif;letter-spacing:.03em}.mc-sival__brand span{margin-left:10px;padding-left:10px;border-left:1px solid #c9ae8a;font-size:14px;font-weight:400}.mc-sival__close{display:grid;place-items:center;flex:0 0 44px;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:transparent;color:#681d2c;font:26px/1 system-ui;cursor:pointer}.mc-sival__close:hover{background:#eadfce}',
    '.mc-sival__content{overflow:auto;min-height:0}.mc-sival__hero{position:relative;padding:23px 24px 24px;overflow:hidden;background-color:#551d30;background-size:cover;background-position:center 55%;color:#fff8ee}.mc-sival__eyebrow{margin:0 0 17px;font-size:14px;line-height:1.4;letter-spacing:.13em;text-transform:uppercase;color:#edcf9f}.mc-sival__heading{margin:0;font:400 18px/1.4 Inter,system-ui,sans-serif;color:inherit}.mc-sival__name{display:block;margin:3px 0 0;font:400 64px/1.05 "Playfair Display",Georgia,serif;letter-spacing:.025em}.mc-sival__body{padding:21px 24px 0}.mc-sival__date{margin:0 0 6px;font-size:18px;font-weight:700;line-height:1.45;color:#681d2c}.mc-sival__place{margin:0 0 18px;font-size:14px;line-height:1.5;color:#705b51}.mc-sival__title{margin:0 0 9px;font:400 25px/1.2 "Playfair Display",Georgia,serif;color:#681d2c}.mc-sival__copy{margin:0;font-size:16px;line-height:1.55;color:#514039}',
    '.mc-sival__actions{flex-shrink:0;padding:19px 24px 22px;background:#faf5eb}.mc-sival__contact{display:flex;align-items:center;justify-content:center;min-height:48px;padding:12px;border:1px solid #681d2c;border-radius:8px;background:#681d2c;color:#fff8ee;text-decoration:none;text-align:center;font-size:14px;font-weight:600;line-height:1.45}.mc-sival__contact:hover{background:#501422}.mc-sival :focus-visible{outline:3px solid #a86a24;outline-offset:3px}',
    '@media(max-width:639px){.mc-sival{left:12px;right:12px;bottom:max(12px,env(safe-area-inset-bottom));width:auto;max-height:calc(100dvh - 24px)}.mc-sival__hero{padding:19px 22px}.mc-sival__eyebrow{margin-bottom:13px}.mc-sival__name{font-size:58px}.mc-sival__body{padding:18px 22px 0}.mc-sival__actions{padding:16px 22px 18px}.mc-sival__title{font-size:24px}}',
    '@media(max-height:500px){.mc-sival{left:auto;right:12px;bottom:12px;width:min(380px,calc(100vw - 24px));max-height:calc(100dvh - 24px)}.mc-sival__hero{padding:14px 22px}.mc-sival__eyebrow{margin-bottom:8px}.mc-sival__name{font-size:46px}.mc-sival__actions{padding:10px 22px 12px}}',
    '@keyframes mc-sival-entree{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}@media(prefers-reduced-motion:reduce){.mc-sival{animation:none}}@media print{.mc-sival{display:none!important}}'
  ].join('\n');
  function seen() {
    if (done) return true;
    try { return sessionStorage.getItem(KEY) === 'vue'; } catch (e) { return false; }
  }
  function measure(event) {
    if (window.monchaiConsent && window.monchaiConsent.audience === true) {
      (window.dataLayer = window.dataLayer || []).push({event:event,cta_campagne:'sival_2027',cta_variante:'invitation_20261204'});
    }
  }
  function visible(el) {
    return !!el && !el.hidden && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  }
  function busy() {
    if (document.visibilityState === 'hidden') return true;
    if (visible(document.getElementById('cookieBanner')) || visible(document.getElementById('cookieModal'))) return true;
    if ([].some.call(document.querySelectorAll('[aria-modal="true"],dialog[open],.hd.est-deploye'),visible)) return true;
    var focus = document.activeElement;
    return !!focus && (focus.matches('input,select,textarea') || focus.isContentEditable);
  }
  function close(reason) {
    if (!card || card.hidden) return;
    var inside = card.contains(document.activeElement);
    card.hidden = true;
    if (inside) {
      var target = before && before.isConnected && before !== document.body ? before : document.querySelector('main h1,h1,main');
      if (target) {
        var previous = target.getAttribute('tabindex');
        target.setAttribute('tabindex','-1');
        target.focus({preventScroll:true});
        if (previous === null) target.removeAttribute('tabindex');
        else target.setAttribute('tabindex',previous);
      }
    }
    if (reason !== 'navigation') measure('cta_popup_ferme');
  }
  function element(tag, name, value) {
    var el = document.createElement(tag);
    el.className = 'mc-sival__' + name;
    if (value) el.textContent = value;
    return el;
  }
  function build() {
    var style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    card = document.createElement('aside');
    card.className = 'mc-cta mc-sival';
    card.setAttribute('aria-labelledby','mcSivalTitle');
    card.setAttribute('aria-live','polite');
    card.setAttribute('data-campagne','sival_2027');
    card.setAttribute('data-variante','invitation_20261204');
    var header = element('div','header');
    var brand = element('div','brand','Mon Chai');
    var year = document.createElement('span');
    year.textContent = 'SIVAL 2027';
    brand.appendChild(year);
    var button = element('button','close','×');
    button.type = 'button';
    button.setAttribute('aria-label',t.close);
    button.addEventListener('click',close);
    header.appendChild(brand);
    header.appendChild(button);
    var content = element('div','content');
    var hero = element('div','hero');
    hero.style.backgroundImage = 'linear-gradient(100deg,rgba(60,12,30,.97),rgba(70,20,38,.78)),url("' + vineyard + '")';
    hero.appendChild(element('p','eyebrow',t.eyebrow));
    var heading = element('h2','heading',t.heading);
    heading.id = 'mcSivalTitle';
    heading.appendChild(element('span','name','SIVAL'));
    hero.appendChild(heading);
    var body = element('div','body');
    body.appendChild(element('p','date',t.date));
    body.appendChild(element('p','place',t.place));
    body.appendChild(element('h3','title',t.title));
    body.appendChild(element('p','copy',t.copy));
    content.appendChild(hero);
    content.appendChild(body);
    var actions = element('div','actions');
    var link = element('a','contact',t.action);
    link.href = contact;
    link.addEventListener('click',function () {
      measure('cta_popup_contact');
      close('navigation');
    });
    actions.appendChild(link);
    card.appendChild(header);
    card.appendChild(content);
    card.appendChild(actions);
    before = document.activeElement;
    document.body.appendChild(card);
    document.addEventListener('keydown',function (event) {
      if (event.key === 'Escape' && ![].some.call(document.querySelectorAll('[aria-modal="true"],dialog[open]'),visible)) close();
    },true);
  }
  function show() {
    clearTimeout(timer);
    if (seen() || Date.now() >= END) return;
    if (busy()) { timer = setTimeout(show,1000); return; }
    done = true;
    build();
    try { sessionStorage.setItem(KEY,'vue'); } catch (e) {}
    measure('cta_popup_affiche');
  }
  function start() {
    clearTimeout(timer);
    timer = setTimeout(show,Math.max(0,20000-(window.performance ? performance.now() : 0)));
  }
  window.addEventListener('pagehide',function () { clearTimeout(timer); });
  window.addEventListener('pageshow',function (event) { if (event.persisted && !seen()) start(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
  }
})();
