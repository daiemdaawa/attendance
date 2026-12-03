(function(){
'use strict';
const C=window.APP_CONFIG,KEY=C.supabaseAnonKey,URL_=C.supabaseUrl,TZ='Africa/Cairo';
const $app=document.getElementById('app');
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(_){return null}},set(k,v){localStorage.setItem(k,JSON.stringify(v))},del(k){localStorage.removeItem(k)}};
const CO='صناع السعادة';
const LOGO='<svg viewBox="0 0 48 48" fill="none"><rect x="8" y="8" width="32" height="32" rx="7" stroke="#fbf4ee" stroke-width="2.2"/><path d="M8 20h32M8 30h32M20 8v32M30 8v32" stroke="#fbf4ee" stroke-width="1.6" opacity=".7"/></svg>';
/* ---------- time ---------- */
const fT=new Intl.DateTimeFormat('en-US',{timeZone:TZ,hour:'numeric',minute:'2-digit',hour12:true});
const fD=new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'});
const fDW=new Intl.DateTimeFormat('ar-EG-u-nu-latn',{timeZone:TZ,weekday:'long',day:'numeric',month:'long'});
function tm(iso){if(!iso)return'';return fT.format(new Date(iso)).replace('AM','ص').replace('PM','م')}
function dayOf(iso){return fD.format(new Date(iso))}
function today(){return fD.format(new Date())}
function addDays(d,n){const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)}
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
/* ======================= KIOSK ======================= */
let K={code:LS.get('att_code'),branch:LS.get('att_branch'),emps:[],q:'',busy:false};
let clockT=null;
async function kiosk(){
 if(clockT){clearInterval(clockT);clockT=null}
 if(!K.code){return linkScreen()}
 $app.innerHTML='<div class="top"><div><div class="co">'+CO+'</div><h1 id="bn">'+esc(K.branch||'')+'</h1></div><button class="ico" id="gear" aria-label="إعدادات"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.900 4.900l2.100 2.100M17 17l2.100 2.100M4.900 19.100L7 17M17 7l2.100-2.100"/></svg></button></div><div class="wrap"><div class="clock"><b id="clk"></b><span id="dt"></span></div><input id="q" placeholder="ابحث عن اسمك" autocomplete="off"><div style="height:14px"></div><div id="list"><div class="empty">جاري التحميل…</div></div></div>';
 const tick=()=>{const c=document.getElementById('clk');if(!c){clearInterval(clockT);return}const tt=tm(new Date().toISOString()).split(' ');c.innerHTML=tt[0]+' <i style="font-size:20px;color:#86868b;font-style:normal">'+(tt[1]||'')+'</i>';document.getElementById('dt').textContent=fDW.format(new Date())};
 tick();clockT=setInterval(tick,15000);
 document.getElementById('gear').onclick=kioskSettings;
 document.getElementById('q').oninput=e=>{K.q=e.target.value;drawList()};
 await loadEmps();
}
async function loadEmps(){
 try{const r=await rpc('att_open',{p_code:K.code});
  if(!r){LS.del('att_code');K.code=null;toast('كود الفرع لم يعد صالحًا');return linkScreen()}
  K.branch=r.branch.name;LS.set('att_branch',K.branch);const bn=document.getElementById('bn');if(bn)bn.textContent=K.branch;K.emps=r.employees||[];drawList()}
 catch(e){const l=document.getElementById('list');if(l)l.innerHTML='<div class="empty">لا يوجد اتصال بالإنترنت<br><br><button class="btn sm" id="rt">إعادة المحاولة</button></div>';const b=document.getElementById('rt');if(b)b.onclick=loadEmps}}
function drawList(){const l=document.getElementById('list');if(!l)return;const q=K.q.trim();
 const a=K.emps.filter(e=>!q||e.name.includes(q));
 if(!K.emps.length){l.innerHTML='<div class="empty">لا يوجد موظفون في هذا الفرع بعد.<br>يضيفهم المدير من شاشة الموظفين.</div>';return}
 if(!a.length){l.innerHTML='<div class="empty">لا نتائج</div>';return}
 l.innerHTML=a.map(e=>{const k=e.last_kind;const s=k==='in'?'<span class="st in">حضر '+tm(e.last_at)+'</span>':k==='out'?'<span class="st out">انصرف '+tm(e.last_at)+'</span>':'';
  return '<button class="emp" data-id="'+e.id+'"><span class="av">'+esc(initial(e.name))+'</span><span class="nm">'+esc(e.name)+'</span>'+s+'<span class="dot '+(k||'')+'"></span></button>'}).join('');
 l.querySelectorAll('.emp').forEach(b=>b.onclick=()=>empSheet(b.dataset.id))}
