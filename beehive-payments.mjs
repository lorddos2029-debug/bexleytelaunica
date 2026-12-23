import {createHash,createHmac,timingSafeEqual,randomUUID} from 'node:crypto';
import QRCode from 'qrcode';
import {createBeehiveClient,BEEHIVE_BASE} from './beehive-api.mjs';
import {createVaulticStore} from './vaultic-store.mjs';
import {rawBody,prepareVaulticOrder,applyVaulticPayment} from './vaultic-payments.mjs';
import {vaulticError as fail} from './vaultic-api.mjs';
import {catalog,checkoutUnitPrice} from './assets/bexley/catalog.mjs';
import {createVaulticTracking} from './vaultic-tracking.mjs';
const hash=v=>createHash('sha256').update(v).digest('hex');
export function prepareBeehiveOrder(body,req,method,{postPurchase=false}={}){
 if(body.card||body.card_number||body.cvv)throw fail('invalid_card','Envie somente o token do cartão.',400);
 const o=prepareVaulticOrder(body,req,{requireIPv4:false,minimumAmount:100,postPurchase});
 o.paymentMethod=method;o.payload.method=method;
 o.orderItems.forEach((item,index)=>item.productId=body.itens[index].productId||'vibration');
 if(postPurchase)o.coturnoUpsell=true;
 if(method==='credit_card'){
  if(typeof body.card_token!=='string'||!/^[A-Za-z0-9+/_=.-]{8,8192}$/.test(body.card_token)||!Number.isInteger(body.installments)||body.installments<1||body.installments>12)throw fail('invalid_card','Confira o cartão e o número de parcelas.',400);
  o.orderItems.forEach((x,i)=>x.unitPrice=checkoutUnitPrice(body.itens[i]));
  o.payload.items.forEach((x,i)=>{if(i<body.itens.length)x.unitPrice=checkoutUnitPrice(body.itens[i])});
  o.amount=o.orderItems.reduce((s,x)=>s+x.quantity*x.unitPrice,0)+o.shippingAmount;o.payload.amount=o.amount;
 }
 o.installments=method==='credit_card'?body.installments:1;
 o.fingerprint=hash(JSON.stringify({fingerprint:o.fingerprint,method,installments:o.installments,amount:o.amount}));
 o.tracking=Object.fromEntries(['src','sck','utm_source','utm_medium','utm_campaign','utm_content','utm_term','fbp','fbc','user_agent'].map(k=>[k,String(body[k]||'').slice(0,500)]));
 const ip=String(req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||req.socket?.remoteAddress||'').split(',')[0].trim().replace(/^::ffff:/,'');if(ip)o.payload.payerIp=ip;
 return o;
}
export function applyBeehivePayment(order,payment,{eventId,now=Date.now()}={}){
 const method=payment.payment_method==='card'?'credit_card':'pix';
 if(String(payment.venda_id)!==String(order.beehive_payment_id)||Math.round(payment.valor*100)!==order.amount||payment.external_ref!==order.id||method!==order.paymentMethod)throw fail('payment_mismatch','Pagamento não corresponde ao pedido.',409);
 const status={paid:'paid',cancelled:'failed',refunded:'refunded',pending:'pending'}[payment.status];if(!status)throw fail('invalid_payment','Status de pagamento inválido.',409);
 const result=applyVaulticPayment(order,{id:String(payment.venda_id),amount:order.amount,method:'pix',currency:'BRL',status,metadata:{orderId:order.id},updatedAt:payment.updated_at||new Date(now).toISOString(),paidAt:payment.pago_em},{eventId,now});
 return result;
}
export function createBeehivePayments({env=process.env,root,fetcher=fetch,now=Date.now,store=createVaulticStore({root,token:env.BLOB_READ_WRITE_TOKEN,production:!!env.VERCEL,namespace:'beehive'})}={}){
 const client=createBeehiveClient({key:env.BEEHIVE_SECRET_KEY,fetcher}),track=createVaulticTracking({store,env,fetcher,now,platform:'Beehive',eventPrefix:'beehive'});
 const secret=env.BEEHIVE_STATUS_SECRET||env.BEEHIVE_SECRET_KEY;
 const tokenFor=id=>id+'_'+createHmac('sha256',secret).update('beehive-status:'+id).digest('hex');
 function idFor(token){if(!/^[a-f0-9]{64}_[a-f0-9]{64}$/.test(token))return null;const id=token.slice(0,64);return timingSafeEqual(Buffer.from(token),Buffer.from(tokenFor(id)))?id:null}
 function qualifiesForCoturnoUpsell(o){
  return o?.status==='paid'&&!!o.paidAt&&o.paymentMethod&& !o.coturnoUpsell&&
    o.orderItems?.some(item=>item.productId==='coturno'||(!item.productId&&item.name===catalog.coturno.shortName));
 }
 async function prepareUpsellBody(selection,req,method){
  if(method!=='pix'||typeof selection?.originalStatusToken!=='string')throw fail('invalid_upsell','Oferta inválida.',400);
  const parentId=idFor(selection.originalStatusToken);
  const original=parentId&&await store.read(parentId);
  if(!qualifiesForCoturnoUpsell(original))throw fail('upsell_unavailable','A oferta está disponível após a confirmação da compra do coturno.',409);
  const customer=original.payload.customer,a=customer.address;
  return {
   ...original.tracking,
   nome:customer.name,email:customer.email,cpf:customer.document,telefone:customer.phone,
   endereco:{logradouro:a.street,numero:a.number,complemento:a.complement,bairro:a.neighborhood,cidade:a.city,uf:a.state,cep:a.zipCode},
   frete:'free',evento_id:'ev_coturno_upsell_'+parentId,
   itens:[{productId:'coturno',color:selection.color,size:selection.size,quantity:1,coturnoOffer:true}]
  };
 }
 const view=o=>({ok:true,gateway:'beehive',amount:o.amount,valor:o.amount/100,valor_centavos:o.amount,venda_id:o.beehive_payment_id,evento_id:'beehive-'+o.id,payment_method:o.paymentMethod,coturno_upsell_available:!!qualifiesForCoturnoUpsell(o),status:o.status,pago:o.status==='paid'&&!!o.paidAt,pix_code:o.copyPaste||'',expira_em:o.expiresAt,order_summary:{items:o.orderItems,shipping:o.shippingAmount,total:o.amount},check_status_url:'/api/beehive/status/'+tokenFor(o.id)});
 async function reconcile(id,eventId){const o=await store.read(id);if(!o?.beehive_payment_id)throw fail('not_found','Pedido não encontrado.',404);const p=await client.status(BEEHIVE_BASE+'/transactions/'+o.beehive_payment_id);return store.transaction(id,current=>applyBeehivePayment(current,p,{eventId,now:now()}));}
 async function handle(req,res,route){
  const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});return res.end(JSON.stringify(data))};
  try{
   if(route==='/api/card/config'||route==='/api/payment-config')return send(200,{ok:true,provider:'beehive',enabled:!!env.BEEHIVE_SECRET_KEY&&!!env.BEEHIVE_PUBLIC_KEY,card_enabled:!!env.BEEHIVE_SECRET_KEY&&!!env.BEEHIVE_PUBLIC_KEY,publicKey:env.BEEHIVE_PUBLIC_KEY||null,public_key:env.BEEHIVE_PUBLIC_KEY||null});
   if(!secret||!env.BEEHIVE_SECRET_KEY)throw fail('configuration_error','Pagamento temporariamente indisponível.',503);
   const hook=route.match(/^\/api\/beehive\/webhook\/([a-f0-9_]+)$/);
   if(hook&&req.method==='POST'){
    const id=idFor(hook[1]);if(!id)throw fail('not_found','Pedido não encontrado.',404);
    const raw=await rawBody(req),event=JSON.parse(raw),order=await store.read(id);
    if(!order?.beehive_payment_id||String(event.objectId||event.data?.id)!==String(order.beehive_payment_id))throw fail('payment_mismatch','Notificação divergente.',409);
    // Callback content is never trusted as proof: authenticate the transaction with Beehive.
    await reconcile(id,hash(raw));send(200,{ok:true});track(id);return;
   }
   const status=route.match(/^\/api\/beehive\/(status|qr)\/([a-f0-9_]+)$/);
   if(status&&req.method==='GET'){
    const id=idFor(status[2]);let order=id&&await store.read(id);if(!order)throw fail('not_found','Pedido não encontrado.',404);
    if(status[1]==='qr'){if(order.paymentMethod!=='pix'||!order.copyPaste)throw fail('not_found','Código PIX não encontrado.',404);const png=await QRCode.toBuffer(order.copyPaste,{type:'png',width:360,margin:4});res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'no-store'});return res.end(png)}
    if(order.beehive_payment_id&&['pending','under_review'].includes(order.status)&&now()-(order.lastCheckedAt||0)>=5000)order=await reconcile(id);
    send(200,view(order));track(id);return;
   }
   if(req.method!=='POST'||!['/api/charge','/api/card/charge'].includes(route))return send(404,{ok:false,error:'Rota não encontrada.'});
   if(req.headers.origin&&!['https://'+req.headers.host,'http://'+req.headers.host].includes(req.headers.origin))throw fail('invalid_origin','Origem não autorizada.',403);
   const input=JSON.parse(await rawBody(req,20000)),method=route==='/api/card/charge'?'credit_card':'pix';
   const postPurchase=Object.hasOwn(input,'coturnoUpsell');
   const body=postPurchase?await prepareUpsellBody(input.coturnoUpsell,req,method):input;
   const prepared=prepareBeehiveOrder(body,req,method,{postPurchase});prepared.createdAt=now();
   let order=await store.transaction(prepared.id,o=>{if(o){if(o.fingerprint!==prepared.fingerprint)throw fail('idempotency_conflict','O pedido foi alterado. Inicie uma nova tentativa.',409,{retryNewOrder:true});return}return prepared});
   if(order.beehive_payment_id){send(200,view(order));track(order.id);return}
   const owner=randomUUID();order=await store.transaction(order.id,o=>{if(o.creationOwner)throw fail('payment_pending','Este pedido já está sendo processado. Aguarde a confirmação antes de tentar novamente.',409);o.creationOwner=owner;return o});
   const customer=order.payload.customer,a=customer.address;
   let result;try{result=await client.create({valor:order.amount/100,nome:customer.name,email:customer.email,telefone:customer.phone,cpf:customer.document,endereco:{logradouro:a.street,numero:a.number,complemento:a.complement,bairro:a.neighborhood,cidade:a.city,uf:a.state,cep:a.zipCode},itens:order.orderItems.map((i,n)=>({id:body.itens[n].productId+'-'+n,nome:i.name+' — '+i.color+(i.size?' · Tamanho '+i.size:''),preco_unitario:i.unitPrice/100,quantidade:i.quantity})),shipping_fee:order.shippingAmount,payment_method:method==='credit_card'?'card':'pix',evento_id:order.id,card_token:body.card_token,installments:order.installments,ip:order.payload.payerIp,postback_url:'https://www.lojabexley.online/api/beehive/webhook/'+tokenFor(order.id)});}catch(e){if(e.confirmedRejection){await store.transaction(order.id,o=>{delete o.creationOwner;return o});e.retryNewOrder=true}throw e}
   order=await store.transaction(order.id,o=>{o.beehive_payment_id=result.venda_id;o.copyPaste=result.pix_code||'';o.expiresAt=result.expira_em;return applyBeehivePayment(o,result,{now:now()})});
   send(200,view(order));track(order.id);return;
  }catch(e){console.warn('[Beehive]',{code:e.code||'payment_error',status:e.status||500});return send(e.status||500,{ok:false,error:e.status?e.message:'Não foi possível processar o pagamento. Confira os dados e tente novamente.',code:e.code||'payment_error',...(e.retryNewOrder?{retryNewOrder:true}:{})})}
 }
 return {handle,store};
}