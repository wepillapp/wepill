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
 SBP=(window.supabase?Promise.resolve():loadScript('../app/supabase.js')).then(()=>{
  SB=supabase.createClient(CFG.url,CFG.key,{auth:{persistSession:true,autoRefreshToken:true,storageKey:'wepill-casa-auth',detectSessionInUrl:false,lock:async(n,t,fn)=>await fn()}});return SB}).catch(e=>{SBP=null;throw e});
 return SBP}
const chk=r=>{if(r.error)throw r.error;return r.data};
/* o que cada função pode fazer: igual a casa_pode em supabase/24-casa-permissao-suspender.sql, que é quem decide */
const CLIN=['Enfermeiro(a) RT','Enfermeiro(a)','Médico(a)'],ADMF=[...CLIN,'Administrativo'];
const PODE={prescricao:[0,CLIN],desfazer:[0,CLIN],dose:[0,[...CLIN,'Técnico(a) de enfermagem','Cuidador(a)']],avaliacao:[0,[...CLIN,'Fisioterapeuta','Nutricionista']],residente:[1,ADMF],consulta_apaga:[1,ADMF],quarto:[1,['Administrativo']],arquivar:[1,[]]};
const COM_CONSELHO=[...CLIN,'Técnico(a) de enfermagem','Fisioterapeuta','Nutricionista'],falta=p=>!!(p&&p.admin&&COM_CONSELHO.includes(p.funcao)&&!p.conselho);
let ME=null,UID=null;const MOTIVO=new Map();
const doseDe=x=>({s:x.status,por:x.dado_por,em:x.feito_as,u:x.atualizado_por,t:x.atualizado,...(x.motivo?{motivo:x.motivo}:{})});
const negado=m=>Object.assign(new Error(m.charAt(0).toUpperCase()+m.slice(1)),{negado:true});
/* muda a tela sem enviar: o banco faz a mesma mudança sozinho. Se já havia mudança por enviar, deixa para o banco responder */
function semEnvio(S,t,id,fn){const k=t+'|'+id,a=pack(S).get(k);if(!a||LAST.get(k)!==key(a))return;fn();LAST.set(k,key(pack(S).get(k)))}
function poeEstoque(S,item,v){if(v==null)return;for(const r of S.res||[]){const m=(r.meds||[]).find(x=>x.id===item);if(m)return semEnvio(S,'casa_itens',item,()=>{m.estoque=v})}}
/* doses: só pelas funções do banco, que conferem quem é, a hora e se outra pessoa já registrou */
async function enviaDoses(S,novas,tiradas){const c=await sb(),lugar=id=>{const dia=id.slice(0,10);return [S.dadas[dia]=S.dadas[dia]||{},id.slice(11)]};
 const erro=async(id,item,m)=>{const x=chk(await c.from('casa_itens').select('dados').eq('casa_id',CASA).eq('id',item));if(x&&x[0])poeEstoque(S,item,x[0].dados.estoque);ONSTATE('aviso',m.charAt(0).toUpperCase()+m.slice(1))};
 const desfaz=async id=>{const k='casa_doses|'+id,item=JSON.parse(LAST.get(k)).item_id,r=await rpc('dose_desfazer',{p_casa:CASA,p_id:id,p_motivo:MOTIVO.get(id)||''});MOTIVO.delete(id);
  if(r.erro){const [D,i]=lugar(id);if(r.dose){D[i]=doseDe(r.dose);LAST.set(k,key(pack(S).get(k)))}await erro(id,item,r.erro);return false}LAST.delete(k);poeEstoque(S,item,r.estoque);return true};
 for(const id of tiradas)await desfaz(id);
 for(const w of novas){const k='casa_doses|'+w.id;if(LAST.has(k)&&!await desfaz(w.id))continue;
  const r=await rpc('dose_registrar',{p_casa:CASA,p_item:w.item_id,p_dia:w.dia,p_hora:w.hora,p_status:w.status,p_motivo:w.motivo,p_hora_aparelho:w.feito_as}),[D,i]=lugar(w.id);
  if(r.erro){delete D[i];await erro(w.id,w.item_id,r.erro);continue}
  if(!D[i]){LAST.set(k,JSON.stringify(w));continue} /* desfeita enquanto enviava: a próxima rodada desfaz no banco */
  D[i]=doseDe(r.dose);LAST.set(k,key(pack(S).get(k)));poeEstoque(S,w.item_id,r.estoque);
  if(r.ja&&r.dose.atualizado_por!==UID)ONSTATE('aviso','Essa dose já tinha sido registrada por '+r.dose.dado_por)}
 ONSTATE('dose')}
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
 if(ADMIN){(S.equipe||[]).forEach(p=>put('casa_equipe',{id:p.id,nome:p.nome||'',funcao:p.funcao||'',turno:p.turno||'',fone:p.fone||'',conselho:p.conselho||'',email:(p.email||'').trim().toLowerCase(),admin:!!p.admin,suspende:!!p.suspende}));
  m.set('casas|'+c,{t:'casas',row:{id:c,nome:(S.casa&&S.casa.nome)||'Casa',config:S.casa||{}}})}
 return m}