function empSheet(id){const e=K.emps.find(x=>x.id===id);if(!e)return;
 const lk=e.last_kind;
 sheet('<h3>'+esc(e.name)+'</h3><div class="sub">'+(lk==='in'?'آخر تسجيل اليوم: حضور '+tm(e.last_at):lk==='out'?'آخر تسجيل اليوم: انصراف '+tm(e.last_at):'لم تسجل اليوم بعد')+'</div><div class="big"><button class="in '+(lk==='in'?'dim':'')+'" data-k="in">حضور</button><button class="out '+(lk!=='in'?'dim':'')+'" data-k="out">انصراف</button></div><button class="btn gh" id="cx">إلغاء</button>',(bg,close)=>{
  bg.querySelector('#cx').onclick=close;
  bg.querySelectorAll('[data-k]').forEach(b=>b.onclick=async()=>{if(K.busy)return;K.busy=true;bg.querySelectorAll('button').forEach(x=>x.disabled=true);
   try{const r=await rpc('att_punch',{p_code:K.code,p_employee:id,p_kind:b.dataset.k});
    if(r&&r.ok){close();done(r)}
    else if(r&&r.error==='dup'){toast('تم تسجيل نفس العملية قبل أقل من دقيقة');close()}
    else{toast('تعذر التسجيل، حدّث الصفحة وحاول مرة أخرى');close();loadEmps()}}
   catch(_){toast('لا يوجد اتصال، لم يتم التسجيل. حاول مرة أخرى');bg.querySelectorAll('button').forEach(x=>x.disabled=false)}
   K.busy=false})})}
function done(r){const i=r.kind==='in';const d=document.createElement('div');d.className='done';
 d.innerHTML='<div class="ck" style="background:'+(i?'var(--gr)':'var(--rd)')+'">✓</div><h2>تم تسجيل '+(i?'الحضور':'الانصراف')+'</h2><p>'+esc(r.name)+'</p><p style="margin-top:6px;font-size:30px;font-weight:300;color:var(--tx)">'+tm(r.at)+'</p>';
 document.body.appendChild(d);const go=()=>{d.remove();loadEmps()};d.onclick=go;setTimeout(go,3500)}
