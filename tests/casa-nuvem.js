/* WePill · Módulo Casa: WePill abre a casa, primeiro acesso, equipe com nome e senha, salvar nas tabelas, equipe sem admin, demonstração.
   Servidor falso (tests/fake-supabase-casa.js). Rodar: node tests/casa-nuvem.js [pasta-das-fotos] */
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..');const OUT=process.argv[2]||require('os').tmpdir();
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';let f=path.join(ROOT,p);if(p.endsWith('/supabase.js'))f=path.join(__dirname,'fake-supabase-casa.js');if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':p.endsWith('.html')?'text/html; charset=utf-8':p.endsWith('.js')?'text/javascript':p.endsWith('.json')?'application/json':'application/octet-stream'});fs.createReadStream(f).pipe(r)});
(async()=>{await new Promise(r=>srv.listen(0,r));const base=`http://127.0.0.1:${srv.address().port}/casa/`;const b=await chromium.launch();let fails=0;const A=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok',m)};
 const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,locale:'pt-BR',timezoneId:'America/Sao_Paulo'});
 const p=await ctx.newPage();p.setDefaultTimeout(4000);const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(/jsdelivr|googleapis|gstatic/,r=>r.abort());
 const db=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('fake-casa-db')||'{}'));const W=ms=>p.waitForTimeout(ms);
 const txt=async s=>(await p.textContent(s))||'';
 const shot=n=>p.screenshot({path:OUT+'/'+n+'.png'});
 const porEmail=async em=>{if(await p.isVisible('#lResp'))await p.click('#lResp');await p.fill('#lUser',em);await p.click('#lSend');await W(300);await p.fill('#lCode','12345678');await p.click('#lVerify');await W(700)};
 const porSenha=async(cod,nm,se)=>{await p.fill('#lCod',cod);await p.fill('#lNomeE',nm);await p.fill('#lSenha',se);await p.click('#lEntra');await W(700)};
 // WePill abre a casa
 const abreWepill=async em=>{await p.goto(base+'wepill.html');await W(400);if(await p.isVisible('#em')){await p.fill('#em',em);await p.click('#bCod');await W(200);await p.fill('#cod','12345678');await p.click('#bEnt');await W(400)}};
 await abreWepill('estranho@x.com');A((await txt('#lmsg')).includes('não é do WePill')&&!(await p.isVisible('#painel')),'estranho não abre a tela do WePill');
 await abreWepill('jack@wepill.com');A(await p.isVisible('#painel'),'WePill entra na tela das casas');
 const nova=async v=>{await p.click('#bNova');for(const k in v)await p.fill('#'+k,v[k]);await p.click('#bSalva');await W(400)};
 await nova({nome:'Casa Teste',cidade:'Maringá',responsavel:'Juliano Mendes',email:'rt@casa.com',fone:'(44) 99999-0000',capacidade:'1'});
 A((await txt('#fmsg')).includes('CNPJ'),'sem CNPJ não abre');await p.fill('#cnpj','11.222.333/0001-81');await shot('wepill-2-abrir');await p.click('#bSalva');await W(400);
 A((await p.inputValue('#mTx')).includes('rt@casa.com')&&(await p.inputValue('#mTx')).includes('K7MP4X'),'mensagem pronta com e-mail e código da casa');await shot('wepill-3-mensagem');await p.click('#mF');
 await nova({nome:'Outra',responsavel:'X',email:'x@x.com',cnpj:'11222333000181'});A((await txt('#fmsg')).includes('já está cadastrado: Casa Teste'),'CNPJ repetido avisa');
 await p.fill('#cnpj','');await p.check('#teste');await p.fill('#nome','Casa Dois');await p.fill('#email','rt@casa.com');await p.click('#bSalva');await W(400);await p.click('#mF');
 A((await txt('#lista')).includes('Aguardando 1º acesso'),'lista mostra a situação');
 await p.click('[data-id="casa-2"]');await p.click('#bEnc');A((await db()).tables.casa_contratos[1].situacao==='aguardando','encerrar pede confirmação');await p.click('#bEnc');await W(300);A((await txt('#lista')).includes('Encerrada'),'casa encerrada');
 A((await txt('[data-id="casa-1"]')).includes('cópia de')&&(await txt('[data-id="casa-2"]')).includes('sem cópia'),'lista mostra a última cópia');await shot('wepill-1-casas');await p.click('#bSair');await W(200);
 // primeiro acesso do responsável
 await p.goto(base);await W(600);
 A(await p.isVisible('#lCod')&&await p.isVisible('#lSenha')&&!(await p.isVisible('#lUser')),'login pede código da casa, nome e senha');await shot('casa-1-login');
 await porEmail('ninguem@x.com');A(await p.isVisible('#lStep3')&&!(await txt('#login')).includes('Criar a casa'),'e-mail sem casa não cria casa');await p.click('#lOut');await W(300);
 await p.click('#lResp');await p.fill('#lUser','rt@casa.com');await p.click('#lSend');await W(300);await p.fill('#lCode','11111111');await p.click('#lVerify');await W(300);A((await txt('#lMsg')).includes('Código errado'),'código errado avisa');
 await p.fill('#lCode','12345678');await p.click('#lVerify');await W(500);
 A(await p.isVisible('#lAtiva')&&(await p.inputValue('#lCasa'))==='Casa Teste'&&(await p.inputValue('#lCidade'))==='Maringá','primeiro acesso já vem preenchido');await shot('casa-2-primeiro-acesso');
 await p.fill('#lRt','Rita RT');await p.click('#lAtiva');await W(1600);
 A(!(await p.isVisible('#login')),'entrou na casa');A((await txt('#main')).includes('Juliano'),'saudação com o nome');A((await txt('#brandName'))==='Casa Teste','nome da casa');
 {const D=await db();A(D.tables.casas[0].config.rt==='Rita RT'&&D.tables.casa_contratos[0].situacao==='ativa','dados salvos e casa ativa')}
 // quarto e residente pela tela
 await p.click('[data-to="quartos"]');await W(200);await p.click('[data-a="novoQt"]');await p.fill('#g_num','1');await p.click('#gOk');await W(200);
 await p.click('[data-to="novo"]').catch(()=>{});await W(100);if(!(await p.isVisible('#g_nome'))){await p.click('nav button[data-v="inicio"]');await p.click('[data-to="novo"]')}
 await p.fill('#g_nome','Maria Teste');await p.selectOption('#g_quarto','1');await p.fill('#g_alerg','Dipirona');await p.click('#gOk');await W(1500);
 let D=await db();A(D.tables.casa_quartos?.length===1,'quarto gravado na tabela');const R=(D.tables.residentes||[])[0];
 A(R&&R.nome==='Maria Teste'&&R.dados.alerg==='Dipirona'&&!R.dados.meds,'residente gravado (sem remédios dentro)');
 // responsável sem função de saúde não mexe em remédio; muda a própria função em Equipe
 await p.evaluate(()=>{const b=document.createElement('button');b.dataset.a='medNovoG';b.id='zz';document.getElementById('main').append(b);b.click()});await W(150);A((await txt('#toast')).includes('Só para profissionais de saúde'),'administrador sem função de saúde é avisado');
 await p.evaluate(()=>{const d=JSON.parse(localStorage.getItem('fake-casa-db'));d.tables.casa_equipe[0].funcao='Enfermeiro(a) RT';d.tables.casa_equipe[0].conselho='COREN-PR 123456';localStorage.setItem('fake-casa-db',JSON.stringify(d))});
 // remédio vindo de outro aparelho + Tomei
 const hh=await p.evaluate(()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':00'});
 await p.evaluate(([rid,hh])=>{const d=JSON.parse(localStorage.getItem('fake-casa-db'));d.tables.casa_itens=[{casa_id:'casa-1',id:'m1',residente_id:rid,dados:{nome:'Losartana',dose:'50 mg',cat:'remedio',qtd:1,unid:'comprimidos',horas:[hh],dias:[1,1,1,1,1,1,1],estoque:10,emb:30}}];localStorage.setItem('fake-casa-db',JSON.stringify(d))},[R.id,hh]);
 await p.reload();await W(900);A(!(await p.isVisible('#login')),'sessão continua depois de recarregar');
 await p.click('nav button[data-v="meds"]').catch(()=>p.click('[data-to="meds"]'));await W(300);
 A((await txt('#main')).includes('Losartana'),'remédio aparece nos Remédios do dia');await p.screenshot({path:OUT+'/casa-3-remedios.png'});
 await p.click('[data-a="dose"]');await W(1500);D=await db();
 const dz=(D.tables.casa_doses||[])[0];A(dz&&dz.status==='tomada'&&dz.dado_por==='Juliano Mendes'&&dz.item_id==='m1'&&dz.hora===hh,'dose gravada com quem deu: '+JSON.stringify(dz));
 A(D.tables.casa_itens[0].dados.estoque===9,'estoque baixou para 9');
 await p.click('[data-a="doseUndo"]');await W(1500);D=await db();A(!(D.tables.casa_doses||[]).length&&D.tables.casa_itens[0].dados.estoque===10,'desfazer tira a dose e devolve o estoque');A(D.tables.casa_dose_eventos.map(e=>e.tipo).join()==='registrada,desfeita','registro e desfazer ficam guardados');
 A(!(await p.evaluate(()=>__calls.filter(c=>c.startsWith('negado')||c==='upsert:casa_itens'))).length,'a tela não tenta gravar dose nem estoque direto');
 // sem internet: avisa e envia depois
 await p.evaluate(()=>{__db.offline=true});await p.click('[data-a="dose"]');await W(1400);A((await txt('#toast')).includes('Sem conexão'),'sem internet avisa');
 // equipe: põe a Ana
 await p.click('nav button[data-v="mais"]').catch(()=>{});await W(200);await p.evaluate(()=>{__db.offline=false});
 await p.click('[data-to="equipe"]');await W(200);await p.click('[data-a="novoEq"]');A(!(await p.isVisible('#g_email')),'cadastro do profissional não pede e-mail');
 await p.fill('#g_nome','Ana Ribeiro');await p.selectOption('#g_funcao','Cuidador(a)');await p.fill('#g_senha','123');await p.fill('#g_senha2','123');await p.click('#gOk');await W(100);A((await txt('#toast')).includes('8 ou mais'),'senha curta avisa');
 await p.fill('#g_senha','flor2026');await p.click('#gOk');await W(100);A((await txt('#toast')).includes('diferentes'),'senhas diferentes avisa');
 await p.fill('#g_senha2','flor2026');await p.evaluate(()=>{const d=document.getElementById('gdlg');d.scrollTop=0;document.activeElement.blur();document.getElementById('toast').classList.remove('on')});await W(300);await shot('casa-4-novo-profissional');await p.click('#gOk');await W(1500);
 A(!(await p.isVisible('#gdlg')),'cadastro em uma tela só');await W(2300);await shot('casa-6-equipe');
 D=await db();A(D.tables.casa_equipe.some(e=>e.login==='ana.ribeiro'&&!e.email&&!e.admin),'Ana na equipe, sem e-mail');
 await p.click('[data-a="novoEq"]');await p.fill('#g_nome','ANA RIBEIRO');await p.selectOption('#g_funcao','Cuidador(a)');await p.fill('#g_senha','outra2026');await p.fill('#g_senha2','outra2026');await p.click('#gOk');await W(100);A((await txt('#toast')).includes('Use nome e sobrenome'),'nome repetido avisa');
 await p.fill('#g_nome','Ana Souza');await p.selectOption('#g_funcao','Enfermeiro(a) RT');await p.check('#g_admin');await p.click('#gOk');await W(60);A((await txt('#toast')).includes('precisa do registro'),'administrador com função de saúde precisa do registro');await p.fill('#g_conselho','12');await p.click('#gOk');await W(60);A((await txt('#toast')).includes('Ex.: COREN'),'registro sem número avisa');await p.fill('#g_conselho','COREN-PR 654321');await p.click('#gOk');await W(1200);D=await db();A(D.tables.casa_equipe.some(e=>e.login==='ana.souza'&&e.admin),'segundo administrador');
 await p.click('nav button[data-v="mais"]');await W(200);await p.click('[data-to="casa"]');await W(200);await p.locator('[data-a="copia"]').scrollIntoViewIfNeeded();await shot('casa-9-copia');
 {const [dl]=await Promise.all([p.waitForEvent('download'),p.click('[data-a="copia"]')]);const j=JSON.parse(fs.readFileSync(await dl.path(),'utf8'));A(/^copia-casa-teste-\d{4}/.test(dl.suggestedFilename())&&j.versao===1&&j.casas.length===1&&j.residentes[0].nome==='Maria Teste'&&j.casa_itens.length===1,'cópia baixada com os dados da casa')}
 await W(14500);D=await db();A((D.tables.casa_doses||[]).length===1,'dose da hora sem internet foi enviada depois');
 // sair e entrar como Ana, sem e-mail
 await p.click('nav button[data-v="inicio"]');await W(200);await p.click('#main [data-a="sair"]');await W(600);A(await p.isVisible('#lCod'),'saiu');
 await porSenha('k7mp4x','Ana Ribeiro','errada1');A((await txt('#lMsg')).includes('não conferem'),'senha errada avisa');
 await porSenha('k7mp4x','ana  ribeiro','flor2026');A(!(await p.isVisible('#login'))&&(await txt('#main')).includes('Ana'),'Ana entra direto com nome e senha, em maiúsculas ou minúsculas');
 await p.click('nav button[data-v="mais"]').catch(()=>{});await W(200);await p.click('[data-to="equipe"]');await W(200);await p.click('[data-a="novoEq"]');await W(200);
 A(!(await p.isVisible('#g_nome'))&&(await txt('#toast')).includes('Só o responsável'),'Ana não mexe na equipe');
 await p.screenshot({path:OUT+'/casa-8-ana.png'});
 await p.click('nav button[data-v="mais"]');await W(200);await p.click('[data-to="casa"]');await W(200);A(!(await p.$('[data-a="reset"]'))&&!(await p.$('[data-a="copia"]')),'casa real não tem o botão de restaurar exemplo');
 // responsável com duas casas troca de uma para outra
 await p.evaluate(()=>{const d=JSON.parse(localStorage.getItem('fake-casa-db'));d.user=null;d.tables.casa_contratos[1].situacao='ativa';localStorage.setItem('fake-casa-db',JSON.stringify(d))});
 await p.goto(base+'?c=k7mp4x');await W(600);A((await p.inputValue('#lCod'))==='K7MP4X','link já traz o código da casa');
 await porEmail('rt@casa.com');await p.click('nav button[data-v="mais"]');await W(200);await p.click('[data-to="trocar"]');await W(500);await p.click('[data-casa="casa-2"]');await W(900);
 A((await txt('#brandName'))==='Casa Dois','trocou de casa');await p.click('[data-to="res"]').catch(()=>{});await W(200);A(!(await txt('#main')).includes('Maria Teste'),'casa dois não mostra residente da casa um');
 A(!errs.length,'sem erros: '+errs.join('|'));
 // demonstração
 const p2=await ctx.newPage();const e2=[];p2.on('pageerror',e=>e2.push(e.message));await p2.route(/jsdelivr|googleapis|gstatic/,r=>r.abort());
 await p2.goto(base+'?demo');await p2.waitForTimeout(500);await p2.click('#lSend');await p2.waitForTimeout(300);
 A(((await p2.textContent('#main'))||'').includes('Juliano'),'demonstração entra sem e-mail');await p2.click('[data-to="res"]').catch(()=>{});await p2.waitForTimeout(200);
 A(((await p2.textContent('#main'))||'').includes('Maria Aparecida'),'demonstração tem os residentes de exemplo');A(!e2.length,'demo sem erros: '+e2.join('|'));
 await b.close();srv.close();console.log(fails?fails+' FALHAS':'TUDO OK');process.exit(fails?1:0)})();
