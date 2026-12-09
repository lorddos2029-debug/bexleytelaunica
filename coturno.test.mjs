import assert from 'node:assert/strict';import fs from 'node:fs';import {load} from 'cheerio';import {catalog,validItem,pixUnitPrice} from './assets/bexley/catalog.mjs';import {prepareBeehiveOrder} from './beehive-payments.mjs';
const p=catalog.coturno;assert.equal(p.price,6990);assert.deepEqual(p.sizes,['37','38','39','40','41','42','43','44']);assert.deepEqual(p.colors,['Preto','Marrom']);
for(const color of p.colors)for(const size of p.sizes)assert(validItem({productId:p.id,color,size,quantity:1}));for(const size of ['',undefined,'45'])assert(!validItem({productId:p.id,color:'Preto',size,quantity:1}));
for(const product of Object.values(catalog)){assert.equal(product.pixDiscount,10);assert.equal(pixUnitPrice({productId:product.id}),Math.round(product.price*90/100));const $=load(fs.readFileSync(product.id+'.html','utf8'));assert(!/\bpix\b/i.test($('.reference-product-info').text()),product.id);}
const body={nome:'Comprador Teste',email:'teste@example.com',cpf:'52998224725',telefone:'5511999999999',evento_id:'ev_coturno_test_123456',frete:'free',endereco:{cep:'01001000',logradouro:'Praça da Sé',numero:'1',bairro:'Sé',cidade:'São Paulo',uf:'SP'},itens:[{productId:'coturno',color:'Marrom',size:'44',quantity:2}],valor:1};const req={headers:{host:'localhost'},socket:{remoteAddress:'127.0.0.1'}};
const pix=prepareBeehiveOrder(body,req,'pix');assert.equal(pix.amount,12582);assert.equal(pix.orderItems[0].unitPrice,6291);assert.equal(pix.orderItems[0].color,'Marrom');assert.equal(pix.orderItems[0].size,'44');assert.equal(prepareBeehiveOrder({...body,frete:'sedex'},req,'pix').amount,14305);const card=prepareBeehiveOrder({...body,card_token:'card_fixture_token',installments:1},req,'credit_card');assert.equal(card.amount,13980);assert.equal(card.orderItems[0].unitPrice,6990);
const $=load(fs.readFileSync('coturno.html','utf8'));assert.equal($('h1').text(),p.name);assert.equal($('[data-size]').length,8);assert.equal($('[data-color]').length,2);assert.equal($('[data-gallery]').length,8);assert.equal($('#avaliacoes article').length,29);assert.equal($('#avaliacoes .review-verified').length,20);assert.equal($('#avaliacoes .review-stars[aria-label="4 de 5 estrelas"]').length,1);assert.equal($('#avaliacoes article img').length,9);assert.equal($('.reference-customer-photos img').length,9);for(let n=1;n<=8;n++)assert(fs.existsSync('assets/bexley/coturno-'+n+'.png'));const home=load(fs.readFileSync('index.html','utf8'));assert.equal(home('[data-home-product="coturno"]').length,1);assert(!/\bpix\b/i.test(home('#home-track').text()));console.log('PASS: 16 variações do coturno, oito fotos, tamanho obrigatório, Pix 10% em todos os produtos, frete e cartão sem desconto.');

const offer = {productId:'coturno', color:'Preto', size:'39', quantity:1, coturnoOffer:true};
const itemsWithOffer = [...body.itens, offer];
const pixWithOffer = prepareBeehiveOrder({...body, itens:itemsWithOffer}, req, 'pix');
assert.equal(pixWithOffer.amount, 18244);
assert.equal(pixWithOffer.orderItems[1].unitPrice, 5662);
assert.equal(pixWithOffer.orderItems[1].color, 'Preto');
assert.equal(pixWithOffer.orderItems[1].size, '39');
const cardWithOffer = prepareBeehiveOrder({...body, itens:itemsWithOffer, card_token:'card_fixture_token', installments:1}, req, 'credit_card');
assert.equal(cardWithOffer.amount, 20271);
assert.equal(cardWithOffer.orderItems[1].unitPrice, 6291);
for (const itens of [[offer], [...itemsWithOffer, offer], [...body.itens, {...offer, quantity:2}]]) {
  assert.throws(() => prepareBeehiveOrder({...body, itens}, req, 'pix'), {code:'validation_error'});
}
