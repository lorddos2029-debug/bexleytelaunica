import fs from 'node:fs';
fs.mkdirSync('public/checkout',{recursive:true});fs.mkdirSync('public/assets/bexley',{recursive:true});fs.copyFileSync('index.html','public/index.html');fs.copyFileSync('kit.html','public/kit.html');fs.copyFileSync('checkout/index.html','public/checkout/index.html');for(const file of ['catalog.mjs','checkout.css','checkout.js','logo.png','original-brand.css','original-store.js','pix.png','tracking.js',...Array.from({length:7},(_,i)=>'kit-'+(i+1)+'.png'),...Array.from({length:7},(_,i)=>'kit-combo-'+(i+1)+'.png'),...Array.from({length:6},(_,i)=>'vibration-'+(i+1)+'.png')])fs.copyFileSync('assets/bexley/'+file,'public/assets/bexley/'+file);

const {pages,renderPage}=await import('./pages.mjs');for(const slug of Object.keys(pages)){fs.mkdirSync('public/'+slug,{recursive:true});fs.writeFileSync('public/'+slug+'/index.html',renderPage(slug))}

fs.copyFileSync('bermuda.html','public/bermuda.html');for(let n=1;n<=8;n++)fs.copyFileSync('assets/bexley/bermuda-'+n+'.png','public/assets/bexley/bermuda-'+n+'.png');

for(let n=1;n<=18;n++)fs.copyFileSync('assets/bexley/bermuda-combo-'+n+'.png','public/assets/bexley/bermuda-combo-'+n+'.png');

fs.copyFileSync('bermuda2.html','public/bermuda2.html');for(let n=1;n<=11;n++)fs.copyFileSync('assets/bexley/bermuda2-'+n+'.png','public/assets/bexley/bermuda2-'+n+'.png');

fs.copyFileSync('polo.html','public/polo.html');for(let n=1;n<=7;n++)fs.copyFileSync('assets/bexley/polo-'+n+'.png','public/assets/bexley/polo-'+n+'.png');

for(let n=1;n<=20;n++)fs.copyFileSync('assets/bexley/polo-combo-'+n+'.png','public/assets/bexley/polo-combo-'+n+'.png');

fs.copyFileSync('calca.html','public/calca.html');for(let n=1;n<=9;n++)fs.copyFileSync('assets/bexley/calca-'+n+'.png','public/assets/bexley/calca-'+n+'.png');

for(let n=1;n<=5;n++)fs.copyFileSync('assets/bexley/calca-combo-'+n+'.png','public/assets/bexley/calca-combo-'+n+'.png');

fs.copyFileSync('assets/bexley/calca-reviews.js','public/assets/bexley/calca-reviews.js');for(let n=1;n<=9;n++)fs.copyFileSync('assets/bexley/calca-review-'+n+'.png','public/assets/bexley/calca-review-'+n+'.png');

for(let n=1;n<=6;n++)fs.copyFileSync('assets/bexley/bermuda2-review-'+n+'.png','public/assets/bexley/bermuda2-review-'+n+'.png');

for(let n=1;n<=3;n++)fs.copyFileSync('assets/bexley/bermuda-review-'+n+'.png','public/assets/bexley/bermuda-review-'+n+'.png');

fs.copyFileSync('painel.html','public/painel.html');for(const f of ['panel.css','panel.js'])fs.copyFileSync('assets/bexley/'+f,'public/assets/bexley/'+f);

// Fotos das avaliações do kit.
for(let n=1;n<=6;n++)fs.copyFileSync('assets/bexley/kit-review-'+n+'.png','public/assets/bexley/kit-review-'+n+'.png');

fs.copyFileSync('jaqueta.html','public/jaqueta.html');for(let n=1;n<=7;n++)fs.copyFileSync('assets/bexley/jaqueta-'+n+'.png','public/assets/bexley/jaqueta-'+n+'.png');for(let n=1;n<=6;n++)fs.copyFileSync('assets/bexley/jaqueta-review-'+n+'.png','public/assets/bexley/jaqueta-review-'+n+'.png');

fs.copyFileSync('assets/bexley/stock-counter.mjs','public/assets/bexley/stock-counter.mjs');

fs.copyFileSync('assets/bexley/checkout-phone.mjs','public/assets/bexley/checkout-phone.mjs');

fs.copyFileSync('alfaiataria.html','public/alfaiataria.html');for(let n=1;n<=7;n++)fs.copyFileSync('assets/bexley/alfaiataria-'+n+'.png','public/assets/bexley/alfaiataria-'+n+'.png');for(let n=1;n<=6;n++)fs.copyFileSync('assets/bexley/alfaiataria-review-'+n+'.png','public/assets/bexley/alfaiataria-review-'+n+'.png');

for(const f of ['reference-base.css','reference-product.css','reference-checkout.css','reference-interactions.mjs'])fs.copyFileSync('assets/bexley/'+f,'public/assets/bexley/'+f);

fs.copyFileSync('assets/bexley/storefront-footer.css','public/assets/bexley/storefront-footer.css');

fs.copyFileSync('cueca.html','public/cueca.html');for(let n=1;n<=9;n++)fs.copyFileSync('assets/bexley/cueca-'+n+'.png','public/assets/bexley/cueca-'+n+'.png');for(let n=1;n<=6;n++)fs.copyFileSync('assets/bexley/cueca-review-'+n+'.png','public/assets/bexley/cueca-review-'+n+'.png');

