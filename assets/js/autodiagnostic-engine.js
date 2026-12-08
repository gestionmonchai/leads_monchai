/* Moteur pur partagé avec les tests Node, sans dépendance ni appel réseau. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MonChaiDiagnostic = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const LEVELS = ['strength', 'watch', 'simplify', 'neutral', 'na'];
  function safeLink(value) {
    return typeof value === 'string' && /^[a-z0-9-]+\.html(?:\?[a-z0-9=&-]+)?(?:#[a-z0-9-]+)?$/.test(value);
  }
  function validate(c) {
    if (!c || typeof c.enabled !== 'boolean') throw new Error('Configuration absente');
    if (!c.enabled) return c;
    if (!c.version || !Array.isArray(c.questions) || !c.questions.length || c.questions.length > 8 ||
        !c.dimensions || !c.recommendations || !c.priorities || !c.popup) throw new Error('Configuration incomplète');
    const ids = new Set();
    for (const q of c.questions) {
      if (!q.id || ids.has(q.id) || !q.title || !['dimension', 'context', 'priority'].includes(q.kind) ||
          !Array.isArray(q.answers) || !q.answers.length) throw new Error('Question invalide');
      ids.add(q.id);
      const answers = new Set();
      if (q.kind === 'dimension' && !c.dimensions[q.dimension]) throw new Error('Dimension inconnue');
      for (const a of q.answers) {
        if (!a.id || answers.has(a.id) || !a.label) throw new Error('Réponse invalide');
        answers.add(a.id);
        if (q.kind === 'dimension' && (!LEVELS.includes(a.level) || !a.finding)) throw new Error('Règle absente');
        if (q.kind === 'priority' && !c.priorities[a.id]) throw new Error('Priorité inconnue');
      }
    }
    if (c.questions.filter(q => q.kind === 'priority').length !== 1) throw new Error('Priorité unique requise');
    for (const d of Object.keys(c.dimensions)) {
      const r = c.recommendations[d];
      if (!r || !r.action || !r.product || !r.label || !safeLink(r.href)) throw new Error('Recommandation invalide');
    }
    for (const p of Object.values(c.priorities)) {
      if (!p.title || !p.copy || (p.href && (!safeLink(p.href) || !p.label))) throw new Error('Prochaine étape invalide');
    }
    const p = c.popup;
    if (typeof p.enabled !== 'boolean' || !Number.isFinite(p.delayMs) || p.delayMs < 1000 ||
        !Number.isFinite(p.minScrollMs) || p.minScrollMs < 1000 || !Number.isFinite(p.scrollRatio) ||
        p.scrollRatio <= 0 || p.scrollRatio > 1 || !Number.isFinite(p.rememberDays) || p.rememberDays <= 0 || p.rememberDays > 366 ||
        !p.title || !p.subtitle || !p.cta || !p.variant) throw new Error('Invitation invalide');
    return c;
  }
  function diagnose(config, answers) {
    validate(config);
    if (!config.enabled) throw new Error('Expérience désactivée');
    if (!answers || Object.keys(answers).some(id => !config.questions.some(q => q.id === id))) throw new Error('Réponse inconnue');
    const selected = config.questions.map(q => {
      const a = q.answers.find(a => a.id === answers[q.id]);
      if (!a) throw new Error('Répondez à toutes les questions');
      return {question: q, answer: a};
    });
    const priority = config.priorities[selected.find(x => x.question.kind === 'priority').answer.id];
    const dimensions = selected.filter(x => x.question.kind === 'dimension').map(({question: q, answer: a}) => ({
      id: q.dimension, title: config.dimensions[q.dimension], question: q.title,
      answer: a.label, finding: a.finding, level: a.level, recommendation: config.recommendations[q.dimension]
    }));
    const candidates = dimensions.filter(d => ['watch', 'simplify'].includes(d.level));
    candidates.sort((a, b) => {
      const weight = d => (d.level === 'simplify' ? 2 : 0) + (d.id === priority.dimension ? 1 : 0);
      return weight(b) - weight(a); // tri stable : ordre des questions en cas d'égalité
    });
    return {
      strengths: dimensions.filter(d => d.level === 'strength'),
      axes: candidates.slice(0, 3), candidateCount: candidates.length,
      unevaluated: dimensions.filter(d => ['neutral', 'na'].includes(d.level)),
      context: selected.find(x => x.question.kind === 'context'), priority
    };
  }
  function eligible(path, lang) {
    if (lang !== 'fr') return false;
    return path === '' || path === '/' || /^\/?[a-z0-9-]+\.html$/.test(path) &&
      !/\b(?:autodiagnostic|contact|essai-gratuit|connexion|inscription|login|register|cgu|mentions-legales|politique-confidentialite|monchainotes)\.html$/.test(path);
  }
  return {validate, diagnose, safeLink, eligible};
}));
