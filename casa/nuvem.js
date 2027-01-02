/* WePill Casa · ligação com o Supabase (as mesmas chaves e o mesmo login por código do WePill).
   Guarda cada coisa da casa na sua tabela (supabase/15-casa.sql) e só envia o que mudou. */
(function(){
/* Por enquanto o sistema da casa usa o banco de TESTE (projeto wepill-casa-teste), separado do app.
   Quando 15-casa.sql estiver no wepill-br, troque BANCO para 'wepill'. */
const BANCOS={teste:{url:'https://tqitrquzeiotevlazpgl.supabase.co',key:'sb_publishable_LiFWHBjqH1S1v0nIhn2DiA_CpDEsoPo'},
 wepill:{url:'https://bdltkeymohiegmiyneka.supabase.co',key:'sb_publishable_bONMbFwORbfrHz1Fe3XUpQ_uStVdhhx'}};
const BANCO='teste';
const CFG=Object.assign({},BANCOS[BANCO],window.CASA_CFG||{});
const DOMINIO='equipe.casa.wepill.com.br'; /* igual ao da função casa-equipe: identificador interno, não é e-mail de ninguém */
let SB=null,SBP=null,CASA=null,ADMIN=false,LAST=new Map(),TIMER=null,BUSY=null,AGAIN=false,ONSTATE=()=>{};
const TABS=['residentes','casa_avaliacoes','casa_itens','casa_consultas','casa_quartos','casa_doses','casa_equipe'];
const loadScript=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)});
function sb(){if(SB)return Promise.resolve(SB);if(SBP)return SBP;
 SBP=(window.supabase?Promise.resolve():loadScript('../app/supabase.js').catch(()=>loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.1/dist/umd/supabase.js'))).then(()=>{
  SB=supabase.createClient(CFG.url,CFG.key,{auth:{persistSession:true,autoRefreshToken:true,storageKey:'wepill-casa-auth',detectSessionInUrl:false,lock:async(n,t,fn)=>await fn()}});return SB}).catch(e=>{SBP=null;throw e});
 return SBP}
const chk=r=>{if(r.error)throw r.error;return r.data};
const omit=(o,ks)=>{const c={...o};ks.forEach(k=>delete c[k]);return c};
const dt=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'')?s:null;

/* o estado da tela vira registros: tabela|id -> linha */
function pack(S){const m=new Map(),c=CASA,put=(t,row)=>m.set(t+'|'+row.id,{t,row:{casa_id:c,...row}});
 (S.res||[]).forEach(r=>{put('residentes',{id:r.id,nome:r.nome||'',dados:omit(r,['meds','cons','avals'])});
  (r.meds||[]).forEach(x=>put('casa_itens',{id:x.id,residente_id:r.id,dados:x}));
  (r.cons||[]).forEach(x=>put('casa_consultas',{id:x.id,residente_id:r.id,data:dt(x.data),hora:x.hora||'',dados:x}));
  (r.avals||[]).forEach(x=>put('casa_avaliacoes',{id:x.id,residente_id:r.id,data:dt(x.data),grau:x.grau||'',avaliador:x.avaliador||'',dados:x}))});
 (S.quartos||[]).forEach(q=>put('casa_quartos',{id:q.id,num:String(q.num??''),leitos:+q.leitos||0,tipo:q.tipo||''}));
 Object.entries(S.dadas||{}).forEach(([dia,D])=>Object.entries(D||{}).forEach(([k,v])=>{const st=typeof v==='string'?{s:'tomada',por:v}:v||{};const [item,hora]=k.split('|');
  put('casa_doses',{id:dia+'|'+k,dia,item_id:item||'',hora:hora||'',status:st.s==='pulada'?'pulada':'tomada',dado_por:st.por||'',motivo:st.motivo||'',feito_as:st.em||''})}));
 if(ADMIN){(S.equipe||[]).forEach(p=>put('casa_equipe',{id:p.id,nome:p.nome||'',funcao:p.funcao||'',turno:p.turno||'',fone:p.fone||'',email:(p.email||'').trim().toLowerCase(),admin:!!p.admin}));
  m.set('casas|'+c,{t:'casas',row:{id:c,nome:(S.casa&&S.casa.nome)||'Casa',config:S.casa||{}}})}
 return m}