for(const f of ["outlet-product.css","outlet-adapter.css","outlet-layout.mjs","black-friday-banner.png"])fs.copyFileSync("assets/bexley/"+f,"public/assets/bexley/"+f);

fs.copyFileSync("vibration.html","public/vibration.html");for(const f of ["home.css","home.mjs","loja-bexley-quadrada.jpg"])fs.copyFileSync("assets/bexley/"+f,"public/assets/bexley/"+f);

fs.copyFileSync("assets/bexley/home-banner.jpg","public/assets/bexley/home-banner.jpg");

for(const f of ["beehive-card.mjs","beehive-phone.mjs"])fs.copyFileSync("assets/bexley/"+f,"public/assets/bexley/"+f);

for(let n=2;n<=7;n++)fs.copyFileSync("assets/bexley/alfaiataria-"+n+"-hd.jpg","public/assets/bexley/alfaiataria-"+n+"-hd.jpg");

fs.copyFileSync("tatica.html","public/tatica.html");for(let n=1;n<=11;n++)fs.copyFileSync("assets/bexley/tatica-"+n+".jpg","public/assets/bexley/tatica-"+n+".jpg");for(let n=1;n<=6;n++)fs.copyFileSync("assets/bexley/tatica-review-"+n+".jpg","public/assets/bexley/tatica-review-"+n+".jpg");

fs.copyFileSync("dryfit.html","public/dryfit.html");for(let n=1;n<=6;n++)fs.copyFileSync("assets/bexley/dryfit-"+n+".jpg","public/assets/bexley/dryfit-"+n+".jpg");


fs.copyFileSync('assets/bexley/black-friday-banner.png','public/assets/bexley/black-friday-banner.png');

fs.copyFileSync('coturno.html','public/coturno.html');for(let n=1;n<=8;n++)fs.copyFileSync('assets/bexley/coturno-'+n+'.png','public/assets/bexley/coturno-'+n+'.png');

for(let n=1;n<=9;n++)fs.copyFileSync('assets/bexley/coturno-review-'+n+'.png','public/assets/bexley/coturno-review-'+n+'.png');

for(const name of ['visa','mastercard','elo','amex'])fs.copyFileSync('assets/bexley/checkout-'+name+'.svg','public/assets/bexley/checkout-'+name+'.svg');

for(const name of ['stone','norton','reclame','google','pix'])fs.copyFileSync('assets/bexley/checkout-'+name+'.png','public/assets/bexley/checkout-'+name+'.png');

fs.copyFileSync('assets/bexley/payment-pix-icon.png','public/assets/bexley/payment-pix-icon.png');

fs.copyFileSync('tribase.html','public/tribase.html');
for(const file of fs.readdirSync('assets/bexley').filter(file=>file.startsWith('tribase-')&&file.endsWith('.jpg'))){
  fs.copyFileSync('assets/bexley/'+file,'public/assets/bexley/'+file);
}

fs.copyFileSync('oversized.html','public/oversized.html');
for(const file of fs.readdirSync('assets/bexley').filter(file=>/^oversized-(?:review-)?[0-9]+[.]jpg$/.test(file))){
  fs.copyFileSync('assets/bexley/'+file,'public/assets/bexley/'+file);
}

fs.copyFileSync('goat.html','public/goat.html');for(let n=1;n<=5;n++)fs.copyFileSync('assets/bexley/goat-'+n+'.png','public/assets/bexley/goat-'+n+'.png');for(let n=1;n<=9;n++)fs.copyFileSync('assets/bexley/goat-review-'+n+'.png','public/assets/bexley/goat-review-'+n+'.png');

fs.copyFileSync('cargo.html','public/cargo.html');for(let n=1;n<=12;n++)fs.copyFileSync('assets/bexley/cargo-'+n+'.png','public/assets/bexley/cargo-'+n+'.png');

for(let n=13;n<=16;n++)fs.copyFileSync('assets/bexley/cargo-'+n+'.png','public/assets/bexley/cargo-'+n+'.png');

for(let n=1;n<=6;n++)fs.copyFileSync('assets/bexley/cargo-review-'+n+'.png','public/assets/bexley/cargo-review-'+n+'.png');

fs.rmSync('public/palmeiras.html',{force:true});

fs.copyFileSync('primacial.html','public/primacial.html');for(let n=1;n<=6;n++){fs.copyFileSync('assets/bexley/primacial-'+n+'.png','public/assets/bexley/primacial-'+n+'.png');fs.copyFileSync('assets/bexley/primacial-review-'+n+'.png','public/assets/bexley/primacial-review-'+n+'.png');}

fs.copyFileSync('primacial3.html','public/primacial3.html');for(let n=1;n<=8;n++)fs.copyFileSync('assets/bexley/primacial3-'+n+'.png','public/assets/bexley/primacial3-'+n+'.png');for(let n=1;n<=6;n++)fs.copyFileSync('assets/bexley/primacial3-review-'+n+'.png','public/assets/bexley/primacial3-review-'+n+'.png');

fs.copyFileSync('primacial4.html','public/primacial4.html');for(let n=1;n<=7;n++)fs.copyFileSync('assets/bexley/primacial4-'+n+'.png','public/assets/bexley/primacial4-'+n+'.png');for(let n=1;n<=6;n++)fs.copyFileSync('assets/bexley/primacial4-review-'+n+'.png','public/assets/bexley/primacial4-review-'+n+'.png');