import{catalog}from'./catalog.mjs';
const $=s=>document.querySelector(s),panel=$('#reference-search');
$('#reference-search-button').onclick=()=>{panel.hidden=!panel.hidden;if(!panel.hidden)$('#reference-search-input').focus()};
const paths={primacial4:'/primacial4',primacial3:'/primacial3',primacial:'/primacial',cargo:'/cargo',goat:'/goat',dryfit:'/dryfit',tatica:'/tatica',vibration:'/vibration',kit:'/kit',bermuda:'/bermuda',bermuda2:'/bermuda2',polo:'/polo',calca:'/calca',jaqueta:'/jaqueta',alfaiataria:'/alfaiataria',cueca:'/cueca',coturno:'/coturno',tribase:'/tribase',oversized:'/oversized'};
$('#reference-search-input').oninput=e=>{const box=$('#reference-search-results');box.replaceChildren();for(const p of Object.values(catalog).filter(p=>p.name.toLowerCase().includes(e.target.value.toLowerCase()))){const a=document.createElement('a');a.href=paths[p.id];a.textContent=p.shortName;box.append(a)}};
$('#reference-share').onclick=async()=>{try{if(navigator.share)await navigator.share({title:document.title,url:location.href});else{await navigator.clipboard.writeText(location.href);$('#reference-share').setAttribute('aria-label','Link copiado')}}catch{}};

try{sessionStorage.setItem('bexley-last-product',location.pathname+location.search)}catch{}

// Sem provedor de newsletter configurado, o cadastro é encaminhado ao suporte por e-mail.
const newsletterForm=document.querySelector('.bex-newsletter-form');
newsletterForm?.addEventListener('submit',event=>{event.preventDefault();if(!newsletterForm.reportValidity())return;const data=new FormData(newsletterForm),name=String(data.get('nome')||'').trim(),email=String(data.get('email')||'').trim();const body='Quero me cadastrar para receber novidades da Bexley.\n\nNome: '+name+'\nE-mail: '+email;location.href='mailto:suporte@bexley.com.br?subject='+encodeURIComponent('Cadastro de novidades Bexley')+'&body='+encodeURIComponent(body);const status=newsletterForm.querySelector('[role="status"]');status.hidden=false;status.textContent='Conclua o envio do cadastro no seu aplicativo de e-mail.';});

// Mostra o novo kit na navegação de todos os produtos.

for(const selector of ['#bex-menu-panel','.bex-sitemap nav']){const nav=document.querySelector(selector);if(nav&&!nav.querySelector('a[href="/coturno"]')){const a=document.createElement('a');a.href='/coturno';a.textContent='Coturno Masculino Adventure';nav.append(a);}}

for(const selector of ['#bex-menu-panel','.bex-sitemap nav']){const nav=document.querySelector(selector);if(nav&&!nav.querySelector('a[href="/goat"]')){const a=document.createElement('a');a.href='/goat';a.textContent='Body Splash GOAT · 200ml';nav.append(a);}}

for(const selector of ['#bex-menu-panel','.bex-sitemap nav']){const nav=document.querySelector(selector);if(nav&&!nav.querySelector('a[href="/cargo"]')){const a=document.createElement('a');a.href='/cargo';a.textContent='Calça Tática Cargo Multibolsos · P ao G5';nav.append(a);}}

for(const selector of ["#bex-menu-panel",".bex-sitemap nav"]){const nav=document.querySelector(selector);if(nav&&!nav.querySelector('a[href="/primacial"]')){const a=document.createElement("a");a.href="/primacial";a.textContent="Kit Body Splash Barbarius + Vibration";nav.append(a)}}

for(const selector of ["#bex-menu-panel",".bex-sitemap nav"]){const nav=document.querySelector(selector);if(nav&&!nav.querySelector('a[href="/primacial3"]')){const a=document.createElement("a");a.href="/primacial3";a.textContent="Kit 3 Body Splash Primacial";nav.append(a)}}

for(const selector of ["#bex-menu-panel",".bex-sitemap nav"]){const nav=document.querySelector(selector);if(nav&&!nav.querySelector('a[href="/primacial4"]')){const a=document.createElement("a");a.href="/primacial4";a.textContent="Kit Barbarius, Midtown + Vibration";nav.append(a)}}