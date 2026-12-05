(function(){
'use strict';
const C=window.APP_CONFIG,KEY=C.supabaseAnonKey,URL_=C.supabaseUrl,TZ='Africa/Cairo';
const $app=document.getElementById('app');
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(_){return null}},set(k,v){localStorage.setItem(k,JSON.stringify(v))},del(k){localStorage.removeItem(k)}};
const CO='صناع السعادة';
const LOGO='<img src="mark.png" alt="">';
const NAME='حضور';
/* ---------- time ---------- */
const fT=new Intl.DateTimeFormat('en-US',{timeZone:TZ,hour:'numeric',minute:'2-digit',hour12:true});
const fD=new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'});
const fDW=new Intl.DateTimeFormat('ar-EG-u-nu-latn',{timeZone:TZ,weekday:'long',day:'numeric',month:'long'});
function tm(iso){if(!iso)return'';return fT.format(new Date(iso)).replace('AM','ص').replace('PM','م')}
function dayOf(iso){return fD.format(new Date(iso))}
function today(){return fD.format(new Date())}
function addDays(d,n){const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)}
const APPV=51;
function parseDayInput(v){v=String(v||'').trim();if(!v)return null;let y,mo,d,m=v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);if(m){y=+m[1];mo=+m[2];d=+m[3]}else{m=v.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);if(!m)return null;d=+m[1];mo=+m[2];y=+m[3]}if(mo<1||mo>12||d<1||d>31||y<2020||y>2100)return null;const x=new Date(Date.UTC(y,mo-1,d));if(x.getUTCMonth()!==mo-1||x.getUTCDate()!==d)return null;return y+'-'+String(mo).padStart(2,'0')+'-'+String(d).padStart(2,'0')}
function dateErr(el,df,dt){const fv=df.value.trim(),tv=dt.value.trim();if(!fv||!tv){el.textContent='اكتب التاريخين بالصيغة يوم/شهر/سنة، مثال 1/11/2026';return null}const f=parseDayInput(fv),t=parseDayInput(tv);if(!f||!t){el.textContent='التاريخ مش مفهوم. اكتبه يوم/شهر/سنة مثل 1/11/2026 أو 2026-11-01';return null}el.textContent='';return[f,t]}
/* ---------- api ---------- */
let AUTH=LS.get('att_auth');
async function api(path,opt){opt=opt||{};const h={apikey:KEY,'Content-Type':'application/json'};
 if(opt.auth&&AUTH&&AUTH.access_token){await ensureTok();h.Authorization='Bearer '+AUTH.access_token}
 if(opt.prefer)h.Prefer=opt.prefer;
 const r=await fetch(URL_+path,{method:opt.method||'GET',headers:h,body:opt.body?JSON.stringify(opt.body):undefined});
 const t=await r.text();let j=null;try{j=t?JSON.parse(t):null}catch(_){}
 if(!r.ok){const e=new Error((j&&(j.message||j.msg||j.error_description))||('HTTP '+r.status));e.status=r.status;throw e}
 return j}
const rpc=(n,b,auth)=>api('/rest/v1/rpc/'+n,{method:'POST',body:b||{},auth});
async function ensureTok(){if(AUTH&&AUTH.exp&&Date.now()>AUTH.exp&&AUTH.refresh_token){try{const j=await api('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:AUTH.refresh_token}});saveAuth(j)}catch(e){AUTH=null;LS.del('att_auth');throw e}}}
function saveAuth(j){AUTH={access_token:j.access_token,refresh_token:j.refresh_token,email:(j.user&&j.user.email)||(AUTH&&AUTH.email)||'',exp:Date.now()+((j.expires_in||3600)-90)*1000};LS.set('att_auth',AUTH)}
/* ---------- ui helpers ---------- */
function toast(m){const t=document.createElement('div');t.className='toast';t.textContent=m;document.body.appendChild(t);setTimeout(()=>t.remove(),2800)}
function sheet(html,onMount){const bg=document.createElement('div');bg.className='sheet-bg';bg.innerHTML='<div class="sheet">'+html+'</div>';
 bg.addEventListener('click',e=>{if(e.target===bg)close()});document.body.appendChild(bg);function close(){bg.remove()}
 bg.close=close;if(onMount)onMount(bg,close);return bg}
function confirmBox(msg,okTxt){return new Promise(res=>{sheet('<h3>تأكيد</h3><div class="sub">'+esc(msg)+'</div><button class="btn rd" id="cy">'+esc(okTxt||'تأكيد')+'</button><div style="height:10px"></div><button class="btn gh" id="cn">إلغاء</button>',(bg,close)=>{bg.querySelector('#cy').onclick=()=>{close();res(true)};bg.querySelector('#cn').onclick=()=>{close();res(false)}})})}
const initial=n=>(String(n).trim()[0]||'؟');

/* ---- install (add to home screen) ---- */
let DEFER=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();DEFER=e;addInstallBanner()});window.addEventListener('appinstalled',()=>{DEFER=null;const b=document.getElementById('ib');if(b)b.remove()});
const isStandalone=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIOS=()=>/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const IC_SHARE='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#007aff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle"><path d="M12 15V3M8 7l4-4 4 4M6 11H5a1 1 0 00-1 1v8a1 1 0 001 1h14a1 1 0 001-1v-8a1 1 0 00-1-1h-1"/></svg>';
async function doInstall(){
 if(isStandalone()){toast('التطبيق مثبّت بالفعل');return}
 if(DEFER){const d=DEFER;DEFER=null;try{d.prompt();await d.userChoice}catch(_){}const b=document.getElementById('ib');if(b)b.remove();return}
 const ios=isIOS(),safari=/Safari/.test(navigator.userAgent)&&!/CriOS|FxiOS|EdgiOS|OPiOS/.test(navigator.userAgent);
 let steps;
 if(ios&&!safari)steps='<div class="info" style="padding:14px;line-height:1.9">على الآيفون التثبيت بيشتغل من متصفح <b>Safari</b> بس. انسخ رابط الصفحة وافتحه في Safari وبعدها اتبع الخطوات.</div>';
 else if(ios)steps='<div class="grp"><div class="gr" style="cursor:default;line-height:1.8">١) اضغط زرار المشاركة '+IC_SHARE+' في أسفل الشاشة</div><div class="gr" style="cursor:default;line-height:1.8">٢) انزل واختار <b>"إضافة إلى الشاشة الرئيسية"</b> (Add to Home Screen)</div><div class="gr" style="cursor:default;line-height:1.8">٣) اضغط <b>"إضافة"</b> (Add) فوق على اليمين</div></div>';
 else steps='<div class="grp"><div class="gr" style="cursor:default;line-height:1.8">١) اضغط على النقط التلاتة <b>⋮</b> فوق في المتصفح</div><div class="gr" style="cursor:default;line-height:1.8">٢) اختار <b>"تثبيت التطبيق"</b> أو <b>"إضافة إلى الشاشة الرئيسية"</b></div><div class="gr" style="cursor:default;line-height:1.8">٣) اضغط <b>"تثبيت"</b></div></div>';
 sheet('<div class="bigav" style="background:none"><img src="icon-v14-192.png" style="width:76px;height:76px;border-radius:19px"></div><h3>تثبيت التطبيق على التليفون</h3><div class="sub">هيظهر على الشاشة الرئيسية زي أي تطبيق ويفتح بملء الشاشة</div>'+steps+'<button class="btn gh" id="ok" style="margin-top:12px">تمام</button>',(bg,c)=>bg.querySelector('#ok').onclick=c)}
function addInstallBanner(){if(isStandalone()||LS.get('att_inst_x')||document.getElementById('ib'))return;const w=document.querySelector('.wrap');if(!w||document.querySelector('.hero'))return;
 const d=document.createElement('div');d.id='ib';d.className='info';d.style.cssText='padding:12px 14px;display:flex;gap:12px;align-items:center;margin-bottom:12px';
 d.innerHTML='<img src="icon-v14-192.png" style="width:44px;height:44px;border-radius:11px;flex:none"><div style="flex:1;font-size:14px;line-height:1.5"><b>ثبّت التطبيق على التليفون</b><div style="color:var(--mut);font-size:12px">يفتح بضغطة من الشاشة الرئيسية</div></div><button class="btn sm" id="ibb">تثبيت</button><button class="ico" id="ibx" aria-label="إغلاق" style="font-size:13px">✕</button>';
 w.insertBefore(d,w.firstChild);d.querySelector('#ibb').onclick=doInstall;d.querySelector('#ibx').onclick=()=>{LS.set('att_inst_x',1);d.remove()}}
/* ======================= KIOSK ======================= */
let K={tab:'home',code:LS.get('att_code'),branch:LS.get('att_branch'),emps:[],base:[],q:'',busy:false,off:+LS.get('att_off')||0};
let clockT=null;
const IC_GEAR='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>';

/* ---- offline-first outbox (v15) ---- */
const OB={db:null,open(){if(this.p)return this.p;this.p=new Promise((res,rej)=>{try{const q=indexedDB.open('att-outbox',1);q.onupgradeneeded=()=>q.result.createObjectStore('q',{keyPath:'cid'});q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)}catch(e){rej(e)}});return this.p},
 async tx(m,f){const db=await this.open();return new Promise((res,rej)=>{const t=db.transaction('q',m);const st=t.objectStore('q');const r=f(st);t.oncomplete=()=>res(r&&r.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})},
 put(o){return this.tx('readwrite',s=>s.put(o))},del(k){return this.tx('readwrite',s=>s.delete(k))},all(){return this.tx('readonly',s=>s.getAll()).then(a=>a||[])}};
const cairoDay=d=>new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo'}).format(d);
const newCid=()=>crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16)});
let PEND=[],SYNCING=false;
async function loadPend(){try{PEND=await OB.all()}catch(_){}applyPend();updPend()}
function applyPend(){const base=K.base||[];const today=cairoDay(new Date());const pb=K.phb||{};
 K.emps=base.map(e=>{const l=PEND.filter(p=>p.emp===e.id&&p.st!=='f'&&cairoDay(new Date(p.at))===today).sort((a,b)=>a.at<b.at?1:-1)[0];const o=l?Object.assign({},e,{last_kind:l.kind,last_at:l.at}):Object.assign({},e);if(pb[e.id])o.photo_b64=pb[e.id];return o})}
function updPend(){const w=document.querySelector('.wrap');if(!w||!document.getElementById('scan'))return;let d=document.getElementById('pd');
 const n=PEND.filter(p=>p.st!=='f').length,f=PEND.filter(p=>p.st==='f').length,off=navigator.onLine===false;
 if(!n&&!f&&!off){if(d)d.remove();return}
 if(!d){d=document.createElement('div');d.id='pd';w.insertBefore(d,w.firstChild)}
 d.style.cssText='border-radius:14px;padding:10px 14px;margin-bottom:10px;font-size:14px;line-height:1.6;display:flex;gap:8px;align-items:center;'+(f?'background:#ffe7e5;color:#c0281d':n?'background:#fff1dc;color:#b45f00':'background:#e8f1ff;color:#0a5fd8');
 d.innerHTML=(f?'⚠ '+f+' تسجيل تعذر رفعه، بلّغ المدير. ':'')+(n?'⏳ '+n+' تسجيل محفوظ على التليفون في انتظار الرفع'+(off?' (لا يوجد اتصال)':''):(off&&!f?'لا يوجد اتصال بالنت. التسجيل شغال وهيترفع لما النت يرجع.':''))}
async function syncItem(it){if(it.lock)return{pending:true};it.lock=1;
 try{
  if(it.blob&&!it.phDone){try{const h={apikey:KEY,'Content-Type':'image/jpeg','x-upsert':'false'};const r=await fetch(URL_+'/storage/v1/object/att-photos/'+it.pn,{method:'POST',headers:h,body:it.blob});
    if(r.ok||r.status===400||r.status===409||r.status===413){if(!r.ok&&r.status===413)it.pn=null;it.phDone=true}else throw new Error('ph'+r.status)}catch(e){throw e}}
  const r=await rpc('att_punch_sync',{p_code:it.code,p_employee:it.emp,p_kind:it.kind,p_at:it.at,p_cid:it.cid,p_lat:it.lat,p_lng:it.lng,p_acc:it.acc,p_photo:it.blob?it.pn:null});
  if(r&&r.ok){try{await OB.del(it.cid)}catch(_){}PEND=PEND.filter(p=>p.cid!==it.cid);return{ok:true,dup:!!r.dup,at:r.at||it.at}}
  if(r&&['emp','code','old','bad'].includes(r.error)){it.st='f';it.err=r.error;try{const c=Object.assign({},it);delete c.lock;await OB.put(c)}catch(_){}return{fail:r.error}}
  return{pending:true}}
 catch(e){return{pending:true}}
 finally{it.lock=0}}
async function flushOut(){if(SYNCING)return;SYNCING=true;try{if(navigator.onLine===false)return;await loadPendQuiet();for(const it of PEND.slice().filter(p=>p.st!=='f').sort((a,b)=>a.at<b.at?-1:1)){const r=await syncItem(it);if(r.pending)break}}finally{SYNCING=false;applyPend();updPend();if(document.getElementById('list'))drawList()}}
async function loadPendQuiet(){try{const a=await OB.all();const lk=new Map(PEND.map(p=>[p.cid,p]));PEND=a.map(x=>lk.get(x.cid)||x)}catch(_){}}
async function submitPunch(o){
 const now=Date.now()+(K.off||0);
 const dupL=PEND.find(p=>p.emp===o.id&&p.kind===o.kind&&p.st!=='f'&&Math.abs(new Date(p.at)-now)<60000);if(dupL)return{ok:true,dup:true};
 const it={cid:newCid(),code:K.code,emp:o.id,name:o.name,kind:o.kind,at:new Date(now).toISOString(),lat:o.loc?o.loc.lat:null,lng:o.loc?o.loc.lng:null,acc:o.loc?o.loc.acc:null,blob:o.blob||null,pn:o.blob?rndName(o.prefix):null,st:'p'};
 let saved=true;try{await OB.put(it)}catch(_){saved=false}
 PEND.push(it);applyPend();updPend();
 const r=await Promise.race([syncItem(it),new Promise(res=>setTimeout(()=>res({pending:true}),7000))]);
 if(r.ok){applyPend();updPend();return{ok:true,dup:r.dup,kind:o.kind,name:o.name,at:r.at}}
 if(r.fail){updPend();return{ok:false,error:r.fail}}
 if(!saved&&navigator.onLine===false){PEND=PEND.filter(p=>p.cid!==it.cid);applyPend();updPend();throw new Error('nostore')}
 return{ok:true,pending:true,kind:o.kind,name:o.name,at:it.at}}
if(!window.__attSync){window.__attSync=1;window.addEventListener('online',()=>{updPend();flushOut()});window.addEventListener('offline',updPend);document.addEventListener('visibilitychange',()=>{if(!document.hidden)flushOut()});setInterval(()=>{if(PEND.length)flushOut()},20000);if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}
async function kiosk(){
 if(clockT){clearInterval(clockT);clockT=null}
 if(!K.code){return linkScreen()}
 const pc=LS.get('att_phb');if(pc&&pc.code===K.code)K.phb=pc.m;
 $app.innerHTML='<div class="top"><div class="brand"><span class="lg">'+LOGO+'</span><div><div class="co">'+CO+'</div><h1 id="bn">'+esc(K.branch||'')+'</h1></div></div></div><div class="wrap" id="kw">'+(K.tab==='rep'?'<div id="list"><div class="empty">جاري التحميل…</div></div></div>'+KTABS()+'<div hidden>':'')+'<div class="clock"><div><span id="dt"></span><div style="font-size:13px;opacity:.8;margin-top:2px">'+esc(K.tab==='out'?'اختار اسمك علشان تسجل انصرافك':'اختار اسمك علشان تسجل')+'</div></div><b id="clk"></b></div><div class="kq"><input id="kq" type="search" autocomplete="off" placeholder="اكتب رقم الموظف أو الاسم" value="'+esc(K.q||'')+'"></div><div id="list"><div class="empty">جاري التحميل…</div></div></div>'+(K.tab==='rep'?'</div>':KTABS());
 const tick=()=>{const c=document.getElementById('clk');if(!c){clearInterval(clockT);return}const tt=tm(new Date().toISOString()).split(' ');c.innerHTML=tt[0]+' <i style="font-size:16px;font-style:normal;opacity:.85">'+(tt[1]||'')+'</i>';document.getElementById('dt').textContent=fDW.format(new Date())};
 tick();clockT=setInterval(tick,15000);kioskMsg();setInterval(kioskMsg,20000);
 {const kq=document.getElementById('kq');if(kq){kq.oninput=()=>{K.q=kq.value;drawList()}}}kBind();
 
 await loadEmps();loadKioskPhotos();if(navigator.permissions&&navigator.permissions.query)navigator.permissions.query({name:'geolocation'}).then(p=>{if(p.state==='granted')LS.set('att_locdone',1);else if(false){const w=document.querySelector('.wrap');if(w&&!document.getElementById('lb')){const d=document.createElement('div');d.id='lb';d.className='info';d.style.cssText='padding:12px 16px;display:flex;gap:10px;align-items:center;justify-content:space-between';d.innerHTML='<span style="font-size:14px;line-height:1.6">'+(p.state==='denied'?'الموقع مقفول لهذا الموقع. فعّله من إعدادات المتصفح علشان يتسجل مكان الحضور.':'الموقع غير مفعّل. فعّله علشان يتسجل مكان الحضور.')+'</span>'+(p.state==='denied'?'':'<button class="btn sm" id="lbb">تفعيل</button>');w.insertBefore(d,w.firstChild.nextSibling);const bb=document.getElementById('lbb');if(bb)bb.onclick=()=>{LS.del('att_locdone');locPrompt()}}}}).catch(()=>{});
}
async function loadEmps(){
 const c=LS.get('att_oc');
 if(c&&c.code===K.code&&c.r&&!K.cshown){K.cshown=1;const stale=c.day!==cairoDay(new Date());K.base=(c.r.employees||[]).map(e=>stale?Object.assign({},e,{last_kind:null,last_at:null}):e);K.branch=c.r.branch.name;const bn=document.getElementById('bn');if(bn)bn.textContent=K.branch;applyPend();drawList();updPend()}
 try{const r=await rpc('att_open',{p_code:K.code});
  if(!r){LS.del('att_code');LS.del('att_oc');K.code=null;toast('كود الفرع لم يعد صالحًا');return linkScreen()}
  K.branch=r.branch.name;LS.set('att_branch',K.branch);const bn=document.getElementById('bn');if(bn)bn.textContent=K.branch;
  if(r.now){const o=new Date(r.now)-Date.now();if(isFinite(o)){K.off=o;LS.set('att_off',o)}}
  try{LS.set('att_oc',{code:K.code,day:cairoDay(new Date()),r:r})}catch(_){}
  K.base=r.employees||[];await loadPendQuiet();applyPend();drawList();updPend();flushOut()}
 catch(e){await loadPendQuiet();applyPend();if(K.base&&K.base.length){drawList();updPend()}else{const l=document.getElementById('list');if(l)l.innerHTML='<div class="empty">لا يوجد اتصال بالإنترنت<br><br><button class="btn sm" id="rt">إعادة المحاولة</button></div>';const b=document.getElementById('rt');if(b)b.onclick=loadEmps}}}
