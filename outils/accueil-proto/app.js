'use strict';
(function () {
  const M = globalThis.MonChai, E = M.engine, V = M.views, {icon} = M.art;
  const $ = id => document.getElementById(id);
  const key = 'monchai.accueil.carte.v1', fingerprint = location.search;
  function read() {try {return JSON.parse(sessionStorage.getItem(key)) || {};} catch {return {};} }
  const saved = read(), campaign = E.campaign(fingerprint);
  const manual = {};
  for (const q of M.questions) if (Object.hasOwn(saved.manual || {}, q.id)) manual[q.id] = E.normalize(saved.manual)[q.id];
  const base = (campaign && saved.ignore !== fingerprint) ? campaign : E.normalize(saved.base);
  const state = {
    base, manual, ignore: saved.ignore || '', weights: saved.weights && typeof saved.weights === 'object' ? saved.weights : {},
    mode: ['A', 'B', 'C'].includes(saved.mode) ? saved.mode : 'B', completed: !!saved.completed || !!(campaign && saved.ignore !== fingerprint),
    profile: saved.profile || '', freeView: !!saved.freeView, first: !!saved.first, events: Array.isArray(saved.events) ? saved.events.slice(-160) : []
  };
  let comp, personal, previewBase = false, inline = null, editor = null, featureId = null, photoIndex = 0, pricingObserver, questionObserver;
  const answers = () => E.merge(state.base, state.manual);
  const traditional = () => state.mode === 'A' || previewBase;
  const originMeaningful = () => Object.values(answers()).some(ids => ids.length);
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function persist() {try {sessionStorage.setItem(key, JSON.stringify(state));} catch {/* Navigation locale avec stockage indisponible. */} }
  function log(label, detail = '') {
    state.events.push({time: Date.now(), label, detail: String(detail)});
    if (state.events.length > 160) state.events.shift();
    persist(); M.lab.update(true);
  }
  function announce(message) {$('annonce').textContent = message;}
  function draft() {return {answers: answers(), step: 0, all: false, changed: new Set(), seen: new Set()};}
  function showPhoto(i) {
    photoIndex = (i + M.photos.length) % M.photos.length;
    const p = M.photos[photoIndex], img = $('photo');
    img.src = 'assets/' + p.file + '.webp'; img.alt = p.alt;
    $('photo-caption').textContent = p.caption;
    $('photo-caption').setAttribute('aria-label', `${p.caption}, découvrir ${M.features[p.feature].title}`);
    $('photo-count').textContent = `${String(photoIndex + 1).padStart(2, '0')} / ${String(M.photos.length).padStart(2, '0')}`;
  }
  function attachObservations() {
    pricingObserver?.disconnect();
    let seen = false;
    if (!('IntersectionObserver' in window)) return;
    pricingObserver = new IntersectionObserver(entries => {
      if (!seen && entries.some(e => e.isIntersecting)) {seen = true; log('Consultation des tarifs', 'Bloc tarifaire visible');}
    }, {threshold: .25});
    const price = $('tarifs'); if (price) pricingObserver.observe(price);
  }
  function seeQuestion(flow, kind) {
    const id = kind + '-' + flow.step;
    if (flow.seen.has(id)) return;
    flow.seen.add(id);
    log('Affichage du questionnaire', `${kind === 'edit' ? 'Modification' : `Mode ${kind}`} · question ${flow.step + 1}`);
  }
  function renderQuestion(flow = inline, kind = state.mode, focusId = null) {
    const isModal = kind === 'edit', area = isModal ? $('edit-body') : $('question-area');
    if (!isModal) {
      questionObserver?.disconnect();
      $('priorites').hidden = traditional();
      if (traditional()) {area.replaceChildren(); return;}
      if (state.completed) {area.innerHTML = V.summary(answers(), state.freeView); return;}
    }
    area.innerHTML = V.question(flow, kind);
    if (isModal) seeQuestion(flow, kind);
    else if ('IntersectionObserver' in window) {
      questionObserver = new IntersectionObserver(entries => {
        if (entries.some(e => e.isIntersecting)) {seeQuestion(flow, kind); questionObserver?.disconnect();}
      });
      questionObserver.observe(area.querySelector('h2'));
    } else seeQuestion(flow, kind);
    if (focusId) {
      const el = focusId === 'heading' ? area.querySelector('h2') : area.querySelector(focusId);
      el?.focus({preventScroll: focusId !== 'heading'});
    }
  }
  function sync(animate = false) {
    personal = E.compose(answers(), state.weights);
    comp = traditional() || state.freeView ? E.compose({}, state.weights) : personal;
    const hero = V.hero(comp, traditional(), state.completed);
    $('titre').innerHTML = hero.title; $('hero-sub').textContent = hero.sub; $('hero-actions').innerHTML = hero.actions;
    showPhoto(comp.edition.photo);
    $('composition').innerHTML = V.composition(comp);
    $('faq-list').innerHTML = V.faq(comp);
    $('final-title').textContent = comp.edition.close; $('final-actions').innerHTML = V.closing(comp);
    document.querySelectorAll('.edit-link').forEach(el => {el.hidden = traditional();});
    inline = draft(); renderQuestion();
    if (animate && !reduced()) {
      for (const el of [document.querySelector('.hero-copy'), document.querySelector('.plate'), $('composition')]) {
        el.classList.remove('reveal'); void el.offsetWidth; el.classList.add('reveal');
      }
    }
    attachObservations();
    log('Ordre des composants affichés', comp.order.join(' › '));
    M.lab.update(); persist();
  }
  function closeMenu() {
    $('head-nav').classList.remove('open');
    const toggle = document.querySelector('.menu-toggle'); toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label', 'Ouvrir le menu');
  }
  function showHero() {
    $('titre').focus({preventScroll: true});
    $('principal').scrollIntoView({behavior: reduced() ? 'instant' : 'smooth', block: 'start'});
  }
  function openFeature(id) {
    if (!Object.hasOwn(M.features, id)) return;
    const d = $('feature-dialog'); featureId = id;
    $('feature-body').innerHTML = V.featureDialog(id, comp);
    if (!d.open) d.showModal();
    d.scrollTop = 0; $('feature-title').focus({preventScroll: true});
    log('Consultation d’une fonctionnalité', M.features[id].title);
    if (id === 'tarifs') log('Consultation des tarifs', 'Conditions de l’abonnement');
  }
  function openEditor() {
    if (traditional()) return;
    closeMenu();
    if (inline?.changed.size && !state.completed) {
      editor = {...inline, answers: E.normalize(inline.answers), changed: new Set(inline.changed), seen: new Set(), all: true};
    } else editor = draft();
    const d = $('edit-dialog'); renderQuestion(editor, 'edit'); d.showModal(); $('edit-title').focus({preventScroll: true});
  }
  function abortInline() {
    if (!state.completed && inline?.seen.size) log('Abandon du questionnaire', `Mode ${state.mode} · question ${inline.step + 1}`);
  }
  function closeEditor(abandon = true) {
    if (abandon && editor) log('Abandon du questionnaire', `Modification · question ${editor.step + 1}`);
    editor = null; $('edit-dialog').close();
  }
  function select(flow, kind, id) {
    const q = M.questions[flow.step], options = q.options.map(o => o.id);
    if (!options.includes(id)) return;
    let selected = flow.answers[q.id];
    if (q.multiple) {
      if (selected.includes(id)) selected = selected.filter(x => x !== id);
      else if (id === 'decouvrir') selected = [id];
      else selected = [...selected.filter(x => x !== 'decouvrir'), id];
    } else selected = [id];
    flow.answers[q.id] = selected; flow.changed.add(q.id);
    log('Réponses sélectionnées', `${q.title} · ${selected.map(k => E.labels[k]).join(', ') || 'Aucune'}`);
    renderQuestion(flow, kind, `[data-act="choice"][data-id="${id}"]`);
  }
  function apply(flow, kind) {
    const hadSelections = state.completed || originMeaningful();
    // A validated step becomes an explicit manual choice, including an empty reply.
    flow.changed.add(M.questions[flow.step].id);
    const normalized = E.normalize(flow.answers);
    for (const id of flow.changed) state.manual[id] = normalized[id];
    state.completed = true; state.profile = ''; state.freeView = false; previewBase = false;
    if (kind === 'edit') closeEditor(false);
    log('Validation du questionnaire', Object.values(answers()).flat().map(k => E.labels[k]).join(', ') || 'Visite complète');
    if (hadSelections || kind === 'edit') log('Modification des préférences', 'Questionnaire validé');
    sync(true); showHero(); announce('Votre sélection est prête. La présentation du logiciel a été actualisée.');
  }
  function skip(flow, kind) {
    const q = M.questions[flow.step];
    flow.answers[q.id] = []; flow.changed.add(q.id);
    if (flow.step === M.questions.length - 1) {apply(flow, kind); return;}
    flow.step++; renderQuestion(flow, kind, 'heading');
  }
  function removeTag(id) {
    const q = M.questions.find(q => q.options.some(o => o.id === id)); if (!q) return;
    state.manual[q.id] = answers()[q.id].filter(k => k !== id);
    state.profile = ''; log('Modification des préférences', 'Retrait · ' + E.labels[id]); sync(true);
    ($('question-area').querySelector('.tag') || $('question-area').querySelector('[data-act="edit"]'))?.focus({preventScroll: true});
    announce(`Priorité retirée. ${E.labels[id]}.`);
  }
  function snapshot() {return {mode: state.mode, profile: state.profile, answers: answers(), weights: state.weights, events: state.events, comp, personal, generic: traditional() || !comp.meaningful};}
  M.lab.init({
    snapshot,
    mode(mode) {if (!['A', 'B', 'C'].includes(mode)) return; abortInline(); state.mode = mode; previewBase = false; state.freeView = false; state.completed = false; sync(true);},
    profile(raw, id) {abortInline(); state.manual = E.normalize(raw); state.profile = id; state.completed = true; state.freeView = false; if (state.mode === 'A') state.mode = 'B'; previewBase = false; log('Modification des préférences', id || 'Profil aléatoire'); sync(true);},
    preview(generic) {previewBase = generic; state.freeView = false; if (!generic && state.mode === 'A') state.mode = 'B'; sync(true);},
    weight(rule, id, value) {
      if (!Object.hasOwn(E.rules, rule) || !Object.hasOwn(E.rules[rule], id) || !Number.isFinite(value)) return;
      state.weights[rule] ??= {}; state.weights[rule][id] = value; sync(true);
    },
    reset() {abortInline(); state.mode = 'B'; state.base = E.normalize(); state.manual = {}; state.ignore = fingerprint; state.profile = ''; state.weights = {}; state.completed = false; state.freeView = false; previewBase = false; log('Modification des préférences', 'Visite réinitialisée'); sync(true);}
  });
  document.addEventListener('click', event => {
    if (!state.first && event.target.closest('button,a,input,select,summary')) {state.first = true; log('Première interaction', event.target.closest('button,a,input,select,summary').textContent.trim().slice(0, 90));}
    const external = event.target.closest('[data-event]');
    if (external) log(external.dataset.event === 'trial' ? 'Clic vers un essai gratuit' : 'Clic vers une démonstration');
    const anchor = event.target.closest('a[href^="#"]');
    if (anchor) {closeMenu(); if (anchor.hash === '#tarifs') log('Consultation des tarifs', 'Navigation');}
    const button = event.target.closest('[data-act]'); if (!button) return;
    const {act, id} = button.dataset, modal = !!button.closest('#edit-dialog'), kind = modal ? 'edit' : state.mode, flow = modal ? editor : inline;
    switch (act) {
      case 'menu': {
        const open = $('head-nav').classList.toggle('open'); button.setAttribute('aria-expanded', String(open)); button.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu'); break;
      }
      case 'photo-back': case 'photo-next': showPhoto(photoIndex + (act === 'photo-next' ? 1 : -1)); announce(M.photos[photoIndex].caption); break;
      case 'photo-feature': openFeature(M.photos[photoIndex].feature); break;
      case 'feature': openFeature(id); break;
      case 'sample': {
        const row = Number(button.dataset.row); $('interactive-sheet').innerHTML = V.sheet(M.features[featureId], row);
        $('interactive-sheet').querySelector(`[data-row="${row}"]`).focus({preventScroll: true}); break;
      }
      case 'edit': openEditor(); break;
      case 'full-view': case 'resume':
        state.freeView = act === 'full-view'; log('Modification des préférences', state.freeView ? 'Visite complète' : 'Reprise de la sélection'); sync(true); showHero(); break;
      case 'remove': removeTag(id); break;
      case 'choice': select(flow, kind, id); break;
      case 'more': {
        flow.all = !flow.all;
        const next = flow.all && M.questions[0].options.slice(4).find(o => !flow.answers.besoins.includes(o.id));
        renderQuestion(flow, kind, next ? `[data-act="choice"][data-id="${next.id}"]` : '[data-act="more"]');
        document.activeElement?.scrollIntoView({block: 'nearest', behavior: 'instant'}); break;
      }
      case 'apply': apply(flow, kind); break;
      case 'next': flow.changed.add(M.questions[flow.step].id); flow.step = Math.min(flow.step + 1, M.questions.length - 1); renderQuestion(flow, kind, 'heading'); break;
      case 'back': flow.step = Math.max(0, flow.step - 1); renderQuestion(flow, kind, 'heading'); break;
      case 'skip': skip(flow, kind); break;
      case 'skip-tour': case 'leave':
        if (modal) {closeEditor(); break;}
        abortInline(); state.completed = true; state.freeView = true; sync();
        if (act === 'leave') {$('logiciel-titre').setAttribute('tabindex', '-1'); $('logiciel-titre').focus();}
        break;
      case 'lab': closeMenu(); M.lab.render(); $('lab-dialog').showModal(); M.lab.update(); break;
      case 'close': if (modal) closeEditor(); else button.closest('dialog')?.close(); break;
    }
  });
  document.addEventListener('keydown', e => {if (e.key === 'Escape' && $('head-nav').classList.contains('open')) {closeMenu(); document.querySelector('.menu-toggle').focus();} });
  for (const d of document.querySelectorAll('dialog')) {
    d.addEventListener('close', () => {if (!d.open) d.firstElementChild.replaceChildren();});
    d.addEventListener('click', e => {
      if (e.target !== d) return;
      const r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {if (d.id === 'edit-dialog') closeEditor(); else d.close();}
    });
  }
  $('edit-dialog').addEventListener('cancel', e => {e.preventDefault(); closeEditor();});
  window.addEventListener('pagehide', () => {if (editor) log('Abandon du questionnaire', 'Fermeture de la visite pendant la modification'); else if (!traditional()) abortInline();});
  window.matchMedia('(min-width:821px)').addEventListener('change', closeMenu);
  document.querySelector('.menu-toggle').innerHTML = icon('menu');
  document.querySelector('.edit-mobile').innerHTML = icon('sliders');
  $('lab-launch').innerHTML = icon('sliders') + ' Simulateur';
  for (const [act, key] of [['photo-next', 'right'], ['photo-back', 'left']]) document.querySelector(`[data-act="${act}"]`).innerHTML = icon(key);
  sync();
  if (['#tarifs', '#logiciel', '#questions', '#priorites'].includes(location.hash)) requestAnimationFrame(() => document.querySelector(location.hash)?.scrollIntoView({behavior: 'instant'}));
})();
