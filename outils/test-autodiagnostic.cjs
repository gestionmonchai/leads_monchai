'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const e=require('../assets/js/autodiagnostic-engine.js'),c=require('../assets/data/autodiagnostic.json');
const base=()=>({team:3,activities:['vines','commercial','cave','stocks','management'],priority:'stocks',flow:'relay',tools:['paper','spreadsheet'],rhythm:'daily',pains:['reentry','waiting'],case:'uncertain'});
test('effectif, circuit et priorité produisent des bilans et exemples distincts',()=>{
  const a=e.diagnose(c,base()),b=e.diagnose(c,{...base(),team:1,flow:'self',priority:'economy',case:'partial',pains:['versions']});
  assert.notEqual(a.headline,b.headline);assert.notEqual(a.intro,b.intro);assert.notEqual(a.after,b.after);
  assert.match(a.intro,/3 personnes/);assert.match(a.headline,/repasse par vous/);assert.equal(b.flow.source,'Vous');assert.equal(b.axes[0].id,'costs');
});
test('taille, papier et nombre d’outils ne créent pas un besoin',()=>{
  for(const team of [1,3,2000])for(const tools of [['paper'],['software'],['paper','software','messages','spreadsheet']]) {
    const r=e.diagnose(c,{...base(),team,flow:team===1?'self':'distributed',tools,pains:['none'],case:'na'});
    assert.equal(r.axes.length,0);assert.equal(r.caseConcerned,false);
  }
  const r=e.diagnose(c,{...base(),priority:'none',case:'flexible',pains:['none']});
  assert.equal(r.axes.length,0);assert.equal(r.focusId,'none');assert.ok(r.plan.length);
});
test('une délégation et une méthode de travail ne sont pas assimilées à un défaut',()=>{
  for(const priority of Object.keys(c.focus)) {
    const cas=c.cases[priority].answers.find(a=>!a.issue&&!a.strength);
    const r=e.diagnose(c,{...base(),priority,case:cas.id,flow:'external',pains:['none']});
    assert.equal(r.axes.length,0,priority);
  }
});
test('les pistes citent seulement des situations déclarées et restent limitées à trois',()=>{
  const a={...base(),pains:['lookup','waiting','reentry','ownership','versions','stale']};
  const r=e.diagnose(c,a);
  assert.equal(r.axes.length,3);assert.equal(r.axisCount,7);assert.equal(r.axes[0].id,'availability');
  for(const axis of r.axes){assert.ok(axis.evidence.length);assert.ok(axis.evidence.every(x=>x.question&&x.answer));}
  assert.deepEqual(e.diagnose(c,a),r);
});
test('les points d’appui sont justifiés par les réponses, sans flatterie automatique',()=>{
  const r=e.diagnose(c,{...base(),rhythm:'live',case:'available',pains:['none']});
  assert.equal(r.strengths.length,3);assert.ok(r.strengths.every(x=>x.source));
  const unknown=e.diagnose(c,{...base(),case:'person',rhythm:'unknown'});
  assert.equal(unknown.strengths.length,0);
});
test('préparer une déclaration tardivement ne prouve pas une dépendance à une personne',()=>{
  const r=e.diagnose(c,{...base(),team:1,flow:'self',activities:['management'],priority:'regulatory',pains:['none'],case:'rebuild'});
  assert.deepEqual(r.axes.map(x=>x.id),['preparation']);
  assert.doesNotMatch(r.axes[0].title+r.axes[0].action+r.axes[0].gain,/seule personne|dépendan|attendre/);
  const stock=e.diagnose(c,{...base(),pains:['none'],case:'uncertain'});
  assert.deepEqual(stock.axes.map(x=>x.id),['availability']);
});
test('la priorité dépend des activités et la répartition disponible de l’effectif',()=>{
  assert.equal(e.answerValid(c,{...base(),activities:['vines'],priority:'commercial'},'priority'),false);
  assert.equal(e.question(c,{...base(),team:1},'flow').answers.some(o=>o.id==='relay'),false);
  assert.equal(e.question(c,{...base(),priority:'economy'},'case').title,c.cases.economy.title);
});
test('entrées non concernées, incomplètes, doublons et valeurs étrangères sont traitées explicitement',()=>{
  assert.throws(()=>e.diagnose(c,{}));assert.throws(()=>e.diagnose(c,{...base(),team:0}));
  assert.throws(()=>e.diagnose(c,{...base(),team:2.5}));assert.throws(()=>e.diagnose(c,{...base(),unexpected:'x'}));
  assert.throws(()=>e.diagnose(c,{...base(),pains:['none','lookup']}));
  assert.throws(()=>e.diagnose(c,{...base(),tools:['paper','paper']}));
  assert.throws(()=>e.diagnose(c,{...base(),roles:'x'.repeat(81)}));
  assert.throws(()=>e.diagnose({...c,enabled:false},base()));
});
test('cas métier et combinaisons de difficultés : aucune piste sans preuve, partage complet sous 1900 caractères',()=>{
  const ids=c.questions.find(q=>q.id==='pains').answers.map(x=>x.id).filter(x=>x!=='none');let cases=0;
  for(const priority of Object.keys(c.focus))for(const cas of c.cases[priority].answers)for(let mask=0;mask<64;mask++) {
    const pains=ids.filter((_,i)=>mask&(1<<i));
    const a={...base(),priority,case:cas.id,pains:pains.length?pains:['none'],roles:'R'.repeat(80),toolDetail:'T'.repeat(80),tools:['paper','software','messages','spreadsheet']};
    const r=e.diagnose(c,a);assert.ok(r.axes.length<=3);
    for(const axis of r.axes)assert.ok(a.pains.includes(axis.id)||cas.issue===axis.id);
    const text=e.shareText(c,a,r);assert.ok(text.length<=1900);assert.ok(text.includes(a.roles)&&text.includes(a.toolDetail)&&text.includes(cas.label));
    cases++;
  }
  assert.equal(cases,2560);
});
test('le compte rendu expose contexte, actions, bénéfices, limites et les huit réponses',()=>{
  const r=e.diagnose(c,base());
  assert.match(r.intro,/3 personnes/);assert.equal(r.answers.length,8);
  assert.ok(r.axes.every(x=>x.action&&x.gain&&x.test&&x.evidence.length));
  assert.ok(r.focus.benefits.length&&r.focus.boundary&&r.focus.product&&r.after&&r.before);
  assert.equal(r.focus.href,'stocks-tracabilite.html');
  assert.ok(r.plan.length&&r.plan.every(x=>x.action&&x.check));
});