async function loadKioskPhotos(){if(!K.code)return;try{const r=await rpc('att_kiosk_photos',{p_code:K.code});if(r&&r.length!==undefined){const m={};r.forEach(x=>{if(x&&x.b64)m[x.id]=x.b64});K.phb=m;try{LS.set('att_phb',{code:K.code,m:m})}catch(_){}applyPend();drawList()}}catch(_){}}
const ICOUT='<path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M15 12H3"/>',ICPWR='<path d="M18.36 6.64a9 9 0 11-12.73 0M12 2v10"/>';
const KTABS=()=>'<div class="tabs noprint"><div><button data-kt="home" data-t="home" class="'+(K.tab==='home'?'on':'')+'">'+svg(IC.home)+'التسجيل</button><button data-kt="out" data-t="out" class="'+(K.tab==='out'?'on':'')+'">'+svg(ICOUT)+'تسجيل خروج</button><button data-kt="rep" data-t="rep" class="'+(K.tab==='rep'?'on':'')+'">'+svg(IC.rep)+'سجل الفرع</button><button data-kt="exit" data-t="exit">'+svg(ICPWR)+'خروج</button></div></div>';
function kBind(){document.querySelectorAll('.tabs [data-kt]').forEach(b=>b.onclick=()=>{if(b.dataset.kt==='exit')return kioskSettings();if(K.tab===b.dataset.kt)return;K.tab=b.dataset.kt;kiosk()})}
function drawLog(){const l=document.getElementById('list');if(!l)return;
 const E=K.emps;const inN=E.filter(e=>e.last_kind==='in').length,outN=E.filter(e=>e.last_kind==='out').length,noN=E.filter(e=>!e.last_kind).length;
 const card=e=>{const k=e.last_kind;const st=k==='in'?'<span class="pill in">حضر '+tm(e.last_at)+'</span>':k==='out'?'<span class="pill out">انصرف '+tm(e.last_at)+'</span>':'<span class="pill">لم يسجل اليوم</span>';
  return '<button class="gr" data-lg="'+e.id+'">'+avHtml(e,'av '+(k||''))+'<span class="nm">'+esc(e.name)+jobLine(e)+'</span>'+st+'<span class="chev">›</span></button>'};
 l.innerHTML='<div class="hint" style="margin-top:0">'+fDW.format(new Date())+'</div><div class="sum"><div class="big1"><b>'+E.length+'</b><span>قوة الفرع (عدد الموظفين)</span></div><div><b style="color:var(--gr2)">'+inN+'</b><span>حاضرون الآن</span></div><div><b style="color:var(--rd)">'+outN+'</b><span>انصرفوا</span></div><div><b>'+noN+'</b><span>لم يسجلوا اليوم</span></div></div><div class="sectl">سجل اليوم (اضغط على اسمك لملخصك الشهري)</div>'+(E.length?'<div class="grp">'+E.map(card).join('')+'</div>':'<div class="empty">لا يوجد موظفون في هذا الفرع بعد.</div>');
 l.querySelectorAll('[data-lg]').forEach(b=>b.onclick=()=>{const e=K.emps.find(x=>x.id===b.dataset.lg);if(e)mySheet(e)})}
function drawList(){if(K.tab==='rep')return drawLog();const l=document.getElementById('list');if(!l)return;const q=K.q.trim();
 const src=K.tab==='out'?K.emps.filter(e=>e.last_kind==='in'):K.emps;
 const a=src.filter(e=>!q||e.name.includes(q)||String(e.code||'').includes(q));
 if(!K.emps.length){l.innerHTML='<div class="empty">لا يوجد موظفون في هذا الفرع بعد.<br>المدير بيضيفهم من تبويب الموظفين.</div>';return}
 if(!a.length){l.innerHTML='<div class="empty">'+(K.tab==='out'?'لا يوجد حاضرون الآن يحتاجون تسجيل انصراف':'لا توجد نتائج')+'</div>';return}
 l.innerHTML='<div class="grp">'+a.map(e=>{const k=e.last_kind;const s=k==='in'?'<span class="pill in">حضر '+tm(e.last_at)+'</span>':k==='out'?'<span class="pill out">انصرف '+tm(e.last_at)+'</span>':'';
  return '<button class="gr" data-id="'+e.id+'">'+avHtml(e,'av '+(k||''))+'<span class="nm">'+esc(e.name)+jobLine(e)+'</span><span class="chev">›</span></button>'}).join('')+'</div>'; l.querySelectorAll('.gr[data-id]').forEach(b=>b.onclick=()=>empSheet(b.dataset.id,null,{out:K.tab==='out'}));
 drawFoot()}
function drawFoot(){return;const l=document.getElementById('list');if(!l||document.getElementById('vb'))return;const d=document.createElement('div');d.innerHTML='<button class="btn gh" id="vb">موظف من فرع آخر؟ اضغط هنا</button><div class="hint" style="text-align:center">لو انت اتنقلت أو بتشتغل النهاردة في الفرع ده</div>';l.appendChild(d);document.getElementById('vb').onclick=visitorSheet}
function visitorSheet(){sheet('<h3>موظف من فرع آخر</h3><div class="sub">اكتب اسمك (حرفين على الأقل) وهيظهر لك، اختاره وسجل حضورك على تليفون هذا الفرع</div><input id="vq" placeholder="اكتب اسمك" autocomplete="off"><div id="vr" style="margin-top:12px"></div>',(bg,close)=>{let t=null;const q=bg.querySelector('#vq');q.oninput=()=>{clearTimeout(t);t=setTimeout(async()=>{const v=q.value.trim();const o=bg.querySelector('#vr');if(v.length<2){o.innerHTML='';return}try{const r=await rpc('att_find',{p_code:K.code,p_q:v});o.innerHTML=r&&r.length?'<div class="grp">'+r.map(e=>'<button class="gr" data-i="'+e.id+'"><span class="av">'+esc(initial(e.name))+'</span><span class="nm">'+esc(e.name)+'<span style="display:block;font-size:12px;color:var(--mut);font-weight:400">فرع '+esc(e.branch)+'</span></span><span class="chev">›</span></button>').join('')+'</div>':'<div class="empty" style="padding:16px">لا توجد نتائج</div>';o.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{const e=r.find(x=>x.id===b.dataset.i);close();empSheet(e.id,e,{})})}catch(_){o.innerHTML='<div class="empty" style="padding:16px">لا يوجد اتصال</div>'}},300)}})}
function empSheet(id,vis,ver){if(!ver)return;const e=vis||K.emps.find(x=>x.id===id);if(!e)return;const locP=getLoc(8000);
 const lk=e.last_kind;
 const sub=vis?'موظف من فرع '+esc(vis.branch)+' · يسجل من تليفون هذا الفرع':lk==='in'?'آخر تسجيل اليوم: حضور الساعة '+tm(e.last_at):lk==='out'?'آخر تسجيل اليوم: انصراف الساعة '+tm(e.last_at):'لم تسجل اليوم بعد';
 const forceOut=!!ver.out;
 const inFirst=!forceOut&&lk!=='in';
 const bIn='<button class="act '+(inFirst?'in':'sec in')+'" data-k="in">تسجيل حضور'+(inFirst?'<small>وصلت الفرع</small>':'')+'</button>';
 const bOut='<button class="act '+(inFirst?'sec out':'out')+'" data-k="out">تسجيل انصراف'+(inFirst?'':'<small>خلصت شغلك ومروح</small>')+'</button>';
 const btns=forceOut?'<button class="act out" data-k="out">تسجيل انصراف<small>خلصت شغلك ومروح</small></button><button class="btn gh" data-k="in" style="margin-top:4px">تسجيل حضور بدلًا من ذلك</button>':(inFirst?bIn+bOut:bOut+bIn);
 sheet('<div class="bigav">'+esc(initial(e.name))+'</div><h3>'+esc(e.name)+'</h3>'+(e.job?'<div style="margin-bottom:6px">'+jobPill(e.job)+'</div>':'')+'<div class="sub">'+sub+'</div>'+btns+'<button class="btn gh" id="cx" style="margin-top:4px">إلغاء</button>',(bg,close)=>{
  bg.querySelector('#cx').onclick=close;
  bg.querySelectorAll('[data-k]').forEach(b=>b.onclick=async()=>{if(K.busy)return;K.busy=true;const orig=b.innerHTML;b.innerHTML='جاري التسجيل…';bg.querySelectorAll('button').forEach(x=>x.disabled=true);
   try{const loc=await locP;const pb=ver.blob||await quietPhoto();const r=await submitPunch({id:id,name:e.name,kind:b.dataset.k,loc:loc,blob:pb,prefix:'m'});
    if(r&&r.ok&&r.dup){toast('تم تسجيل نفس العملية قبل أقل من دقيقة');close()}
    else if(r&&r.ok){close();if(navigator.vibrate)navigator.vibrate(40);done(r,loc)}
    else{toast('تعذر التسجيل، حدّث الصفحة وحاول مرة أخرى');close();loadEmps()}}
   catch(_){toast('تعذر حفظ التسجيل على التليفون. حاول مرة أخرى');b.innerHTML=orig;bg.querySelectorAll('button').forEach(x=>x.disabled=false)}
   K.busy=false})})}
function done(r,loc){const i=r.kind==='in';const col=i?'var(--gr)':'var(--rd)';const d=document.createElement('div');d.className='done';
 d.innerHTML='<div class="ck" style="background:'+col+'"><svg viewBox="0 0 52 52" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 27l8 8 16-17"/></svg></div><h2>تم تسجيل '+(i?'الحضور':'الانصراف')+'</h2><div class="nmx">'+esc(r.name)+'</div><div class="tm">'+tm(r.at)+'</div><div class="mt">'+esc(K.branch||'')+' · '+fDW.format(new Date(r.at))+'</div><div class="mt" style="margin-top:6px;color:'+(loc?'var(--gr2)':'var(--rd)')+'">'+(loc?'تم تسجيل الموقع':'تم التسجيل بدون موقع (فعّل الموقع من إعدادات المتصفح)')+'</div>'+(r.pending?'<div class="mt" style="margin-top:6px;color:#b45f00">اتحفظ على التليفون وهيترفع لما النت يرجع</div>':'')+'<div class="bar"><i></i></div>';
 document.body.appendChild(d);let gone=false;const go=()=>{if(gone)return;gone=true;d.remove();loadEmps()};d.onclick=go;setTimeout(go,3500)}
function mySheet(e){
 const t=today();let ym=t.slice(0,7);
 const bg=sheet('');
 const draw=async()=>{const [y,m]=ym.split('-').map(Number);const last=new Date(Date.UTC(y,m,0)).getUTCDate();
  bg.querySelector('.sheet').innerHTML='<div class="empty">جاري التحميل…</div>';
  let r=null;try{r=await rpc('att_my_month',{p_code:K.code,p_employee:e.id,p_month:ym})}catch(_){}
  if(!r){bg.querySelector('.sheet').innerHTML='<div class="empty">تعذر التحميل. تأكد من الاتصال بالإنترنت.</div><button class="btn gh" id="cl" style="margin-top:6px">إغلاق</button>';bg.querySelector('#cl').onclick=bg.close;return}
  const rows=r.days||[];const reqH=+r.req||0;const LV=new Map((r.leaves||[]).map(x=>[x.day,x.kind||'leave']));
  const by={};rows.forEach(p=>{(by[p.day]=by[p.day]||[]).push(p)});
  let days=0,tot=0,inc=0,lvn=0,abn=0,lateM=0,lateN=0;const cells=[];
  const first=new Date(Date.UTC(y,m-1,1)).getUTCDay();for(let i=0;i<first;i++)cells.push('<i></i>');
  for(let d=1;d<=last;d++){const ds=ym+'-'+String(d).padStart(2,'0');const ps=(by[ds]||[]).slice().sort((a,b)=>a.at<b.at?-1:1);let cls='',ic='';
   if(ps.length){{const fi=ps.find(p=>p.kind==='in');const L=fi?lateOf(r.start,r.grace,fi.at):0;if(L){lateM+=L;lateN++}}let open=null,h=0,pairs=0;ps.forEach(p=>{if(p.kind==='in')open=p;else if(open){h+=(new Date(p.at)-new Date(open.at))/36e5;pairs++;open=null}});
    if(pairs&&!open){cls='ok';ic='✓';days++;tot+=h}else{cls='warn';ic='!';inc++}}
   else if(LV.get(ds)==='leave'){cls='lv';ic='إ';lvn++}else if(LV.get(ds)==='absent'){cls='ab';ic='غ';abn++}else if(ds<t){cls='no';ic='–'}
   cells.push('<b class="cd '+cls+(ds===t?' td':'')+'" data-day="'+ds+'"><span>'+d+'</span><em>'+ic+'</em></b>')}
  const reqT=reqH*(days+abn),diff=tot-reqT;
  const mn=new Intl.DateTimeFormat('ar-EG',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(y,m-1,1)));
  bg.querySelector('.sheet').innerHTML='<h3>'+esc(e.name)+'</h3>'+(e.job?'<div style="margin-bottom:6px;text-align:center">'+jobPill(e.job)+'</div>':'')+'<div class="sub">ملخصي الشهري · المطلوب اليومي '+hm(reqH)+' ساعة</div><div class="mnav"><button class="ico" id="pv">›</button><b>'+mn+'</b><button class="ico" id="nx">‹</button></div><div class="stats" style="grid-template-columns:repeat(2,1fr)"><div class="st b"><b>'+hm(tot)+'</b><span>ساعاتي</span></div><div class="st p" style="background:#f3e8fd;color:#8a3fc0"><b>'+hm(reqT)+'</b><span>المطلوب ('+(days+abn)+' يوم × '+hm(reqH)+')</span></div><div class="st g"><b>'+days+'</b><span>أيام كاملة</span></div><div class="st '+(diff<0?'o':'g')+'"><b>'+((days+abn)?sg(diff):'—')+'</b><span>الفرق</span></div></div>'+(lateM?'<div class="hint" style="text-align:center;color:#d9730d;font-weight:600">تأخير: '+lateM+' دقيقة في '+lateN+' يوم</div>':'')+(inc?'<div class="hint" style="text-align:center">في '+inc+' يوم تسجيل ناقص (حضور من غير انصراف أو العكس) ومش بيتحسب في الفرق</div>':'')+'<div class="cal"><span>ح</span><span>ن</span><span>ث</span><span>ر</span><span>خ</span><span>ج</span><span>س</span>'+cells.join('')+'</div><div class="hint">✓ يوم كامل · ! تسجيل ناقص · إ إجازة (خارج المطلوب) · غ غياب (بيتحسب ناقص) · – بدون تسجيل'+(lvn?' · إجازات: '+lvn:'')+(abn?' · غياب: '+abn:'')+'<br>الفرق = ساعات الأيام الكاملة ناقص المطلوب عنها، بالسالب أو الموجب</div><button class="btn" id="lq" style="background:#8a3fc0;margin-top:6px">طلب إجازة</button><button class="btn gh" id="cl" style="margin-top:8px">إغلاق</button>';
  bg.querySelector('#cl').onclick=bg.close;bg.querySelector('#lq').onclick=()=>{bg.close();leaveReq(e.id)};
  const sh=n=>{const dt=new Date(Date.UTC(y,m-1+n,1));ym=dt.toISOString().slice(0,7);draw()};bg.querySelector('#pv').onclick=()=>sh(-1);bg.querySelector('#nx').onclick=()=>sh(1)};
 draw()}
function locPrompt(){if(LS.get('att_locdone'))return;sheet('<div class="bigav" style="background:var(--blsoft)">'+'<svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="#007aff" stroke-width="2" stroke-linecap="round"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>'+'</div><h3>تفعيل الموقع</h3><div class="sub" style="line-height:1.8">التطبيق بيسجل مكان التليفون وقت الحضور والانصراف علشان يتأكد إنك في الفرع.<br>بعد ما تضغط الزرار، المتصفح هيسألك. اختار <b>"سماح"</b> (Allow).</div><button class="btn" id="lp">تفعيل الموقع</button><div class="err" id="le"></div><div style="text-align:center"><button class="lnk" id="ls">لاحقًا</button></div>',(bg,close)=>{bg.querySelector('#ls').onclick=close;bg.querySelector('#lp').onclick=async()=>{const p=await getLoc(12000);if(p){LS.set('att_locdone',1);close();toast('تم تفعيل الموقع')}else bg.querySelector('#le').textContent='لم يتم السماح بالموقع. افتح إعدادات الموقع للمتصفح واختار سماح لهذا الموقع ثم حاول مرة أخرى.'}})}
async function linkFromUrl(){const m=location.search.match(/[?&]c=([0-9٠-٩]{8})/);if(!m)return;const v=m[1].replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));try{history.replaceState(null,'',location.pathname+location.hash)}catch(_){}if(v===K.code)return;try{const r=await rpc('att_open',{p_code:v});if(!r)return;LS.del('att_oc');K.code=v;K.branch=r.branch.name;LS.set('att_code',v);LS.set('att_branch',K.branch)}catch(_){}}
function linkScreen(){
 $app.innerHTML='<div class="wrap"><div class="hero"><div class="logo"><img src="logo.jpg" alt=""></div><h2>'+CO+'</h2><p>'+NAME+'</p></div><div class="info"><h4>ربط تليفون الفرع</h4><p class="hint" style="margin:4px 0 10px">اكتب كود الفرع (٨ أرقام). المدير هيعطيك الكود، وبتكتبه مرة واحدة بس على التليفون ده، وبعدها التليفون يفتح على أسماء موظفين فرعك على طول.</p></div><label>كود الفرع</label><input id="cd" inputmode="numeric" autocomplete="off" placeholder="٨ أرقام" style="text-align:center;font-size:24px;letter-spacing:4px"><div class="err" id="er"></div><div style="height:6px"></div><button class="btn" id="go">ربط التليفون بالفرع</button><div style="text-align:center;margin-top:14px"><a class="lnk" href="#/m">دخول المدير</a></div></div>';
 const go=async()=>{const v=document.getElementById('cd').value.replace(/[^0-9٠-٩]/g,'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));const er=document.getElementById('er');
  if(v.length!==8){er.textContent='الكود لازم يكون ٨ أرقام';return}
  try{const r=await rpc('att_open',{p_code:v});if(!r){er.textContent='الكود غير صحيح';return}K.code=v;K.tab='home';K.branch=r.branch.name;LS.set('att_code',v);LS.set('att_branch',K.branch);kiosk();setTimeout(locPrompt,400)}catch(_){er.textContent='لا يوجد اتصال بالإنترنت'}};
 document.getElementById('go').onclick=go;document.getElementById('cd').onkeydown=e=>{if(e.key==='Enter')go()}}
function kioskSettings(){sheet('<h3>إعدادات الجهاز</h3><div class="sub">هذا التليفون مربوط بفرع '+esc(K.branch)+'</div><label>لفك الربط اكتب كود الفرع</label><input id="uc" inputmode="numeric" style="text-align:center;letter-spacing:3px;font-size:20px"><div class="err" id="ue"></div><button class="btn rd" id="ub">فك ربط التليفون</button><div style="height:8px"></div><button class="btn gh" id="ui">تثبيت التطبيق على التليفون</button><div style="text-align:center;margin-top:8px"><a class="lnk" href="#/m">دخول المدير</a></div>',(bg,close)=>{
 bg.querySelector('#ui').onclick=()=>{close();doInstall()};bg.querySelector('#ub').onclick=()=>{if(bg.querySelector('#uc').value.trim()===K.code){LS.del('att_code');LS.del('att_branch');K.code=null;close();kiosk()}else bg.querySelector('#ue').textContent='الكود غير صحيح'}})}
/* ======================= MANAGER ======================= */
let M={tab:'home',branches:[],emps:[],rp:{from:null,to:null,branch:'',q:'t'},rows:[],punches:[],eb:''};
const IC={sum:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',home:'<path d="M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z"/>',rep:'<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 8h8M8 12h8M8 16h5"/>',emp:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 5.5a3 3 0 010 5.6M18 14.5c2 .7 3 2.6 3 5.5"/>',set:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',br:'<path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',cls:'<path d="M20 6L9 17l-5-5"/>'};
const svg=p=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>';
const fCM=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',hour:'2-digit',minute:'2-digit',hour12:false});
function lateOf(st,gr,iso){if(!st||!iso)return 0;const a=String(st).split(':');const sm=(+a[0])*60+(+a[1]||0);const b=fCM.format(new Date(iso)).split(':');const im=(+b[0]%24)*60+(+b[1]);const d=im-sm;return d>(+gr||0)?d:0}
const hm=h=>{if(h==null)return'—';const m=Math.round(Math.abs(h)*60);return Math.floor(m/60)+':'+String(m%60).padStart(2,'0')};
const sg=h=>(h<0?'-':'+')+hm(h);
let ROLE=null,MGR=null;const RO=()=>ROLE==='accounts'||ROLE==='cameras';const CAM=()=>ROLE==='cameras';
async function manager(){
 if(clockT){clearInterval(clockT);clockT=null}
 if(!AUTH){return mLogin()}
 try{await ensureTok();MGR=await rpc('att_my_mgr',{},true);ROLE=MGR&&MGR.role;if(typeof ROLE!=='string')ROLE=null;const ok=!!ROLE;if(!ok){return mLogin('هذا الحساب غير مصرح له بدخول المدير',true)}}
 catch(e){if(e.status===401||e.status===400){AUTH=null;LS.del('att_auth');return mLogin()}$app.innerHTML='<div class="wrap"><div class="empty">لا يوجد اتصال بالإنترنت<br><br><button class="btn sm" onclick="location.reload()">إعادة المحاولة</button></div></div>';return}
 if(!M.rp.from){M.rp.from=M.rp.to=today()}
 await loadBase();mShell();pruneOld()}
function mLogin(msg,bad){
 if(bad){AUTH=null;LS.del('att_auth')}
 $app.innerHTML='<div class="wrap"><div class="hero"><div class="logo"><img src="logo.jpg" alt=""></div><h2>'+CO+'</h2><p>دخول المدير</p></div><label>البريد الإلكتروني</label><input id="em" type="email" autocomplete="username" style="direction:ltr;text-align:left"><label>كلمة المرور</label><input id="pw" type="password" autocomplete="current-password" style="direction:ltr;text-align:left"><div class="err" id="er">'+esc(msg||'')+'</div><div style="height:6px"></div><button class="btn" id="go">دخول</button><div style="text-align:center;margin-top:14px"><a class="lnk" href="#/">رجوع لشاشة الفرع</a></div></div>';
 const go=async()=>{const er=document.getElementById('er');er.textContent='';const b=document.getElementById('go');b.disabled=true;
  try{const j=await api('/auth/v1/token?grant_type=password',{method:'POST',body:{email:document.getElementById('em').value.trim(),password:document.getElementById('pw').value}});saveAuth(j);manager()}
  catch(e){er.textContent=e.status===400?'البريد أو كلمة المرور غير صحيحة':'تعذر الدخول، تأكد من الاتصال';b.disabled=false}};
 document.getElementById('go').onclick=go;document.getElementById('pw').onkeydown=e=>{if(e.key==='Enter')go()}}
async function loadBase(){const [b,e,lv]=await Promise.all([api('/rest/v1/att_branches?select=id,name,sort,lat,lng,radius_m&order=sort',{auth:true}),api('/rest/v1/att_employees?select=*&order=name',{auth:true}),api('/rest/v1/att_leaves?select=employee_id,day,kind&limit=20000',{auth:true}).catch(()=>[])]);M.lv=new Map((lv||[]).map(x=>[x.day+'|'+x.employee_id,x.kind||'leave']));M.branches=b;M.all=e;M.emps=e.filter(x=>x.att!==false);if(!M.eb&&b.length)M.eb=String(b[0].id);await signPhotos(e.map(x=>x.photo))}
const bName=id=>(M.branches.find(b=>b.id===id)||{}).name||'';
function mShell(){
 bellStart();const T=ROLE==='area'?[['home','الرئيسية']]:(RO()?(CAM()?[['home','الرئيسية'],['sum','الملخص'],['emp','الموظفين'],['cls','التعديلات']]:[['home','الرئيسية'],['sum','الملخص'],['emp','الموظفين']]):[['home','الرئيسية'],['sum','الملخص'],['ros','الموظفون'],['set','الإعدادات']]);if(M.tab==='rep')M.tab='home';if((RO()||ROLE==='area')&&(M.tab==='br'||M.tab==='usr'||M.tab==='set'))M.tab='home';if(ROLE==='area'&&M.tab!=='home')M.tab='home';const hl=(!RO()&&['emp','br','usr'].includes(M.tab))?'set':M.tab;
 $app.innerHTML='<div class="top"><div class="brand"><span class="lg">'+LOGO+'</span><div><div class="co">'+CO+'</div><h1 id="ttl"></h1></div></div></div><div class="wrap" id="body"></div><div class="tabs noprint"><div>'+T.map(t=>'<button data-t="'+t[0]+'" class="'+(hl===t[0]?'on':'')+'">'+svg(IC[t[0]])+t[1]+'</button>').join('')+'</div></div>';
 document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{M.tab=b.dataset.t;mShell()});
  document.getElementById('ttl').textContent={home:'الرئيسية',rep:'حضور وانصراف',ros:'الموظفون',emp:'الموظفين',sum:'ملخص الساعات',br:'الفروع',usr:'المستخدمون والصلاحيات',set:'الإعدادات',cls:'تعديل التسجيلات'}[M.tab];
 ({home:homeView,rep:repView,sum:sumView,emp:empView,ros:rosterView,br:brView,usr:usrView,set:setView,cls:clsView})[M.tab]();if(!RO()&&['emp','br','usr'].includes(M.tab)){const bb=document.createElement('button');bb.className='btn sm gh';bb.style.marginBottom='12px';bb.textContent='‹ رجوع للإعدادات';bb.onclick=()=>{M.tab='set';mShell()};const bd=document.getElementById('body');bd.insertBefore(bb,bd.firstChild)}if(M.tab==='home')addInstallBanner()}