function linkScreen(){
 $app.innerHTML='<div class="wrap"><div class="hero"><div class="logo">'+LOGO+'</div><h2>'+CO+'</h2><p>الحضور والانصراف</p></div><label>كود الفرع</label><input id="cd" inputmode="numeric" autocomplete="off" placeholder="٨ أرقام" style="text-align:center;font-size:22px;letter-spacing:4px"><div class="err" id="er"></div><div style="height:6px"></div><button class="btn" id="go">ربط التليفون بالفرع</button><div style="text-align:center;margin-top:14px"><a class="lnk" href="#/m">دخول المدير</a></div></div>';
 const go=async()=>{const v=document.getElementById('cd').value.replace(/[^0-9٠-٩]/g,'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));const er=document.getElementById('er');
  if(v.length!==8){er.textContent='الكود ٨ أرقام';return}
  try{const r=await rpc('att_open',{p_code:v});if(!r){er.textContent='الكود غير صحيح';return}K.code=v;K.branch=r.branch.name;LS.set('att_code',v);LS.set('att_branch',K.branch);kiosk()}catch(_){er.textContent='لا يوجد اتصال بالإنترنت'}};
 document.getElementById('go').onclick=go;document.getElementById('cd').onkeydown=e=>{if(e.key==='Enter')go()}}
function kioskSettings(){sheet('<h3>إعدادات الجهاز</h3><div class="sub">'+esc(K.branch)+'</div><label>اكتب كود الفرع لفك الربط</label><input id="uc" inputmode="numeric" style="text-align:center;letter-spacing:3px"><div class="err" id="ue"></div><button class="btn rd" id="ub">فك ربط التليفون</button><div style="text-align:center;margin-top:8px"><a class="lnk" href="#/m">دخول المدير</a></div>',(bg,close)=>{
 bg.querySelector('#ub').onclick=()=>{if(bg.querySelector('#uc').value.trim()===K.code){LS.del('att_code');LS.del('att_branch');K.code=null;close();kiosk()}else bg.querySelector('#ue').textContent='الكود غير صحيح'}})}
/* ======================= MANAGER ======================= */
let M={tab:'home',branches:[],emps:[],rp:{from:null,to:null,branch:''},rows:[],punches:[],eb:''};
async function manager(){
 if(clockT){clearInterval(clockT);clockT=null}
 if(!AUTH){return mLogin()}
 try{await ensureTok();const ok=await rpc('att_is_manager',{},true);if(!ok){return mLogin('هذا الحساب غير مصرح له بدخول المدير',true)}}
 catch(e){if(e.status===401||e.status===400){AUTH=null;LS.del('att_auth');return mLogin()}$app.innerHTML='<div class="wrap"><div class="empty">لا يوجد اتصال بالإنترنت<br><br><button class="btn sm" onclick="location.reload()">إعادة المحاولة</button></div></div>';return}
 if(!M.rp.from){M.rp.from=M.rp.to=today()}
 await loadBase();mShell()}
function mLogin(msg,bad){
 if(bad){AUTH=null;LS.del('att_auth')}
 $app.innerHTML='<div class="wrap"><div class="hero"><div class="logo">'+LOGO+'</div><h2>'+CO+'</h2><p>دخول المدير</p></div><label>البريد الإلكتروني</label><input id="em" type="email" autocomplete="username" style="direction:ltr;text-align:left"><label>كلمة المرور</label><input id="pw" type="password" autocomplete="current-password" style="direction:ltr;text-align:left"><div class="err" id="er">'+esc(msg||'')+'</div><div style="height:6px"></div><button class="btn" id="go">دخول</button><div style="text-align:center;margin-top:14px"><a class="lnk" href="#/">رجوع لشاشة الفرع</a></div></div>';
 const go=async()=>{const er=document.getElementById('er');er.textContent='';const b=document.getElementById('go');b.disabled=true;
  try{const j=await api('/auth/v1/token?grant_type=password',{method:'POST',body:{email:document.getElementById('em').value.trim(),password:document.getElementById('pw').value}});saveAuth(j);manager()}
  catch(e){er.textContent=e.status===400?'البريد أو كلمة المرور غير صحيحة':'تعذر الدخول، تأكد من الاتصال';b.disabled=false}};
 document.getElementById('go').onclick=go;document.getElementById('pw').onkeydown=e=>{if(e.key==='Enter')go()}}
async function loadBase(){const [b,e]=await Promise.all([api('/rest/v1/att_branches?select=*&order=sort',{auth:true}),api('/rest/v1/att_employees?select=*&order=name',{auth:true})]);M.branches=b;M.emps=e;if(!M.eb&&b.length)M.eb=String(b[0].id)}
const bName=id=>(M.branches.find(b=>b.id===id)||{}).name||'';
function mShell(){
 const T=[['home','<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z"/></svg>','الرئيسية'],['rep','<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>','الحضور'],['emp','<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 5.5a3 3 0 010 5.6M18 14.5c2 .7 3 2.6 3 5.5"/></svg>','الموظفين'],['br','<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/></svg>','الفروع']];
 $app.innerHTML='<div class="top"><div><div class="co">'+CO+'</div><h1 id="ttl"></h1></div><button class="ico" id="lo" title="خروج" aria-label="خروج"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3M10 16l-4-4 4-4M6 12h10"/></svg></button></div><div class="wrap" id="body"></div><div class="tabs noprint"><div>'+T.map(t=>'<button data-t="'+t[0]+'" class="'+(M.tab===t[0]?'on':'')+'"><i>'+t[1]+'</i>'+t[2]+'</button>').join('')+'</div></div>';
 document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{M.tab=b.dataset.t;mShell()});
 document.getElementById('lo').onclick=async()=>{if(await confirmBox('تسجيل الخروج؟','خروج')){AUTH=null;LS.del('att_auth');manager()}};
 document.getElementById('ttl').textContent={home:'الرئيسية',rep:'الحضور والانصراف',emp:'الموظفين',br:'الفروع'}[M.tab];
 ({home:homeView,rep:repView,emp:empView,br:brView})[M.tab]()}