const key=o=>JSON.stringify(o.row);

/* quem edita o remédio sem mexer no estoque não o envia: o banco mantém o dele, que pode ter mudado com uma dose */
const CRU=new Map(); /* cada remédio como estava no banco: vai junto em _antes, e o banco recusa se outra pessoa mudou a receita no meio tempo */
const semEstoque=r=>{const v=LAST.get('casa_itens|'+r.id);if(!v)return r;const d=JSON.parse(v).dados.estoque===r.dados.estoque?omit(r.dados,['estoque']):{...r.dados};if(CRU.has(r.id))d._antes=CRU.get(r.id);return {...r,dados:d}};
/* doses que ainda não chegaram ao banco ficam no aparelho (só códigos, sem nome de residente nem de remédio) e seguem quando a mesma pessoa entrar de novo */
const FILA='wepill-casa-fila',lerFila=()=>{try{return JSON.parse(localStorage.getItem(FILA))||{}}catch(e){return {}}},poeFila=(k,v)=>{const f=lerFila();if(v&&v.ops.length)f[k]=v;else delete f[k];try{localStorage.setItem(FILA,JSON.stringify(f))}catch(e){}};
function guardaFila(S){if(!CASA||!UID)return;const ops=[];pack(S).forEach((v,k)=>{if(v.t==='casa_doses'&&!LAST.has(k)){const w=v.row;ops.push({p_item:w.item_id,p_dia:w.dia,p_hora:w.hora,p_status:w.status,p_motivo:w.motivo,p_hora_aparelho:w.feito_as})}});poeFila(CASA+'|'+UID,{nome:ME&&ME.nome||'',ops})}
async function enviaFila(casa,uid){const f=lerFila(),k=casa+'|'+uid,ruins=[];if(f[k]){for(const o of f[k].ops){const r=await rpc('dose_registrar',{p_casa:casa,...o});if(r.erro)ruins.push(r.erro)}poeFila(k,null);
  ONSTATE('aviso',ruins.length?ruins.length+' dose(s) guardada(s) neste aparelho não foram aceitas: '+ruins[0]+'. Confira em Remédios':'Doses guardadas neste aparelho foram enviadas')}
 const outro=Object.keys(f).find(x=>x!==k&&x.startsWith(casa+'|'));if(outro&&UID!==uid)setTimeout(()=>ONSTATE('aviso','Há doses de '+(f[outro].nome||'outra pessoa')+' ainda não enviadas neste aparelho. Peça para essa pessoa entrar'),1500)}
