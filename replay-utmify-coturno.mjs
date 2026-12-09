import { createHash, timingSafeEqual } from 'node:crypto';
import { get, list } from '@vercel/blob';
import { utcDate } from './utmify.mjs';

const start=Date.parse('2026-12-09T03:00:00Z'), end=start+86400000;
const expiry=1796859636950;
const expected=Buffer.from('1638ffce71948dc2d1dc641b60714e0246f3d57e78c4d5f6d85dca392ab7c6a7','hex');

export async function replayCoturnoUtmify(req,res){
 const supplied=req.headers.authorization||'';
 const digest=createHash('sha256').update(supplied.slice(7)).digest();
 if(req.method!=='POST'||!supplied.startsWith('Bearer ')||Date.now()>=expiry||!timingSafeEqual(digest,expected)){
  return res.status(404).end();
 }
 const token=process.env.BLOB_READ_WRITE_TOKEN,apiToken=process.env.UTMIFY_API_TOKEN;
 if(!token||!apiToken)return res.status(503).json({error:'integration_not_configured'});
 const orders=[],result={matched:0,accepted:0,rejected:0,readErrors:0,missingAttribution:0,campaigns:{},responses:{}};
 let cursor;
 try{
  do{
   const page=await list({token,prefix:'beehive/orders/',limit:1000,cursor});
   orders.push(...page.blobs.filter(x=>+new Date(x.uploadedAt)>=start));
   cursor=page.hasMore?page.cursor:undefined;
  }while(cursor);
  async function send(blob){
   let order;
   try{
    const entry=await get(blob.pathname,{token,access:'private',useCache:false});
    order=await new Response(entry.stream).json();
   }catch{result.readErrors++;return;}
   const paid=Date.parse(order.paidAt);
   if(order.status!=='paid'||!(paid>=start&&paid<end)||!order.orderItems?.some(x=>x.productId==='coturno'||(!x.productId&&/coturno masculino adventure/i.test(x.name||''))))return;
   result.matched++;
   const p=order.payload,t=order.tracking||{},customer=p.customer;
   if(!t.utm_campaign&&!t.src&&!t.sck){result.missingAttribution++;return;}
   const campaign=String(t.utm_campaign||'unavailable');
   const kind=/^\d{6,}$/.test(campaign)?'numeric_id':/\{\{|\}\}/.test(campaign)?'unresolved_macro':campaign.toLowerCase()==='botas'?'botas_name':'other_value';
   result.campaigns[kind]=(result.campaigns[kind]||0)+1;
   const body={
    orderId:order.id,platform:'Beehive',paymentMethod:order.paymentMethod||'pix',status:'paid',
    createdAt:utcDate(order.createdAt),approvedDate:utcDate(order.paidAt),refundedAt:null,
    customer:{name:customer.name,email:customer.email,phone:customer.phone,document:customer.document,country:'BR',ip:p.payerIp},
    products:p.items.map((x,i)=>({id:order.id+'-'+i,name:x.title,planId:null,planName:null,quantity:x.quantity,priceInCents:x.unitPrice})),
    trackingParameters:Object.fromEntries(['src','sck','utm_source','utm_campaign','utm_medium','utm_content','utm_term'].map(k=>[k,t[k]||null])),
    commission:{totalPriceInCents:order.amount,gatewayFeeInCents:0,userCommissionInCents:order.amount,currency:'BRL'}
   };
   try{
    const response=await fetch('https://api.utmify.com.br/api-credentials/orders',{method:'POST',headers:{'Content-Type':'application/json','x-api-token':apiToken},body:JSON.stringify(body),signal:AbortSignal.timeout(8000),redirect:'error'});
    const data=await response.json().catch(()=>null);
    const accepted=response.ok&&data?.success!==false&&!data?.error;
    result[accepted?'accepted':'rejected']++;
    const reported=String(data?.error?.code||data?.code||'');
    const knownCode=['API_CREDENTIAL_NOT_FOUND','INVALID_API_TOKEN','VALIDATION_ERROR'].includes(reported)?reported:'';
    const key=response.status+':'+(accepted?'accepted':'rejected')+(knownCode?':'+knownCode:'');
    result.responses[key]=(result.responses[key]||0)+1;
   }catch{result.rejected++;result.responses.network=(result.responses.network||0)+1;}
  }
  for(let i=0;i<orders.length;i+=8)await Promise.all(orders.slice(i,i+8).map(send));
  return res.json(result);
 }catch(err){return res.status(503).json({error:'order_store_unavailable',name:err.name});}
}
