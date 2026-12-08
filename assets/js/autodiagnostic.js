(function () {
  'use strict';
  const app=document.getElementById('mc-diagnostic-app'), engine=window.MonChaiDiagnostic, privacy=window.MonChaiDiagnosticPrivacy;
  let config,answers={},validated=new Set(),index=0,started=false,completed=false,abandoned=false,observer;
  function node(tag,text,cls) {
    const e=document.createElement(tag); if (text) e.textContent=text; if (cls) e.className='mc-diagnostic-'+cls; return e;
  }
  function button(text,action,secondary=false) {
    const b=node('button',text,'button'+(secondary?' mc-diagnostic-button--secondary':''));
    b.type='button'; b.addEventListener('click',action); return b;
  }
  function reset(state) {
    if (observer) observer.disconnect();
    app.replaceChildren(); app.dataset.state=state; app.setAttribute('aria-busy','false');
  }
  function focus(e) { e.tabIndex=-1; e.focus({preventScroll:true}); app.scrollIntoView({block:'start',behavior:'instant'}); }
  function link(label,href,event,main=false) {
    const a=node('a',label,main?'button':'text-link'); a.href=href;
    a.addEventListener('click',()=>privacy.measure(config,event,{destination:href})); return a;
  }
  function list(texts,cls='list') { const ul=node('ul',null,cls); texts.forEach(t=>ul.append(node('li',t))); return ul; }
  function photo(cls='photo') {
    const figure=node('figure',null,cls), img=node('img'); img.src='assets/img/vignes_2.webp'; img.alt=''; img.width=760; img.height=620;
    figure.append(img); return figure;
  }
  function intro() {
    reset('intro');
    const hero=node('div',null,'intro');
    const copy=node('div',null,'intro-copy');
    copy.append(node('p','Un regard sur votre organisation','eyebrow'));
    const title=node('h1','Votre domaine a ses habitudes.','intro-title'); title.append(node('em','Faisons le point.'));
    copy.append(title,node('p','Votre équipe, vos outils, vos façons de faire : un bilan qui part de votre quotidien, pour choisir ce que vous souhaitez simplifier.','lead'));
    const facts=node('p','8 questions · Gratuit · Sans inscription','intro-facts'); copy.append(facts);
    const actions=node('div',null,'actions');
    actions.append(button('Faire le point sur mon domaine',()=>{
      answers={}; validated=new Set(); index=0; started=true; completed=false; abandoned=false;
      privacy.measure(config,'demarre'); renderQuestion();
    }));
    copy.append(actions,node('p','Vos réponses restent dans cet onglet. Le partage avec Mon Chai sera votre choix.','quiet'));
    const visual=photo('intro-photo');
    const note=node('div',null,'photo-note'); note.append(node('span','Le bon point de départ'),node('strong','Comment travaillez-vous, vous ?'));
    visual.append(note); hero.append(copy,visual); app.append(hero);
    const promise=node('div',null,'promise');
    [['Votre fonctionnement','Qui note, qui reprend, où les informations circulent.'],
     ['Vos pistes concrètes','Des premières actions adaptées aux situations que vous avez vécues.'],
     ['L’apport de Mon Chai','Un exemple métier et ce que le logiciel peut réellement changer.']].forEach(([h,t])=>{
       const item=node('div'); item.append(node('h2',h),node('p',t)); promise.append(item);
     });
    app.append(promise);
  }
  function progress(side) {
    const counter=node('p',(index+1)+' / 8','step-count'), bar=node('progress'); bar.max=8; bar.value=validated.size;
    bar.setAttribute('aria-label','Réponses validées');
    side.append(node('p','Votre domaine, au quotidien','eyebrow'),counter,bar);
    const steps=['Votre équipe','Vos activités','Votre priorité','Qui saisit quoi','Vos supports','Le rythme','Les situations vécues','Un cas concret'];
    const ol=node('ol',null,'steps');
    steps.forEach((text,i)=>{const li=node('li',text); if(i===index)li.setAttribute('aria-current','step'); if(validated.has(engine.IDS[i]))li.dataset.complete='true'; ol.append(li);});
    side.append(ol);
    if (answers.team) side.append(node('p',answers.team===1?'Vous travaillez seul.':answers.team+' personnes participent à la gestion.','context'));
    if (answers.priority && config.focus[answers.priority]) side.append(node('p','Votre sujet : '+config.focus[answers.priority].title.toLocaleLowerCase('fr-FR')+'.','context'));
    return {bar,counter};
  }
  function renderQuestion(notice='') {
    reset('question');
    const q=engine.question(config,answers,engine.IDS[index]), layout=node('div',null,'question-layout'), side=node('aside',null,'sidebar');
    const {bar}=progress(side), panel=node('section',null,'question-panel');
    panel.append(node('p','Question '+(index+1)+' sur 8','eyebrow'));
    const title=node('h1',q.title,'question-title'); panel.append(title);
    if (q.help) panel.append(node('p',q.help,'help'));
    if (notice) { const status=node('p',notice,'notice');status.setAttribute('role','status');panel.append(status); }
    const group=node('fieldset',null,'question'); group.append(node('legend','Votre réponse','sr-only'));
    const error=node('p',null,'error'); error.setAttribute('role','alert');
    const next=button(index===7?'Découvrir mon bilan':'Continuer',()=>{
      if (!engine.answerValid(config,answers,q.id)) { error.textContent=q.kind==='number'?'Indiquez le nombre de personnes (de 1 à 2 000).':'Choisissez une réponse pour continuer.'; group.querySelector('input')?.focus(); return; }
      validated.add(q.id); privacy.measure(config,'progression',{question:index+1});
      if (index<7) { index++; renderQuestion(); }
      else { completed=true; privacy.measure(config,'termine'); results(); }
    });
    function update(value) {
      const previous=answers[q.id]; answers[q.id]=value; validated.delete(q.id); error.textContent='';
      let invalidated=false;
      if ((q.id==='priority' && previous && previous!==value) ||
          (q.id==='activities' && answers.priority && !engine.answerValid(config,answers,'priority'))) {
        const ids=q.id==='activities'?['priority','flow','tools','rhythm','pains','case']:['flow','tools','rhythm','pains','case'];
        ids.forEach(id=>{delete answers[id];validated.delete(id);}); delete answers.roles;delete answers.toolDetail;invalidated=true;
      }
      if(q.id==='team' && answers.flow && !engine.answerValid(config,answers,'flow')) {delete answers.flow;validated.delete('flow');}
      if(invalidated) error.textContent='La priorité ou le périmètre a changé : les réponses qui en dépendent seront à confirmer.';
      next.disabled=!engine.answerValid(config,answers,q.id);bar.value=validated.size;
    }
    if(q.kind==='number') {
      const label=node('label',null,'team-field'), input=node('input'); input.type='number'; input.inputMode='numeric';input.min=q.min;input.max=q.max;input.step=1;
      input.name=q.id;input.id='mc-diagnostic-team';input.placeholder='3'; if(answers.team)input.value=answers.team;
      const hidden=node('span','Nombre de personnes','sr-only');label.append(hidden,input,node('span','personne(s)'));
      input.addEventListener('input',()=>update(input.value===''?null:Number(input.value)));
      input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!next.disabled){e.preventDefault();next.click();}});
      group.append(label,node('p','Vous pourrez préciser les rôles dans la suite du parcours.','quiet'));
    } else {
      const choices=node('div',null,'choices'+(q.kind==='multi'?' mc-diagnostic-choices--multi':''));
      if(q.kind==='multi')panel.append(node('p','Plusieurs réponses possibles','multiple-label'));
      q.answers.forEach(o=>{
        const label=node('label',null,'choice'), input=node('input'), mark=node('span',null,'choice-mark');
        input.type=q.kind==='multi'?'checkbox':'radio';input.name=q.id;input.value=o.id;
        input.checked=Array.isArray(answers[q.id])?answers[q.id].includes(o.id):answers[q.id]===o.id;
        input.addEventListener('change',()=>{
          if(q.kind==='multi') {
            let values=[...choices.querySelectorAll('input:checked')].map(e=>e.value);
            if(q.exclusive && input.checked) {
              if(o.id===q.exclusive)values=[q.exclusive];else values=values.filter(v=>v!==q.exclusive);
              choices.querySelectorAll('input').forEach(e=>{e.checked=values.includes(e.value);});
            }
            update(values);
          } else update(o.id);
        });
        mark.setAttribute('aria-hidden','true');label.append(input,mark,node('span',o.label));choices.append(label);
      });
      group.append(choices);
    }
    if(q.id==='flow'||q.id==='tools') {
      const details=node('details',null,'optional'), isRole=q.id==='flow', key=isRole?'roles':'toolDetail';
      details.append(node('summary',isRole?'Préciser les rôles (facultatif)':'Préciser vos outils (facultatif)'));
      const label=node('label',isRole?'Des rôles, sans nommer les personnes':'Le nom de vos outils, si cela vous aide');
      const input=node('input');input.type='text';input.name=key;input.maxLength=80;input.value=answers[key]||'';
      input.placeholder=isRole?'Par exemple : responsable de cave, administration…':'Par exemple : un tableur de stocks, un carnet de cave…';
      input.addEventListener('input',()=>{answers[key]=input.value;});label.append(input);details.append(label);group.append(details);
    }
    next.disabled=!engine.answerValid(config,answers,q.id);
    const actions=node('div',null,'actions');actions.append(button(index?'Précédent':'Retour à la présentation',()=>{if(index){index--;renderQuestion();}else intro();},true),next);
    panel.append(group,error,actions);layout.append(side,panel);app.append(layout);focus(title);
  }
  function section(title,kicker) {
    const s=node('section',null,'result-section');if(kicker)s.append(node('p',kicker,'eyebrow'));s.append(node('h2',title));app.append(s);return s;
  }
  function sourceList(axis) {
    const details=node('details',null,'source');details.append(node('summary','Pourquoi cette piste ?'));
    axis.evidence.forEach(e=>{details.append(node('p',e.question),node('blockquote',e.answer));});return details;
  }
  function download(result) {
    const blob=new Blob(['\ufeff'+engine.fullText(config,answers,result)],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=url;a.download='mon-chai-bilan-organisation.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
    privacy.measure(config,'bilan_telecharge');
  }
  function openShare(result,trigger) {
    const dialog=node('dialog',null,'share-dialog');dialog.setAttribute('aria-labelledby','mc-diagnostic-share-title');
    const heading=node('h2','Partager ce bilan, à votre façon.');heading.id='mc-diagnostic-share-title';
    const close=button('Fermer',()=>{window.MonChaiDiagnosticShare.remove();dialog.close();},true);close.setAttribute('aria-label','Fermer le partage');
    const header=node('div',null,'share-header');header.append(heading,close);
    const label=node('label','Voici le message qui pourra être transmis à l’équipe Mon Chai. Vous pouvez le modifier.','share-label');
    const area=node('textarea');area.value=engine.shareText(config,answers,result);area.maxLength=1900;area.rows=11;label.append(area);
    const status=node('p',null,'share-status');status.setAttribute('role','status');
    const fallback=link('Ouvrir le formulaire pour y copier le texte','contact.html?objet=autre#formulaire','partage_formulaire');fallback.hidden=true;
    const actions=node('div',null,'actions');
    actions.append(button('Copier le texte',async()=>{
      try { await navigator.clipboard.writeText(area.value);status.textContent='Le texte est copié.'; }
      catch (_) { area.focus();area.select();status.textContent='Le texte est sélectionné. Vous pouvez le copier avec votre navigateur.'; }
    },true),button('Continuer vers le formulaire',()=>{
      if(!area.value.trim()){status.textContent='Gardez un message ou fermez cette fenêtre pour ne rien partager.';area.focus();return;}
      if(window.MonChaiDiagnosticShare.prepare(area.value)) {
        privacy.measure(config,'partage_formulaire',{destination:'contact.html?objet=autre&bilan=organisation#formulaire'});
        location.assign('contact.html?objet=autre&bilan=organisation#formulaire');
      } else {
        status.textContent='Le transfert temporaire est indisponible sur ce navigateur. Copiez le texte ci-dessus, puis ouvrez le formulaire.';fallback.hidden=false;
      }
    }));
    dialog.append(header,node('p','Le bilan est accessible même si vous ne partagez rien. En continuant, vous préparez un message dans notre formulaire de contact ; vous le relirez avec vos coordonnées avant de l’envoyer.','help'),label,
      node('p','Le transfert est disponible pendant 15 minutes, uniquement dans cet onglet. Le texte est retiré lors de son ajout au formulaire.','quiet'),status,actions,fallback);
    dialog.addEventListener('close',()=>{dialog.remove();if(trigger.isConnected)trigger.focus();});
    dialog.addEventListener('cancel',()=>window.MonChaiDiagnosticShare.remove());
    document.body.append(dialog);if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');
    privacy.measure(config,'partage_ouvert');
  }
  function results() {
    let r;try {r=engine.diagnose(config,answers);}catch(_){failure();return;}
    reset('results');
    const mast=node('div',null,'result-mast'), copy=node('div');
    copy.append(node('p','Votre bilan d’organisation','eyebrow'));
    const title=node('h1',r.headline,'result-title');copy.append(title,node('p',r.intro,'lead'));
    const actions=node('div',null,'actions');
    const share=button('Partager avec Mon Chai',()=>openShare(r,share),true);
    actions.append(button('Télécharger mon bilan',()=>download(r)),share);copy.append(actions);
    const side=node('div',null,'result-side');side.append(photo('result-photo'));
    if(r.focusId!=='none') {
      const preview=node('div',null,'benefit-preview');preview.append(node('p','Avec Mon Chai, à explorer','eyebrow'),list(r.focus.benefits));side.append(preview);
    }
    mast.append(copy,side);app.append(mast);
    const organisation=section('Votre fonctionnement, tel que vous le décrivez','Votre point de départ');
    const circuit=node('div',null,'circuit');
    [['À la source',r.flow.source],['Les supports',r.tools.join(' · ')],['Pour le suivi',r.flow.target]].forEach(([label,value])=>{
      const item=node('div');item.append(node('span',label),node('strong',value));circuit.append(item);
    });
    organisation.append(circuit,node('p','L’information devient accessible : '+r.rhythm,'rhythm'));
    if(r.roles)organisation.append(node('p','Les rôles que vous précisez : '+r.roles,'context'));
    if(r.toolDetail)organisation.append(node('p','Vos outils : '+r.toolDetail,'context'));
    if(r.strengths.length) {
      const strengths=section('Les repères sur lesquels vous pouvez vous appuyer');
      const grid=node('div',null,'strength-grid');r.strengths.forEach(s=>{const card=node('article',null,'strength');card.append(node('h3',s.title),node('p',s.text));grid.append(card);});strengths.append(grid);
    }
    const axes=section(r.axes.length?'Vos premières pistes de simplification':'Ce qui mérite d’être préservé','À partir de vos situations vécues');
    if(!r.axes.length) {
      axes.append(node('p','Vous n’avez pas décrit de difficulté particulière qui justifie un chantier sur les sujets renseignés. L’enjeu est de conserver vos repères et de pouvoir les transmettre quand l’organisation évolue.','section-intro'));
    } else {
      axes.append(node('p','Voici '+r.axes.length+' piste'+(r.axes.length>1?'s':'')+' pour commencer. Chacune part d’une situation que vous avez déclarée, pas du nombre de vos outils.','section-intro'));
      const grid=node('div',null,'recommendations');r.axes.forEach((x,i)=>{
        const card=node('article',null,'recommendation');
        card.append(node('p','Votre chantier '+(i+1),'eyebrow'),node('h3',x.title),node('p',x.finding,'finding'),
          node('p','Le premier essai, avec vos outils actuels','mini-title'),node('p',x.action),
          node('p','Ce que cela peut vous apporter','mini-title'),node('p',x.gain),sourceList(x));
        grid.append(card);
      });axes.append(grid);
      if(r.axisCount>r.axes.length)axes.append(node('p','D’autres situations ont été évoquées. Le bilan en retient trois pour garder un point de départ praticable.','quiet'));
    }
    if(r.focusId!=='none') {
      const product=section('Et concrètement, avec Mon Chai ?','Votre sujet : '+r.focus.title);
      product.id='mc-diagnostic-recommendations';
      product.append(node('p',r.focus.product,'section-intro'));
      const comparison=node('div',null,'comparison');
      const before=node('article',null,'before');before.append(node('p','Aujourd’hui, d’après vos réponses','eyebrow'),node('h3','Votre circuit actuel'),node('p',r.before));
      const after=node('article',null,'after');after.append(node('p','Un exemple à explorer dans Mon Chai','eyebrow'),node('h3',r.focus.title),node('p',r.after));
      comparison.append(before,after);product.append(comparison,node('p',r.focus.boundary,'boundary'),
        link(r.focus.link,r.focus.href,'fonctionnalite',true));
      if(!r.caseConcerned)product.append(node('p','Vous avez indiqué ne pas être concerné par le cas proposé. Cette présentation reste une exploration de votre priorité, pas un besoin déduit.','quiet'));
      let viewed=false;
      if('IntersectionObserver' in window) {
        observer=new IntersectionObserver(entries=>{if(!viewed&&entries.some(e=>e.isIntersecting)){viewed=true;privacy.measure(config,'recommandations_vues');observer.disconnect();}});
        observer.observe(product);
      }
    }
    const start=section('Un premier pas que vous pouvez faire tout de suite','Votre prochaine étape');
    const first=node('div',null,'first-step');first.append(node('h3','Partez d’un cas réel de votre domaine.'),node('p',r.focus.starter));
    const checks=node('div',null,'checks');r.plan.forEach(p=>{const item=node('p',p.check);checks.append(item);});first.append(checks);start.append(first);
    if(r.focusId!=='none') {
      const invite=node('div',null,'contact-invite');invite.append(node('h3','Une présentation qui part de votre cas ?'),node('p','Vous pouvez nous transmettre ce bilan pour préparer un échange commercial sur votre organisation, vos outils et vos besoins. Vous choisissez les informations et le moment de l’envoi.'));
      const shareAgain=button('Préparer mon message',()=>openShare(r,shareAgain));invite.append(shareAgain,link('Demander une démonstration sans partager le bilan','contact.html?objet=demo#formulaire','demonstration'));start.append(invite);
    }
    const raw=section('Vos réponses, pour garder vos repères');
    const details=node('details',null,'answers');details.append(node('summary','Relire les huit réponses'));
    const dl=node('dl');r.answers.forEach(a=>{dl.append(node('dt',a.title),node('dd',a.answer));});details.append(dl);raw.append(details);
    const memory=node('label',null,'remember'),checkbox=node('input');checkbox.type='checkbox';checkbox.checked=privacy.remembered('completed');
    memory.append(checkbox,node('span','Mémoriser pendant '+config.popup.rememberDays+' jours que j’ai terminé, pour ne plus proposer l’invitation. Seul un horodatage est conservé.'));
    const status=node('p');status.setAttribute('role','status');
    checkbox.addEventListener('change',()=>{
      const ok=checkbox.checked?privacy.remember('completed',config.popup.rememberDays):privacy.forget('completed');
      status.textContent=ok?(checkbox.checked?'Ce choix est mémorisé sur cet appareil.':'La mémorisation est effacée.'):'Ce navigateur ne permet pas de mémoriser ce choix.';
      if(!ok)checkbox.checked=false;
    });
    const tail=node('div',null,'result-tail'),tailActions=node('div',null,'actions');
    tailActions.append(button('Modifier mes réponses',()=>{index=0;completed=false;abandoned=false;renderQuestion();},true),
      button('Recommencer',()=>{answers={};validated=new Set();started=false;completed=false;intro();},true));
    tail.append(memory,status,tailActions,node('p','Ce bilan déclaratif couvre vos réponses et votre priorité. Il ne remplace pas un audit professionnel et n’estime pas de gain financier.','quiet'));app.append(tail);focus(title);
  }
  function failure() {
    reset('error');const title=node('h1','Le bilan ne peut pas être préparé pour le moment.');app.append(title,node('p','Vérifiez votre connexion, puis réessayez. Vos réponses ne sont pas envoyées.'),button('Réessayer',load));focus(title);
  }
  async function load() {
    app.setAttribute('aria-busy','true');
    try {
      const response=await fetch('assets/data/autodiagnostic.json',{cache:'no-store',credentials:'omit'});
      if(!response.ok)throw new Error('indisponible');
      config=engine.validate(await response.json());
      if(!config.enabled){reset('disabled');app.append(node('h1','Cet autodiagnostic est en pause.'),node('p','Nos guides pratiques restent à votre disposition.'),link('Consulter les guides','ressources.html','fonctionnalite'));return;}
      intro();
    } catch(_){failure();}
  }
  document.getElementById('mc-diagnostic-forget').addEventListener('click',()=>{
    const ok=privacy.forget();document.getElementById('mc-diagnostic-memory-status').textContent=ok?'Mémorisation effacée.':'Le stockage est indisponible sur ce navigateur.';
    const input=app.querySelector('.mc-diagnostic-remember input');if(input)input.checked=false;
  });
  window.addEventListener('pagehide',()=>{if(started&&!completed&&!abandoned&&config){abandoned=true;privacy.measure(config,'abandon',{question:index+1});}});
  window.addEventListener('pageshow',event=>{if(event.persisted)abandoned=false;});
  load();
}());
