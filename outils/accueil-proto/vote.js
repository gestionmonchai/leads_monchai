'use strict';
(() => {
  const M = globalThis.MonChai;
  const $ = id => document.getElementById(id);
  const esc = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const source = 'https://www.senat.fr/rap/r25-096/r25-09613.html';
  const questions = [
    {id:'douane',category:'Les démarches',title:'Les informations douanières en France sont faciles à trouver et à comprendre.',context:'86 déclarations potentielles et 54 portails étaient recensés pour la filière. Ce décompte est cité par le Sénat en 2025.',source,sourceLabel:'Le constat du Sénat ↗',provocation:70,agree:{},disagree:{drm:3,stocks:1}},
    {id:'ressaisie',category:'Les outils',title:'Saisir trois fois le même mouvement, ça fait partie du métier.',context:'Un transfert en cave peut alimenter plusieurs suivis. Comment cette information circule-t-elle dans votre domaine ?',provocation:80,agree:{centraliser:1},disagree:{centraliser:3,drm:1},},
    {id:'terrain',category:'Le terrain',title:'Une opération de cave devrait pouvoir se noter au pied de la cuve.',context:'Dans Mon Chai Notes sur Android, une saisie peut se préparer à la voix ou au clavier, puis se relire avant envoi.',source:'https://monchai.fr/monchainotes.html',sourceLabel:'Découvrir Mon Chai Notes ↗',agree:{cave:3,parcelles:1},disagree:{}},
    {id:'clients',category:'Les ventes',title:'Avant de confirmer une commande, je devrais voir le stock vraiment disponible.',context:'Les bouteilles présentes au caveau et celles déjà réservées racontent deux choses différentes.',agree:{facturation:3,stocks:2},disagree:{}},
    {id:'budget',category:'Le budget',title:'Empiler des abonnements, c’est le prix à payer pour bien gérer un domaine.',context:'Le tarif publié de Mon Chai est de 59 € HT par mois, ou 590 € HT par an, pour deux utilisateurs inclus.',source:'https://monchai.fr/tarifs.html',sourceLabel:'Consulter les conditions ↗',provocation:75,agree:{},disagree:{migration:2,centraliser:1}},
    {id:'temps',category:'Votre domaine en chiffres',type:'time',title:'L’administratif prend combien de place dans votre semaine ?',context:'Votre estimation sert uniquement à mettre votre quotidien en perspective. Elle ne prédit pas le temps que vous pourriez économiser.',options:[['1','Moins de 2 h'],['3','De 2 à 4 h'],['6','De 4 à 8 h'],['10','Plus de 8 h']]},
    {id:'outils',category:'Votre domaine en chiffres',type:'tools',title:'Et pour gérer tout ça, combien d’outils utilisez-vous ?',context:'Comptez vos tableurs, logiciels et carnets utilisés pour suivre la vigne, la cave, les stocks et les ventes.',options:[['1','Un seul'],['3','2 à 3 outils'],['5','4 à 6 outils'],['8','7 outils ou plus']]},
    {id:'ensemble',category:'Le domaine, enfin réuni',title:'Je préfère saisir mes opérations dans un seul outil et retrouver mes registres à partir de ces saisies.',context:'L’objectif de Mon Chai est de relier vos opérations, vos registres et la préparation de votre DRM. Vous gardez la main sur les vérifications et les validations.',agree:{centraliser:3,drm:1},disagree:{}}
  ];
  const key = 'monchai.vote.domaine.v1';
  function load() {
    try {const saved=JSON.parse(sessionStorage.getItem(key)); return saved&&typeof saved==='object'?saved:{};} catch {return {};}
  }
  const stored=load();
  const answers={};
  for (const q of questions) {
    const value=stored.answers?.[q.id];
    if(value===null || !q.type && Number.isFinite(value)&&value>=0&&value<=100 || q.type&&q.options.some(o=>o[0]===value)) answers[q.id]=value;
  }
  let position=Number.isInteger(stored.position)?Math.min(questions.length-1,Math.max(0,stored.position)):0;
  let screen=['journey','report'].includes(stored.screen)?stored.screen:'intro';
  let range=50, touched=false, editing=false, pointer=null;
  function save() {try {sessionStorage.setItem(key,JSON.stringify({answers,position,screen}));} catch {}}
  function show(next) {
    screen=next;
    for(const id of ['intro','journey','report'])$(id).hidden=id!==next;
    save();
  }
  function focusQuestion() {$('question-title').focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});}
  function render() {
    show('journey');
    const q=questions[position], existing=answers[q.id];
    touched=false;range=Number.isFinite(existing)?existing:50;
    $('counter').textContent=(position+1)+' / '+questions.length;
    $('progress').style.width=((position+1)/questions.length*100)+'%';
    $('category').textContent=q.category;$('context').textContent=q.context;
    $('source').hidden=!q.source;if(q.source){$('source').href=q.source;$('source').textContent=q.sourceLabel;}
    $('question-title').textContent=q.title;
    $('kind').textContent=q.type?'Votre quotidien':'Prenez position';
    $('question-hint').textContent=q.type?'Choisissez votre estimation, ou passez cette question.':'Vous êtes d’accord ? Pas d’accord ? À vous de trancher.';
    $('feedback').textContent='';
    if(q.type) {
      $('response-area').innerHTML='<div class="numeric-choices">'+q.options.map(([value,label])=>'<button type="button" data-value="'+value+'">'+esc(label)+'</button>').join('')+'</div>';
    } else {
      const prov=q.provocation?'<div class="provocation"><p>Position provocatrice · fictive</p><strong>'+q.provocation+' % d’accord. Vraiment ?</strong><p>Une opinion de départ à contredire. À vous de voter.</p></div>':'';
      $('response-area').innerHTML=prov+'<div class="slider-head"><label for="agreement">Votre degré d’accord</label><output for="agreement" id="agreement-value">'+range+' %</output></div><input id="agreement" type="range" min="0" max="100" step="5" value="'+range+'"><div class="scale"><span>Pas du tout d’accord</span><span>Tout à fait d’accord</span></div><div class="vote-buttons"><button type="button" class="vote-button" data-value="0">← Pas d’accord</button><button type="button" class="vote-button positive" data-value="100">D’accord →</button></div><button type="button" id="validate-range" class="button wine range-validate" hidden>Valider mon avis et continuer →</button><p class="vote-help">Vous pouvez aussi glisser la carte ou utiliser les flèches du clavier.</p>';
    }
    $('later').textContent=editing?'Conserver mon choix →':'Passer →';
    $('card').style.transform='';focusQuestion();
  }
  function vote(value) {
    answers[questions[position].id]=value;
    if(editing){editing=false;report();return;}
    if(position===questions.length-1){report();return;}
    position++;render();
  }
  function selectedLabel(q) {
    const a=answers[q.id];
    if(a===undefined||a===null)return 'Question passée';
    return q.type?q.options.find(o=>o[0]===a)[1]:a+' % d’accord';
  }
  function recommendations() {
    const scores={},reasons={};
    function add(id,points,label) {
      if(points<=0)return;
      scores[id]=(scores[id]||0)+points;
      (reasons[id]??=[]).push(label);
    }
    for(const q of questions) {
      const a=answers[q.id];
      if(q.type||!Number.isFinite(a))continue;
      for(const [id,n] of Object.entries(q.agree))add(id,n*a/100,'Votre avis sur '+q.category.toLowerCase());
      for(const [id,n] of Object.entries(q.disagree))add(id,n*(100-a)/100,'Votre avis sur '+q.category.toLowerCase());
    }
    if(Number(answers.outils)>=3)add('centraliser',2,'Vos outils répartis entre plusieurs supports');
    if(Number(answers.temps)>=3)add('drm',1,'La place de l’administratif dans votre semaine');
    const needs=Object.keys(scores).sort((a,b)=>scores[b]-scores[a] || M.questions[0].options.findIndex(o=>o.id===a)-M.questions[0].options.findIndex(o=>o.id===b)).slice(0,3);
    return {needs,reasons};
  }
  function report() {
    show('report');
    const {needs,reasons}=recommendations();
    const composed=M.engine.compose({besoins:needs});
    const ids=needs.length?[...new Set(needs.map(id=>M.primary[id]))]:composed.detailed;
    const count=Object.values(answers).filter(v=>v!==null).length;
    const time=answers.temps,tools=answers.outils;
    const labels={ '1':'Moins de 2 h','3':'2 à 4 h','6':'4 à 8 h','10':'Plus de 8 h' };
    const toolLabels={'1':'1 outil','3':'2 à 3','5':'4 à 6','8':'7 ou plus'};
    const intro=needs.length?'Votre domaine, moins dispersé.':'Un premier regard sur votre domaine.';
    const annual=time==='3'?'104 à 208':time==='6'?'208 à 416':time==='10'?'Plus de 416':time==='1'?'Moins de 104':null;
    const cards=ids.map((id,i)=>{
      const f=M.features[id],need=needs[i],why=need?reasons[need]?.[0]:'Un aperçu du logiciel complet';
      return '<article class="recommendation"><span class="eyebrow">'+esc(f.category)+'</span><h3>'+esc(f.benefit)+'</h3><p>'+esc(f.description)+'</p><p class="why">'+esc(why)+'.</p><a href="https://monchai.fr/'+f.page+'.html" target="_blank" rel="noopener noreferrer">'+esc(f.cta)+' ↗</a></article>';
    }).join('');
    const details=questions.map((q,i)=>'<div class="answer-row"><span>'+esc(q.title)+'</span><button type="button" data-edit="'+i+'">'+esc(selectedLabel(q))+'</button></div>').join('');
    const url='/accueil-proto.html'+(needs.length?'?interets='+needs.join(','):'');
    $('report').innerHTML='<div class="report-head"><p class="eyebrow">Votre compte rendu Mon Chai · '+count+' réponse'+(count>1?'s':'')+' sur 8</p><h1 id="report-title" tabindex="-1">'+intro+'</h1><p class="lead">'+(needs.length?'Vos réponses font ressortir les sujets ci-dessous. Voici par où commencer dans Mon Chai.':'Vous avez peu exprimé de priorités. Parcourez les grandes fonctions, ou complétez vos réponses pour préciser cette sélection.')+'</p></div><div class="report-stats"><div><strong>'+esc(labels[time]||'À préciser')+'</strong><p>d’administratif par semaine, selon votre estimation.</p></div><div><strong>'+esc(toolLabels[tools]||'À préciser')+'</strong><p>outils ou supports dans votre organisation.</p></div><div><strong>'+needs.length+'</strong><p>priorité'+(needs.length>1?'s':'')+' ressortant de vos réponses.</p></div></div>'+(annual?'<p class="report-foot">Sur 52 semaines au même rythme, votre estimation représente '+annual+' heures par an consacrées à l’administratif. Ce calcul indicatif ne mesure aucun gain de temps avec le logiciel.</p><br>':'')+'<div class="recommendations">'+cards+'</div><div class="report-invite"><div><h2>Vos saisies. Un domaine qui se relie.</h2><p>Vous notez vos opérations. Mon Chai les relie aux suivis de cave, aux mouvements, au registre phytosanitaire et à la préparation de votre DRM. Vous relisez et validez les informations qui vous engagent.</p></div><a class="button" href="'+url+'">Voir Mon Chai pour mon domaine ↗</a></div><div class="report-actions"><a class="button wine" href="https://calendar.app.google/bJGuZudhQ7q9ka3T9" target="_blank" rel="noopener noreferrer">En parler avec l’équipe ↗</a><button type="button" class="text-button" id="download">Télécharger mon compte rendu ↓</button><button type="button" class="text-button" id="restart">Reprendre mes réponses →</button></div><details class="answers"><summary>Relire et modifier mes réponses</summary>'+details+'</details><p class="report-foot">Ce compte rendu est une orientation commerciale calculée à partir de vos réponses, conservées dans cet onglet. Il ne constitue pas un diagnostic réglementaire. Les pourcentages provocateurs du parcours sont des opinions fictives. Les votes ne sont pas agrégés entre visiteurs.</p>';
    $('report-title').focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});
  }
  $('start').addEventListener('click',()=>render());
  $('back').addEventListener('click',()=>{editing=false;if(position===0){show('intro');$('start').focus();}else{position--;render();}});
  $('later').addEventListener('click',()=>{if(editing){editing=false;report();}else vote(null);});
  $('partial').addEventListener('click',()=>report());
  $('response-area').addEventListener('click',event=>{
    const button=event.target.closest('[data-value]');
    if(button)vote(questions[position].type?button.dataset.value:Number(button.dataset.value));
    if(event.target.id==='validate-range'&&touched)vote(range);
  });
  $('response-area').addEventListener('input',event=>{
    if(event.target.id!=='agreement')return;
    range=Number(event.target.value);touched=true;
    $('agreement-value').textContent=range+' %';$('validate-range').hidden=false;
  });
  document.addEventListener('keydown',event=>{
    if(screen!=='journey'||questions[position].type||event.altKey||event.ctrlKey||event.metaKey||event.target.closest('input,button,a'))return;
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();vote(event.key==='ArrowLeft'?0:100);}
  });
  $('card').addEventListener('pointerdown',event=>{
    if(event.target.closest('button,input,a')||questions[position].type||event.button!==0)return;
    pointer={x:event.clientX,y:event.clientY,id:event.pointerId};$('card').setPointerCapture(event.pointerId);
  });
  $('card').addEventListener('pointermove',event=>{
    if(!pointer)return;
    const dx=event.clientX-pointer.x,dy=event.clientY-pointer.y;
    if(Math.abs(dx)>Math.abs(dy)&&!matchMedia('(prefers-reduced-motion: reduce)').matches)$('card').style.transform='translateX('+Math.max(-45,Math.min(45,dx*.25))+'px) rotate('+Math.max(-3,Math.min(3,dx/50))+'deg)';
  });
  function release(event){
    if(!pointer)return;
    const dx=event.clientX-pointer.x,dy=event.clientY-pointer.y;pointer=null;$('card').style.transform='';
    if(event.type==='pointerup'&&Math.abs(dx)>90&&Math.abs(dx)>Math.abs(dy)*1.5)vote(dx>0?100:0);
  }
  $('card').addEventListener('pointerup',release);$('card').addEventListener('pointercancel',release);
  $('report').addEventListener('click',event=>{
    const edit=event.target.closest('[data-edit]');
    if(edit){position=Number(edit.dataset.edit);editing=true;render();}
    if(event.target.id==='restart'){position=0;editing=false;render();}
    if(event.target.id==='download'){
      const {needs}=recommendations();
      const text='Mon Chai · Votre compte rendu\n\n'+questions.map(q=>q.title+'\n'+selectedLabel(q)).join('\n\n')+'\n\nVos priorités\n'+needs.map(id=>M.engine.labels[id]).join('\n')+'\n\nDécouvrez Mon Chai\nhttps://monchai.fr/accueil-proto.html?interets='+needs.join(',')+'\n\nPourcentages provocateurs fictifs. Compte rendu indicatif fondé sur vos réponses.';
      const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
      const link=document.createElement('a');link.href=url;link.download='mon-chai-mon-compte-rendu.txt';link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
    }
  });
  if(screen==='journey')render();else if(screen==='report')report();else show('intro');
})();
