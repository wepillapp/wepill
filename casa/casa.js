/* WePill Casa · telas do sistema da casa (usado por index.html). Fica em arquivo próprio por causa da política de conteúdo (CSP). */
if(top!==self){document.documentElement.hidden=true;throw new Error('aberto dentro de outro site')}
{
const SHEETS=[
 {id:'A',nome:'Autocuidado e higiene',dims:[1,2,3,6,7]},
 {id:'B',nome:'Mobilidade e segurança',dims:[4,5,10]},
 {id:'C',nome:'Cognição e medicamentos',dims:[8,9]}];
const DIMS={1:['Banho','Consegue tomar banho e realizar sua higiene corporal?'],2:['Vestir-se','Consegue vestir e trocar suas roupas?'],3:['Alimentação','Consegue alimentar-se com segurança e autonomia?'],4:['Transferências','Consegue levantar, sentar e transferir-se entre cama e cadeira?'],5:['Locomoção','Consegue caminhar ou deslocar-se com segurança?'],6:['Uso do banheiro','Consegue usar o banheiro e realizar a higiene após as eliminações?'],7:['Continência','Apresenta controle urinário e intestinal?'],8:['Cognição e orientação','Apresenta orientação, compreensão e comportamento que permitam uma rotina segura?'],9:['Medicamentos','Consegue seguir a rotina de medicamentos sem auxílio de terceiros?'],10:['Segurança / quedas','Consegue permanecer em segurança sem supervisão frequente?']};
const OPTS=[[1,'Independente','Executa sem ajuda'],[2,'Ajuda parcial','Precisa de apoio/supervisão'],[3,'Ajuda integral','Precisa de ajuda contínua']];
const GRAUS=[['I','Independente, mesmo usando equipamentos de autoajuda.'],['II','Dependência em até três atividades de autocuidado, sem comprometimento cognitivo ou com alteração controlada.'],['III','Assistência em todas as atividades de autocuidado e/ou comprometimento cognitivo.']];
const KEY='casa-prototipo-v5';
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>ymd(new Date());
const addDays=(s,n)=>{const [y,m,d]=s.split('-').map(Number);return ymd(new Date(y,m-1,d+n))};
const br=s=>s?esc(String(s).split('-').reverse().join('/')):'';
const ini=n=>n.split(/\s+/).filter(w=>w.length>2||w===n).slice(0,2).map(w=>w[0]).join('').toUpperCase()||'?';
const uid=()=>(crypto.randomUUID?crypto.randomUUID().replace(/-/g,''):Math.random().toString(36).slice(2)+Date.now().toString(36)).slice(0,12);

function seed(){
 const t=today();
 const M=(nome,dose,horas,o={})=>normMed({id:uid(),nome,dose,horas,cat:'remedio',qtd:1,unid:'comprimidos',dias:[1,1,1,1,1,1,1],aviso80:true,src:'cmed',...o});
 const mk=(dias,notas,pl,grau,av)=>({id:uid(),data:addDays(t,-dias),avaliador:av,notas,planilhas:pl,grau,resp:'Enf. Juliano Mendes',just:'',alertas:''});
 const all=['A','B','C'];
 return{view:'inicio',sel:null,user:'',
  casa:{nome:'Casa de Repouso Sagrado Coração',cidade:'Maringá - PR',cap:24,graus:['I','II','III'],padrao:all,reav:90,rt:'Enf. Juliano Mendes'},
  res:[
   {id:uid(),nome:'Maria Aparecida Souza',idade:84,quarto:'3',sexo:'F',cpf:'',entrada:addDays(t,-410),conv:'Unimed',alerg:'Dipirona',obs:'Hipertensão, usa andador.',
    cont:[{id:uid(),nome:'Cláudia Souza',par:'Filha',fone:'(44) 99999-0001',resp:true},{id:uid(),nome:'Marcos Souza',par:'Filho',fone:'(44) 99999-0002',resp:false}],
    meds:[M('Losartana','50 mg',['08:00','20:00'],{estoque:18,emb:30,sub:'losartana potássica',para:'Controlar a pressão alta.',como:'Com ou sem comida.'}),M('AAS','100 mg',['12:00'],{estoque:4,emb:30,sub:'ácido acetilsalicílico',para:'Prevenir trombose.',como:'Depois do almoço.'})],
    cons:[{id:uid(),data:addDays(t,3),hora:'09:30',esp:'Cardiologia',prof:'Dr. Paulo Reis',local:'Clínica Coração',d1:true,h2:true,acomp:'Cláudia Souza',obs:'Levar o último eletrocardiograma.'}],
    planilhas:all,grau:'II',avals:[mk(12,{1:2,2:2,3:1,4:1,5:2,6:2,7:1,8:1,9:2,10:2},all,'II','Cuidadora Ana')]},
   {id:uid(),nome:'José Ferreira Lima',idade:79,quarto:'7',sexo:'M',cpf:'',entrada:addDays(t,-200),conv:'SUS',alerg:'',obs:'Diabetes tipo 2.',
    cont:[{id:uid(),nome:'Paulo Lima',par:'Filho',fone:'(44) 99999-0003',resp:true}],
    meds:[M('Metformina','850 mg',['07:00','19:00'],{estoque:50,emb:60,sub:'cloridrato de metformina',para:'Controlar o açúcar no sangue.',como:'Junto com a refeição.'})],
    cons:[{id:uid(),data:addDays(t,8),hora:'14:00',esp:'Endocrinologia',prof:'Dra. Ana Lopes',local:'UBS Centro',d1:true,h2:true,obs:'Jejum de 8 horas para o exame de sangue.'}],
    planilhas:all,grau:'I',avals:[mk(40,{1:1,2:1,3:1,4:1,5:1,6:1,7:1,8:1,9:2,10:1},all,'I','Cuidador Bruno')]},
   {id:uid(),nome:'Tereza Lima Castro',idade:91,quarto:'2',sexo:'F',cpf:'',entrada:addDays(t,-900),conv:'Particular',alerg:'Penicilina',obs:'Alzheimer moderado.',
    cont:[{id:uid(),nome:'Rosa Castro',par:'Sobrinha',fone:'(44) 99999-0004',resp:true}],
    meds:[M('Donepezila','10 mg',['21:00'],{estoque:22,emb:30,sub:'cloridrato de donepezila',para:'Tratar a doença de Alzheimer.',como:'À noite, antes de dormir.'}),M('Vitamina D3','200 UI/gota',['08:00'],{cat:'vitamina',qtd:10,unid:'gotas',estoque:240,emb:400,sub:'colecalciferol',como:'Com o café da manhã.'})],
    cons:[{id:uid(),data:addDays(t,1),hora:'10:00',esp:'Geriatria',prof:'Dr. Lucas Prado',local:'Na casa',d1:true,h2:true,acomp:'Juliano Mendes'}],
    planilhas:all,grau:'III',avals:[mk(120,{1:3,2:3,3:2,4:3,5:3,6:3,7:2,8:3,9:3,10:3},all,'III','Cuidadora Ana')]},
   {id:uid(),nome:'Antônio Pereira',idade:76,quarto:'9',sexo:'M',cpf:'',entrada:addDays(t,-3),conv:'Unimed',alerg:'',obs:'Chegou esta semana, pós-AVC.',
    cont:[{id:uid(),nome:'Lúcia Pereira',par:'Esposa',fone:'(44) 99999-0005',resp:true}],
    meds:[M('Clopidogrel','75 mg',['08:00'],{estoque:26,emb:28,sub:'bissulfato de clopidogrel',para:'Prevenir novo AVC.'}),M('Omeprazol','20 mg',['07:00'],{estoque:12,emb:28,sub:'omeprazol',como:'Em jejum, 30 minutos antes do café.'})],cons:[],
    planilhas:all,grau:'',avals:[]}
  ],draft:null,tab:'resumo',dadas:{},
  equipe:[{id:uid(),nome:'Juliano Mendes',funcao:'Enfermeiro(a) RT',turno:'Integral',fone:'(44) 99888-0001',email:'juliano@sagradocoracao.com.br'},{id:uid(),nome:'Ana Ribeiro',funcao:'Cuidador(a)',turno:'Manhã',fone:'(44) 99888-0002',email:''},{id:uid(),nome:'Bruno Alves',funcao:'Cuidador(a)',turno:'Noite',fone:'(44) 99888-0003',email:''},{id:uid(),nome:'Patrícia Gomes',funcao:'Técnico(a) de enfermagem',turno:'Tarde',fone:'(44) 99888-0004',email:''}],
  quartos:[['1',2,'Duplo'],['2',1,'Individual'],['3',2,'Duplo'],['4',2,'Duplo'],['5',1,'Individual'],['6',2,'Duplo'],['7',1,'Individual'],['8',2,'Duplo'],['9',2,'Duplo, adaptado']].map(q=>({id:uid(),num:q[0],leitos:q[1],tipo:q[2]}))};
}
/* demonstração (?demo): dados de exemplo só neste aparelho. Sem ?demo: dados da casa no Supabase. */
const DEMO=new URLSearchParams(location.search).has('demo')||!window.Nuvem;
const CASA_PADRAO={cidade:'',cap:0,graus:['I','II','III'],padrao:['A','B','C'],reav:90,rt:''};
const vazio=()=>({view:'inicio',sel:null,user:'',casa:{nome:'WePill Casa',...CASA_PADRAO},res:[],draft:null,tab:'resumo',dadas:{},equipe:[],quartos:[]});
let S,PRONTO=false;
if(DEMO){try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}if(!S||!S.casa)S=seed()}else S=vazio();
const save=()=>{if(DEMO){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}else if(PRONTO&&S.user)Nuvem.salvar(S)};
const podeEquipe=()=>DEMO||Nuvem.admin;
/* a tela só avisa; quem decide é o banco (supabase/19-casa-seguranca.sql) */
const pode=a=>DEMO||Nuvem.pode(a);
const podeOuAvisa=a=>{if(pode(a))return true;toast(Nuvem.faltaConselho&&/prescricao|dose|avaliacao|desfazer/.test(a)?'Informe o seu registro (COREN, CRM...) em Equipe para usar esta parte':Nuvem.admin&&/prescricao|dose|avaliacao/.test(a)?'Só para profissionais de saúde. Se for o seu caso, mude a sua função em Equipe':'Sua função não permite isso. Fale com o responsável da casa');return false};
const EXIGE={novo:'residente',editar:'residente',subNovo:'residente',subEdit:'residente',plOpen:'avaliacao',avaliar:'avaliacao',salvarAval:'avaliacao',medNovo:'prescricao',medNovoG:'prescricao',medEdit:'prescricao',novoQt:'quarto',editQt:'quarto',dose:'dose',dosePula:'dose',doseUndo:'dose',doseTodos:'dose'};
/* a logo do Sagrado Coração é só da demonstração; casa real usa o ícone do WePill */
const LOGO0=DEMO?'logo-casa.webp':'../app/icon-192.png';
/* logo: a da casa (Perfil da casa) ou o ícone padrão */
const logoOk=u=>/^logos\/[a-z0-9-]+\.(webp|png)$|^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(u||'');
const logoDe=()=>(S&&S.casa&&logoOk(S.casa.logo)&&S.casa.logo)||LOGO0;const pintaLogo=()=>{const u=logoDe();document.querySelectorAll('.llogo,.clogo').forEach(i=>{if(i.getAttribute('src')!==u)i.src=u;i.classList.toggle('custom',u!==LOGO0)})};pintaLogo();
let q='';
const toast=m=>{const t=$('toast');t.textContent=m;if(t.showPopover){if(t.matches(':popover-open'))t.hidePopover();t.showPopover()} /* por cima de qualquer janela aberta */
 t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),document.querySelector('dialog[open]')?4500:2200)};

const dimsOf=pl=>SHEETS.filter(s=>pl.includes(s.id)).flatMap(s=>s.dims);
function score(notas,pl){const d=dimsOf(pl),v=d.map(i=>+(notas||{})[i]).filter(x=>x===1||x===2||x===3);const sum=v.reduce((a,b)=>a+b,0);return{n:v.length,tot:d.length,sum,max:d.length*3,avg:v.length?sum/v.length:0}}
const KATZ=[1,2,3,4,6,7];
function calcGrau(notas,pl){
 if(pl.length<3)return{g:null,why:['O grau é calculado com as 3 planilhas juntas. Marque as três acima.']};
 const falta=dimsOf(pl).filter(d=>!notas[d]).length;
 if(falta)return{g:null,why:[`Faltam ${falta} ${falta>1?'perguntas':'pergunta'} para calcular o grau.`]};
 const depD=KATZ.filter(d=>notas[d]>=2),dep=depD.map(d=>DIMS[d][0]),integ=depD.filter(d=>notas[d]===3).map(d=>DIMS[d][0]),cog=notas[8],why=[];
 why.push(dep.length?`${dep.length} de 6 atividades de autocuidado com ajuda: ${dep.join(', ')}${integ.length?` (ajuda integral em ${integ.join(', ')})`:' (todas com ajuda parcial)'}.`:'Nenhuma atividade de autocuidado precisa de ajuda.');
 why.push(cog===3?'Cognição: comprometimento importante (nota 3).':cog===2?'Cognição: alteração com apoio/supervisão (nota 2).':'Cognição: sem alteração (nota 1).');
 let g;
 if(cog===3||dep.length===6)g='III';
 else if(dep.length>=4){g=integ.length>=2?'III':'II';why.push(`A RDC define o Grau II até 3 atividades e o Grau III em todas as 6. Com ${dep.length}, o grau segue a intensidade: ${g==='III'?'há ajuda integral em 2 ou mais, então fica no Grau III':'a ajuda é quase toda parcial, então fica no Grau II'}. Confirme com o RT.`)}
 else g=dep.length||cog===2?'II':'I';
 const ext=[5,9,10].filter(d=>notas[d]>=2).map(d=>DIMS[d][0]);
 if(ext.length)why.push(`Atenção também a: ${ext.join(', ')}.`);
 return{g,why};
}
function indice(sc){if(!sc.n||sc.n<sc.tot)return null;const a=sc.avg;return a<=1.3?['Baixa','']:a<=2?['Moderada','warn']:['Alta','bad']}
const last=r=>r.avals[r.avals.length-1];
const vencida=r=>{const l=last(r);return !l||addDays(l.data,S.casa.reav)<today()};
const grauChip=g=>g?`<span class="chip g${esc(g)}">Grau ${esc(g)}</span>`:`<span class="chip n">Grau a definir</span>`;

const HIST=[];let NAVC=null,VOLTANDO=false;
const TELAS={inicio:'Início',res:'Residentes',pl:'Planilhas',meds:'Remédios do dia',agenda:'Agenda',equipe:'Equipe',quartos:'Quartos',casa:'Perfil da casa',guia:'Orientações',mais:'Mais',fam:'Familiares',aval:'Planilhas'};
function nomeTela(t){if((t.view==='res'||t.view==='aval')&&t.sel){const r=S.res.find(x=>x.id===t.sel);if(r)return (t.view==='aval'?'Planilhas de ':'')+r.nome.split(' ')[0]}return TELAS[t.view]||'Voltar'}
function voltarTela(){const t=HIST.pop();if(!t)return;if(S.view==='aval')S.draft=null;document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 if(t.view==='aval'&&!S.draft){const r=S.res.find(x=>x.id===t.sel);if(r){VOLTANDO=true;S.sel=r.id;startAval(r);return}t.view='res'}
 S.view=t.view;S.sel=t.sel;if(t.view==='res'&&t.sel)S.tab=S.tab||'resumo';VOLTANDO=true;render();scrollTo(0,0)}
addEventListener('popstate',()=>{if(HIST.length)voltarTela()});
/* cada ficha aberta fica anotada uma vez, até a pessoa sair dela */
let FICHA=null;
function anotaFicha(){const f=(S.view==='res'||S.view==='aval')&&S.sel||null;if(f!==FICHA){FICHA=f;if(f&&!DEMO&&PRONTO)Nuvem.abriu('ficha',f)}}
function render(){anotaFicha();
 $('brandName').textContent=S.casa.nome;$('lName').textContent=S.casa.nome;pintaLogo();
 document.body.classList.toggle('out',!S.user);
 document.querySelectorAll('nav button[data-v]').forEach(b=>b.setAttribute('aria-current',String(b.dataset.v===(S.view==='aval'?'pl':S.view))));
 const m=$('main');m.classList.toggle('anim',S.view!==render.last);render.last=S.view;
 const V={meds:viewMeds,agenda:viewAgenda,equipe:viewEquipe,quartos:viewQuartos,mais:viewMais,fam:viewFam};
 /* regra: toda tela tem Voltar, que volta para a tela anterior, uma de cada vez (como o voltar do celular) */
 const cur={view:S.view,sel:S.view==='res'||S.view==='aval'?S.sel:null};
 if(S.user&&!VOLTANDO&&NAVC&&(NAVC.view!==cur.view||NAVC.sel!==cur.sel)){HIST.push(NAVC);try{history.pushState({casa:HIST.length},'')}catch(e){}}
 VOLTANDO=false;NAVC=S.user?cur:null;if(!S.user)HIST.length=0;
 const prev=HIST[HIST.length-1];
 m.innerHTML=(prev?`<button class="voltar" data-a="voltarTela" aria-label="Voltar para ${esc(nomeTela(prev))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>${esc(nomeTela(prev))}</button>`:'')+(V[S.view]?V[S.view]():S.view==='casa'?viewCasa():S.view==='guia'?viewGuia():S.view==='aval'?viewAval():S.view==='inicio'?viewInicio():S.view==='pl'?viewPl():viewRes());
 if(S.view==='casa'&&!podeEquipe()){m.querySelectorAll('[data-c],[data-cg],[data-cp],#cLogo').forEach(x=>x.disabled=true);m.querySelector('.top p')?.insertAdjacentHTML('beforeend',' · só o responsável da casa muda este perfil')}
 save();
}

