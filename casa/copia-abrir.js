/* WePill Casa · chave da cópia de segurança. Tudo acontece neste computador: a chave que abre nunca é enviada.
   Par de supabase/functions/casa-copia/cifra.js */
(()=>{const b64=u=>{u=new Uint8Array(u);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)},un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const RSA={name:'RSA-OAEP',hash:'SHA-256'},digital=async p=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',un64(p)))].slice(0,8).map(x=>x.toString(16).padStart(2,'0')).join('');
window.Copia={
 async criar(){const k=await crypto.subtle.generateKey({...RSA,modulusLength:4096,publicExponent:new Uint8Array([1,0,1])},true,['encrypt','decrypt']);
  const publica=b64(await crypto.subtle.exportKey('spki',k.publicKey)),d=await digital(publica);
  return {publica,digital:d,arquivo:JSON.stringify({tipo:'chave-wepill-casa',digital:d,criada:new Date().toISOString(),aviso:'Guarde em dois lugares seguros. Sem este arquivo ninguem abre as copias. Nao envie a ninguem.',chave:b64(await crypto.subtle.exportKey('pkcs8',k.privateKey))},null,1)}},
 lerChave(t){let k;try{k=JSON.parse(t)}catch(e){}if(!k||k.tipo!=='chave-wepill-casa'||!k.chave)throw new Error('Este arquivo não é a chave da cópia');return k},
 async abrir(tChave,tCopia){const k=this.lerChave(tChave);let c;try{c=JSON.parse(tCopia)}catch(e){}if(!c||c.formato!=='wepill-casa-1')throw new Error('Este arquivo não é uma cópia do WePill Casa');
  if(c.digital!==k.digital)throw new Error('Esta cópia foi trancada com outra chave (final '+String(c.digital).slice(-4)+')');
  try{const pr=await crypto.subtle.importKey('pkcs8',un64(k.chave),RSA,false,['decrypt']),aes=await crypto.subtle.importKey('raw',await crypto.subtle.decrypt({name:'RSA-OAEP'},pr,un64(c.chave)),'AES-GCM',false,['decrypt']);
   const cab=JSON.stringify({formato:c.formato,casa:c.casa,feita:c.feita,digital:c.digital}),z=await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(c.iv),additionalData:new TextEncoder().encode(cab)},aes,un64(c.dados));
   const d=JSON.parse(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).text());if(!d.casas||d.casas.length!==1||d.casas[0].id!==c.casa)throw 0;return d}
  catch(e){throw new Error('O arquivo está danificado ou foi alterado. Use a cópia de outro dia')}}}})();
