/* WePill Casa · tela do WePill para abrir e acompanhar casas (usado por wepill.html) */
if(top!==self){document.documentElement.hidden=true;throw new Error('aberto dentro de outro site')}
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SIT={aguardando:['Aguardando 1º acesso','w'],ativa:['Ativa',''],encerrada:['Encerrada','x']};
let L=[],A=null,EMAIL='',confirma=0;
const fc=c=>c?c.replace(/^(.{2})(.{3})(.{3})(.{4})(.{2})$/,'$1.$2.$3/$4-$5'):'';
const erro=e=>{const m=String(e&&e.message||e||'');return /expired|invalid.*token|token/i.test(m)?'Código errado ou vencido. Confira ou peça outro.':/rate|seconds/i.test(m)?'Espere um minuto e tente de novo.':/fetch|network|load failed/i.test(m)?'Sem internet. Tente de novo.':m?m.charAt(0).toUpperCase()+m.slice(1)+'.':'Não deu certo. Tente de novo.'};
async function faz(b,msg,fn){if(b.disabled)return;b.disabled=true;$(msg).textContent='';try{await fn()}catch(e){$(msg).textContent=erro(e)}finally{b.disabled=false}}
function entrada(m){$('painel').hidden=true;$('login').hidden=false;$('p1').hidden=false;$('p2').hidden=true;$('lmsg').textContent=m||''}
async function abre(){
 try{L=await Nuvem.wepill.casas()||[]}catch(e){if(/só do WePill|permission/i.test(e.message||'')){await Nuvem.sair();return entrada('Este e-mail não é do WePill.')}throw e}
 const cp=await Nuvem.wepill.copias().catch(()=>null)||{};
 $('login').hidden=true;$('painel').hidden=false;usou();
 const at=L.filter(c=>c.situacao==='ativa').length,ag=L.filter(c=>c.situacao==='aguardando').length;
 $('resumo').textContent=`${at} ${at===1?'ativa':'ativas'} · ${ag} aguardando o primeiro acesso`;
 $('lista').innerHTML=L.map(c=>{const p=c.residentes>c.capacidade;return `<button type="button" class="casa" data-id="${esc(c.id)}"><span><b>${esc(c.nome)}</b><small>${[c.cidade,c.cnpj?fc(c.cnpj):'',c.teste?'casa de teste':''].filter(Boolean).map(esc).join(' · ')}</small></span><span class="uso"><small class="${p?'passou':''}">${c.residentes} de ${c.capacidade} residentes${p?' · passou do plano':''}</small><small>${c.equipe} na equipe · código ${esc(c.codigo)}</small><small class="${cp[c.id]&&Date.now()-new Date(cp[c.id])<1728e5?'':'passou'}">${cp[c.id]?'cópia de '+new Date(cp[c.id]).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'sem cópia de segurança ainda'}</small></span><span class="chip ${SIT[c.situacao][1]}">${SIT[c.situacao][0]}</span></button>`}).join('')||'<div class="vazio">Nenhuma casa ainda. Toque em "+ Abrir casa" depois da primeira venda.</div>'}
function ficha(c){A=c;confirma=0;$('dT').textContent=c?c.nome:'Abrir casa';$('dS').textContent=c?`Código da casa: ${c.codigo}`:'O código da casa é criado na hora de salvar.';
 ['nome','cnpj','cidade','responsavel','email','fone','capacidade','obs'].forEach(k=>$(k).value=c?(k==='cnpj'?fc(c.cnpj):c[k]??''):k==='capacidade'?10:'');
 $('teste').checked=!!(c&&c.teste);$('nome').disabled=!!c;$('cidade').disabled=!!c;$('email').disabled=!!(c&&c.ativada_em);
 $('bEnc').hidden=!c;if(c)$('bEnc').textContent=c.situacao==='encerrada'?'Reabrir casa':'Encerrar casa';$('bMsg').hidden=!c||c.situacao!=='aguardando';$('bSalva').textContent=c?'Salvar':'Abrir casa';$('fmsg').textContent='';if(!$('dlg').open)$('dlg').showModal()}