function setView(){const body=document.getElementById('body');const em=(AUTH&&AUTH.email)||'';
 const ADD=RO()?'':'<div class="sectl">إضافات (للمالك فقط)</div><div class="grp"><button class="gr" data-go="usr"><span class="av" style="background:var(--pusoft);color:#8a3fc0">👤</span><span class="nm">المستخدمون والصلاحيات<span style="display:block;font-size:12px;color:var(--mut);font-weight:400">مالك أو حسابات (عرض فقط)</span></span><span class="chev">›</span></button><button class="gr" data-go="br"><span class="av" style="background:var(--tlsoft);color:#16808f">📍</span><span class="nm">الفروع<span style="display:block;font-size:12px;color:var(--mut);font-weight:400">أكواد الفروع وموقع كل فرع</span></span><span class="chev">›</span></button><button class="gr" data-go="emp"><span class="av" style="background:var(--orsoft);color:#c25e00">👥</span><span class="nm">الموظفين<span style="display:block;font-size:12px;color:var(--mut);font-weight:400">إضافة وتعديل ونقل</span></span><span class="chev">›</span></button></div>';
 let _th='light';try{_th=JSON.parse(localStorage.getItem('att_theme')||'"auto"')}catch(_){}
 const THEME='<div class="sectl">المظهر</div><div class="grp" style="padding:12px 14px"><div class="seg" style="margin:0;width:100%">'+[['light','فاتح'],['dark','غامق'],['auto','تلقائي']].map(o=>'<button data-th="'+o[0]+'" class="'+(_th===o[0]?'on':'')+'">'+o[1]+'</button>').join('')+'</div></div>';
 body.innerHTML=ADD+THEME+'<div class="sectl">التطبيق</div><div class="grp"><button class="gr" id="s1"><span class="av" style="background:var(--blsoft)">⬇</span><span class="nm">تثبيت التطبيق على التليفون<span style="display:block;font-size:12px;color:var(--mut);font-weight:400">'+(isStandalone()?'مثبّت بالفعل ✓':'يظهر على الشاشة الرئيسية')+'</span></span><span class="chev">›</span></button></div><div class="sectl">الحساب</div><div class="grp"><div class="gr" style="cursor:default"><span class="nm" style="font-size:15px">مسجّل الدخول كـ<span style="display:block;font-size:13px;color:var(--mut);font-weight:400;direction:ltr;text-align:right">'+esc(em)+'</span></span><span class="pill '+(RO()?'':'in')+'">'+(RO()?'حسابات · عرض فقط':'مالك')+'</span></div></div><div style="height:14px"></div><button class="btn rd" id="s3">تسجيل الخروج</button><div class="hint" style="text-align:center">صناع السعادة · الإصدار '+APPV+'</div>';
 body.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{M.tab=b.dataset.go;mShell()});
 document.getElementById('s1').onclick=doInstall;
 body.querySelectorAll('[data-th]').forEach(b=>b.onclick=()=>{localStorage.setItem('att_theme',JSON.stringify(b.dataset.th));applyTheme();setView()});
 document.getElementById('s3').onclick=async()=>{if(await confirmBox('تسجيل الخروج من حساب المدير؟','خروج')){AUTH=null;LS.del('att_auth');manager()}}}

/* ---- cameras: day close ---- */
let CLS={br:null,day:null,data:null};
const hmC=iso=>{if(!iso)return'—';return new Intl.DateTimeFormat('en-GB',{timeZone:TZ,hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(iso))};
function clsBranches(){const b=(MGR&&Array.isArray(MGR.branch_ids))?MGR.branch_ids.map(Number):[];return b.length?M.branches.filter(x=>b.indexOf(x.id)>=0):M.branches}
const clsDayTxt=d=>fDW.format(new Date(d+'T12:00:00'));
async function clsView(){
 const body=document.getElementById('body');if(!CLS.day)CLS.day=today();
 const brs=clsBranches();if(!CLS.br&&brs.length)CLS.br=brs[0].id;
 if(!CLS.br){body.innerHTML='<div class="empty">مفيش فرع مربوط بحسابك</div>';return}
 body.innerHTML='<div class="empty">جاري التحميل…</div>';
 let d;try{d=await rpc('att_day_punches',{p_branch:CLS.br,p_day:CLS.day},true)}catch(_){body.innerHTML='<div class="empty">تعذر تحميل البيانات</div>';return}
 if(!d)d={};CLS.data=d;
 const rows=(d.punches||[]).map(e=>{
  const fx=+e.fixes||0;
  const ed=k=>{const pid=k==='in'?e.in_id:e.out_id;return pid?'<button class="ico" data-ed="'+k+'" data-eid="'+e.id+'">✎</button>':''};
  return '<div class="gr" style="cursor:default"><span class="av">'+esc(initial(e.name))+'</span><span class="nm">'+esc(e.name)+(fx?' <i style="font-style:normal;font-size:11px;color:#b26b00">معدل</i>':'')+'<span style="display:block;font-size:12px;color:var(--mut)">حضور '+hmC(e.in_at)+' · انصراف '+hmC(e.out_at)+'</span></span><span style="display:flex;gap:4px">'+ed('in')+ed('out')+'</span></div>'}).join('');
 const fxRows=(d.fixes||[]).map(f=>'<div class="gr" style="cursor:default"><span class="av" style="background:#fff3e0">✎</span><span class="nm">'+esc(f.employee_name)+'<span style="display:block;font-size:12px;color:var(--mut)">'+(f.old_kind==='in'?'حضور':'انصراف')+' '+hmC(f.old_at)+' ← '+(f.new_kind==='in'?'حضور':'انصراف')+' '+hmC(f.new_at)+'</span></span><span style="font-size:11px;color:var(--mut);text-align:left">'+esc(f.by_email||'')+'<br>'+tm(f.created_at)+'</span></div>').join('');
 const sel=brs.length>1?'<label>الفرع</label><select id="cbs">'+brs.map(b=>'<option value="'+b.id+'"'+(b.id===CLS.br?' selected':'')+'>'+esc(b.name)+'</option>').join('')+'</select>':'';
 const banner='<div class="info" style="padding:12px 16px;font-size:13px;line-height:1.7">راجع تسجيلات اليوم على الكاميرات وصحّح أي وقت غلط. كل تعديل بيتسجل باسمك ووقته، والوقت الأصلي بيفضل محفوظ.</div>';
 const mrows=(d.punches||[]).filter(e=>!e.in_at);
 const missBlock=mrows.length?'<div class="sectl">مسجلوش النهارده ('+mrows.length+')</div><div class="grp">'+mrows.map(e=>'<div class="gr" style="cursor:default"><span class="av" style="background:#ffe7e5;color:#c0281d">'+esc(initial(e.name))+'</span><span class="nm">'+esc(e.name)+'<span style="display:block;font-size:12px;color:var(--mut)">لسه ماسجلش</span></span></div>').join('')+'</div><button class="btn" id="crm">ابعت تذكير لشاشة الفرع</button>'+(CLS.rem?'<div class="hint" style="text-align:center">اتبعت الساعة '+tm(CLS.rem.at)+' لـ '+CLS.rem.n+' موظف</div>':''):'';

 body.innerHTML=sel+'<div style="display:flex;align-items:center;justify-content:space-between;margin:12px 0 10px"><button class="ico" id="cpv">›</button><b style="font-size:15px">'+clsDayTxt(CLS.day)+'</b><button class="ico" id="cnx">‹</button></div>'+banner+
  '<div class="sectl">تسجيلات اليوم</div><div class="grp">'+(rows||'<div class="empty">مفيش موظفين في الفرع</div>')+'</div>'+
  (fxRows?'<div class="sectl">التعديلات</div><div class="grp">'+fxRows+'</div>':'')+missBlock;
 const sh=n=>{const dt=new Date(CLS.day+'T12:00:00');dt.setDate(dt.getDate()+n);CLS.day=cairoDay(dt);clsView()};
 body.querySelector('#cpv').onclick=()=>sh(-1);body.querySelector('#cnx').onclick=()=>sh(1);
 const s2=body.querySelector('#cbs');if(s2)s2.onchange=()=>{CLS.br=+s2.value;clsView()};
 body.querySelectorAll('[data-ed]').forEach(b=>b.onclick=()=>clsEdit(b.dataset.eid,b.dataset.ed));
 const crm=body.querySelector('#crm');if(crm)crm.onclick=async()=>{const names=mrows.map(e=>e.name);try{const r=await rpc('att_cam_send_reminder',{p_branch:CLS.br,p_names:names.join('، ')},true);if(!r||!r.ok){toast('تعذر الإرسال');return}CLS.rem={at:new Date().toISOString(),n:names.length};toast('اتبعت لشاشة الفرع');clsView()}catch(_){toast('تعذر الإرسال')}};

}
function clsEdit(eid,kind){
 const e=((CLS.data&&CLS.data.punches)||[]).find(x=>x.id===eid);if(!e)return;
 const pid=kind==='in'?e.in_id:e.out_id;if(!pid)return;
 const cur=hmC(kind==='in'?e.in_at:e.out_at);
 sheet('<h3>تعديل وقت '+(kind==='in'?'الحضور':'الانصراف')+'</h3><div class="sub">'+esc(e.name)+' · '+clsDayTxt(CLS.day)+'</div><label>الوقت الصحيح</label><input id="ct" type="time" value="'+cur+'"><div class="err" id="ce"></div><button class="btn" id="cs">حفظ التعديل</button><button class="btn gh" id="cc2" style="margin-top:8px">إلغاء</button>',(bg,close)=>{
  bg.querySelector('#cc2').onclick=close;
  bg.querySelector('#cs').onclick=async()=>{const t=bg.querySelector('#ct').value,er=bg.querySelector('#ce');if(!/^[0-9]{1,2}:[0-9]{2}$/.test(t)){er.textContent='اكتب الوقت صح';return}const b=bg.querySelector('#cs');b.disabled=true;
   try{await rpc('att_cam_fix_punch',{p_punch:pid,p_day:CLS.day,p_time:t,p_kind:kind},true);close();toast('تم حفظ التعديل');clsView()}catch(_){er.textContent='تعذر الحفظ';b.disabled=false}};
 });
}


/* ---- punch bell (cameras) ---- */
let BELL={ids:null,t:null};
function bellStart(){if(!CAM())return;if(BELL.t)return;
 const run=async()=>{try{const p=await rpc('att_report',{p_from:today(),p_to:today(),p_branch:null},true)||[];
  const ids=new Set(p.map(x=>x.id));
  if(BELL.ids){p.filter(x=>!BELL.ids.has(x.id)).sort((a,b)=>a.at<b.at?1:-1).slice(0,3).forEach(bellShow)}
  BELL.ids=ids}catch(_){}};
 run();BELL.t=setInterval(run,12000)}
function bellShow(x){const k=x.kind==='in'?'حضور':'انصراف';const bn=bName(x.branch_id);const msg=x.employee_name+' سجل '+k+(bn?' · فرع '+bn:'')+' · '+tm(x.at);
 bellSound();bellBanner(msg)}
function bellSound(){try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;const a=new AC();
 const o=a.createOscillator(),g=a.createGain();o.connect(g);g.connect(a.destination);o.type='sine';o.frequency.value=880;
 g.gain.setValueAtTime(0.0001,a.currentTime);g.gain.exponentialRampToValueAtTime(0.3,a.currentTime+0.02);g.gain.exponentialRampToValueAtTime(0.0001,a.currentTime+0.5);
 o.start();o.stop(a.currentTime+0.55);setTimeout(()=>{try{a.close()}catch(_){}},800)}catch(_){}}
function bellBanner(msg){const d=document.createElement('div');d.textContent=msg;
 d.style.cssText='position:fixed;top:0;left:0;right:0;z-index:9999;background:#0a84ff;color:#fff;padding:16px 18px;font:inherit;font-size:16px;font-weight:700;text-align:center;box-shadow:0 8px 24px rgba(0,0,0,.2)';
 document.body.appendChild(d);setTimeout(()=>d.remove(),7000)}

/* ---- kiosk reminder banner ---- */
async function kioskMsg(){if(!K.code)return;
 try{const r=await rpc('att_kiosk_alert',{p_code:K.code});if(!r||!r.ok||!r.msg)return;
  const m=r.msg;const key='att_msg_'+K.code;const seen=+LS.get(key)||0;if(+m.id<=seen)return;
  const w=document.getElementById('kw');if(!w)return;let d=document.getElementById('kmb');
  if(!d){d=document.createElement('div');d.id='kmb';w.insertBefore(d,w.firstChild)}
  d.style.cssText='background:#ffe7e5;color:#c0281d;border-radius:16px;padding:14px 16px;margin-bottom:10px;font-size:15px;line-height:1.8;font-weight:600';
  d.innerHTML='<div>مطلوب منك تسجل حضورك:</div><div style="font-size:17px;margin-top:4px">'+esc(m.names||'')+'</div><div style="font-size:12px;font-weight:400;margin-top:6px;opacity:.75">من '+esc(m.by||'')+' · '+tm(m.at)+'</div><button class="btn sm gh" id="kmx" style="margin-top:8px;background:#fff">تم، شفت الرسالة</button>';
  const b=document.getElementById('kmx');if(b)b.onclick=()=>{LS.set(key,m.id);d.remove()}
 }catch(_){}}
/* ---- home ---- */
async function homeView(){
 const body=document.getElementById('body');body.innerHTML='<div class="empty">جاري التحميل…</div>';
 let p;try{p=await rpc('att_report',{p_from:today(),p_to:today(),p_branch:null},true)||[]}catch(_){body.innerHTML='<div class="empty">تعذر تحميل البيانات</div>';return}
 const act=M.emps.filter(e=>e.active),last=new Map(),seen=new Set();
 p.forEach(x=>{last.set(x.employee_id,x.kind);if(x.kind==='in')seen.add(x.employee_id)});
 const nowIn=e=>last.get(e.id)==='in',did=e=>seen.has(e.id);
 const tot=act.length,now=act.filter(nowIn).length,day=act.filter(did).length;
 body.innerHTML='<div class="hint" style="margin-top:0">'+fDW.format(new Date())+'</div><div class="sum"><div class="big1"><b>'+tot+'</b><span>قوة الشركة (عدد الموظفين)</span></div><div><b style="color:var(--gr2)">'+now+'</b><span>حاضرون الآن</span></div><div><b>'+day+'</b><span>حضروا اليوم</span></div><div><b style="color:var(--rd)">'+(tot-day)+'</b><span>لم يسجلوا اليوم</span></div></div><div class="sectl">الفروع (اضغط على الفرع لتفاصيل اليوم)</div><div class="grp">'+M.branches.map(b=>{const be=act.filter(e=>e.branch_id===b.id);const n=be.filter(nowIn).length,d=be.filter(did).length;return '<button class="gr" data-b="'+b.id+'"><span class="nm">'+esc(b.name)+'<span style="display:block;font-size:12px;color:var(--mut);font-weight:400">قوة الفرع '+be.length+'</span></span><span class="pill in">الآن '+n+'</span><span class="pill">اليوم '+d+'</span>'+'<span class="chev">›</span></button>'}).join('')+'</div>';
 body.querySelectorAll('[data-b]').forEach(x=>x.onclick=()=>{const b=x.dataset.b;smQ('t');M.sm.branch=b;M.sm.emp='';M.tab='sum';mShell()});if(ROLE==='branches'||ROLE==='area')reqBanner(body)}
