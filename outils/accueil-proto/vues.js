'use strict';
(function () {
  const M = globalThis.MonChai, E = M.engine, {motif, icon} = M.art;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[ch]));
  const eye = label => `<div class="eyebrow"><span class="flourish" aria-hidden="true"></span>${esc(label)}</div>`;
  const local = (act, label, cls = 'text-link', symbol = 'arrow', id = '') => `<button type="button" class="${cls}" data-act="${act}" data-id="${esc(id)}">${esc(label)} ${icon(symbol)}</button>`;
  const action = (role, cls, label) => `<a class="${cls}" data-event="${role}" href="${M.links[role]}" target="_blank" rel="noopener noreferrer">${esc(label)} ${icon('ne')}</a>`;
  const closeHead = (label, title = false) => `<div class="dialog-head">${title ? `<h2 id="lab-title">${esc(label)}</h2>` : `<span class="smallcap">${esc(label)}</span>`}<button type="button" class="icon-button" data-act="close" aria-label="Fermer">${icon('close')}</button></div>`;
  const heading = (entry) => `${esc(entry.title)} <em>${esc(entry.accent)}</em>`;
  function hero(comp, traditional, completed = false) {
    const d = comp.edition, goal = comp.answers.objectif[0];
    const generic = d.target === 'priorites';
    let primary;
    if (goal === 'essai') primary = action('trial', 'button cream', 'Essayer gratuitement');
    else if (goal === 'conseil') primary = action('demo', 'button cream', 'Échanger avec l’équipe');
    else if (generic && completed && !traditional) primary = local('edit', d.action, 'button cream', 'sliders');
    else if (generic) primary = `<a class="button cream" href="#${traditional ? 'logiciel' : 'priorites'}">${traditional ? 'Explorer le logiciel' : esc(d.action)} ${icon('down')}</a>`;
    else if (d.target === 'tarifs' || goal === 'tarifs') primary = `<a class="button cream" href="#tarifs">Comparer les tarifs ${icon('down')}</a>`;
    else primary = local('feature', d.action, 'button cream', 'arrow', d.target);
    const secondary = traditional ? action('trial', 'text-link light', 'Essayer gratuitement') :
      generic ? '<a class="text-link light" href="#logiciel">Explorer le logiciel</a>' : local('edit', 'Modifier mes priorités', 'text-link light', 'sliders');
    const title = generic ? '<span class="title-line">Un seul logiciel</span> <span class="title-line">pour gérer votre</span> <em class="title-line">domaine viticole.</em>' : heading(d);
    return {title, sub: d.subtitle, actions: primary + secondary, primaryText: primary.replace(/<[^>]*>/g, '').trim()};
  }
  function sheet(f, selected = null) {
    const {view, rows} = f.visual, interactive = selected !== null;
    const line = rows.map(([key, value], i) => {
      const inner = `<span>${esc(key)}</span><strong>${esc(value)}</strong>`;
      return interactive ? `<button type="button" class="sheet-row" data-act="sample" data-row="${i}" aria-pressed="${i === selected}">${inner}</button>` : `<div class="sheet-row">${inner}</div>`;
    }).join('');
    return `<div class="demo-sheet"><div class="sheet-bar"><strong>Mon Chai</strong><small>${f.id === 'tarifs' ? 'Conditions publiées' : 'Données fictives'}</small></div><div class="sheet-title">${esc(view)}</div><div class="sheet-rows">${line}</div>${interactive ? `<p class="sheet-detail" aria-live="polite">${esc(rows[selected][2])}</p>` : ''}</div>`;
  }
  function example(comp, f) {return `<p class="example"><b>Au domaine.</b> ${esc(comp.examples[f.id])}</p>`;}
  function price(kind) {
    return `<article data-feature="tarifs" id="tarifs" tabindex="-1" class="${kind === 'intermediate' ? 'price-inline' : `price-block ${kind === 'twin' ? 'price-small' : kind === 'late' ? 'price-late' : ''}`}"><div class="price-copy"><span class="smallcap">L’abonnement</span><h3>Tout le domaine, un seul tarif.</h3><p>Deux utilisateurs inclus. Essai gratuit de 30 jours.</p>${local('feature', 'Voir les conditions', 'text-link', 'arrow', 'tarifs')}</div><table class="price-table"><caption class="sr">Comparaison des rythmes de paiement</caption><tbody><tr><th scope="row">Au mois</th><td>59 € HT / mois</td></tr><tr><th scope="row">À l’année</th><td>590 € HT / an</td></tr></tbody></table></article>`;
  }
  function featureCard(comp, id, kind) {
    if (id === 'tarifs') return price(kind);
    const f = M.features[id];
    if (kind === 'intermediate') return `<button type="button" data-feature="${id}" class="mid-card" data-act="feature" data-id="${id}">${motif(f.icon)}<span><b>${esc(f.title)}</b><small>${esc(f.variants.detail)}</small></span>${icon('right')}</button>`;
    const cta = local('feature', f.cta, 'text-link', 'arrow', id);
    if (kind === 'focus') return `<article class="feature-focus" data-feature="${id}"><div class="feature-copy"><span class="smallcap">${esc(f.title)}</span><h3>${esc(f.benefit)}</h3><p>${esc(f.description)}</p>${example(comp, f)}${cta}</div>${sheet(f)}</article>`;
    const [key, value] = f.visual.rows[0];
    return `<article class="feature-twin" data-feature="${id}"><div class="twin-heading">${motif(f.icon)}<span class="smallcap">${esc(f.title)}</span></div><h3>${esc(f.benefit)}</h3><p>${esc(f.description)}</p><div class="mini-metric"><span>${esc(key)} · exemple fictif</span><strong>${esc(value)}</strong></div>${example(comp, f)}${cta}</article>`;
  }
  function composition(comp) {
    const directory = comp.compact.map(id => {const f = M.features[id]; return `<button type="button" class="directory-item" data-act="feature" data-id="${id}">${motif(f.icon)}<span>${esc(f.title)}</span>${icon('right')}</button>`;}).join('');
    return `${featureCard(comp, comp.detailed[0], 'focus')}<div class="twins">${comp.detailed.slice(1).map(id => featureCard(comp, id, 'twin')).join('')}</div>
    <h3 class="catalog-sub">Pour aller plus loin</h3><div class="mid-grid">${comp.intermediate.map(id => featureCard(comp, id, 'intermediate')).join('')}</div>
    <details class="directory"><summary class="plus-summary">Découvrez également <span>${comp.compact.length} fonctionnalités</span>${icon('plus')}</summary><div class="directory-grid">${directory}</div></details>
    ${comp.pricePosition === 'after-directory' ? price('late') : ''}`;
  }
  function featureDialog(id, comp) {
    const f = M.features[id], d = f.visual;
    const page = `https://monchai.fr/${f.page}.html`;
    const related = comp.order.filter(key => f.related.includes(key)).map(key => local('feature', M.features[key].title, 'link-button', 'right', key)).join('');
    const next = comp.order[comp.order.indexOf(id) + 1];
    const nextDemo = next ? local('feature', 'Exemple suivant · ' + M.features[next].title, 'text-link next-demo', 'arrow', next) : '';
    const shot = d.screenshot ? `<details class="shot"><summary>Voir la capture du logiciel</summary><a href="assets/captures/${d.screenshot}.webp" target="_blank" rel="noopener" aria-label="Agrandir la capture dans un nouvel onglet"><img loading="lazy" src="assets/captures/${d.screenshot}.webp" alt="Capture de Mon Chai sur un domaine de démonstration, ${esc(f.title)}"></a></details>` : '';
    return `${closeHead(f.category)}<div class="dialog-content"><h2 id="feature-title" tabindex="-1">${esc(f.title)}</h2><p class="modal-intro"><strong>${esc(f.benefit)}</strong> ${esc(f.description)}</p>${example(comp, f)}
    <h3>${f.id === 'tarifs' ? 'Comparer les conditions' : 'Parcourir l’exemple'}</h3><div id="interactive-sheet">${sheet(f, 0)}</div>${shot}${nextDemo}
    <div class="related"><p class="smallcap">À lire ensemble</p>${related}</div><div class="modal-foot">${action(f.id === 'tarifs' ? 'trial' : 'demo', 'button wine', f.id === 'tarifs' ? 'Essayer gratuitement' : 'Réserver une démo')}<a class="text-link" href="${page}" target="_blank" rel="noopener noreferrer">Fiche officielle ${icon('ne')}</a></div></div>`;
  }
  function faq(comp) {
    const items = [[comp.edition.question, comp.edition.answer], ['Comment se déroule l’essai ?', 'Vous disposez de 30 jours pour essayer le logiciel sur les données de votre domaine. L’inscription à l’essai se fait sans carte bancaire.'], ['Puis-je me faire accompagner au démarrage ?', 'Vous pouvez organiser la reprise de vos fichiers et une formation avec l’équipe. Les conditions de ces prestations figurent sur la page officielle des tarifs.']];
    return items.map(([q, a]) => `<details class="faq-row"><summary class="plus-summary">${esc(q)}${icon('plus')}</summary><p>${esc(a)}</p></details>`).join('');
  }
  function closing(comp) {
    const trialFirst = comp.final === 'trial';
    return action(trialFirst ? 'trial' : 'demo', 'button cream', trialFirst ? 'Essayer gratuitement' : 'Réserver une démo') + action(trialFirst ? 'demo' : 'trial', 'text-link light', trialFirst ? 'Échanger avec l’équipe' : 'Essayer gratuitement');
  }
  function summary(answers, freeView = false) {
    const tags = M.questions.flatMap(q => answers[q.id].map(id => `<button class="tag" type="button" data-act="remove" data-id="${id}" aria-label="Retirer ${esc(E.labels[id])}">${esc(E.labels[id])} ${icon('close')}</button>`)).join('');
    const toggle = tags ? local(freeView ? 'resume' : 'full-view', freeView ? 'Reprendre ma sélection' : 'Voir le logiciel complet', 'link-button', 'arrow') : '';
    return `<div class="summary"><div><h2>${freeView ? 'Visite du logiciel complet' : 'Vos priorités'}</h2>${tags && !freeView ? `<div class="tags">${tags}</div>` : ''}</div><div class="flow-actions">${toggle}${local('edit', 'Modifier mes priorités', 'text-link', 'sliders')}</div></div>`;
  }
  function question(draft, kind) {
    const simple = kind === 'B', modal = kind === 'edit', q = M.questions[draft.step];
    const current = draft.answers[q.id], end = draft.step === M.questions.length - 1;
    const opts = simple && !draft.all ? q.options.filter((o, i) => i < 4 || current.includes(o.id)) : q.options;
    const choices = opts.map(o => `<button type="button" class="choice" data-act="choice" data-id="${o.id}" aria-pressed="${current.includes(o.id)}"${simple ? ` aria-label="${esc(o.label)}"` : ''}><span class="choice-mark">${icon(current.includes(o.id) ? 'check' : 'plus')}</span>${simple ? motif(o.icon) : ''}<span class="choice-title">${esc(simple ? o.short : o.label)}</span>${simple ? `<span class="choice-desc">${esc(o.description)}</span>` : ''}</button>`).join('');
    const progress = simple ? '' : `<div class="wizard-bar"><span>Question ${draft.step + 1} sur ${M.questions.length}</span><span class="progress" aria-hidden="true">${M.questions.map((_, i) => `<i class="${i <= draft.step ? 'done' : ''}"></i>`).join('')}</span></div>`;
    const exit = simple ? '<a class="text-link" href="#logiciel" data-act="skip-tour">Voir le logiciel complet</a>' : local('leave', 'Quitter le questionnaire', 'link-button', 'close');
    const count = current.length ? `${current.length} choix` : 'Aucun choix';
    const more = simple ? `<button type="button" class="more-choices" data-act="more" aria-controls="choices-inline" aria-expanded="${draft.all}">${icon(draft.all ? 'minus' : 'plus')} ${draft.all ? 'Réduire la liste' : 'Tous les besoins (10)'}</button>` : local('skip', 'Ignorer cette question', 'link-button', 'right');
    const titleId = modal ? 'edit-title' : 'q-title';
    const answerTip = simple ? 'Plusieurs choix possibles.' : q.hint;
    return `${modal ? closeHead('Modifier mes priorités') : ''}<div class="${modal ? 'dialog-content' : 'question-inner'}">${eye('À la carte')}<div class="q-head"><div><h2 class="headline" id="${titleId}" tabindex="-1">${esc(q.title)}</h2><p class="q-hint">${simple ? esc(q.hint) + ' ' : ''}${esc(answerTip)}</p></div>${simple ? exit : ''}</div>${progress}
    <div role="group" aria-labelledby="${titleId}" id="choices-${modal ? 'edit' : 'inline'}" class="choice-grid ${simple ? '' : 'compact-options'}">${choices}</div>
    <div class="question-foot ${simple ? '' : 'wizard-foot'}">${more}<div class="flow-actions"><span class="selection-count" aria-live="polite">${count}</span>${!simple && draft.step ? local('back', 'Précédente', 'link-button', 'left') : ''}
    ${simple || end ? local('apply', simple ? 'Voir ma sélection' : 'Afficher ma sélection', 'button wine', 'arrow') : local('next', 'Suivante', 'button wine', 'right')}</div></div>
    ${simple ? '<div class="mobile-skip"><a class="text-link" href="#logiciel" data-act="skip-tour">Voir le logiciel complet</a></div>' : `<div class="leave-wizard flow-actions">${modal && !end && draft.changed.size ? local('apply', 'Appliquer mes modifications', 'text-link', 'check') : ''}${exit}</div>`}</div>`;
  }
  M.views = {esc, eye, action, local, closeHead, hero, sheet, composition, featureDialog, faq, closing, summary, question};
})();
