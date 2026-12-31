/* Servidor falso para o Módulo Casa: tabelas em memória (guardadas no localStorage, para sobreviver a recarregar). */
(function(){
const K='fake-casa-db',load=()=>{try{return JSON.parse(localStorage.getItem(K))||{}}catch(e){return {}}},db=load(),keep=()=>localStorage.setItem(K,JSON.stringify(db));
db.tables=db.tables||{};db.user=db.user||null;window.__calls=[];window.__db=db;
const T=t=>db.tables[t]=db.tables[t]||[];
function q(t){const f=[];let op='select',payload=null,single=false;const o={
 select(){return o},eq(c,v){f.push(r=>String(r[c])===String(v));return o},gte(c,v){f.push(r=>r[c]>=v);return o},in(c,vs){f.push(r=>vs.includes(r[c]));return o},single(){single=true;return o},
 upsert(rows){op='upsert';payload=rows;return o},update(v){op='update';payload=v;return o},delete(){op='delete';return o},
 then(res,rej){return Promise.resolve().then(()=>{if(db.offline)return {data:null,error:{message:'Failed to fetch'}};const L=T(t);__calls.push(op+':'+t);
  if(op==='upsert'){payload.forEach(r=>{const i=L.findIndex(x=>x.casa_id===r.casa_id&&x.id===r.id);if(i>=0)L[i]={...L[i],...r};else L.push({...r})});keep();return {data:null,error:null}}
  const hit=L.filter(r=>f.every(fn=>fn(r)));
  if(op==='update'){hit.forEach(r=>Object.assign(r,payload));keep();return {data:null,error:null}}
  if(op==='delete'){db.tables[t]=L.filter(r=>!hit.includes(r));keep();return {data:null,error:null}}
  return {data:single?hit[0]||null:hit.map(r=>JSON.parse(JSON.stringify(r))),error:null}}).then(res,rej)}};return o}
window.supabase={createClient(){return {
 auth:{getSession:async()=>({data:{session:db.user?{user:db.user}:null}}),
  signInWithOtp:async a=>{__calls.push('otp:'+a.email);return {data:{},error:null}},
  verifyOtp:async a=>{__calls.push('verify:'+a.token);if(a.token!=='12345678')return {data:{},error:{message:'Token has expired or is invalid'}};db.user={id:'u-'+a.email,email:a.email};keep();return {data:{user:db.user},error:null}},
  signInWithPassword:async a=>{__calls.push('senha:'+a.email);const u=(db.usuarios||[]).find(x=>x.email===a.email&&x.senha===a.password);if(!u)return {data:{},error:{message:'Invalid login credentials'}};db.user={id:u.id,email:u.email};keep();return {data:{user:db.user},error:null}},
  updateUser:async a=>{const u=(db.usuarios||[]).find(x=>x.id===db.user.id);if(u.senha===a.password)return {data:{},error:{message:'New password should be different from the old password.'}};u.senha=a.password;keep();return {data:{},error:null}},
  signOut:async()=>{db.user=null;keep();return {error:null}}},
 from:q,
 functions:{invoke:async(fn,{body:b})=>{__calls.push('fn:'+fn);const e=T('casa_equipe').find(x=>x.casa_id===b.casa&&x.id===b.equipe_id),c=T('casas').find(x=>x.id===b.casa);
  if(!e)return {data:{erro:'Profissional não encontrado. Salve o cadastro e tente de novo.'},error:null};
  db.usuarios=(db.usuarios||[]).filter(u=>u.id!==e.user_id);const u={id:'p-'+Math.random().toString(36).slice(2),email:b.login+'.'+c.codigo.toLowerCase()+'@equipe.casa.wepill.com.br',senha:b.senha};
  db.usuarios.push(u);Object.assign(e,{login:b.login,user_id:u.id,senha_provisoria:true});keep();return {data:{ok:true},error:null}}},
 rpc:async(fn,a)=>{__calls.push('rpc:'+fn);const me=db.user&&db.user.email;
  const sou=e=>db.user&&(e.user_id===db.user.id||(e.email&&e.email===me)),no=m=>({data:null,error:{message:m}}),W=me==='jack@wepill.com';
  const K=id=>T('casa_contratos').find(k=>k.casa_id===id);
  if(fn==='minhas_casas')return {data:T('casa_equipe').filter(sou).filter(e=>K(e.casa_id).situacao!=='encerrada').map(e=>{const c=T('casas').find(c=>c.id===e.casa_id);return {id:c.id,nome:c.nome,codigo:c.codigo,admin:e.admin,nome_equipe:e.nome,senha_provisoria:!!e.senha_provisoria,situacao:K(c.id).situacao,capacidade:e.admin?K(c.id).capacidade:null}}),error:null};
  if(fn==='casa_senha_trocada'){T('casa_equipe').filter(e=>e.user_id===db.user.id).forEach(e=>e.senha_provisoria=false);keep();return {data:null,error:null}}
  if(fn==='casa_ativar'){Object.assign(K(a.p_casa),{situacao:'ativa',ativada_em:'2026-12-30'});keep();return {data:null,error:null}}
  if(fn.startsWith('wepill_')&&!W)return no('acesso só do WePill');
  if(fn==='wepill_casas')return {data:T('casas').map(c=>({...K(c.id),id:c.id,nome:c.nome,codigo:c.codigo,cidade:c.config.cidade,residentes:T('residentes').filter(r=>r.casa_id===c.id).length,equipe:T('casa_equipe').filter(r=>r.casa_id===c.id).length})),error:null};
  if(fn==='wepill_liberar'){const p=a.p,doc=p.cnpj.replace(/\W/g,'');if(!doc&&!p.teste)return no('preencha o CNPJ ou marque casa de teste');const o=T('casa_contratos').find(k=>doc&&k.cnpj===doc);if(o)return no('este CNPJ já está cadastrado: '+T('casas').find(c=>c.id===o.casa_id).nome);
   const n=T('casas').length+1,id='casa-'+n,codigo='K7MP4'+'XYZ'[n-1];T('casas').push({id,nome:p.nome,codigo,config:{...p.config,cidade:p.cidade}});T('casa_contratos').push({casa_id:id,cnpj:doc||null,teste:p.teste,capacidade:+p.capacidade,situacao:'aguardando',responsavel:p.responsavel,email:p.email,fone:p.fone,obs:p.obs,ativada_em:null});
   T('casa_equipe').push({casa_id:id,id:'eq'+n,nome:p.responsavel,funcao:'Responsável',turno:'Integral',fone:p.fone,email:p.email,admin:true,login:'',user_id:null});keep();return {data:{id,codigo},error:null}}
  if(fn==='wepill_contrato'){const k=K(a.p_casa);if(a.p.situacao)k.situacao=a.p.situacao==='reabrir'?(k.ativada_em?'ativa':'aguardando'):a.p.situacao;else Object.assign(k,{capacidade:+a.p.capacidade,obs:a.p.obs});keep();return {data:null,error:null}}
  return {data:null,error:null}}}}};
})();
