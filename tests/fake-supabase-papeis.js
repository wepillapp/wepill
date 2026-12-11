/* servidor falso para tests/familia-papeis.js: família de 3 com papéis */
window.__calls=[];
window.supabase={createClient(){const who=localStorage.getItem('fake-who')||'u-dono',semColuna=localStorage.getItem('fake-semcol')==='1';
 const st=window.__st={user:{id:who,email:who==='u-dono'?'jack@exemplo.com':'',is_anonymous:who!=='u-dono'},fid:'f1',pe:{'u-mae':false,'u-karen':true}};
 const NOMES={'u-dono':'Jack Alcântara','u-mae':'Lúcia Alcântara','u-karen':'Karen'};
 const IT={'u-dono':[['a','Losartana',['08:00','20:00']]],'u-mae':[['b','Puran T4',['06:30']],['d','Metformina',['12:00','19:00']],['c','Sinvastatina',['21:00']]],'u-karen':[['e','Vitamina D',['09:00']]]};
 const q=(table)=>{const f={};const o={select(){return o},eq(k,v){f[k]=v;return o},in(){return o},gte(){return o},lt(){return o},order(){return o},upsert(){return Promise.resolve({error:null})},update(){return o},
  then(res){let data=[];
   if(table==='membros')data=['u-dono','u-mae','u-karen'].map(u=>{const r={familia_id:'f1',user_id:u,papel:u==='u-dono'?'responsavel':'membro',apelido:''};if(!semColuna)r.pode_editar=u==='u-dono'?false:st.pe[u];return r});
   if(table==='perfis')data=Object.entries(NOMES).map(([id,nome])=>({id,nome}));
   if(table==='itens'){const us=f.user_id?[f.user_id]:Object.keys(IT);data=us.flatMap(u=>(IT[u]||[]).map(([id,nome,horas])=>({user_id:u,item_id:id,dados:{nome,dose:'',cat:'remedio',horas}})))}
   if(table==='convites')data=[];
   return Promise.resolve({data,error:null}).then(res)}};return o};
 return {auth:{onAuthStateChange(){},getSession:async()=>({data:{session:localStorage.getItem('fake-in')?{user:st.user}:null}}),signOut:async()=>({error:null})},
  from:q,channel(){const c={on(){return c},subscribe(){return c}};return c},removeChannel(){},
  rpc:async(fn,a)=>{__calls.push('rpc:'+fn+':'+JSON.stringify(a||{}));
   if(fn==='minha_familia')return {data:'f1',error:null};
   if(fn==='meu_plano')return {data:{plano:'familia',ate:'2099-12-31'},error:null};
   if(fn==='definir_pode_editar'){if(st.user.id!=='u-dono')return {data:null,error:{message:'só quem gerencia a família muda isso'}};st.pe[a.p_user]=!!a.p_valor;return {data:null,error:null}}
   return {data:null,error:null}}}}};
