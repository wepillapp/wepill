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
  signOut:async()=>{db.user=null;keep();return {error:null}}},
 from:q,
 rpc:async(fn,a)=>{__calls.push('rpc:'+fn);const me=db.user&&db.user.email;
  if(fn==='minhas_casas'){const eq=T('casa_equipe').filter(e=>e.email===me);return {data:eq.map(e=>({id:e.casa_id,nome:(T('casas').find(c=>c.id===e.casa_id)||{}).nome,admin:e.admin,nome_equipe:e.nome})),error:null}}
  if(fn==='criar_casa'){const id='casa-'+(T('casas').length+1);T('casas').push({id,nome:a.p_nome,config:a.p_config,dono:db.user.id});T('casa_equipe').push({casa_id:id,id:'eq1',nome:a.p_meu_nome||me.split('@')[0],funcao:'Responsável',turno:'Integral',fone:'',email:me,admin:true});keep();return {data:id,error:null}}
  return {data:null,error:null}}}}};
})();
