/* WePill · Família simples (v84): servidor falso, testa o fluxo da tela. Rodar: node tests/familia-simples.js */
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..');const OUT=process.argv[2]||require('os').tmpdir();
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';let f=path.join(ROOT,p);if(p.endsWith('/supabase.js'))f=path.join(__dirname,'fake-supabase.js');if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':p.endsWith('.html')?'text/html; charset=utf-8':p.endsWith('.js')?'text/javascript':'application/octet-stream'});fs.createReadStream(f).pipe(r)});
(async()=>{await new Promise(r=>srv.listen(0,r));const base=`http://127.0.0.1:${srv.address().port}/app/`;const b=await chromium.launch();let fails=0;const A=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok',m)};
 async function page(url){const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,locale:'pt-BR',colorScheme:process.env.DARK?'dark':'light',serviceWorkers:'block'});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.route(/jsdelivr|googleapis|gstatic/,r=>r.abort());await p.goto(url);await p.waitForTimeout(700);return p}
 async function reg(p,nome){await p.click('[data-onbskip]');await p.fill('#rg-nome',nome);await p.fill('#rg-nasc','1981-05-05');await p.check('#rg-ok');await p.click('[data-regsave]');await p.waitForTimeout(500)}
 // titular
 let p=await page(base);await reg(p,'Jack Alcântara');await p.evaluate(()=>openFam());await p.waitForTimeout(800);
 A(await p.isVisible('#famemail')&&await p.isVisible('#faminv'),'tela inicial mostra e-mail e convite');A(!(await p.isVisible('#fampass')),'sem campo de senha');await p.screenshot({path:OUT+'/1-inicio.png'});
 await p.fill('#famemail','jack@exemplo.com');await p.click('[data-famsend]');await p.waitForTimeout(500);A(await p.isVisible('#famotp'),'tela do código');await p.screenshot({path:OUT+'/2-codigo.png'});
 await p.fill('#famotp','11111111');await p.click('[data-famverify]');await p.waitForTimeout(500);A((await p.textContent('#famsheet')).includes('Código errado'),'código errado avisa');
 await p.fill('#famotp','12345678');await p.click('[data-famverify]');await p.waitForTimeout(900);
 const calls=await p.evaluate(()=>__calls);A(calls.some(c=>c.startsWith('rpc:criar_familia')),'família criada sozinha');
 A(await p.isVisible('[data-faminvite]'),'botão convidar');A((await p.textContent('[data-faminvite]')).includes('1 vaga'),'limite 3 pessoas: '+(await p.textContent('[data-faminvite]')));
 await p.click('[data-faminvite]');await p.waitForTimeout(500);const inv=await p.textContent('.faminv');A(inv.includes('482 913'),'código formatado');
 const wa=await p.getAttribute('.faminv a','href');A(decodeURIComponent(wa).includes('convite=482913')&&decodeURIComponent(wa).includes('482 913'),'mensagem do WhatsApp');
 A(await p.isVisible('[data-famrm]'),'botão remover');await p.screenshot({path:OUT+'/3-familia-convite.png',fullPage:false});
 await p.evaluate(()=>$('#sheetBody').scrollTop=999);await p.screenshot({path:OUT+'/3b-familia-convite-fim.png'});
 await p.click('[data-famrm]');A((await p.textContent('[data-famrm]')).includes('Toque de novo'),'remover pede confirmação');await p.click('[data-famrm]');await p.waitForTimeout(400);A((await p.evaluate(()=>__calls)).some(c=>c.startsWith('rpc:remover_membro')),'remover chama servidor');
 A(!p.errs.length,'sem erros: '+p.errs.join('|'));
 // convidado pelo link
 p=await page(base+'?convite=482913');await reg(p,'Lorenzo');await p.waitForTimeout(1200);
 A(await p.isVisible('#faminv'),'abre a Família sozinho após cadastro');A((await p.inputValue('#faminv'))==='482 913','código preenchido');await p.screenshot({path:OUT+'/4-convidado.png'});
 await p.click('[data-famjoin]');await p.waitForTimeout(900);const c2=await p.evaluate(()=>__calls);A(c2.includes('anon')&&c2.some(c=>c.includes('aceitar_convite')),'entrou sem cadastro');
 A((await p.textContent('#famsheet')).includes('Lorenzo'),'aparece na família');A(!(await p.isVisible('[data-famout]')),'convidado não vê "Sair da conta"');A(!(await p.isVisible('[data-famrm]')),'membro não remove');
 await p.screenshot({path:OUT+'/5-convidado-dentro.png'});A(!p.errs.length,'sem erros: '+p.errs.join('|'));
 // código errado digitado
 p=await page(base);await reg(p,'Karen');await p.evaluate(()=>openFam());await p.waitForTimeout(700);await p.fill('#faminv','111 222');await p.click('[data-famjoin]');await p.waitForTimeout(700);
 A((await p.textContent('#famsheet')).includes('Código não encontrado'),'código errado avisa');A(await p.isVisible('#faminv'),'pode tentar de novo');
 // v133: voucher de 30 dias (entra com o e-mail na hora)
 p=await page(base);await reg(p,'Bia Lima');await p.evaluate(()=>go('planos'));await p.waitForTimeout(500);
 A(await p.isVisible('[data-voucher]'),'link "Tenho um voucher" nos planos');await p.click('[data-voucher]');await p.waitForTimeout(400);await p.screenshot({path:OUT+'/7-voucher.png'});
 await p.fill('#vcin','wepill30');await p.click('[data-vcgo]');await p.waitForTimeout(700);
 A((await p.textContent('#famsheet')).includes('Ativar voucher')&&!(await p.isVisible('#faminv')),'pede só o e-mail, sem coisas da família');await p.screenshot({path:OUT+'/8-voucher-email.png'});
 await p.fill('#famemail','bia@exemplo.com');await p.click('[data-famsend]');await p.waitForTimeout(400);await p.fill('#famotp','12345678');await p.click('[data-famverify]');await p.waitForTimeout(1500);
 const c4=await p.evaluate(()=>__calls);A(c4.some(c=>c.includes('resgatar_voucher')&&c.includes('WEPILL30')),'resgata o voucher após o e-mail');A(!c4.some(c=>c.includes('criar_familia')),'não cria família para quem veio do voucher');
 A((await p.textContent('#sheetBody')).includes('01/01/2027'),'mostra a data do fim');A(await p.evaluate(()=>isPrem()),'Premium ligado');await p.screenshot({path:OUT+'/9-voucher-ok.png'});
 await p.evaluate(()=>{S.srv={plano:'premium',ate:'2026-11-01'}});A(!(await p.evaluate(()=>isPrem())),'voucher vencido volta ao Grátis');
 // já logado + código errado
 await p.evaluate(()=>{S.srv={plano:'gratis'};closeSheet();go('planos')});await p.waitForTimeout(500);await p.click('[data-voucher]');await p.waitForTimeout(300);await p.fill('#vcin','ERRADO1');await p.click('[data-vcgo]');await p.waitForTimeout(700);
 A((await p.textContent('#sheetBody')).includes('não encontrado'),'código errado avisa');await p.screenshot({path:OUT+'/10-voucher-erro.png'});
 A(!p.errs.length,'sem erros: '+p.errs.join('|'));
 // voucher Família: o titular ativa e já pode convidar 2 pessoas
 p=await page(base);await reg(p,'Rita Melo');await p.evaluate(()=>go('planos'));await p.waitForTimeout(500);await p.click('[data-voucher]');await p.waitForTimeout(300);
 await p.fill('#vcin','familia30');await p.click('[data-vcgo]');await p.waitForTimeout(600);await p.fill('#famemail','rita@exemplo.com');await p.click('[data-famsend]');await p.waitForTimeout(400);await p.fill('#famotp','12345678');await p.click('[data-famverify]');await p.waitForTimeout(1600);
 A((await p.textContent('#sheetBody')).includes('Plano Família liberado'),'voucher Família liberado');A((await p.evaluate(()=>__calls)).some(c=>c.includes('criar_familia')),'família criada para o titular');await p.screenshot({path:OUT+'/11-voucher-familia.png'});
 await p.click('[data-vcfam]');await p.waitForTimeout(900);A(await p.isVisible('[data-faminvite]'),'botão convidar aparece');A((await p.textContent('[data-faminvite]')).includes('2 vagas'),'2 vagas: '+(await p.textContent('[data-faminvite]')));
 await p.click('[data-faminvite]');await p.waitForTimeout(500);A(await p.isVisible('.faminv a'),'enviar pelo WhatsApp');await p.screenshot({path:OUT+'/12-voucher-familia-convite.png'});
 A(!p.errs.length,'sem erros: '+p.errs.join('|'));
 // fim do teste: faltando 2 dias e depois de vencer
 p=await page(base);await reg(p,'Leo Prado');await p.evaluate(()=>{const d=new Date(Date.now()+2*864e5);const a=dkey(d);S.srv={plano:'premium',ate:a,voucher:true};S.trial={ate:a,plano:'premium'};closeSheet();save();render();trialCheck()});await p.waitForTimeout(500);
 A((await p.textContent('#sheetBody')).includes('termina em 2 dias'),'janela: termina em 2 dias');A(await p.isVisible('#sheet [data-goplanos]'),'oferece os planos');await p.screenshot({path:OUT+'/13-teste-acabando.png'});
 await p.evaluate(()=>closeSheet());await p.waitForTimeout(300);A((await p.textContent('body')).includes('Seu período de teste termina em 2 dias'),'aviso no Hoje');await p.screenshot({path:OUT+'/13b-hoje.png'});await p.evaluate(()=>trialCheck());await p.waitForTimeout(300);A(!(await p.evaluate(()=>$('#sheet').classList.contains('on'))),'janela só 1x por dia');
 await p.evaluate(()=>{const a=dkey(new Date(Date.now()-864e5));S.srv={plano:'gratis'};S.trial={ate:a,plano:'familia'};save();render();trialCheck()});await p.waitForTimeout(500);
 A((await p.textContent('#sheetBody')).includes('chegou ao fim'),'janela: chegou ao fim');A((await p.textContent('#sheetBody')).includes('sem a Família conectada'),'fala da Família');await p.screenshot({path:OUT+'/14-teste-fim.png'});
 await p.click('#sheet [data-goplanos]');await p.waitForTimeout(500);A(await p.evaluate(()=>S.tab==='planos'),'abre os planos');
 A(!p.errs.length,'sem erros: '+p.errs.join('|'));
 // banner do voucher no Início (Grátis)
 p=await page(base);await reg(p,'Davi Reis');await p.evaluate(()=>{closeSheet();S.srv={plano:'gratis'};render()});await p.waitForTimeout(400);
 A(await p.isVisible('.vcban'),'banner do voucher no Início');await p.screenshot({path:OUT+'/15-banner-voucher.png'});
 await p.click('.vcban [data-voucher]');await p.waitForTimeout(400);A(await p.isVisible('#vcin'),'banner abre o voucher');await p.evaluate(()=>closeSheet());await p.waitForTimeout(300);
 await p.click('.vcban .vcx');await p.waitForTimeout(300);A(!(await p.isVisible('.vcban')),'dá para fechar o banner');
 await p.evaluate(()=>{S.vcHide=0;S.srv={plano:'premium',ate:'2099-01-01'};render()});await p.waitForTimeout(300);A(!(await p.isVisible('.vcban')),'assinante não vê o banner');
 A(!p.errs.length,'sem erros: '+p.errs.join('|'));
 await b.close();srv.close();console.log(fails?fails+' falhas':'tudo ok')})();