async function reqBanner(body){let q=[];try{q=await api('/rest/v1/att_leave_requests?select=id,employee_id,day,status,br_ok,ar_ok,created_at&order=created_at.desc&limit=40',{auth:true})||[]}catch(_){return}
 if(ROLE==='area'&&MGR&&MGR.branch_ids)q=q.filter(x=>{const e=M.all.find(z=>z.id===x.employee_id);return e&&MGR.branch_ids.includes(e.branch_id)});
 const pend=q.filter(x=>x.status==='pending');
 const d=document.createElement('button');
 if(pend.length){d.style.cssText='display:flex;align-items:center;justify-content:space-between;width:100%;border:0;border-radius:18px;padding:16px 18px;margin-bottom:14px;background:#fff0dc;color:#d9730d;font:inherit;font-size:17px;font-weight:700;cursor:pointer';
  d.innerHTML='<span>طلبات إجازة جديدة</span><span style="background:#ff9500;color:#fff;border-radius:999px;min-width:30px;padding:2px 10px;text-align:center">'+pend.length+'</span>'}
 else{d.style.cssText='display:flex;align-items:center;width:100%;border:0;border-radius:14px;padding:14px 16px;margin-bottom:14px;background:var(--card);color:var(--tx);font:inherit;font-size:16px;font-weight:500;cursor:pointer;text-align:right';
  d.innerHTML='<span style="flex:1">طلبات الإجازة</span><span class="pill">مفيش طلبات جديدة</span><span class="chev" style="color:#c7c7cc;font-size:20px;transform:scaleX(-1)">›</span>'}
 body.insertBefore(d,body.querySelector('.grp')||null);d.onclick=()=>reqSheet(q)}
function reqSheet(q){const fd=d=>new Intl.DateTimeFormat('ar-EG',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'));
 const stx={pending:['بانتظار الموافقة','#d9730d'],approved:['اتوافق عليها','#1f9d4a'],rejected:['اترفضت','#d93025']};
 let bg;const draw=()=>{const pend=q.map((x,i)=>({x,i})).filter(o=>o.x.status==='pending'),hist=q.filter(x=>x.status!=='pending');
  const prow=o=>{const x=o.x,i=o.i;const e=M.all.find(z=>z.id===x.employee_id)||{name:'موظف',branch_id:0};return '<div class="gr" style="cursor:default;flex-wrap:wrap;gap:8px"><span class="nm">'+esc(e.name)+'<small style="display:block;font-size:13px;color:var(--mut);font-weight:400">'+esc(bName(e.branch_id))+' · '+fd(x.day)+(x.br_ok?' · مدير الفروع ✓':'')+(x.ar_ok?' · مدير المنطقة ✓':'')+'</small></span>'+(RO()?'':'<button class="btn sm" data-ok="'+i+'" style="background:#1f9d4a;width:auto">موافقة</button><button class="btn sm rd" data-no="'+i+'" style="width:auto">رفض</button>')+'</div>'};
  const hrow=x=>{const e=M.all.find(z=>z.id===x.employee_id)||{name:'موظف',branch_id:0};const st=stx[x.status]||[x.status,'#8e8e93'];return '<div class="gr" style="cursor:default;min-height:48px;font-size:14px"><span class="nm" style="font-size:15px">'+esc(e.name)+'<small style="display:block;font-size:13px;color:var(--mut);font-weight:400">'+esc(bName(e.branch_id))+' · '+fd(x.day)+'</small></span><span class="pill" style="color:'+st[1]+'">'+st[0]+'</span></div>'};
  bg.querySelector('.sheet').innerHTML='<h3>طلبات الإجازة</h3><div class="sub">'+(RO()?'عرض فقط':'وافق أو ارفض كل طلب')+'</div>'+(pend.length?'<div class="grp">'+pend.map(prow).join('')+'</div>':'<div class="empty" style="padding:18px">مفيش طلبات جديدة</div>')+(hist.length?'<div class="sectl">الطلبات السابقة</div><div class="grp">'+hist.map(hrow).join('')+'</div>':'')+'<div class="err" id="er"></div><button class="btn gh" id="rc" style="margin-top:8px">إغلاق</button>';
  bg.querySelector('#rc').onclick=()=>{bg.close();homeView()};
  const act=async(i,ok)=>{const x=q[i];try{const r=await rpc('att_decide_leave',{p_id:x.id,p_ok:ok},true);
    if(!r||!r.ok){bg.querySelector('#er').textContent=r&&r.err==='scope'?'الطلب ده مش من فروعك':r&&r.err==='role'?'حسابك مش مصرح له بالموافقة':'تعذر الحفظ';return}
    q.splice(i,1);if(r.status==='approved')await loadBase();else if(ok&&r.status==='pending_one')toast('اتسجلت موافقتك، بانتظار الموافقة التانية');draw()}catch(_){bg.querySelector('#er').textContent='تعذر الحفظ'}};
  bg.querySelectorAll('[data-ok]').forEach(b=>b.onclick=()=>act(+b.dataset.ok,true));bg.querySelectorAll('[data-no]').forEach(b=>b.onclick=()=>act(+b.dataset.no,false))};
 bg=sheet('');draw()}

/* ---- owner roster (commitment) ---- */
function rosterView(){
 const body=document.getElementById('body');if(!body)return;
 const from=today().slice(0,8)+'01',to=today();
 body.innerHTML='<div class="empty">جاري التحميل…</div>';
 rpc('att_report',{p_from:addDays(from,-1),p_to:addDays(to,1),p_branch:null},true).then(p=>{
  p=p||[];
  const sv=[M.rp,M.punches,M.rows];M.rp={from:from,to:to,branch:''};M.punches=p;buildRows();const rows=M.rows.slice();[M.rp,M.punches,M.rows]=sv;
  const bd=new Map(),per=new Map();
  rows.forEach(w=>{if(!w.ps.length)return;const st=bd.get(w.bid)||new Set();st.add(w.day);bd.set(w.bid,st);const a=per.get(w.eid)||{d:0,l:0};a.d++;if(w.late)a.l++;per.set(w.eid,a)});
  const emps=M.emps.filter(e=>e.active);
  const elapsed=+today().slice(8,10);const calc=e=>{const a=per.get(e.id)||{d:0,l:0};if(elapsed<3)return{low:1,open:elapsed,d:a.d,l:a.l};return{low:0,open:elapsed,d:a.d,l:a.l,v:Math.max(0,Math.min(100,Math.round(((a.d-0.5*a.l)/elapsed)*100)))}};
  const head='<div style="background:var(--card);border-radius:16px;padding:14px 16px;margin-bottom:12px"><div style="font-size:12px;color:var(--mut)">الفترة</div><b style="font-size:15px">من '+fDW.format(new Date(from+'T12:00:00'))+' لحد النهارده</b><div style="font-size:12px;color:var(--mut);line-height:1.8;margin-top:6px">الالتزام = (أيام الحضور − نص يوم لكل يوم تأخير) ÷ أيام الشهر لحد النهارده. اليوم اللي مافيهوش تسجيل بينزل بالنسبة، واللي ماسجلش ولا مرة بيظهر 0%.</div></div>';
  const draw=q=>{
   const list=emps.filter(e=>!q||e.name.indexOf(q)>=0).sort((a,b)=>{const sb=id=>(M.branches.find(x=>x.id===id)||{sort:99}).sort;return sb(a.branch_id)-sb(b.branch_id)||a.name.localeCompare(b.name,'ar')});
   body.innerHTML=head+'<div class="kq" style="margin:0 0 10px"><input id="rq" type="search" placeholder="ابحث باسم الموظف" value="'+esc(q||'')+'"></div>'+(list.length?'<div class="grp">'+list.map(e=>{const c=calc(e);
    const pill=c.low?'<span class="pill" style="background:#f2f2f7;color:#8e8e93">بيانات قليلة</span>':(c.d===0?'<span class="pill" style="background:#ffe7e5;color:#c62d20;font-weight:700">لم يسجل ولا مرة</span>':'<span class="pill" style="background:'+(c.v>=90?'#e7f8ec':c.v>=70?'#fff3e0':'#ffe7e5')+';color:'+(c.v>=90?'#1a7f37':c.v>=70?'#b26b00':'#c62d20')+';font-weight:700"><bdi>'+c.v+'%</bdi></span>');
    return '<div class="gr" style="cursor:default">'+avHtml(e,'av')+'<span class="nm">'+esc(e.name)+(jobLine(e)||'<small style="display:block;font-size:12px;color:var(--mut);font-weight:400">بدون وظيفة</small>')+'<small style="display:block;font-size:12px;color:var(--mut);font-weight:400">'+esc(bName(e.branch_id))+' · حضر '+c.d+' من '+c.open+' يوم'+(c.l?' · تأخير '+c.l+' يوم':'')+'</small></span>'+pill+'</div>'}).join('')+'</div>':'<div class="empty">مفيش نتائج</div>');
   const i=body.querySelector('#rq');if(i){i.oninput=()=>{const v=i.value;const pos=i.selectionStart;draw(v);const ni=document.getElementById('rq');if(ni){ni.focus();try{ni.setSelectionRange(pos,pos)}catch(_){}}}};
  };
  draw('');
 }).catch(()=>{body.innerHTML='<div class="empty">تعذر تحميل البيانات</div>'});
}
/* ---- report ---- */
const PN={t:'اليوم',y:'أمس',w:'آخر ٧ أيام',c:'مخصص'};
function setQ(q){const t=today();M.rp.q=q;if(q==='t')M.rp.from=M.rp.to=t;else if(q==='y')M.rp.from=M.rp.to=addDays(t,-1);else if(q==='w'){M.rp.from=addDays(t,-6);M.rp.to=t}}
async function repView(){
 const r=M.rp;const body=document.getElementById('body');
 body.innerHTML='<div class="seg noprint">'+['t','y','w','c'].map(q=>'<button data-q="'+q+'" class="'+(r.q===q?'on':'')+'">'+PN[q]+'</button>').join('')+'</div><div class="row noprint"><div><label style="margin-top:0">من</label><input type="text" inputmode="numeric" placeholder="يوم/شهر/سنة" id="df" value="'+r.from+'"></div><div><label style="margin-top:0">إلى</label><input type="text" inputmode="numeric" placeholder="يوم/شهر/سنة" id="dt" value="'+r.to+'"></div></div><label class="noprint">الفرع</label><select id="bs" class="noprint"><option value="">كل الفروع</option>'+M.branches.map(b=>'<option value="'+b.id+'" '+(String(b.id)===r.branch?'selected':'')+'>'+esc(b.name)+'</option>').join('')+'</select><div class="err noprint" id="derr"></div><div id="res"><div class="empty">جاري التحميل…</div></div>';
 const re=()=>{const ft=dateErr(document.getElementById('derr'),document.getElementById('df'),document.getElementById('dt'));if(!ft)return;r.from=ft[0];r.to=ft[1];if(r.to<r.from)r.to=r.from;r.branch=document.getElementById('bs').value;r.q='c';repView()};
 ['df','dt'].forEach(i=>document.getElementById(i).onchange=re);document.getElementById('bs').onchange=()=>{r.branch=document.getElementById('bs').value;repView()};
 body.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{if(b.dataset.q==='c'){r.q='c';repView();return}setQ(b.dataset.q);repView()});
 let p;try{p=await rpc('att_report',{p_from:addDays(r.from,-1),p_to:addDays(r.to,1),p_branch:r.branch?+r.branch:null},true)}catch(e){document.getElementById('res').innerHTML='<div class="empty">تعذر تحميل البيانات</div>';return}
 M.punches=p||[];buildRows();drawRep()}
function buildRows(){const r=M.rp,map=new Map(),byEmp=new Map();
 const inR=d=>d>=r.from&&d<=r.to;
 const ensure=p=>{const k=p.day+'|'+p.employee_id;if(!map.has(k)){const e=M.emps.find(x=>x.id===p.employee_id);map.set(k,{day:p.day,eid:p.employee_id,name:p.employee_name,bid:e?e.branch_id:(p.home_branch_id||p.branch_id),req:e?+e.req_hours:10,ps:[],hours:0,pairs:0,open:false})}return map.get(k)};
 M.punches.forEach(x=>{if(!byEmp.has(x.employee_id))byEmp.set(x.employee_id,[]);byEmp.get(x.employee_id).push(x)});
 byEmp.forEach(arr=>{arr.sort((a,b)=>a.at<b.at?-1:1);let open=null;
  arr.forEach(p=>{if(inR(p.day))ensure(p).ps.push(p);
   if(p.kind==='in'){if(open&&inR(open.day))ensure(open).open=true;open=p}
   else if(open){const hrs=(new Date(p.at)-new Date(open.at))/3600000;if(inR(open.day)){const w=ensure(open);w.hours+=hrs;w.pairs++}open=null}});
  if(open&&inR(open.day))ensure(open).open=true});
 if(r.from===r.to){M.emps.filter(e=>e.active&&(!r.branch||String(e.branch_id)===r.branch)).forEach(e=>{const k=r.from+'|'+e.id;if(!map.has(k))map.set(k,{day:r.from,eid:e.id,name:e.name,bid:e.branch_id,req:+e.req_hours,ps:[],hours:0,pairs:0,open:false})})}
 const sort=id=>(M.branches.find(b=>b.id===id)||{sort:99}).sort;
 M.rows=[...map.values()].sort((a,b)=>a.day<b.day?-1:a.day>b.day?1:sort(a.bid)-sort(b.bid)||a.name.localeCompare(b.name,'ar'));
 M.rows.forEach(w=>{{const lk=M.lv&&M.lv.get(w.day+'|'+w.eid);w.leave=lk==='leave';w.absent=lk==='absent'}const ins=w.ps.filter(p=>p.kind==='in'),outs=w.ps.filter(p=>p.kind==='out');w.fin=ins.length?ins[0].at:null;w.lout=outs.length?outs[outs.length-1].at:null;w.diff=w.pairs?w.hours-w.req:null;w.flags=[];
  if(w.open)w.flags.push('ناقص انصراف');if(w.ps.some(p=>p.flag==='out'))w.flags.push('خارج موقع الفرع');if(w.ps.some(p=>p.flag==='noloc'))w.flags.push('بدون موقع');
  {const em=M.emps.find(x=>x.id===w.eid);w.late=em&&em.start_time&&w.fin?lateOf(em.start_time,em.grace_min,w.fin):0;if(w.late)w.flags.push('تأخير '+w.late+' دقيقة')}const ob=w.ps.find(p=>p.branch_id!==w.bid);if(ob)w.flags.push('سجّل من فرع '+bName(ob.branch_id))})}
function drawRep(){const r=M.rp,res=document.getElementById('res');if(!res)return;
 const sus=M.rows.filter(w=>w.flags.some(f=>f==='خارج موقع الفرع'||f==='بدون موقع')).length;const pres=M.rows.filter(w=>w.ps.length).length,abs=M.rows.filter(w=>!w.ps.length&&!w.leave).length;const multi=r.from!==r.to;
 const th=M.rows.reduce((a,w)=>a+w.hours,0);
 const lateTot=M.rows.reduce((x,w)=>x+(w.late||0),0),lateN=M.rows.filter(w=>w.late).length;let h='<div class="sum" style="margin-top:14px"><div><b>'+pres+'</b><span>'+(multi?'أيام عمل مسجلة':'سجلوا')+'</span></div>'+(multi?'<div><b>'+hm(th)+'</b><span>إجمالي الساعات</span></div>':'<div><b>'+abs+'</b><span>لم يسجلوا</span></div>')+(lateTot?'<div style="background:#fff0dc"><b style="color:#d9730d">'+lateTot+'</b><span>دقيقة تأخير ('+lateN+' حالة)</span></div>':'')+(sus?'<div style="background:#ffe3e0"><b style="color:#c62d20">'+sus+'</b><span>مشبوه (خارج النطاق أو بدون موقع)</span></div>':'')+'</div>';
 h+='<div class="row noprint" style="margin-bottom:14px"><button class="btn sm gh" id="xl">تصدير Excel</button><button class="btn sm gh" id="pr">طباعة / PDF</button></div>';
 if(!M.rows.length)h+='<div class="empty">لا توجد تسجيلات في هذه الفترة</div>';
 else h+='<div class="tbl"><div class="tr th" style="grid-template-columns:1.5fr 1fr 1fr 1fr"><span>الموظف</span><span>حضور</span><span>انصراف</span><span>الساعات</span></div>'+M.rows.map((w,i)=>'<div class="tr" data-i="'+i+'" style="grid-template-columns:1.5fr 1fr 1fr 1fr"><span class="n">'+esc(w.name)+'<span class="b">'+esc(bName(w.bid))+(multi?' · <bdi>'+w.day+'</bdi>':'')+'</span>'+(w.flags.length?'<span class="b" style="color:var(--rd)">'+esc(w.flags.join(' · '))+'</span>':'')+'</span><span class="t in '+(w.fin?'':'no')+'">'+(w.fin?tm(w.fin):(w.leave?'<span class="lvb">إجازة</span>':w.absent?'<span class="lvb" style="background:#ffe3e0;color:#c62d20">غياب</span>':(RO()?'—':'<span class="addc" data-a="in">＋ حضور</span>')))+'</span><span class="t out '+(w.lout?'':'no')+'">'+(w.lout?tm(w.lout):((w.leave||w.absent)&&!w.fin?'':(RO()?'—':'<span class="addc" data-a="out">＋ انصراف</span>')))+'</span><span class="t '+(w.pairs?'':'no')+'">'+(w.pairs?hm(w.hours)+'<span class="b" style="color:'+(w.diff<0?'var(--rd)':'var(--gr2)')+'">'+sg(w.diff)+'</span>':'—')+'</span></div>').join('')+'</div>';
 res.innerHTML=h;
 res.querySelectorAll('.tr[data-i]').forEach(t=>t.onclick=()=>rowSheet(M.rows[+t.dataset.i]));
 res.querySelectorAll('.addc').forEach(c=>c.onclick=e=>{e.stopPropagation();const w=M.rows[+c.closest('.tr').dataset.i];const bg=sheet('');manualForm(bg,w,c.dataset.a)});
 const syncR=()=>{const ft=dateErr(document.getElementById('derr'),document.getElementById('df'),document.getElementById('dt'));if(!ft)return false;if(ft[0]!==r.from||ft[1]!==r.to){toast('التاريخ اتغير، بحدّث البيانات الأول');re();return false}return true};
 const x=document.getElementById('xl');if(x)x.onclick=()=>{if(syncR())exportXlsx()};const p=document.getElementById('pr');if(p)p.onclick=()=>{if(syncR())window.print()}}
function phTxt(p){return !p.photo?'<span class="pill out">بدون صورة</span>':p.photo[0]==='f'?'<span class="pill in">تعرّف بالوجه</span>':'<span class="pill">يدوي بصورة</span>'}
function flagTxt(p){const b=M.branches.find(x=>x.id===p.branch_id)||{};if(p.flag!=='manual'&&p.photo!==undefined)return phTxt(p)+flagTxt2(p);return flagTxt2(p)}
function flagTxt2(p){
 if(p.flag==='manual')return'<span class="pill">يدوي</span>';
 if(p.flag==='noloc')return'<span class="pill out">بدون موقع</span>';
 const a='<a class="lnk" style="padding:0 6px" target="_blank" rel="noopener" href="https://www.google.com/maps?q='+p.lat+','+p.lng+'">الخريطة</a>';
 if(p.flag==='out')return'<span class="pill out">خارج الفرع '+p.dist+' م</span>'+a;
 if(p.flag==='ok')return'<span class="pill in">داخل الفرع ('+p.dist+' م)</span>'+a;
 return'<span class="pill">موقع مسجل</span>'+a}

