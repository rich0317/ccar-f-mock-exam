// The question bank is encrypted (AES-256-GCM, key from PBKDF2). It is decrypted here, in the browser.
{
const $=i=>document.getElementById(i),KP='ccarf-mock-pass';
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const mem=(v)=>{try{if(v===undefined)return localStorage.getItem(KP);v===null?localStorage.removeItem(KP):localStorage.setItem(KP,v)}catch{return null}};
let data=null;
const open=async pass=>{
  data??=await fetch('bank.enc.json?v=2').then(r=>{if(!r.ok)throw Error('net');return r.json()}).catch(()=>{throw Error('net')});
  const raw=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass.trim().toLowerCase()),'PBKDF2',false,['deriveKey']);
  const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:b64(data.salt),iterations:data.iter},raw,{name:'AES-GCM',length:256},false,['decrypt']);
  window.BANK=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64(data.iv)},key,b64(data.ct))));
  $('gate').remove();
  const s=document.createElement('script');s.src='app.js?v=4';document.body.append(s);
};
$('pf').onsubmit=async e=>{
  e.preventDefault();const p=$('pw').value,keep=$('rem').checked;if(!p.trim())return;
  $('unlock').disabled=true;$('msg').textContent='確認中…';
  try{await open(p);mem(keep?p:null)}
  catch(x){$('msg').textContent=x.message==='net'?'題庫下載失敗，請檢查網路後再試一次。':'密碼不對，請再試一次。';$('unlock').disabled=false;$('pw').select()}
};
const saved=mem();
if(saved)open(saved).catch(x=>{if(x.message!=='net')mem(null);$('pf').hidden=false});else $('pf').hidden=false;
}
