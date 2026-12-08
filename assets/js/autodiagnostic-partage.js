/* Transfert volontaire vers le formulaire existant. Aucun envoi réseau ici. */
(function (root, factory) {
  const api=factory();
  if (typeof module==='object' && module.exports) module.exports=api;
  else { root.MonChaiDiagnosticShare=api; api.prefill(); root.addEventListener('pageshow',event=>{if(event.persisted){api.read();api.prefill();}}); document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')api.read();}); }
}(typeof globalThis!=='undefined'?globalThis:this,function () {
  'use strict';
  const KEY='monchai_diagnostic_partage_v2', TTL=15*60*1000;
  let cleanupTimer;
  function prepare(text) {
    if (typeof text!=='string' || !text.trim() || text.length>1900) return false;
    try {
      sessionStorage.setItem(KEY,JSON.stringify({version:2,createdAt:Date.now(),text}));
      if (typeof clearTimeout==='function') clearTimeout(cleanupTimer);
      if (typeof setTimeout==='function') cleanupTimer=setTimeout(()=>read(),TTL);
      return true;
    }
    catch (_) { return false; }
  }
  function remove() { if(typeof clearTimeout==='function')clearTimeout(cleanupTimer);try { sessionStorage.removeItem(KEY); } catch (_) {} }
  function read() {
    try {
      const data=JSON.parse(sessionStorage.getItem(KEY));
      if (data && data.version===2 && typeof data.createdAt==='number' && data.createdAt<=Date.now() &&
          Date.now()-data.createdAt<TTL && typeof data.text==='string' && data.text.trim() && data.text.length<=1900) return data.text;
    } catch (_) {}
    remove(); return null;
  }
  function prefill() {
    if (typeof document==='undefined' || new URLSearchParams(location.search).get('bilan')!=='organisation') return;
    const form=document.getElementById('contact-form'), message=document.getElementById('message');
    if (!form || !message) return;
    const text=read();
    const previous=document.querySelector('.mc-diagnostic-contact-note');
    if (!text && previous) return;
    if (previous) previous.remove();
    const note=document.createElement('div'); note.className='mc-diagnostic-contact-note'; note.setAttribute('role','status');
    if (!text) note.textContent='Ce transfert de bilan n’est plus disponible. Vous pouvez nous écrire votre message ou reprendre le bilan dans son onglet.';
    else if (!message.value.trim()) {
      message.value=text; message.dispatchEvent(new Event('input',{bubbles:true}));
      note.textContent='Votre bilan est ajouté au message. Relisez-le, modifiez-le si vous le souhaitez, puis complétez vos coordonnées. Rien ne sera envoyé avant votre validation du formulaire.';
      remove();
    } else {
      note.textContent='Votre message déjà présent est conservé. Vous pouvez y copier les éléments du bilan que vous souhaitez partager.';
      const details=document.createElement('details'), label=document.createElement('summary'), area=document.createElement('textarea');
      label.textContent='Voir le bilan à copier'; area.value=text; area.readOnly=true; area.rows=8; area.setAttribute('aria-label','Bilan à copier dans votre message');
      details.append(label,area); note.append(details); remove();
    }
    form.before(note);
  }
  return {prepare,read,remove,prefill,KEY,TTL};
}));
