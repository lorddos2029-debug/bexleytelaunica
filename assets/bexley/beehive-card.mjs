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
export function cardFailure(error,stage){
 const raw=typeof error==='string'?error:String(error?.message||error?.error?.message||'');
 let reason;
 if(/public.?key|chave.*p.blica|unauthorized|n.o autorizad|credencia|invalid.*key|api.?key/i.test(raw))reason='A Beehive recusou a configuração do cartão. Entre em contato com a loja.';
 else if(/rate.?limit|too many|limite de requisi/i.test(raw))reason='A Beehive limitou as tentativas de validação. Aguarde alguns minutos antes de tentar novamente.';
 else if(/fetch|network|conex|connec|timeout|timed.?out|cors/i.test(raw))reason='Não foi possível conectar ao serviço de validação da Beehive. Verifique a conexão e tente novamente.';
 else if(/holder|titular|sobrenome/i.test(raw))reason='Confira o nome completo do titular, exatamente como consta no cartão.';
 else if(/expMonth|expirationMonth|m.s|month/i.test(raw))reason='Confira o mês de validade do cartão.';
 else if(/expYear|expirationYear|year|ano|expired|expirad/i.test(raw))reason='Confira o ano de validade do cartão.';
 else if(/cvv|cvc|security.?code|c.digo de seguran/i.test(raw))reason='Confira o código de segurança do cartão.';
 else if(/card.number|n.mero.*cart.o|card.?number/i.test(raw))reason='Confira o número do cartão.';
 else if(stage==='C01')reason='A Beehive não conseguiu consultar a autenticação do cartão. Tente novamente em alguns instantes.';
 else if(stage==='C02')reason='A autenticação do banco não foi concluída. Permita a abertura da tela de autenticação e tente novamente.';
 else if(stage==='C04')reason='A Beehive retornou um token de cartão incompatível. Entre em contato com a loja.';
 else reason='A Beehive não conseguiu gerar o token deste cartão. Confira os dados ou utilize outro cartão.';
 return new Error(reason+' (Código '+stage+')');
}
export async function tokenizeBeehiveCard(card,{amount,installments,onAuthenticating=()=>{}}){
 if(!validCard(card))throw new Error('Confira o número, nome, validade e código de segurança do cartão.');
 const sdk=await prepareBeehiveCard();
 let available;try{available=await sdk.is3DSAvailable()}catch(error){throw cardFailure(error,'C01')}
 if(available){onAuthenticating();try{const result=await sdk.authenticate3DS({amount,currency:'brl',installments,card});if(result===false)throw new Error('authentication incomplete')}catch(error){throw cardFailure(error,'C02')}}
 let result;try{result=await sdk.encrypt(card)}catch(error){throw cardFailure(error,'C03')}
 const token=typeof result==='string'?result:result?.hash||result?.token||result?.id;
 if(typeof token!=='string'||!/^[A-Za-z0-9+/_=.-]{8,8192}$/.test(token))throw cardFailure(null,'C04');
 return token;
}