test('correspondances et liens internes vérifiés, injection de destinations rejetée',()=>{
  for(const f of Object.values(c.focus)){assert.ok(e.safeLink(f.href));assert.ok(fs.existsSync(path.join(__dirname,'..',f.href)));}
  for(const href of ['javascript:alert(1)','//example.org','../contact.html','https://example.org'])assert.equal(e.safeLink(href),false);
  assert.throws(()=>e.validate({...c,focus:{...c.focus,stocks:{...c.focus.stocks,href:'javascript:alert(1)'}}}));
});
test('mesure : aucun détail de réponse, consentement et retrait respectés',()=>{
  const local=new Map(),session=new Map();
  const storage=m=>({getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)});
  const ctx={window:{MonChaiDiagnostic:e},localStorage:storage(local),sessionStorage:storage(session),Date};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../assets/js/autodiagnostic-shared.js'),'utf8'),ctx);
  const p=ctx.window.MonChaiDiagnosticPrivacy;p.measure(c,'demarre');assert.equal(ctx.window.dataLayer,undefined);
  ctx.window.monchaiConsent={audience:true};p.measure(c,'progression',{question:4,team:3,roles:'équipe',answer:'sensible',destination:'stocks-tracabilite.html'});
  assert.deepEqual(Object.keys(ctx.window.dataLayer[0]).sort(),['diagnostic_destination','diagnostic_question','diagnostic_variante','diagnostic_version','event']);
  ctx.window.monchaiConsent.audience=false;p.measure(c,'termine');assert.equal(ctx.window.dataLayer.length,1);
  assert.equal(local.size,0);assert.equal(session.size,0);p.sessionRemember('closed',30);assert.equal(p.remembered('closed'),true);
  p.forget();assert.equal(session.size,0);
});
test('transfert volontaire : durée limitée, pas de données en URL et récupération après indisponibilité',()=>{
  const memory=new Map();let now=1000;
  let callback;
  const ctx={module:{exports:{}},sessionStorage:{setItem:(k,v)=>memory.set(k,v),getItem:k=>memory.get(k),removeItem:k=>memory.delete(k)},Date:{now:()=>now},URLSearchParams,setTimeout:f=>{callback=f;return 1;},clearTimeout:()=>{}};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../assets/js/autodiagnostic-partage.js'),'utf8'),ctx);
  const p=ctx.module.exports;assert.equal(memory.size,0);assert.equal(p.prepare('Mon bilan relu'),true);assert.equal(p.read(),'Mon bilan relu');
  now+=p.TTL;callback();assert.equal(memory.size,0);assert.equal(p.read(),null);
  assert.equal(p.prepare('x'.repeat(1901)),false);ctx.sessionStorage.setItem=()=>{throw new Error('blocked');};
  assert.equal(p.prepare('Bilan'),false);
});
test('les parcours sensibles et les langues étrangères restent exclus de l’invitation',()=>{
  for(const p of ['contact.html','autodiagnostic.html','essai-gratuit.html','connexion.html','inscription.html','politique-confidentialite.html','concours/','demonstration/index.html'])assert.equal(e.eligible(p,'fr'),false,p);
  for(const p of ['','/','index.html','tarifs.html'])assert.equal(e.eligible(p,'fr'),true,p);
  assert.equal(e.eligible('index.html','en'),false);
});
