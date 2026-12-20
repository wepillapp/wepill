/* WePill · Módulo Casa: login por código, criar casa, salvar nas tabelas, equipe sem admin, demonstração.
   Servidor falso (tests/fake-supabase-casa.js). Rodar: node tests/casa-nuvem.js [pasta-das-fotos] */
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..');const OUT=process.argv[2]||require('os').tmpdir();
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';let f=path.join(ROOT,p);if(p.endsWith('/supabase.js'))f=path.join(__dirname,'fake-supabase-casa.js');if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':p.endsWith('.html')?'text/html; charset=utf-8':p.endsWith('.js')?'text/javascript':p.endsWith('.json')?'application/json':'application/octet-stream'});fs.createReadStream(f).pipe(r)});
(async()=>{await new Promise(r=>srv.listen(0,r));const base=`http://127.0.0.1:${srv.address().port}/casa/`;const b=await chromium.launch();let fails=0;const A=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok',m)};
 const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,locale:'pt-BR',timezoneId:'America/Sao_Paulo'});
 const p=await ctx.newPage();p.setDefaultTimeout(4000);const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(/jsdelivr|googleapis|gstatic/,r=>r.abort());
 const db=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('fake-casa-db')||'{}'));const W=ms=>p.waitForTimeout(ms);
 const txt=async s=>(await p.textContent(s))||'';
 await p.goto(base);await W(600);
 A(await p.isVisible('#lUser')&&!(await p.isVisible('#lCode')),'login pede só o e-mail');await p.screenshot({path:OUT+'/casa-1-login.png'});
 await p.fill('#lUser','rt@casa.com');await p.click('#lSend');await W(300);
 A(await p.isVisible('#lCode'),'tela do código');A((await p.evaluate(()=>__calls)).includes('otp:rt@casa.com'),'pediu o código');
 await p.fill('#lCode','11111111');await p.click('#lVerify');await W(300);A((await txt('#lMsg')).includes('Código errado'),'código errado avisa');
 await p.fill('#lCode','12345678');await p.click('#lVerify');await W(400);
 A(await p.isVisible('#lCasa'),'sem casa: oferece criar');await p.screenshot({path:OUT+'/casa-2-criar.png'});
 await p.fill('#lCasa','Casa Teste');await p.fill('#lNome','Juliano Mendes');await p.click('#lCreate');await W(700);
 A(!(await p.isVisible('#login')),'entrou na casa');A((await txt('#main')).includes('Juliano'),'saudação com o nome');A((await txt('#brandName'))==='Casa Teste','nome da casa');
 // quarto e residente pela tela
 await p.click('[data-to="quartos"]');await W(200);await p.click('[data-a="novoQt"]');await p.fill('#g_num','1');await p.click('#gOk');await W(200);
 await p.click('[data-to="novo"]').catch(()=>{});await W(100);if(!(await p.isVisible('#g_nome'))){await p.click('nav button[data-v="inicio"]');await p.click('[data-to="novo"]')}
 await p.fill('#g_nome','Maria Teste');await p.selectOption('#g_quarto','1');await p.fill('#g_alerg','Dipirona');await p.click('#gOk');await W(1500);
 let D=await db();A(D.tables.casa_quartos?.length===1,'quarto gravado na tabela');const R=(D.tables.residentes||[])[0];
 A(R&&R.nome==='Maria Teste'&&R.dados.alerg==='Dipirona'&&!R.dados.meds,'residente gravado (sem remédios dentro)');
 // remédio vindo de outro aparelho + Tomei
 const hh=await p.evaluate(()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':00'});
 await p.evaluate(([rid,hh])=>{const d=JSON.parse(localStorage.getItem('fake-casa-db'));d.tables.casa_itens=[{casa_id:'casa-1',id:'m1',residente_id:rid,dados:{nome:'Losartana',dose:'50 mg',cat:'remedio',qtd:1,unid:'comprimidos',horas:[hh],dias:[1,1,1,1,1,1,1],estoque:10,emb:30}}];localStorage.setItem('fake-casa-db',JSON.stringify(d))},[R.id,hh]);
 await p.reload();await W(900);A(!(await p.isVisible('#login')),'sessão continua depois de recarregar');
 await p.click('nav button[data-v="meds"]').catch(()=>p.click('[data-to="meds"]'));await W(300);
 A((await txt('#main')).includes('Losartana'),'remédio aparece nos Remédios do dia');await p.screenshot({path:OUT+'/casa-3-remedios.png'});
 await p.click('[data-a="dose"]');await W(1500);D=await db();
 const dz=(D.tables.casa_doses||[])[0];A(dz&&dz.status==='tomada'&&dz.dado_por==='Juliano'&&dz.item_id==='m1'&&dz.hora===hh,'dose gravada com quem deu: '+JSON.stringify(dz));
 A(D.tables.casa_itens[0].dados.estoque===9,'estoque baixou para 9');
 await p.click('[data-a="doseUndo"]');await W(1500);D=await db();A(!(D.tables.casa_doses||[]).length&&D.tables.casa_itens[0].dados.estoque===10,'desfazer apaga a dose e devolve o estoque');
 // sem internet: avisa e envia depois
 await p.evaluate(()=>{__db.offline=true});await p.click('[data-a="dose"]');await W(1400);A((await txt('#toast')).includes('Sem conexão'),'sem internet avisa');
 // equipe: põe a Ana
 await p.click('nav button[data-v="mais"]').catch(()=>{});await W(200);await p.evaluate(()=>{__db.offline=false});
 await p.click('[data-to="equipe"]');await W(200);await p.click('[data-a="novoEq"]');await p.fill('#g_nome','Ana Ribeiro');await p.fill('#g_email','Ana@Casa.com');await p.click('#gOk');await W(1500);
 D=await db();A(D.tables.casa_equipe.some(e=>e.email==='ana@casa.com'&&!e.admin),'Ana na equipe (e-mail em minúsculas)');
 await W(14500);D=await db();A((D.tables.casa_doses||[]).length===1,'dose da hora sem internet foi enviada depois');
 // sair e entrar como Ana (não é admin)
 await p.click('nav button[data-v="inicio"]');await W(200);await p.click('#main [data-a="sair"]');await W(600);A(await p.isVisible('#lUser'),'saiu');
 await p.fill('#lUser','ana@casa.com');await p.click('#lSend');await W(200);await p.fill('#lCode','12345678');await p.click('#lVerify');await W(900);
 A((await txt('#main')).includes('Ana'),'Ana entrou direto na casa pelo e-mail');
 await p.click('nav button[data-v="mais"]').catch(()=>{});await W(200);await p.click('[data-to="equipe"]');await W(200);await p.click('[data-a="novoEq"]');await W(200);
 A(!(await p.isVisible('#g_nome'))&&(await txt('#toast')).includes('Só o responsável'),'Ana não mexe na equipe');
 await p.screenshot({path:OUT+'/casa-4-ana.png'});
 A(!errs.length,'sem erros: '+errs.join('|'));
 // demonstração
 const p2=await ctx.newPage();const e2=[];p2.on('pageerror',e=>e2.push(e.message));await p2.route(/jsdelivr|googleapis|gstatic/,r=>r.abort());
 await p2.goto(base+'?demo');await p2.waitForTimeout(500);await p2.click('#lSend');await p2.waitForTimeout(300);
 A(((await p2.textContent('#main'))||'').includes('Juliano'),'demonstração entra sem e-mail');await p2.click('[data-to="res"]').catch(()=>{});await p2.waitForTimeout(200);
 A(((await p2.textContent('#main'))||'').includes('Maria Aparecida'),'demonstração tem os residentes de exemplo');A(!e2.length,'demo sem erros: '+e2.join('|'));
 await b.close();srv.close();console.log(fails?fails+' FALHAS':'TUDO OK');process.exit(fails?1:0)})();