const IC={sino:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',busca:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',pl:'<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/>',novo:'<circle cx="10" cy="8" r="4"/><path d="M3 21c0-4 3-6 7-6M18 14v6M15 17h6"/>',pend:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',res:'<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M17 11a3 3 0 1 0 0-6M22 20c0-3-2-5-5-5"/>',casa:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M9 21v-6h6v6"/>',guia:'<path d="M4 4h11l5 5v11H4z"/><path d="M8 12h8M8 16h6"/>',rem:'<rect x="3" y="9" width="18" height="7" rx="3.5" transform="rotate(-35 12 12.5)"/><path d="M9.5 8.5l5 7"/>',cons:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',fam:'<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',eq:'<circle cx="12" cy="7" r="4"/><path d="M5 21c0-4 3-7 7-7s7 3 7 7M12 14v4M10 16h4"/>',qt:'<path d="M3 18v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6M3 18h18M3 21v-3M21 21v-3M7 10V7a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v3"/>',out:'<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l4-4-4-4M14 12H4"/>',scan:'<path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2M8 8v8M11 8v8M14 8v8M17 8v8"/>',cam:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'};
const svg=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;
const saud=()=>{const h=new Date().getHours();return h<12?'Bom dia':h<18?'Boa tarde':'Boa noite'};
/* busca geral: qualquer palavra ou código salvo (nome, quarto, CPF, remédio, código de barras, consulta, familiar, equipe) */
const fold=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function buscaTudo(q){const v=fold(q).trim();if(!v)return '';const dig=v.replace(/\D/g,''),hit=(...xs)=>xs.some(x=>{const f=fold(x);return f&&(f.includes(v)||(dig.length>=3&&f.replace(/\D/g,'').includes(dig)&&/^[\d\s.\-\/()]+$/.test(v)))});
 const o=[],add=(tipo,t,sub,attrs)=>o.push(`<button class="res" ${attrs}><span class="av" style="font-size:12px">${tipo}</span><span><b>${esc(t)}</b><small>${esc(sub)}</small></span></button>`);
 S.res.forEach(r=>{
  if(hit(r.nome,'quarto '+r.quarto,r.quarto,r.cpf,r.conv,r.alerg,r.obs,r.grau&&'grau '+r.grau))add('Res',r.nome,`Quarto ${r.quarto||'-'} · ${r.idade||'?'} anos${r.alerg?' · alergia: '+r.alerg:''}`,`data-a="buscaAbre" data-id="${esc(r.id)}" data-t="dados"`);
  (r.meds||[]).forEach(m=>{if(hit(m.nome,m.sub,m.ean,m.dose,m.para,m.obs))add('Rem',`${m.nome} ${m.dose||''}`,`${r.nome} · ${(m.horas||[]).join(', ')}${m.ean?' · código '+m.ean:''}`,`data-a="buscaAbre" data-id="${esc(r.id)}" data-t="meds"`)});
  (r.cons||[]).forEach(c=>{if(hit(c.prof,c.esp,c.local,c.obs,c.acomp,br(c.data),c.data))add('Cons',`${c.esp||'Consulta'} · ${br(c.data)} ${c.hora||''}`,`${r.nome} · ${c.prof||''}${c.local?' · '+c.local:''}`,`data-a="buscaAbre" data-id="${esc(r.id)}" data-t="cons"`)});
  (r.cont||[]).forEach(c=>{if(hit(c.nome,c.fone,c.par))add('Fam',c.nome,`${c.par||'Familiar'} de ${r.nome} · ${c.fone||''}`,`data-a="buscaAbre" data-id="${esc(r.id)}" data-t="cont"`)})});
 S.equipe.forEach(p=>{if(hit(p.nome,p.email,p.fone,p.funcao,p.turno))add('Eq',p.nome,`${p.funcao||''} · ${p.turno||''}${p.email?' · '+p.email:''}`,`data-a="go" data-to="equipe"`)});
 S.quartos.forEach(q=>{if(hit('quarto '+q.num,q.tipo))add('Qto','Quarto '+q.num,`${q.leitos} leito(s) · ${q.tipo||''} · ${occ(q).map(r=>r.nome).join(', ')||'livre'}`,`data-a="go" data-to="quartos"`)});
 return o.length?o.slice(0,30).join('')+(o.length>30?`<p class="meta">Mostrando 30 de ${o.length}. Escreva mais para filtrar.</p>`:''):'<p class="meta">Nada encontrado com essa palavra.</p>'}
function resRow(r){const l=last(r);return `<button class="res" data-a="sel" data-id="${esc(r.id)}" aria-current="false"><span class="av">${esc(ini(r.nome))}</span><span><b>${esc(r.nome)}</b><small>Quarto ${esc(r.quarto)} · ${esc(r.idade)} anos · ${l?'avaliado em '+br(l.data):'sem avaliação'}</small></span><span class="row" style="flex-direction:column;align-items:flex-end;gap:4px">${grauChip(r.grau)}${vencida(r)?'<span class="chip bad">Avaliar</span>':''}</span></button>`}
function viewInicio(){
 const pend=S.res.filter(vencida).length;
 const T=[['busca','Buscador','Achar um residente','busca'],['pl','Planilhas','Avaliar e calcular o grau','pl',null,'--c:var(--sky);--ci:var(--skyi)'],['novo','Novo residente','Cadastro em 1 minuto','novo'],['pend','Avaliações pendentes','Sem avaliação ou vencidas','pl',pend,'--c:var(--rs);--ci:var(--ri)'],['res','Residentes',`${S.res.length} cadastrados`,'res'],['casa','Perfil da casa','Graus, prazos e módulos','casa',null,'--c:var(--lav);--ci:var(--lavi)'],['guia','Orientações','Como preencher','guia',null,'--c:var(--as);--ci:var(--ai)'],['rem','Remédios do dia',`${dosesHoje().filter(d=>!d.st).length} doses a dar hoje`,'meds',null,'--c:var(--gs)'],['cons','Agenda',`${proxCons().length} consultas marcadas`,'agenda',null,'--c:var(--sky);--ci:var(--skyi)'],['fam','Familiares',`${S.res.reduce((a,r)=>a+(r.cont||[]).length,0)} contatos`,'fam',null,'--c:var(--rs);--ci:var(--ri)'],['eq','Equipe',`${S.equipe.length} profissionais`,'equipe',null,'--c:var(--lav);--ci:var(--lavi)'],['qt','Quartos',`${ocupados()} de ${S.quartos.reduce((a,q)=>a+ +q.leitos,0)} leitos ocupados`,'quartos',null,'--c:var(--as);--ci:var(--ai)']];
 return `<div class="hello"><img src="${esc(logoDe())}" alt=""><div><h1>${saud()}, ${esc(S.user)}</h1><p>${esc(S.casa.nome)}</p></div><button class="btn line" data-a="sair">Sair</button></div>
 ${(()=>{const A=alertas();if(!A.length)return '';const nb=A.filter(a=>a.sev==='bad').length,nw=A.length-nb;
  return `<button class="avb${nb?' bad':''}" data-a="avisos"><span class="avi">${svg('sino')}<em>${A.length}</em></span><span class="avt"><b>${A.length} ${A.length>1?'avisos':'aviso'} de hoje</b><small>${esc(A.slice(0,2).map(a=>a.t).join(' · '))}${A.length>2?' · …':''}</small></span><span class="avc">${nb?`<span class="chip bad">${nb} ${nb>1?'urgentes':'urgente'}</span>`:''}${nw?`<span class="chip warn">${nw} de atenção</span>`:''}<span class="avv">Ver todos ›</span></span></button>`})()}
 <div class="sec">Acesso rápido</div>
 <div class="tiles">${T.map((t,i)=>`<button class="tile ${t[3]==='soon'?'soon':''}" data-a="go" data-to="${esc(t[3])}" style="animation-delay:${i*30}ms;${t[5]||''}"><span class="row" style="width:100%"><span class="ic">${svg(t[0])}</span>${t[4]?`<span class="cnt">${t[4]}</span>`:''}</span><b>${esc(t[1])}</b><small>${esc(t[2])}</small>${t[3]==='soon'?'<span class="chip n">Ligar ao app</span>':''}</button>`).join('')}</div>`;
}
function viewPl(){
 const P=S.res.filter(vencida),O=S.res.filter(r=>!vencida(r));
 return `<div class="top"><div><h1>Planilhas</h1><p>Escolha o residente para preencher as 3 planilhas e calcular o grau.</p></div><button class="btn" data-a="novo">+ Novo residente</button></div>
 <div class="sec">Pendentes (${P.length})</div><div class="list">${P.map(r=>plRow(r)).join('')||'<p class="meta">Nenhuma pendência.</p>'}</div>
 <div class="sec">Em dia (${O.length})</div>${['III','II','I',''].map(g=>{const L=O.filter(r=>(r.grau||'')===g);return L.length?`<h3 class="plg">${g?grauChip(g):'Sem grau'} <span class="meta">${L.length} ${L.length>1?'residentes':'residente'}</span></h3><div class="list">${L.map(r=>plRow(r)).join('')}</div>`:''}).join('')}`;
}
function plRow(r){const l=last(r),n=l?[3,2,1].map(v=>dimsOf(l.planilhas).filter(d=>l.notas[d]===v).length):null;return `<button class="res" data-a="plOpen" data-id="${esc(r.id)}"><span class="av">${esc(ini(r.nome))}</span><span><b>${esc(r.nome)}</b><small>Quarto ${esc(r.quarto)} · ${l?'última em '+br(l.data)+' por '+esc(l.avaliador||'equipe'):'nunca avaliado'}</small>${n?`<small class="plnv"><i class="n3">${n[0]} integral</i><i class="n2">${n[1]} parcial</i><i class="n1">${n[2]} sozinho</i></small>`:''}</span><span class="row" style="flex-direction:column;align-items:flex-end;gap:4px">${grauChip(r.grau)}<span class="chip" style="background:var(--g);color:#fff">Abrir planilhas</span></span></button>`}
const FUNC=['Enfermeiro(a) RT','Enfermeiro(a)','Técnico(a) de enfermagem','Cuidador(a)','Nutricionista','Fisioterapeuta','Médico(a)','Administrativo'];
const TURNOS=['Manhã','Tarde','Noite','Integral'];
/* mostra a baixa na hora; quem grava o estoque da dose é o banco */
const estoqueLocal=(r,m,n)=>{const x=(r.meds||[]).find(y=>y.id===m.id)||m,f=()=>{x.estoque=n;m.estoque=n};DEMO?f():Nuvem.semEnvio(S,'casa_itens',m.id,f)};
/* dose marcada mais de 1 hora antes do horário: avisa e pede o motivo (o banco também confere) */
const cedo=d=>toMin(d.h)-nowMin()>60;
const pedeMotivo=(L,fn)=>{const C=L.filter(cedo);if(!C.length)return fn('');const hs=[...new Set(C.map(d=>d.h))].join(', ');
 form('Ainda não está na hora',[['motivo','Por que vai dar antes da hora?','text',null,true]],{},v=>{if(!v.motivo){toast('Escreva o motivo ou toque em Voltar');return false}fn(v.motivo);return 'keep'},{ok:'Marcar mesmo assim',note:`Agora são ${nowHM()}, e o horário é ${hs}. ${C.length>1?C.length+' doses':C[0].m.nome} · ${C[0].r.nome}`})};
const nowHM=()=>{const d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes())};
const occ=q=>S.res.filter(r=>String(r.quarto)===q.num);
const ocupados=()=>S.res.filter(r=>S.quartos.some(q=>q.num===String(r.quarto))).length;
const leitos=()=>S.quartos.reduce((a,q)=>a+ +q.leitos,0);
const quartoOpts=cur=>S.quartos.filter(q=>occ(q).length<q.leitos||q.num===String(cur)).map(q=>[q.num,`Quarto ${q.num} · ${q.tipo} (${occ(q).length}/${q.leitos})`]);
const dia=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit',month:'short'})};
let gCb=null,gDelCb=null;
function form(title,fields,vals,onSave,o={}){
 $('gT').textContent=title;gCb=onSave;gDelCb=o.del||null;$('gDel').hidden=!o.del;$('gDel').textContent=o.delTxt||'Excluir';gDelOk=o.delOk||'Excluído';$('gOk').textContent=o.ok||'Salvar';
 $('gNote').hidden=!o.note;$('gNote').textContent=o.note||'';
 $('gBody').innerHTML='<div class="two">'+fields.map(([k,l,t='text',opts,full])=>{const v=vals?.[k]??'';const id='g_'+k;const w=full||t==='textarea'?' style="grid-column:1/-1"':'';
  if(t==='select')return `<div${w}><label for="${id}">${esc(l)}</label><select id="${id}">${opts.map(x=>{const[val,lab]=Array.isArray(x)?x:[x,x];return `<option value="${esc(val)}" ${String(val)===String(v)?'selected':''}>${esc(lab)}</option>`}).join('')}</select></div>`;
  if(t==='textarea')return `<div${w}><label for="${id}">${esc(l)}</label><textarea id="${id}">${esc(v)}</textarea></div>`;
  if(t==='check')return `<div${w}><label style="display:flex;gap:8px;align-items:center;margin-top:16px"><input type="checkbox" id="${id}" ${v?'checked':''} style="width:20px;height:20px;accent-color:var(--g)"> ${esc(l)}</label></div>`;
  return `<div${w}><label for="${id}">${esc(l)}</label><input type="${t}" id="${id}" value="${esc(v)}"></div>`}).join('')+'</div>';
 $('gdlg').showModal();
}
$('gX').addEventListener('click',()=>$('gdlg').close());
$('gTop').addEventListener('click',()=>$('gdlg').close());
$('gDel').addEventListener('click',()=>{$('gdlg').close();if(gDelCb&&gDelCb()==='keep')return;render();toast(gDelOk)});
let gDelOk='';
$('gForm').addEventListener('submit',e=>{e.preventDefault();const v={};$('gBody').querySelectorAll('[id^=g_]').forEach(el=>v[el.id.slice(2)]=el.type==='checkbox'?el.checked:el.value.trim());
 const r=gCb?gCb(v):undefined;if(r===false)return;$('gdlg').close();if(r!=='keep')render()});
function resForm(r){
 const f=[['nome','Nome completo','text',null,true],['idade','Idade','number'],['sexo','Sexo','select',[['F','Feminino'],['M','Masculino']]],['quarto','Quarto','select',quartoOpts(r?.quarto)],['entrada','Data de entrada','date'],['conv','Convênio / SUS'],['cpf','CPF'],['alerg','Alergias','text',null,true],['obs','Observações de saúde','textarea']];
 if(!r)f.push(['cn','Familiar responsável'],['cp','Parentesco'],['cf','Telefone do familiar','tel',null,true]);
 form(r?'Editar residente':'Novo residente',f,r||{entrada:today(),sexo:'F'},v=>{
  if(!v.nome){toast('Preencha o nome');return false}
  const d={nome:v.nome,idade:v.idade,sexo:v.sexo,quarto:v.quarto,entrada:v.entrada,conv:v.conv,cpf:v.cpf,alerg:v.alerg,obs:v.obs};
  if(r){Object.assign(r,d);toast('Dados atualizados');return}
  const n={id:uid(),grau:'',avals:[],planilhas:S.casa.padrao.length?[...S.casa.padrao]:['A','B','C'],meds:[],cons:[],cont:v.cn?[{id:uid(),nome:v.cn,par:v.cp,fone:v.cf,resp:true}]:[],...d};
  S.res.push(n);S.sel=n.id;S.tab='resumo';$('gdlg').close();if(!pode('avaliacao')){S.view='res';render();toast('Residente cadastrado. A enfermagem preenche as planilhas');return 'keep'}startAval(n);toast('Residente cadastrado. Agora preencha as planilhas');return 'keep'},
  {ok:r?'Salvar dados':pode('avaliacao')?'Salvar e abrir planilhas':'Salvar',note:r||!pode('avaliacao')?'':'Depois de salvar, as planilhas abrem na hora. Ao terminar, o grau aparece calculado.',delTxt:'Arquivar',del:r&&pode('arquivar')?()=>{confirma('Arquivar residente',r.nome+' sai das telas. O histórico fica guardado.',[],()=>{S.res=S.res.filter(x=>x.id!==r.id);S.sel=null;render();toast('Residente arquivado. O histórico fica guardado')});return 'keep'}:null});
}
const SUB={
 cont:{t:'familiar',f:[['nome','Nome'],['par','Parentesco'],['fone','Telefone','tel'],['resp','Responsável principal','check']]},
 meds:{t:'remédio',f:[['nome','Remédio e dosagem','text',null,true],['dose','Quanto dar'],['hor','Horários (ex.: 08:00, 20:00)']]},
 cons:{t:'consulta',f:[['data','Data','date'],['hora','Hora','time'],['esp','Especialidade'],['prof','Profissional'],['local','Local','text',null,true]]}};
function subForm(r,k,item){const c=SUB[k];form((item?'Editar ':'Novo ')+c.t,c.f,item||(k==='cons'?{data:today(),hora:'09:00'}:{}),v=>{if(!v[c.f[0][0]]){toast('Preencha o primeiro campo');return false}
 if(k==='cont'&&v.resp)r.cont.forEach(x=>x.resp=false);
 if(item)Object.assign(item,v);else (r[k]=r[k]||[]).push({id:uid(),...v});toast('Salvo')},{del:item?()=>{r[k]=r[k].filter(x=>x!==item)}:null})}
/* ação séria (suspender, arquivar, desfazer dose antiga): passados 10 minutos do login, pede a senha de novo, ou o código do e-mail */
/* o.sempre: pede a senha mesmo com login recente; o.vals: o que já vem preenchido */
async function confirma(t,note,f,fn,o={}){await null; /* deixa a janela anterior fechar antes de abrir esta */
 let rec=true;const senha=/@equipe\.casa\./.test(LEMAIL);
 if(!DEMO)try{rec=!o.sempre&&await Nuvem.recente();if(!rec&&!senha){await Nuvem.enviarCodigo(LEMAIL);toast('Mandamos um código para o seu e-mail')}}catch(er){return toast(erroTxt(er))}
 f=[...f];if(!rec)f.push(['prova',senha?'Sua senha, para confirmar que é você':'Código que chegou no seu e-mail',senha?'password':'text',null,true]);
 let indo=false; /* sem campos, ainda assim mostra a pergunta: um toque só não suspende nem arquiva */
 form(t,f,o.vals||{},v=>{if('motivo' in v&&!v.motivo){toast('Escreva o motivo');return false}if(rec){fn(v);return}
  if(!v.prova){toast(senha?'Digite a sua senha':'Digite o código');return false}if(indo)return false;indo=true;
  Nuvem.provar(LEMAIL,v.prova,senha).then(()=>{if(!PRONTO)return;$('gdlg').close();fn(v);render()},er=>{const m=erroTxt(er);toast(/não conferem/.test(m)?'Senha errada. Tente de novo':m)}).finally(()=>{indo=false});return false},{ok:'Confirmar',note})}