async function homeView(){
 const body=document.getElementById('body');body.innerHTML='<div class="empty">جاري التحميل…</div>';
 let p;try{p=await rpc('att_report',{p_from:today(),p_to:today(),p_branch:null},true)||[]}catch(_){body.innerHTML='<div class="empty">تعذر تحميل البيانات</div>';return}
 const act=M.emps.filter(e=>e.active),last=new Map(),seen=new Set();
 p.forEach(x=>{last.set(x.employee_id,x.kind);if(x.kind==='in')seen.add(x.employee_id)});
 const nowIn=e=>last.get(e.id)==='in',did=e=>seen.has(e.id);
 const tot=act.length,now=act.filter(nowIn).length,day=act.filter(did).length;
 body.innerHTML='<div style="color:var(--mut);font-size:13px;margin:0 4px 10px">'+fDW.format(new Date())+'</div><div class="sum"><div><b>'+tot+'</b><span>قوة الشركة</span></div><div><b style="color:var(--gr)">'+now+'</b><span>حاضرون الآن</span></div></div><div class="sum"><div><b>'+day+'</b><span>حضروا اليوم</span></div><div><b style="color:var(--rd)">'+(tot-day)+'</b><span>لم يسجلوا اليوم</span></div></div><label>الفروع</label>'+M.branches.map(b=>{const be=act.filter(e=>e.branch_id===b.id);const n=be.filter(nowIn).length,d=be.filter(did).length;return '<div class="bl" data-b="'+b.id+'" style="cursor:pointer"><div><div class="nm">'+esc(b.name)+'</div><div class="st">قوة الفرع '+be.length+'</div></div><div style="text-align:left"><b style="color:var(--gr);font-weight:600">'+n+'</b> <span class="st">الآن</span> &nbsp; <b style="font-weight:600">'+d+'</b> <span class="st">اليوم</span></div></div>'}).join('');
 body.querySelectorAll('[data-b]').forEach(x=>x.onclick=()=>{M.rp.from=M.rp.to=today();M.rp.branch=x.dataset.b;M.tab='rep';mShell()})}
/* ---- report ---- */
async function repView(){
 const r=M.rp;const body=document.getElementById('body');
 body.innerHTML='<div class="chips noprint"><button class="chip '+(r.from===today()&&r.to===today()?'on':'')+'" data-q="t">اليوم</button><button class="chip '+(r.from===addDays(today(),-1)&&r.to===r.from?'on':'')+'" data-q="y">أمس</button></div><div class="row"><div><label style="margin-top:0">من</label><input type="date" id="df" value="'+r.from+'"></div><div><label style="margin-top:0">إلى</label><input type="date" id="dt" value="'+r.to+'"></div></div><label>الفرع</label><select id="bs"><option value="">كل الفروع</option>'+M.branches.map(b=>'<option value="'+b.id+'" '+(String(b.id)===r.branch?'selected':'')+'>'+esc(b.name)+'</option>').join('')+'</select><div id="res"><div class="empty">جاري التحميل…</div></div>';
 const re=()=>{r.from=document.getElementById('df').value||today();r.to=document.getElementById('dt').value||r.from;if(r.to<r.from)r.to=r.from;r.branch=document.getElementById('bs').value;repView()};
 ['df','dt','bs'].forEach(i=>document.getElementById(i).onchange=re);
 body.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{const d=b.dataset.q==='t'?today():addDays(today(),-1);r.from=r.to=d;repView()});
 let p;try{p=await rpc('att_report',{p_from:r.from,p_to:r.to,p_branch:r.branch?+r.branch:null},true)}catch(e){document.getElementById('res').innerHTML='<div class="empty">تعذر تحميل البيانات</div>';return}
 M.punches=p||[];buildRows();drawRep()}
