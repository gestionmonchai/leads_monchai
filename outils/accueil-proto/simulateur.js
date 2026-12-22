'use strict';
(function () {
  const M = globalThis.MonChai, E = M.engine, V = M.views;
  const tabs = {profiles: 'Profils', scores: 'Scores', compare: 'Avant / après', log: 'Journal'};
  let api, tab = 'profiles', rule = 'drm', target = 'drm';
  const panel = () => document.getElementById('lab-body');
  const selectOptions = (choices, value) => choices.map(([id, label]) => `<option value="${V.esc(id)}" ${id === value ? 'selected' : ''}>${V.esc(label)}</option>`).join('');
  const bt = (id, label, primary = false) => `<button type="button" class="button ${primary ? 'wine' : 'outline'}" data-lab="${id}">${V.esc(label)}</button>`;
  const field = (id, label, options) => `<label class="lab-field">${V.esc(label)}<select id="${id}">${options}</select></label>`;
  function tabsHtml() {
    return Object.entries(tabs).map(([id, label]) => `<button type="button" data-tab="${id}" aria-pressed="${id === tab}">${label}</button>`).join('');
  }
  function comparison(s) {
    const a = E.compose({}, s.weights), b = s.personal;
    const cols = (left, right) => `<tr><td>${left}</td><td>${right}</td></tr>`;
    const image = d => `<img alt="${V.esc(M.photos[d.photo].alt)}" src="assets/${M.photos[d.photo].file}.webp">`;
    const lead = d => V.esc(d.title + ' ' + d.accent);
    return `<table class="compare-table"><caption class="sr">Couverture, appel à l’action et ordre des vingt fonctionnalités</caption><thead><tr><th>Page générique</th><th>Page personnalisée</th></tr></thead><tbody>${cols(image(a.edition), image(b.edition))}${cols(lead(a.edition), lead(b.edition))}${cols(V.esc(V.hero(a, true).primaryText), V.esc(V.hero(b, false).primaryText))}${a.order.map((id, i) => cols(`${i + 1}. ${V.esc(M.features[id].title)}`, `${i + 1}. ${V.esc(M.features[b.order[i]].title)}`)).join('')}</tbody></table>`;
  }
  function scores(s) {
    const open = new Set([...panel().querySelectorAll('.lab-row[open]')].map(d => d.dataset.key));
    return s.comp.ranked.map(r => `<details class="lab-row" data-key="${r.id}" ${open.has(r.id) ? 'open' : ''}><summary><span>${V.esc(M.features[r.id].title)}</span><strong>${r.score} pts</strong></summary><ul>${s.comp.why[r.id].map(x => `<li>${V.esc(x.label)} · +${x.value}</li>`).join('')}</ul></details>`).join('');
  }
  function journal(s) {
    return `<p class="lab-note">${s.events.length} événement(s) dans cette session. Les plus récents apparaissent en premier.</p><ol class="lab-log">${s.events.slice().reverse().map(e => `<li><b>${V.esc(e.label)}</b> · <time>${V.esc(new Date(e.time).toLocaleTimeString('fr-FR'))}</time>${e.detail ? `<br>${V.esc(e.detail)}` : ''}</li>`).join('')}</ol>`;
  }
  function rulesForm(s) {
    const choices = [...M.questions.flatMap(q => q.options.map(o => [o.id, o.short])), ...M.synergies.map(x => [x.id, x.label])];
    const map = E.rules[rule], ids = Object.keys(map);
    if (!ids.includes(target)) target = ids[0];
    const value = E.adjusted(rule, target, map[target], s.weights);
    return `${field('rule-list', 'Réponse ou synergie', selectOptions(choices, rule))}${field('target-list', 'Composant pondéré', selectOptions(ids.map(id => [id, M.features[id].title]), target))}
    <label class="lab-field">Points attribués <input type="number" id="weight-value" value="${value}" min="0" max="${E.maxWeight(rule)}" step="1"></label>
    <p class="lab-note">Valeur initiale ${map[target]} pts. Réglage de 0 à ${E.maxWeight(rule)} pts.</p>`;
  }
  function bodyContent(s) {
    if (tab === 'scores') return `<h3>Pondérations</h3><div id="rule-form">${rulesForm(s)}</div><h3>Scores de la page affichée</h3><div id="rankings">${scores(s)}</div>`;
    if (tab === 'compare') return `<p class="lab-note">Comparez la couverture, la première action et l’ordre de lecture. Les boutons changent la page derrière ce panneau.</p><div class="lab-buttons">${bt('preview-base', 'Afficher la générique')}${bt('preview-personal', 'Afficher la personnalisée', true)}</div><p id="preview-label" class="lab-note"></p><div id="compare-table">${comparison(s)}</div>`;
    if (tab === 'log') return `<h3>Événements locaux</h3><div id="events">${journal(s)}</div>`;
    const modes = [['A', 'A · Site traditionnel'], ['B', 'B · Une question à la carte'], ['C', 'C · Parcours de cinq questions']];
    return `${field('mode-list', 'Mode de visite', selectOptions(modes, s.mode))}${field('profile-list', 'Charger un profil', selectOptions([['', 'Choisir un profil'], ...M.profiles.map(p => [p.id, p.label])], s.profile || ''))}
    <div class="lab-buttons">${bt('random', 'Profil aléatoire')}${bt('reset', 'Réinitialiser la visite')}</div><h3>Réponses de la visite</h3><div id="answers-list"></div>`;
  }
  function update(eventsOnly = false) {
    if (!document.getElementById('lab-dialog').open) return;
    const s = api.snapshot(), get = id => document.getElementById(id);
    if (tab === 'log') {get('events').innerHTML = journal(s); return;}
    if (eventsOnly) return;
    if (tab === 'scores') {get('rankings').innerHTML = scores(s); return;}
    if (tab === 'compare') {get('compare-table').innerHTML = comparison(s); get('preview-label').textContent = s.generic ? 'Page affichée · générique' : 'Page affichée · personnalisée'; return;}
    get('mode-list').value = s.mode; get('profile-list').value = s.profile || '';
    const list = M.questions.flatMap(q => s.answers[q.id].map(id => E.labels[id]));
    get('answers-list').innerHTML = list.length ? `<ul class="lab-note">${list.map(t => `<li>${V.esc(t)}</li>`).join('')}</ul>` : '<p class="lab-note">Aucune réponse enregistrée.</p>';
  }
  function render() {
    const s = api.snapshot();
    panel().innerHTML = `${V.closeHead('Simulateur du prototype', true)}<div class="dialog-content"><nav class="lab-tabs" aria-label="Outils du simulateur">${tabsHtml()}</nav><div id="lab-section">${bodyContent(s)}</div></div>`;
    update();
  }
  function init(controller) {
    api = controller;
    panel().addEventListener('click', e => {
      const t = e.target.closest('[data-tab],[data-lab]'); if (!t) return;
      if (t.dataset.tab) {tab = t.dataset.tab; render(); panel().querySelector(`[data-tab="${tab}"]`).focus(); return;}
      switch (t.dataset.lab) {
        case 'random': api.profile(E.randomAnswers(), ''); break;
        case 'reset': api.reset(); break;
        case 'preview-base': api.preview(true); break;
        case 'preview-personal': api.preview(false); break;
      }
    });
    panel().addEventListener('change', e => {
      const t = e.target;
      if (t.id === 'mode-list') api.mode(t.value);
      if (t.id === 'profile-list') {const p = M.profiles.find(p => p.id === t.value); if (p) api.profile(p.answers, p.id);}
      if (t.id === 'rule-list' || t.id === 'target-list') {
        if (t.id === 'rule-list') rule = t.value; else target = t.value;
        document.getElementById('rule-form').innerHTML = rulesForm(api.snapshot());
        document.getElementById(t.id).focus();
      }
    });
    panel().addEventListener('input', e => {
      if (e.target.id !== 'weight-value' || !e.target.value || !e.target.validity.valid) return;
      api.weight(rule, target, e.target.valueAsNumber);
    });
  }
  M.lab = {init, render, update};
})();