/* profissional entra com código da casa + nome + senha; e-mail só para quem administra */
function eqForm(p){const eu=p&&EU&&p.id===EU.id,tem=!!p?.login;
 const f=[['nome','Nome (é com ele que a pessoa entra)','text',null,true]];
 if(!DEMO)f.push(['senha',tem?'Nova senha (só se for trocar)':'Senha','password'],['senha2','Confirmar senha','password']);
 f.push(['funcao','Função','select',p?.funcao?(FUNC.includes(p.funcao)?FUNC:[p.funcao,...FUNC]):[['','Escolha a função'],...FUNC]],['turno','Turno','select',TURNOS],['fone','Telefone (opcional)','tel',null,true]);
 if(!DEMO){f.push(['conselho','Registro no conselho: COREN, CRM... (se tiver)','text',null,true],['suspende','Pode suspender remédios, com motivo e a própria senha','check',null,true]);if(!eu)f.push(['admin','Também administra a casa (equipe e perfil)','check',null,true]);
  if(p?.email)f.push(['email','E-mail de acesso do responsável','email',null,true])}
 form(p?'Editar profissional':'Novo profissional',f,p||{},v=>{
  if(!v.nome){toast('Preencha o nome');return false}
  if(!v.funcao){toast('Escolha a função');return false}
  if(!DEMO&&v.conselho&&!(/^[\p{L}\p{N} \/.-]{4,40}$/u.test(v.conselho)&&/\d.*\d.*\d/.test(v.conselho))){toast('Escreva o registro com letras e números. Ex.: COREN-PR 123456');return false}
  if(!DEMO&&!v.conselho&&(eu?p.admin:v.admin)&&Nuvem.temConselho(v.funcao)){toast('Quem administra a casa precisa do registro (COREN, CRM...) para usar a função de saúde');return false}
  const lg=Nuvem.login(v.nome),se=v.senha||'',em=(v.email||'').toLowerCase();
  if(em&&S.equipe.some(x=>x!==p&&x.email===em)){toast('Já existe alguém na equipe com esse e-mail');return false}
  if(!DEMO&&(se||v.senha2||(tem&&lg!==p.login))){
   if(!lg){toast('Escreva o nome com letras');return false}
   if(S.equipe.some(x=>x!==p&&x.login===lg)){toast('Já existe alguém com esse nome. Use nome e sobrenome');return false}
   if(!se){toast('Para mudar o nome, digite também a senha');return false}
   if(se.length<8){toast('A senha precisa de 8 ou mais letras ou números');return false}
   if(se!==v.senha2){toast('As duas senhas estão diferentes');return false}}
  const d={nome:v.nome,funcao:v.funcao,turno:v.turno,fone:v.fone};if('conselho' in v)d.conselho=v.conselho;if('admin' in v)d.admin=v.admin;if('suspende' in v)d.suspende=v.suspende;if('email' in v)d.email=em;
  let q=p;if(p)Object.assign(p,d);else S.equipe.push(q={id:uid(),login:'',email:'',...d});
  if(!DEMO&&se)darAcesso(q,lg,se);else toast('Salvo')},
 {del:p&&!eu?()=>{S.equipe=S.equipe.filter(x=>x!==p)}:null,note:DEMO?'':tem?'Trocar a senha tira a pessoa de todos os aparelhos. Ela entra de novo com a senha nova.':'Senha com 8 ou mais letras ou números. Sem senha, a pessoa fica só na lista e não entra no sistema.'});
 if(p&&!eu&&!DEMO&&podeEquipe()){$('gBody').insertAdjacentHTML('beforeend','<div class="row" style="gap:8px;margin-top:14px;flex-wrap:wrap">'+(tem?'<button type="button" class="btn line sm" id="gSen">Trocar senha</button>':'')+'<button type="button" class="btn line sm" id="gBlq">'+(p.ativo===false?'Liberar acesso':'Bloquear acesso')+'</button><button type="button" class="btn line sm" id="gHist">Ver histórico</button></div>');
  $('gBlq').addEventListener('click',async()=>{const novo=p.ativo===false,pn=p.nome.split(' ')[0];$('gdlg').close();
   try{await Nuvem.bloquear(p.id,novo);p.ativo=novo;render();toast(novo?pn+' liberado. Entra de novo com a mesma senha':pn+' bloqueado. Sai dos aparelhos na hora')}catch(er){toast(erroTxt(er))}});
  if(tem)$('gSen').addEventListener('click',()=>{$('gdlg').close();senhaForm(p)});
  $('gHist').addEventListener('click',()=>{$('gdlg').close();histPessoa(p.id,p.nome)})}
  /* enfermagem e médicos já vêm marcados; quem administra pode desmarcar */
  if(!DEMO)$('g_funcao').addEventListener('change',e=>{$('g_suspende').checked=/^(Enfermeiro|Médico)/.test(e.target.value)});
  $('gBody').querySelectorAll('[type=password]').forEach(i=>i.autocomplete='new-password')}
function senhaForm(p){form('Trocar a senha de '+p.nome,[['senha','Nova senha','password',null,true],['senha2','Confirmar senha','password',null,true]],{},v=>{const se=v.senha||'';
  if(se.length<8){toast('A senha precisa de 8 ou mais letras ou números');return false}
  if(se!==v.senha2){toast('As duas senhas estão diferentes');return false}
  darAcesso(p,p.login,se)},{note:'A pessoa sai de todos os aparelhos e entra de novo com a senha nova.'});
 $('gBody').querySelectorAll('[type=password]').forEach(i=>i.autocomplete='new-password')}
async function darAcesso(q,lg,se){toast('Criando o acesso...');save();
 try{for(let i=0;i<4&&Nuvem.pendente(S);i++)await Nuvem.agora(S);if(Nuvem.pendente(S))throw new Error('Sem internet. Edite o profissional e tente de novo.');
  await Nuvem.darAcesso(q.id,lg,se);const x=S.equipe.find(e=>e.id===q.id)||q;x.login=lg;render();toast('Pronto. '+x.nome.split(' ')[0]+' já pode entrar com a senha nova')}
 /* sem acesso criado, a janela volta com o motivo: um aviso que some deixaria a pessoa sem senha sem ninguém perceber */
 catch(er){const m=erroTxt(er),x=S.equipe.find(e=>e.id===q.id);if(!PRONTO||!x||document.querySelector('dialog[open]'))return toast(m);eqForm(x);$('gBody').insertAdjacentHTML('afterbegin',`<p class="note" id="gErro" role="alert" style="margin:0 0 12px;background:var(--rs);color:var(--ri)"><b>${x.login?'A senha não foi trocada.':'O acesso ainda não foi criado.'}</b> ${esc(m)}</p>`);$('g_senha').focus()}}
function abreHist(){if(!$('adlg').open)$('adlg').showModal()}
const quando=d=>esc(new Date(d).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}));
async function histPessoa(id,nome,ac){$('aT').textContent='Histórico · '+nome;$('aBody').innerHTML='<p class="meta">Carregando...</p>';abreHist();
 const abas=`<div class="tabs" style="margin-bottom:12px">${[['','O que fez'],['1','O que abriu']].map(([v,t])=>`<button type="button" data-hid="${esc(id)}" data-hn="${esc(nome)}" data-ha="${v}" aria-pressed="${!!v===!!ac}">${t}</button>`).join('')}</div>`;
 try{const L=ac?await Nuvem.acessos('equipe_id',id):await Nuvem.historico(id);$('aBody').innerHTML=abas+(L.length?`<div class="avl">${L.map(x=>`<div class="it"><span><b>${esc(x.texto)}</b><small>${quando(x.em)}</small></span></div>`).join('')}</div>`:'<p class="meta">Nada anotado ainda.</p>')}
 catch(er){$('aBody').innerHTML='<p class="meta">'+esc(erroTxt(er))+'</p>'}}
async function quemAbriu(r){$('aT').textContent='Quem abriu · '+r.nome;$('aBody').innerHTML='<p class="meta">Carregando...</p>';abreHist();
 try{const L=await Nuvem.acessos('residente_id',r.id);$('aBody').innerHTML=L.length?`<div class="avl">${L.map(x=>`<div class="it"><span><b>${esc(x.nome)}</b><small>${quando(x.em)}</small></span></div>`).join('')}</div>`:'<p class="meta">Ninguém abriu esta ficha desde que o registro começou.</p>'}
 catch(er){$('aBody').innerHTML='<p class="meta">'+esc(erroTxt(er))+'</p>'}}
async function histGeral(){$('aT').textContent='Histórico da equipe';$('aBody').innerHTML='<p class="meta">Carregando...</p>';abreHist();
 const bot=(p,extra)=>`<button type="button" class="avr" data-hid="${esc(p.id)}" data-hn="${esc(p.nome)}"><i></i><span><b>${esc(p.nome)}</b><small>${esc(extra)}</small></span><span class="avg">›</span></button>`;
 try{const ex=await Nuvem.exEquipe();$('aBody').innerHTML=`<div class="sec">Na equipe</div><div class="avl">${S.equipe.map(p=>bot(p,p.funcao||'')).join('')||'<p class="meta">Ninguém ainda.</p>'}</div>`+
  (ex.length?`<div class="sec">Saíram da equipe</div><div class="avl">${ex.map(p=>bot(p,'Último registro '+new Date(p.ultimo).toLocaleDateString('pt-BR'))).join('')}</div>`:'')}
 catch(er){$('aBody').innerHTML='<p class="meta">'+esc(erroTxt(er))+'</p>'}}
async function baixaCopia(b){b.disabled=true;toast('Preparando o arquivo...');
 try{const d=await Nuvem.copia(),u=URL.createObjectURL(new Blob([JSON.stringify(d)],{type:'application/json'})),a=document.createElement('a');
  a.href=u;a.download=`copia-${Nuvem.login(S.casa.nome).replace(/\./g,'-')||'casa'}-${today()}.json`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);toast('Cópia baixada: '+d.residentes.length+' residentes')}
 catch(er){toast(erroTxt(er))}finally{b.disabled=false}}
function copiaAcesso(){const cod=CATUAL.codigo,t=`Sistema da ${S.casa.nome}: ${location.origin+location.pathname}?c=${cod}\nCódigo da casa: ${cod}\nEntre com o seu nome e a sua senha.`;
 (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast('Link copiado. Envie para a equipe')).catch(()=>toast('Código da casa: '+cod))}
function qtForm(q){form(q?'Editar quarto':'Novo quarto',[['num','Número'],['leitos','Leitos','number'],['tipo','Tipo','text',null,true]],q||{leitos:2,tipo:'Duplo'},v=>{if(!v.num){toast('Preencha o número');return false}v.leitos=+v.leitos||1;if(q){S.res.forEach(r=>{if(String(r.quarto)===q.num)r.quarto=v.num});Object.assign(q,v)}else S.quartos.push({id:uid(),...v});toast('Salvo')},{del:q&&!occ(q).length?()=>{S.quartos=S.quartos.filter(x=>x!==q)}:null})}
/* ===== Módulo WePill: remédios e consultas com o mesmo jeito de cadastrar, informar e avisar do app WePill ===== */
const CATS={remedio:'Remédio',suplemento:'Suplemento',vitamina:'Vitamina',fito:'Fitoterápico'};
const UNIDS=['comprimidos','cápsulas','gotas','ml','sachês','aplicações'];
const SEM=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
const MOTIVOS=['Recusou','Dormindo','Em jejum para exame','Sem o remédio na casa','Orientação médica','Fora da casa','Outro'];
const wdOf=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d).getDay()};
const toMin=h=>{const m=/^(\d{1,2}):(\d{2})$/.exec(h||'');return m?+m[1]*60+ +m[2]:-1};
const nowMin=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
const num=v=>{const n=parseFloat(String(v??'').replace(',','.'));return isFinite(n)?n:null};
function normMed(m){
 if(m.v===2)return m;
 if(!Array.isArray(m.horas))m.horas=String(m.hor||'').split(/[,;\s]+/).filter(h=>/^\d{1,2}:\d{2}$/.test(h)).map(h=>h.padStart(5,'0'));
 if(m.qtd==null){const q=/(\d+(?:[.,]\d+)?)\s*(comprimid|c[aá]psul|gota|ml|sach)/i.exec(m.dose||'');m.qtd=q?num(q[1]):1;m.unid=q?(/gota/i.test(q[2])?'gotas':/ml/i.test(q[2])?'ml':/c[aá]psul/i.test(q[2])?'cápsulas':/sach/i.test(q[2])?'sachês':'comprimidos'):'comprimidos';if(q)m.dose=''}
 const dm=/\d+(?:[.,]\d+)?\s*(?:mg|mcg|ui|g)\b/i.exec(m.nome||'');if(!m.dose&&dm){m.dose=dm[0];m.nome=m.nome.replace(dm[0],'').trim()}
 m.cat=m.cat||(/vitamina/i.test(m.nome)?'vitamina':'remedio');m.unid=m.unid||'comprimidos';
 if(!Array.isArray(m.dias)||m.dias.length!==7)m.dias=[1,1,1,1,1,1,1];
 if(m.aviso80==null)m.aviso80=true;
 m.estoque=m.estoque??'';m.emb=m.emb??'';m.para=m.para||'';m.como=m.como||'';m.evitar=m.evitar||'';m.obs=m.obs||'';
 m.base=keysOf(nrm((m.sub||'')+' '+m.nome));m.v=2;delete m.hor;return m}
const medsOf=r=>(r.meds||[]).map(normMed);
const hrs=m=>normMed(m).horas.filter(h=>/^\d{2}:\d{2}$/.test(h)).sort();
const diasTxt=m=>{const d=normMed(m).dias;const n=d.filter(Boolean).length;return n===7?'todos os dias':n===0?'nenhum dia':d.map((x,i)=>x?SEM[i]:'').filter(Boolean).join(', ')};
const porDia=m=>(num(m.qtd)||1)*hrs(m).length*normMed(m).dias.filter(Boolean).length/7;
/* reposição: avisa quando 75% da caixa já foi usada (sobra 25%). O WePill avisa com 80% usado: troque REPOR_USADO se quiser */
const REPOR_USADO=.75;
function estoqueInfo(m){const e=num(m.estoque),b=num(m.emb);if(e==null)return null;const pd=porDia(m),dias=pd?Math.floor(e/pd):null;
 const baixo=m.aviso80!==false&&(b?e<=b*(1-REPOR_USADO):dias!=null&&dias<=5);return{e,b,dias,baixo,pct:b?Math.max(0,Math.min(100,e/b*100)):null}}
const unid=(m,q)=>{const u=m.unid||'comprimidos';return +q===1?u.replace(/s$/,'').replace(/ões$/,'ão').replace(/^sachê$/,'sachê'):u};
const qtdTxt=m=>`${String(num(m.qtd)??1).replace('.',',')} ${unid(m,num(m.qtd)??1)}`;
const stOf=v=>v?typeof v==='string'?{s:'tomada',por:v}:v:null;
function dosesHoje(){const t=today(),D=S.dadas[t]||{},o=[],nm=nowMin();
 S.res.forEach(r=>medsOf(r).forEach(m=>{if(!m.dias[wdOf(t)])return;if(m.inicio&&m.inicio>t)return;if(m.fim&&m.fim<t)return;
  hrs(m).forEach(h=>{const k=m.id+'|'+h,st=stOf(D[k]),atraso=nm-toMin(h);
   o.push({r,m,h,k,st,dada:st&&st.s==='tomada'?st.por:'',estado:st?st.s:atraso>=120?'esquecida':atraso>=10?'atrasada':atraso>=0?'agora':'depois'})})}));
 return o.sort((a,b)=>a.h<b.h?-1:a.h>b.h?1:a.r.nome<b.r.nome?-1:1)}
function proxCons(){const t=today(),o=[];S.res.forEach(r=>(r.cons||[]).forEach(c=>{if(c.data>=t)o.push({r,c})}));return o.sort((a,b)=>(a.c.data+a.c.hora)<(b.c.data+b.c.hora)?-1:1)}
/* alergia e combinações: base revisada do WePill (wepill-base.js) */
function alergiaHit(r,m){const toks=String(r.alerg||'').split(/[,;/]|\be\b/).map(x=>nrm(x).trim()).filter(x=>x.length>=4&&!/NENHUM/.test(x));
 const H=nrm(m.nome+' '+(m.sub||''));return toks.find(t=>H.includes(t)||keysOf(t).some(k=>normMed(m).base.includes(k)))||null}
function interRes(r){const M=medsOf(r),o=[],seen=new Set();
 for(let i=0;i<M.length;i++)for(let j=i+1;j<M.length;j++){const a=M[i],b=M[j],dup=a.base.find(k=>b.base.includes(k));
  if(dup&&!seen.has(a.id+b.id)){seen.add(a.id+b.id);o.push({a,b,sev:'moderada',t:'Os dois têm a mesma substância',p:'Pode ser dose a mais, se não foi combinado com quem receitou.',o:'Confirme com o médico ou o farmacêutico.'})}
  wpInter(a.base,b.base).forEach(x=>{const k=a.id+b.id+x.t;if(!seen.has(k)){seen.add(k);o.push({...x,a,b})}})}
 return o.sort((x,y)=>SEVORD[x.sev]-SEVORD[y.sev])}
function consAvisos(c){const out=[],[y,mo,d]=c.data.split('-').map(Number),[hh,mm]=(c.hora||'00:00').split(':').map(Number),t=new Date(y,mo-1,d,hh,mm);
 if(c.d1!==false){const a=new Date(t);a.setDate(a.getDate()-1);a.setHours(9,0,0,0);out.push({k:'d1',when:a})}
 if(c.h2!==false)out.push({k:'h2',when:new Date(t-2*3600e3)});return{t,out}}
const avisoTxt=w=>SEM[w.getDay()]+', '+pad(w.getDate())+'/'+pad(w.getMonth()+1)+' às '+pad(w.getHours())+':'+pad(w.getMinutes());
/* avisos entre a equipe: remédio suspenso (chega para quem administra) e pedido de suspensão (chega para quem tem a permissão de suspender) */
function alertaDe(x){return x.tipo==='pedido'?{sev:'bad',t:`${x.nome} pede para suspender ${x.remedio}`,s:`${x.residente} · ${x.motivo}`,aviso:x.id}:{sev:'warn',t:`${x.nome} suspendeu ${x.remedio}`,s:`${x.residente} · ${x.motivo||quando(x.em)}`,aviso:x.id}}
async function responde(x,msg){try{await Nuvem.responderAviso(x.id);S.avisos=S.avisos.filter(a=>a.id!==x.id);render();toast(msg)}catch(er){toast(erroTxt(er))}}
function avisoAbre(id){const x=(S.avisos||[]).find(a=>a.id===id);if(!x)return;const r=S.res.find(r=>r.id===x.residente_id),m=r&&r.meds.find(m=>m.id===x.item_id),note=`${x.residente} · ${x.remedio} · ${x.nome}, ${quando(x.em)}${x.motivo?' · Motivo: '+x.motivo:''}`;
 if(x.tipo==='suspenso')return form('Remédio suspenso',[],{},()=>{responde(x,'Registrado que você está ciente')},{ok:'Ciente',note});
 if(!pode('suspender'))return form('Pedido de suspensão',[],{},()=>{},{ok:'Entendi',note:note+'. Quem decide é quem tem permissão para suspender remédios. Para decidir você mesmo, marque a permissão no seu cadastro, em Equipe.'});
 if(!m)return responde(x,'Este remédio já não está nos horários');
 form('Pedido de suspensão',[],{},()=>{const mt=`Pedido de ${x.nome}: ${x.motivo}`;if(Nuvem.admin&&x.por!==Nuvem.uid)return tiraRemedio(r.id,m,mt);$('gdlg').close();suspender(r.id,m,mt);return 'keep'},{ok:'Suspender',note,delTxt:'Não suspender',del:()=>{responde(x,'Remédio mantido. A resposta ficou no histórico');return 'keep'}})}
function tiraRemedio(rid,it,motivo){const r=S.res.find(x=>x.id===rid);if(!r)return;Nuvem.motivoSuspender(it.id,motivo);r.meds=r.meds.filter(x=>x.id!==it.id);S.avisos=(S.avisos||[]).filter(a=>a.item_id!==it.id||a.tipo!=='pedido');render();toast('Remédio suspenso. O registro fica guardado')}
function suspender(rid,it,motivo=''){confirma('Suspender remédio',it.nome+' sai dos horários. O registro fica guardado.',[['motivo','Motivo','text',null,true]],v=>tiraRemedio(rid,it,v.motivo),{sempre:true,vals:{motivo}})}
/* quem dá o remédio mas não muda a receita pede, e a enfermagem ou o médico decide */
function pedeSuspensao(r,m){let indo=false;form('Pedir suspensão',[['motivo','O que aconteceu?','text',null,true]],{},v=>{if(!v.motivo){toast('Escreva o motivo');return false}if(indo)return false;indo=true;
 Nuvem.pedirSuspensao(m.id,v.motivo).then(x=>{$('gdlg').close();toast(x.ja?'Já existe um pedido para este remédio':'Pedido enviado. Quem pode suspender já recebeu o aviso')},er=>toast(erroTxt(er))).finally(()=>{indo=false});return false},
 {ok:'Enviar pedido',note:`${m.nome} ${m.dose||''} · ${r.nome}. Até a resposta, o remédio continua nos horários. Se for urgente, avise a enfermagem agora.`})}