const key=o=>JSON.stringify(o.row);

/* envia só o que mudou; se falhar, tenta de novo depois */
async function flush(S){if(!CASA)return;if(BUSY){AGAIN=true;return BUSY}
 BUSY=(async()=>{const cur=pack(S),up={},del={};let casaRow=null;
  cur.forEach((v,k)=>{if(LAST.get(k)===key(v))return;if(v.t==='casas')casaRow=v;else(up[v.t]=up[v.t]||[]).push(v.row)});
  LAST.forEach((_,k)=>{if(cur.has(k))return;const i=k.indexOf('|'),t=k.slice(0,i);if(t==='casas'||(t==='casa_equipe'&&!ADMIN))return;(del[t]=del[t]||[]).push(k.slice(i+1))});
  if(!casaRow&&!Object.keys(up).length&&!Object.keys(del).length){ONSTATE('ok');return}
  ONSTATE('salvando');const c=await sb();
  try{
   if(casaRow){chk(await c.from('casas').update({nome:casaRow.row.nome,config:casaRow.row.config}).eq('id',CASA));LAST.set('casas|'+CASA,key(casaRow))}
   for(const t of TABS){if(up[t]){for(let i=0;i<up[t].length;i+=200){const part=up[t].slice(i,i+200);chk(await c.from(t).upsert(part,{onConflict:'casa_id,id'}));part.forEach(r=>LAST.set(t+'|'+r.id,JSON.stringify(r)))}}}
   for(const t of TABS){if(del[t]){chk(await c.from(t).delete().eq('casa_id',CASA).in('id',del[t]));del[t].forEach(id=>LAST.delete(t+'|'+id))}}
   ONSTATE('ok')}
  catch(e){ONSTATE('erro',e);clearTimeout(TIMER);TIMER=setTimeout(()=>flush(window.__casaS||S),15000)}
 })().finally(()=>{BUSY=null;if(AGAIN){AGAIN=false;flush(window.__casaS||S)}});
 return BUSY}

/* "Ana Ribeiro" e "ana ribeiro" viram ana.ribeiro */
const login=n=>String(n||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'.').replace(/^\.+|\.+$/g,'').slice(0,40).replace(/\.+$/,'');
const codigo=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const rpc=async(fn,a)=>chk(await (await sb()).rpc(fn,a));

