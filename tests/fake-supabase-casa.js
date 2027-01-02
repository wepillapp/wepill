/* Servidor falso para o Módulo Casa: tabelas em memória (guardadas no localStorage, para sobreviver a recarregar). */
(function(){
const K='fake-casa-db',load=()=>{try{return JSON.parse(localStorage.getItem(K))||{}}catch(e){return {}}},db=load(),keep=()=>localStorage.setItem(K,JSON.stringify(db));
db.tables=db.tables||{};db.user=db.user||null;window.__calls=[];window.__db=db;
const T=t=>db.tables[t]=db.tables[t]||[];
/* as mesmas regras de supabase/19-casa-seguranca.sql, resumidas */
const CL=['Enfermeiro(a) RT','Enfermeiro(a)','Médico(a)'],eu=c=>db.user&&T('casa_equipe').find(e=>e.casa_id===c&&e.ativo!==false&&(e.user_id===db.user.id||(e.email&&e.email===db.user.email)));
const pode=(c,a)=>{const e=eu(c);if(!e)return false;const F=e.admin&&e.funcao!=='Cuidador(a)'&&!e.conselho?'':e.funcao;return {suspender:!!e.suspende&&(!!F||e.funcao==='Responsável'),prescricao:CL.includes(F),desfazer:CL.includes(F),dose:[...CL,'Técnico(a) de enfermagem','Cuidador(a)'].includes(F),avaliacao:[...CL,'Fisioterapeuta','Nutricionista'].includes(F),residente:e.admin||[...CL,'Administrativo'].includes(F),consulta_apaga:e.admin||[...CL,'Administrativo'].includes(F),quarto:e.admin||F==='Administrativo',arquivar:e.admin}[a]};
const GRAVA={casa_itens:'prescricao',residentes:'residente',casa_avaliacoes:'avaliacao',casa_quartos:'quarto'},NEG={data:null,error:{code:'42501',message:'new row violates row-level security policy'}};
function q(t){const f=[];let op='select',payload=null,single=false,fatia=[0];const o={
 select(){return o},eq(c,v){f.push(r=>String(r[c])===String(v));return o},gte(c,v){f.push(r=>r[c]>=v);return o},in(c,vs){f.push(r=>vs.includes(r[c]));return o},order(){return o},limit(){return o},is(c){f.push(r=>r[c]==null);return o},range(a,b){fatia=[a,b+1];return o},single(){single=true;return o},
 upsert(rows){op='upsert';payload=rows;return o},update(v){op='update';payload=v;return o},delete(){op='delete';return o},
 then(res,rej){return Promise.resolve().then(()=>{if(db.offline)return {data:null,error:{message:'Failed to fetch'}};const L=T(t);__calls.push(op+':'+t);
  if(op==='upsert'){if(t==='casa_doses'||(GRAVA[t]&&payload.some(r=>!pode(r.casa_id,GRAVA[t])))||(t==='casa_equipe'&&payload.some(r=>!(eu(r.casa_id)||{}).admin))){__calls.push('negado:'+t);return NEG}
   let conflito=false;payload.forEach(r=>{const v=L.find(x=>x.casa_id===r.casa_id&&x.id===r.id);if(t==='casa_itens'&&v&&r.dados._antes){const J=o=>{const c={...o};delete c.estoque;delete c._antes;return JSON.stringify(Object.entries(c).sort())};if(J(v.dados)!==J(r.dados._antes)&&J(v.dados)!==J(r.dados)){conflito=true;return}r={...r,dados:{...r.dados}};delete r.dados._antes}if(t==='casa_itens'&&v&&!('estoque' in r.dados))r={...r,dados:{...r.dados,estoque:v.dados.estoque}};const i=L.findIndex(x=>x.casa_id===r.casa_id&&x.id===r.id);if(i>=0)L[i]={...L[i],...r};else L.push({...r})});keep();return {data:null,error:conflito?{code:'P0001',message:'Outra pessoa mudou este remédio agora há pouco. Confira como ficou e refaça a sua mudança'}:null}}
  const hit=L.filter(r=>f.every(fn=>fn(r)));
  if(op==='update'){hit.forEach(r=>Object.assign(r,payload));keep();return {data:null,error:null}}
  if(op==='delete'){if(['casa_doses','casa_itens','residentes','casa_avaliacoes'].includes(t)){__calls.push('negado:'+t);return NEG}db.tables[t]=L.filter(r=>!hit.includes(r));keep();return {data:null,error:null}}
  return {data:single?hit[0]||null:hit.slice(...fatia).map(r=>JSON.parse(JSON.stringify(r))),error:null}}).then(res,rej)}};return o}
window.supabase={createClient(){return {
 auth:{getSession:async()=>({data:{session:db.user?{user:db.user}:null}}),
  signInWithOtp:async a=>{__calls.push('otp:'+a.email);return {data:{},error:null}},
  verifyOtp:async a=>{__calls.push('verify:'+a.token);if(a.token!=='12345678')return {data:{},error:{message:'Token has expired or is invalid'}};db.velho=false;db.user={id:'u-'+a.email,email:a.email};keep();return {data:{user:db.user},error:null}},
  signInWithPassword:async a=>{__calls.push('senha:'+a.email);const u=(db.usuarios||[]).find(x=>x.email===a.email&&x.senha===a.password);if(!u)return {data:{},error:{message:'Invalid login credentials'}};db.velho=false;db.user={id:u.id,email:u.email};keep();return {data:{user:db.user},error:null}},
  signOut:async()=>{db.user=null;keep();return {error:null}}},
 from:q,
 functions:{invoke:async(fn,{body:b})=>{__calls.push('fn:'+fn);if(fn==='casa-copia'){db.fora=Object.fromEntries(T('casas').map(c=>[c.id,{ok:new Date().toISOString(),erro:''}]));keep();return {data:{ok:true,enviadas:T('casas').length,falhas:0},error:null}}const e=T('casa_equipe').find(x=>x.casa_id===b.casa&&x.id===b.equipe_id),c=T('casas').find(x=>x.id===b.casa);
  if(!e)return {data:{erro:'Profissional não encontrado. Salve o cadastro e tente de novo.'},error:null};
  if(b.senha==='12345678')return {data:{erro:'Essa senha é muito conhecida e já apareceu em vazamentos. Escolha outra.'},error:null};
  db.usuarios=(db.usuarios||[]).filter(u=>u.id!==e.user_id);const u={id:'p-'+Math.random().toString(36).slice(2),email:b.login+'.'+c.codigo.toLowerCase()+'@equipe.casa.wepill.com.br',senha:b.senha};
  db.usuarios.push(u);Object.assign(e,{login:b.login,user_id:u.id});keep();return {data:{ok:true},error:null}}},
 rpc:async(fn,a)=>{__calls.push('rpc:'+fn);const me=db.user&&db.user.email;
  const sou=e=>db.user&&(e.user_id===db.user.id||(e.email&&e.email===me)),no=m=>({data:null,error:{message:m}}),W=me==='jack@wepill.com';
  const K=id=>T('casa_contratos').find(k=>k.casa_id===id);
  if(fn==='minhas_casas')return {data:T('casa_equipe').filter(sou).filter(e=>K(e.casa_id).situacao!=='encerrada').map(e=>{const c=T('casas').find(c=>c.id===e.casa_id);return {id:c.id,nome:c.nome,codigo:c.codigo,admin:e.admin,nome_equipe:e.nome,situacao:K(c.id).situacao,capacidade:e.admin?K(c.id).capacidade:null}}),error:null};
  if(db.offline)return no('Failed to fetch');
  const IT=id=>T('casa_itens').find(x=>x.casa_id===a.p_casa&&x.id===id),hm=()=>new Date().toTimeString().slice(0,5),D=T('casa_doses'),EV=T('casa_dose_eventos'),r=x=>{keep();return {data:JSON.parse(JSON.stringify(x)),error:null}};
  const AVS=T('casa_avisos'),NM=i=>({item_id:i.id,residente_id:i.residente_id,remedio:i.dados.nome,residente:(T('residentes').find(r=>r.id===i.residente_id)||{}).nome,em:new Date().toISOString(),casa_id:a.p_casa,id:AVS.length+1,nome:eu(a.p_casa).nome});
  if(fn==='item_pedir_suspensao'){if(!pode(a.p_casa,'dose'))return r({erro:'sua função não pede suspensão de remédio'});if(AVS.some(x=>x.tipo==='pedido'&&!x.visto_em&&x.item_id===a.p_id))return r({ok:true,ja:true});AVS.push({...NM(IT(a.p_id)),tipo:'pedido',motivo:a.p_motivo});return r({ok:true})}
  if(fn==='aviso_responder'){const x=AVS.find(x=>x.id===a.p_id);if(!pode(a.p_casa,x.tipo==='pedido'?'suspender':'arquivar'))return r({erro:'só a enfermagem ou o médico responde a um pedido de suspensão'});x.visto_em='x';return r({ok:true})}
  if(fn==='casa_abriu'){const e=eu(a.p_casa),R=T('residentes').find(x=>x.id===a.p_residente);T('casa_acessos').push({casa_id:a.p_casa,equipe_id:e.id,nome:e.nome,em:new Date().toISOString(),tipo:a.p_tipo,residente_id:a.p_residente||'',texto:a.p_tipo==='ficha'?'Abriu a ficha de '+R.nome:a.p_tipo});return r(null)}
  if(fn==='dose_registrar'){if(!pode(a.p_casa,'dose'))return r({erro:'sua função não registra doses'});const i=IT(a.p_item);if(!i||i.dados.suspenso)return r({erro:'este remédio foi suspenso'});const id=a.p_dia+'|'+a.p_item+'|'+a.p_hora,j=D.find(x=>x.id===id);if(j)return r({ja:true,dose:j,estoque:i.dados.estoque});
   if(!i.dados.horas.includes(a.p_hora))return r({erro:'a prescrição mudou: confira o horário antes de registrar'});
   {const [h,m]=a.p_hora.split(':'),x=new Date();if(a.p_status==='tomada'&&!a.p_motivo&&h*60+ +m-(x.getHours()*60+x.getMinutes())>65)return r({erro:'ainda não está na hora: para dar antes, escreva o motivo'})}
   const d={casa_id:a.p_casa,id,dia:a.p_dia,item_id:a.p_item,hora:a.p_hora,status:a.p_status,dado_por:eu(a.p_casa).nome,motivo:a.p_motivo,feito_as:hm(),atualizado_por:db.user.id,atualizado:new Date().toISOString()};D.push(d);if(d.status==='tomada'&&i.dados.estoque!=null)i.dados.estoque=Math.max(0,i.dados.estoque-(i.dados.qtd||1));EV.push({tipo:'registrada',dose:d});return r({ok:true,dose:d,estoque:i.dados.estoque})}
  if(fn==='dose_desfazer'){const d=D.find(x=>x.id===a.p_id);if(!d)return r({ok:true,ja:true});const rec=d.atualizado_por===db.user.id&&Date.now()-new Date(d.atualizado)<9e5;if(!pode(a.p_casa,'dose')||(!rec&&!pode(a.p_casa,'desfazer')))return r({erro:'depois de 15 minutos, só a enfermagem ou o médico desfaz',dose:d});if(!rec&&db.velho)return r({erro:'confirme que é você: digite a senha de novo',dose:d});if(!rec&&!a.p_motivo)return r({erro:'escreva o motivo para desfazer',dose:d});
   const i=IT(d.item_id);D.splice(D.indexOf(d),1);if(d.status==='tomada')i.dados.estoque+=(i.dados.qtd||1);EV.push({tipo:'desfeita',motivo:a.p_motivo,dose:d});return r({ok:true,estoque:i.dados.estoque})}
  const aprova=fn==='item_suspender'&&(eu(a.p_casa)||{}).admin&&AVS.some(x=>x.tipo==='pedido'&&!x.visto_em&&x.item_id===a.p_id);
  if(db.velho&&!aprova&&(fn==='item_suspender'||fn==='residente_arquivar'))return r({erro:'confirme que é você: digite a senha de novo'});
  if(fn==='item_suspender'){if(!pode(a.p_casa,'suspender'))return r({erro:'você não tem permissão para suspender remédios'});if(!a.p_motivo)return r({erro:'escreva o motivo para suspender'});IT(a.p_id).dados.suspenso={em:'x',motivo:a.p_motivo};AVS.filter(x=>x.tipo==='pedido'&&x.item_id===a.p_id).forEach(x=>x.visto_em='x');if(!eu(a.p_casa).admin)AVS.push({...NM(IT(a.p_id)),tipo:'suspenso',motivo:a.p_motivo});return r({ok:true})}
  if(fn==='residente_arquivar'){if(!pode(a.p_casa,'arquivar'))return r({erro:'só o responsável arquiva residentes'});T('residentes').find(x=>x.id===a.p_id).dados.arquivado={em:'x'};return r({ok:true})}
  if(fn==='casa_recente')return r(!db.velho);
  if(fn==='casa_ex_equipe')return r([]);
  if(fn==='casa_ativar'){Object.assign(K(a.p_casa),{situacao:'ativa',ativada_em:'2026-12-30'});keep();return {data:null,error:null}}
  if(fn.startsWith('wepill_')&&!W)return no('acesso só do WePill');
  if(fn==='wepill_casas')return {data:T('casas').map(c=>({...K(c.id),id:c.id,nome:c.nome,codigo:c.codigo,cidade:c.config.cidade,residentes:T('residentes').filter(r=>r.casa_id===c.id).length,equipe:T('casa_equipe').filter(r=>r.casa_id===c.id).length})),error:null};
  if(fn==='wepill_copias_fora')return {data:{...(db.chave||{}),casas:Object.fromEntries(T('casas').map(c=>[c.id,(db.fora||{})[c.id]||{ok:null,erro:null}]))},error:null};
  if(fn==='wepill_chave'){db.chave={digital:a.p_digital,publica:a.p_publica,criada:new Date().toISOString()};keep();return {data:null,error:null}}
  if(fn==='wepill_copias')return {data:{'casa-1':new Date().toISOString()},error:null};
  if(fn==='wepill_liberar'){const p=a.p,doc=p.cnpj.replace(/\W/g,'');if(!doc&&!p.teste)return no('preencha o CNPJ ou marque casa de teste');const o=T('casa_contratos').find(k=>doc&&k.cnpj===doc);if(o)return no('este CNPJ já está cadastrado: '+T('casas').find(c=>c.id===o.casa_id).nome);
   const n=T('casas').length+1,id='casa-'+n,codigo='K7MP4'+'XYZ'[n-1];T('casas').push({id,nome:p.nome,codigo,config:{...p.config,cidade:p.cidade}});T('casa_contratos').push({casa_id:id,cnpj:doc||null,teste:p.teste,capacidade:+p.capacidade,situacao:'aguardando',responsavel:p.responsavel,email:p.email,fone:p.fone,obs:p.obs,ativada_em:null});
   T('casa_equipe').push({casa_id:id,id:'eq'+n,nome:p.responsavel,funcao:'Responsável',turno:'Integral',fone:p.fone,email:p.email,admin:true,login:'',user_id:null});keep();return {data:{id,codigo},error:null}}
  if(fn==='wepill_contrato'){const k=K(a.p_casa);if(a.p.situacao)k.situacao=a.p.situacao==='reabrir'?(k.ativada_em?'ativa':'aguardando'):a.p.situacao;else Object.assign(k,{capacidade:+a.p.capacidade,obs:a.p.obs});keep();return {data:null,error:null}}
  return {data:null,error:null}}}}};
})();