/* envia só o que mudou; se falhar, tenta de novo depois */
async function flush(S){if(!CASA)return;if(BUSY){AGAIN=true;return BUSY}
 BUSY=(async()=>{const cur=pack(S),up={},del={};let casaRow=null;
  cur.forEach((v,k)=>{if(LAST.get(k)===key(v))return;if(v.t==='casas')casaRow=v;else(up[v.t]=up[v.t]||[]).push(v.row)});
  LAST.forEach((_,k)=>{if(cur.has(k))return;const i=k.indexOf('|'),t=k.slice(0,i);if(t==='casas'||(t==='casa_equipe'&&!ADMIN))return;(del[t]=del[t]||[]).push(k.slice(i+1))});
  if(!casaRow&&!Object.keys(up).length&&!Object.keys(del).length){ONSTATE('ok');return}
  ONSTATE('salvando');const c=await sb();let doses=false;const mandaDoses=async()=>{if(!doses&&(up.casa_doses||del.casa_doses)){doses=true;await enviaDoses(S,up.casa_doses||[],del.casa_doses||[])}};
  try{
   if(casaRow){chk(await c.from('casas').update({nome:casaRow.row.nome,config:casaRow.row.config}).eq('id',CASA));LAST.set('casas|'+CASA,key(casaRow))}
   const fora=new Set(del.residentes||[]); /* arquivar o residente leva junto o que é dele, sem apagar */
   for(const t of ['casa_itens','casa_consultas','casa_avaliacoes'])if(del[t])del[t]=del[t].filter(id=>{const k=t+'|'+id;if(!fora.has(JSON.parse(LAST.get(k)).residente_id))return true;LAST.delete(k);return false});
   if(del.casa_avaliacoes)del.casa_avaliacoes.forEach(id=>LAST.delete('casa_avaliacoes|'+id));
   for(const t of TABS){if(t==='casa_doses')continue;if(up[t]){for(let i=0;i<up[t].length;i+=200){const part=up[t].slice(i,i+200);chk(await c.from(t).upsert(t==='casa_itens'?part.map(semEstoque):part,{onConflict:'casa_id,id',ignoreDuplicates:t==='casa_avaliacoes'}));part.forEach(r=>{LAST.set(t+'|'+r.id,JSON.stringify(r));if(t==='casa_itens')CRU.set(r.id,r.dados);if(t==='casa_equipe'&&ME&&r.id===ME.id)ME={...ME,...r}})}}}
   for(const [t,fn] of [['casa_itens','item_suspender'],['residentes','residente_arquivar']])for(const id of del[t]||[]){const k='s|'+id,r=await rpc(fn,{p_casa:CASA,p_id:id,...(t==='casa_itens'?{p_motivo:MOTIVO.get(k)||''}:{})});MOTIVO.delete(k);if(r.erro)throw negado(r.erro);LAST.delete(t+'|'+id)}
   await mandaDoses();
   for(const t of ['casa_consultas','casa_quartos','casa_equipe']){if(del[t]&&del[t].length){chk(await c.from(t).delete().eq('casa_id',CASA).in('id',del[t]));del[t].forEach(id=>LAST.delete(t+'|'+id))}}
   ONSTATE('ok')}
  catch(e){if(e&&(e.negado||['42501','23514','P0001'].includes(e.code))){try{await mandaDoses()}catch(x){} /* uma mudança recusada não pode levar junto as doses */
   if(e.code==='42501')Nuvem.abriu('negado');ONSTATE('negado',e);return}ONSTATE('erro',e);clearTimeout(TIMER);TIMER=setTimeout(()=>flush(window.__casaS||S),15000)}
 })().finally(()=>{guardaFila(S);BUSY=null;if(AGAIN){AGAIN=false;flush(window.__casaS||S)}});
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
 /* quem entrou, que ficha abriu e o que foi recusado. Anotar nunca atrapalha o uso: se falhar, segue */
 abriu(tipo,residente){if(CASA)rpc('casa_abriu',{p_casa:CASA,p_tipo:tipo,p_residente:residente||''}).catch(()=>{})},
 async acessos(campo,id){const c=await sb();return chk(await c.from('casa_acessos').select('em,nome,tipo,texto').eq('casa_id',CASA).eq(campo,id).order('em',{ascending:false}).limit(300))||[]},
 async pedirSuspensao(item,motivo){const r=await rpc('item_pedir_suspensao',{p_casa:CASA,p_id:item,p_motivo:motivo});if(r.erro)throw negado(r.erro);return r},
 async responderAviso(id){const r=await rpc('aviso_responder',{p_casa:CASA,p_id:id});if(r.erro)throw negado(r.erro)},
 async exEquipe(){return await rpc('casa_ex_equipe',{p_casa:CASA})||[]},
 /* arquivo com tudo da casa, no formato que copia.repor_arquivo (supabase/17-casa-copia.sql) sabe devolver ao banco */
 async copia(){const c=await sb(),d={versao:1,feita:new Date().toISOString(),casas:chk(await c.from('casas').select('*').eq('id',CASA))};
  for(const t of TABS){d[t]=[];for(let i=0;;i+=1000){const l=chk(await c.from(t).select('*').eq('casa_id',CASA).order('id').range(i,i+999))||[];d[t].push(...l);if(l.length<1000)break}}
  /* histórico, registros de dose e acessos só crescem: vão inteiros, para a casa poder voltar com eles */
  for(const t of ['casa_historico','casa_dose_eventos','casa_acessos','casa_avisos']){d[t]=[];for(let i=0;;i+=1000){const l=chk(await c.from(t).select('*').eq('casa_id',CASA).order('id').range(i,i+999))||[];d[t].push(...l);if(l.length<1000)break}}
  this.abriu('copia');return d},
 wepill:{casas:()=>rpc('wepill_casas'),copias:()=>rpc('wepill_copias'),fora:()=>rpc('wepill_copias_fora'),chave:(p,d)=>rpc('wepill_chave',{p_publica:p,p_digital:d}),
  async enviarFora(){const c=await sb(),r=await c.functions.invoke('casa-copia',{body:{}});if(r.error)throw new Error('Não deu para enviar agora. Tente de novo em alguns minutos');if(r.data.erro)throw new Error(r.data.erro);return r.data},liberar:p=>rpc('wepill_liberar',{p}),contrato:(id,p)=>rpc('wepill_contrato',{p_casa:id,p})},
 onState(fn){ONSTATE=fn},
 async sessao(){const c=await sb();const {data}=await c.auth.getSession();const u=data&&data.session&&data.session.user;return u&&!u.is_anonymous&&u.email?u:null},
 async enviarCodigo(email){const c=await sb();const r=await c.auth.signInWithOtp({email,options:{shouldCreateUser:true}});if(r.error)throw r.error},
 async confirmar(email,token){const c=await sb();const r=await c.auth.verifyOtp({email,token,type:'email'});if(r.error)throw r.error;return r.data.user},
 async casas(){const c=await sb();return chk(await c.rpc('minhas_casas'))||[]},
 async sair(){CASA=null;UID=null;LAST=new Map();const c=await sb();await c.auth.signOut()},
 /* lê a casa inteira e monta o mesmo formato que a tela usa */
 async abrir(casaId,email,dias=3){const c=await sb();CASA=casaId;const ses=(await c.auth.getSession()).data.session,uid=ses&&ses.user&&ses.user.id;await enviaFila(casaId,uid);const q=t=>c.from(t).select('*').eq('casa_id',casaId);
  const d0=new Date();d0.setDate(d0.getDate()-dias);const desde=d0.toISOString().slice(0,10);
  const [casa,eq,res,av,it,cs,qt,ds,an]=await Promise.all([c.from('casas').select('*').eq('id',casaId).single(),q('casa_equipe'),q('residentes'),q('casa_avaliacoes'),q('casa_itens'),q('casa_consultas'),q('casa_quartos'),q('casa_doses').gte('dia',desde),q('casa_avisos').is('visto_em',null).order('em',{ascending:false}).limit(100)].map(p=>p.then(chk)));
  const me=(eq||[]).find(p=>(uid&&p.user_id===uid)||(p.email&&p.email===(email||'').toLowerCase()));ADMIN=!!(me&&me.admin);
  CRU.clear();(it||[]).forEach(x=>CRU.set(x.id,x.dados));ME=me||null;UID=uid;const by=(rows,id)=>(rows||[]).filter(x=>x.residente_id===id&&!x.dados.suspenso).map(x=>({...x.dados,id:x.id}));
  const S={casa:{...casa.config,nome:casa.nome},
   equipe:(eq||[]).map(p=>({id:p.id,nome:p.nome,funcao:p.funcao,turno:p.turno,fone:p.fone,conselho:p.conselho||'',email:p.email,admin:p.admin,suspende:!!p.suspende,login:p.login||'',ativo:p.ativo!==false})),
   res:(res||[]).filter(r=>!r.dados.arquivado).map(r=>({...r.dados,id:r.id,nome:r.nome||r.dados.nome||'',meds:by(it,r.id),cons:by(cs,r.id),avals:by(av,r.id).sort((a,b)=>(a.data||'')<(b.data||'')?-1:1)})).sort((a,b)=>a.nome.localeCompare(b.nome,'pt')),
   quartos:(qt||[]).map(x=>({id:x.id,num:x.num,leitos:x.leitos,tipo:x.tipo})).sort((a,b)=>a.num.localeCompare(b.num,'pt',{numeric:true})),
   dadas:{},avisos:an||[]};
  (ds||[]).forEach(x=>{const k=x.id.slice(x.dia.length+1);(S.dadas[x.dia]=S.dadas[x.dia]||{})[k]=doseDe(x)});
  return {S,me,admin:ADMIN}},
 /* depois de abrir: o que veio do servidor é o ponto de partida (não reenvia) */
 base(S){LAST=new Map();pack(S).forEach((v,k)=>LAST.set(k,key(v)))},
 salvar(S){window.__casaS=S;guardaFila(S);clearTimeout(TIMER);TIMER=setTimeout(()=>flush(S),700)},
 agora(S){clearTimeout(TIMER);return flush(S)},
 pendente(S){const cur=pack(S);if(cur.size!==LAST.size)return true;for(const [k,v] of cur)if(LAST.get(k)!==key(v))return true;return false},
 semEnvio,motivoDesfazer(id,m){MOTIVO.set(id,m)},motivoSuspender(id,m){MOTIVO.set('s|'+id,m)},pode(a){if(a==='suspender')return !!(ME&&ME.suspende&&!falta(ME));const p=PODE[a];return !!(p&&ME&&((p[0]&&ME.admin)||(!falta(ME)&&p[1].includes(ME.funcao))))},get faltaConselho(){return falta(ME)},temConselho:f=>COM_CONSELHO.includes(f),
 /* ação séria: o banco pede login de menos de 10 minutos; senão, a pessoa prova de novo que é ela */
 async recente(){return !!(await rpc('casa_recente'))},
 async provar(email,v,porSenha){const c=await sb();const r=porSenha?await c.auth.signInWithPassword({email,password:v}):await c.auth.verifyOtp({email,token:v.replace(/\D/g,''),type:'email'});if(r.error)throw r.error},get uid(){return UID},
 get admin(){return ADMIN},get casa(){return CASA},
 _pack:pack};
})();
