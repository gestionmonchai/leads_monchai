/* Accès commun, sans recopier les coordonnées dans le navigateur. */
(async()=>{
  const next='../?jeu=profil';let token=null;try{token=sessionStorage.getItem('monchai-contact-token');}catch{}const fragment=new URLSearchParams(location.hash.slice(1));if(fragment.has('access')){token=fragment.get('access');history.replaceState(null,'',location.pathname+location.search);}
  if(!token){location.replace(next);return;}
  const status=document.getElementById('access-status'),button=document.getElementById('launch-profile');
  try{const response=await fetch('https://monchai-concours-vinitech.norbertmoutier.chatgpt.site/api/contact/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({contactToken:token}),credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(18000)});if(response.status===401){try{sessionStorage.removeItem('monchai-contact-token');}catch{}location.replace(next);return;}if(!response.ok)throw new Error();window.MonChaiAccess=true;status.textContent='Vous pouvez commencer.';button.disabled=false;}catch{status.textContent='Impossible de vérifier votre accès. Vérifiez la connexion puis rechargez cette page.';}
})();
