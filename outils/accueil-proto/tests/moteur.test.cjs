'use strict';
(function () {
  const test = require('node:test');
  const assert = require('node:assert/strict');
  const fs = require('node:fs');
  const path = require('node:path');
  for (const name of ['parcours', 'catalogue', 'editions', 'moteur', 'dessins', 'vues']) require('../' + name + '.js');
  const M = globalThis.MonChai, E = M.engine;
  const expected = [
    ['drm-excel', 'drm', 'drm'], ['changement', 'reprise', 'migration'], ['chai-mobile', 'cuverie', 'chaiMobile'],
    ['installation', 'tableaux', 'ensemble'], ['commercial', 'facturation', 'vente'], ['economique', 'couts', 'marge'], ['prix', 'tarifs', 'prix']
  ];
  for (const [id, first, theme] of expected) test('Profil ' + id, () => {
    const profile = M.profiles.find(p => p.id === id), c = E.compose(profile.answers);
    assert.equal(c.order[0], first); assert.equal(c.theme, theme);
    assert.deepEqual(E.compose(profile.answers), c);
    assert.equal(c.detailed.length, 3); assert.equal(c.intermediate.length, 4); assert.equal(c.compact.length, 13);
    assert.deepEqual([...c.detailed, ...c.intermediate, ...c.compact], c.order);
    assert.equal(new Set(c.order).size, 20);
    assert.equal((M.views.composition(c).match(/\sid="tarifs"/g) || []).length, 1);
  });
  test('Sans réponse, la carte suit la hiérarchie générique et montre les tarifs', () => {
    const c = E.compose(); assert.equal(c.theme, 'generale'); assert.equal(c.pricePosition, 'after-directory');
    assert.deepEqual(c.detailed, ['parcellaire', 'cuverie', 'facturation']);
    assert.deepEqual(c, E.compose({inconnu: ['x']}));
  });
  test('Une égalité se départage par l’ordre fixe du catalogue', () => {
    const c = E.compose(), group = c.ranked.filter(row => row.score === 4);
    assert.ok(group.length >= 2);
    assert.deepEqual(group.map(r => r.id), M.catalogue.filter(f => f.base === 4).map(f => f.id));
  });
  test('Choix multiples, répétitions et ordre des paramètres sont normalisés', () => {
    const a = E.compose({besoins: ['drm', 'stocks', 'drm', 'intrus'], difficultes: ['mobilite', 'temps']});
    const b = E.compose({difficultes: ['temps', 'mobilite', 'mobilite'], besoins: ['stocks', 'drm']});
    assert.deepEqual(a, b); assert.equal(a.theme, 'stockDrm');
    assert.equal(a.why.stocks.filter(line => line.label === E.labels.drm).length, 1);
  });
  test('Les cinq synergies ajoutent leurs points une seule fois', () => {
    for (const s of M.synergies) {
      const params = Object.fromEntries(M.questions.map(q => [q.id, s.keys.filter(k => q.options.some(o => o.id === k))]));
      const active = E.compose(params);
      for (const [id, pts] of Object.entries(s.scores)) assert.deepEqual(active.why[id].filter(line => line.label === s.label), [{label: s.label, value: pts}]);
      const partial = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.filter(x => x !== s.keys[0])]));
      assert.ok(Object.values(E.compose(partial).why).flat().every(line => line.label !== s.label));
    }
  });
  test('Chaque score se reconstitue exactement à partir de ses contributions', () => {
    for (const p of M.profiles) {const c = E.compose(p.answers); for (const r of c.ranked) assert.equal(r.score, c.why[r.id].reduce((n, x) => n + x.value, 0));}
  });
  test('Les hectares et l’outil actuel ne supplantent pas le métier exprimé', () => {
    for (const [need, id] of Object.entries(M.primary)) for (const size of M.questions[3].options) for (const tool of M.questions[1].options) {
      const c = E.compose({besoins: [need], outils: [tool.id], surface: [size.id]});
      assert.equal(c.order[0], id, `${need} / ${tool.id} / ${size.id}`);
    }
  });
  test('Réglage à chaud, valeur nulle, bornes du contexte et immutabilité', () => {
    const before = E.compose({besoins: ['drm']}), after = E.compose({besoins: ['drm']}, {drm: {registre: 0}});
    assert.equal(before.why.registre[1].value, 80); assert.equal(after.why.registre[1].value, 0);
    assert.equal(E.adjusted('moins5', 'mobile', 3, {moins5: {mobile: 999}}), 5);
    assert.equal(E.adjusted('drm', 'drm', 100, {drm: {drm: -1}}), 0);
    assert.deepEqual(E.compose({besoins: ['drm']}), before);
  });
  test('Les règles, les liens complémentaires et les visuels sont tous résolus', () => {
    assert.equal(M.catalogue.length, 20);
    for (const q of M.questions) for (const o of q.options) {assert.ok(M.weights[o.id]); for (const id of Object.keys(M.weights[o.id])) assert.ok(M.features[id]);}
    for (const f of M.catalogue) {
      for (const id of f.related) assert.ok(M.features[id]);
      assert.ok(f.visual.rows.length >= 3 && f.variants.detail && f.cta && f.position);
      if (f.visual.screenshot) assert.ok(fs.existsSync(path.join(__dirname, '../assets/captures', f.visual.screenshot + '.webp')));
    }
    for (const p of M.photos) assert.ok(fs.existsSync(path.join(__dirname, '../assets', p.file + '.webp')));
  });
  test('URL de campagne, objectif, profils et paramètres inconnus', () => {
    assert.equal(E.compose(E.campaign('?interets=drm,stocks')).theme, 'stockDrm');
    assert.equal(E.compose(E.campaign('?interets=cave,mobilite')).theme, 'chaiMobile');
    assert.equal(E.compose(E.campaign('?interets=facturation,migration')).theme, 'venteMigration');
    assert.equal(E.compose(E.campaign('?objectif=tarifs')).order[0], 'tarifs');
    assert.equal(E.compose(E.campaign('?profil=installation')).theme, 'ensemble');
    assert.deepEqual(E.campaign('?profil=installation&interets=stocks').besoins, ['stocks']);
    assert.equal(E.campaign('?interets=unknown&profil=__proto__&objectif=toString'), null);
  });
  test('Une modification ou une suppression manuelle prime sur la campagne', () => {
    const base = E.campaign('?interets=cave,mobilite&objectif=tarifs');
    const changed = E.merge(base, {besoins: ['drm'], objectif: []});
    assert.deepEqual(changed.besoins, ['drm']); assert.deepEqual(changed.difficultes, ['mobilite']); assert.deepEqual(changed.objectif, []);
    assert.deepEqual(E.merge(base, {besoins: []}).besoins, []);
  });
  test('Découvrir seul conserve la couverture générique, les choix uniques restent uniques', () => {
    assert.equal(E.compose({besoins: ['decouvrir']}).theme, 'generale'); assert.equal(E.compose({surface: ['plus50']}).theme, 'generale');
    assert.deepEqual(E.normalize({besoins: ['decouvrir', 'drm']}).besoins, ['drm']);
    assert.equal(E.normalize({objectif: ['tarifs', 'essai']}).objectif.length, 1);
  });
  test('Les appels à l’action servent les objectifs de la visite', () => {
    for (const [choice, action, final] of [['essai', 'Essayer gratuitement', 'trial'], ['conseil', 'Échanger avec l’équipe', 'demo'], ['tarifs', 'Comparer les tarifs', 'trial']]) {
      const c = E.compose({objectif: [choice]}); assert.equal(M.views.hero(c, false).primaryText, action); assert.equal(c.final, final);
    }
  });
  test('Un profil aléatoire produit cinq réponses valides exploitables', () => {
    for (let i = 0; i < 20; i++) {const a = E.randomAnswers(); assert.deepEqual(E.normalize(a), a); assert.ok(Object.values(a).every(v => v.length)); assert.equal(E.compose(a).order.length, 20);}
  });
})();
