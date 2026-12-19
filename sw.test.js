// Offline test of sw.js with a fake Cache API. Run: node sw.test.js <deploy-folder>
const vm=require('vm'),fs=require('fs');const dir=(process.argv[2]||'../tnpsc-tamil').replace(/\/?$/,'/');
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log(c?'PASS':'FAIL',m)};
const B='https://x.test/',stores={},online={v:true};
const key=(r,o)=>{let u=new URL(typeof r=='string'?r:r.url,B);if(o&&o.ignoreSearch)u.search='';return u.href};
const caches={async open(n){const m=stores[n]=stores[n]||new Map();return{async addAll(fs_){for(const f of fs_){const r=await fetchFn(B+f.replace(/^\.\//,''));if(!r.ok)throw new Error('addAll '+f);m.set(key(f),r.clone())}},async put(r,res){m.set(key(r),res)}}},
 async match(r,o){for(const m of Object.values(stores)){const h=m.get(key(r,o));if(h)return h.clone()}},async keys(){return Object.keys(stores)},async delete(n){return delete stores[n]}};
const fetchFn=async r=>{const u=new URL(typeof r=='string'?r:r.url,B);if(!online.v)throw new TypeError('offline');let p=u.pathname.slice(1)||'index.html';if(!fs.existsSync(dir+p))return new Response('nf',{status:404});return new Response(fs.readFileSync(dir+p))};
const H={},selfo={addEventListener:(t,f)=>H[t]=f,skipWaiting(){},clients:{claim:async()=>{}},location:new URL(B)};
vm.runInContext(fs.readFileSync(dir+'sw.js','utf8'),vm.createContext({self:selfo,caches,fetch:fetchFn,URL,Response,Promise}));
const ask=async(url,mode)=>{let out;H.fetch({request:{url:B+url,method:'GET',mode:mode||'cors'},respondWith:p=>out=p});return out?await out:null};
(async()=>{
 const ps=[];H.install({waitUntil:p=>ps.push(p)});await Promise.all(ps);
 const ps2=[];H.activate({waitUntil:p=>ps2.push(p)});await Promise.all(ps2);
 const names=Object.keys(stores);ok(names.length==1&&/^kalam-study-desk-v\d+$/.test(names[0]),'install precaches into one versioned cache: '+names);
 online.v=false;
 for(const f of ['index.html','content.json','manifest.json','privacy-policy.html','icon-192.png']){const r=await ask(f);ok(r&&r.ok,'offline serves '+f)}
 const nav=await ask('some/page','navigate');ok(nav&&nav.ok&&(await nav.text()).includes('<title>Kalam Study Desk'),'offline navigation falls back to the app shell');
 const miss=await ask('unknown.json');ok(miss&&miss.type=='error','missing asset fails cleanly (no HTML served as JSON)');
 const ix=await ask('index.html?utm=1');ok(ix&&ix.ok,'query strings ignored for cached files');
 stores['kalam-study-desk-v0']=new Map();const ps3=[];H.activate({waitUntil:p=>ps3.push(p)});await Promise.all(ps3);ok(!stores['kalam-study-desk-v0'],'activate deletes old caches');
 console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0)})();