function buildRows(){const r=M.rp,map=new Map();
 M.punches.forEach(x=>{const k=x.day+'|'+x.employee_id;if(!map.has(k))map.set(k,{day:x.day,eid:x.employee_id,name:x.employee_name,bid:x.branch_id,ps:[]});map.get(k).ps.push(x)});
 if(r.from===r.to){M.emps.filter(e=>e.active&&(!r.branch||String(e.branch_id)===r.branch)).forEach(e=>{const k=r.from+'|'+e.id;if(!map.has(k))map.set(k,{day:r.from,eid:e.id,name:e.name,bid:e.branch_id,ps:[]})})}
 const sort=id=>(M.branches.find(b=>b.id===id)||{sort:99}).sort;
 M.rows=[...map.values()].sort((a,b)=>a.day<b.day?-1:a.day>b.day?1:sort(a.bid)-sort(b.bid)||a.name.localeCompare(b.name,'ar'));
 M.rows.forEach(w=>{const ins=w.ps.filter(p=>p.kind==='in'),outs=w.ps.filter(p=>p.kind==='out');w.fin=ins.length?ins[0].at:null;w.lout=outs.length?outs[outs.length-1].at:null})}
function drawRep(){const r=M.rp,res=document.getElementById('res');if(!res)return;
 const pres=M.rows.filter(w=>w.ps.length).length,abs=M.rows.filter(w=>!w.ps.length).length;
 const multi=r.from!==r.to;
 let h='<div class="sum"><div><b>'+pres+'</b><span>سجلوا</span></div>'+(multi?'<div><b>'+M.punches.length+'</b><span>عدد التسجيلات</span></div>':'<div><b>'+abs+'</b><span>لم يسجلوا</span></div>')+'</div>';
 h+='<div class="row noprint" style="margin-bottom:12px"><button class="btn sm gh" id="xl">تصدير Excel</button><button class="btn sm gh" id="pr">طباعة / PDF</button></div>';
 if(!M.rows.length)h+='<div class="empty">لا توجد تسجيلات في هذه الفترة</div>';
 else h+='<div class="tbl"><div class="tr th"><span>الموظف</span><span>حضور</span><span>انصراف</span></div>'+M.rows.map((w,i)=>'<div class="tr" data-i="'+i+'"><span class="n">'+esc(w.name)+'<span class="b">'+esc(bName(w.bid))+(multi?' · '+w.day:'')+'</span></span><span class="t in '+(w.fin?'':'no')+'">'+(w.fin?tm(w.fin):'—')+'</span><span class="t out '+(w.lout?'':'no')+'">'+(w.lout?tm(w.lout):'—')+(w.ps.length>2?' <small style="color:var(--mut)">+'+(w.ps.length-2)+'</small>':'')+'</span></div>').join('')+'</div>';
 res.innerHTML=h;
 res.querySelectorAll('.tr[data-i]').forEach(t=>t.onclick=()=>rowSheet(M.rows[+t.dataset.i]));
 const x=document.getElementById('xl');if(x)x.onclick=exportXlsx;const p=document.getElementById('pr');if(p)p.onclick=()=>window.print()}
function rowSheet(w){
 const draw=(bg)=>{bg.querySelector('.sheet').innerHTML='<h3>'+esc(w.name)+'</h3><div class="sub">'+esc(bName(w.bid))+' · '+w.day+'</div>'+(w.ps.length?w.ps.map(p=>'<div class="pl"><span><span class="k '+p.kind+'">'+(p.kind==='in'?'حضور':'انصراف')+'</span> <small>'+(p.manual?'يدوي':'')+'</small></span><span class="t">'+tm(p.at)+'</span><button class="btn sm rd" data-d="'+p.id+'">حذف</button></div>').join(''):'<div class="empty" style="padding:14px">لا توجد تسجيلات</div>')+'<div style="height:14px"></div><button class="btn gh" id="am">إضافة تسجيل يدوي</button><div style="height:8px"></div><button class="btn gh" id="cl">إغلاق</button>';
  bg.querySelector('#cl').onclick=bg.close;
  bg.querySelectorAll('[data-d]').forEach(b=>b.onclick=async()=>{if(!await confirmBox('حذف هذا التسجيل؟','حذف'))return;try{await api('/rest/v1/att_punches?id=eq.'+b.dataset.d,{method:'DELETE',auth:true});w.ps=w.ps.filter(p=>String(p.id)!==b.dataset.d);toast('تم الحذف');bg.close();await repView()}catch(_){toast('تعذر الحذف')}});
  bg.querySelector('#am').onclick=()=>{bg.querySelector('.sheet').innerHTML='<h3>تسجيل يدوي</h3><div class="sub">'+esc(w.name)+' · '+w.day+'</div><label>النوع</label><select id="mk"><option value="in">حضور</option><option value="out">انصراف</option></select><label>الساعة</label><input type="time" id="mt"><div class="err" id="me"></div><button class="btn" id="ms">حفظ</button>';
   bg.querySelector('#ms').onclick=async()=>{const t=bg.querySelector('#mt').value;if(!t){bg.querySelector('#me').textContent='اختر الساعة';return}
    try{await rpc('att_add_punch',{p_employee:w.eid,p_day:w.day,p_time:t,p_kind:bg.querySelector('#mk').value},true);bg.close();toast('تمت الإضافة');repView()}catch(_){bg.querySelector('#me').textContent='تعذر الحفظ'}}}};
 const bg=sheet('');draw(bg)}
