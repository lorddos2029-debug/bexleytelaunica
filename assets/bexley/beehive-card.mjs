let sdkPromise;
const SDK_URL='https://api.conta.paybeehive.com.br/v1/js';
const failure=message=>new Error(message);
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function currentSDK(){return window.BeehivePay||window.HopyPay||(window.HopyPayHelper&&window[window.HopyPayHelper.getJsVariableName()])}
export async function prepareBeehiveCard(){
 if(!sdkPromise)sdkPromise=(async()=>{
  let response,config;
  try{response=await fetch('/api/payment-config',{signal:AbortSignal.timeout(12000)});config=await response.json()}catch{throw failure('Não foi possível consultar a configuração do cartão. Verifique sua conexão e tente novamente.')}
  if(!response.ok||!config.card_enabled||!config.public_key)throw failure('O pagamento com cartão está temporariamente indisponível nesta loja.');
  let script=document.querySelector('script[data-beehive-sdk]');
  if(!currentSDK()){await new Promise((resolve,reject)=>{
   if(!script){script=document.createElement('script');script.src=SDK_URL;script.dataset.beehiveSdk='true';script.async=true}
   const timer=setTimeout(()=>{script.remove();reject(failure('A Beehive demorou para carregar. Verifique sua conexão ou bloqueador de anúncios e tente novamente.'))},20000);
   script.addEventListener('load',()=>{clearTimeout(timer);resolve()},{once:true});
   script.addEventListener('error',()=>{clearTimeout(timer);script.remove();reject(failure('Não foi possível conectar à Beehive. Verifique sua conexão ou bloqueador de anúncios e tente novamente.'))},{once:true});
   if(!script.isConnected)document.head.append(script);
  })}
  const deadline=Date.now()+30000;let sdk;
  while(Date.now()<deadline){
   sdk=currentSDK();
   if(['encrypt','setPublicKey','setTestMode','is3DSAvailable','authenticate3DS'].every(name=>typeof sdk?.[name]==='function'))break;
   await sleep(100);
  }
  if(!sdk||!['encrypt','setPublicKey','setTestMode','is3DSAvailable','authenticate3DS'].every(name=>typeof sdk[name]==='function'))throw failure('A Beehive não concluiu a inicialização do cartão. Aguarde alguns instantes e tente novamente.');
  await sdk.setPublicKey(config.public_key);sdk.setTestMode(false);
  const fingerprintDeadline=Date.now()+30000;
  while(!window.HopyFingerprint&&Date.now()<fingerprintDeadline)await sleep(100);
  if(!window.HopyFingerprint)throw failure('A verificação de segurança da Beehive não carregou. Verifique sua conexão ou bloqueador de anúncios e tente novamente.');
  return sdk;
 })().catch(error=>{sdkPromise=null;throw error});
 return sdkPromise;
}

export function validCard(card){
 const number=String(card.number||'').replace(/\D/g,'');if(!/^\d{13,19}$/.test(number)||/^(\d)\1+$/.test(number)||!/^\d{3,4}$/.test(card.cvv||'')||!String(card.holderName||'').trim().includes(' '))return false;
 let sum=0,double=false;for(let i=number.length-1;i>=0;i--){let n=Number(number[i]);if(double){n*=2;if(n>9)n-=9}sum+=n;double=!double}const month=Number(card.expMonth),year=Number(card.expYear),now=new Date();return sum%10===0&&month>=1&&month<=12&&year<=now.getFullYear()+25&&new Date(year,month,1)>now;
}
export async function tokenizeBeehiveCard(card,{amount,installments,onAuthenticating=()=>{}}){
 if(!validCard(card))throw new Error('Confira o número, nome, validade e código de segurança do cartão.');
 const sdk=await prepareBeehiveCard();try{
  if(await sdk.is3DSAvailable()){onAuthenticating();await sdk.authenticate3DS({amount,currency:'brl',installments,card})}
  const result=await sdk.encrypt(card);const token=typeof result==='string'?result:result?.hash||result?.token||result?.id;
  if(typeof token!=='string'||!/^[A-Za-z0-9._-]{8,512}$/.test(token))throw failure('A Beehive não retornou um token válido. Tente novamente.');return token;
 }catch{throw new Error('Não foi possível validar o cartão. Confira os dados, conclua a autenticação solicitada ou escolha PIX.')}
}