/* Bilan déclaratif : règles de contexte explicites, sans note ni appel réseau. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MonChaiDiagnostic = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const IDS = ['team','activities','priority','flow','tools','rhythm','pains','case'];
  const NOTES = ['roles','toolDetail'];
  function safeLink(value) {
    return typeof value === 'string' && /^[a-z0-9-]+\.html(?:\?[a-z0-9=&-]+)?(?:#[a-z0-9-]+)?$/.test(value);
  }
  function eligible(path, lang) {
    return lang === 'fr' && (path === '' || path === '/' || /^\/?[a-z0-9-]+\.html$/.test(path) &&
      !/\b(?:autodiagnostic|contact|essai-gratuit|connexion|inscription|login|register|cgu|mentions-legales|politique-confidentialite|monchainotes)\.html$/.test(path));
  }
  function validate(c) {
    if (!c || typeof c.enabled !== 'boolean') throw new Error('Configuration absente');
    if (!c.enabled) return c;
    if (!c.version || !Array.isArray(c.questions) || c.questions.map(q=>q.id).join() !== IDS.join() || !c.focus || !c.cases || !c.issues) throw new Error('Parcours incomplet');
    const p = c.popup;
    if (!p || typeof p.enabled !== 'boolean' || !Number.isFinite(p.delayMs) || p.delayMs < 1000 ||
        !Number.isFinite(p.minScrollMs) || p.minScrollMs < 1000 || !Number.isFinite(p.scrollRatio) || p.scrollRatio <= 0 || p.scrollRatio > 1 ||
        !Number.isFinite(p.rememberDays) || p.rememberDays <= 0 || p.rememberDays > 366 || !p.title || !p.subtitle || !p.cta || !p.variant) throw new Error('Invitation invalide');
    for (const q of c.questions) {
      if (!q.title || !['number','multi','single','priority','case'].includes(q.kind)) throw new Error('Question invalide');
      if (!Array.isArray(q.answers) && q.kind !== 'number') throw new Error('Choix absents');
      if (q.kind === 'number' && (!Number.isInteger(q.min) || !Number.isInteger(q.max) || q.min < 1 || q.max < q.min)) throw new Error('Effectif invalide');
      if (q.answers && new Set(q.answers.map(a=>a.id)).size !== q.answers.length) throw new Error('Choix en double');
    }
    for (const [id,f] of Object.entries(c.focus)) {
      const cas = c.cases[id];
      if (!f.label || !f.product || !f.example || !f.starter || !safeLink(f.href) || !cas || !cas.title || !Array.isArray(cas.answers) || !cas.answers.length) throw new Error('Cas métier invalide');
      for (const a of cas.answers) if (!a.id || !a.label || (a.issue && !c.issues[a.issue])) throw new Error('Constat invalide');
    }
    for (const r of Object.values(c.issues)) if (!r.title || !r.finding || !r.action || !r.gain || !r.test) throw new Error('Recommandation incomplète');
    return c;
  }
  function question(c, a, id) {
    const q = c.questions.find(q=>q.id===id);
    if (!q) throw new Error('Question inconnue');
    if (q.kind === 'case') return {...q, ...c.cases[a.priority || 'none']};
    if (q.kind === 'priority') return {...q, answers:q.answers.filter(o=>!o.requires || (a.activities || []).includes(o.requires))};
    if (id === 'flow' && a.team === 1) return {...q, answers:q.answers.filter(o=>!['relay','distributed','delegate'].includes(o.id))};
    return q;
  }
  function answerValid(c, a, id) {
    const q = question(c,a,id), v = a[id];
    if (q.kind === 'number') return Number.isInteger(v) && v >= q.min && v <= q.max;
    if (q.kind === 'case' && !answerValid(c,a,'priority')) return false;
    if (q.kind === 'multi') return Array.isArray(v) && v.length > 0 && new Set(v).size === v.length &&
      v.every(value=>q.answers.some(o=>o.id===value)) && !(q.exclusive && v.includes(q.exclusive) && v.length > 1);
    return typeof v === 'string' && q.answers.some(o=>o.id===v);
  }
  function selected(c,a,id) {
    const q=question(c,a,id), values=Array.isArray(a[id])?a[id]:[a[id]];
    return (q.answers || []).filter(o=>values.includes(o.id));
  }
  function labels(c,a,id) { return selected(c,a,id).map(o=>o.label); }
  function diagnose(c,a) {
    validate(c);
    if (!c.enabled) throw new Error('Expérience désactivée');
    if (!a || Object.keys(a).some(k=>!IDS.includes(k) && !NOTES.includes(k)) || IDS.some(id=>!answerValid(c,a,id))) throw new Error('Réponses incomplètes ou inconnues');
    for (const k of NOTES) if (a[k] !== undefined && (typeof a[k] !== 'string' || a[k].length > 80 || /[\u0000-\u0008]/.test(a[k]))) throw new Error('Précision invalide');
    const focus=c.focus[a.priority], flow=selected(c,a,'flow')[0], cas=selected(c,a,'case')[0];
    const pains=(a.pains || []).filter(id=>id!=='none');
    const axisIds=[...new Set([...(cas.issue?[cas.issue]:[]),...pains])];
    const axes=axisIds.slice(0,3).map(id=>{
      const rule=c.issues[id], evidence=[];
      if (pains.includes(id)) evidence.push({question:question(c,a,'pains').title,answer:labels(c,{...a,pains:[id]},'pains')[0]});
      if (cas.issue===id) evidence.push({question:question(c,a,'case').title,answer:cas.label});
      return {id,...rule,finding:cas.issue===id && cas.finding ? cas.finding : rule.finding,evidence};
    });
    const strengths=[];
    if (cas.strength) strengths.push({title:'Un repère déjà présent sur ce sujet',text:cas.strength,source:cas.label});
    if (a.rhythm==='live') strengths.push({title:'Une information accessible dès la saisie',text:'Vous indiquez que l’information est accessible dès qu’elle est saisie.',source:labels(c,a,'rhythm')[0]});
    if (!pains.length) strengths.push({title:'Aucun travail supplémentaire signalé',text:'Vous n’avez pas décrit de recherche, de reprise ou de rapprochement supplémentaire sur la période évoquée.',source:labels(c,a,'pains')[0]});
    let headline=axes.length?'Des repères plus simples à partager, sans refaire le travail.':'Votre organisation vous convient. Gardez ce qui la fait fonctionner.';
    if (axes.length && a.flow==='relay' && pains.some(id=>['waiting','reentry'].includes(id))) headline='Faire circuler l’information sans que tout repasse par vous.';
    else if (axes.some(x=>x.id==='costs')) headline='Un coût plus lisible commence par savoir ce qu’il contient.';
    else if (axes.some(x=>x.id==='ownership')) headline='Clarifier qui renseigne quoi, avant de changer d’outil.';
    else if (axes.length && a.priority==='stocks') headline='Confirmer le disponible avec les mêmes repères pour tous.';
    else if (axes.length && a.priority==='vines') headline='Retrouver l’histoire d’une parcelle, sans refaire l’enquête.';
    else if (axes.length && a.priority==='commercial') headline='Reprendre la relation client à partir de son histoire.';
    const team=a.team===1?'Vous êtes seul à participer régulièrement à la gestion.':a.team+' personnes participent régulièrement à la gestion.';
    const activities=labels(c,a,'activities');
    const intro=team+' Votre périmètre : '+activities.join(', ').toLocaleLowerCase('fr-FR')+'. Sur le sujet choisi, '+flow.context+'.';
    const before=flow.context[0].toUpperCase()+flow.context.slice(1)+'. Les supports indiqués sont : '+labels(c,a,'tools').join(', ').toLocaleLowerCase('fr-FR')+'.';
    return {headline,intro,team:a.team,activities,focusId:a.priority,focus,flow,tools:labels(c,a,'tools'),toolDetail:(a.toolDetail || '').trim(),roles:(a.roles || '').trim(),rhythm:labels(c,a,'rhythm')[0],pains:labels(c,a,'pains'),caseAnswer:cas.label,caseConcerned:cas.id!=='na',axes,axisCount:axisIds.length,strengths,before,after:focus.example+' '+(flow.proposal || ''),
      plan:axes.length?axes.map(x=>({title:x.title,action:x.action,check:x.test})):[{title:'Préserver un suivi qui fonctionne',action:focus.starter,check:'Une autre personne pourrait-elle reprendre ce suivi avec les mêmes repères ?'}],
      answers:IDS.map(id=>({title:question(c,a,id).title,answer:id==='team'?String(a.team)+' personne(s)':labels(c,a,id).join(' ; ')}))};
  }
  function shareText(c,a,r=diagnose(c,a)) {
    const rows=['Bonjour, je souhaite échanger sur ce bilan d’organisation.','', 'Équipe : '+a.team+' personne(s).','Activités : '+r.activities.join(', ')+'.','Priorité : '+r.focus.label+'.', 'Saisie : '+labels(c,a,'flow')[0], ...(r.roles?['Rôles précisés : '+r.roles]:[]), 'Supports : '+r.tools.join(', ')+'.',...(r.toolDetail?['Outils précisés : '+r.toolDetail]:[]), 'Rythme : '+r.rhythm, 'Situations vécues : '+r.pains.join(' ; '), 'Cas métier : '+r.caseAnswer,'', 'Pistes proposées : '+(r.axes.length?r.axes.map(x=>x.title).join(' ; '):'préserver les repères qui fonctionnent')+'.'];
    const text=rows.join('\n');
    if (text.length>1900) throw new Error('La synthèse dépasse le formulaire de contact');
    return text;
  }
  function fullText(c,a,r=diagnose(c,a)) {
    const lines=['MON CHAI · VOTRE BILAN D’ORGANISATION','',r.headline,r.intro,'','VOTRE FONCTIONNEMENT',r.before,'Rythme : '+r.rhythm,...(r.roles?['Rôles précisés : '+r.roles]:[]),...(r.toolDetail?['Outils précisés : '+r.toolDetail]:[]),'','LES REPÈRES DÉJÀ PRÉSENTS',...r.strengths.map(s=>s.title+' : '+s.text),'','VOS PISTES'];
    if (!r.axes.length) lines.push('Aucune difficulté particulière n’est mise en évidence sur les sujets que vous avez renseignés.');
    r.axes.forEach(x=>lines.push('',x.title,x.finding,...x.evidence.map(e=>'Votre réponse : '+e.answer),'À essayer : '+x.action,'Ce que cela peut apporter : '+x.gain,'Pour vérifier : '+x.test));
    lines.push('','CE QUE MON CHAI PEUT CHANGER SUR VOTRE SUJET',r.focus.product,r.after,...r.focus.benefits,r.focus.boundary,'https://monchai.fr/'+r.focus.href,'','POUR COMMENCER',...r.plan.map((p,i)=>(i+1)+'. '+p.action),'','VOS RÉPONSES',...r.answers.map(x=>x.title+'\n'+x.answer),'','Bilan déclaratif fondé sur vos réponses, sans comparaison sectorielle ni promesse de gain chiffré. Ce n’est pas un audit professionnel.');
    return lines.join('\n');
  }
  return {validate,question,answerValid,selected,labels,diagnose,shareText,fullText,safeLink,eligible,IDS};
}));