function manualForm(bg,w,kind){if(RO())return;
 const chips=k=>(k==='in'?['07:00','08:00','09:00','10:00']:['17:00','18:00','19:00','20:00','21:00']).map(t=>'<button type="button" class="tq" data-t="'+t+'">'+tm('2026-01-01T'+t+':00+02:00').replace(/^0/,'')+'</button>').join('');
 const dr=()=>{bg.querySelector('.sheet').innerHTML='<h3>إضافة '+(kind==='in'?'حضور':'انصراف')+' يدوي</h3><div class="sub">'+esc(w.name)+' · <bdi>'+w.day+'</bdi><br>يظهر في التقرير بعلامة "يدوي"</div><div class="seg" id="kd"><button type="button" data-k="in" class="'+(kind==='in'?'on':'')+'">حضور</button><button type="button" data-k="out" class="'+(kind==='out'?'on':'')+'">انصراف</button></div><label>الساعة</label><div class="tpick"><span>اضغط هنا لتحديد الوقت</span><b id="tv">--:--</b><input type="time" id="mt"></div><div class="hint" style="margin:6px 0">أو اختار وقت سريع:</div><div class="tqs">'+chips(kind)+'<button type="button" class="tq" data-t="now">الآن</button></div><div class="err" id="me"></div><button class="btn" id="ms">حفظ</button>';
  const mt=bg.querySelector('#mt'),tv=bg.querySelector('#tv');
  const show=()=>{tv.textContent=mt.value?tm('2026-01-01T'+mt.value+':00+02:00'):'--:--';tv.classList.toggle('set',!!mt.value)};
  mt.oninput=mt.onchange=show;
  bg.querySelectorAll('.tq').forEach(b=>b.onclick=()=>{if(b.dataset.t==='now'){const n=new Date(new Date().toLocaleString('en-US',{timeZone:'Africa/Cairo'}));mt.value=String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0')}else mt.value=b.dataset.t;show()});
  bg.querySelectorAll('#kd button').forEach(b=>b.onclick=()=>{kind=b.dataset.k;const v=mt.value;dr();bg.querySelector('#mt').value=v;bg.querySelector('#mt').dispatchEvent(new Event('input'))});
  bg.querySelector('#ms').onclick=async()=>{const t=mt.value;if(!t){bg.querySelector('#me').textContent='اضغط على المربع الأزرق واختار الساعة';return}
   try{await rpc('att_add_punch',{p_employee:w.eid,p_day:w.day,p_time:t,p_kind:kind},true);bg.close();toast('تمت الإضافة');repView()}catch(_){bg.querySelector('#me').textContent='تعذر الحفظ'}}};
 dr()}
function rowSheet(w){
 const draw=(bg)=>{bg.querySelector('.sheet').innerHTML='<h3>'+esc(w.name)+'</h3><div class="sub">'+esc(bName(w.bid))+' · <bdi>'+w.day+'</bdi> · المطلوب '+hm(w.req)+' ساعة'+(w.pairs?' · الفعلي '+hm(w.hours)+' ('+sg(w.diff)+')':'')+'</div>'+(w.ps.length?'<div class="grp">'+w.ps.map(p=>'<div class="gr" style="cursor:default;flex-wrap:wrap">'+(p.photo&&p.photo.length>3?'<a href="'+PH_URL(p.photo)+'" target="_blank" rel="noopener"><img class="pthumb" src="'+PH_URL(p.photo)+'"></a>':'')+'<span class="k pl" style="border:0;padding:0"><span class="k '+p.kind+'">'+(p.kind==='in'?'حضور':'انصراف')+'</span></span><span class="t" style="flex:1">'+tm(p.at)+'</span><button class="btn sm rd" data-d="'+p.id+'">حذف</button><div style="flex-basis:100%;font-size:13px;color:var(--mut)">'+(p.branch_id!==w.bid?'من تليفون فرع '+esc(bName(p.branch_id))+' · ':'')+flagTxt(p)+'</div></div>').join('')+'</div>':'<div class="empty" style="padding:14px">لا توجد تسجيلات</div>')+'<button class="btn gh" id="am">إضافة تسجيل يدوي</button><div style="height:8px"></div><button class="btn gh" id="cl" style="background:var(--soft);color:var(--tx)">إغلاق</button>';
  bg.querySelector('#cl').onclick=bg.close;
  bg.querySelectorAll('[data-d]').forEach(b=>b.onclick=async()=>{if(!await confirmBox('حذف هذا التسجيل؟ لا يمكن التراجع.','حذف'))return;try{await api('/rest/v1/att_punches?id=eq.'+b.dataset.d,{method:'DELETE',auth:true});toast('تم الحذف');bg.close();await repView()}catch(_){toast('تعذر الحذف')}});
  if(RO()){bg.querySelectorAll('[data-d]').forEach(x=>x.remove());const am=bg.querySelector('#am');if(am)am.remove();return}bg.querySelector('#am').onclick=()=>manualForm(bg,w,'in')};
 const bg=sheet('');const go=()=>draw(bg);signPhotos((w.ps||[]).map(p=>p.photo)).then(go).catch(go)}

/* ---- accounts summary ---- */
M.sm={q:'m',from:null,to:null,branch:'',emp:'',rows:[]};
function smQ(q){const t=today(),s=M.sm;s.q=q;if(q==='t')s.from=s.to=t;else if(q==='w'){s.from=addDays(t,-6);s.to=t}else if(q==='m'){s.from=t.slice(0,8)+'01';s.to=t}else if(q==='p'){const d=new Date(t.slice(0,8)+'01T12:00:00Z');d.setUTCDate(0);const e=d.toISOString().slice(0,10);s.from=e.slice(0,8)+'01';s.to=e}}
const SQN={t:'اليوم',w:'٧ أيام',m:'هذا الشهر',p:'الشهر الماضي'};
async function sumView(){
 const s=M.sm;if(!s.from)smQ('m');const body=document.getElementById('body');
 const emps=M.emps.filter(e=>!s.branch||String(e.branch_id)===s.branch);
 if(s.emp&&!emps.some(e=>e.id===s.emp))s.emp='';
 body.innerHTML='<div class="seg noprint">'+['t','w','m','p'].map(q=>'<button data-q="'+q+'" class="'+(s.q===q?'on':'')+'">'+SQN[q]+'</button>').join('')+'</div><div class="row"><div><label style="margin-top:0">من</label><input type="text" inputmode="numeric" placeholder="يوم/شهر/سنة" id="df" value="'+s.from+'"></div><div><label style="margin-top:0">إلى</label><input type="text" inputmode="numeric" placeholder="يوم/شهر/سنة" id="dt" value="'+s.to+'"></div></div><label>الفرع</label><select id="bs"><option value="">كل الفروع</option>'+M.branches.map(b=>'<option value="'+b.id+'" '+(String(b.id)===s.branch?'selected':'')+'>'+esc(b.name)+'</option>').join('')+'</select><label>الموظف</label><select id="es"><option value="">كل الموظفين</option>'+emps.map(e=>'<option value="'+e.id+'" '+(e.id===s.emp?'selected':'')+'>'+esc(e.name)+'</option>').join('')+'</select><div class="err" id="derr"></div><div id="sres"><div class="empty">جاري التحميل…</div></div>';
 const re=()=>{const ft=dateErr(document.getElementById('derr'),document.getElementById('df'),document.getElementById('dt'));if(!ft)return;s.from=ft[0];s.to=ft[1];if(s.to<s.from)s.to=s.from;s.branch=document.getElementById('bs').value;s.emp=document.getElementById('es').value;s.q='c';sumView()};
 ['df','dt','bs','es'].forEach(i=>document.getElementById(i).onchange=re);
 body.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{smQ(b.dataset.q);sumView()});
 let p;try{p=await rpc('att_report',{p_from:addDays(s.from,-1),p_to:addDays(s.to,1),p_branch:s.branch?+s.branch:null},true)||[]}catch(_){document.getElementById('sres').innerHTML='<div class="empty">تعذر تحميل البيانات</div>';return}
 const sv=[M.rp,M.punches,M.rows];M.rp={from:s.from,to:s.to,branch:s.branch};M.punches=p;buildRows();const rows=M.rows.slice();[M.rp,M.punches,M.rows]=sv;
 s.rows=rows;const agg=new Map();
 emps.filter(e=>!s.emp||e.id===s.emp).forEach(e=>agg.set(e.id,{e,days:0,h:0,req:0,n:0,lm:0,ln:0}));
 rows.forEach(w=>{if(!w.ps.length)return;let a=agg.get(w.eid);if(!a){if(s.emp)return;const e=M.emps.find(x=>x.id===w.eid)||{id:w.eid,name:w.name,branch_id:w.bid};a={e,days:0,h:0,req:0,n:0,lm:0,ln:0};agg.set(w.eid,a)}a.n++;if(w.pairs){a.days++;a.h+=w.hours;a.req+=w.req}if(w.late){a.lm+=w.late;a.ln++}});
 M.lv&&M.lv.forEach((k,key)=>{if(k!=='absent')return;const [d,id]=key.split('|');if(d<s.from||d>s.to)return;const a=agg.get(id);if(!a||rows.some(w=>w.eid===id&&w.day===d&&w.pairs))return;a.req+=(+a.e.req_hours||0)});
 const list=[...agg.values()].filter(a=>a.e.active!==false||a.n).sort((a,b)=>{const sb=id=>(M.branches.find(x=>x.id===id)||{sort:99}).sort;return sb(a.e.branch_id)-sb(b.e.branch_id)||a.e.name.localeCompare(b.e.name,'ar')});
 const th=list.reduce((x,a)=>x+a.h,0),tr=list.reduce((x,a)=>x+a.req,0),act=list.filter(a=>a.n).length;
 const tlm=list.reduce((x,a)=>x+a.lm,0),tln=list.reduce((x,a)=>x+a.ln,0);
 const scope=s.emp?'الموظف المحدد':s.branch?'فرع '+bName(+s.branch):'كل الموظفين';
 let h='<div class="sum" style="margin-top:14px"><div><b>'+list.length+'</b><span>موظف</span></div><div><b>'+hm(th)+'</b><span>إجمالي الساعات</span></div><div><b>'+hm(tr)+'</b><span>إجمالي المطلوب</span></div><div><b style="color:'+(th-tr<0?'var(--rd)':'var(--gr2)')+'">'+(tr?sg(th-tr):'—')+'</b><span>الفرق</span></div>'+(tlm?'<div style="background:#fff0dc"><b style="color:#d9730d">'+tlm+'</b><span>دقيقة تأخير ('+tln+' يوم)</span></div>':'')+'</div>'+(CAM()?'':'<div class="row" style="margin-bottom:8px"><button class="btn sm gh" id="xa">تصدير Excel</button><button class="btn sm gh" id="mr">تقرير شهري</button></div>')+'<div class="hint" style="text-align:center">ملف واحد فيه ملخص + شيت لكل موظف · <bdi>'+s.from+'</bdi> إلى <bdi>'+s.to+'</bdi></div><div class="sectl">ساعات كل موظف (اضغط على الاسم للتفاصيل)</div>';
 h+=list.length?'<div class="grp">'+list.map(a=>'<button class="gr" data-e="'+a.e.id+'">'+avHtml(a.e,'av')+'<span class="nm">'+esc(a.e.name)+'<span style="display:block;font-size:12px;color:var(--mut);font-weight:400">'+esc(bName(a.e.branch_id))+' · '+a.days+' يوم'+(a.lm?' · تأخير '+a.lm+' د':'')+'</span></span><span class="pill '+(a.days?'in':'')+'" style="font-size:14px"><bdi>'+(a.days?hm(a.h):'—')+'</bdi></span><span class="chev">›</span></button>').join('')+'</div>':'<div class="empty">لا توجد بيانات</div>';
 const R=document.getElementById('sres');R.innerHTML=h;
 const syncS=()=>{const ft=dateErr(document.getElementById('derr'),document.getElementById('df'),document.getElementById('dt'));if(!ft)return false;if(ft[0]!==s.from||ft[1]!==s.to){toast('التاريخ اتغير، بحدّث البيانات الأول');re();return false}return true};
 const dl=(eid,nm)=>{if(!syncS())return;const rs=rows.filter(w=>!eid||w.eid===eid);if(!rs.length){toast('لا توجد تسجيلات في هذه الفترة');return}exportXlsx(rs,s,nm?'attendance-'+nm.replace(/\s+/g,'_'):'attendance-all')};
 const xa=document.getElementById('xa');if(xa)xa.onclick=()=>dl(s.emp,null);
 const mrb=document.getElementById('mr');if(mrb)mrb.onclick=()=>monthReportSheet();
 R.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{const a=agg.get(b.dataset.e),e=a.e;const rs=rows.filter(w=>w.eid===e.id);
  const bg=sheet('<h3>'+esc(e.name)+'</h3><div class="sub">'+esc(bName(e.branch_id))+' · <bdi>'+s.from+'</bdi> إلى <bdi>'+s.to+'</bdi></div><div class="stats"><div class="st g"><b>'+a.days+'</b><span>أيام</span></div><div class="st b"><b>'+hm(a.h)+'</b><span>ساعات</span></div><div class="st o"><b>'+(a.days?sg(a.h-a.req):'—')+'</b><span>مقابل المطلوب</span></div>'+(a.lm?'<div class="st" style="background:#fff0dc;color:#d9730d"><b>'+a.lm+'</b><span>دقيقة تأخير ('+a.ln+' يوم)</span></div>':'')+'</div>'+(rs.length?'<div class="grp">'+rs.map(w=>'<div class="gr" style="cursor:default;min-height:48px;font-size:14px"><bdi>'+w.day+'</bdi><span style="flex:1"></span><span class="t">'+(w.fin?tm(w.fin):'—')+' ← '+(w.lout?tm(w.lout):'—')+'</span><span class="pill '+(w.pairs?'in':'out')+'"><bdi>'+(w.pairs?hm(w.hours):'ناقص')+'</bdi></span></div>').join('')+'</div>':'<div class="empty">لا توجد تسجيلات</div>')+(CAM()?'':'<button class="btn sm gh" id="xe" style="display:block;margin:14px auto 0">تصدير Excel لـ '+esc(e.name)+'</button>')+'<button class="btn gh" id="cl" style="margin-top:8px">إغلاق</button>');
  bg.querySelector('#cl').onclick=bg.close;const xe=bg.querySelector('#xe');if(xe)xe.onclick=()=>dl(e.id,e.name)})}

/* ---- auto-delete punch photos older than 90 days (owner, once a day; records and hours stay) ---- */
async function pruneOld(force){
 if(RO())return 'ro';if(!force&&Date.now()-(+LS.get('att_prune')||0)<864e5)return 'skip';LS.set('att_prune',Date.now());let n=0;
 try{const cut=new Date(Date.now()-90*864e5).toISOString();
  for(let i=0;i<5;i++){
   const rows=(await api('/rest/v1/att_punches?select=id,photo&at=lt.'+cut+'&or=(photo.like.f_*,photo.like.m_*)&limit=200',{auth:true}))||[];
   const todo=rows.filter(r=>r.photo&&r.photo.length>3&&/^[fm]_/.test(r.photo));if(!todo.length)break;
   await api('/storage/v1/object/att-photos',{method:'DELETE',auth:true,body:{prefixes:todo.map(r=>r.photo)}});
   for(const k of ['f','m']){const ids=todo.filter(r=>r.photo[0]===k).map(r=>r.id);if(ids.length)await api('/rest/v1/att_punches?id=in.('+ids.join(',')+')',{method:'PATCH',auth:true,body:{photo:k}})}
   n+=todo.length;if(todo.length<200)break}
 }catch(e){LS.del('att_prune');return 'err '+e.message}
 return 'deleted '+n}

/* ---- users & permissions (owner) ---- */
const RN={owner:'مالك',branches:'مدير فروع',area:'مدير منطقة',accounts:'حسابات',cameras:'كاميرات'};
async function usrView(){
 if(RO())return;const body=document.getElementById('body');
 const wrap=document.createElement('div');wrap.innerHTML='<div class="row"><button class="btn sm" id="ua">+ إضافة مستخدم</button></div><div id="ul"><div class="empty">جاري التحميل…</div></div>';
 while(wrap.firstChild)body.appendChild(wrap.firstChild);
 const me=((AUTH&&AUTH.email)||'').toLowerCase();let L=[];
 const draw=async()=>{try{L=await api('/rest/v1/att_managers?select=*&order=email',{auth:true})||[]}catch(_){document.getElementById('ul').innerHTML='<div class="empty">تعذر التحميل</div>';return}
  document.getElementById('ul').innerHTML='<div class="grp">'+L.map(u=>'<button class="gr" data-u="'+esc(u.email)+'"><span class="nm" style="direction:ltr;text-align:right;font-size:14px;min-width:0;overflow-wrap:anywhere">'+esc(u.email)+(u.email.toLowerCase()===me?'<span style="display:block;font-size:12px;color:var(--mut);font-weight:400">أنت</span>':'')+'</span><span class="pill '+(u.role==='owner'?'in':'')+'">'+esc(RN[u.role]||u.role)+'</span><span class="chev">›</span></button>').join('')+'</div>';
  document.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>edit(L.find(x=>x.email===b.dataset.u)))};
 const seg=r=>'<div class="seg" id="rs" style="flex-wrap:wrap">'+['owner','branches','area','accounts','cameras'].map(k=>'<button type="button" data-r="'+k+'" class="'+(r===k?'on':'')+'">'+RN[k]+'</button>').join('')+'</div><div id="bsel" style="display:none"><label>فروع مدير المنطقة</label><div class="grp">'+M.branches.map(b=>'<label class="gr" style="cursor:pointer;min-height:44px;font-size:15px"><input type="checkbox" data-br="'+b.id+'" style="width:20px;height:20px"> '+esc(b.name)+'</label>').join('')+'</div></div>';
 const syncB=bg=>{const on=roleOf(bg)==='area';const d=bg.querySelector('#bsel');if(d)d.style.display=on?'':'none'};
 const bindSeg=bg=>{bg.querySelectorAll('#rs button').forEach(b=>b.onclick=()=>{bg.querySelectorAll('#rs button').forEach(x=>x.classList.remove('on'));b.classList.add('on');syncB(bg)});syncB(bg)};
 const brIdsOf=bg=>[...bg.querySelectorAll('#bsel [data-br]:checked')].map(x=>+x.dataset.br);
 const setBrIds=(bg,ids)=>{bg.querySelectorAll('#bsel [data-br]').forEach(x=>x.checked=(ids||[]).includes(+x.dataset.br))};
 const roleOf=bg=>bg.querySelector('#rs .on').dataset.r;
 const edit=u=>{const self=u.email.toLowerCase()===me;sheet('<h3 style="direction:ltr;text-align:right">'+esc(u.email)+'</h3><div class="sub">'+(self?'ده حسابك. مينفعش تغيّر صلاحيتك أو تمسح نفسك.':'غيّر الصلاحية أو امسح المستخدم')+'</div>'+(self?'':seg(u.role)+'<button class="btn" id="sv" style="margin-top:14px">حفظ</button><button class="btn rd" id="dl" style="margin-top:8px">حذف المستخدم</button>')+'<button class="btn gh" id="cl" style="margin-top:8px">إغلاق</button><div class="hint" id="er" style="color:var(--rd)"></div>',(bg,close)=>{
   bg.querySelector('#cl').onclick=close;if(self)return;bindSeg(bg);if(u.role==='area')setBrIds(bg,u.branch_ids);
   bg.querySelector('#sv').onclick=async()=>{const rl=roleOf(bg);if(rl==='area'&&!brIdsOf(bg).length){bg.querySelector('#er').textContent='اختار فرع واحد على الأقل لمدير المنطقة';return}try{await api('/rest/v1/att_managers?email=eq.'+encodeURIComponent(u.email),{method:'PATCH',auth:true,body:{role:rl,branch_ids:rl==='area'?brIdsOf(bg):null}});close();toast('تم الحفظ');draw()}catch(_){bg.querySelector('#er').textContent='تعذر الحفظ'}};
   bg.querySelector('#dl').onclick=async()=>{if(!await confirmBox('حذف '+u.email+'؟ مش هيقدر يدخل تاني.','حذف'))return;try{await api('/rest/v1/att_managers?email=eq.'+encodeURIComponent(u.email),{method:'DELETE',auth:true});close();toast('تم الحذف');draw()}catch(_){toast('تعذر الحذف')}}})};
 document.getElementById('ua').onclick=()=>sheet('<h3>مستخدم جديد</h3><div class="sub">اكتب الإيميل واختار الصلاحية</div><label>الإيميل</label><input id="em" type="email" dir="ltr" placeholder="name@gmail.com" autocomplete="off">'+'<label>الصلاحية</label>'+seg('accounts')+'<button class="btn" id="sv" style="margin-top:14px">إضافة</button><button class="btn gh" id="cl" style="margin-top:8px">إلغاء</button><div class="hint" id="er" style="color:var(--rd)"></div>',(bg,close)=>{
  bg.querySelector('#cl').onclick=close;bindSeg(bg);
  bg.querySelector('#sv').onclick=async()=>{const e=bg.querySelector('#em').value.trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)){bg.querySelector('#er').textContent='اكتب إيميل صحيح';return}
   const rl=roleOf(bg);if(rl==='area'&&!brIdsOf(bg).length){bg.querySelector('#er').textContent='اختار فرع واحد على الأقل لمدير المنطقة';return}
   try{await api('/rest/v1/att_managers',{method:'POST',auth:true,body:{email:e,role:rl,branch_ids:rl==='area'?brIdsOf(bg):null}});close();draw();sheet('<div class="bigav" style="background:var(--grsoft);color:var(--gr2)">✓</div><h3>اتضاف</h3><div class="sub" style="line-height:1.8">الإيميل <bdi>'+esc(e)+'</bdi> اتسجّل بصلاحية '+esc(RN[roleOf(bg)])+'.<br>باقي خطوة واحدة: إنشاء كلمة السر. كلّم المساعد على واتساب وقوله "اعمل حساب للإيميل ده"، وكلمة السر هتوصلك برابط آمن (مش في المحادثة).</div><button class="btn" id="ok">تمام</button>',(b2,c2)=>{b2.querySelector('#ok').onclick=c2})}
   catch(_){bg.querySelector('#er').textContent='الإيميل موجود بالفعل أو تعذر الحفظ'}}});
 draw()}