/* ---- employees ---- */
function empView(){const body=document.getElementById('body');
 const list=M.emps.filter(e=>String(e.branch_id)===M.eb);
 body.innerHTML='<label style="margin-top:0">الفرع</label><select id="eb">'+M.branches.map(b=>'<option value="'+b.id+'" '+(String(b.id)===M.eb?'selected':'')+'>'+esc(b.name)+' ('+M.emps.filter(e=>e.branch_id===b.id&&e.active).length+')</option>').join('')+'</select><div class="row" style="margin:14px 0"><button class="btn sm" id="ad">+ إضافة موظف</button><button class="btn sm gh" id="bk">لصق قائمة أسماء</button></div><div id="el">'+(list.length?list.map(e=>'<button class="emp" data-id="'+e.id+'" style="'+(e.active?'':'opacity:.5')+'"><span class="av">'+esc(initial(e.name))+'</span><span class="nm">'+esc(e.name)+'</span><span class="st">'+(e.active?'':'متوقف')+'</span></button>').join(''):'<div class="empty">لا يوجد موظفون في هذا الفرع</div>')+'</div>';
 document.getElementById('eb').onchange=e=>{M.eb=e.target.value;empView()};
 document.getElementById('ad').onclick=()=>addEmp(false);document.getElementById('bk').onclick=()=>addEmp(true);
 body.querySelectorAll('.emp').forEach(b=>b.onclick=()=>editEmp(b.dataset.id))}
function addEmp(bulk){sheet('<h3>'+(bulk?'لصق قائمة أسماء':'موظف جديد')+'</h3><div class="sub">'+esc(bName(+M.eb))+'</div>'+(bulk?'<label>اسم في كل سطر</label><textarea id="nm" rows="8"></textarea>':'<label>الاسم</label><input id="nm">')+'<div class="err" id="er"></div><button class="btn" id="sv">حفظ</button>',(bg,close)=>{
 bg.querySelector('#sv').onclick=async()=>{const names=bg.querySelector('#nm').value.split('\n').map(s=>s.trim()).filter(Boolean);if(!names.length){bg.querySelector('#er').textContent='اكتب الاسم';return}
  const ex=new Set(M.emps.filter(e=>String(e.branch_id)===M.eb).map(e=>e.name));const nn=[...new Set(names)].filter(n=>!ex.has(n));
  try{if(nn.length)await api('/rest/v1/att_employees',{method:'POST',auth:true,body:nn.map(n=>({branch_id:+M.eb,name:n}))});await loadBase();close();toast(nn.length?'تمت إضافة '+nn.length:'الأسماء موجودة بالفعل');empView()}catch(_){bg.querySelector('#er').textContent='تعذر الحفظ'}}})}