function alertas(){const A=(S.avisos||[]).map(alertaDe),D=dosesHoje();
 const late=D.filter(d=>d.estado==='atrasada'),esq=D.filter(d=>d.estado==='esquecida');
 if(late.length)A.push({sev:'bad',t:`${late.length} ${late.length>1?'doses atrasadas':'dose atrasada'}`,s:late.slice(0,3).map(d=>`${d.h} ${d.m.nome} · ${d.r.nome.split(' ')[0]}`).join(' · ')+(late.length>3?' · …':''),to:'meds'});
 if(esq.length)A.push({sev:'bad',t:`${esq.length} ${esq.length>1?'doses passaram':'dose passou'} 2 horas sem "Tomei"`,s:'Marque se foi dada ou o motivo de não ter sido.',to:'meds'});
 const now=Date.now();
 proxCons().forEach(({r,c})=>{const {t,out}=consAvisos(c);if(t<now-3*3600e3)return;const ativo=out.some(a=>+a.when<=now);if(!ativo)return;
  const q=c.data===today()?'hoje':c.data===addDays(today(),1)?'amanhã':br(c.data);
  A.push({sev:'warn',t:`Consulta ${q}, ${c.hora} · ${r.nome.split(' ')[0]}`,s:`${[c.esp,c.prof,c.local].filter(Boolean).join(' · ')}. Leve a guia, um documento e os exames.`,to:'agenda'})});
 S.res.forEach(r=>{medsOf(r).forEach(m=>{const e=estoqueInfo(m);if(e&&e.baixo&&e.e<=0)A.push({sev:'bad',t:`Em falta: ${m.nome}${m.dose?' '+m.dose:''} · ${r.nome.split(' ')[0]}`,s:`Acabou. Compre agora. Dose de ${r.nome.split(' ')[0]} fica sem remédio.`,rid:r.id});else if(e&&e.baixo)A.push({sev:'warn',t:`Repor ${m.nome}${m.dose?' '+m.dose:''} · ${r.nome.split(' ')[0]}`,s:`Restam ${String(e.e).replace('.',',')} ${unid(m,e.e)}${e.dias!=null?`, dá para uns ${e.dias} ${e.dias===1?'dia':'dias'}`:''}. Hora de comprar.`,rid:r.id});
   const al=alergiaHit(r,m);if(al)A.push({sev:'bad',t:`Alergia: ${m.nome} · ${r.nome.split(' ')[0]}`,s:`A ficha diz alergia a ${tc(al)}. Confira a receita antes de dar.`,rid:r.id})});
  interRes(r).filter(x=>x.sev!=='leve').slice(0,2).forEach(x=>A.push({sev:x.sev==='grave'?'bad':'warn',t:`${x.t} · ${r.nome.split(' ')[0]}`,s:`${x.a.nome} com ${x.b.nome}. ${x.o}`,rid:r.id}))});
 return A}
function alertBox(A,lim=6){if(!A.length)return '';
 return `<div class="alerts">${A.slice(0,lim).map(a=>`<button class="al ${a.sev}" data-a="alGo" ${a.aviso?`data-av="${esc(a.aviso)}"`:a.to?`data-to="${esc(a.to)}"`:`data-rid="${esc(a.rid)}"`}><span class="ali">${a.sev==='bad'?'!':'i'}</span><span><b>${esc(a.t)}</b><small>${esc(a.s)}</small></span></button>`).join('')}${A.length>lim?`<p class="meta">E mais ${A.length-lim} ${A.length-lim>1?'avisos':'aviso'}.</p>`:''}</div>`}

/* ---- lista da Anvisa (CMED), a mesma do WePill ---- */
let CMED=null,CMEDP=null,EAN=null;
function loadCmed(){if(CMED)return Promise.resolve(CMED);if(CMEDP)return CMEDP;
 CMEDP=fetch('../app/cmed.json').then(r=>{if(!r.ok)throw new Error('http');return r.json()}).then(d=>{EAN=new Map();d.p.forEach((p,i)=>{p.k=nrm(p[0]);p.s=nrm(p[1]);p[2].forEach((a,j)=>{if(a[1]&&!EAN.has(a[1]))EAN.set(a[1],[i,j])})});CMED=d;return d}).catch(e=>{CMEDP=null;throw e});return CMEDP}
function cmedSearch(q){if(!CMED)return [];const Q=nrm(q).trim();if(Q.length<3)return [];const toks=Q.split(/\s+/),w=toks[0],dz=toks.slice(1).join(' ');
 const hit=[];for(let i=0;i<CMED.p.length&&hit.length<60;i++){const p=CMED.p[i];if(p.k.startsWith(w)||p.s.includes(w))hit.push(i)}
 const sc=i=>{const p=CMED.p[i];return(p.k.startsWith(w)?0:2)+(p.s==='NC/NI'?1:0)};hit.sort((a,b)=>sc(a)-sc(b));
 const out=[];for(const i of hit){const p=CMED.p[i];p[2].forEach((a,j)=>{if(out.length<12&&(!dz||nrm(a[0]).includes(dz)))out.push([i,j])})}return out}
function cmedFill(i,j){const p=CMED.p[i],a=p[2][j];return{nome:tc(p[0]),sub:p[1]==='NC/NI'?'':p[1],dose:doseOf(a[0]),emb:qtyOf(a[0])||'',ean:a[1]||'',ap:a[0],src:'cmed',cat:'remedio'}}
/* ---- leitura de foto no próprio aparelho: código de barras (ZXing) e texto (Tesseract), como no WePill ---- */
const loadScript=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)});
let ZXR=null,TWK=null,OCRCB=null;
async function zx(){if(ZXR)return ZXR;if(!window.ZXing)await loadScript('../app/zxing.min.js');const Z=window.ZXing,H=new Map();H.set(Z.DecodeHintType.POSSIBLE_FORMATS,[Z.BarcodeFormat.EAN_13,Z.BarcodeFormat.EAN_8,Z.BarcodeFormat.UPC_A]);H.set(Z.DecodeHintType.TRY_HARDER,true);ZXR=new Z.MultiFormatReader();ZXR.setHints(H);return ZXR}
/* leitura de foto: os mesmos arquivos do app (pasta ../app/), sem baixar de novo */
async function tess(){if(TWK)return TWK;if(!window.Tesseract)await loadScript('../app/tesseract.min.js');const A=new URL('../app/',location.href).href;
 TWK=await Tesseract.createWorker('por',1,{workerPath:A+'worker.min.js',corePath:A,langPath:A,logger:m=>{if(m.status==='recognizing text'&&OCRCB)OCRCB(m.progress)}}).catch(e=>{TWK=null;throw e});return TWK}
const fileUrl=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(f)});
function imgCanvas(url,max){return new Promise((ok,no)=>{const im=new Image();im.onload=()=>{const k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);ok(c)};im.onerror=no;im.src=url})}
function rotC(c){const r=document.createElement('canvas');r.width=c.height;r.height=c.width;const g=r.getContext('2d');g.translate(r.width,0);g.rotate(Math.PI/2);g.drawImage(c,0,0);return r}
async function barcodeOf(c){try{if('BarcodeDetector' in window){const d=new BarcodeDetector({formats:['ean_13','ean_8','upc_a']});const r=await d.detect(c);if(r&&r[0])return String(r[0].rawValue)}}catch(e){}
 try{const R=await zx(),Z=window.ZXing;for(const cv of [c,rotC(c)]){try{return String(R.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(cv)))).getText())}catch(e){}}}catch(e){}return null}
function ocrHits(text){if(!CMED)return [];const V=new Set();CMED.p.forEach(p=>{const w=p.k.split(' ')[0];if(w.length>=5&&!OCRSTOP.has(w))V.add(w)});
 const words=[...new Set(nrm(text).split(/[^A-Z0-9]+/).filter(w=>w.length>=5&&!OCRSTOP.has(w)&&!/^\d+$/.test(w)))],out=[];
 for(const w of words){let hit=V.has(w)?w:null;if(!hit&&w.length>=6){for(const k of V){if(Math.abs(k.length-w.length)<=1&&k[0]===w[0]&&lev(w,k,1)<=1){hit=k;break}}}if(hit&&!out.includes(hit))out.push(hit);if(out.length>=5)break}return out}

/* ---- janela de cadastro de remédio ---- */
let MD=null;
function medForm(r,item){const base=item?structuredClone(normMed(item)):{nome:'',dose:'',cat:'remedio',qtd:1,unid:'comprimidos',horas:['08:00'],dias:[1,1,1,1,1,1,1],estoque:'',emb:'',aviso80:true,para:'',como:'',evitar:'',obs:'',sub:'',src:'manual'};
 MD={rid:r?.id||'',item,d:base,q:'',hits:[],msg:''};mdDraw();$('mdlg').showModal();loadCmed().catch(()=>{})}
function mdWarn(){const d=MD.d,r=S.res.find(x=>x.id===MD.rid);if(!r)return '';d.base=keysOf(nrm((d.sub||'')+' '+d.nome));const W=[];
 const al=alergiaHit(r,{...d,v:2});if(al)W.push(`<div class="al bad"><span class="ali">!</span><span><b>Alergia na ficha: ${esc(tc(al))}</b><small>${esc(r.nome)} tem alergia registrada. Confira a receita com o enfermeiro antes de cadastrar.</small></span></div>`);
 const outros=medsOf(r).filter(m=>m.id!==d.id);
 outros.forEach(m=>{const dup=d.base.find(k=>m.base.includes(k));if(dup)W.push(`<div class="al warn"><span class="ali">i</span><span><b>Mesma substância de ${esc(m.nome)}</b><small>Pode ser dose a mais. Confirme com quem receitou.</small></span></div>`);
  wpInter(d.base,m.base).forEach(x=>W.push(`<div class="al ${x.sev==='grave'?'bad':'warn'}"><span class="ali">${x.sev==='grave'?'!':'i'}</span><span><b>${esc(SEVLBL[x.sev])}: ${esc(x.t)}</b><small>Com ${esc(m.nome)}. ${esc(x.p)} ${esc(x.o)}</small></span></div>`))});
 if(d.nome&&!d.base.length)W.push(`<p class="note">${esc(d.nome)} ainda não está na base de combinações do WePill. Confira com o farmacêutico se combina com os outros remédios.</p>`);
 return W.join('')}
function mdDraw(){const d=MD.d,r=S.res.find(x=>x.id===MD.rid),bula=d.nome?'https://consultas.anvisa.gov.br/#/bulario/q/?nomeProduto='+encodeURIComponent(nrm(d.nome)):'';
 $('mdBody').innerHTML=`<h2>${MD.item?'Editar remédio':'Novo remédio'}</h2>
 ${MD.item?'':r?`<p class="meta">Para ${esc(r.nome)} · Quarto ${esc(r.quarto)}</p>`:`<label for="md_rid">Residente</label><select id="md_rid"><option value="">Escolha o residente</option>${S.res.map(x=>`<option value="${esc(x.id)}">${esc(x.nome)} · Quarto ${esc(x.quarto)}</option>`).join('')}</select>`}
 ${MD.item?'':`<div class="ways"><label class="way"><span class="wi">${svg('scan')}</span><span><b>Escanear a caixa</b><small>Foto do código de barras</small></span><input type="file" accept="image/*" capture="environment" id="mdScan"></label>
 <label class="way"><span class="wi">${svg('cam')}</span><span><b>Foto da receita ou bula</b><small>Câmera ou galeria</small></span><input type="file" accept="image/*" id="mdFoto"></label></div>
 <p class="note" id="mdMsg" ${MD.msg?'':'hidden'}>${esc(MD.msg)}</p>
 <label for="mdQ">Ou digite o nome do remédio</label><input type="search" id="mdQ" value="${esc(MD.q)}" placeholder="Ex.: losartana 50" autocomplete="off"><div id="mdRes" class="mres"></div>
 <p class="sample">Busca na lista da Anvisa (CMED), com cerca de 16 mil remédios, a mesma do app WePill. Se não achar, preencha à mão abaixo.</p>`}
 <div class="two">
  <div style="grid-column:1/-1"><label for="md_nome">Nome</label><input type="text" id="md_nome" value="${esc(d.nome)}" placeholder="Ex.: Losartana"></div>
  <div><label for="md_dose">Dose ou concentração</label><input type="text" id="md_dose" value="${esc(d.dose)}" placeholder="Ex.: 50 mg"></div>
  <div><label for="md_cat">Tipo</label><select id="md_cat">${Object.entries(CATS).map(([k,v])=>`<option value="${k}" ${d.cat===k?'selected':''}>${v}</option>`).join('')}</select></div>
  <div><label for="md_qtd">Quanto dar por vez</label><input type="text" inputmode="decimal" id="md_qtd" value="${esc(d.qtd)}"></div>
  <div><label for="md_unid">Como vem</label><select id="md_unid">${UNIDS.map(u=>`<option ${d.unid===u?'selected':''}>${u}</option>`).join('')}</select></div>
 </div>
 ${d.sub?`<p class="note"><b>Substância (Anvisa):</b> ${esc(d.sub)}${d.ean?' · código '+esc(d.ean):''}</p>`:''}
 <label>Horários</label><div class="hrs">${d.horas.map((h,i)=>`<span class="hchip"><input type="time" value="${esc(h)}" data-mh="${i}" aria-label="Horário ${i+1}"><button type="button" data-mx="${i}" aria-label="Tirar horário ${i+1}">✕</button></span>`).join('')}<button type="button" class="btn line sm" data-madd>+ Horário</button></div>
 <div class="row" style="margin-top:6px"><span class="meta">Atalhos:</span>${[['1x','08:00'],['2x','08:00,20:00'],['3x','08:00,14:00,20:00'],['4x','06:00,12:00,18:00,22:00']].map(p=>`<button type="button" class="chip n" data-mpre="${p[1]}">${p[0]} ao dia</button>`).join('')}</div>
 <label>Dias da semana</label><div class="dias">${SEM.map((s,i)=>`<button type="button" class="dia ${d.dias[i]?'on':''}" data-md="${i}" aria-pressed="${!!d.dias[i]}">${s}</button>`).join('')}<button type="button" class="chip n" data-mtodos>Todos</button></div>
 <h3>Caixa e reposição</h3>
 <div class="two"><div><label for="md_emb">Quanto vem na embalagem</label><input type="text" inputmode="decimal" id="md_emb" value="${esc(d.emb)}" placeholder="Ex.: 30"></div>
 <div><label for="md_estoque">Quanto tem agora na casa</label><input type="text" inputmode="decimal" id="md_estoque" value="${esc(d.estoque)}" placeholder="Ex.: 18"></div></div>
 <label class="ck"><input type="checkbox" id="md_aviso80" ${d.aviso80!==false?'checked':''}> Avisar quando usar 80% da caixa</label>
 <h3>Informações</h3>
 <label for="md_para">Para que serve</label><input type="text" id="md_para" value="${esc(d.para)}" placeholder="Ex.: Controlar a pressão alta">
 <label for="md_como">Como dar</label><input type="text" id="md_como" value="${esc(d.como)}" placeholder="Ex.: Em jejum, 30 min antes do café">
 <label for="md_evitar">Pontos de atenção</label><input type="text" id="md_evitar" value="${esc(d.evitar)}" placeholder="Ex.: Não dar junto com o cálcio">
 <div class="two"><div><label for="md_inicio">Começa em</label><input type="date" id="md_inicio" value="${esc(d.inicio||'')}"></div><div><label for="md_fim">Termina em (se tiver)</label><input type="date" id="md_fim" value="${esc(d.fim||'')}"></div></div>
 <label for="md_obs">Observações da equipe</label><textarea id="md_obs">${esc(d.obs)}</textarea>
 ${bula?`<p class="note"><a href="${bula}" target="_blank" rel="noopener">Abrir a bula de ${esc(d.nome)} na Anvisa</a></p>`:''}
 <div id="mdWarn">${mdWarn()}</div>`;
 $('mdDel').hidden=!MD.item;$('mdDel').textContent=pode('suspender')?'Suspender':'Pedir suspensão';mdResults()}
function mdResults(){const box=$('mdRes');if(!box)return;const q=MD.q.trim();
 if(q.length<3){box.innerHTML='';return}if(!CMED){box.innerHTML='<p class="meta">Carregando a lista da Anvisa…</p>';loadCmed().then(mdResults,()=>box.innerHTML='<p class="meta">Não consegui abrir a lista da Anvisa. Preencha à mão.</p>');return}
 const R=cmedSearch(q);box.innerHTML=R.map(([i,j])=>{const p=CMED.p[i];return `<button type="button" class="mr" data-cm="${i}:${j}"><b>${esc(tc(p[0]))}</b><small>${esc(p[2][j][0].toLowerCase())}${p[1]!=='NC/NI'?' · '+esc(p[1]):''}</small></button>`}).join('')+`<button type="button" class="mr man" data-cmman><b>Não achei: cadastrar "${esc(q)}" à mão</b></button>`}
function mdRead(){const g=id=>$('md_'+id);if(!g('nome'))return;const d=MD.d;
 ['nome','dose','cat','unid','para','como','evitar','obs','inicio','fim'].forEach(k=>d[k]=g(k).value.trim());d.qtd=num(g('qtd').value)??'';d.emb=num(g('emb').value)??'';d.estoque=num(g('estoque').value)??'';d.aviso80=g('aviso80').checked;
 if(g('rid'))MD.rid=g('rid').value;document.querySelectorAll('[data-mh]').forEach(x=>d.horas[+x.dataset.mh]=x.value)}
async function mdPhoto(file,kind){if(!file)return;const set=m=>{MD.msg=m;const e=$('mdMsg');if(e){e.hidden=false;e.textContent=m}};
 set('Lendo a foto…');let c;try{c=await imgCanvas(await fileUrl(file),1600)}catch(e){return set('Não consegui abrir a foto. Tente outra ou digite o nome.')}
 loadCmed().catch(()=>{});
 if(kind==='scan'){const code=await barcodeOf(c);if(!code)return set('Não achei o código de barras na foto. Chegue mais perto da caixa, com boa luz, ou digite o nome.');
  try{await loadCmed()}catch(e){return set(`Li o código ${code}, mas não consegui abrir a lista da Anvisa.`)}
  const f=EAN.get(code);if(!f)return set(`Li o código ${code}, mas ele não está na lista da Anvisa. Digite o nome do remédio.`);
  mdRead();Object.assign(MD.d,cmedFill(...f),{ean:code});MD.msg=`Caixa reconhecida: ${MD.d.nome} ${MD.d.dose}. Confira e complete os horários.`;mdDraw();return}
 set('Lendo o texto da foto… a primeira vez pode levar alguns segundos');
 try{const W=await tess();OCRCB=p=>set('Lendo o texto da foto… '+Math.round(p*100)+'%');const data=(await W.recognize(c)).data;OCRCB=null;await loadCmed();
  const H=ocrHits(data.text);if(!H.length)return set('Não reconheci nenhum remédio na foto. Digite o nome abaixo.');
  MD.q=tc(H[0]);mdRead();mdDraw();set(`Achei na foto: ${H.map(tc).join(', ')}. Escolha a apresentação certa na lista.`);
  const b=$('mdMsg');if(b&&H.length>1)b.insertAdjacentHTML('beforeend',' '+H.slice(1).map(h=>`<button type="button" class="chip n" data-mq="${esc(tc(h))}">${esc(tc(h))}</button>`).join(' '))}
 catch(e){OCRCB=null;set('Não consegui ler a foto agora. Digite o nome do remédio.')}}