/* ---- employees ---- */
const JOBS=['مدير منطقة','مدير فروع','مدير فرع','سيلز أول','سيلز تاني'];const NOATT=['مدير منطقة','مدير فروع'];const hasAtt=j=>!NOATT.includes(j);
function jobFields(j){const o=j&&!JOBS.includes(j);return '<label>الوظيفة</label><select id="jb">'+['<option value="">اختر الوظيفة</option>'].concat(JOBS.map(x=>'<option '+(x===j?'selected':'')+'>'+x+'</option>')).join('')+'<option value="x" '+(o?'selected':'')+'>أخرى</option></select><input id="jx" placeholder="اكتب الوظيفة" value="'+(o?esc(j):'')+'" style="'+(o?'':'display:none')+'">'}
function jobBind(bg){const sl=bg.querySelector('#jb'),x=bg.querySelector('#jx');const hb=bg.querySelector('#hb');const tg=()=>{if(hb)hb.style.display=NOATT.includes(sl.value)?'none':''};sl.onchange=()=>{x.style.display=sl.value==='x'?'':'none';if(sl.value==='x')x.focus();tg()};tg()}
const jobVal=bg=>{const v=bg.querySelector('#jb').value;return v==='x'?(bg.querySelector('#jx').value.trim()||null):(v||null)};
const subLine=e=>[e.job,e.emp_code||e.code].filter(Boolean).join(' · ');
const JCOL={'مدير منطقة':['#f3e8fd','#8a3fc0'],'مدير فروع':['#e8f1ff','#0a6ae0'],'مدير فرع':['#e6f8ec','#1f7a3a'],'سيلز أول':['#fff4e0','#b35c00'],'سيلز تاني':['#e0f5f7','#16808f'],'أخرى':['#f2f2f7','#5e5e66']};
const jobPill=j=>{if(!j)return '';const c=JCOL[j]||JCOL['أخرى'];return '<span class="jp" style="background:'+c[0]+';color:'+c[1]+'">'+esc(j)+'</span>'};
const jobLine=e=>{const cd=e.emp_code||e.code;const p=jobPill(e.job);if(!p&&!cd)return '';return '<small style="display:block;font-size:12px;color:var(--mut);font-weight:400;margin-top:2px">'+p+(p&&cd?' ':'')+(cd?esc(String(cd)):'')+'</small>'};
const dupMsg=err=>/duplicate|unique|23505/i.test(String(err&&(err.message||err)))?'الكود مستخدم لموظف آخر':'تعذر الحفظ';

/* ---- accountant: employee detail screen (read only) ---- */
let AD={eid:null,m:null};
const arM=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const mLabel=m=>arM[+m.slice(5,7)-1]+' '+m.slice(0,4);
const mAdd=(m,n)=>{const y=+m.slice(0,4),mo=+m.slice(5,7)+n;const d=new Date(Date.UTC(y,mo-1,1));return d.toISOString().slice(0,7)};
async function accDetail(eid,month){
 const body=document.getElementById('body');const e=M.all.find(x=>x.id===eid);if(!e)return;
 const cm=month||AD.m||today().slice(0,7);AD.m=cm;AD.eid=eid;
 const from=cm+'-01';const lastDay=new Date(Date.UTC(+cm.slice(0,4),+cm.slice(5,7),0)).toISOString().slice(0,10);
 const to=(cm===today().slice(0,7))?today():(lastDay<today()?lastDay:today());
 body.innerHTML='<button class="btn sm gh" id="bk2" style="margin-bottom:12px">‹ رجوع للموظفين</button><div class="hero" style="padding:6px 8px 10px">'+avHtml(e,'bigav')+'<h2 style="font-size:24px;margin:6px 0 2px">'+esc(e.name)+'</h2><div class="hint" style="margin:0">'+esc(bName(e.branch_id))+(e.job?' · '+esc(e.job):'')+'</div></div><div class="grp" style="padding:10px 12px"><div class="row" style="align-items:center"><button class="btn sm gh" id="pm">‹</button><div style="flex:1;text-align:center;font-weight:700" id="mlb">'+mLabel(cm)+'</div><button class="btn sm gh" id="nm">›</button></div></div><div id="adbody"><div class="hint" style="text-align:center">جارٍ التحميل…</div></div>';
 document.getElementById('bk2').onclick=()=>{AD.eid=null;mShell()};
 document.getElementById('pm').onclick=()=>accDetail(eid,mAdd(cm,-1));
 const nb=document.getElementById('nm');nb.disabled=cm>=today().slice(0,7);nb.onclick=()=>accDetail(eid,mAdd(cm,1));
 let p=[];try{p=await rpc('att_report',{p_from:addDays(from,-1),p_to:addDays(to,1),p_branch:null},true)||[]}catch(_){}
 const sv=[M.rp,M.punches,M.rows];M.rp={from,to,branch:''};M.punches=p;buildRows();const rows=M.rows.filter(w=>w.eid===eid).sort((a,b)=>a.day<b.day?1:-1);[M.rp,M.punches,M.rows]=sv;
 const d=document.getElementById('adbody');if(!d)return;
 const pairs=rows.filter(w=>w.pairs);
 const h=pairs.reduce((x,w)=>x+w.hours,0);
 let req=pairs.reduce((x,w)=>x+w.req,0);
 M.lv&&M.lv.forEach((k,key)=>{if(k!=='absent')return;const [dd,id]=key.split('|');if(id!==eid||dd<from||dd>to)return;if(rows.some(w=>w.day===dd&&w.pairs))return;req+=(+e.req_hours||0)});
 const lm=rows.reduce((x,w)=>x+(w.late||0),0),ln=rows.filter(w=>w.late).length;
 const diff=h-req;
 const stats='<div class="stats"><div class="st g"><b>'+pairs.length+'</b><span>يوم حضور</span></div><div class="st b"><b>'+hm(h)+'</b><span>إجمالي الساعات</span></div><div class="st '+(diff<0?'o':'g')+'"><b>'+sg(diff)+'</b><span>'+(diff<0?'نقص عن المطلوب':'زيادة عن المطلوب')+'</span></div>'+(lm?'<div class="st" style="background:#fff0dc;color:#d9730d"><b>'+lm+'</b><span>دقيقة تأخير ('+ln+' يوم)</span></div>':'')+'</div>';
 const dayRow=w=>'<div class="gr" style="cursor:default;flex-wrap:wrap;min-height:56px"><span class="nm" style="flex:1"><bdi style="font-weight:600">'+fDW.format(new Date(w.day+'T12:00:00'))+'</bdi><span style="display:block;font-size:12px;color:var(--mut);font-weight:400">'+(w.pairs?('حضور '+tm(w.fin)+' · انصراف '+tm(w.lout)):(w.fin?'حضور '+tm(w.fin)+' · انصراف —':'مفيش تسجيل'))+'</span></span><span class="pill '+(w.pairs?'in':'out')+'"><bdi>'+(w.pairs?hm(w.hours):'ناقص')+'</bdi></span><button class="btn sm gh" data-sum="'+w.day+'">ملخص</button></div>';
 d.innerHTML=stats+'<div class="sectl">أيام الشهر</div>'+(rows.length?'<div class="grp">'+rows.map(dayRow).join('')+'</div>':'<div class="empty">مفيش تسجيلات في الشهر ده</div>')+'<div class="hint" style="text-align:center">البيانات نفس اللي في ملف Excel · عرض فقط</div>';
 d.querySelectorAll('[data-sum]').forEach(b=>b.onclick=()=>monthSheet(e));
}

function empView(){const body=document.getElementById('body');
 const list=M.all.filter(e=>String(e.branch_id)===M.eb);
 body.innerHTML='<label style="margin-top:0">الفرع</label><select id="eb">'+M.branches.map(b=>'<option value="'+b.id+'" '+(String(b.id)===M.eb?'selected':'')+'>'+esc(b.name)+' ('+M.all.filter(e=>e.branch_id===b.id&&e.active).length+')</option>').join('')+'</select>'+(RO()?'<div class="hint">عرض فقط: التعديل للمالك. اضغط على اسم لعرض ملخصه الشهري.</div>':'<div class="row" style="margin:14px 0"><button class="btn sm" id="ad">+ إضافة موظف</button><button class="btn sm gh" id="bk">إضافة عدة أسماء</button></div>')+'<div id="el">'+(list.length?'<div class="grp">'+list.map(e=>'<button class="gr" data-id="'+e.id+'" style="'+(e.active?'':'opacity:.5')+'">'+avHtml(e,'av')+'<span class="nm">'+esc(e.name)+(jobLine(e)||'<small style="display:block;font-size:12px;color:var(--mut);font-weight:400">بدون وظيفة</small>')+'</span>'+'<span class="pill">'+(!e.active?'متوقف':e.att===false?'بدون حضور':hm(+e.req_hours)+' ساعة')+'</span><span class="chev">›</span></button>').join('')+'</div>':'<div class="empty">لا يوجد موظفون في هذا الفرع بعد.<br>اضغط "إضافة موظف" أو "إضافة عدة أسماء".</div>')+'</div><div class="hint">الرقم على كل موظف هو عدد ساعات العمل المطلوبة يوميًا (١٠ أو ١٢). اضغط على الموظف لتعديل اسمه أو ساعاته أو نقله لفرع آخر.</div>';
 document.getElementById('eb').onchange=e=>{M.eb=e.target.value;empView()};
 if(!RO()){document.getElementById('ad').onclick=()=>addEmp(false);document.getElementById('bk').onclick=()=>addEmp(true)}
 body.querySelectorAll('.gr').forEach(b=>b.onclick=()=>RO()?(M.all.find(x=>x.id===b.dataset.id).att===false?0:accDetail(b.dataset.id)):editEmp(b.dataset.id))}
function hrsSeg(v){return '<div class="seg" id="hs">'+[10,12].map(h=>'<button type="button" data-h="'+h+'" class="'+(+v===h?'on':'')+'">'+h+' ساعة</button>').join('')+'<button type="button" data-h="x" class="'+(+v!==10&&+v!==12?'on':'')+'">أخرى</button></div><input id="hx" type="number" step="0.5" min="1" max="24" value="'+(+v)+'" style="'+(+v!==10&&+v!==12?'':'display:none')+'">'}
function hrsBind(bg){let cur=+bg.querySelector('#hx').value||10;bg.querySelectorAll('#hs button').forEach(b=>b.onclick=()=>{bg.querySelectorAll('#hs button').forEach(x=>x.classList.remove('on'));b.classList.add('on');const x=bg.querySelector('#hx');if(b.dataset.h==='x'){x.style.display='';x.focus()}else{x.style.display='none';x.value=b.dataset.h}})}
const hrsVal=bg=>{const v=+bg.querySelector('#hx').value;return v>0&&v<=24?v:10};
function addEmp(bulk){if(RO())return;sheet('<h3>'+(bulk?'إضافة عدة أسماء':'موظف جديد')+'</h3><div class="sub">سيتم الإضافة إلى فرع '+esc(bName(+M.eb))+'</div>'+(bulk?'<div class="hint" style="margin-top:0">اكتب أو الصق الأسماء، <b>كل اسم في سطر</b>. مثال:<br>محمد أحمد<br>علي حسن<br>سارة محمود<br>الأسماء الموجودة بالفعل في الفرع بتتخطى تلقائيًا.</div><textarea id="nm" rows="7" placeholder="محمد أحمد&#10;علي حسن&#10;سارة محمود"></textarea><div class="hint" id="cnt"></div>':'<label>اسم الموظف</label><input id="nm" placeholder="مثال: محمد أحمد"><label>رقم التليفون</label><input id="ph" type="tel" inputmode="tel" placeholder="01xxxxxxxxx" style="text-align:right"><label>الفرع</label><select id="bsl">'+M.branches.map(b=>'<option value="'+b.id+'" '+(String(b.id)===M.eb?'selected':'')+'>'+esc(b.name)+'</option>').join('')+'</select><label>كود الموظف</label><input id="cd" inputmode="numeric" placeholder="يتولد تلقائيًا (ممكن تكتب كود)"><div class="hint">الكود لازم يكون مختلف لكل موظف، علشان الأسماء المتشابهة.</div>'+jobFields(''))+'<div id="hb"><label>ساعات العمل المطلوبة يوميًا'+(bulk?' (لكل الأسماء)':'')+'</label>'+hrsSeg(10)+'</div><div class="err" id="er"></div><button class="btn" id="sv">حفظ</button>',(bg,close)=>{
 hrsBind(bg);if(!bulk)jobBind(bg);const nmEl=bg.querySelector('#nm');const names=()=>nmEl.value.split('\n').map(s=>s.trim()).filter(Boolean);
 if(bulk)nmEl.oninput=()=>{const n=[...new Set(names())].length;bg.querySelector('#cnt').textContent=n?('هيتضاف '+n+' اسم'):''};
 bg.querySelector('#sv').onclick=async()=>{const nms=names();if(!nms.length){bg.querySelector('#er').textContent='اكتب الاسم';return}
  const ex=new Set(M.all.filter(e=>String(e.branch_id)===M.eb).map(e=>e.name));const nn=[...new Set(nms)].filter(n=>!ex.has(n));
  try{if(nn.length)await api('/rest/v1/att_employees',{method:'POST',auth:true,body:nn.map(n=>{const o={branch_id:bulk?+M.eb:+bg.querySelector('#bsl').value,name:n,req_hours:hrsVal(bg)};if(!bulk){const p=bg.querySelector('#ph').value.trim(),c=bg.querySelector('#cd').value.trim(),j=jobVal(bg);if(p)o.phone=p;if(c)o.emp_code=c;if(j){o.job=j;o.att=hasAtt(j)}}return o})});if(!bulk)M.eb=String(+bg.querySelector('#bsl').value);await loadBase();close();toast(nn.length?'تمت إضافة '+nn.length:'الأسماء موجودة بالفعل');empView()}catch(er){bg.querySelector('#er').textContent=dupMsg(er)}}})}
function editEmp(id){if(RO())return;const e=M.all.find(x=>x.id===id);sheet('<h3>'+esc(e.name)+'</h3><div class="sub">تعديل بيانات الموظف</div><label>الاسم</label><input id="nm" value="'+esc(e.name)+'"><label>رقم التليفون</label><input id="ph" type="tel" inputmode="tel" value="'+esc(e.phone||'')+'" style="text-align:right"><label>كود الموظف</label><input id="cd" inputmode="numeric" value="'+esc(e.emp_code||'')+'">'+jobFields(e.job)+'<label>الفرع الأساسي</label><select id="bs">'+M.branches.map(b=>'<option value="'+b.id+'" '+(b.id===e.branch_id?'selected':'')+'>'+esc(b.name)+'</option>').join('')+'</select><div class="hint">عند النقل لفرع آخر: تسجيلاته القديمة تفضل في تقارير الفرع القديم، ويتسجل النقل في سجل الموظف. وأي موظف يقدر يسجل حضوره من تليفون أي فرع (زر "موظف من فرع آخر").</div><div id="hb" style="'+(e.att===false?'display:none':'')+'"><label>ساعات العمل المطلوبة يوميًا</label>'+hrsSeg(e.req_hours)+'</div><div id="lt" style="'+(e.att===false?'display:none':'')+'"><div class="row"><div><label>ميعاد الحضور</label><input id="stt" type="time" value="'+esc((e.start_time||'').slice(0,5))+'"></div><div><label>سماح (دقيقة)</label><input id="grc" type="number" min="0" max="120" inputmode="numeric" value="'+(e.grace_min==null?10:e.grace_min)+'"></div></div><div class="hint">لو الموظف سجّل بعد الميعاد + السماح، التأخير بيتحسب من الميعاد نفسه. سيب الميعاد فاضي لو مفيش ميعاد ثابت.</div></div><div id="trh"></div><button class="btn gh" id="mo" style="margin-top:8px">ملخص الحضور الشهري</button><div class="err" id="er"></div><button class="btn" id="sv">حفظ</button><div style="height:8px"></div><button class="btn '+(e.active?'rd':'gh')+'" id="ac">'+(e.active?'إيقاف الموظف (ترك العمل)':'إعادة تفعيل')+'</button>',(bg,close)=>{
 hrsBind(bg);jobBind(bg);bg.querySelector('#mo').onclick=()=>{close();monthSheet(e)};
 api('/rest/v1/att_transfers?employee_id=eq.'+id+'&order=at.desc',{auth:true}).then(t=>{if(t&&t.length)bg.querySelector('#trh').innerHTML='<div class="sectl">سجل النقل</div><div class="grp">'+t.map(x=>'<div class="gr" style="cursor:default;min-height:44px;font-size:14px">من '+esc(bName(x.from_branch))+' إلى '+esc(bName(x.to_branch))+'<span style="flex:1"></span><span class="t" style="color:var(--mut)">'+dayOf(x.at)+'</span></div>').join('')+'</div>'}).catch(()=>{});
 const upd=async(b)=>{try{await api('/rest/v1/att_employees?id=eq.'+id,{method:'PATCH',auth:true,body:b});await loadBase();close();empView()}catch(er){bg.querySelector('#er').textContent=dupMsg(er)}};
 bg.querySelector('#sv').onclick=()=>{const n=bg.querySelector('#nm').value.trim();if(!n){bg.querySelector('#er').textContent='اكتب الاسم';return}{const c=bg.querySelector('#cd').value.trim();if(!c){bg.querySelector('#er').textContent='الكود مطلوب';return}upd({name:n,phone:bg.querySelector('#ph').value.trim()||null,emp_code:c,job:jobVal(bg),att:hasAtt(jobVal(bg)),branch_id:+bg.querySelector('#bs').value,req_hours:hrsVal(bg),start_time:bg.querySelector('#stt').value||null,grace_min:Math.max(0,+bg.querySelector('#grc').value||0)})}};
 bg.querySelector('#ac').onclick=async()=>{if(e.active&&!await confirmBox('إيقاف '+e.name+'؟ هيختفي من شاشة الفرع وتفضل كل تسجيلاته في التقارير.','إيقاف'))return;upd({active:!e.active})}})}
