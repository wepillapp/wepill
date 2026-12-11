/* WePill · Família: quem gerencia e quem acompanha (v161). Rodar: node tests/familia-papeis.js [pasta-das-imagens] */
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..');const OUT=process.argv[2]||require('os').tmpdir();
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';let f=path.join(ROOT,p);if(p.endsWith('/supabase.js'))f=path.join(__dirname,'fake-supabase-papeis.js');if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':p.endsWith('.html')?'text/html; charset=utf-8':p.endsWith('.js')?'text/javascript':'application/octet-stream'});fs.createReadStream(f).pipe(r)});
(async()=>{await new Promise(r=>srv.listen(0,r));const base=`http://127.0.0.1:${srv.address().port}/app/`;const b=await chromium.launch();let fails=0;const A=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok',m)};
 async function page(who,dark,semcol){const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,locale:'pt-BR',colorScheme:dark?'dark':'light',serviceWorkers:'block'});
  await ctx.addInitScript(([w,s])=>{localStorage.setItem('fake-who',w);localStorage.setItem('fake-semcol',s?'1':'0')},[who,!!semcol]);
  const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.route(/jsdelivr|googleapis|gstatic/,r=>r.abort());await p.goto(base);await p.waitForTimeout(700);
  await p.click('[data-onbskip]');await p.fill('#rg-nome',who==='u-dono'?'Jack Alcântara':'Lúcia Alcântara');await p.fill('#rg-nasc','1950-05-05');await p.check('#rg-ok');await p.click('[data-regsave]');await p.waitForTimeout(400);
  await p.evaluate(async()=>{localStorage.setItem('fake-in','1');await famBoot();famRefresh()});await p.waitForTimeout(600);await p.evaluate(()=>{const t=document.getElementById('toast');if(t)t.style.display='none'});return p}
 for(const dark of [false,true]){const T=dark?'escuro':'claro';
  // quem gerencia
  let p=await page('u-dono',dark);
  await p.evaluate(()=>go('equipe'));await p.waitForTimeout(400);
  const card=await p.textContent('.famcard');A(card.includes('você gerencia')&&card.includes('Acompanha')&&card.includes('Edita'),'cartão mostra os papéis');
  await p.evaluate(()=>{const x=document.getElementById('phone');if(x)x.scrollLeft=0});await p.screenshot({path:`${OUT}/1-aba-equipe-${T}.png`});
  await p.click('.famcard');await p.waitForTimeout(700);
  A(await p.locator('[data-fampe]').count()===2,'dois interruptores, um para cada pessoa');
  A(await p.getAttribute('[data-fampe="u-mae"]','aria-checked')==='false','Lúcia começa desligada');
  await p.evaluate(()=>{const x=document.getElementById('phone');if(x)x.scrollLeft=0});await p.screenshot({path:`${OUT}/2-familia-gerencia-${T}.png`});
  await p.click('[data-fampe="u-mae"]');await p.waitForTimeout(500);
  A(await p.getAttribute('[data-fampe="u-mae"]','aria-checked')==='true','ligar o interruptor da Lúcia');
  A((await p.evaluate(()=>__calls)).some(c=>c.startsWith('rpc:definir_pode_editar:{"p_user":"u-mae","p_valor":true')),'servidor recebe a mudança');
  await p.click('[data-fampe="u-mae"]');await p.waitForTimeout(500);A(await p.getAttribute('[data-fampe="u-mae"]','aria-checked')==='false','desligar de novo');
  A(await p.evaluate(()=>famEdita()),'quem gerencia sempre edita');
  A(!p.errs.length,'sem erros na tela '+p.errs.join(' | '));await p.context().close();
  // quem acompanha (travada)
  p=await page('u-mae',dark);await p.evaluate(()=>go('equipe'));await p.waitForTimeout(300);
  A((await p.textContent('.famcard')).includes('Jack gerencia'),'acompanha vê quem gerencia');
  await p.click('.famcard');await p.waitForTimeout(700);
  A(await p.locator('[data-fampe]').count()===0,'quem acompanha não vê interruptores');
  A((await p.textContent('#famsheet')).includes('Você faz parte desse cuidado')&&(await p.textContent('#famsheet')).includes('Jack pode ajudar'),'aviso do cadeado');
  await p.waitForTimeout(1200);await p.evaluate(()=>{const x=document.getElementById('phone');if(x)x.scrollLeft=0});await p.screenshot({path:`${OUT}/3-familia-acompanha-${T}.png`});
  await p.evaluate(()=>closeSheet());await p.waitForTimeout(400);
  await p.click('#fab');await p.waitForTimeout(500);
  A((await p.textContent('#sheetBody')).includes('Você faz parte desse cuidado')&&!(await p.isVisible('#q')),'botão + travado');
  await p.waitForTimeout(1200);await p.evaluate(()=>{const x=document.getElementById('phone');if(x)x.scrollLeft=0});await p.screenshot({path:`${OUT}/4-trava-${T}.png`});
  await p.evaluate(()=>{closeSheet();go('lista')});await p.waitForTimeout(400);
  const it=p.locator('[data-item]').first();if(await it.count()){await it.click();await p.waitForTimeout(500);const rm=p.locator('[data-remove]');if(await rm.count()){await rm.first().click();await p.waitForTimeout(400);A(await p.evaluate(()=>S.list.length)===4,'tirar remédio travado')}}
  // Jack libera: no próximo toque, abre
  await p.evaluate(()=>{closeSheet();__st.pe['u-mae']=true});await p.click('#fab');await p.waitForTimeout(600);
  A((await p.textContent('#famlockmsg')).includes('liberado'),'percebe que foi liberado');
  await p.evaluate(()=>closeSheet());await p.waitForTimeout(300);await p.click('#fab');await p.waitForTimeout(500);A(await p.isVisible('#q'),'depois de liberado, o + abre');
  A(!p.errs.length,'sem erros na tela '+p.errs.join(' | '));await p.context().close();
 }
 // servidor sem a coluna ainda: ninguém travado
 let p=await page('u-mae',false,true);A(await p.evaluate(()=>famEdita()),'sem a coluna no servidor, ninguém é travado');await p.context().close();
 await b.close();srv.close();console.log(fails?`${fails} FALHAS`:'TUDO OK');process.exit(fails?1:0)})();