function mensagem(c){const u=new URL('./',location.href);u.search='';$('mTx').value=`Olá, ${c.responsavel.split(' ')[0]}! O sistema da ${c.nome} está pronto.\n\n1. Abra ${u.href}\n2. Toque em "Sou o responsável pela casa"\n3. Digite o seu e-mail: ${c.email}\n4. Digite o código que chega no e-mail\n\nCódigo da casa, para a sua equipe entrar: ${c.codigo}`;
 $('mW').hidden=!c.fone;$('mW').onclick=()=>{let n=c.fone.replace(/\D/g,'');if(n.length<=11)n='55'+n;open('https://wa.me/'+n+'?text='+encodeURIComponent($('mTx').value),'_blank','noopener')};$('dm').showModal()}
$('login').addEventListener('submit',e=>{e.preventDefault();($('p1').hidden?$('bEnt'):$('bCod')).click()});
$('bCod').addEventListener('click',e=>{e.preventDefault();faz($('bCod'),'lmsg',async()=>{EMAIL=$('em').value.trim().toLowerCase();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(EMAIL))throw new Error('Escreva um e-mail válido');await Nuvem.enviarCodigo(EMAIL);$('p1').hidden=true;$('p2').hidden=false;$('cod').focus()})});
$('bEnt').addEventListener('click',e=>{e.preventDefault();faz($('bEnt'),'lmsg',async()=>{await Nuvem.confirmar(EMAIL,$('cod').value.replace(/\D/g,''));$('cod').value='';await abre()})});
$('bVolta').addEventListener('click',()=>entrada());
$('bSair').addEventListener('click',async()=>{await Nuvem.sair();L=[];$('lista').innerHTML='';entrada()});
$('bNova').addEventListener('click',()=>ficha(null));$('bFecha').addEventListener('click',()=>$('dlg').close());
$('lista').addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(b)ficha(L.find(c=>c.id===b.dataset.id))});
$('f').addEventListener('submit',e=>{e.preventDefault();faz($('bSalva'),'fmsg',async()=>{
 const v={};['nome','cnpj','cidade','responsavel','email','fone','capacidade','obs'].forEach(k=>v[k]=$(k).value.trim());v.teste=$('teste').checked;
 const n=+v.capacidade;if(!(n>=1&&n<=1000))throw new Error('Preencha quantos residentes foram contratados');
 if(A){await Nuvem.wepill.contrato(A.id,v);$('dlg').close();return abre()}
 const r=await Nuvem.wepill.liberar({...v,config:{cap:0,graus:['I','II','III'],padrao:['A','B','C'],reav:90,rt:''}});await abre();$('dlg').close();mensagem(L.find(c=>c.id===r.id))})});
$('bEnc').addEventListener('click',()=>faz($('bEnc'),'fmsg',async()=>{
 if(A.situacao!=='encerrada'&&!confirma){confirma=1;$('bEnc').textContent='Toque de novo para encerrar';$('fmsg').textContent='Ninguém da casa vai conseguir entrar. Nada é apagado e dá para reabrir.';return}
 await Nuvem.wepill.contrato(A.id,{situacao:A.situacao==='encerrada'?'reabrir':'encerrada'});$('dlg').close();await abre()}));
$('bMsg').addEventListener('click',()=>{$('dlg').close();mensagem(A)});
$('mF').addEventListener('click',()=>$('dm').close());
$('mC').addEventListener('click',()=>{const t=$('mTx');(navigator.clipboard?navigator.clipboard.writeText(t.value):Promise.reject()).then(()=>{$('mC').textContent='Copiado';setTimeout(()=>$('mC').textContent='Copiar',1800)}).catch(()=>t.select())});
/* 15 minutos sem uso: encerra o login */
const USO='wepill-painel-uso',usou=()=>localStorage.setItem(USO,Date.now()),parado=()=>Date.now()-(+localStorage.getItem(USO)||0)>(Nuvem.cfg.trava||300000)*3;
['pointerdown','keydown','wheel','touchmove'].forEach(k=>addEventListener(k,()=>{if(!$('painel').hidden)usou()},{passive:true,capture:true}));
const fecha=async()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());L=[];$('lista').innerHTML='';entrada('Tela bloqueada por falta de uso. Entre de novo.');await Nuvem.sair()};
const confere=()=>{if(!$('painel').hidden&&parado())fecha()};setInterval(confere,Nuvem.cfg.trava?100:5000);addEventListener('visibilitychange',confere);
Nuvem.sessao().then(u=>u?parado()?fecha():abre():entrada()).catch(e=>entrada(erro(e)));
