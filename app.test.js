// Run: cd tests && npm i jsdom fake-indexeddb && node app.test.js <path-to-deploy-folder> <path-to-questions_index.json>
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const {IDBFactory}=require('fake-indexeddb');
const dir=(process.argv[2]||'../tnpsc-tamil').replace(/\/?$/,'/'),IDX=JSON.parse(fs.readFileSync(process.argv[3]||'../pipeline/questions_index.json','utf8'));
const html=fs.readFileSync(dir+'index.html','utf8'),content=fs.readFileSync(dir+'content.json','utf8');
const errs=[];let pass=0,fail=0;
const ok=(c,m)=>{c?pass++:fail++;console.log(c?'PASS':'FAIL',m)};
const sl=ms=>new Promise(r=>setTimeout(r,ms));
const dstr=o=>{const d=new Date();d.setDate(d.getDate()+o);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
async function mk(o={}){
 const vc=new VirtualConsole();vc.on('jsdomError',e=>errs.push('jsdom:'+e.message));vc.on('error',e=>errs.push('console.error:'+e));
 const dom=new JSDOM(html,{runScripts:'dangerously',url:'http://localhost/',virtualConsole:vc,pretendToBeVisual:true,...(o.twa?{referrer:'android-app://com.x'}:{}),
  beforeParse(w){w.scrollTo=()=>{};w.fetch=async()=>{if(o.noFetch)throw new Error('offline');return{ok:true,json:async()=>JSON.parse(content)}};w.open=u=>(w.opened=w.opened||[]).push(u);
   w.indexedDB=o.idb||new IDBFactory();
   if(o.ls)for(const k in o.ls)w.localStorage.setItem(k,o.ls[k]);
   if(o.twa){w.owned=[];w.getDigitalGoodsService=async()=>({acknowledge:async()=>{},listPurchases:async()=>w.owned.map(i=>({itemId:i}))});
    w.PaymentRequest=function(m){this.sku=m[0].data.sku;this.show=async()=>({details:{purchaseToken:'t'},complete:async()=>{w.owned.push(this.sku)}})}}}});
 await sl(120);return dom.window}
const $=(w,s)=>w.document.querySelector(s),all=(w,s)=>[...w.document.querySelectorAll(s)],ev=(w,c)=>w.eval(c);
const btn=(w,t)=>all(w,'.btn,.chip').find(b=>b.textContent.includes(t));
async function play(w,pickFn){ // answer the active run to the end
 let g=0;while(ev(w,'!!run')&&g++<200){const i=ev(w,'run.i'),a=ev(w,'run.qs[run.i].a'),k=pickFn(i,a);all(w,'.opt')[k].click();const n=all(w,'.btn').find(b=>/அடுத்தது|முடி/.test(b.textContent));n.click()}}
(async()=>{
 /* 1-3 syllabus, notes, data integrity */
 let w=await mk();
 ok(all(w,'nav button').length==5,'5 nav tabs');
 ev(w,"go('syl')");ok(all(w,'details').length==7,'7 syllabus units');ok(all(w,'details .opt').length==61,'61 syllabus topics: '+all(w,'details .opt').length);
 ev(w,"openT('e2')");await sl(150);ok($(w,'h1').textContent.includes('சந்திப்பிழை')&&all(w,'.card.note').length>0,'topic page + notes load');
 const ids=ev(w,"DATA.q.map(q=>[q.id,q.o[q.a],q.o.length])"),im=Object.fromEntries(IDX.map(x=>[x.id,x.answer]));
 ok(ids.length==IDX.length&&new Set(ids.map(x=>x[0])).size==ids.length,'question count '+ids.length+' & unique stable IDs');
 ok(ids.every(x=>im[x[0]]===x[1]&&x[2]>=2),'every question keeps its original correct answer');
 ok(ev(w,"DATA.q.slice(0,3000).every(q=>{const v=V(q);return v.o[v.a]===q.o[q.a]&&[...v.o].sort().join('|')===[...q.o].sort().join('|')})"),'option shuffle keeps answer mapping');
 ok(ev(w,"(()=>{const a=V(DATA.q[5]).o.join(),b=Array.from({length:30},()=>V(DATA.q[5]).o.join());return b.some(x=>x!==a)})()"),'options really randomised');
 ok(ev(w,"typeof exOf(DATA.q.find(q=>q.c=='பிரித்தெழுதுக'))=='string'&&exOf(DATA.q.find(q=>q.c=='பிரித்தெழுதுக')).length>0&&exOf(DATA.q.find(q=>q.c=='பாடநூல் வினாக்கள்'))===''"),'source-list explanations derived; none invented for real MCQs');
 /* 4-5 answer validation, wrong tracking, explanation */
 ev(w,"start('p','e1')");ok(ev(w,"run.qs.length")==10&&new Set(ev(w,"run.qs.map(v=>v.q)")).size==10,'practice: 10 unique questions');
 const id0=ev(w,"run.qs[0].id"),a0=ev(w,"run.qs[0].a");
 all(w,'.opt')[(a0+1)%4].click();
 ok($(w,'.opt.no')&&$(w,'.opt.ok'),'wrong pick: wrong+correct highlighted');ok($(w,'#app').textContent.includes('சரியான விடை')&&$(w,'#app').textContent.includes('மூலப் பட்டியலின்படி'),'answer + explanation shown');
 ok(ev(w,"S.wr['"+id0+"']&&S.wr['"+id0+"'].f===0&&S.a==1&&S.c==0"),'wrong answer recorded');
 all(w,'.btn').find(b=>b.textContent.includes('அடுத்தது')).click();
 await play(w,(i,a)=>a);ok($(w,'h1').textContent=='முடிவு'&&$(w,'.big').textContent=='9 / 10','practice scoring 9/10: '+$(w,'.big').textContent);
 ok(ev(w,"S.a")==10&&ev(w,"S.c")==9,'global counters updated');
 ev(w,"go('wrong')");ok($(w,'#app').textContent.includes('தவறான விடைகள்')&&ev(w,"activeWrong().length")==1,'Wrong Answers section lists 1');
 ev(w,"start('p','@wrong')");ok(ev(w,"run.qs.length")==1&&ev(w,"run.qs[0].id")==id0,'practice only wrong questions');
 await play(w,(i,a)=>a);
 ok(ev(w,"activeWrong().length")==0&&ev(w,"S.wr['"+id0+"'].f")==1&&ev(w,"S.wr['"+id0+"'].n")==1,'corrected question leaves list, history (n=1) retained');
 ev(w,"go('wrong')");ok($(w,'#app').textContent.includes('100%'),'improvement stat 100%');
 /* 6 bookmarks */
 ev(w,"start('p','e1')");const bid=ev(w,"run.qs[0].id");btn(w,'சேமி').click();ok(ev(w,"S.bm['"+bid+"']")==1,'bookmark added');
 btn(w,'சேமிக்கப்பட்டது').click();ok(!ev(w,"S.bm['"+bid+"']"),'bookmark removed');btn(w,'சேமி').click();
 ev(w,"go('bm')");ok(all(w,'.card').length>=1&&$(w,'#app').textContent.includes('1 வினாக்கள்'),'Bookmarks section lists it');
 ev(w,"start('p','@bm')");ok(ev(w,"run.qs.length")==1&&ev(w,"run.qs[0].id")==bid,'practice from bookmarks');ev(w,"go('home')");
 const rid=ev(w,"DATA.q.find(q=>q.c=='பாடநூல் வினாக்கள்').id");
 ev(w,"RV={ids:['"+rid+"'],ans:[-1],title:'t',back:'home'};showReview()");ok($(w,'#app').textContent.includes('விளக்கம் இன்னும் சேர்க்கப்படவில்லை')&&$(w,'#app').textContent.includes('சரியான விடை'),'missing explanation shows message');
 /* 7 daily challenge */
 const today=dstr(0);ev(w,"go('daily')");btn(w,'சவாலைத் தொடங்கு').click();
 ok(ev(w,"run.t")=='d'&&ev(w,"run.qs.length")==20,'daily: 20 questions');
 ok(new Set(ev(w,"run.qs.map(v=>v.id)")).size==20&&new Set(ev(w,"run.qs.map(v=>v.q)")).size==20,'daily: no duplicates');
 const dids=ev(w,"run.qs.map(v=>v.id)");
 for(let i=0;i<5;i++){all(w,'.opt')[ev(w,"run.qs[run.i].a")].click();all(w,'.btn').find(b=>/அடுத்தது/.test(b.textContent)).click()}
 btn(w,'சேமித்து வெளியேறு').click();ok(Object.keys(ev(w,"S.dc['"+today+"'].ans")).length==5&&!ev(w,"S.dc['"+today+"'].done"),'daily progress saved on exit');
 ev(w,"go('daily')");btn(w,'தொடர்க').click();ok(ev(w,"run.i")==5&&ev(w,"run.ans[0]")!=null&&JSON.stringify(ev(w,"run.qs.map(v=>v.id)"))==JSON.stringify(dids),'daily resumes same questions at question 6');
 await play(w,(i,a)=>i<7?a:(a+1)%4); // 5 earlier correct + 2 more correct = 7... plus below
 ok(ev(w,"S.dc['"+today+"'].done")===true&&ev(w,"S.dc['"+today+"'].s")==7&&ev(w,"S.dc['"+today+"'].n")==20,'daily scored 7/20 and marked done');
 ok($(w,'.big').textContent=='7 / 20'&&$(w,'#app').textContent.includes('35%')&&/நேரம் \d\d:\d\d/.test($(w,'#app').textContent),'daily result shows score, % and time');
 ok(ev(w,"streak()")==1&&ev(w,"S.a")>=30,'streak 1; attempts counted once');
 const aBefore=ev(w,"S.a");ev(w,"fin()");ev(w,"startDaily()");ok(ev(w,"S.a")==aBefore&&!ev(w,"run"),'no duplicate daily submission');
 ev(w,"go('daily')");ok($(w,'.big').textContent=='7 / 20','completed status shown on revisit');
 btn(w,'விடைகளைப் பார்').click();ok(all(w,'.card').length>=20&&$(w,'#app').textContent.includes('உங்கள் விடை'),'daily answer review');
 ev(w,"go('home')");ok($(w,'#app').textContent.includes('✓ 7/20'),'dashboard shows today status');

 const d2=ev(w,"dailySet('2031-05-05')");ok(d2.length==20&&d2.every(i=>!dids.includes(i)),'next day: 20 questions, none repeated from today');
 /* 8 streak */
 const w2=await mk();const mkdc=offs=>{const o={};offs.forEach(x=>o[dstr(x)]={ids:['x'],ans:{},sec:1,done:true,s:1,n:1});return o};
 const sset=async offs=>{ev(w2,"S=norm({dc:"+JSON.stringify(mkdc(offs))+"})");return ev(w2,"streak()")};
 ok(await sset([0,-1,-2])==3,'streak: today+2 days = 3');ok(await sset([-1,-2])==2,'streak: yesterday chain counts while today pending');
 ok(await sset([0,-2])==1,'streak: gap resets');ok(await sset([-2])==0,'streak: broken = 0');
 ev(w2,"S=norm({dc:"+JSON.stringify(mkdc([-10,-9,-8,-3,-2]))+"})");ok(ev(w2,"bestStreak()")==3,'best streak');
 /* 9-11 mock, timer, scoring, comparison */
 const w3=await mk();ev(w3,"go('mock')");btn(w3,'தேர்வைத் தொடங்கு').click();
 const n=ev(w3,"run.qs.length"),s0=ev(w3,"run.sec");await sl(1300);ok(ev(w3,"run.sec")<s0&&ev(w3,"run.sec")>=s0-2,'mock timer counts down');
 ev(w3,"run.sec=1");await sl(1600);ok(ev(w3,"S.mocks.length")==1&&!ev(w3,"run")&&$(w3,'h1').textContent=='முடிவு','timer expiry auto-submits once');
 ev(w3,"fin()");ok(ev(w3,"S.mocks.length")==1,'mock not double-submitted');
 ev(w3,"start('m','')");await play(w3,(i,a)=>a);ok($(w3,'.big').textContent==n+' / '+n&&ev(w3,"S.mocks.length")==2,'mock perfect score '+$(w3,'.big').textContent);
 ev(w3,"go('mock')");const mt=$(w3,'#app').textContent;
 ok(mt.includes('கடந்த தேர்வுடன் ஒப்பீடு')&&mt.includes('0/'+n+' → '+n+'/'+n)&&mt.includes('0% → 100%')&&mt.includes('▲ +'+n),'comparison: score + accuracy improvement');
 ok(/அலகு I[^V].*0% → 100%/s.test(mt)||mt.includes('அலகு IV'),'comparison: unit-wise change');
 ev(w3,"start('m','')");await play(w3,(i,a)=>i%2?a:(a+1)%4);ev(w3,"go('mock')");
 ok($(w3,'#app').textContent.includes('▼')&&$(w3,'#app').textContent.includes('சிறந்தது')&&$(w3,'#app').textContent.includes('சராசரி'),'decline shown; best & average shown');
 const M=ev(w3,"S.mocks.map(m=>m.acc)");ok(M[1]==100&&M[2]==50&&M[0]==0,'stored mock accuracies '+M);
 btn(w3,'விடைகள்').click();ok(all(w3,'.card').length>=n,'past mock answer review');
 ev(w3,"go('mock')");ok(!!$(w3,'.btn.lock'),'premium: further mocks locked');
 ev(w3,"start('p','w1')");ok($(w3,'h1').textContent=='கடை'&&$(w3,'#app').textContent.includes('முழுப் பதிப்பு தேவை'),'premium: locked topic redirects to store');
 /* 12 analytics accuracy */
 const w4=await mk();const qk=ev(w4,"DATA.q.filter(q=>q.t=='k1').slice(0,6).map(q=>q.id)"),qa=ev(w4,"DATA.q.filter(q=>q.t=='a9').slice(0,4).map(q=>q.id)");
 const qs={};qk.forEach((i,j)=>qs[i]=j<2?[2,2,1]:[2,0,1]);qa.forEach(i=>qs[i]=[2,2,1]); // k1: 4/12 ; a9: 8/8
 const A=Object.values(qs).reduce((s,v)=>s+v[0],0),C=Object.values(qs).reduce((s,v)=>s+v[1],0);
 ev(w4,"S=norm({a:"+A+",c:"+C+",qs:"+JSON.stringify(qs)+"})");ev(w4,"go('prog')");const at=$(w4,'#app').textContent;
 ok(at.includes(pctS(C,A)+'%')&&at.includes('✓ சரி: '+C)&&at.includes('✗ தவறு: '+(A-C)),'overall accuracy/correct/incorrect: '+pctS(C,A)+'%');
 ok(at.includes('பயிற்சி செய்த வினாக்கள்: 10/'+ids.length),'unique attempted count');
 const k1=ev(w4,"agg().U.IV"),ii=ev(w4,"agg().U.II");ok(k1.c==4&&k1.a==12&&ii.c==8&&ii.a==8,'unit aggregates computed from per-question stats');
 ok(at.includes(pctS(4,12)+'% · 6/'+k1.tot)&&at.includes('100% · 4/'+ii.tot),'unit-wise accuracy shown');
 const weak=all(w4,'.card').find(c=>c.textContent.includes('பலவீனமான தலைப்புகள்')),strong=all(w4,'.card').find(c=>c.textContent.includes('வலுவான தலைப்புகள்'));
 ok(weak.textContent.includes('33%')&&strong.textContent.includes('100%'),'weakest / strongest topics');
 ok(all(w4,'svg').length>=1&&all(w4,'.bar').length>=7,'charts & progress bars rendered');
 /* 13 offline */
 const w5=await mk();Object.defineProperty(w5.navigator,'onLine',{get:()=>false,configurable:true});w5.dispatchEvent(new w5.Event('offline'));
 ok($(w5,'#off').style.display=='block','offline indicator shown');
 ev(w5,"start('p','e1')");await play(w5,(i,a)=>a);ok($(w5,'.big').textContent=='10 / 10','practice works offline');
 ev(w5,"go('store')");btn(w5,'-க்குத் திற').click();await sl(30);ok($(w5,'#msg').textContent.includes('இணைய இணைப்பு'),'purchase honestly requires internet');
 const w5b=await mk({noFetch:true});Object.defineProperty(w5b.navigator,'onLine',{get:()=>false,configurable:true});
 ev(w5b,"openT('e2')");await sl(150);ok($(w5b,'#app').textContent.includes('சேமிக்கப்படவில்லை'),'uncached content handled gracefully');
 Object.defineProperty(w5.navigator,'onLine',{get:()=>true,configurable:true});w5.dispatchEvent(new w5.Event('online'));ok($(w5,'#off').style.display=='none','indicator hides when online');
 /* 14 persistence, IDB mirror, corruption */
 const idb=new IDBFactory();const wa=await mk({idb});
 ev(wa,"start('p','e1')");await play(wa,(i,a)=>a);ev(wa,"start('p','e1')");btn(wa,'சேமி').click();await sl(500);
 const dump=Object.fromEntries(Object.entries(wa.localStorage)),sa=ev(wa,"JSON.stringify(S)");
 const wb=await mk({ls:dump,idb});ok(ev(wb,"JSON.stringify(S)")==sa&&ev(wb,"S.a")>=10,'state persists after restart (localStorage)');
 const wc=await mk({idb});ok(ev(wc,"S.a")>=10&&Object.keys(ev(wc,"S.bm")).length==1,'state restored from IndexedDB mirror when localStorage is empty');
 const wd=await mk({ls:{tt1:'{not json'}});ok(ev(wd,"S.a")==0&&!!wd.localStorage.getItem('tt1_bad')&&$(wd,'h1'),'corrupted storage: app starts, bad copy kept');
 const we=await mk({ls:{tt1:JSON.stringify({a:'x',qs:{q1:'bad'},mocks:[1,{s:1}],dc:{zz:{}},wr:{a:5},prem:'yes',cat:[]})}});
 ok(ev(we,"S.a")==0&&Object.keys(ev(we,"S.qs")).length==0&&ev(we,"S.mocks.length")==0&&ev(we,"S.prem")===false&&Object.keys(ev(we,"S.dc")).length==0,'invalid stored fields sanitised; prem not accepted from junk');
 const wl=await mk({ls:{tt1:JSON.stringify({a:7,c:3,cat:{'x':{a:7,c:3}},mocks:[{d:'1/1/2026',s:30,n:50}],prem:true,pdf:true})}});
 ok(ev(wl,"S.a")==7&&ev(wl,"S.mocks.length")==1&&ev(wl,"S.prem")===true&&ev(wl,"S.pdf")===true&&ev(wl,"S.v")==2,'legacy (v1) data migrated intact incl. premium');
 ev(wl,"go('mock')");ok($(wl,'#app').textContent.includes('30/50'),'legacy mock without unit data still displays');
 /* 15-16 premium, purchase, restore */
 const wt=await mk({twa:true});ev(wt,"go('store')");btn(wt,'-க்குத் திற').click();await sl(120);
 ok(ev(wt,"S.prem")===true&&$(wt,'#app').textContent.includes('திறக்கப்பட்டது'),'Play Billing unlock');
 ev(wt,"start('p','w1')");ok(ev(wt,"!!run"),'premium topic opens after unlock');ev(wt,"go('home')");
 wt.owned=['book_pdf'];ev(wt,"S.pdf=false;S.prem=false;save()");await ev(wt,"restore(true)");ok(ev(wt,"S.pdf")===true&&ev(wt,"S.prem")===false,'restore purchases only what is owned');
 const wn=await mk();ev(wn,"go('store')");btn(wn,'-க்குத் திற').click();await sl(30);ok(ev(wn,"S.prem")===false&&$(wn,'#msg').textContent.includes('Play Store'),'no fake purchase outside Play app');
 ev(wt,"S.prem=true;S.a=5;go('prog')");btn(wt,'முன்னேற்றத்தை அழி').click();btn(wt,'உறுதி').click();ok(ev(wt,"S.a")==0&&ev(wt,"S.prem")===true,'reset keeps purchases');
 /* 17-18 navigation, console */
 const wz=await mk();for(const [t] of [['home'],['syl'],['daily'],['mock'],['wrong'],['bm'],['prog'],['store'],['about']]){ev(wz,"go('"+t+"')");ok($(wz,'#app').innerHTML.length>50,'page renders: '+t)}
 all(wz,'nav button').forEach(b=>b.click());wz.document.querySelector('.mb').click();all(wz,'#dr .mi').filter(x=>x.tagName=='BUTTON'&&!x.textContent.includes('பகி')).forEach(b=>{b.click();wz.document.querySelector('.mb').click()});
 ok(true,'all nav + menu buttons clickable');
 ok(errs.length==0,'no JavaScript errors / console errors '+JSON.stringify(errs.slice(0,3)));
 console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
 function pctS(c,a){return a?Math.round(100*c/a):0}
})();
