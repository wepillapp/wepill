// WePill Casa · tranca a cópia de uma casa. Quem abre é casa/copia-abrir.js, com a chave que só o WePill tem.
// Formato: dados em gzip, cifrados com AES-256-GCM (qualquer alteração no arquivo impede abrir); a chave AES vai cifrada com RSA-OAEP 4096.
const b64 = (u) => { let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
const un64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export async function trancar(dados, publica, digital, casa, feita) {
  const pub = await crypto.subtle.importKey("spki", un64(publica), { name: "RSA-OAEP", hash: "SHA-256" }, false, ["encrypt"]);
  const aes = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12)), cab = { formato: "wepill-casa-1", casa, feita, digital };
  const zip = new Uint8Array(await new Response(new Blob([JSON.stringify(dados)]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: new TextEncoder().encode(JSON.stringify(cab)) }, aes, zip));
  const k = new Uint8Array(await crypto.subtle.encrypt({ name: "RSA-OAEP" }, pub, await crypto.subtle.exportKey("raw", aes)));
  return JSON.stringify({ ...cab, chave: b64(k), iv: b64(iv), dados: b64(c) });
}
