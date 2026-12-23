import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import http from 'node:http';
import {createBeehivePayments} from './beehive-payments.mjs';import {createRuntime} from './runtime.mjs';
test('Beehive: server totals, tokenized card, durable replay, verified status and webhook, no false paid',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'bex-beehive-')),env={BEEHIVE_SECRET_KEY:'sk_fixture',BEEHIVE_PUBLIC_KEY:'pk_fixture'};let now=Date.now(),creates=0,wrong=false,uncertain=false;const transactions=new Map(),bodies=[];
 const fetcher=async(url,o={})=>{assert(url.startsWith('https://api.conta.paybeehive.com.br/v1/transactions'));assert.equal(o.headers.Authorization,'Basic '+Buffer.from('sk_fixture:x').toString('base64'));
  if(o.method==='POST'){creates++;const b=JSON.parse(o.body);bodies.push(b);assert.equal(b.amount,b.items.reduce((s,x)=>s+x.quantity*x.unitPrice,0)+b.shipping.fee);assert.equal(b.metadata.provider,'Bexley');assert(!JSON.stringify(b).includes('4111111111111111'));const p={id:100+creates,amount:b.amount,paymentMethod:b.paymentMethod,status:'waiting_payment',externalRef:b.externalRef,updatedAt:new Date(now).toISOString(),pix:b.paymentMethod==='pix'?{qrcode:'000201-fixture',expirationDate:'2035-01-01T00:00:00Z'}:null};transactions.set(p.id,p);if(uncertain)throw Error('Network disconnected after creation');return Response.json(p)}
  const id=Number(url.split('/').at(-1)),p=transactions.get(id);return Response.json({...p,amount:p.amount+(wrong?1:0)});
 };
 const gateway=createBeehivePayments({env,root,fetcher,now:()=>now}),server=http.createServer((req,res)=>gateway.handle(req,res,new URL(req.url,'http://test').pathname));await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const body={nome:'Comprador Teste',email:'teste@example.com',cpf:'52998224725',telefone:'5511999999999',evento_id:'ev_beehive_fixture_123456',frete:'sedex',endereco:{cep:'01001000',logradouro:'Praça da Sé',numero:'1',bairro:'Sé',cidade:'São Paulo',uf:'SP'},itens:[{productId:'alfaiataria',color:'Cinza-claro + Preto + Azul Nebuloso',size:'42',quantity:1}],valor:0.01};
 const post=async(b=body,route='/api/charge')=>{const r=await fetch(base+route,{method:'POST',body:JSON.stringify(b)});return{status:r.status,data:await r.json()}};
 try{
  const config=await fetch(base+'/api/card/config').then(r=>r.json());assert.equal(config.enabled,true);assert(!JSON.stringify(config).includes('sk_fixture'));
  assert.equal((await post({...body,cpf:'11111111111'})).status,400);assert.equal(creates,0);
  const first=await post();assert.equal(first.status,200);assert.equal(first.data.amount,8914);assert.equal(first.data.pago,false);assert.equal(first.data.pix_code,'000201-fixture');assert.equal((await post()).data.venda_id,first.data.venda_id);assert.equal(creates,1);
  assert.equal((await post({...body,frete:'free'})).status,409);
  const qr=await fetch(base+first.data.check_status_url.replace('/status/','/qr/'));assert.equal(qr.headers.get('content-type'),'image/png');
  const id=first.data.check_status_url.split('/').at(-1).slice(0,64),payment=transactions.get(first.data.venda_id),webhook=new URL(bodies[0].postbackUrl).pathname;
  payment.status='authorized';now+=6000;let status=await fetch(base+first.data.check_status_url).then(r=>r.json());assert.equal(status.pago,false);
  payment.status='paid';payment.paidAt=new Date(now).toISOString();payment.updatedAt=payment.paidAt;wrong=true;assert.equal((await fetch(base+webhook,{method:'POST',body:JSON.stringify({objectId:payment.id})})).status,409);assert.equal((await gateway.store.read(id)).status,'pending');wrong=false;
  for(let i=0;i<2;i++)assert.equal((await fetch(base+webhook,{method:'POST',body:JSON.stringify({objectId:payment.id})})).status,200);
  assert.equal((await gateway.store.read(id)).releaseCount,1);status=await fetch(base+first.data.check_status_url).then(r=>r.json());assert.equal(status.pago,true);
  const cardBody={...body,evento_id:'ev_beehive_card_fixture',card_token:('A'.repeat(4298)+'=='),installments:12};const card=await post(cardBody,'/api/card/charge');assert.equal(card.status,200);assert.equal(card.data.amount,9713);assert.equal(card.data.payment_method,'credit_card');assert.equal(card.data.pago,false);assert.deepEqual(bodies.at(-1).card,{hash:('A'.repeat(4298)+'==')});const stored=await gateway.store.read(card.data.check_status_url.split('/').at(-1).slice(0,64));assert(!JSON.stringify(stored).includes(('A'.repeat(4298)+'==')));
  assert.equal((await post({...cardBody,evento_id:'ev_beehive_raw_fixture',card:{number:'4111111111111111'}},'/api/card/charge')).status,400);

  const coturno = await post({...body, evento_id:'ev_beehive_coturno_fixture', itens:[{productId:'coturno', color:'Preto', size:'40', quantity:1}]});
  assert.equal(coturno.status,200);
  assert.equal(coturno.data.coturno_upsell_available,false);
  const selection={coturnoUpsell:{originalStatusToken:coturno.data.check_status_url.split('/').at(-1),color:'Marrom',size:'42'}};
  assert.equal((await post(selection)).status,409);
  const purchased=transactions.get(coturno.data.venda_id);
  now+=6000;
  purchased.status='paid';
  purchased.paidAt=purchased.updatedAt=new Date(now).toISOString();
  const approved=await fetch(base+coturno.data.check_status_url).then(r=>r.json());
  assert.equal(approved.coturno_upsell_available,true);
  assert.equal(status.coturno_upsell_available,false);
  const upsell=await post(selection);
  assert.equal(upsell.status,200);
  assert.equal(upsell.data.amount,5662);
  assert.equal(upsell.data.coturno_upsell_available,false);
  assert.equal(upsell.data.order_summary.items[0].size,'42');
  assert.equal(upsell.data.order_summary.items[0].color,'Marrom');
  assert.notEqual(upsell.data.venda_id,coturno.data.venda_id);
  assert.equal((await post(selection)).data.venda_id,upsell.data.venda_id);
  assert.equal((await post({coturnoUpsell:{...selection.coturnoUpsell,size:'43'}})).status,409);
  uncertain=true;const uncertainBody={...body,evento_id:'ev_beehive_uncertain_fixture'};assert.equal((await post(uncertainBody)).status,502);const before=creates;assert.equal((await post(uncertainBody)).status,409);assert.equal(creates,before);
 }finally{await new Promise(r=>server.close(r));await fs.rm(root,{recursive:true,force:true})}
});
test('Beehive active routes do not fall through to previous provider',async()=>{let result;const runtime=createRuntime({root:os.tmpdir(),env:{PAYMENT_PROVIDER:'beehive',PIX_PROVIDER:'pinpay',VERCEL:'1'},fetcher:async()=>{throw Error('must not call gateway')}});await runtime.handle({method:'POST',headers:{}},{writeHead(s){this.status=s},end(b){result={status:this.status,body:JSON.parse(b)}}},'/api/charge');assert.equal(result.status,503);assert.equal(result.body.code,'configuration_error')});