function mdSave(){mdRead();const d=MD.d,r=S.res.find(x=>x.id===MD.rid);
 if(!r){toast('Escolha o residente');return}if(!d.nome){toast('Preencha o nome do remédio');return}
 d.horas=d.horas.filter(h=>/^\d{2}:\d{2}$/.test(h));if(!d.horas.length){toast('Coloque pelo menos um horário');return}
 if(!d.dias.some(Boolean)){toast('Marque pelo menos um dia da semana');return}
 d.base=keysOf(nrm((d.sub||'')+' '+d.nome));d.v=2;
 if(MD.item)Object.assign(MD.item,d);else{(r.meds=r.meds||[]).push({...d,id:uid()})}
 $('mdlg').close();toast(MD.item?'Remédio atualizado':'Remédio cadastrado. Já aparece em Remédios do dia');MD=null;render()}

/* ---- janela de cadastro de consulta, com foto da guia e lembretes como no WePill ---- */
let CD=null;
function consForm(r,item){CD={rid:r?.id||'',item,d:item?{...item}:{data:today(),hora:'09:00',d1:true,h2:true},msg:''};cdDraw();$('cdlg').showModal()}
function cdDraw(){const c=CD.d,r=S.res.find(x=>x.id===CD.rid);const tx=k=>{if(!c.data||!c.hora)return k==='d1'?'Às 9:00 do dia anterior':'2 horas antes do horário';const a=consAvisos(c).out.find(x=>x.k===k);return a?(+a.when<Date.now()?'Já passou':avisoTxt(a.when)):''};
 const lido=k=>'';
 $('cdBody').innerHTML=`<h2>${CD.item?'Editar consulta':'Nova consulta'}</h2>
 ${CD.item?'':r?`<p class="meta">Para ${esc(r.nome)} · Quarto ${esc(r.quarto)}</p>`:`<label for="cd_rid">Residente</label><select id="cd_rid"><option value="">Escolha o residente</option>${S.res.map(x=>`<option value="${esc(x.id)}">${esc(x.nome)}</option>`).join('')}</select>`}
 <label for="cd_prof">Médico ou profissional${lido('medico')}</label><input type="text" id="cd_prof" list="cdPros" value="${esc(c.prof||'')}" placeholder="Ex.: Dra. Carla Lima"><datalist id="cdPros">${[...new Set(S.res.flatMap(x=>(x.cons||[]).map(y=>y.prof)).filter(Boolean))].map(p=>`<option value="${esc(p)}">`).join('')}</datalist>
 <div class="two"><div><label for="cd_esp">Especialidade${lido('area')}</label><input type="text" id="cd_esp" list="cdEsp" value="${esc(c.esp||'')}" placeholder="Ex.: Cardiologia"><datalist id="cdEsp">${ESPEC.map(e=>`<option value="${esc(e)}">`).join('')}</datalist></div>
 <div><label for="cd_local">Local${lido('local')}</label><input type="text" id="cd_local" value="${esc(c.local||'')}" placeholder="Ex.: Santa Casa ou Na casa"></div>
 <div><label for="cd_data">Data${lido('data')}</label><input type="date" id="cd_data" value="${esc(c.data||'')}"></div><div><label for="cd_hora">Hora${lido('hora')}</label><input type="time" id="cd_hora" value="${esc(c.hora||'')}"></div>
 <div style="grid-column:1/-1"><label for="cd_acomp">Quem acompanha</label><input type="text" id="cd_acomp" list="cdAc" value="${esc(c.acomp||'')}" placeholder="Familiar ou alguém da equipe"><datalist id="cdAc">${[...S.equipe.map(p=>p.nome),...(r?.cont||[]).map(x=>x.nome)].map(n=>`<option value="${esc(n)}">`).join('')}</datalist></div></div>
 <h3>Lembretes</h3>
 <label class="ck"><input type="checkbox" id="cd_d1" ${c.d1!==false?'checked':''}> 1 dia antes <span class="meta">· ${esc(tx('d1'))}</span></label>
 <label class="ck"><input type="checkbox" id="cd_h2" ${c.h2!==false?'checked':''}> 2 horas antes <span class="meta">· ${esc(tx('h2'))}</span></label>
 <label for="cd_obs">Levar ou preparar</label><textarea id="cd_obs" placeholder="Ex.: Jejum de 8 horas, levar exames de sangue">${esc(c.obs||'')}</textarea>
 <p class="note">O aviso aparece no Início e na Agenda. Ligado ao app WePill, chega como notificação mesmo com o app fechado.</p>`;
 $('cdDel').hidden=!CD.item}
function cdRead(){const g=id=>$('cd_'+id);if(!g('prof'))return;const c=CD.d;['prof','esp','local','data','hora','acomp','obs'].forEach(k=>c[k]=g(k).value.trim());c.d1=g('d1').checked;c.h2=g('h2').checked;if(g('rid'))CD.rid=g('rid').value}
async function cdPhoto(file){if(!file)return;const set=m=>{CD.msg=m;const e=$('cdMsg');if(e){e.hidden=false;e.textContent=m}};set('Lendo a guia…');
 try{const c=await imgCanvas(await fileUrl(file),2000),W=await tess();OCRCB=p=>set('Lendo o texto da guia… '+Math.round(p*100)+'%');const data=(await W.recognize(c)).data;OCRCB=null;
  const pros=[...new Set(S.res.flatMap(x=>(x.cons||[]).map(y=>y.prof)).filter(Boolean))].map((n,i)=>({id:'p'+i,nome:n}));
  const g=guiaParse(data.text,pros);cdRead();const c2=CD.d;if(g.medico)c2.prof=g.medico;if(g.area)c2.esp=g.area;if(g.local)c2.local=g.local;if(g.data)c2.data=g.data;if(g.hora)c2.hora=g.hora;c2.lido=g.lido;
  CD.msg=g.lidoN?`Li a guia: ${g.lidoN} de 5 campos. Confira e corrija se precisar.`:'Não consegui ler a guia. Complete à mão.';cdDraw()}
 catch(e){OCRCB=null;set('Não consegui ler a foto agora. Complete à mão.')}}
function cdSave(){cdRead();const c=CD.d,r=S.res.find(x=>x.id===CD.rid);if(!r){toast('Escolha o residente');return}
 if(!c.data){toast('Escolha a data da consulta');return}if(!/^\d{2}:\d{2}$/.test(c.hora||'')){toast('Escolha a hora da consulta');return}
 delete c.lido;if(CD.item)Object.assign(CD.item,c);else (r.cons=r.cons||[]).push({...c,id:uid()});$('cdlg').close();toast('Consulta salva. O lembrete aparece no Início');CD=null;render()}
function medRow(r,m){m=normMed(m);const e=estoqueInfo(m),al=alergiaHit(r,m);
 return `<span><b>${esc(m.nome)}${m.dose?' '+esc(m.dose):''} <span class="chip n">${CATS[m.cat]||'Remédio'}</span></b><small>${esc(qtdTxt(m))} · ${esc(hrs(m).join(', ')||'sem horário')} · ${esc(diasTxt(m))}${m.fim?' · até '+br(m.fim):''}</small>${m.como?`<small>${esc(m.como)}</small>`:''}
 ${e?`<span class="meter ${e.baixo?'low':''}" title="Estoque"><i style="width:${e.pct??(e.baixo?15:60)}%"></i></span><small>${e.baixo?'Repor: ':''}restam ${String(e.e).replace('.',',')} ${esc(unid(m,e.e))}${e.dias!=null?` · uns ${e.dias} dias`:''}</small>`:''}</span>
 <span class="row" style="flex-direction:column;align-items:flex-end;gap:4px">${al?'<span class="chip bad">Alergia</span>':''}${e&&e.baixo?'<span class="chip warn">Repor</span>':''}</span>`}
function consRow(c){const {out}=consAvisos(c);return `<span><b>${esc(br(c.data))} · ${esc(c.hora)} · ${esc(c.esp||'Consulta')}</b><small>${esc([c.prof,c.local].filter(Boolean).join(' · '))}${c.acomp?' · acompanha '+esc(c.acomp):''}</small>${out.length?`<small>🔔 Aviso ${out.map(a=>a.k==='d1'?'1 dia antes':'2 h antes').join(' e ')}</small>`:''}${c.obs?`<small>${esc(c.obs)}</small>`:''}</span>${c.data<today()?'<span class="chip n">Passada</span>':c.data===today()?'<span class="chip warn">Hoje</span>':c.data===addDays(today(),1)?'<span class="chip">Amanhã</span>':''}`}
function tabMeds(r){const I=interRes(r),A=medsOf(r).map(m=>[m,alergiaHit(r,m)]).filter(x=>x[1]);
 return `<div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Remédios</h2><button class="btn" data-a="medNovo">+ Adicionar</button></div>
 ${A.length||I.length?`<div class="alerts" style="margin-top:12px">${A.map(([m,a])=>`<div class="al bad"><span class="ali">!</span><span><b>Alergia: ${esc(m.nome)}</b><small>A ficha diz alergia a ${esc(tc(a))}. Confira a receita antes de dar.</small></span></div>`).join('')}${I.map(x=>`<div class="al ${x.sev==='grave'?'bad':x.sev==='moderada'?'warn':''}"><span class="ali">${x.sev==='grave'?'!':'i'}</span><span><b>${esc(SEVLBL[x.sev])}: ${esc(x.t)}</b><small>${esc(x.a.nome)} com ${esc(x.b.nome)}. ${esc(x.p)} ${esc(x.o)}</small></span></div>`).join('')}</div>`:medsOf(r).length>1?'<p class="note">Nenhuma combinação de risco encontrada na base revisada do WePill.</p>':''}
 <div class="rows" style="margin-top:12px">${(r.meds||[]).map(m=>`<button class="it" data-a="medEdit" data-id="${esc(m.id)}">${medRow(r,m)}</button>`).join('')||'<p class="meta">Nenhum remédio ainda. Toque em Adicionar para escanear a caixa, tirar foto da receita ou digitar o nome.</p>'}</div></div>`}
function tabCons(r){return `<div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Consultas</h2></div>
 <div class="rows" style="margin-top:12px">${(r.cons||[]).slice().sort((a,b)=>(a.data+a.hora)<(b.data+b.hora)?-1:1).map(c=>`<button class="it" data-a="consEdit" data-rid="${esc(r.id)}" data-id="${esc(c.id)}">${consRow(c)}</button>`).join('')||'<p class="meta">Nenhuma consulta marcada.</p>'}<button class="it addrow" data-a="consNova"><span class="plus">+</span><b>Adicionar nova consulta</b></button></div></div>`}
const RECENT=new Set();/* doses marcadas agora continuam na lista para dar Desfazer */
function viewMeds(){
 const D=dosesHoje(),AL=alertas(),RP=AL.filter(a=>!a.to&&/^(Repor|Em falta)/.test(a.t)),A=AL.filter(a=>!a.to&&/Alergia/.test(a.t));
 const isDar=d=>!d.st&&['atrasada','esquecida','agora'].includes(d.estado),isProx=d=>!d.st&&d.estado==='depois',isFeita=d=>!!d.st;
 const F={dar:['Para dar agora',isDar],prox:['Próximas',isProx],feitas:['Registradas',isFeita],todas:['Todas',()=>true]};
 if(!F[S.mf])S.mf=D.some(isDar)?'dar':D.some(isProx)?'prox':'todas';
 const L=D.filter(d=>F[S.mf][1](d)||RECENT.has(d.k)),H=[...new Set(L.map(d=>d.h))];
 const stTxt=d=>{const s=d.st;return s?s.s==='tomada'?`<span class="dtag ok">✓ ${esc(s.por)}${s.em?' · '+esc(s.em):''}${s.motivo?' · antes da hora: '+esc(s.motivo):''}</span>`:`<span class="dtag pul">Não deu: ${esc(s.motivo||'pulado')}</span>`:d.estado==='esquecida'?'<span class="dtag bad">Passou 2 h</span>':d.estado==='atrasada'?'<span class="dtag bad">Atrasado</span>':d.estado==='agora'?'<span class="dtag now">Hora de dar</span>':''};
 const med=d=>`<div class="dm ${d.st?d.st.s:d.estado}"><i class="dot"></i><span class="dmn"><b>${esc(d.m.nome)}${d.m.dose?' '+esc(d.m.dose):''}</b> <small>${esc(qtdTxt(d.m))}${d.m.como?' · '+esc(d.m.como):''}</small></span>${stTxt(d)}<span class="dact">${d.st?`<button class="btn line sm" data-a="doseUndo" data-k="${esc(d.k)}">Desfazer</button>`:`<button class="btn sm" data-a="dose" data-k="${esc(d.k)}">Tomei</button><button class="btn line sm" data-a="dosePula" data-k="${esc(d.k)}">Não deu</button>`}</span></div>`;
 const bloco=h=>{const LH=L.filter(d=>d.h===h),R=[...new Set(LH.map(d=>d.r))],late=LH.some(d=>!d.st&&(d.estado==='atrasada'||d.estado==='esquecida'));
  return `<section class="dblk${late?' late':''}"><div class="dhr"><b>${esc(h)}</b><small>${LH.filter(isFeita).length}/${LH.length}</small></div><div class="drows">${R.map(r=>{const G=LH.filter(d=>d.r===r),pend=G.filter(d=>!d.st);
   return `<div class="dres"><div class="dwho"><button class="rname" data-a="sel" data-id="${esc(r.id)}">${esc(r.nome)}</button><small>Quarto ${esc(r.quarto)} · Grau ${esc(r.grau||'?')}</small>${r.alerg?`<small class="alg">Alergia: ${esc(r.alerg)}</small>`:''}${pend.length>1?`<button class="linkb" style="margin:2px 0 0;min-height:32px;padding:0" data-a="doseTodos" data-ks="${esc(pend.map(d=>d.k).join(','))}">✓ Tomou os ${pend.length}</button>`:''}</div><div class="dmeds">${G.map(med).join('')}</div></div>`}).join('')}</div></section>`};
 return `<div class="top"><div><h1>Remédios do dia</h1><p>${dia(today())} · ${D.filter(d=>d.st&&d.st.s==='tomada').length} de ${D.length} doses dadas</p></div><button class="btn" data-a="medNovoG">+ Novo remédio</button></div>
 <div class="mfil" role="tablist">${Object.entries(F).map(([k,[n,fn]])=>{const c=D.filter(fn).length,bad=k==='dar'&&D.some(d=>!d.st&&(d.estado==='atrasada'||d.estado==='esquecida'));return `<button role="tab" data-a="mf" data-f="${esc(k)}" aria-selected="${S.mf===k}"${bad?' class="bad"':''}>${n}<b>${c}</b></button>`}).join('')}</div>
 ${RP.length?`<section class="repo"><h2>Repor ou comprar <small>${RP.length} ${RP.length>1?'remédios':'remédio'}</small></h2>${alertBox(RP,20)}</section>`:''}
 ${A.length?`<details class="mav"><summary>⚠ ${A.length} ${A.length>1?'avisos':'aviso'} de estoque, alergia ou combinação</summary>${alertBox(A,20)}</details>`:''}
 ${D.length?(L.length?H.map(bloco).join(''):`<div class="card"><p class="meta">${S.mf==='dar'?'Nada para dar agora. Tudo em dia.':'Nada nesta lista.'}</p></div>`):'<div class="card"><p class="meta">Nenhum remédio para hoje. Cadastre na ficha de cada residente ou em Novo remédio.</p></div>'}
 <p class="note">Doses com mais de 10 minutos sem marcar ficam como atrasadas, como no app WePill.${DEMO?' Ligado ao WePill, cada horário vira alarme no celular da equipe e o "Tomei" avisa a família.':' Cada "Tomei" fica gravado com o nome de quem deu e a hora.'}</p>`;
}
function viewAgenda(){
 const P=proxCons(),A=alertas().filter(a=>a.to==='agenda');
 return `<div class="top"><div><h1>Agenda</h1><p>Consultas marcadas de todos os residentes.</p></div></div>
 ${alertBox(A,4)}
 <div class="card"><div class="rows">${P.map(({r,c})=>`<button class="it" data-a="consEdit" data-rid="${esc(r.id)}" data-id="${esc(c.id)}"><span><b>${esc(dia(c.data))} · ${esc(c.hora)} · ${esc(c.esp||'Consulta')}</b><small>${esc(r.nome)} · ${esc([c.prof,c.local].filter(Boolean).join(' · '))}</small>${consAvisos(c).out.length?`<small>🔔 Aviso ${consAvisos(c).out.map(a=>a.k==='d1'?'1 dia antes':'2 h antes').join(' e ')}</small>`:''}</span>${c.data===today()?'<span class="chip warn">Hoje</span>':c.data===addDays(today(),1)?'<span class="chip">Amanhã</span>':''}</button>`).join('')||'<p class="meta">Nenhuma consulta marcada.</p>'}<button class="it addrow" data-a="consNovaG"><span class="plus">+</span><b>Adicionar nova consulta</b></button></div></div>`;
}