function editEmp(id){const e=M.emps.find(x=>x.id===id);sheet('<h3>تعديل موظف</h3><label>الاسم</label><input id="nm" value="'+esc(e.name)+'"><label>الفرع</label><select id="bs">'+M.branches.map(b=>'<option value="'+b.id+'" '+(b.id===e.branch_id?'selected':'')+'>'+esc(b.name)+'</option>').join('')+'</select><div class="err" id="er"></div><button class="btn" id="sv">حفظ</button><div style="height:8px"></div><button class="btn '+(e.active?'rd':'gh')+'" id="ac">'+(e.active?'إيقاف الموظف':'إعادة تفعيل')+'</button>',(bg,close)=>{
 const upd=async(b)=>{try{await api('/rest/v1/att_employees?id=eq.'+id,{method:'PATCH',auth:true,body:b});await loadBase();close();empView()}catch(_){bg.querySelector('#er').textContent='تعذر الحفظ'}};
 bg.querySelector('#sv').onclick=()=>{const n=bg.querySelector('#nm').value.trim();if(!n){bg.querySelector('#er').textContent='اكتب الاسم';return}upd({name:n,branch_id:+bg.querySelector('#bs').value})};
 bg.querySelector('#ac').onclick=async()=>{if(e.active&&!await confirmBox('إيقاف '+e.name+'؟ سيختفي من شاشة الفرع وتبقى تسجيلاته.','إيقاف'))return;upd({active:!e.active})}})}
/* ---- branches ---- */
function brView(){const body=document.getElementById('body');
 body.innerHTML='<div class="card" style="font-size:13px;color:var(--mut)">كل تليفون فرع يتربط مرة واحدة بكود الفرع (٨ أرقام). الكود سري ولا يعطى للموظفين، ويُستخدم أيضًا لفك الربط.</div>'+M.branches.map(b=>'<div class="bl"><div><div class="nm">'+esc(b.name)+'</div><div class="st">'+M.emps.filter(e=>e.branch_id===b.id&&e.active).length+' موظف</div></div><div class="code">'+esc(b.code)+'</div><button class="btn sm gh" data-r="'+b.id+'">تجديد</button></div>').join('');
 body.querySelectorAll('[data-r]').forEach(x=>x.onclick=async()=>{if(!await confirmBox('تجديد الكود؟ التليفون المربوط بالكود القديم سيحتاج ربطًا من جديد.','تجديد'))return;const c=String(Math.floor(10000000+Math.random()*89999999));try{await api('/rest/v1/att_branches?id=eq.'+x.dataset.r,{method:'PATCH',auth:true,body:{code:c}});await loadBase();brView()}catch(_){toast('تعذر التجديد')}})}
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
function exportXlsx(){window.__x=1;
 const head=['التاريخ','الفرع','الموظف','حضور','انصراف','كل التسجيلات'];
 const data=M.rows.map(w=>[w.day,bName(w.bid),w.name,w.fin?tm(w.fin):'',w.lout?tm(w.lout):'',w.ps.map(p=>(p.kind==='in'?'حضور ':'انصراف ')+tm(p.at)).join(' | ')]);
 const col=i=>String.fromCharCode(65+i);
 const row=(r,ri,hd)=>'<row r="'+(ri+1)+'">'+r.map((v,i)=>'<c r="'+col(i)+(ri+1)+'" t="inlineStr"'+(hd?' s="1"':'')+'><is><t xml:space="preserve">'+esc(v)+'</t></is></c>').join('')+'</row>';
 const sheetX='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"/></sheetViews><cols><col min="1" max="1" width="13" customWidth="1"/><col min="2" max="3" width="22" customWidth="1"/><col min="4" max="5" width="12" customWidth="1"/><col min="6" max="6" width="60" customWidth="1"/></cols><sheetData>'+row(head,0,true)+data.map((r,i)=>row(r,i+1)).join('')+'</sheetData></worksheet>';
 const files=[
 ['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
 ['_rels/.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
 ['xl/workbook.xml','<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="الحضور" sheetId="1" r:id="rId1"/></sheets></workbook>'],
 ['xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
 ['xl/styles.xml','<?xml version="1.0" encoding="UTF-8"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF5B2C14"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/></cellXfs></styleSheet>'],
 ['xl/worksheets/sheet1.xml',sheetX]];
 const b=zip(files),a=document.createElement('a');a.href=URL.createObjectURL(b);const r=M.rp;a.download='attendance-'+r.from+(r.to!==r.from?'_'+r.to:'')+'.xlsx';document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(a.href)},1500)}
/* ---------- boot ---------- */
function route(){document.querySelectorAll('.sheet-bg,.done').forEach(x=>x.remove());if(location.hash.indexOf('#/m')===0)manager();else kiosk()}
window.addEventListener('hashchange',route);
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
route();
})();
