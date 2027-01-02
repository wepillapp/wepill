// @ts-nocheck
// WePill Casa · função "casa-equipe" (Supabase Edge Function, no banco das casas)
// O responsável da casa cria ou troca o acesso (nome + senha) de um profissional, sem e-mail.
// "Verify JWT" ligado. Usa só as variáveis que o Supabase já põe na função; não precisa de segredo novo.
// Trocar a senha cria um usuário novo no lugar do antigo: quem estava com o acesso aberto em outro aparelho sai na hora.
import { createClient } from "npm:@supabase/supabase-js@2";

const DOMINIO = "equipe.casa.wepill.com.br"; // igual ao de casa/nuvem.js; não recebe e-mail, é só o identificador
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const resp = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "content-type": "application/json" } });
const erro = (m) => resp({ erro: m });

// senha que já apareceu em vazamentos: só os 5 primeiros caracteres do resumo (SHA-1) saem daqui, nunca a senha. Se o serviço não responder, segue.
async function vazada(senha) {
  try {
    const h = [...new Uint8Array(await crypto.subtle.digest("SHA-1", new TextEncoder().encode(senha)))].map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
    const r = await fetch("https://api.pwnedpasswords.com/range/" + h.slice(0, 5), { headers: { "Add-Padding": "true" }, signal: AbortSignal.timeout(3000) });
    if (!r.ok) return false;
    return (await r.text()).split(/\r?\n/).some((l) => { const [f, n] = l.split(":"); return f === h.slice(5) && Number(n) > 0; });
  } catch (_e) { return false; }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const { casa, equipe_id, login, senha } = await req.json();
    const url = Deno.env.get("SUPABASE_URL");
    const eu = createClient(url, Deno.env.get("SUPABASE_ANON_KEY"), { global: { headers: { Authorization: req.headers.get("Authorization") || "" } }, auth: { persistSession: false } });
    const adm = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });

    const { data: ok, error: e0 } = await eu.rpc("eh_admin_casa", { p_casa: casa });
    if (e0 || ok !== true) return erro("Só o responsável da casa cria acessos.");
    if (!/^[a-z0-9]+(\.[a-z0-9]+)*$/.test(login || "") || login.length < 2 || login.length > 40) return erro("Escreva um nome para entrar, com letras ou números.");
    if (typeof senha !== "string" || senha.length < 8 || senha.length > 60) return erro("A senha precisa de pelo menos 8 letras ou números.");

    if (await vazada(senha)) return erro("Essa senha é muito conhecida e já apareceu em vazamentos. Escolha outra.");

    const { data: c } = await adm.from("casas").select("codigo").eq("id", casa).single();
    const { data: p } = await adm.from("casa_equipe").select("id,user_id,ativo").eq("casa_id", casa).eq("id", String(equipe_id)).maybeSingle();
    if (!c || !p) return erro("Profissional não encontrado. Salve o cadastro e tente de novo.");
    const { data: igual } = await adm.from("casa_equipe").select("id").eq("casa_id", casa).eq("login", login).neq("id", p.id);
    if (igual && igual.length) return erro("Já existe alguém com esse nome para entrar. Use nome e sobrenome.");

    const email = `${login}.${c.codigo.toLowerCase()}@${DOMINIO}`;
    const { data: sobra } = await adm.rpc("casa_uid_do_email", { p_email: email });
    for (const id of new Set([p.user_id, sobra].filter(Boolean))) {
      const { error } = await adm.auth.admin.deleteUser(id);
      if (error && error.status !== 404) return erro("Não deu para trocar o acesso. Tente de novo.");
    }
    const { data: novo, error: e1 } = await adm.auth.admin.createUser({ email, password: senha, email_confirm: true });
    if (e1) return erro(/password/i.test(e1.message) ? "Escolha uma senha mais difícil." : "Não deu para criar o acesso. Tente de novo.");
    const { error: e2 } = await adm.from("casa_equipe").update({ login, user_id: novo.user.id }).eq("casa_id", casa).eq("id", p.id);
    if (e2) { await adm.auth.admin.deleteUser(novo.user.id); return erro("Não deu para salvar o acesso. Tente de novo."); }
    return resp({ ok: true, codigo: c.codigo, login });
  } catch (_e) {
    return erro("Não deu certo. Tente de novo.");
  }
});
