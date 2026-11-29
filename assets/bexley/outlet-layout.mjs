const counter=document.querySelector('#outlet-gallery-counter'),hero=document.querySelector('#bex-hero'),qty=document.querySelector('#bex-quantity'),label=document.querySelector('#outlet-qty-label');
function gallery(){const thumbs=[...document.querySelectorAll('.pdp-thumb')];thumbs.forEach(t=>t.classList.toggle('is-active',t.getAttribute('aria-pressed')==='true'));const index=thumbs.findIndex(t=>t.getAttribute('aria-pressed')==='true');counter.textContent=(index<0?1:index+1)+'/'+thumbs.length;}
new MutationObserver(gallery).observe(hero,{attributes:true,attributeFilter:['src']});gallery();
if(qty&&label)new MutationObserver(()=>label.textContent=qty.textContent).observe(qty,{subtree:true,childList:true,characterData:true});

// Approximate state supplied by the hosting network; retain nationwide delivery on failure.
if(document.querySelector('.bex-shipping-destination')){fetch('/api/location',{signal:AbortSignal.timeout(3500),cache:'no-store'}).then(r=>r.ok?r.json():null).then(location=>{if(location?.state)document.querySelectorAll('.bex-shipping-destination').forEach(el=>el.textContent='Para '+location.state+' · receba em 7–10 dias')}).catch(()=>{});}
