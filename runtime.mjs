import {createBeehivePayments} from './beehive-payments.mjs';
import {createPayments} from './payments.mjs';
import {createPayout} from './payout.mjs';
import {createPanel,configStore} from './panel.mjs';
import {pinpayFetcher,pinpayNotification} from './pinpay.mjs';
import {createPinpayPayments} from './pinpay-payments.mjs';
import {createVaulticPayments} from './vaultic-payments.mjs';
export function createRuntime({env=process.env,root,stateless=true,fetcher=fetch,secure=true,store}={}){
 const beehive=createBeehivePayments({env,root,fetcher}),beehiveActive=env.PAYMENT_PROVIDER==='beehive';
 const shared={utmifyToken:env.UTMIFY_API_TOKEN,metaPixelId:env.META_PIXEL_ID,metaToken:env.META_ACCESS_TOKEN,stateless,fetcher};
 const directPinpay=createPinpayPayments({env,root,fetcher});
 const pinpayActive=env.PIX_PROVIDER==='pinpay';
 const vaultic=createVaulticPayments({env,root,fetcher});
 const urus=createPayments({...shared,key:env.URUSPAY_API_KEY,root});
 const pinpay=createPayments({...shared,key:env.PINPAY_SECRET_KEY,root:root+'-pinpay',platform:'PinPay',routePrefix:'/api/pinpay',fetcher:pinpayFetcher({secretKey:env.PINPAY_SECRET_KEY,fetcher})});
 const card=createPayout({secretKey:env.PAYOUT_SECRET_KEY,publicKey:env.PAYOUT_PUBLIC_KEY,...shared});
 const panel=createPanel({passwordHash:env.ADMIN_PASSWORD_HASH,sessionSecret:env.ADMIN_SESSION_SECRET,pinpaySecret:env.PINPAY_SECRET_KEY,urusKey:env.URUSPAY_API_KEY,store:store||configStore({root}),fetcher,secure});
 async function handle(req,res,route){
  if(route==='/api/location'){
   const states={AC:'Acre',AL:'Alagoas',AP:'Amapá',AM:'Amazonas',BA:'Bahia',CE:'Ceará',DF:'Distrito Federal',ES:'Espírito Santo',GO:'Goiás',MA:'Maranhão',MT:'Mato Grosso',MS:'Mato Grosso do Sul',MG:'Minas Gerais',PA:'Pará',PB:'Paraíba',PR:'Paraná',PE:'Pernambuco',PI:'Piauí',RJ:'Rio de Janeiro',RN:'Rio Grande do Norte',RS:'Rio Grande do Sul',RO:'Rondônia',RR:'Roraima',SC:'Santa Catarina',SP:'São Paulo',SE:'Sergipe',TO:'Tocantins'};
   const state=req.headers['x-vercel-ip-country']==='BR'?states[String(req.headers['x-vercel-ip-country-region']||'').toUpperCase()]:null;
   res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store'});return res.end(JSON.stringify({state:state||null}));
  }
  if(route.startsWith('/api/beehive/')||(beehiveActive&&['/api/charge','/api/card/charge','/api/card/config','/api/payment-config'].includes(route)))return beehive.handle(req,res,route);
  if(route==='/api/pinpay/webhook'||/^\/api\/pinpay\/(status|qr)\/[a-f0-9]{64}_[a-f0-9]{64}$/.test(route)||(route==='/api/charge'&&pinpayActive))return directPinpay.handle(req,res,route);
  if(route==='/api/panel/config'&&pinpayActive){if(req.method==='POST'){res.writeHead(409,{'Content-Type':'application/json'});return res.end(JSON.stringify({error:'A PinPay está configurada como adquirente do Pix no servidor.'}));}const end=res.end.bind(res);res.end=body=>{try{const d=JSON.parse(body);if(d.provider){d.provider='pinpay';d.providers.pinpay={configured:!!env.PINPAY_SECRET_KEY};body=JSON.stringify(d);}}catch{}return end(body);};}

  if(route.startsWith('/api/vaultic/')||(route==='/api/charge'&&(env.VAULTIC_API_KEY||env.VERCEL)))return vaultic.handle(req,res,route);
  if(route==='/api/panel/config'&&env.VAULTIC_API_KEY&&!pinpayActive){if(req.method==='POST'){res.writeHead(409,{'Content-Type':'application/json'});return res.end(JSON.stringify({error:'A Vaultic está configurada como adquirente do PIX no servidor.'}))}const originalEnd=res.end.bind(res);res.end=body=>{try{const d=JSON.parse(body);if(d.provider){d.provider='vaultic';d.providers.vaultic={configured:true};body=JSON.stringify(d)}}catch{}return originalEnd(body)};}
  if(route.startsWith('/api/panel/'))return panel.handler(req,res,route.slice(5));
  if(route.startsWith('/api/card/'))return card(req,res,route);
  if(route==='/api/pinpay/notifications')return pinpayNotification(req,res,{secretKey:env.PINPAY_SECRET_KEY,fetcher,handle:pinpay});
  if(route.startsWith('/api/pinpay/')){
   const sub=route.slice('/api/pinpay/'.length);
   if(!/^(?:status|qr|webhook)\//.test(sub)){res.writeHead(404);return res.end()}
   return pinpay(req,res,sub.startsWith('webhook/')?'/api/urus/'+sub:'/api/'+sub);
  }
  if(route==='/api/charge'&&req.method==='POST'){
   try{return (await panel.active()==='pinpay'?pinpay:urus)(req,res,route)}catch{res.writeHead(503,{'Content-Type':'application/json'});return res.end(JSON.stringify({error:'Não foi possível consultar a configuração do PIX. Tente novamente.'}))}
  }
  return urus(req,res,route);
 }
 return {handle,refreshPending:async()=>{await urus.refreshPending();await pinpay.refreshPending()}};
}
