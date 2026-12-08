(function () {
  'use strict';
  const app = document.getElementById('mc-diagnostic-app');
  const engine = window.MonChaiDiagnostic;
  const privacy = window.MonChaiDiagnosticPrivacy;
  let config, answers = {}, index = 0, started = false, completed = false, abandoned = false;
  let validated = new Set();
  let observer = null;
  function node(tag, text, cls) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  }
  function button(text, fn, secondary = false) {
    const b = node('button', text, 'mc-diagnostic-btn' + (secondary ? ' mc-diagnostic-btn--secondary' : ''));
    b.type = 'button'; b.addEventListener('click', fn); return b;
  }
  function reset(results = false) {
    if (observer) observer.disconnect();
    app.replaceChildren(); app.className = 'mc-diagnostic-panel' + (results ? ' mc-diagnostic-panel--results' : '');
    app.setAttribute('aria-busy', 'false');
  }
  function focus(el) {
    el.tabIndex = -1; el.focus({preventScroll: true});
    app.scrollIntoView({block: 'start', behavior: 'instant'});
  }
  function link(label, href, event, main = false) {
    const a = node('a', label, main ? 'mc-diagnostic-btn' : ''); a.href = href;
    a.addEventListener('click', () => privacy.measure(config, event, {destination: href}));
    return a;
  }
  function intro() {
    reset();
    app.append(node('h2', 'Un moment pour regarder votre organisation autrement.'));
    app.append(node('p', 'Il n’y a pas de bonne réponse attendue. Partez de ce que vous faites aujourd’hui, avec vos outils et vos habitudes.'));
    const facts = node('div', null, 'mc-diagnostic-facts');
    ['Gratuit', 'Sans inscription', 'Environ 2 minutes'].forEach(t => facts.append(node('span', t)));
    app.append(facts, node('p', 'Vous découvrirez vos points forts et jusqu’à trois pistes concrètes, utilisables même sans Mon Chai. Ce bilan déclaratif est une aide à la réflexion, pas un audit professionnel.'));
    const actions = node('div', null, 'mc-diagnostic-actions');
    actions.append(button('Commencer mon autodiagnostic', () => {
      answers = {}; validated = new Set(); index = 0; started = true; completed = false; abandoned = false;
      privacy.measure(config, 'demarre'); question();
    }));
    app.append(actions);
  }
  function question() {
    reset();
    const q = config.questions[index];
    const status = node('div', null, 'mc-diagnostic-progress');
    const count = node('span');
    status.append(node('span', 'Question ' + (index + 1) + ' sur ' + config.questions.length), count);
    const progress = node('progress'); progress.max = config.questions.length;
    function updateProgress() {
      const n = validated.size;
      count.textContent = n + ' réponse' + (n > 1 ? 's' : '') + ' validée' + (n > 1 ? 's' : '');
      progress.value = n;
    }
    updateProgress();
    progress.setAttribute('aria-label', 'Réponses validées dans le parcours');
    const field = node('fieldset', null, 'mc-diagnostic-question');
    const legend = node('legend', q.title); field.append(legend);
    if (q.help) {
      const help = node('p', q.help, 'mc-diagnostic-help'); help.id = 'mc-diagnostic-question-help';
      field.append(help); field.setAttribute('aria-describedby', help.id);
    }
    const options = node('div', null, 'mc-diagnostic-options');
    const next = button(index === config.questions.length - 1 ? 'Découvrir mon bilan' : 'Continuer', () => {
      validated.add(q.id);
      privacy.measure(config, 'progression', {question: index + 1});
      if (index < config.questions.length - 1) { index += 1; question(); }
      else { completed = true; privacy.measure(config, 'termine'); results(); }
    });
    next.disabled = !q.answers.some(a => a.id === answers[q.id]);
    q.answers.forEach(a => {
      const label = node('label', null, 'mc-diagnostic-option'); const input = node('input');
      input.type = 'radio'; input.name = q.id; input.value = a.id; input.checked = answers[q.id] === a.id;
      input.addEventListener('change', () => {
        answers[q.id] = a.id; validated.delete(q.id); updateProgress(); next.disabled = false;
      });
      label.append(input, node('span', a.label)); options.append(label);
    });
    field.append(options);
    const actions = node('div', null, 'mc-diagnostic-actions');
    const back = button('Précédent', () => {
      if (index > 0) { index -= 1; question(); } else intro();
    }, true);
    actions.append(back, next); app.append(status, progress, field, actions); focus(legend);
  }
  function source(d) {
    const details = node('details', null, 'mc-diagnostic-source');
    details.append(node('summary', 'Votre réponse à l’origine du constat'), node('p', d.question), node('blockquote', d.answer));
    return details;
  }
  function section(title) {
    const s = node('section', null, 'mc-diagnostic-section'); s.append(node('h2', title)); app.append(s); return s;
  }
  function results() {
    let result;
    try { result = engine.diagnose(config, answers); } catch (_) { failure(); return; }
    reset(true);
    const title = node('h2', 'Votre bilan, à partir de vos réponses');
    const progress = node('progress'); progress.max = config.questions.length; progress.value = config.questions.length;
    progress.setAttribute('aria-label', 'Les huit réponses sont validées');
    app.append(node('p', '8 réponses validées sur 8', 'mc-diagnostic-eyebrow'), progress, title,
      node('p', 'Un instantané de vos pratiques déclarées. Vous pouvez garder ce qui vous convient et explorer le reste à votre rythme.'));
    const strengths = section('Vos points forts');
    if (!result.strengths.length) strengths.append(node('p', 'Vos réponses ne permettent pas de mettre en évidence une pratique précise déjà maîtrisée. Cela ne signifie pas que votre organisation ne fonctionne pas.'));
    const grid = node('div', null, 'mc-diagnostic-grid');
    result.strengths.forEach(d => {
      const card = node('article', null, 'mc-diagnostic-card mc-diagnostic-card--strength');
      card.append(node('h3', d.title), node('p', d.finding), source(d)); grid.append(card);
    });
    strengths.append(grid);
    const axes = section('Vos pistes de simplification');
    if (!result.axes.length) axes.append(node('p', 'Aucun besoin majeur de simplification n’est identifié à partir de vos réponses. Les sujets non concernés ou délégués n’ont pas été évalués.'));
    else {
      axes.append(node('p', result.axes.length + ' piste' + (result.axes.length > 1 ? 's' : '') + ' à explorer en premier, selon vos réponses. Ce sont des suggestions, pas des obligations.'));
      const list = node('ul'); result.axes.forEach(d => list.append(node('li', d.title))); axes.append(list);
      if (result.candidateCount > result.axes.length) axes.append(node('p', 'D’autres réponses évoquent des vérifications ponctuelles ; seules les trois pistes prioritaires sont détaillées pour commencer.'));
    }
    if (result.unevaluated.length) {
      axes.append(node('p', 'Sujets non évalués : ' + result.unevaluated.map(d => d.title.toLowerCase()).join(', ') + '.'));
    }
    if (result.context) axes.append(node('p', 'Vos supports : « ' + result.context.answer.label + ' » Le nombre de supports n’est pas évalué comme une difficulté. Leur adéquation et leurs échanges comptent également.'));
    const recommendations = section('Nos recommandations');
    recommendations.id = 'mc-diagnostic-recommendations';
    if (!result.axes.length) recommendations.append(node('p', 'Conservez les repères qui vous sont utiles. Vous pouvez refaire ce point lorsque votre activité ou votre organisation change.'));
    const recGrid = node('div', null, 'mc-diagnostic-grid');
    result.axes.forEach(d => {
      const card = node('article', null, 'mc-diagnostic-card');
      card.append(node('h3', d.title), node('p', d.finding), source(d),
        node('p', 'À essayer avec vos outils actuels', 'mc-diagnostic-action-label'), node('p', d.recommendation.action),
        node('p', 'Si vous souhaitez explorer Mon Chai', 'mc-diagnostic-action-label'), node('p', d.recommendation.product),
        link(d.recommendation.label, d.recommendation.href, 'fonctionnalite'));
      recGrid.append(card);
    });
    recommendations.append(recGrid);
    let viewed = false;
    function measureView() { if (!viewed) { viewed = true; privacy.measure(config, 'recommandations_vues'); } }
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(entries => {
        if (entries.some(e => e.isIntersecting)) { measureView(); observer.disconnect(); }
      }); observer.observe(recommendations);
    } else measureView();
    const step = section('Votre prochaine étape');
    const next = node('div', null, 'mc-diagnostic-next');
    next.append(node('h3', result.priority.title), node('p', result.priority.copy));
    if (result.priority.href) {
      next.append(link(result.priority.label, result.priority.href, 'fonctionnalite', true));
      const p = node('p'); p.append(link('Demander une démonstration personnalisée', 'contact.html?objet=demo#formulaire', 'demonstration'));
      next.append(p);
      const trial = node('p'); trial.append(link('Découvrir l’essai gratuit', 'essai-gratuit.html', 'inscription')); next.append(trial);
    }
    step.append(next);
    const label = node('label', null, 'mc-diagnostic-check'); const remember = node('input');
    remember.type = 'checkbox'; remember.checked = privacy.remembered('completed');
    label.append(remember, node('span', 'Mémoriser pendant ' + config.popup.rememberDays + ' jours sur cet appareil que j’ai terminé, pour ne plus proposer l’invitation. Seul un horodatage est conservé, pas mes réponses.'));
    const storageStatus = node('p'); storageStatus.setAttribute('role', 'status');
    remember.addEventListener('change', () => {
      const ok = remember.checked ? privacy.remember('completed', config.popup.rememberDays) : privacy.forget('completed');
      storageStatus.textContent = ok ? (remember.checked ? 'Votre choix est mémorisé sur cet appareil.' : 'La mémorisation est effacée.') : 'Votre navigateur ne permet pas de mémoriser ce choix. Le bilan reste accessible.';
      if (!ok) remember.checked = false;
    });
    const actions = node('div', null, 'mc-diagnostic-actions');
    actions.append(button('Modifier mes réponses', () => { index = 0; completed = false; abandoned = false; question(); }, true),
      button('Recommencer', () => { answers = {}; started = false; completed = false; intro(); }, true));
    app.append(label, storageStatus, actions); focus(title);
  }
  function failure() {
    reset(); app.append(node('h2', 'Votre autodiagnostic ne peut pas être chargé.'),
      node('p', 'Aucun résultat n’a été inventé. Vérifiez votre connexion, puis réessayez.'), button('Réessayer', load));
  }
  async function load() {
    app.setAttribute('aria-busy', 'true');
    try {
      const response = await fetch('assets/data/autodiagnostic.json', {cache: 'no-store', credentials: 'omit'});
      if (!response.ok) throw new Error('Configuration indisponible');
      config = engine.validate(await response.json());
      if (!config.enabled) {
        reset(); app.append(node('h2', 'Cette expérimentation est en pause.'),
          node('p', 'Nos guides pratiques restent accessibles.'), link('Consulter les guides', 'ressources.html', 'fonctionnalite')); return;
      }
      intro();
    } catch (_) { failure(); }
  }
  document.getElementById('mc-diagnostic-forget').addEventListener('click', () => {
    const ok = privacy.forget();
    document.getElementById('mc-diagnostic-memory-status').textContent = ok ? 'Mémorisation effacée.' : 'Le stockage de ce navigateur est indisponible.';
    const check = app.querySelector('.mc-diagnostic-check input'); if (check) check.checked = false;
  });
  window.addEventListener('pagehide', () => {
    if (started && !completed && !abandoned && config) {
      abandoned = true; privacy.measure(config, 'abandon', {question: index + 1});
    }
  });
  window.addEventListener('pageshow', event => { if (event.persisted) abandoned = false; });
  load();
}());