/* ---- branches ---- */
async function brView(){if(RO())return;const body=document.getElementById('body');const link=location.origin+location.pathname;
 let codes={};try{const cr=await rpc('att_branch_codes',{});(cr||[]).forEach(c=>codes[c.id]=c.code)}catch(_){}
 const codeOf=b=>codes[b.id]||'••••••••';
 body.innerHTML='<div class="info"><h4>إزاي أربط تليفون الفرع؟</h4><ol class="steps"><li>اضغط "نسخ رابط الفرع" تحت وابعت الرابط لتليفون الفرع (واتساب مثلًا) أو افتحه عليه.</li><li>أول ما الرابط يتفتح، التليفون بيتربط بالفرع لوحده وتظهر أسماء الموظفين على طول من غير بحث ولا اختيار فرع.</li><li>اضغط "سماح" لما المتصفح يسأل عن الموقع. خلاص، التليفون جاهز والموظفين يسجلوا.</li></ol><p class="hint">رابط الفرع وكود الفرع <b>سريين</b>: بيعرّفوا التليفون بفرعه. متبعتهومش للموظفين. لو الرابط مش متاح، افتح <span style="direction:ltr;display:inline-block;color:var(--bl);word-break:break-all">'+esc(link)+'</span> على تليفون الفرع واكتب كود الفرع (٨ أرقام) بإيدك. "تجديد" بيلغي الكود القديم ويطلع كود جديد (التليفون المربوط بالكود القديم هيحتاج ربط من جديد).</p><h4>موقع الفرع</h4><p class="hint" style="margin-top:4px">علشان التطبيق ينبّهك لو حد سجّل من بره الفرع: روح الفرع وافتح الشاشة دي من تليفونك واضغط "تحديد موقع الفرع من موقعي الآن" عند الفرع ده.</p></div><div class="grp">'+M.branches.map(b=>'<div class="bl"><div class="hd"><span class="nm">'+esc(b.name)+'</span><span class="pill">'+M.emps.filter(e=>e.branch_id===b.id&&e.active).length+' موظف</span></div><div class="cr"><span class="code">'+esc(codeOf(b))+'</span><span><button class="btn sm gh" data-c="'+b.id+'">نسخ الكود</button> <button class="btn sm gh" data-k="'+b.id+'">نسخ رابط الفرع</button> <button class="btn sm gh" data-r="'+b.id+'">تجديد</button></span></div><div class="cr" style="margin-top:10px"><span class="pill '+(b.lat!=null?'in':'')+'">'+(b.lat!=null?'الموقع محدد · نطاق '+(b.radius_m||150)+' م':'الموقع غير محدد')+'</span><span><button class="btn sm" data-m="'+b.id+'">الخريطة</button> <button class="btn sm gh" data-l="'+b.id+'">من موقعي</button></span></div></div>').join('')+'</div>';
 body.querySelectorAll('[data-c]').forEach(x=>x.onclick=()=>{const b=M.branches.find(y=>y.id==x.dataset.c);const cd=codeOf(b);if(cd[0]==='•'){toast('تعذر تحميل الأكواد، حدّث الصفحة');return}(navigator.clipboard?navigator.clipboard.writeText(cd):Promise.reject()).then(()=>toast('تم نسخ الكود')).catch(()=>toast(cd))});
 body.querySelectorAll('[data-k]').forEach(x=>x.onclick=()=>{const b=M.branches.find(y=>y.id==x.dataset.k);const cd=codeOf(b);if(cd[0]==='•'){toast('تعذر تحميل الأكواد، حدّث الصفحة');return}const u=link+'?c='+cd;(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>toast('تم نسخ رابط الفرع')).catch(()=>toast(u))});
 body.querySelectorAll('[data-r]').forEach(x=>x.onclick=async()=>{if(!await confirmBox('تجديد الكود؟ التليفون المربوط بالكود القديم هيحتاج ربط من جديد.','تجديد'))return;const c=String(Math.floor(10000000+Math.random()*89999999));try{await api('/rest/v1/att_branches?id=eq.'+x.dataset.r,{method:'PATCH',auth:true,body:{code:c}});await loadBase();brView()}catch(_){toast('تعذر التجديد')}});
 body.querySelectorAll('[data-m]').forEach(x=>x.onclick=()=>mapSheet(M.branches.find(y=>y.id==x.dataset.m)));
 body.querySelectorAll('[data-l]').forEach(x=>x.onclick=async()=>{const b=M.branches.find(y=>y.id==x.dataset.l);const p=await getLoc(10000);if(!p){toast('تعذر تحديد موقعك. اسمح بالموقع من المتصفح وحاول مرة أخرى');return}
  if(!await confirmBox('هتتحدد الإحداثيات الحالية كموقع فرع '+b.name+' (دقة تقريبية '+Math.round(p.acc)+' م). متأكد إنك واقف في الفرع؟','تحديد'))return;
  try{await api('/rest/v1/att_branches?id=eq.'+b.id,{method:'PATCH',auth:true,body:{lat:p.lat,lng:p.lng,radius_m:b.radius_m||150}});await loadBase();brView();toast('تم تحديد موقع الفرع')}catch(_){toast('تعذر الحفظ')}})}
