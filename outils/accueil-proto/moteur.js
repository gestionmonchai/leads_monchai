'use strict';
(() => {
  const M = globalThis.MonChai;
  const labels = Object.fromEntries(M.questions.flatMap(q => q.options.map(o => [o.id, o.short])));
  const groups = Object.fromEntries(M.questions.flatMap(q => q.options.map(o => [o.id, q.id])));
  const rules = Object.fromEntries(M.synergies.map(s => [s.id, s.scores]));
  Object.assign(rules, M.weights);
  const own = (obj, key) => obj != null && Object.hasOwn(obj, key);
  const limits = {surface: 5, outils: 20};
  const maxWeight = rule => limits[groups[rule]] ?? 180;
  function normalize(input = {}) {
    const clean = {};
    for (const q of M.questions) {
      const value = input?.[q.id];
      const supplied = Array.isArray(value) ? value : [value];
      const known = q.options.filter(o => supplied.includes(o.id)).map(o => o.id);
      if (q.id === 'besoins' && known.length > 1 && known.includes('decouvrir')) known.splice(known.indexOf('decouvrir'), 1);
      clean[q.id] = q.multiple ? known : known.slice(0, 1);
    }
    return clean;
  }
  function campaign(search) {
    const params = new URLSearchParams(search);
    const profile = M.profiles.find(p => p.id === params.get('profil'));
    const answers = normalize(profile?.answers);
    const added = new Set();
    for (const id of (params.get('interets') || '').split(',').map(s => s.trim())) {
      const group = own(groups, id) && groups[id];
      if (!['besoins', 'difficultes'].includes(group)) continue;
      if (!added.has(group)) answers[group] = [];
      answers[group].push(id);
      added.add(group);
    }
    const goal = params.get('objectif');
    if (own(groups, goal) && groups[goal] === 'objectif') {answers.objectif = [goal]; added.add('objectif');}
    return profile || added.size ? normalize(answers) : null;
  }
  function merge(base = {}, manual = {}) {
    const answers = normalize(base);
    const edits = normalize(manual);
    for (const q of M.questions) if (own(manual, q.id)) answers[q.id] = edits[q.id];
    return answers;
  }
  function adjusted(rule, id, value, overrides) {
    const change = overrides?.[rule]?.[id];
    return Number.isFinite(change) ? Math.min(maxWeight(rule), Math.max(0, Math.round(change))) : value;
  }
  function compose(raw = {}, overrides = {}) {
    const answers = normalize(raw);
    const chosen = new Set(Object.values(answers).flat());
    const why = {};
    const ranked = M.catalogue.map((f, index) => {
      const lines = [{label: 'Ordre éditorial initial', value: f.base}];
      for (const id of chosen) {
        if (own(f.weights, id)) lines.push({label: labels[id], value: adjusted(id, f.id, f.weights[id], overrides)});
        if (M.primary[id] === f.id) lines.push({label: 'Priorité métier explicitement choisie', value: 48});
      }
      for (const synergy of M.synergies) {
        if (own(synergy.scores, f.id) && synergy.keys.every(k => chosen.has(k))) {
          lines.push({label: synergy.label, value: adjusted(synergy.id, f.id, synergy.scores[f.id], overrides)});
        }
      }
      why[f.id] = lines;
      return {id: f.id, score: lines.reduce((sum, line) => sum + line.value, 0), index};
    }).sort((a, b) => b.score - a.score || a.index - b.index);
    const order = ranked.map(r => r.id);
    // A contextual pair alone never displaces a different, explicitly selected métier in the hero.
    const combo = M.combinations.find(c => c.answers.every(k => chosen.has(k)) &&
      (c.edition !== 'tableurs' || !answers.besoins.some(k => own(M.primary, k)) || chosen.has('centraliser')));
    const meaningful = [...chosen].some(k => k !== 'decouvrir' && groups[k] !== 'surface');
    const theme = meaningful ? (combo?.edition ?? M.themes[order[0]]) : 'generale';
    const edition = M.editions[theme];
    const examples = Object.fromEntries(M.catalogue.map(f => [f.id, f.example]));
    for (const match of M.combinations.filter(c => c.answers.every(k => chosen.has(k)))) examples[match.focus] = match.example;
    const goal = answers.objectif[0];
    const final = goal !== 'conseil' && (goal === 'essai' || theme === 'prix') ? 'trial' : 'demo';
    const priceRank = order.indexOf('tarifs');
    return {
      answers, ranked, order, why, theme, edition, examples, final, meaningful,
      detailed: order.slice(0, 3), intermediate: order.slice(3, 7), compact: order.slice(7),
      pricePosition: priceRank < 3 ? 'detailed' : priceRank < 7 ? 'intermediate' : 'after-directory'
    };
  }
  function randomAnswers() {
    const answers = {};
    for (const q of M.questions) {
      const options = q.options.filter(o => o.id !== 'decouvrir');
      const first = options[Math.floor(Math.random() * options.length)];
      const rest = options.filter(o => o !== first);
      answers[q.id] = [first.id];
      if (q.multiple && Math.random() > .5) answers[q.id].push(rest[Math.floor(Math.random() * rest.length)].id);
    }
    return normalize(answers);
  }
  M.engine = {normalize, campaign, merge, compose, randomAnswers, labels, rules, maxWeight, adjusted};
})();
