// @ts-nocheck
// WePill Casa · função "casa-copia" (Supabase Edge Function, no banco das casas)
// Toda noite o banco chama esta função: ela tranca a cópia de cada casa e envia à Cloudflare R2. Ver supabase/25-casa-copia-fora.sql.
// "Verify JWT" DESLIGADO: quem chama prova quem é pelo passe interno do banco, ou pelo login do WePill (botão "Enviar agora").
// Segredos da função (Supabase > Edge Functions > Secrets): R2_CONTA, R2_BALDE, R2_CHAVE, R2_SEGREDO.
import { createClient } from "npm:@supabase/supabase-js@2";
import { AwsClient } from "npm:aws4fetch@1.0.20";
import { trancar } from "./cifra.js";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const resp = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "content-type": "application/json" } });
const env = (n) => (Deno.env.get(n) || "").trim();

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const url = env("SUPABASE_URL"), sem = { auth: { persistSession: false } };
    const adm = createClient(url, env("SUPABASE_SERVICE_ROLE_KEY"), sem);
    const rpc = async (c, f, a) => { const { data, error } = await c.rpc(f, a); if (error) throw new Error(error.message); return data; };
    const passe = req.headers.get("x-passe");
    let pode = false;
    if (passe) pode = (await rpc(adm, "copia_fora_passe", { p_valor: passe })) === true;
    else if (req.headers.get("Authorization")) {
      const eu = createClient(url, env("SUPABASE_ANON_KEY"), { ...sem, global: { headers: { Authorization: req.headers.get("Authorization") } } });
      pode = (await eu.rpc("eh_wepill")).data === true;
    }
    if (!pode) return resp({ erro: "Acesso só do WePill." }, 403);

    const ini = await rpc(adm, "copia_fora_inicio");
    if (!ini.chave) return resp({ erro: "Falta criar a chave da cópia." });
    const conta = env("R2_CONTA"), balde = env("R2_BALDE"), id = env("R2_CHAVE"), segredo = env("R2_SEGREDO");
    if (!conta || !balde || !id || !segredo) return resp({ erro: "Falta ligar a conta da Cloudflare." });
    const r2 = new AwsClient({ accessKeyId: id, secretAccessKey: segredo, service: "s3", region: "auto", retries: 2 });

    let enviadas = 0, falhas = 0;
    for (const casa of ini.casas) {
      const feita = new Date().toISOString(), arquivo = `${casa}/${feita.slice(0, 19).replace(/:/g, "")}Z.wepill`; // nome novo a cada envio: a trava não deixa trocar o antigo
      let bytes = 0, erro = "";
      try {
        const corpo = new TextEncoder().encode(await trancar(await rpc(adm, "copia_fora_dados", { p_casa: casa }), ini.chave, ini.digital, casa, feita));
        bytes = corpo.length;
        const r = await r2.fetch(`https://${conta}.r2.cloudflarestorage.com/${balde}/${arquivo}`, { method: "PUT", body: corpo, headers: { "content-type": "application/octet-stream" }, signal: AbortSignal.timeout(20000) });
        await r.body?.cancel();
        if (!r.ok) throw new Error("Cloudflare respondeu " + r.status);
        const h = await r2.fetch(`https://${conta}.r2.cloudflarestorage.com/${balde}/${arquivo}`, { method: "HEAD", headers: { "accept-encoding": "identity" }, signal: AbortSignal.timeout(20000) });
        if (!h.ok || Number(h.headers.get("content-length")) !== bytes) throw new Error("o arquivo não chegou inteiro");
        enviadas++;
      } catch (e) { falhas++; erro = String(e?.message || e).slice(0, 200) || "falhou"; }
      await rpc(adm, "copia_fora_anota", { p_casa: casa, p_arquivo: arquivo, p_bytes: bytes, p_digital: ini.digital, p_erro: erro });
    }
    return resp({ ok: falhas === 0, enviadas, falhas });
  } catch (_e) { return resp({ erro: "Não deu para enviar a cópia agora." }, 500); }
});
