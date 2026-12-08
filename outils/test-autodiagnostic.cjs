'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const engine = require('../assets/js/autodiagnostic-engine.js');
const config = require('../assets/data/autodiagnostic.json');
const base = () => Object.fromEntries(config.questions.map(q => [q.id, q.answers[0].id]));

test('profil maîtrisé : six points forts, aucun besoin et aucune étape commerciale imposée', () => {
  const r = engine.diagnose(config, {...base(), priority: 'none'});
  assert.equal(r.strengths.length, 6); assert.equal(r.axes.length, 0);
  assert.equal(r.priority.href, undefined);
});
test('non concernés et délégation ne déclenchent aucune recommandation', () => {
  for (const regulatory of ['na', 'delegate']) {
    const r = engine.diagnose(config, {...base(), costs:'na', plots:'na', stocks:'na', declarations:regulatory, clients:'na', priority:'none'});
    assert.equal(r.axes.length, 0); assert.equal(r.unevaluated.length, 5);
    assert.equal(r.strengths[0].id, 'circulation');
  }
});
test('nombre ou mélange d’outils seuls : aucun problème déduit', () => {
  for (const tools of ['one', 'few', 'many', 'mixed']) {
    const r = engine.diagnose(config, {...base(), tools}); assert.equal(r.axes.length, 0);
  }
  assert.equal(engine.diagnose(config, {...base(), declarations:'several'}).axes.length, 0);
});
test('priorité personnelle indépendante : une exploration sans inventer une difficulté', () => {
  const r = engine.diagnose(config, {...base(), priority:'commercial'});
  assert.equal(r.axes.length, 0); assert.equal(r.priority.href, 'ventes-clients.html');
});
test('priorisation qualitative, stabilité et limite à trois pistes justifiées', () => {
  const a = {...base(),costs:'unknown',plots:'difficult',stocks:'uncertain',declarations:'rebuild',clients:'no',reentry:'often',priority:'commercial'};
  const r = engine.diagnose(config, a);
  assert.deepEqual(r.axes.map(d => d.id), ['commercial','economy','access']);
  assert.equal(r.candidateCount, 6); assert.deepEqual(engine.diagnose(config, a), r);
  assert.equal(r.axes[0].answer, 'Non.');
  const b = engine.diagnose(config, {...a, clients:'research'});
  assert.ok(b.axes.every(d => d.level === 'simplify'));
});
test('toutes les combinaisons métier : aucune pénalisation des neutres, aucun axe sans réponse source', () => {
  const questions = config.questions.filter(q => q.kind === 'dimension'); let runs = 0;
  function walk(i, a) {
    if (i < questions.length) {
      for (const answer of questions[i].answers) walk(i + 1, {...a, [questions[i].id]:answer.id});
      return;
    }
    const r = engine.diagnose(config, a); runs++;
    assert.ok(r.axes.length <= 3);
    for (const d of r.axes) { assert.ok(['watch','simplify'].includes(d.level)); assert.ok(d.answer && d.finding); }
    assert.equal(r.strengths.length + r.unevaluated.length + r.candidateCount, 6);
  }
  walk(0, {...base(), priority:'none'}); assert.equal(runs, 12500);
});
test('réponses incomplètes ou inconnues rejetées, configuration invalidée sans faux bilan', () => {
  assert.throws(() => engine.diagnose(config, {}));
  assert.throws(() => engine.diagnose(config, {...base(), costs:'<script>'}));
  assert.throws(() => engine.diagnose(config, {...base(), unexpected:'x'}));
  assert.throws(() => engine.diagnose({...config,enabled:false}, base()));
  for (const href of ['javascript:alert(1)', '//evil.test/', '../contact.html', 'https://evil.test/']) {
    assert.throws(() => engine.validate({...config,recommendations:{...config.recommendations,economy:{...config.recommendations.economy,href}}}));
  }
  assert.throws(() => engine.validate({...config,questions:[...config.questions,config.questions[0]]}));
});
test('liens de fonctionnalités et de contact réels, sans promesse de route inventée', () => {
  for (const r of Object.values(config.recommendations)) assert.ok(fs.existsSync(path.join(__dirname,'..',r.href)));
  for (const r of Object.values(config.priorities)) if (r.href) assert.ok(fs.existsSync(path.join(__dirname,'..',r.href)));
});
test('exclusion des parcours sensibles, sous-dossiers et langues étrangères', () => {
  for (const p of ['contact.html','essai-gratuit.html','autodiagnostic.html','inscription.html','connexion.html','login.html','register.html','cgu.html','mentions-legales.html','politique-confidentialite.html','concours/','demonstration/index.html','auth/login','en/index.html']) assert.equal(engine.eligible(p,'fr'),false,p);
  for (const p of ['','/','index.html','vigne-vendanges.html','tarifs.html']) assert.equal(engine.eligible(p,'fr'),true,p);
  assert.equal(engine.eligible('index.html','en'),false);
});
test('mesures sans réponses uniquement après accord, retrait immédiatement respecté', () => {
  const memory = new Map();
  const session = new Map();
  const ctx = {window:{MonChaiDiagnostic:engine}, localStorage:{getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)},
    sessionStorage:{getItem:k=>session.get(k),setItem:(k,v)=>session.set(k,v),removeItem:k=>session.delete(k)},Date};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../assets/js/autodiagnostic-shared.js'),'utf8'),ctx);
  const p = ctx.window.MonChaiDiagnosticPrivacy;
  p.measure(config,'demarre'); assert.equal(ctx.window.dataLayer,undefined);
  ctx.window.monchaiConsent={audience:true};
  p.measure(config,'progression',{question:2,answer:'sensible',priority:'costs',email:'identite',destination:'stocks-tracabilite.html'});
  const e=ctx.window.dataLayer[0]; assert.equal(e.diagnostic_question,2);
  assert.deepEqual(Object.keys(e).sort(),['diagnostic_destination','diagnostic_question','diagnostic_variante','diagnostic_version','event']);
  ctx.window.monchaiConsent.audience=false; p.measure(config,'termine'); assert.equal(ctx.window.dataLayer.length,1);
  assert.equal(memory.size,0); assert.equal(p.remember('completed',30),true); assert.equal(p.remembered('completed'),true);
  p.forget(); assert.equal(p.remembered('completed'),false);
  p.sessionRemember('closed',30); assert.equal(p.remembered('closed'),true); assert.equal(memory.size,0);
  session.set('monchai_autodiagnostic_closed',String(Date.now()-1)); assert.equal(p.remembered('closed'),false);
  ctx.localStorage.getItem=ctx.localStorage.setItem=()=>{throw new Error('blocked');};
  assert.equal(p.remember('completed',30),false); assert.equal(p.remembered('completed'),false);
});