function loadLeaflet(){return window.L?Promise.resolve():new Promise((res,rej)=>{const c=document.createElement('link');c.rel='stylesheet';c.href='https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css';document.head.appendChild(c);const sc=document.createElement('script');sc.src='https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js';sc.onload=res;sc.onerror=rej;document.head.appendChild(sc)})}
function mapSheet(b){if(RO())return;
 const bg=sheet('<h3>موقع فرع '+esc(b.name)+'</h3><div class="sub">ابحث عن عنوان الفرع أو اضغط على الخريطة (أو اسحب الدبوس) لتحديد مكانه، وحدد النطاق المسموح</div><div style="display:flex;gap:8px"><input id="ms" placeholder="مثال: شارع جامعة الدول العربية المهندسين" style="flex:1"><button class="btn sm" id="mg" style="flex:0 0 auto;width:auto">بحث</button></div><div id="mp" style="height:300px;border-radius:16px;margin:10px 0;direction:ltr;background:#e8e8ed"></div><label style="margin-top:0">النطاق المسموح (متر)</label><input id="rd" type="number" inputmode="numeric" value="'+(b.radius_m||150)+'"><div class="hint">لو التليفون برّه النطاق ده، التسجيل بيتقبل ويتعلّم "مشبوه" ويظهر لك.</div><div class="err" id="er"></div><button class="btn" id="sv">حفظ الموقع</button><button class="btn gh" id="cl" style="margin-top:8px">إلغاء</button>');
 bg.querySelector('#cl').onclick=bg.close;
 loadLeaflet().then(()=>{const L=window.L;const has=b.lat!=null;const c0=has?[b.lat,b.lng]:[30.0444,31.2357];
  const mp=L.map(bg.querySelector('#mp'),{zoomControl:true}).setView(c0,has?17:11);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(mp);
  let pos=has?{lat:b.lat,lng:b.lng}:null,mk=null,ci=null;const rad=()=>Math.max(30,Math.min(2000,+bg.querySelector('#rd').value||150));
  const put=(la,ln)=>{pos={lat:la,lng:ln};if(!mk){mk=L.marker([la,ln],{draggable:true}).addTo(mp);mk.on('dragend',()=>{const q=mk.getLatLng();put(q.lat,q.lng)})}else mk.setLatLng([la,ln]);if(!ci)ci=L.circle([la,ln],{radius:rad(),color:'#007aff',fillOpacity:.12}).addTo(mp);else{ci.setLatLng([la,ln]);ci.setRadius(rad())}};
  if(has)put(b.lat,b.lng);
  mp.on('click',e=>put(e.latlng.lat,e.latlng.lng));
  bg.querySelector('#rd').oninput=()=>{if(ci)ci.setRadius(rad())};
  setTimeout(()=>mp.invalidateSize(),300);
  const go=async()=>{const q=bg.querySelector('#ms').value.trim();if(!q)return;try{const r=await (await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=eg&q='+encodeURIComponent(q))).json();if(!r.length){bg.querySelector('#er').textContent='لم يتم العثور على المكان، جرّب كلمات تانية أو اضغط على الخريطة';return}bg.querySelector('#er').textContent='';const la=+r[0].lat,ln=+r[0].lon;mp.setView([la,ln],17);put(la,ln)}catch(_){bg.querySelector('#er').textContent='تعذر البحث (محتاج إنترنت)'}};
  bg.querySelector('#mg').onclick=go;bg.querySelector('#ms').onkeydown=e=>{if(e.key==='Enter')go()};
  bg.querySelector('#sv').onclick=async()=>{if(!pos){bg.querySelector('#er').textContent='اضغط على الخريطة لتحديد المكان الأول';return}
   try{await api('/rest/v1/att_branches?id=eq.'+b.id,{method:'PATCH',auth:true,body:{lat:+pos.lat.toFixed(6),lng:+pos.lng.toFixed(6),radius_m:Math.round(rad())}});await loadBase();bg.close();brView();toast('تم حفظ موقع الفرع')}catch(_){bg.querySelector('#er').textContent='تعذر الحفظ'}}
 }).catch(()=>{bg.querySelector('#mp').innerHTML='<div class="empty">تعذر تحميل الخريطة (محتاج إنترنت)</div>'})}
function getLoc(ms){return new Promise(res=>{if(!navigator.geolocation)return res(null);let d=false;const t=setTimeout(()=>{if(!d){d=true;res(null)}},ms||8000);navigator.geolocation.getCurrentPosition(p=>{if(d)return;d=true;clearTimeout(t);res({lat:p.coords.latitude,lng:p.coords.longitude,acc:p.coords.accuracy})},()=>{if(d)return;d=true;clearTimeout(t);res(null)},{enableHighAccuracy:true,timeout:ms||8000,maximumAge:60000})})}
/* ---- xlsx ---- */
function crcT(){const t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t}
const CT=crcT();function crc(b){let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CT[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
function zip(files){const enc=new TextEncoder(),parts=[],cd=[];let off=0;
 const u16=v=>[v&255,(v>>8)&255],u32=v=>[v&255,(v>>8)&255,(v>>16)&255,(v>>24)&255];
 files.forEach(f=>{const n=enc.encode(f[0]),d=enc.encode(f[1]),c=crc(d);
  const lh=[0x50,0x4b,3,4,...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(c),...u32(d.length),...u32(d.length),...u16(n.length),...u16(0)];
  parts.push(new Uint8Array(lh),n,d);
  cd.push(new Uint8Array([0x50,0x4b,1,2,...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(c),...u32(d.length),...u32(d.length),...u16(n.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(off)]),n);
  off+=lh.length+n.length+d.length});
 let cs=0;cd.forEach(x=>cs+=x.length);
 const end=new Uint8Array([0x50,0x4b,5,6,0,0,0,0,...u16(files.length),...u16(files.length),...u32(cs),...u32(off),0,0]);
 return new Blob([...parts,...cd,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
function monthReportSheet(){const s=M.sm;const def=(s.from||today()).slice(0,7);
 sheet('<h3>تقرير شهري</h3><div class="sub">نفس قالب التصدير المعتاد، بيانات شهر كامل</div><label>الشهر</label><input type="month" id="mm" value="'+def+'"><label>الفرع</label><select id="mbr"><option value="">كل الفروع</option>'+M.branches.map(b=>'<option value="'+b.id+'"'+(String(b.id)===s.branch?' selected':'')+'>'+esc(b.name)+'</option>').join('')+'</select><div class="err" id="mer"></div><button class="btn" id="mx">تحميل Excel</button><button class="btn" id="mp" style="margin-top:8px">تحميل PDF</button><button class="btn gh" id="cl" style="margin-top:8px">إغلاق</button>',(bg,close)=>{
 bg.querySelector('#cl').onclick=close;
 const go=async(kind)=>{const mm=bg.querySelector('#mm').value,er=bg.querySelector('#mer');
  if(!/^\d{4}-\d{2}$/.test(mm)){er.textContent='اختار الشهر الأول';return}
  const bid=bg.querySelector('#mbr').value;er.textContent='جاري التجهيز...';
  const y=+mm.slice(0,4),mo=+mm.slice(5,7);const nm=(mo===12?(y+1)+'-01':y+'-'+String(mo+1).padStart(2,'0'));
  const from=mm+'-01',to=addDays(nm+'-01',-1);
  let p;try{p=await rpc('att_report',{p_from:addDays(from,-1),p_to:addDays(to,1),p_branch:bid?+bid:null},true)||[]}catch(_){er.textContent='تعذر تحميل البيانات';return}
  const sv=[M.rp,M.punches,M.rows];M.rp={from:from,to:to,branch:bid};M.punches=p;buildRows();const rows=M.rows.slice();[M.rp,M.punches,M.rows]=sv;
  const has=new Set(rows.map(w=>w.day+'|'+w.eid));
  M.emps.filter(e=>!bid||String(e.branch_id)===bid).forEach(e=>{let d=from;while(d<=to){const k=M.lv&&M.lv.get(d+'|'+e.id);if(k&&!has.has(d+'|'+e.id))rows.push({day:d,eid:e.id,name:e.name,bid:e.branch_id,req:+e.req_hours||10,ps:[],hours:0,pairs:0,open:false,fin:null,lout:null,diff:null,flags:[],late:0,leave:k==='leave',absent:k==='absent'});d=addDays(d,1)}});
  const sort=id=>(M.branches.find(b=>b.id===id)||{sort:99}).sort;
  rows.sort((a,b)=>a.day<b.day?-1:a.day>b.day?1:sort(a.bid)-sort(b.bid)||a.name.localeCompare(b.name,'ar'));
  er.textContent='';
  if(kind==='x'){exportXlsx(rows,{from:from,to:to,branch:bid},'تقرير-شهري')}else{monthPdf(rows,from,to,bid?bName(+bid):'كل الفروع',bid)}};
 bg.querySelector('#mx').onclick=()=>go('x');bg.querySelector('#mp').onclick=()=>go('p')})}
function monthPdf(rows,from,to,scope,bid){
 const byE=new Map();completeRows(rows,{from:from,to:to,branch:bid}).forEach(w=>{if(!byE.has(w.eid))byE.set(w.eid,[]);byE.get(w.eid).push(w)});
 const f2=x=>Math.round(x*100)/100;let sum='',det='';const S={days:0,h:0,req:0,lv:0,ab:0,lm:0,ln:0};
 byE.forEach((ws,eid)=>{const e=M.emps.find(x=>x.id===eid)||{};let th=0,tr=0,days=0,lm=0,ln=0,lvd=0,abd=0,body='';
  ws.forEach(w=>{const closed=w.pairs>0;if(closed){th+=w.hours;tr+=w.req;days++}else if(w.absent){tr+=w.req;abd++}if(w.leave)lvd++;if(w.late){lm+=w.late;ln++}
   const noRec=!w.ps.length&&!w.leave&&!w.absent;
   const note=(w.leave?'إجازة معتمدة':w.absent?'غياب':noRec?'بدون تسجيل':'')+(w.flags.length?(w.leave||w.absent||noRec?' | ':'')+w.flags.join(' | '):'');
   const rst=w.leave?' style="background:#f3e8fd"':w.absent?' style="background:#ffe3e0"':noRec?' style="color:#8e8e93"':'';
   body+='<tr'+rst+'><td>'+w.day+'</td><td>'+esc(w.ps.length?bName((w.ps[0]||{}).branch_id):bName(w.bid))+'</td><td>'+(w.fin?tm(w.fin):'')+'</td><td>'+(w.lout?tm(w.lout):'')+'</td><td>'+(closed?f2(w.hours):'')+'</td><td>'+((closed||w.absent)?w.req:'')+'</td><td>'+(closed?f2(w.hours-w.req):'')+'</td><td>'+(w.late||'')+'</td><td>'+esc(note)+'</td></tr>'});
  body+='<tr class="tot"><td>الإجمالي</td><td></td><td></td><td></td><td>'+f2(th)+'</td><td>'+f2(tr)+'</td><td>'+f2(th-tr)+'</td><td>'+(lm||'')+'</td><td>'+days+' يوم'+(ln?' · تأخير '+ln+' يوم':'')+(lvd?' · إجازة '+lvd:'')+(abd?' · غياب '+abd:'')+'</td></tr>';
  sum+='<tr><td>'+esc(ws[0].name)+'</td><td>'+esc(bName(e.branch_id||ws[0].bid))+'</td><td>'+days+'</td><td>'+f2(th)+'</td><td>'+f2(tr)+'</td><td>'+f2(th-tr)+'</td><td>'+lvd+'</td><td>'+abd+'</td><td>'+lm+'</td><td>'+ln+'</td></tr>';
  S.days+=days;S.h+=th;S.req+=tr;S.lv+=lvd;S.ab+=abd;S.lm+=lm;S.ln+=ln;
  det+='<h3>'+esc(ws[0].name)+'</h3><table><thead><tr><th>التاريخ</th><th>فرع التسجيل</th><th>حضور</th><th>انصراف</th><th>ساعات العمل</th><th>المطلوب</th><th>الفرق</th><th>تأخير (دقيقة)</th><th>ملاحظات</th></tr></thead><tbody>'+body+'</tbody></table>'});
 sum+='<tr class="tot"><td>الإجمالي</td><td></td><td>'+S.days+'</td><td>'+f2(S.h)+'</td><td>'+f2(S.req)+'</td><td>'+f2(S.h-S.req)+'</td><td>'+S.lv+'</td><td>'+S.ab+'</td><td>'+S.lm+'</td><td>'+S.ln+'</td></tr>';
 let pr=document.getElementById('printrep');if(!pr){pr=document.createElement('div');pr.id='printrep';document.body.appendChild(pr)}
 pr.innerHTML='<h2>تقرير الحضور الشهري</h2><div class="psub">'+esc(scope)+' · من '+from+' إلى '+to+'</div><h3>الملخص</h3><table><thead><tr><th>الموظف</th><th>الفرع الأساسي</th><th>أيام العمل</th><th>إجمالي الساعات</th><th>الساعات المطلوبة</th><th>الفرق (زيادة/نقص)</th><th>أيام إجازة</th><th>أيام غياب</th><th>دقائق التأخير</th><th>أيام التأخير</th></tr></thead><tbody>'+sum+'</tbody></table>'+det+'<div class="pfoot">صناع السعادة · حضور · الإصدار '+APPV+'</div>';
 document.body.classList.add('prep');window.onafterprint=()=>document.body.classList.remove('prep');window.print();setTimeout(()=>document.body.classList.remove('prep'),4000)}
function completeRows(rows,r){
 rows=rows.slice();const has=new Set(rows.map(w=>w.day+'|'+w.eid));
 if(M.lv)M.lv.forEach((k,key)=>{const i=key.lastIndexOf('|');const d=key.slice(0,i),eid=key.slice(i+1);
  if(d<r.from||d>r.to||has.has(key))return;const e=M.emps.find(x=>x.id===eid);if(!e)return;if(r.branch&&String(e.branch_id)!==String(r.branch))return;
  rows.push({day:d,eid:eid,name:e.name,bid:e.branch_id,req:+e.req_hours||10,ps:[],hours:0,pairs:0,open:false,fin:null,lout:null,diff:null,flags:[],late:0,leave:k==='leave',absent:k==='absent'});has.add(key)});
 if(r.from!==r.to){const t=today(),tto=r.to<t?r.to:t;const seen=new Set(rows.map(w=>w.eid));
  seen.forEach(eid=>{const e=M.emps.find(x=>x.id===eid);if(!e)return;let d=r.from;while(d<=tto){const k=d+'|'+eid;if(!has.has(k)){has.add(k);rows.push({day:d,eid:eid,name:e.name,bid:e.branch_id,req:+e.req_hours||10,ps:[],hours:0,pairs:0,open:false,fin:null,lout:null,diff:null,flags:[],late:0,leave:false,absent:false})}d=addDays(d,1)}})}
 const sort=id=>(M.branches.find(b=>b.id===id)||{sort:99}).sort;
 rows.sort((a,b)=>a.day<b.day?-1:a.day>b.day?1:sort(a.bid)-sort(b.bid)||a.name.localeCompare(b.name,'ar'));
 return rows}
function exportXlsx(RWS,RR,FN){
 const r=RR||M.rp,col=i=>String.fromCharCode(65+i);
 const cell=(v,i,ri,st)=>{if(typeof v==='number')return '<c r="'+col(i)+(ri+1)+'" s="'+(st||2)+'"><v>'+v+'</v></c>';return '<c r="'+col(i)+(ri+1)+'" t="inlineStr"'+(st?' s="'+st+'"':'')+'><is><t xml:space="preserve">'+esc(v)+'</t></is></c>'};
 const row=(a,ri,st)=>'<row r="'+(ri+1)+'">'+a.map((v,i)=>cell(v,i,ri,st)).join('')+'</row>';
 const wsx=(rows,widths)=>'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"/></sheetViews><cols>'+widths.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols><sheetData>'+rows.join('')+'</sheetData></worksheet>';
 const byE=new Map();completeRows(RWS||M.rows,r).forEach(w=>{if(!byE.has(w.eid))byE.set(w.eid,[]);byE.get(w.eid).push(w)});
 const sheets=[];const used=new Set();
 const nm=n=>{let b=String(n).replace(/[\[\]:*?\/\\]/g,' ').trim().slice(0,28)||'موظف',x=b,k=2;while(used.has(x)){x=b.slice(0,26)+' '+k++}used.add(x);return x};
 const sumRows=[row(['الموظف','الفرع الأساسي','أيام العمل','إجمالي الساعات','الساعات المطلوبة','الفرق (زيادة/نقص)','أيام إجازة','أيام غياب','دقائق التأخير','أيام التأخير'],0,1)];let si=1;const S={days:0,h:0,req:0,lv:0,ab:0,lm:0,ln:0};
 const empSheets=[];
 byE.forEach((ws,eid)=>{const e=M.emps.find(x=>x.id===eid)||{};const name=ws[0].name;const rows=[row(['التاريخ','فرع التسجيل','حضور','انصراف','ساعات العمل','المطلوب','الفرق','تأخير (دقيقة)','ملاحظات'],0,1)];let th=0,tr=0,days=0,lm=0,ln=0,lvd=0,abd=0;
  ws.forEach((w,i)=>{const bn=w.ps.length?bName((w.ps[0]||{}).branch_id):bName(w.bid);const closed=w.pairs>0;if(closed){th+=w.hours;tr+=w.req;days++}else if(w.absent){tr+=w.req;abd++}if(w.leave)lvd++;if(w.late){lm+=w.late;ln++}
   const noRec=!w.ps.length&&!w.leave&&!w.absent;
   const note=(w.leave?'إجازة معتمدة':w.absent?'غياب':noRec?'بدون تسجيل':'')+(w.flags.length?(w.leave||w.absent||noRec?' | ':'')+w.flags.join(' | '):'');
   const st=w.leave?5:w.absent?6:noRec?8:undefined;
   rows.push(row([w.day,bn,w.fin?tm(w.fin):'',w.lout?tm(w.lout):'',closed?Math.round(w.hours*100)/100:'',(closed||w.absent)?w.req:'',closed?Math.round((w.hours-w.req)*100)/100:'',w.late||'',note],i+1,st))});
  rows.push(row(['الإجمالي','','','',Math.round(th*100)/100,Math.round(tr*100)/100,Math.round((th-tr)*100)/100,lm||'',days+' يوم'+(ln?' · تأخير '+ln+' يوم':'')],ws.length+1,7));
  sumRows.push(row([name,bName(e.branch_id||ws[0].bid),days,Math.round(th*100)/100,Math.round(tr*100)/100,Math.round((th-tr)*100)/100,lvd,abd,lm,ln],si++));
  S.days+=days;S.h+=th;S.req+=tr;S.lv+=lvd;S.ab+=abd;S.lm+=lm;S.ln+=ln;
  empSheets.push([nm(name),wsx(rows,[13,18,11,11,13,11,11,13,40])])});
 sumRows.push(row(['الإجمالي','',S.days,Math.round(S.h*100)/100,Math.round(S.req*100)/100,Math.round((S.h-S.req)*100)/100,S.lv,S.ab,S.lm,S.ln],si,7));
 sheets.push([nm('ملخص'),wsx(sumRows,[26,18,12,16,16,18,12,12,14,12])]);empSheets.forEach(x=>sheets.push(x));
 const n=sheets.length;
 const files=[
 ['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>'],
 ['_rels/.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
 ['xl/workbook.xml','<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'+sheets.map((s,i)=>'<sheet name="'+esc(s[0])+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>'],
 ['xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+sheets.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'<Relationship Id="rId'+(n+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
 ['xl/styles.xml','<?xml version="1.0" encoding="UTF-8"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="0.00"/></numFmts><fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><sz val="11"/><color rgb="FF8E8E93"/><name val="Calibri"/></font></fonts><fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF007AFF"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF3E8FD"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFE3E0"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE3F0FF"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="9"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyNumberFormat="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="3" borderId="0" xfId="0" applyFill="1" applyNumberFormat="1"/><xf numFmtId="164" fontId="0" fillId="4" borderId="0" xfId="0" applyFill="1" applyNumberFormat="1"/><xf numFmtId="164" fontId="2" fillId="5" borderId="0" xfId="0" applyFont="1" applyFill="1" applyNumberFormat="1"/><xf numFmtId="164" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyNumberFormat="1"/></cellXfs></styleSheet>']];
 sheets.forEach((s,i)=>files.push(['xl/worksheets/sheet'+(i+1)+'.xml',s[1]]));
 const b=zip(files),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=(FN||'attendance')+'-'+r.from+(r.to!==r.from?'_'+r.to:'')+'.xlsx';document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(a.href)},1500)}
/* ---------- boot ---------- */
const PHC={};
async function signPhotos(names){const now=Date.now(),need=[];(names||[]).forEach(n=>{if(n&&String(n).length>3&&(!PHC[n]||PHC[n].exp<now+12e4)&&need.indexOf(n)<0)need.push(n)});
 if(!need.length||!AUTH||!AUTH.access_token)return;
 try{await ensureTok();const h={'Content-Type':'application/json',apikey:KEY,Authorization:'Bearer '+AUTH.access_token};
  const r=await fetch(URL_+'/storage/v1/object/sign/att-photos',{method:'POST',headers:h,body:JSON.stringify({expiresIn:3600,paths:need})});
  if(!r.ok)return;const j=await r.json();
  (j||[]).forEach(x=>{if(x&&x.signedURL&&x.path)PHC[x.path]={u:URL_+'/storage/v1'+x.signedURL,exp:now+354e4}})}catch(_){}}
const PH_URL=n=>{const c=n&&PHC[n];return c&&c.u?c.u:''};
function phSrc(e){if(!e)return'';if(e.photo_b64)return'data:image/jpeg;base64,'+e.photo_b64;return PH_URL(e.photo)}
function avHtml(e,cls){const s=phSrc(e);return s?'<span class="'+(cls||'av')+'" style="background:#eee url('+s+') center/cover;color:transparent">.</span>':'<span class="'+(cls||'av')+'">'+esc(initial(e?e.name:'?'))+'</span>'}
function blobB64(b){return new Promise(res=>{try{const f=new FileReader();f.onload=()=>{const s=String(f.result||'');res(s.slice(s.indexOf(',')+1)||null)};f.onerror=()=>res(null);f.readAsDataURL(b)}catch(_){res(null)}})}
function rndName(p){const a=new Uint8Array(12);crypto.getRandomValues(a);return p+'_'+Array.from(a,x=>x.toString(16).padStart(2,'0')).join('')+'.jpg'}
async function upPhoto(blob,prefix){if(!blob)return null;const n=rndName(prefix);try{const h={apikey:KEY,'Content-Type':'image/jpeg','x-upsert':'false'};if(AUTH&&AUTH.access_token&&prefix==='e'){await ensureTok();h.Authorization='Bearer '+AUTH.access_token}
 const r=await fetch(URL_+'/storage/v1/object/att-photos/'+n,{method:'POST',headers:h,body:blob});return r.ok?n:null}catch(_){return null}}
function snap(video){return new Promise(res=>{try{const w=video.videoWidth,h=video.videoHeight;if(!w){return res(null)}const s=Math.min(1,260/w);const c=document.createElement('canvas');c.width=Math.round(w*s);c.height=Math.round(h*s);c.getContext('2d').drawImage(video,0,0,c.width,c.height);c.toBlob(b=>res(b),'image/jpeg',.6)}catch(_){res(null)}})}
async function openCam(){if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw new Error('nocam');return navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false})}
function camErrTxt(e){return e&&e.name==='NotAllowedError'?'الكاميرا مقفولة. افتح إعدادات المتصفح واختار سماح للكاميرا لهذا الموقع، أو سجّل باسمك.':'تعذر تشغيل الكاميرا. سجّل باسمك.'}
/* camera overlay: returns {video,stop,say} */
async function camOverlay(title){const d=document.createElement('div');d.className='camov';
 d.innerHTML='<div class="cam-top"><b>'+esc(title)+'</b><button class="cam-x" id="cx" aria-label="إغلاق">✕</button></div><div class="cam-box"><video playsinline muted autoplay></video><div class="cam-oval" id="co"></div></div><div class="cam-msg" id="cm">جاري تشغيل الكاميرا…</div><div class="cam-sub" id="cs2"></div><div class="cam-foot" id="cf"></div>';
 document.body.appendChild(d);const v=d.querySelector('video');let stream=null,alive=true;
 const o={d,video:v,say:(t,s,c)=>{const m=d.querySelector('#cm');m.textContent=t;m.style.color=c||'#fff';d.querySelector('#cs2').textContent=s||''},oval:c=>{d.querySelector('#co').style.borderColor=c},foot:h=>{d.querySelector('#cf').innerHTML=h},stop:()=>{alive=false;if(stream)stream.getTracks().forEach(t=>t.stop());d.remove()},get alive(){return alive},onclose:null};
 d.querySelector('#cx').onclick=()=>{o.stop();if(o.onclose)o.onclose()};
 try{stream=await openCam();v.srcObject=stream;await v.play().catch(()=>{});await new Promise(r=>{if(v.videoWidth)r();else v.onloadedmetadata=r;setTimeout(r,2500)})}catch(e){o.stop();throw e}
 return o}
async function leaveReq(id){const e=K.emps.find(x=>x.id===id);if(!e)return;
 const stt={pending:['بانتظار الموافقة','#d9730d'],approved:['اتوافق عليها','#1f9d4a'],rejected:['اترفضت','#d93025']};
 const fd=d=>new Intl.DateTimeFormat('ar-EG',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'));
 const bg=sheet('<h3>طلب إجازة</h3><div class="sub">'+esc(e.name)+'</div><label>يوم الإجازة</label><input type="date" id="ld" min="'+today()+'" max="'+addDays(today(),60)+'" value="'+addDays(today(),1)+'"><div class="hint">الطلب بيوصل للمدير وهو اللي بيوافق. الإجازة بتتحسب بعد الموافقة بس.</div><div class="err" id="er"></div><button class="btn" id="ls" style="background:#8a3fc0">إرسال الطلب</button><div id="lh"></div><button class="btn gh" id="lc" style="margin-top:8px">إغلاق</button>');
 bg.querySelector('#lc').onclick=bg.close;
 const hist=async()=>{let r=[];try{r=await rpc('att_my_requests',{p_code:K.code,p_employee:id})||[]}catch(_){}bg.querySelector('#lh').innerHTML=r.length?'<div class="sectl">طلباتك</div><div class="grp">'+r.map(x=>'<div class="gr" style="cursor:default;min-height:48px;font-size:14px"><span>'+fd(x.day)+'</span><span style="flex:1"></span><span class="pill" style="color:'+stt[x.status][1]+'">'+stt[x.status][0]+'</span></div>').join('')+'</div>':''};
 hist();
 bg.querySelector('#ls').onclick=async()=>{const d=bg.querySelector('#ld').value,er=bg.querySelector('#er');er.textContent='';if(!d)return;const b=bg.querySelector('#ls');b.disabled=true;
  try{const r=await rpc('att_request_leave',{p_code:K.code,p_employee:id,p_day:d});
   if(r&&r.ok){toast('تم إرسال الطلب');hist()}else er.textContent=r&&r.err==='already'?'اليوم ده متسجل له إجازة أو غياب':r&&r.err==='date'?'اختار يوم من النهارده لحد ٦٠ يوم':'تعذر الإرسال'}catch(_){er.textContent='تعذر الإرسال، تأكد من الإنترنت'}b.disabled=false}}
/* manual punch: try to take a quiet evidence photo (never blocks) */
async function quietPhoto(){try{if(!LS.get('att_camok'))return null;const c=await camOverlay('');c.d.style.cssText='position:fixed;left:-9999px;width:2px;height:2px;opacity:0';await new Promise(r=>setTimeout(r,700));const b=await snap(c.video);c.stop();return b}catch(_){return null}}
/* ---- month calendar (manager) ---- */
function dayMark(e,ds,cur,cb){if(RO())return;
 const nm=new Intl.DateTimeFormat('ar-EG',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(ds+'T12:00:00Z'));
 const bg=sheet('<h3>'+esc(e.name)+'</h3><div class="sub">'+nm+'<br>الحالة الحالية: '+(cur==='leave'?'إجازة':cur==='absent'?'غياب':'بدون تسجيل')+'</div><button class="btn" id="dl" style="background:#8a3fc0">إجازة (خارج المطلوب)</button><button class="btn rd" id="da" style="margin-top:8px">غياب (بيتحسب ناقص)</button><button class="btn gh" id="dn" style="margin-top:8px">بدون تسجيل (إلغاء)</button><button class="btn gh" id="dc" style="margin-top:8px">إغلاق</button><div class="err" id="er"></div>');
 bg.querySelector('#dc').onclick=bg.close;
 const go=async k=>{try{if(k)await api('/rest/v1/att_leaves?on_conflict=employee_id,day',{method:'POST',auth:true,prefer:'resolution=merge-duplicates,return=minimal',body:[{employee_id:e.id,day:ds,kind:k}]});else await api('/rest/v1/att_leaves?employee_id=eq.'+e.id+'&day=eq.'+ds,{method:'DELETE',auth:true});await loadBase();bg.close();cb&&cb()}catch(_){bg.querySelector('#er').textContent='تعذر الحفظ'}};
 bg.querySelector('#dl').onclick=()=>go('leave');bg.querySelector('#da').onclick=()=>go('absent');bg.querySelector('#dn').onclick=()=>go('')}
function monthSheet(e){
 const t=today();let ym=t.slice(0,7);
 const bg=sheet('');
 const draw=async()=>{const [y,m]=ym.split('-').map(Number);const last=new Date(Date.UTC(y,m,0)).getUTCDate();const from=ym+'-01',to=ym+'-'+String(last).padStart(2,'0');
  bg.querySelector('.sheet').innerHTML='<div class="empty">جاري التحميل…</div>';
  let rows=[];try{rows=(await rpc('att_report',{p_from:from,p_to:to,p_branch:null},true)||[]).filter(p=>p.employee_id===e.id)}catch(_){}
  const LV=new Map();try{((await api('/rest/v1/att_leaves?employee_id=eq.'+e.id+'&day=gte.'+from+'&day=lte.'+to+'&select=day,kind',{auth:true}))||[]).forEach(x=>LV.set(x.day,x.kind||'leave'))}catch(_){}
  const by={};rows.forEach(p=>{(by[p.day]=by[p.day]||[]).push(p)});
  let days=0,tot=0,inc=0,lvn=0,abn=0,lateM=0,lateN=0;const cells=[];
  const first=new Date(Date.UTC(y,m-1,1)).getUTCDay();for(let i=0;i<first;i++)cells.push('<i></i>');
  for(let d=1;d<=last;d++){const ds=ym+'-'+String(d).padStart(2,'0');const ps=(by[ds]||[]).slice().sort((a,b)=>a.at<b.at?-1:1);let cls='',ic='';
   if(ps.length){{const fi=ps.find(p=>p.kind==='in');const L=fi?lateOf(e.start_time,e.grace_min,fi.at):0;if(L){lateM+=L;lateN++}}let open=null,h=0,pairs=0;ps.forEach(p=>{if(p.kind==='in')open=p;else if(open){h+=(new Date(p.at)-new Date(open.at))/36e5;pairs++;open=null}});
    if(pairs&&!open){cls='ok';ic='✓';days++;tot+=h}else{cls='warn';ic='!';inc++}}
   else if(LV.get(ds)==='leave'){cls='lv';ic='إ';lvn++}else if(LV.get(ds)==='absent'){cls='ab';ic='غ';abn++}else if(ds<t){cls='no';ic='–'}
   cells.push('<b class="cd '+cls+(ds===t?' td':'')+'" data-day="'+ds+'"><span>'+d+'</span><em>'+ic+'</em></b>')}
  const reqT=(days+abn)*(+e.req_hours||0),diff=tot-reqT;const mn=new Intl.DateTimeFormat('ar-EG',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(y,m-1,1)));
  bg.querySelector('.sheet').innerHTML='<h3>'+esc(e.name)+'</h3>'+(e.job?'<div style="margin-bottom:6px;text-align:center">'+jobPill(e.job)+'</div>':'')+'<div class="sub">ملخص الحضور الشهري</div><div class="mnav"><button class="ico" id="pv">›</button><b>'+mn+'</b><button class="ico" id="nx">‹</button></div><div class="stats" style="grid-template-columns:repeat(2,1fr)"><div class="st b"><b>'+hm(tot)+'</b><span>ساعات الشغل</span></div><div class="st p" style="background:#f3e8fd;color:#8a3fc0"><b>'+hm(reqT)+'</b><span>المطلوب ('+(days+abn)+' يوم × '+hm(+e.req_hours)+')</span></div><div class="st g"><b>'+days+'</b><span>أيام كاملة</span></div><div class="st '+(diff<0?'o':'g')+'"><b>'+((days+abn)?sg(diff):'—')+'</b><span>الفرق</span></div></div>'+(lateM?'<div class="hint" style="text-align:center;color:#d9730d;font-weight:600">تأخير: '+lateM+' دقيقة في '+lateN+' يوم</div>':'')+(inc?'<div class="hint" style="text-align:center">'+inc+' يوم ناقص (مش داخل في الحساب)</div>':'')+'<div class="cal"><span>ح</span><span>ن</span><span>ث</span><span>ر</span><span>خ</span><span>ج</span><span>س</span>'+cells.join('')+'</div><div class="hint">✓ حضور وانصراف · ! تسجيل ناقص · إ إجازة (خارج المطلوب) · غ غياب (بيتحسب ناقص) · – بدون تسجيل'+(lvn?' · إجازات: '+lvn:'')+(abn?' · غياب: '+abn:'')+(RO()?'':'<br>اضغط على يوم بدون تسجيل لتحويله غياب أو إجازة')+'</div><button class="btn gh" id="cl" style="margin-top:6px">إغلاق</button>';
  bg.querySelector('#cl').onclick=bg.close;
  const sh=n=>{const dt=new Date(Date.UTC(y,m-1+n,1));ym=dt.toISOString().slice(0,7);draw()};if(!RO())bg.querySelectorAll('.cd[data-day]').forEach(c=>{if(c.classList.contains('ok')||c.classList.contains('warn'))return;c.onclick=()=>dayMark(e,c.dataset.day,LV.get(c.dataset.day)||'',draw)});bg.querySelector('#pv').onclick=()=>sh(-1);bg.querySelector('#nx').onclick=()=>sh(1)};
 draw()}


function splash(){let d=document.getElementById('ps');
 if(!d){d=document.createElement('div');d.className='splash';d.id='ps';d.innerHTML='<div class="sp-card"><img src="logo.jpg" alt=""></div><div class="sp-name">'+CO+'</div><div class="sp-sub">'+NAME+'</div><div class="sp-bar"><i></i></div>';document.body.appendChild(d)}
 setTimeout(killSplash,2600)}
function killSplash(){const d=document.getElementById('ps');if(!d||d.classList.contains('out'))return;d.classList.add('out');setTimeout(()=>{if(d.parentNode)d.remove()},520)}
function route(){document.querySelectorAll('.sheet-bg,.done').forEach(x=>x.remove());if(location.hash.indexOf('#/m')===0)manager();else kiosk()}
window.addEventListener('hashchange',route);
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
splash();setTimeout(killSplash,4000);const t0=Date.now();linkFromUrl().then(route,route).then(()=>setTimeout(killSplash,Math.max(0,1500-(Date.now()-t0))),()=>setTimeout(killSplash,1500));loadPend();
})();

/* theme */
function applyTheme(){let t='light';try{t=JSON.parse(localStorage.getItem('att_theme')||'"light"')}catch(_){}const de=document.documentElement;de.classList.remove('dark','light');de.classList.add(t==='dark'?'dark':'light')}
try{LS.del('att_fc');LS.del('att_fa_warm')}catch(_){}
applyTheme();try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>applyTheme())}catch(_){}

/* auto-update: bypass HTTP cache and old service worker caches */

(function(){if(!('fetch' in window))return;
 const chkUpd=()=>fetch('./index.html?c='+Date.now(),{cache:'no-store'}).then(r=>r.text()).then(async t=>{const m=t.match(/app\.js\?v=(\d+)/);
  if(m&&+m[1]>APPV){try{const ks=await caches.keys();await Promise.all(ks.map(k=>caches.delete(k)));const rg=await navigator.serviceWorker.getRegistrations();await Promise.all(rg.map(g=>g.unregister()))}catch(_){}
   if(!sessionStorage.getItem('att_upd')){sessionStorage.setItem('att_upd','1');location.replace(location.pathname+'?u='+Date.now()+location.hash)}}}).catch(()=>{});
 chkUpd();setInterval(chkUpd,30*60*1000);
 if(navigator.serviceWorker)navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!sessionStorage.getItem('att_cc')){sessionStorage.setItem('att_cc','1');location.reload()}})})();