function viewFam(){
 const L=S.res.flatMap(r=>(r.cont||[]).map(c=>({r,c})));
 return `<div class="top"><div><h1>Familiares</h1><p>Contatos de todos os residentes, num lugar só.</p></div></div>
 <div class="card"><div class="rows">${L.map(({r,c})=>`<button class="it" data-a="editSub" data-k="cont" data-rid="${esc(r.id)}" data-id="${esc(c.id)}"><span><b>${esc(c.nome)} ${c.resp?'<span class="chip">Responsável</span>':''}</b><small>${esc(c.par)} de ${esc(r.nome)} · ${esc(c.fone)}</small></span><span class="chip n">Quarto ${esc(r.quarto)}</span></button>`).join('')||'<p class="meta">Nenhum familiar cadastrado.</p>'}</div></div>`;
}
function viewEquipe(){
 return `<div class="top"><div><h1>Equipe</h1><p>${S.equipe.length} profissionais${DEMO||!CATUAL?'':` · código da casa <b>${esc(CATUAL.codigo)}</b>`}</p></div>${DEMO||!CATUAL?'':'<button class="btn line" data-a="copiaAcesso">Copiar link da equipe</button>'}${podeEquipe()&&!DEMO&&CATUAL?'<button class="btn line" data-a="histGeral">Histórico</button>':''}<button class="btn" data-a="novoEq">+ Novo profissional</button></div>
 <div class="stats">${TURNOS.map(t=>`<div class="stat"><b>${S.equipe.filter(p=>p.turno===t).length}</b><span>${t}</span></div>`).join('')}</div>
 <div class="card"><div class="rows">${S.equipe.map(p=>`<button class="it" data-a="editEq" data-id="${esc(p.id)}"><span><b>${esc(p.nome)}</b><small>${esc(p.funcao)} · ${esc(p.fone||'sem telefone')}${DEMO?(p.email?' · '+esc(p.email):''):p.login?' · entra com senha':p.email?' · entra pelo e-mail':' · sem senha'}${p.admin?' · administra':''}${p.conselho?' · '+esc(p.conselho):''}${p.ativo===false?' · <b>bloqueado</b>':''}</small></span><span class="chip ${p.turno==='Noite'?'gIII':p.turno==='Tarde'?'gII':''}">${esc(p.turno)}</span></button>`).join('')}</div></div>`;
}
function viewQuartos(){
 const tot=leitos(),oc=ocupados();
 return `<div class="top"><div><h1>Quartos</h1><p>${oc} de ${tot} leitos ocupados · ${tot-oc} livres</p></div><button class="btn" data-a="novoQt">+ Novo quarto</button></div>
 <div class="qgrid">${S.quartos.map(q=>{const o=occ(q);return `<div class="qcard" data-a="qtVer" data-id="${esc(q.id)}" role="button" tabindex="0" style="cursor:pointer"><h3>Quarto ${esc(q.num)}</h3><span class="meta">${esc(q.tipo)} · ${esc(q.leitos)} ${+q.leitos>1?'leitos':'leito'}</span><div class="beds">${Array.from({length:+q.leitos},(_,i)=>`<i class="${i<o.length?'on':''}"></i>`).join('')}</div>${o.map(r=>`<button class="qres" data-a="sel" data-id="${esc(r.id)}" title="Abrir a ficha"><b>${esc(r.nome)}</b>${grauChip(r.grau)}</button>`).join('')||'<span class="chip">Livre</span>'}</div>`}).join('')}</div>
 <p class="note">Toque no nome para abrir a ficha. Toque no quarto para ver todos que estão nele.</p>`;
}
function qtVer(q){const o=occ(q),t=today(),D=dosesHoje();
 const info=r=>{const l=last(r),M=medsOf(r),pc=proxCons().find(x=>x.r===r),resp=(r.cont||[]).find(c=>c.resp)||(r.cont||[])[0],dr=D.filter(d=>d.r===r),pend=dr.filter(d=>!d.st);
  const prox=pend.find(d=>['atrasada','esquecida','agora','depois'].includes(d.estado));
  return `<div class="qinfo"><div class="row" style="justify-content:space-between;gap:8px"><span class="row" style="gap:10px"><span class="av">${esc(ini(r.nome))}</span><span><b style="font:600 19px var(--fd)">${esc(r.nome)}</b><br><span class="meta">${esc(r.idade)} anos · ${r.sexo==='M'?'Masculino':'Feminino'}</span></span></span><span class="row" style="gap:6px">${grauChip(r.grau)}${vencida(r)?'<span class="chip bad">Avaliar</span>':''}</span></div>
  <dl><dt>Alergias</dt><dd>${r.alerg?`<b style="color:var(--ri)">${esc(r.alerg)}</b>`:'Nenhuma informada'}</dd>
  <dt>Saúde</dt><dd>${esc(r.obs||'Sem observações')}</dd>
  <dt>Remédios</dt><dd>${M.length?esc(M.map(m=>m.nome+(m.dose?' '+m.dose:'')).join(', ')):'Nenhum'}</dd>
  <dt>Hoje</dt><dd>${dr.length?`${dr.filter(d=>d.st&&d.st.s==='tomada').length} de ${dr.length} doses dadas${prox?` · próxima ${esc(prox.h)} ${esc(prox.m.nome)}${prox.estado==='atrasada'||prox.estado==='esquecida'?' <span class="chip bad">Atrasada</span>':''}`:''}`:'Sem remédio hoje'}</dd>
  <dt>Consulta</dt><dd>${pc?`${esc(dia(pc.c.data))} · ${esc(pc.c.hora)} · ${esc(pc.c.esp||'Consulta')}`:'Nenhuma marcada'}</dd>
  <dt>Avaliação</dt><dd>${l?'em '+br(l.data)+(l.avaliador?' por '+esc(l.avaliador):''):'Ainda não avaliado'}</dd>
  <dt>Família</dt><dd>${resp?`${esc(resp.nome)} (${esc(resp.par)}) · <a href="tel:${esc(String(resp.fone||'').replace(/[^\d+]/g,''))}">${esc(resp.fone)}</a>`:'Nenhum contato'}</dd>
  <dt>Entrada</dt><dd>${br(r.entrada)}${r.conv?' · '+esc(r.conv):''}</dd></dl>
  <button class="btn sm" style="margin-top:10px" data-q="sel" data-id="${esc(r.id)}">Abrir ficha completa</button></div>`};
 QV=q;$('qBody').innerHTML=`<h2 style="font-size:24px;font-weight:600;margin:0">Quarto ${esc(q.num)}</h2><p class="meta" style="margin:4px 0 0">${esc(q.tipo)} · ${o.length} de ${esc(q.leitos)} ${+q.leitos>1?'leitos ocupados':'leito ocupado'}</p>${o.map(info).join('')||'<p class="note">Quarto livre.</p>'}`;
 $('qdlg').showModal()}
let QV=null;
function avisosVer(){const A=alertas(),G=[['bad','Urgente'],['warn','Atenção'],['','Informação']];
 $('aT').textContent=`Avisos de hoje (${A.length})`;
 $('aBody').innerHTML=G.map(([k,n])=>{const L=A.filter(a=>(a.sev||'')===k);return L.length?`<div class="sec">${n} · ${L.length}</div><div class="avl">${L.map((a,i)=>`<button type="button" class="avr ${k}" data-i="${A.indexOf(a)}"><i></i><span><b>${esc(a.t)}</b><small>${esc(a.s)}</small></span><span class="avg">›</span></button>`).join('')}</div>`:''}).join('')||'<p class="meta">Nenhum aviso.</p>';
 AV=A;$('adlg').showModal()}
let AV=[];
function viewMais(){
 const T=[['rem','Remédios do dia','meds','--c:var(--gs)'],['eq','Equipe','equipe','--c:var(--lav);--ci:var(--lavi)'],['qt','Quartos','quartos','--c:var(--as);--ci:var(--ai)'],['fam','Familiares','fam','--c:var(--rs);--ci:var(--ri)'],['casa','Perfil da casa','casa','--c:var(--lav);--ci:var(--lavi)'],['guia','Orientações','guia','--c:var(--as);--ci:var(--ai)'],...(MINHAS.length>1?[['casa','Trocar de casa','trocar','--c:var(--sky);--ci:var(--skyi)']]:[]),['out','Sair','sair','--c:var(--rs);--ci:var(--ri)']];
 return `<div class="top"><div><h1>Mais</h1><p>${esc(S.casa.nome)}</p></div></div><div class="tiles">${T.map(t=>`<button class="tile" data-a="go" data-to="${esc(t[2])}" style="${t[3]}"><span class="ic">${svg(t[0])}</span><b>${esc(t[1])}</b></button>`).join('')}</div>`;
}
function tabDados(r){const F=[['Idade',r.idade?r.idade+' anos':''],['Sexo',r.sexo==='M'?'Masculino':r.sexo==='F'?'Feminino':''],['Quarto',r.quarto],['Entrada',br(r.entrada)],['Convênio',r.conv],['CPF',r.cpf],['Alergias',r.alerg||'Nenhuma informada'],['Observações',r.obs]];
 return `<div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Dados do residente</h2><button class="btn ghost" data-a="editar">Editar</button></div><div class="kv" style="margin-top:12px">${F.map(f=>`<div><span>${f[0]}</span><b>${esc(f[1]||'—')}</b></div>`).join('')}</div></div>`}
function tabList(r,k,title,rowFn){return `<div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">${title}</h2><button class="btn" data-a="subNovo" data-k="${esc(k)}">+ Adicionar</button></div><div class="rows" style="margin-top:12px">${(r[k]||[]).map(x=>`<button class="it" data-a="subEdit" data-k="${esc(k)}" data-id="${esc(x.id)}">${rowFn(x)}</button>`).join('')||'<p class="meta">Nada cadastrado ainda.</p>'}</div></div>`}
const TABS=[['resumo','Planilhas e grau'],['dados','Dados'],['cont','Família'],['meds','Remédios'],['cons','Consultas']];
function tabBody(r){
 if(S.tab==='dados')return tabDados(r);
 if(S.tab==='cont')return tabList(r,'cont','Família',c=>`<span><b>${esc(c.nome)} ${c.resp?'<span class="chip">Responsável</span>':''}</b><small>${esc(c.par)} · ${esc(c.fone)}</small></span>`);
 if(S.tab==='meds')return tabMeds(r);
 if(S.tab==='cons')return tabCons(r);
 return null;
}

function viewRes(){
 const R=S.res.filter(r=>r.nome.toLowerCase().includes(q.toLowerCase()));
 const c=g=>S.res.filter(r=>r.grau===g).length;
 const sel=S.res.find(r=>r.id===S.sel);
 return `<div class="top"><div><h1>Residentes</h1><p>${esc(S.casa.nome)} · ${ocupados()} de ${leitos()} leitos ocupados</p></div><button class="btn" data-a="novo">+ Novo residente</button></div>
 <div class="stats">
  <div class="stat"><b>${c('I')}</b><span>Grau I</span></div>
  <div class="stat"><b>${c('II')}</b><span>Grau II</span></div>
  <div class="stat"><b>${c('III')}</b><span>Grau III</span></div>
  <div class="stat"><b style="color:var(--r)">${S.res.filter(vencida).length}</b><span>Avaliação pendente ou vencida</span></div>
 </div>
 <div class="split ${sel?'detail':''}">
  <div class="list">
   <input class="search" id="busca" type="search" placeholder="Buscar residente" value="${esc(q)}" aria-label="Buscar residente">
   ${R.map(r=>{const l=last(r);return `<button class="res" data-a="sel" data-id="${esc(r.id)}" aria-current="${r.id===S.sel}"><span class="av">${esc(ini(r.nome))}</span><span><b>${esc(r.nome)}</b><small>Quarto ${esc(r.quarto)} · ${esc(r.idade)} anos · ${l?'avaliado em '+br(l.data):'sem avaliação'}</small></span><span class="row" style="flex-direction:column;align-items:flex-end;gap:4px">${grauChip(r.grau)}${vencida(r)?'<span class="chip bad">Avaliar</span>':''}</span></button>`}).join('')||'<p class="empty">Nenhum residente encontrado.</p>'}
   <p class="sample">Residentes de exemplo, inventados para a simulação.</p>
  </div>
  <div class="pane">${sel?detail(sel):'<div class="card empty">Escolha um residente para ver a ficha e as avaliações.</div>'}</div>
 </div>`;
}

function detail(r){
 const l=last(r);
 const sc=l&&score(l.notas,l.planilhas),ix=sc&&indice(sc);
 const color=v=>v===1?'var(--g)':v===2?'var(--a)':'var(--r)';
 return `
 <div class="card">
  <div class="head"><span class="av">${esc(ini(r.nome))}</span><div style="flex:1"><h2>${esc(r.nome)}</h2><div class="meta">${esc(r.idade)} anos · Quarto ${esc(r.quarto)} · ${esc((r.cont||[]).find(c=>c.resp)?.nome||'sem familiar responsável')}</div></div>${!DEMO&&Nuvem.admin?'<button class="btn line" data-a="quemAbriu">Quem abriu</button>':''}${grauChip(r.grau)}</div>
  ${r.alerg?`<p class="note" style="background:var(--rs);color:var(--ri)"><b>Alergia:</b> ${esc(r.alerg)}</p>`:''}
  <div class="tabs">${TABS.map(t=>`<button data-a="tab" data-t="${esc(t[0])}" aria-pressed="${(S.tab||'resumo')===t[0]}">${t[1]}${['cont','meds','cons'].includes(t[0])?` (${(r[t[0]]||[]).length})`:''}</button>`).join('')}</div>
 </div>
 ${tabBody(r)??`<div class="card">
  <h3 style="margin-top:0">Planilhas deste residente</h3>
  <div class="row">${SHEETS.map(s=>`<span class="chip ${r.planilhas.includes(s.id)?'':'n'}">${r.planilhas.includes(s.id)?'✓ ':''}${esc(s.nome)}</span>`).join('')}</div>
  <div class="row" style="margin-top:18px"><button class="btn" data-a="avaliar">${r.avals.length?'Reavaliar (abrir planilhas)':'Preencher planilhas'}</button></div>
 </div>
 ${r.avals.length?'':`<div class="card next"><h2>Próximo passo</h2><div class="steps"><span class="done">1. Cadastro ✓</span><span class="now">2. Preencher as planilhas</span><span>3. Grau calculado</span></div><p class="meta">${esc(r.nome.split(' ')[0])} ainda não tem grau. Preencha as planilhas e o grau é calculado no final.</p><button class="btn" data-a="avaliar">Abrir as planilhas</button></div>`}
 ${l?`<div class="card">
  <h2>Última avaliação</h2>
  ${l?`<div class="row" style="justify-content:space-between"><span class="meta">${br(l.data)} · por ${esc(l.avaliador)} · reavaliar até ${br(addDays(l.data,S.casa.reav))}</span><span class="row"><span class="chip n">${sc.sum} de ${sc.max} pontos</span>${ix?`<span class="chip ${ix[1]}">Necessidade ${ix[0].toLowerCase()}</span>`:''}</span></div>
  ${(()=>{const ds=dimsOf(l.planilhas),G=[[3,'Precisa de ajuda integral','n3'],[2,'Precisa de ajuda parcial','n2'],[1,'Faz sozinho','n1']];
   return `<div class="niv">${G.map(([v,t,c])=>{const L=ds.filter(d=>l.notas[d]===v);return `<div class="nivb ${c}"><div class="nivh"><span>${t}</span><b>${L.length}</b></div>${L.length?`<ul>${L.map(d=>`<li>${esc(DIMS[d][0])}</li>`).join('')}</ul>`:'<p class="meta" style="margin:6px 0 0">Nenhuma</p>'}</div>`}).join('')}</div>`})()}
  ${l.alertas?`<p class="note"><b>Alertas:</b> ${esc(l.alertas)}</p>`:''}`:''}
 </div>`:''}
 ${r.avals.length>1?`<div class="card"><h2>Histórico</h2><div class="hist">${r.avals.slice().reverse().map(a=>{const s=score(a.notas,a.planilhas);return `<div><span>${br(a.data)} · ${esc(a.avaliador)}</span><span>${s.sum}/${s.max} · ${a.grau?'Grau '+esc(a.grau):'sem grau'}</span></div>`}).join('')}</div></div>`:''}`}`;
}

function startAval(r){
 const l=last(r);/* reavaliação já vem com as respostas da última: só muda o que mudou */
 S.draft={rid:r.id,data:today(),avaliador:S.user||'',notas:l?{...l.notas}:{},planilhas:[...r.planilhas],grau:r.grau||'',resp:l?.resp||S.casa.rt||'',just:l?.just||'',alertas:l?.alertas||'',base:l?l.data:''};
 S.view='aval';render();scrollTo(0,0);
}

function viewAval(){
 const D=S.draft,r=S.res.find(x=>x.id===D.rid);
 if(!r){S.view='res';return viewRes()}
 const sc=score(D.notas,D.planilhas),ix=indice(sc);
 return `
 <div class="top"><div><h1>Planilhas de ${esc(r.nome.split(' ')[0])}</h1><p>${D.base?`Respostas da última avaliação (${br(D.base)}) já marcadas. Mude só o que mudou e salve.`:'Responda as perguntas: o grau aparece calculado no final.'}</p></div></div>
 <div class="steps" style="margin-bottom:16px"><span class="done">1. Cadastro ✓</span><span class="${sc.n<sc.tot||!sc.tot?'now':'done'}">2. Preencher as planilhas${sc.tot&&sc.n===sc.tot?' ✓':` (${sc.n}/${sc.tot})`}</span><span class="${sc.tot&&sc.n===sc.tot?'now':''}">3. Grau calculado</span></div>
 <div class="card">
  <div class="two">
   <div><label for="dData">Data da avaliação</label><input type="date" id="dData" value="${esc(D.data)}" data-f="data"></div>
   <div><label for="dAv">Avaliador(a)</label><input type="text" id="dAv" value="${esc(D.avaliador)}" data-f="avaliador" placeholder="Nome de quem avaliou"></div>
  </div>
  <p class="note">Reavaliação prevista: ${br(addDays(D.data||today(),S.casa.reav))} (a casa reavalia a cada ${esc(S.casa.reav)} dias).</p>
  <h3>Planilhas desta avaliação</h3>
  <div class="sheets">${SHEETS.map(s=>{const on=D.planilhas.includes(s.id);const p=score(D.notas,[s.id]);return `<button class="sheet" data-a="tgl" data-s="${esc(s.id)}" aria-pressed="${on}"><span class="tick">${on?'✓':''}</span><span><b>${esc(s.nome)}</b><small style="display:block">${s.dims.map(d=>DIMS[d][0]).join(', ')}</small><small style="display:block">${on?`${p.n} de ${p.tot} respondidas · ${p.sum} pts`:'Não usada nesta avaliação'}</small></span></button>`}).join('')}</div>
  <div class="row" style="margin-top:12px"><button class="btn ghost" data-a="todas">Usar as 3 juntas</button><span class="meta">${D.planilhas.length===3?'Avaliação completa: as 10 dimensões da matriz.':D.planilhas.length?'Avaliação parcial: só as planilhas marcadas.':'Marque pelo menos uma planilha.'}</span></div>
 </div>
 ${D.planilhas.length?`<div class="card">${SHEETS.filter(s=>D.planilhas.includes(s.id)).map(s=>{const p=score(D.notas,[s.id]);return `<div class="group"><h3><span>${esc(s.nome)}</span><span class="chip n">${p.sum} de ${p.max} pts</span></h3>${s.dims.map(d=>`<div class="q"><div><b>${esc(DIMS[d][0])}</b><p>${esc(DIMS[d][1])}</p></div><div class="opts" role="group" aria-label="${esc(DIMS[d][0])}">${OPTS.map(o=>`<button class="opt" data-a="nota" data-d="${esc(d)}" data-v="${o[0]}" aria-pressed="${D.notas[d]===o[0]}" title="${esc(o[2])}"><strong>${o[0]}</strong>${esc(o[1])}</button>`).join('')}</div></div>`).join('')}</div>`}).join('')}
  <div class="sum"><div><span>Pontuação</span><b>${sc.sum} de ${sc.max}</b></div><div><span>Respondidas</span><b>${sc.n}/${sc.tot}</b></div><div class="gr"><span>Grau calculado</span><b>${calcGrau(D.notas,D.planilhas).g?'Grau '+calcGrau(D.notas,D.planilhas).g:'—'}</b></div></div>
  <p class="note">Índice interno de necessidade: ${ix?ix[0].toLowerCase():'aparece quando tudo estiver respondido'} (faixas 10–13 baixa, 14–20 moderada, 21–30 alta).</p>
 </div>`:''}
 <div class="card">
  <h2>Grau de dependência</h2>
  <p class="meta" style="margin-top:-4px">Calculado automaticamente pelas respostas das 3 planilhas, seguindo os critérios da RDC Anvisa 502/2021.</p>
  ${(()=>{const G=calcGrau(D.notas,D.planilhas);return `<div class="result ${G.g?'':'pend'}"><div class="big">${G.g?`Grau<strong>${G.g}</strong>`:'Grau<strong>?</strong>'}</div><div><b>${G.g?'Grau '+G.g+' calculado':'Ainda não dá para calcular'}</b><ul>${G.why.map(w=>`<li>${esc(w)}</li>`).join('')}</ul>${G.g&&!S.casa.graus.includes(G.g)?`<p class="chip bad" style="margin-top:8px">A casa não atende o Grau ${G.g} (ver Perfil da casa)</p>`:''}</div></div>
  <div class="grau">${GRAUS.map(g=>`<div class="gopt ${G.g===g[0]?'on':''}"><b>Grau ${g[0]}</b>${esc(g[1])}</div>`).join('')}</div>`})()}
  <div class="two"><div><label for="dResp">Conferido por (responsável técnico)</label><input type="text" id="dResp" value="${esc(D.resp)}" data-f="resp"></div><div></div></div>
  <label for="dJust">Justificativa / observações</label><textarea id="dJust" data-f="just">${esc(D.just)}</textarea>
  <label for="dAl">Sinais de alerta / encaminhamentos</label><textarea id="dAl" data-f="alertas">${esc(D.alertas)}</textarea>
  <div class="row" style="margin-top:16px;justify-content:flex-end"><button class="btn line" data-a="cancelAval">Cancelar</button><button class="btn" data-a="salvarAval">Salvar avaliação</button></div>
 </div>`;
}