window.Nuvem={
 cfg:CFG,login,codigo,
 async entrarSenha(cod,nome,senha){const c=await sb();const r=await c.auth.signInWithPassword({email:login(nome)+'.'+codigo(cod).toLowerCase()+'@'+DOMINIO,password:senha});if(r.error)throw r.error;return r.data.user},
 async darAcesso(equipeId,nome,senha){const c=await sb();const r=await c.functions.invoke('casa-equipe',{body:{casa:CASA,equipe_id:equipeId,login:login(nome),senha}});if(r.error)throw r.error;if(r.data&&r.data.erro)throw new Error(r.data.erro);return r.data},
 async ativar(casaId){return rpc('casa_ativar',{p_casa:casaId})},
 /* bloquear = sem acesso na hora; liberar = volta com a mesma senha. Fica anotado no histórico */
 async bloquear(equipeId,ativo){const c=await sb();chk(await c.from('casa_equipe').update({ativo}).eq('casa_id',CASA).eq('id',equipeId))},
 async historico(equipeId){const c=await sb();return chk(await c.from('casa_historico').select('em,texto').eq('casa_id',CASA).eq('equipe_id',equipeId).order('em',{ascending:false}).limit(300))||[]},
 async exEquipe(){return rpc('casa_ex_equipe',{p_casa:CASA})||[]},
 /* arquivo com tudo da casa, no formato que copia.repor_arquivo (supabase/17-casa-copia.sql) sabe devolver ao banco */
 async copia(){const c=await sb(),d={versao:1,feita:new Date().toISOString(),casas:chk(await c.from('casas').select('*').eq('id',CASA))};
  for(const t of TABS){d[t]=[];for(let i=0;;i+=1000){const l=chk(await c.from(t).select('*').eq('casa_id',CASA).order('id').range(i,i+999))||[];d[t].push(...l);if(l.length<1000)break}}
  return d},
 wepill:{casas:()=>rpc('wepill_casas'),copias:()=>rpc('wepill_copias'),liberar:p=>rpc('wepill_liberar',{p}),contrato:(id,p)=>rpc('wepill_contrato',{p_casa:id,p})},
 onState(fn){ONSTATE=fn},
 async sessao(){const c=await sb();const {data}=await c.auth.getSession();const u=data&&data.session&&data.session.user;return u&&!u.is_anonymous&&u.email?u:null},
 async enviarCodigo(email){const c=await sb();const r=await c.auth.signInWithOtp({email,options:{shouldCreateUser:true}});if(r.error)throw r.error},
 async confirmar(email,token){const c=await sb();const r=await c.auth.verifyOtp({email,token,type:'email'});if(r.error)throw r.error;return r.data.user},
 async casas(){const c=await sb();return chk(await c.rpc('minhas_casas'))||[]},
 async sair(){CASA=null;LAST=new Map();const c=await sb();await c.auth.signOut()},
 /* lê a casa inteira e monta o mesmo formato que a tela usa */
 async abrir(casaId,email,dias=3){const c=await sb();CASA=casaId;const ses=(await c.auth.getSession()).data.session,uid=ses&&ses.user&&ses.user.id;const q=t=>c.from(t).select('*').eq('casa_id',casaId);
  const d0=new Date();d0.setDate(d0.getDate()-dias);const desde=d0.toISOString().slice(0,10);
  const [casa,eq,res,av,it,cs,qt,ds]=await Promise.all([c.from('casas').select('*').eq('id',casaId).single(),q('casa_equipe'),q('residentes'),q('casa_avaliacoes'),q('casa_itens'),q('casa_consultas'),q('casa_quartos'),q('casa_doses').gte('dia',desde)].map(p=>p.then(chk)));
  const me=(eq||[]).find(p=>(uid&&p.user_id===uid)||(p.email&&p.email===(email||'').toLowerCase()));ADMIN=!!(me&&me.admin);
  const by=(rows,id)=>(rows||[]).filter(x=>x.residente_id===id).map(x=>({...x.dados,id:x.id}));
  const S={casa:{...casa.config,nome:casa.nome},
   equipe:(eq||[]).map(p=>({id:p.id,nome:p.nome,funcao:p.funcao,turno:p.turno,fone:p.fone,email:p.email,admin:p.admin,login:p.login||'',ativo:p.ativo!==false})),
   res:(res||[]).map(r=>({...r.dados,id:r.id,nome:r.nome||r.dados.nome||'',meds:by(it,r.id),cons:by(cs,r.id),avals:by(av,r.id).sort((a,b)=>(a.data||'')<(b.data||'')?-1:1)})).sort((a,b)=>a.nome.localeCompare(b.nome,'pt')),
   quartos:(qt||[]).map(x=>({id:x.id,num:x.num,leitos:x.leitos,tipo:x.tipo})).sort((a,b)=>a.num.localeCompare(b.num,'pt',{numeric:true})),
   dadas:{}};
  (ds||[]).forEach(x=>{const k=x.id.slice(x.dia.length+1);(S.dadas[x.dia]=S.dadas[x.dia]||{})[k]={s:x.status,por:x.dado_por,em:x.feito_as,...(x.motivo?{motivo:x.motivo}:{})}});
  return {S,me,admin:ADMIN}},
 /* depois de abrir: o que veio do servidor é o ponto de partida (não reenvia) */
 base(S){LAST=new Map();pack(S).forEach((v,k)=>LAST.set(k,key(v)))},
 salvar(S){window.__casaS=S;clearTimeout(TIMER);TIMER=setTimeout(()=>flush(S),700)},
 agora(S){clearTimeout(TIMER);return flush(S)},
 pendente(S){const cur=pack(S);if(cur.size!==LAST.size)return true;for(const [k,v] of cur)if(LAST.get(k)!==key(v))return true;return false},
 get admin(){return ADMIN},get casa(){return CASA},
 _pack:pack};
})();