function viewCasa(){
 const C=S.casa;
 return `<div class="top"><div><h1>Perfil da casa</h1><p>Cada casa define como trabalha. Estas escolhas valem para todos os residentes.</p></div></div>
 <div class="card">
  <h2>Dados da casa</h2>
  ${CATUAL?`<p class="meta" style="margin-top:-4px">Código da casa: <b>${esc(CATUAL.codigo)}</b>${CATUAL.capacidade?` · plano para ${CATUAL.capacidade} residentes, ${S.res.length} cadastrados`:''}${MINHAS.length>1?' · <button type="button" class="linkb" style="margin:0;min-height:0" data-a="go" data-to="trocar">Trocar de casa</button>':''}</p>${CATUAL.capacidade&&S.res.length>CATUAL.capacidade?`<p class="note">A casa passou dos ${CATUAL.capacidade} residentes do plano. Nada foi bloqueado; fale com o WePill para ajustar.</p>`:''}`:''}
  <div class="two">
   <div><label for="cNome">Nome da casa</label><input type="text" id="cNome" data-c="nome" value="${esc(C.nome)}"></div>
   <div><label for="cCid">Cidade</label><input type="text" id="cCid" data-c="cidade" value="${esc(C.cidade)}"></div>
   <div><label for="cCap">Leitos</label><input type="text" id="cCap" value="${leitos()} leitos em ${S.quartos.length} quartos (ver Quartos)" disabled></div>
   <div><label for="cRt">Responsável técnico(a)</label><input type="text" id="cRt" data-c="rt" value="${esc(C.rt)}"></div>
  </div>
  <div class="row" style="gap:14px;margin-top:14px;align-items:center"><img src="${esc(logoDe())}" alt="Logo da casa" style="width:120px;height:auto;border-radius:16px;border:1px solid var(--hair)"><span><label for="cLogo" style="margin:0">Logo da casa</label><input type="file" id="cLogo" accept="image/*"><small class="meta" style="display:block">Aparece no menu e no Início. Abaixo dela fica "Desenvolvido por WePill".</small>${C.logo?'<button type="button" class="linkb" data-a="logoTira" style="margin:0">Voltar para o ícone padrão</button>':''}</span></div>
 </div>
 <div class="card">
  <h2>Graus que a casa atende</h2>
  <p class="meta" style="margin-top:-4px">O grau de cada residente é calculado pelas planilhas. Aqui a casa diz quais graus recebe; se um residente ficar num grau não atendido, aparece um aviso.</p>
  <div class="checks">${GRAUS.map(g=>`<label><input type="checkbox" data-cg="${g[0]}" ${C.graus.includes(g[0])?'checked':''}> Grau ${g[0]}</label>`).join('')}</div>
 </div>
 <div class="card">
  <h2>Planilhas padrão para novos residentes</h2>
  <div class="checks">${SHEETS.map(s=>`<label><input type="checkbox" data-cp="${esc(s.id)}" ${C.padrao.includes(s.id)?'checked':''}> ${esc(s.nome)}</label>`).join('')}</div>
  <label for="cReav">Reavaliar a cada (dias)</label><input type="number" id="cReav" data-c="reav" value="${esc(C.reav)}" style="max-width:200px">
  <p class="note">Além do prazo, reavalie sempre que houver queda, internação, mudança cognitiva, de mobilidade ou de condição clínica.</p>
 </div>
 ${!DEMO&&Nuvem.admin?`<div class="card"><h2>Cópia de segurança</h2><p class="meta">O sistema guarda uma cópia por dia, sozinho. Se quiser ter a sua, baixe o arquivo e guarde em lugar seguro: ele tem dados de saúde dos residentes. O WePill usa esse arquivo para recuperar a casa, se precisar.</p><button class="btn line" data-a="copia">Baixar cópia</button></div>`:''}
 ${DEMO?`<div class="card"><h2>Recomeçar a simulação</h2><p class="meta">Apaga o que foi feito neste navegador e volta aos residentes de exemplo.</p><button class="btn line" data-a="reset">Restaurar exemplo</button></div>`:''}`;
}

function viewGuia(){
 const G=[['Objetivo','Instrumento de apoio para organizar informações sobre autonomia, dependência e necessidades de cuidado. Não é instrumento diagnóstico nem substitui avaliação clínica.'],['Como preencher','Observe o desempenho habitual do residente e registre uma nota por dimensão. Se houver dúvida, registre a observação e solicite avaliação do profissional responsável.'],['Nota 1','Realiza a atividade com autonomia, sem ajuda de outra pessoa. Pode utilizar dispositivo de apoio, como bengala ou andador.'],['Nota 2','Necessita de ajuda parcial, orientação, supervisão ou apoio de outra pessoa em parte da atividade.'],['Nota 3','Necessita de ajuda integral ou assistência frequente/contínua para realizar a atividade.'],['As 3 planilhas','As 10 dimensões da matriz foram divididas em três planilhas: Autocuidado e higiene (banho, vestir-se, alimentação, uso do banheiro, continência), Mobilidade e segurança (transferências, locomoção, quedas) e Cognição e medicamentos. Usadas juntas formam a matriz completa.'],['Faixas do índice','10–13: baixa necessidade; 14–20: moderada; 21–30: alta. As faixas foram ajustadas para andar junto com o grau: até 3 ajudas parciais fica em baixa. São faixas internas, sem validação clínica ou normativa.'],['Atenção regulatória','A RDC Anvisa nº 502/2021 define os graus I, II e III por critérios próprios. Neste protótipo o grau é calculado pelas respostas: Grau I sem ajuda em nenhuma das 6 atividades de autocuidado (banho, vestir-se, alimentação, transferências, uso do banheiro, continência) e cognição preservada; Grau II com ajuda em até 3 delas ou alteração cognitiva controlada (nota 2); Grau III com ajuda em todas as 6, ou cognição com nota 3. Com ajuda em 4 ou 5 atividades, que a RDC não define, o grau vai para III só se houver ajuda integral (nota 3) em 2 ou mais delas; senão fica no II. O responsável técnico confere.'],['Reavaliação','Periodicamente e sempre que houver mudança relevante: queda, internação, alteração cognitiva, perda funcional, mudança de mobilidade ou condição clínica.'],['Privacidade','Acesso restrito à equipe autorizada. Evitar compartilhar dados pessoais ou de saúde sem necessidade e base adequada.']];
 return `<div class="top"><div><h1>Orientações</h1><p>Da matriz de avaliação usada como modelo.</p></div></div>
 <div class="card guide"><dl>${G.map(g=>`<dt>${esc(g[0])}</dt><dd>${esc(g[1])}</dd>`).join('')}</dl>
 <p class="note">Referências: <a href="https://bvsms.saude.gov.br/bvs/publicacoes/guia_atencao_reabilitacao_pessoa_idosa.pdf">Ministério da Saúde, Guia de Atenção à Reabilitação da Pessoa Idosa</a> e ANVISA RDC nº 502/2021.</p></div>`;
}


$('mdX').addEventListener('click',()=>{$('mdlg').close();MD=null});
$('mdDel').addEventListener('click',()=>{const rid=MD.rid,it=MD.item;$('mdlg').close();MD=null;render();if(!it)return;if(pode('suspender'))return suspender(rid,it);const r=S.res.find(x=>x.id===rid),m=r&&r.meds.find(x=>x.id===it.id);if(m)pedeSuspensao(r,m)});
$('mdForm').addEventListener('submit',e=>{e.preventDefault();mdSave()});
$('mdlg').addEventListener('click',e=>{if(!MD)return;const b=e.target.closest('button');if(!b||b.type==='submit'||b.id)return;const d=MD.d,ds=b.dataset;
 if('madd' in ds){mdRead();d.horas.push('12:00');mdDraw()}
 else if(ds.mx!=null){mdRead();d.horas.splice(+ds.mx,1);mdDraw()}
 else if(ds.mpre){mdRead();d.horas=ds.mpre.split(',');mdDraw()}
 else if(ds.md!=null){mdRead();d.dias[+ds.md]=d.dias[+ds.md]?0:1;mdDraw()}
 else if('mtodos' in ds){mdRead();d.dias=[1,1,1,1,1,1,1];mdDraw()}
 else if(ds.cm){mdRead();const [i,j]=ds.cm.split(':').map(Number);Object.assign(d,cmedFill(i,j));MD.q='';MD.msg=`${d.nome} ${d.dose} · ${CMED.p[i][2][j][0].toLowerCase()}. Confira e complete os horários.`;mdDraw()}
 else if('cmman' in ds){mdRead();d.nome=d.nome||tc(MD.q);d.src='manual';MD.q='';mdDraw();$('md_dose')?.focus()}
 else if(ds.mq){MD.q=ds.mq;const q=$('mdQ');if(q)q.value=ds.mq;mdResults()}});
$('mdlg').addEventListener('input',e=>{if(!MD)return;const t=e.target;if(t.id==='mdQ'){MD.q=t.value;clearTimeout(mdResults.t);mdResults.t=setTimeout(mdResults,180);return}
 if(/^md_/.test(t.id)||t.dataset.mh!=null){mdRead();if(/md_(nome|dose)/.test(t.id)){clearTimeout(mdWarn.t);mdWarn.t=setTimeout(()=>{const w=$('mdWarn');if(w)w.innerHTML=mdWarn()},300)}}});
$('mdlg').addEventListener('change',e=>{if(!MD)return;const t=e.target;if(t.id==='mdScan')mdPhoto(t.files[0],'scan');else if(t.id==='mdFoto')mdPhoto(t.files[0],'foto');else if(t.id==='md_rid'){mdRead();const w=$('mdWarn');if(w)w.innerHTML=mdWarn()}});
$('cdX').addEventListener('click',()=>{$('cdlg').close();CD=null});
$('cdDel').addEventListener('click',()=>{if(!podeOuAvisa('consulta_apaga'))return;const r=S.res.find(x=>x.id===CD.rid)||S.res.find(x=>(x.cons||[]).includes(CD.item));if(r&&CD.item){r.cons=r.cons.filter(x=>x!==CD.item);toast('Consulta apagada')}$('cdlg').close();CD=null;render()});
$('cdForm').addEventListener('submit',e=>{e.preventDefault();cdSave()});
$('cdlg').addEventListener('change',e=>{if(!CD)return;const t=e.target;if(/cd_(data|hora|d1|h2)/.test(t.id)){cdRead();cdDraw()}});
document.querySelector('nav .sair').addEventListener('click',()=>sair());
$('qX').addEventListener('click',()=>$('qdlg').close());
$('aX').addEventListener('click',()=>$('adlg').close());
$('aBody').addEventListener('click',e=>{const h=e.target.closest('[data-hid]');if(h){histPessoa(h.dataset.hid,h.dataset.hn,h.dataset.ha);return}const b=e.target.closest('.avr');if(!b)return;const a=AV[+b.dataset.i];$('adlg').close();if(!a)return;if(a.aviso)return avisoAbre(a.aviso);if(a.to){S.view=a.to}else{S.view='res';S.sel=a.rid;S.tab='meds'}render();scrollTo(0,0)});
$('qEdit').addEventListener('click',()=>{if(!podeOuAvisa('quarto'))return;$('qdlg').close();if(QV)qtForm(QV)});
$('qBody').addEventListener('click',e=>{const b=e.target.closest('[data-q=sel]');if(!b)return;$('qdlg').close();S.sel=b.dataset.id;S.view='res';S.tab='resumo';render();scrollTo(0,0)});
/* aparelho compartilhado: sem uso, a casa sai da tela e o login é encerrado (5 min com senha, 15 min para quem entra por código no e-mail) */
const USO='wepill-casa-uso',TRAVA='wepill-casa-travado';let ENVIANDO=null,AVISOU=false,GUARDA=null;
const limiteUso=()=>(Nuvem.cfg.trava||300000)*(LEMAIL&&!/@equipe\.casa\./.test(LEMAIL)?3:1);
const usou=()=>{AVISOU=false;try{localStorage.setItem(USO,JSON.stringify({t:Date.now(),l:limiteUso()}))}catch(e){}};
const parado=()=>{try{const u=JSON.parse(localStorage.getItem(USO));return Date.now()-u.t>=u.l}catch(e){return true}};
function telaTravada(nome,msg){const equipe=/@equipe\.casa\./.test(LEMAIL);lStep(equipe?0:1);if(equipe){$('lNomeE').value=nome||'';$('lSenha').value='';$('lSenha').focus()}else $('lUser').value=LEMAIL;lMsg(msg)}
function travar(msg){if(!PRONTO)return;const velho=S,nome=EU&&EU.nome;GUARDA=S.draft?{uid:Nuvem.uid,casa:Nuvem.casa,draft:S.draft,sel:S.sel,view:S.view}:null; /* avaliação pela metade: só na memória, só para a mesma pessoa */
 localStorage.setItem(TRAVA,'1');document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 PRONTO=false;S=vazio();MINHAS=[];HIST.length=0;render();telaTravada(nome,msg);
 ENVIANDO=(async()=>{while(Nuvem.pendente(velho)){await Nuvem.agora(velho).catch(()=>{});if(Nuvem.pendente(velho)){lMsg('Há registros esperando a internet. Não feche esta página.');await new Promise(r=>setTimeout(r,Nuvem.cfg.trava?300:10000))}}
  await Nuvem.sair().catch(()=>{});ENVIANDO=null;lMsg(msg)})()}
async function sair(){if(DEMO){S.user='';S.view='inicio';S.draft=null;render();return}
 if(PRONTO&&Nuvem.pendente(S)){toast('Salvando antes de sair...');try{await Nuvem.agora(S)}catch(e){}}
 PRONTO=false;try{await Nuvem.sair()}catch(e){}S=vazio();MINHAS=[];lStep(0);render()}
const lMsg=m=>{$('lMsg').textContent=m||''};
function lStep(n){[0,1,2,3,4].forEach(i=>$('lStep'+i).hidden=i!==n);$('lPick').hidden=true;lMsg('')}
const erroTxt=e=>{const m=String(e&&e.message||e||'');return /invalid login/i.test(m)?'Código da casa, nome ou senha não conferem.':/weak|password should/i.test(m)?'Escolha uma senha mais difícil.':/too many|rate limit/i.test(m)?'Muitas tentativas. Espere alguns minutos.':/rate|seconds|60/i.test(m)?'Espere um minuto e peça outro código.':/expired|invalid|token/i.test(m)?'Código errado ou vencido. Confira o e-mail ou peça outro.':/fetch|network|Failed/i.test(m)?'Sem internet. Tente de novo.':m.replace(/^.*exception:?\s*/i,'')||'Não deu certo. Tente de novo.'};
let LEMAIL='',EU=null;
async function abrirCasa(c,email){lMsg('Abrindo '+c.nome+'...');
 const {S:D,me}=await Nuvem.abrir(c.id,email);EU=me;CATUAL=c;
 D.res.forEach(r=>{r.meds=(r.meds||[]).map(normMed);r.cons=r.cons||[];r.cont=r.cont||[];r.planilhas=r.planilhas||['A','B','C']});
 D.casa={...CASA_PADRAO,...D.casa};
 Object.assign(S,D,{user:(me&&me.nome||email.split('@')[0]).split(' ')[0],view:'inicio',sel:null,draft:null});
 Nuvem.base(S);PRONTO=true;Nuvem.abriu('entrada');localStorage.removeItem(TRAVA);usou();localStorage.setItem('wepill-casa-ultima',c.id);
 if(GUARDA&&GUARDA.uid===Nuvem.uid&&GUARDA.casa===c.id&&S.res.some(r=>r.id===GUARDA.sel)){Object.assign(S,{draft:GUARDA.draft,sel:GUARDA.sel,view:GUARDA.view});toast('Sua avaliação continua de onde parou')}GUARDA=null;render();scrollTo(0,0)}
let MINHAS=[],CATUAL=null;
async function depoisDoLogin(email){LEMAIL=email;const cs=MINHAS=await Nuvem.casas();
 if(!cs.length){lStep(3);return}
 const ult=localStorage.getItem('wepill-casa-ultima'),c=cs.find(x=>x.id===ult);
 if(cs.length===1||c)return entrarNa(c||cs[0]);
 escolheCasa()}
function escolheCasa(){lStep(-1);const P=$('lPick');P.hidden=false;
 P.innerHTML='<p class="note">Escolha a casa</p>'+MINHAS.map(x=>`<button type="button" class="btn line" style="width:100%;margin-top:8px" data-casa="${esc(x.id)}">${esc(x.nome)}</button>`).join('');
 P.onclick=e=>{const b=e.target.closest('[data-casa]');if(b)entrarNa(MINHAS.find(x=>x.id===b.dataset.casa)).catch(er=>lMsg(erroTxt(er)))}}
/* antes de abrir: primeiro acesso da casa */
async function entrarNa(c){CATUAL=c;
 if(c.situacao==='aguardando'&&c.admin){lStep(4);const {S:D}=await Nuvem.abrir(c.id,LEMAIL);$('lCasa').value=D.casa.nome||'';$('lCidade').value=D.casa.cidade||'';$('lRt').value=D.casa.rt||'';return}
 return abrirCasa(c,LEMAIL)}
async function trocarCasa(){if(Nuvem.pendente(S))try{await Nuvem.agora(S)}catch(e){}
 if(Nuvem.pendente(S))return toast('Ainda há mudanças para enviar. Tente quando a internet voltar.');
 PRONTO=false;S=vazio();render();escolheCasa()}
$('loginForm').addEventListener('submit',e=>e.preventDefault());
$('lSend').addEventListener('click',async e=>{e.preventDefault();
 if(DEMO){const u=$('lUser').value.trim()||'juliano@sagradocoracao.com.br',n=u.split('@')[0].split(/[._-]/)[0];S.user=n.charAt(0).toUpperCase()+n.slice(1);S.view='inicio';render();scrollTo(0,0);return}
 const em=$('lUser').value.trim().toLowerCase();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em))return lMsg('Escreva um e-mail válido.');
 const b=$('lSend');b.disabled=true;lMsg('Enviando...');
 try{await Nuvem.enviarCodigo(em);LEMAIL=em;lStep(2);lMsg('Mandamos um código para '+em+'. Olhe também no spam.');$('lCode').focus()}catch(er){lMsg(erroTxt(er))}finally{b.disabled=false}});
$('lVerify').addEventListener('click',async e=>{e.preventDefault();const code=$('lCode').value.replace(/\D/g,'');if(code.length<6)return lMsg('Digite o código que chegou no e-mail.');
 if(ENVIANDO)return lMsg('Enviando o que ficou guardado neste aparelho. Tente de novo em instantes.');const b=$('lVerify');b.disabled=true;lMsg('Conferindo...');
 try{await Nuvem.confirmar(LEMAIL,code);$('lCode').value='';await depoisDoLogin(LEMAIL)}catch(er){lMsg(erroTxt(er))}finally{b.disabled=false}});
$('lBack').addEventListener('click',()=>lStep(1));
$('lOut').addEventListener('click',()=>sair());
const lBotao=(id,msg,fn)=>$(id).addEventListener('click',async e=>{e.preventDefault();const b=$(id);if(b.disabled)return;b.disabled=true;if(ENVIANDO){lMsg('Enviando o que ficou guardado neste aparelho. Tente de novo em instantes.');return b.disabled=false}lMsg(msg);try{await fn()}catch(er){lMsg(erroTxt(er))}finally{b.disabled=false}});
$('lResp').addEventListener('click',()=>{lStep(1);$('lUser').focus()});
$('lEquipe').addEventListener('click',()=>lStep(0));
lBotao('lEntra','Entrando...',async()=>{const cod=Nuvem.codigo($('lCod').value),nm=$('lNomeE').value.trim(),se=$('lSenha').value;
 if(cod.length!==6)return lMsg('O código da casa tem 6 letras ou números. Peça ao responsável.');if(!Nuvem.login(nm)||!se)return lMsg('Preencha seu nome e a senha.');
 const u=await Nuvem.entrarSenha(cod,nm,se);$('lSenha').value='';localStorage.setItem('wepill-casa-codigo',cod);await depoisDoLogin(u.email)});
lBotao('lAtiva','Abrindo a casa...',async()=>{const nm=$('lCasa').value.trim();if(nm.length<2)return lMsg('Escreva o nome da casa.');
 const d={nome:nm,cidade:$('lCidade').value.trim(),rt:$('lRt').value.trim()};await Nuvem.ativar(CATUAL.id);CATUAL.situacao='ativa';await abrirCasa({...CATUAL,nome:nm},LEMAIL);
 Object.assign(S.casa,d);save();render();toast('Casa pronta. Cadastre os quartos, a equipe e os residentes')});
$('lCod').value=Nuvem.codigo(new URLSearchParams(location.search).get('c')||localStorage.getItem('wepill-casa-codigo')||'');
if(DEMO){lStep(1);$('lEquipe').hidden=true;$('lStep1').querySelector('label').textContent='E-mail ou usuário';$('lUser').placeholder='juliano@sagradocoracao.com.br';$('lSend').textContent='Entrar';$('lDemo').href='./';$('lDemo').textContent='Sair da demonstração';$('lSub').textContent='Demonstração com dados de exemplo'}
else{
 Nuvem.onState((st,er)=>{if(st==='aviso'){toast(er);if(PRONTO){const y=scrollY;render();scrollTo(0,y)}return}if(st==='dose'){if(PRONTO&&!document.querySelector('dialog[open]')&&!S.draft){const y=scrollY;render();scrollTo(0,y)}return}
  if(st==='negado'){toast(/violates|permission|denied/i.test(er.message||'')?'O sistema não aceitou a última mudança. A tela voltou ao que está salvo':er.message);if(PRONTO)Nuvem.recarrega();else Nuvem.base(window.__casaS);return}
  const rede=!er||/fetch|network|load failed/i.test(String(er.message||er)),m=rede?'Sem conexão. Vamos enviar as mudanças quando a internet voltar.':er.code==='23505'?'Já existe alguém na equipe com esse e-mail. Corrija em Equipe.':'Não deu para salvar a última mudança. Confira e tente de novo.';
  const b=$('brandName');if(b)b.title=st==='erro'?m:'';if(st==='erro'&&!onerr.t){toast(m);onerr.t=setTimeout(()=>onerr.t=0,60000)}});
 function onerr(){}
 ['pointerdown','keydown','wheel','touchmove'].forEach(k=>addEventListener(k,()=>{if(PRONTO)usou()},{passive:true,capture:true}));
 const confere=()=>{if(!PRONTO)return;if(parado())return travar('Tela bloqueada por falta de uso. Entre de novo para continuar.');const u=JSON.parse(localStorage.getItem(USO));if(!AVISOU&&u.l>60000&&Date.now()-u.t>u.l-30000){AVISOU=true;toast('A tela vai bloquear em 30 segundos. Toque para continuar')}};
 setInterval(confere,Nuvem.cfg.trava?100:5000);addEventListener('visibilitychange',confere);addEventListener('pageshow',confere);
 Nuvem.sessao().then(async u=>{if(!u)return;if(localStorage.getItem(TRAVA)||parado()){LEMAIL=u.email;await Nuvem.sair();telaTravada('','Entre de novo para continuar.');return}return depoisDoLogin(u.email)}).catch(er=>lMsg(erroTxt(er)));
 /* a cada minuto, se ninguém está mexendo, traz o que o resto da equipe gravou */
 const recarrega=async()=>{try{const {S:D,me}=await Nuvem.abrir(Nuvem.casa,LEMAIL);if(Nuvem.pendente(S)&&!recarrega.forca)return;recarrega.forca=false;EU=me||EU;D.res.forEach(r=>{r.meds=(r.meds||[]).map(normMed);r.cont=r.cont||[]});D.casa={...CASA_PADRAO,...D.casa};
   const ui={view:S.view,sel:S.sel,tab:S.tab,user:S.user,filter:S.filter,map:S.map,draft:S.draft},vi=new Set((S.avisos||[]).map(a=>a.id)),novo=D.avisos.find(a=>!vi.has(a.id));Object.assign(S,D,ui);if(novo)toast(alertaDe(novo).t);Nuvem.base(S);const y=scrollY;render();scrollTo(0,y)}
  catch(e){if(e&&e.code==='PGRST116'){Nuvem.base(S);travar('Seu acesso terminou. Entre de novo.')}}};
 Nuvem.recarrega=()=>{recarrega.forca=true;return recarrega()};
 setInterval(()=>{if(!PRONTO||document.hidden||S.draft||document.querySelector('dialog[open]')||Nuvem.pendente(S))return;recarrega()},60000);
 /* página aberta há dias continua com as telas antigas: quando sai versão nova, recarrega sozinha, só se nada estiver sendo feito */
 const VS=/casa\.js\?v=(\d+)/,minha=(VS.exec([...document.scripts].map(x=>x.src).join(' '))||[])[1];let viu=Date.now();
 const livre=()=>!ENVIANDO&&!GUARDA&&!S.draft&&!document.querySelector('dialog[open]')&&!Nuvem.pendente(S)&&(PRONTO||!$('lStep0').hidden||!$('lStep1').hidden)&&![...document.querySelectorAll('input,textarea')].some(i=>i===document.activeElement&&i.value||i.type==='password'&&i.value);
 const novidade=async volta=>{const cada=Nuvem.cfg.versao||300000;if(!minha||document.hidden||Date.now()-viu<(volta?Math.min(cada,30000):cada))return;viu=Date.now();
  try{const t=await(await fetch(location.pathname+'?nv='+viu,{cache:'no-store'})).text(),nova=(VS.exec(t)||[])[1];if(!nova||+nova<=+minha)return;
   if(Date.now()-(+sessionStorage.getItem('wepill-casa-nv')||0)<600000)return;
   let u=0;try{u=JSON.parse(localStorage.getItem(USO)).t}catch(e){}
   if(!livre()||(!volta&&PRONTO&&Date.now()-u<Math.min(cada,30000))){viu=Date.now()-cada+Math.min(cada,30000);return} /* ocupado: tenta de novo em 30 s */
   sessionStorage.setItem('wepill-casa-nv',Date.now());location.reload()}catch(e){}};
 setInterval(()=>novidade(false),Nuvem.cfg.versao?100:15000);addEventListener('visibilitychange',()=>novidade(true));addEventListener('pageshow',()=>novidade(true));
 addEventListener('beforeunload',e=>{if(ENVIANDO){e.preventDefault();e.returnValue='';return}if(PRONTO&&Nuvem.pendente(S)){Nuvem.agora(S);e.preventDefault();e.returnValue=''}});
}
document.querySelectorAll('nav button[data-v]').forEach(b=>b.addEventListener('click',()=>{S.view=b.dataset.v;if(b.dataset.v==='res')S.sel=null;render();scrollTo(0,0)}));

$('main').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('.qcard[data-a]')){e.preventDefault();e.target.click()}});
$('main').addEventListener('click',e=>{
 const b=e.target.closest('[data-a]');if(!b)return;
 const a=b.dataset.a,r=S.res.find(x=>x.id===S.sel),D=S.draft;
 if(a==='medEdit'&&!pode('prescricao')&&(pode('suspender')||pode('dose'))){const r=S.res.find(x=>x.id===(b.dataset.rid||S.sel)),m=r&&r.meds.find(x=>x.id===b.dataset.id);if(m)pode('suspender')?suspender(r.id,m):pedeSuspensao(r,m);return}
 if(EXIGE[a]&&!podeOuAvisa(EXIGE[a]))return;
 if(a==='buscaAbre'){S.sel=b.dataset.id;S.view='res';S.tab=b.dataset.t;render();scrollTo(0,0)}
 else if(a==='sel'){S.sel=b.dataset.id;S.view='res';S.tab='resumo';render();if(innerWidth<=900)scrollTo(0,0)}
 else if(a==='go'){const t=b.dataset.to;if(t==='busca'){S.view='res';S.sel=null;render();scrollTo(0,0);return}if(t==='novo')return podeOuAvisa('residente')&&resForm(null);if(t==='sair'){sair();return}if(t==='trocar'){trocarCasa();return}S.view=t;if(t==='res')S.sel=null;render();scrollTo(0,0)}
 else if(a==='plOpen'){S.sel=b.dataset.id;startAval(S.res.find(x=>x.id===S.sel))}
 else if(a==='sair')sair();
 else if(a==='voltar'){S.sel=null;render()}
 else if(a==='voltarTela'){try{history.back()}catch(e){voltarTela()}}
 else if(a==='novo')resForm(null);
 else if(a==='editar')resForm(r);
 else if(a==='tab'){S.tab=b.dataset.t;render()}
 else if(a==='subNovo')subForm(r,b.dataset.k,null);
 else if(a==='subEdit')subForm(r,b.dataset.k,r[b.dataset.k].find(x=>x.id===b.dataset.id));
 else if(a==='editSub'){const rr=S.res.find(x=>x.id===b.dataset.rid),k=b.dataset.k;subForm(rr,k,rr[k].find(x=>x.id===b.dataset.id))}
 else if(a==='dose'||a==='doseUndo'||a==='dosePula'){const t=today(),k=b.dataset.k;S.dadas[t]=S.dadas[t]||{};const d=dosesHoje().find(x=>x.k===k);if(!d)return;const q=num(d.m.qtd)||1,es=num(d.m.estoque),keep=()=>{const y=scrollY;render();scrollTo(0,y)};
  RECENT.add(k);const est=n=>{if(es!=null)estoqueLocal(d.r,d.m,n)};if(a==='dose')pedeMotivo([d],motivo=>{if(stOf((S.dadas[t]=S.dadas[t]||{})[k]))return keep();S.dadas[t][k]={s:'tomada',por:S.user||'equipe',em:nowHM(),...(motivo?{motivo}:{})};est(Math.max(0,+(es-q).toFixed(2)));keep()});
  else if(a==='doseUndo'){const raw=S.dadas[t][k],st=stOf(raw);if(!st)return;const tira=()=>{delete S.dadas[t][k];if(st.s==='tomada'&&typeof raw!=='string'&&es!=null&&DEMO)d.m.estoque=+(es+q).toFixed(2)};
   const meu=DEMO||!st.t||(st.u===Nuvem.uid&&Date.now()-new Date(st.t)<15*60000);if(meu){tira();keep();return}
   if(!pode('desfazer'))return toast('Depois de 15 minutos, só a enfermagem ou o médico desfaz');
   confirma('Desfazer dose',`${d.h} · ${d.m.nome} · ${d.r.nome} · marcada por ${st.por}`,[['motivo','Motivo','text',null,true]],v=>{Nuvem.motivoDesfazer(t+'|'+k,v.motivo);tira();render();toast('Dose desfeita. O registro anterior fica guardado')})}
  else form('Dose não dada',[['motivo','Motivo','select',MOTIVOS,true],['obs','Observação','textarea']],{motivo:MOTIVOS[0]},v=>{S.dadas[t][k]={s:'pulada',motivo:v.motivo+(v.obs?': '+v.obs:''),por:S.user||'equipe',em:nowHM()};toast('Registrado')},{ok:'Registrar',note:`${d.h} · ${d.m.nome} · ${d.r.nome}`})}
 else if(a==='doseTodos'){const t=today();S.dadas[t]=S.dadas[t]||{};const ks=b.dataset.ks.split(',');ks.forEach(k=>RECENT.add(k));pedeMotivo(dosesHoje().filter(d=>ks.includes(d.k)&&!d.st),motivo=>{S.dadas[t]=S.dadas[t]||{};dosesHoje().filter(d=>ks.includes(d.k)&&!d.st).forEach(d=>{S.dadas[t][d.k]={s:'tomada',por:S.user||'equipe',em:nowHM(),...(motivo&&cedo(d)?{motivo}:{})};const es=num(d.m.estoque);if(es!=null)estoqueLocal(d.r,d.m,Math.max(0,+(es-(num(d.m.qtd)||1)).toFixed(2)))});const y=scrollY;render();scrollTo(0,y);toast(ks.length+' doses marcadas')})}
 else if(a==='avisos')avisosVer();
 else if(a==='logoTira'){delete S.casa.logo;render();toast('Logo removida')}
 else if(a==='mf'){S.mf=b.dataset.f;RECENT.clear();render()}
 else if(a==='qtVer')qtVer(S.quartos.find(x=>x.id===b.dataset.id));
 else if(a==='alGo'){if(b.dataset.av)return avisoAbre(+b.dataset.av);if(b.dataset.to){S.view=b.dataset.to}else{S.view='res';S.sel=b.dataset.rid;S.tab='meds'}render();scrollTo(0,0)}
 else if(a==='medNovo')medForm(r,null);
 else if(a==='medNovoG')medForm(null,null);
 else if(a==='medEdit')medForm(r,r.meds.find(x=>x.id===b.dataset.id));
 else if(a==='consNova')consForm(r,null);
 else if(a==='consNovaG')consForm(null,null);
 else if(a==='consEdit'){const rr=S.res.find(x=>x.id===b.dataset.rid);consForm(rr,rr.cons.find(x=>x.id===b.dataset.id))}
 else if(a==='copia')baixaCopia(b);
 else if(a==='copiaAcesso')copiaAcesso();
 else if(a==='histGeral')histGeral();
 else if(a==='quemAbriu'){const r=S.res.find(x=>x.id===S.sel);if(r&&Nuvem.admin)quemAbriu(r)}
    else if(a==='novoEq'){if(!podeEquipe())return toast('Só o responsável da casa muda a equipe');eqForm(null)}
 else if(a==='editEq'){if(!podeEquipe())return toast('Só o responsável da casa muda a equipe');eqForm(S.equipe.find(x=>x.id===b.dataset.id))}
 else if(a==='novoQt')qtForm(null);
 else if(a==='editQt')qtForm(S.quartos.find(x=>x.id===b.dataset.id));
 else if(a==='avaliar')startAval(r);
 else if(a==='tgl'){const s=b.dataset.s;D.planilhas=D.planilhas.includes(s)?D.planilhas.filter(x=>x!==s):[...D.planilhas,s].sort();render()}
 else if(a==='todas'){D.planilhas=['A','B','C'];render()}
 else if(a==='nota'){const y=scrollY;D.notas[b.dataset.d]=+b.dataset.v;render();scrollTo(0,y)}
 else if(a==='grau'){const y=scrollY;D.grau=D.grau===b.dataset.g?'':b.dataset.g;render();scrollTo(0,y)}
 else if(a==='cancelAval'){S.draft=null;S.view='res';render()}
 else if(a==='salvarAval'){
  const sc=score(D.notas,D.planilhas);
  if(!D.planilhas.length)return toast('Marque pelo menos uma planilha');
  if(sc.n<sc.tot)return toast(`Faltam ${sc.tot-sc.n} dimensões para responder`);
  const rr=S.res.find(x=>x.id===D.rid);
  const notas={};dimsOf(D.planilhas).forEach(d=>notas[d]=D.notas[d]);
  D.grau=calcGrau(D.notas,D.planilhas).g||'';
  rr.avals.push({id:uid(),data:D.data||today(),avaliador:D.avaliador||'Equipe',notas,planilhas:D.planilhas,grau:D.grau,resp:D.resp,just:D.just,alertas:D.alertas});
  rr.avals.sort((x,y)=>x.data<y.data?-1:1);
  const poe=()=>{rr.planilhas=[...D.planilhas];if(D.grau)rr.grau=D.grau};DEMO||pode('residente')?poe():Nuvem.semEnvio(S,'residentes',rr.id,poe);toast(D.grau?'Avaliação salva · Grau '+D.grau:'Avaliação salva');
  S.draft=null;S.view='res';S.sel=rr.id;render();scrollTo(0,0);
 }
 else if(a==='reset'){if(!DEMO)return;const v=S.view;S=seed();S.view=v;q='';render();toast('Simulação restaurada')}
});
$('main').addEventListener('input',e=>{
 const t=e.target;
 if(t.id==='busca'){q=t.value;render();const s=$('busca');s.focus();s.setSelectionRange(q.length,q.length);return}
 if(t.dataset.f&&S.draft){S.draft[t.dataset.f]=t.value;save();if(t.dataset.f==='data'){const y=scrollY;render();scrollTo(0,y);}return}
 if(t.dataset.c){S.casa[t.dataset.c]=t.type==='number'?+t.value:t.value;save();$('brandName').textContent=S.casa.nome}
});
$('main').addEventListener('change',e=>{
 const t=e.target;
 if(t.dataset.cg){const g=t.dataset.cg;S.casa.graus=t.checked?[...new Set([...S.casa.graus,g])].sort():S.casa.graus.filter(x=>x!==g);save()}
 if(t.id==='cLogo'&&t.files[0]){if(!podeEquipe())return;imgCanvas(URL.createObjectURL(t.files[0]),420).then(c=>{S.casa.logo=c.toDataURL('image/webp',.8);render();toast('Logo salva')}).catch(()=>toast('Não deu para ler a imagem'));return}
 if(t.dataset.cp){const p=t.dataset.cp;S.casa.padrao=t.checked?[...new Set([...S.casa.padrao,p])].sort():S.casa.padrao.filter(x=>x!==p);save()}
});
addEventListener('claude:export',e=>e.detail.setRows('#main',S.res.map(r=>{const l=last(r);return{Residente:r.nome,Idade:r.idade,Quarto:r.quarto,Grau:r.grau||'a definir',Planilhas:SHEETS.filter(s=>r.planilhas.includes(s.id)).map(s=>s.nome).join(', '),'Última avaliação':l?br(l.data):'—',Pontos:l?score(l.notas,l.planilhas).sum:''}})));
render();
}
