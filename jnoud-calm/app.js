const $=id=>document.getElementById(id);
const enc=encodeURIComponent;
let accounts=[], lastId=null, current=null;         // الحسابات والحساب الحالي
let mode='xtream', kind='live', curCat='all';
let S=null, m3uItems=null, macCtx=null;             // جلسة الاتصال الحالية
let cats=[], items=[], visibleCount=240;
let hls=null, mpegtsPlayer=null, playSeq=0;
let nowItem=null, nowList=[];                        // العنصر الشغال وقائمة التنقل
let prefs={fav:{},recent:{},resume:{},settings:{theme:'dark',alwaysOnTop:false,layout:{catsW:240,playerW:0,miniW:320},updateUrl:'https://muons2002.dpdns.org/jnoud-calm/version.json',parental:{enabled:false,salt:'',hash:'',lockedCats:[],lockedItems:[]}}};
const APP_VERSION='2.2';
const CALM_UPDATE_URL='https://muons2002.dpdns.org/jnoud-calm/version.json';
const OLD_DESKTOP_UPDATE_URL='https://muons2002.dpdns.org/jnoud-desktop/version.json';
function normalizeUpdateUrl(u){return (!u||u===OLD_DESKTOP_UPDATE_URL)?CALM_UPDATE_URL:u;}
let parentalUnlocked=false, pinPending=null, updateInfo=null;
const diagErrors=[];
function diagLog(kind,detail){
  const clean=String(detail||'').replace(/https?:\/\/\S+/g,'[رابط محذوف]').slice(0,120);
  diagErrors.unshift({at:new Date().toLocaleTimeString('ar-EG'),kind,clean});
  if(diagErrors.length>20)diagErrors.pop();
}             // مفضلة/آخر مشاهدة/استكمال لكل حساب
let viewMode='browse';                               // browse | focus | mini
let kbIndex=-1;                                      // تنقل الكيبورد في الشبكة
let nowKind='live', nowResumeKey=null, nowEpisodes=[], nowEpIndex=-1, nowSeriesItem=null;
let aspectMode='contain', speedIdx=1;
const SPEEDS=[0.5,1,1.25,1.5,2];
const PAGE=240;
let countsCache=null, filteredCache=null, itemsVersion=0;
let reconnectTimer=null, reconnectCount=0, watchdogTimer=null, lastProgressAt=0, lastProgressTime=-1;
let currentPlay=null; // {item,url,title,seq} لإعادة الاتصال
const MAX_RECONNECT=3;
const RECONNECT_DELAYS=(window.__jnoudReconnectDelays||[2000,4000,8000]);
window.__jnoudDebug={cleanups:0,reconnects:0,attempts:0,imgCacheSize:0,lastError:''};

function showMsg(el,text,type){el.className='msg '+type;el.innerHTML='';const s=document.createElement('span');s.textContent=text;el.append(s);}
function hideMsg(el){el.className='msg';el.innerHTML='';}
function hostOf(u){try{return new URL(u).host}catch{return String(u||'').replace(/^https?:\/\//,'')}}
function typeLabel(t){return t==='xtream'?'Xtream':t==='m3u'?'M3U':'MAC Portal'}

/* ===== حفظ الحسابات: مشفر محلياً في Electron، وبديل متصفح للمعاينة ===== */
const LS_KEY='jnoud_player_v2_accounts';
// 1.6: حالة حفظ الحسابات ظاهرة، والفشل ما يبقاش صامت
let storeStatus=null, storeLoadError='', storeSaveWarned=false;
async function storeLoad(){
  if(window.jnoudStore){
    try{
      const r=await window.jnoudStore.load();
      if(r&&r.status)storeStatus=r.status;
      if(r&&r.ok===false){
        storeLoadError=r.error||'ملف الحسابات المحفوظة ما اتقراش.';
        diagLog('حفظ الحسابات','فشلت قراءة ملف الحسابات واحتفظنا بنسخة منه');
        return{accounts:[],lastId:null};
      }
      return r&&r.data?r.data:{accounts:[],lastId:null};
    }catch(e){
      storeLoadError='ما قدرناش نقرأ الحسابات المحفوظة على الجهاز.';
      diagLog('حفظ الحسابات','فشلت قراءة الحسابات المحفوظة');
      return{accounts:[],lastId:null};
    }
  }
  try{return JSON.parse(localStorage.getItem(LS_KEY)||'{"accounts":[],"lastId":null}')}catch{return{accounts:[],lastId:null}}
}
// المفضلة وآخر مشاهدة والاستكمال: لقطات من غير روابط تشغيل،
// عشان أي رابط فيه بيانات دخول ما يتحفظش على القرص أبداً.
function accKey(){return current?current.id:'none';}
function favList(){return prefs.fav[accKey()]||[];}
function recentList(){return prefs.recent[accKey()]||[];}
function entryOf(item,k){
  const catName=(cats.find(c=>String(c.category_id)===String(item.cat))||{}).category_name||item.catName||'';
  return{id:item.id,name:item.name,img:item.img||'',kind:k||item.kind||kind,cat:String(item.cat||''),catName};
}
function isFav(id){return favList().some(e=>e.id===id);}
async function toggleFav(entry){
  const k=accKey();prefs.fav[k]=prefs.fav[k]||[];
  if(isFav(entry.id))prefs.fav[k]=prefs.fav[k].filter(e=>e.id!==entry.id);
  else prefs.fav[k].unshift(entry);
  await storeSave();render(false);renderRecent();updateFavBtn();
}
async function pushRecent(entry){
  const k=accKey();prefs.recent[k]=(prefs.recent[k]||[]).filter(e=>e.id!==entry.id);
  prefs.recent[k].unshift({...entry,at:Date.now()});
  prefs.recent[k]=prefs.recent[k].slice(0,30);
  await storeSave();renderRecent();
}
async function storeSave(){
  // ما نحفظش بيانات الجلسة المؤقتة (قوائم/توكن) مع الحساب
  const clean=accounts.map(a=>{const c={...a};delete c._items;delete c._ctx;return c;});
  const data={accounts:clean,lastId,prefs};
  if(window.jnoudStore){
    try{
      const r=await window.jnoudStore.save(data);
      if(r&&r.status)storeStatus=r.status;
      if(!r||r.ok!==true){
        diagLog('حفظ الحسابات','فشل الحفظ على الجهاز');
        if(!storeSaveWarned){
          storeSaveWarned=true;
          if(typeof toastName==='function')
            toastName('⚠️ ما قدرناش نحفظ الحساب على الجهاز، شوف التشخيص في الإعدادات');
        }
        return false;
      }
      storeSaveWarned=false;
      return true;
    }catch(e){
      diagLog('حفظ الحسابات','فشل الحفظ على الجهاز');
      return false;
    }
  }
  localStorage.setItem(LS_KEY,JSON.stringify(data));
  return true;
}

/* ===== عرض الحسابات (من غير أي بيانات دخول على الشاشة) ===== */
function accountRow(a,compact){
  const d=document.createElement('div');d.className='accRow'+(current&&current.id===a.id?' cur':'');
  const meta=document.createElement('div');meta.className='meta';
  const nm=document.createElement('div');nm.className='nm';nm.textContent=a.name||typeLabel(a.type);
  const tp=document.createElement('div');tp.className='tp';
  tp.textContent=typeLabel(a.type)+' · '+(a.m3uFile?String(a.m3uFile).split(/[\\/]/).pop():hostOf(a.server||a.portal||a.m3uUrl||''));
  meta.append(nm,tp);d.append(meta);
  const go=document.createElement('button');go.textContent=current&&current.id===a.id?'الحالي ✓':'دخول';
  go.disabled=!!(current&&current.id===a.id);
  go.onclick=()=>{hideAccountPanel();connectAccount(a);};
  // 2.0: تعديل بيانات الحساب المحفوظ من القائمة (اسم/سيرفر/يوزر/باسورد)
  const ren=document.createElement('button');ren.textContent='✏️';ren.title='تعديل بيانات الحساب';ren.setAttribute('aria-label','تعديل بيانات الحساب');
  ren.onclick=()=>openEditAccount(a);
  const del=document.createElement('button');del.textContent='حذف';del.title='حذف الحساب من الجهاز';
  del.onclick=async()=>{
    accounts=accounts.filter(x=>x.id!==a.id);
    if(lastId===a.id)lastId=accounts.length?accounts[0].id:null;
    if(current&&current.id===a.id){current=null;}
    await storeSave();renderAccounts();
  };
  d.append(go,ren,del);return d;
}
function renderAccounts(){
  const list=$('accountList');list.innerHTML='';
  if(!accounts.length)list.innerHTML='<p class="note">مفيش حسابات محفوظة لسه.</p>';
  accounts.forEach(a=>list.append(accountRow(a)));
  const saved=$('savedList');saved.innerHTML='';
  accounts.forEach(a=>saved.append(accountRow(a)));
  $('savedCard').classList.toggle('hidden',!accounts.length);
  $('accountBtn').textContent='👤';$('accountBtn').dataset.tip='الحسابات'+(current?': '+(current.name||typeLabel(current.type)):'');
}
function hideAccountPanel(){$('accountPanel').classList.add('hidden');}
/* ===== 2.0: تعديل بيانات حساب محفوظ ===== */
let editingAccount=null;
function openEditAccount(a){
  editingAccount=a;
  $('edTitle').textContent='تعديل بيانات الحساب — '+typeLabel(a.type);
  $('edName').value=a.name||'';
  ['xtream','m3u','mac'].forEach(m=>$('ed-'+m).classList.toggle('hidden',m!==a.type));
  $('edServer').value=a.server||'';$('edUsername').value=a.username||'';
  $('edPassword').value=a.password||'';$('edPassword').type='password';
  $('edM3uUrl').value=a.m3uUrl||'';$('edM3uFile').value=a.m3uFile||'';
  $('edPortal').value=a.portal||'';$('edMac').value=a.mac||'';
  hideMsg($('edMsg'));
  $('editModal').classList.add('show');
  setTimeout(()=>$('edName').focus(),60);
}
function closeEditAccount(){editingAccount=null;$('editModal').classList.remove('show');$('edPassword').value='';}
function readEditForm(){
  const a=editingAccount;if(!a)return null;
  const c={...a};delete c._items;delete c._ctx;
  c.name=$('edName').value.trim().slice(0,60);
  if(a.type==='xtream'){c.server=normServer($('edServer').value);c.username=$('edUsername').value.trim();c.password=$('edPassword').value;}
  if(a.type==='m3u'){c.m3uUrl=$('edM3uUrl').value.trim();const f=$('edM3uFile').value.trim();if(f)c.m3uFile=f;else delete c.m3uFile;}
  if(a.type==='mac'){c.portal=normServer($('edPortal').value);c.mac=$('edMac').value.trim().toUpperCase();}
  return c;
}
function validateEdit(c){
  if(c.type==='xtream'&&(!c.server||!c.username||!c.password))return 'املى رابط السيرفر واسم المستخدم وكلمة المرور الأول.';
  if(c.type==='m3u'&&!c.m3uUrl&&!c.m3uFile)return 'حط رابط M3U أو مسار ملف من جهازك الأول.';
  if(c.type==='mac'&&(!c.portal||!/^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(c.mac)))return 'حط رابط البورتال وعنوان MAC صحيح بصيغة 00:1A:79:XX:XX:XX.';
  return '';
}
function setEditBusy(busy){
  $('edSaveBtn').disabled=busy;$('edTestBtn').disabled=busy;$('edCancelBtn').disabled=busy;
  $('edSaveBtn').textContent=busy?'جاري اختبار الاتصال…':'اختبار وحفظ التعديل ✓';
}
$('edShowPass').onclick=()=>{const p=$('edPassword');p.type=p.type==='password'?'text':'password';p.focus();};
$('edCancelBtn').onclick=closeEditAccount;
$('editModal').addEventListener('click',e=>{if(e.target===$('editModal'))closeEditAccount();});
$('edTestBtn').onclick=async()=>{
  hideMsg($('edMsg'));const c=readEditForm();if(!c)return;
  const err=validateEdit(c);if(err){showMsg($('edMsg'),err,'err');return;}
  setEditBusy(true);
  try{const info=await testConnection(c);showMsg($('edMsg'),'الاتصال تمام ✓ '+info,'ok');}
  catch(e){showMsg($('edMsg'),e.message,'err');}
  finally{setEditBusy(false);}
};
$('edSaveBtn').onclick=async()=>{
  hideMsg($('edMsg'));const a=editingAccount;const c=readEditForm();if(!a||!c)return;
  const err=validateEdit(c);if(err){showMsg($('edMsg'),err,'err');return;}
  setEditBusy(true);
  try{
    // اختبار الاتصال بالبيانات الجديدة قبل الحفظ، والفشل ما يغيّرش المحفوظ
    await testConnection(c);
    delete c._items;delete c._ctx;
    Object.assign(a,c);
    const sameId=x=>x.id!==a.id&&x.type===a.type&&x.server===a.server&&x.username===a.username&&x.m3uUrl===a.m3uUrl&&x.m3uFile===a.m3uFile&&x.portal===a.portal&&x.mac===a.mac;
    const dup=accounts.find(sameId);
    if(dup){accounts=accounts.filter(x=>x.id!==dup.id);
      if(lastId===dup.id)lastId=a.id;
      if(current&&current.id===dup.id)current=a;}
    // الحساب الحالي يفضل شغال: نحدّث بياناته من غير ما نقطع الجلسة أو البث
    if(current&&current.id===a.id&&current!==a)Object.assign(current,c);
    const ok=await storeSave();renderAccounts();closeEditAccount();
    if(typeof toastName==='function')toastName(ok?'اتحفظ تعديل الحساب ✓':'⚠️ التعديل ما اتحفظش على الجهاز، شوف التشخيص في الإعدادات');
  }catch(e){showMsg($('edMsg'),'ما اتحفظش التعديل: '+e.message,'err');}
  finally{setEditBusy(false);}
};
$('accountBtn').onclick=e=>{e.stopPropagation();renderAccounts();$('accountPanel').classList.toggle('hidden');};
$('closePanelBtn').onclick=hideAccountPanel;
document.addEventListener('click',e=>{if(!$('accountPanel').contains(e.target))hideAccountPanel();});
$('addAccountBtn').onclick=()=>{hideAccountPanel();showLogin(true);};
$('backBtn').onclick=()=>{if(current)enterApp();};

/* ===== شاشات ===== */
function showLogin(adding){
  stopVideo();
  $('appView').classList.add('hidden');
  $('loginView').classList.remove('hidden');
  $('searchBox').classList.add('hidden');$('headSpacer').classList.remove('hidden');
  $('accountBtn').classList.toggle('hidden',!accounts.length);
  $('loginTitle').textContent=adding?'إضافة حساب':'تسجيل الدخول';
  if(adding){$('accName').value='';$('password').value='';}
  $('backBtn').classList.toggle('hidden',!current);
  hideMsg($('loginMsg'));renderAccounts();
}
function enterApp(){
  $('loginView').classList.add('hidden');
  $('appView').classList.remove('hidden');
  $('searchBox').classList.remove('hidden');$('headSpacer').classList.add('hidden');
  $('accountBtn').classList.remove('hidden');
  renderAccounts();renderRecent();setControlsEnabled(!!nowItem);
}

/* ===== نموذج الدخول ===== */
document.querySelectorAll('.modeTab').forEach(b=>b.onclick=()=>{
  mode=b.dataset.mode;
  document.querySelectorAll('.modeTab').forEach(x=>x.classList.toggle('on',x===b));
  ['xtream','m3u','mac'].forEach(m=>$('mode-'+m).classList.toggle('hidden',m!==mode));
  hideMsg($('loginMsg'));
});
function normServer(s){s=String(s||'').trim().replace(/\/+$/,'');if(s&&!/^https?:\/\//i.test(s))s='http://'+s;return s;}
function readForm(){
  const name=$('accName').value.trim();
  if(mode==='xtream')return{id:'a'+Date.now(),type:'xtream',name,server:normServer($('server').value),username:$('username').value.trim(),password:$('password').value};
  if(mode==='m3u'){const f=$('m3uFile').files[0];
    const fp=f&&window.jnoudFile?window.jnoudFile.pathFor(f):'';
    return{id:'a'+Date.now(),type:'m3u',name:name||(fp?String(fp).split(/[\\/]/).pop():''),m3uUrl:$('m3uUrl').value.trim(),m3uFile:fp||undefined};}
  return{id:'a'+Date.now(),type:'mac',name,portal:normServer($('portal').value),mac:$('mac').value.trim().toUpperCase()};
}
function validateForm(a){
  if(a.type==='xtream'&&(!a.server||!a.username||!a.password))return 'املى رابط السيرفر واسم المستخدم وكلمة المرور الأول.';
  if(a.type==='m3u'&&!a.m3uUrl&&!a.m3uFile&&!$('m3uFile').files[0])return 'حط رابط M3U أو اختار ملف من جهازك الأول.';
  if(a.type==='mac'&&(!a.portal||!/^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(a.mac)))return 'حط رابط البورتال وعنوان MAC صحيح بصيغة 00:1A:79:XX:XX:XX.';
  return '';
}
function setBusy(busy,label){
  $('loginBtn').disabled=busy;$('testBtn').disabled=busy;
  $('loginBtn').textContent=busy?(label||'جاري الاتصال…'):'دخول وحفظ ▶';
}
$('testBtn').onclick=async()=>{
  hideMsg($('loginMsg'));
  const a=readForm(),err=validateForm(a);
  if(err){showMsg($('loginMsg'),err,'err');return;}
  setBusy(true,'جاري اختبار الاتصال…');
  try{
    const info=await testConnection(a);
    showMsg($('loginMsg'),'الاتصال تمام ✓ '+info+' دوس «دخول وحفظ» عشان يتحفظ الحساب ويدخل.','ok');
  }catch(e){showMsg($('loginMsg'),e.message,'err');}
  finally{setBusy(false);}
};
$('loginBtn').onclick=async()=>{
  hideMsg($('loginMsg'));
  const a=readForm(),err=validateForm(a);
  if(err){showMsg($('loginMsg'),err,'err');return;}
  setBusy(true);
  try{
    // اختبار الاتصال الأول، والحفظ بعد النجاح بس
    await testConnection(a);
    const isFileM3U=a.type==='m3u'&&!a.m3uUrl&&!a.m3uFile;
    if(!isFileM3U){
      const same=x=>x.type===a.type&&x.server===a.server&&x.username===a.username&&x.m3uUrl===a.m3uUrl&&x.m3uFile===a.m3uFile&&x.portal===a.portal&&x.mac===a.mac;
      const old=accounts.find(same);
      if(old){a.id=old.id;if(!a.name)a.name=old.name;accounts=accounts.filter(x=>x.id!==old.id);}
      if(!a.name)a.name=typeLabel(a.type)+' · '+hostOf(a.server||a.portal||a.m3uUrl);
      accounts.unshift(a);lastId=a.id;
      var savedOk=await storeSave();
    }
    await connectAccount(a,true);
    if(!isFileM3U&&typeof toastName==='function')
      toastName(savedOk?'اتحفظ الحساب على جهازك ✓':'⚠️ دخلنا بس الحساب ما اتحفظش على الجهاز');
    // ما نسيبش كلمة المرور مكتوبة في النموذج
    $('password').value='';$('accName').value='';
  }catch(e){showMsg($('loginMsg'),e.message,'err');}
  finally{setBusy(false);}
};
$('password').addEventListener('keydown',e=>{if(e.key==='Enter')$('loginBtn').click();});
;
/* ===== الاتصال بالحسابات ===== */
async function fetchJSON(url){
  let r;
  try{r=await fetch(url);}
  catch(e){
    const mixed=location.protocol==='https:'&&url.startsWith('http:');
    throw new Error(mixed
      ?'المتصفح منع الاتصال لأن الصفحة آمنة (HTTPS) والسيرفر HTTP. افتح المشغّل من برنامج الكمبيوتر، أو جرّب رابط سيرفر HTTPS لو متاح.'
      :'ما قدرناش نوصل للسيرفر. اتأكد من رابط السيرفر والنت، ولو السيرفر شغال فممكن يكون مانع الاتصال (CORS) — كلم صاحب السيرفر.');
  }
  if(!r.ok)throw new Error('السيرفر رد بخطأ '+r.status+'. اتأكد من البيانات أو جرّب بعد شوية.');
  return r.json();
}
function xtreamApi(a,action,extra=''){
  return `${a.server}/player_api.php?username=${enc(a.username)}&password=${enc(a.password)}${action?'&action='+action:''}${extra}`;
}
async function testXtream(a){
  const data=await fetchJSON(xtreamApi(a));
  if(!data||!data.user_info||Number(data.user_info.auth)!==1)
    throw new Error('بيانات الدخول غلط أو الاشتراك مش شغال. راجع اسم المستخدم وكلمة المرور مع صاحب السيرفر.');
  const ui=data.user_info;
  // صلاحية الحساب لحرف A: حقول آمنة بس، من غير يوزر أو باص أو روابط
  window.__accountInfo={
    expDate:ui.exp_date?Number(ui.exp_date):null,
    activeCons:(ui.active_cons!==undefined&&ui.active_cons!==null&&ui.active_cons!=='')?Number(ui.active_cons):null,
    maxCons:(ui.max_connections!==undefined&&ui.max_connections!==null&&ui.max_connections!=='')?Number(ui.max_connections):null,
    status:ui.status?String(ui.status):null,
    isTrial:ui.is_trial!==undefined?String(ui.is_trial):null
  };
  const exp=data.user_info.exp_date?new Date(Number(data.user_info.exp_date)*1000):null;
  return exp&&!isNaN(exp)?'الاشتراك شغال لحد '+exp.toLocaleDateString('ar-EG')+'.':'الاشتراك شغال.';
}
async function fetchM3UText(a){
  if(a.type==='m3u'&&a.m3uFile&&window.jnoudFile){
    const r=await window.jnoudFile.readM3U(a.m3uFile);
    if(!r||r.ok!==true)throw new Error((r&&r.error)||'ملف M3U المحفوظ ما اتقراش.');
    return r.text;
  }
  const file=$('m3uFile').files[0];
  if(a.type==='m3u'&&!a.m3uUrl&&file)return file.text();
  let r;
  try{r=await fetch(a.m3uUrl);}
  catch(e){throw new Error('ما قدرناش نجيب ملف M3U من الرابط. اتأكد من الرابط والنت، ولو الرابط HTTP والصفحة HTTPS المتصفح هيمنعه — جرّب تحميل الملف واختياره من جهازك.');}
  if(!r.ok)throw new Error('الرابط رد بخطأ '+r.status+'. اتأكد إن رابط M3U صحيح ولسه شغال.');
  return r.text();
}
async function testConnection(a){
  if(a.type!=='xtream')window.__accountInfo=null;
  if(a.type==='xtream')return testXtream(a);
  if(a.type==='m3u'){
    const list=parseM3U(await fetchM3UText(a));
    if(!list.length)throw new Error('الملف اتقرأ بس مفيهوش قنوات أو روابط تشغيل. اتأكد إنه ملف M3U صحيح.');
    a._items=list;
    return 'الملف فيه '+list.length+' عنوان.';
  }
  const ctx=await macHandshake(a);
  a._ctx=ctx;
  return 'البورتال قبل الاتصال والماك متفعل.';
}
async function connectAccount(a,alreadyTested){
  try{
    if(!alreadyTested)await testConnection(a);
    stopVideo();
    current=a;lastId=a.id;
    if(accounts.some(x=>x.id===a.id))await storeSave();
    mode=a.type;
    S=a.type==='xtream'?a:null;
    m3uItems=a.type==='m3u'?(a._items||parseM3U(await fetchM3UText(a))):null;
    macCtx=a.type==='mac'?(a._ctx||await macHandshake(a)):null;
    $('search').value='';
    enterApp();
    await loadKind('live');
    return true;
  }catch(e){
    showLogin(false);
    showMsg($('loginMsg'),'ما قدرناش ندخل على حساب «'+(a.name||typeLabel(a.type))+'»: '+e.message,'err');
    diagLog('دخول تلقائي','فشل الدخول على آخر حساب محفوظ');
    return false;
  }
}

/* ===== تحميل الأقسام والقوائم ===== */
const CONF={live:{cat:'get_live_categories',list:'get_live_streams'},vod:{cat:'get_vod_categories',list:'get_vod_streams'},series:{cat:'get_series_categories',list:'get_series'}};
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>loadKind(b.dataset.kind));
async function loadKind(k){
  kind=k;curCat='all';visibleCount=PAGE;$('search').value='';
  document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('on',b.dataset.kind===k));
  hideMsg($('appMsg'));
  $('grid').innerHTML='<p class="note">جاري التحميل…</p>';$('emptyBox').classList.add('hidden');
  try{
    if(mode==='m3u'){
      items=(m3uItems||[]).filter(i=>i.kind===k);
      cats=[...new Set(items.map(i=>i.catName))].map(n=>({category_id:n,category_name:n}));
    }else if(mode==='mac'){
      await loadMAC(k);
    }else{
      cats=await fetchJSON(xtreamApi(current,CONF[k].cat))||[];
      const raw=await fetchJSON(xtreamApi(current,CONF[k].list))||[];
      items=raw.map(normalize);
    }
    itemsVersion++;filteredCache=null;
    countsCache={all:items.length};
    items.forEach(i=>{countsCache[i.cat]=(countsCache[i.cat]||0)+1;});
    renderCats();render(true);
    $('contentScroll').scrollTop=0;
  }catch(e){
    $('grid').innerHTML='';
    const el=$('appMsg');el.className='msg err';el.innerHTML='';
    const sp=document.createElement('span');
    sp.textContent='ما قدرناش نحمّل القائمة: '+e.message;el.append(sp);
    const row=document.createElement('div');row.className='row';
    row.style.cssText='display:flex;gap:8px;margin-top:10px';
    const rb=document.createElement('button');rb.textContent='↻ إعادة المحاولة';
    rb.onclick=()=>loadKind(kind);row.append(rb);el.append(row);
    renderCats();
  }
}
function normalize(x){
  const a=current;
  if(kind==='live')return{id:'live-'+x.stream_id,streamId:String(x.stream_id),epgId:x.epg_channel_id||'',name:x.name,img:x.stream_icon,cat:String(x.category_id),xtreamLive:true,url:`${a.server}/live/${enc(a.username)}/${enc(a.password)}/${x.stream_id}.m3u8`};
  if(kind==='vod')return{id:'vod-'+x.stream_id,name:x.name,img:x.stream_icon,cat:String(x.category_id),url:`${a.server}/movie/${enc(a.username)}/${enc(a.password)}/${x.stream_id}.${x.container_extension||'mp4'}`};
  return{id:'series-'+x.series_id,name:x.name,img:x.cover,cat:String(x.category_id),seriesId:x.series_id};
}
function catCount(id){
  if(id==='fav')return favList().length;
  if(id==='recent')return recentList().length;
  if(countsCache&&countsCache[id]!==undefined)return countsCache[id];
  return items.filter(i=>i.cat===id).length;
}
function renderCats(){
  const box=$('cats');box.innerHTML='';
  const mk=(id,name)=>{
    const b=document.createElement('button');
    const n=document.createElement('span');n.textContent=(isCatLocked(id)?'🔒 ':'')+name;
    const c=document.createElement('span');c.className='cnt';c.textContent=catCount(id);
    b.append(n,c);
    if(curCat===id)b.classList.add('on');
    b.onclick=()=>{const go=()=>{curCat=id;visibleCount=PAGE;renderCats();render(true);$('contentScroll').scrollTop=0;};if(isCatLocked(id)&&!parentalUnlocked)askPin('التصنيف «'+name+'» محمي.',go);else go();};
    box.append(b);
  };
  mk('all','الكل');
  mk('fav','⭐ المفضلة');
  mk('recent','🕘 آخر مشاهدة');
  cats.forEach(c=>mk(String(c.category_id),c.category_name));
}
function filteredItems(){
  const q=$('search').value.trim().toLowerCase();
  const key=itemsVersion+'|'+kind+'|'+curCat+'|'+q+'|'+favList().length+'|'+recentList().length;
  if(filteredCache&&filteredCache.key===key)return filteredCache.list;
  let src=items;
  if(curCat==='fav')src=favList().map(e=>({...e,entry:true}));
  else if(curCat==='recent')src=recentList().map(e=>({...e,entry:true}));
  const list=src.filter(i=>(curCat==='all'||curCat==='fav'||curCat==='recent'||i.cat===curCat)
    &&(!q||String(i.name).toLowerCase().includes(q)));
  filteredCache={key,list};
  return list;
}
function logoPlaceholder(name){
  const d=document.createElement('div');d.className='logoPh';
  d.textContent=String(name||'قناة').slice(0,42);return d;
}
/* صور كسولة: ما تتحملش غير لما تقرب من الشاشة، وكاش شعارات محدود */
const IMG_CACHE_MAX=200, imgCache=new Map();
function cacheImg(url){
  if(imgCache.has(url))imgCache.delete(url);
  imgCache.set(url,1);
  while(imgCache.size>IMG_CACHE_MAX)imgCache.delete(imgCache.keys().next().value);
  window.__jnoudDebug.imgCacheSize=imgCache.size;
}
const imgObserver=('IntersectionObserver' in window)?new IntersectionObserver(entries=>{
  entries.forEach(en=>{
    if(!en.isIntersecting)return;
    const img=en.target;imgObserver.unobserve(img);
    if(img.dataset.src){img.src=img.dataset.src;delete img.dataset.src;}
  });
},{root:null,rootMargin:'500px'}):null;
function thumbOf(item){
  if(!item.img)return logoPlaceholder(item.name);
  const img=document.createElement('img');img.loading='lazy';img.decoding='async';img.alt='';
  img.onerror=()=>{img.replaceWith(logoPlaceholder(item.name));};
  img.onload=()=>cacheImg(item.img);
  if(imgCache.has(item.img)||!imgObserver)img.src=item.img;
  else{img.dataset.src=item.img;imgObserver.observe(img);}
  return img;
}
let renderedUpTo=0, renderedKey='';
function render(resetScroll){
  const list=filteredItems();
  nowList=list;
  $('countLbl').textContent=list.length?list.length+' عنوان':'';
  const g=$('grid');
  const key=filteredCache?filteredCache.key:'';
  // إضافة على دفعات من غير إعادة بناء الشبكة كلها (قوائم بآلاف العناصر)
  if(key!==renderedKey||visibleCount<renderedUpTo){g.innerHTML='';renderedUpTo=0;renderedKey=key;}
  $('emptyBox').classList.toggle('hidden',list.length>0);
  const frag=document.createDocumentFragment();
  list.slice(renderedUpTo,visibleCount).forEach((i,off)=>{
    const idx=renderedUpTo+off;
    const d=document.createElement('div');
    const ik=i.kind||kind;
    d.className='item'+(ik==='live'?'':' poster')+(nowItem&&nowItem.id===i.id?' sel':'')+(idx===kbIndex?' kb':'');
    d.dataset.id=i.id;d.dataset.idx=idx;
    const badge=document.createElement('span');badge.className='playingBadge';badge.textContent='▶ شغال';
    const star=document.createElement('button');
    star.className='favStar'+(isFav(i.id)?' on':'');
    star.textContent=isFav(i.id)?'★':'☆';
    star.title=isFav(i.id)?'شيل من المفضلة':'ضيف للمفضلة';
    star.onclick=e=>{e.stopPropagation();toggleFav(entryOf(i,ik));};
    const t=document.createElement('div');t.className='t';t.textContent=i.name;t.title=i.name;d.title=i.name;
    if(isItemLocked(i)){const lb=document.createElement('span');lb.className='lockBadge';lb.textContent='🔒 محمي';d.append(lb);}
    d.append(thumbOf(i),badge,star,t);
    d.onclick=()=>{kbIndex=idx;play(i);};   // كليك واحدة تشغّل، ومكان السكرول ما بيتغيرش
    frag.append(d);
  });
  g.append(frag);
  renderedUpTo=Math.min(visibleCount,list.length);
  markSelected();
  $('loadMore').classList.toggle('hidden',list.length<=visibleCount);
}
$('loadMore').onclick=()=>{visibleCount+=PAGE;render(false);};
$('contentScroll').addEventListener('scroll',e=>{
  const el=e.target;
  if(el.scrollTop+el.clientHeight>el.scrollHeight-500&&filteredItems().length>visibleCount){
    visibleCount+=PAGE;render(false);
  }
});
let searchTimer=null;
$('search').addEventListener('input',()=>{
  clearTimeout(searchTimer);
  searchTimer=setTimeout(()=>{visibleCount=PAGE;render(true);$('contentScroll').scrollTop=0;},180);
});

/* ===== M3U ===== */
function parseM3U(text){
  const lines=String(text).split(/\r?\n/),out=[];let meta=null;
  for(const line of lines){
    const t=line.trim();
    if(t.startsWith('#EXTINF')){
      const name=t.split(',').slice(1).join(',').trim()||'بدون اسم';
      const logo=(t.match(/tvg-logo="([^"]*)"/)||[])[1]||'';
      const group=(t.match(/group-title="([^"]*)"/)||[])[1]||'عام';
      const tvg=(t.match(/tvg-id="([^"]*)"/)||[])[1]||'';
      meta={name,img:logo,catName:group,epgId:tvg};
    }else if(t&&!t.startsWith('#')&&meta){
      const low=(meta.catName+' '+meta.name+' '+t).toLowerCase();
      const k=/series|مسلسل|season|s\d+e\d+/.test(low)?'series':(/movie|film|vod|فيلم|\.mp4|\.mkv/.test(low)?'vod':'live');
      out.push({id:'m3u-'+out.length+'-'+meta.name,name:meta.name,img:meta.img,catName:meta.catName,cat:meta.catName,kind:k,url:t,epgId:meta.epgId});
      meta=null;
    }
  }
  return out;
}

/* ===== MAC Portal (Stalker / Ministra) ===== */
async function stalker(ctx,params){
  const q=new URLSearchParams({JsHttpRequest:'1-xml',...params});
  let r;
  try{
    r=await fetch(ctx.base+'/portal.php?'+q,{
      headers:{'Authorization':'Bearer '+(ctx.token||''),'X-User-Agent':'Model: MAG250; Link: Ethernet','Referer':ctx.base+'/'},
      credentials:'include'
    });
  }catch(e){
    throw new Error('ما قدرناش نوصل للبورتال. اتأكد من رابط البورتال والنت، وبورتالات كتير بتمنع المتصفح (CORS) وساعتها الحل من صاحب البورتال.');
  }
  if(!r.ok)throw new Error('البورتال رد بخطأ '+r.status+'. ممكن الرابط غلط أو البورتال واقف.');
  const data=await r.json().catch(()=>null);
  if(!data)throw new Error('البورتال رد بحاجة مش مفهومة. اتأكد إن ده رابط بورتال Stalker/Ministra صحيح.');
  return data.js!==undefined?data.js:data;
}
async function macHandshake(a){
  document.cookie='mac='+encodeURIComponent(a.mac)+'; path=/';
  const ctx={base:a.portal,mac:a.mac,token:''};
  const hs=await stalker(ctx,{type:'stb',action:'handshake',token:''});
  if(!hs||!hs.token)throw new Error('البورتال رفض المصافحة (handshake). ممكن الماك مش مسجل أو البورتال مش بيقبل الاتصال ده.');
  ctx.token=hs.token;
  const prof=await stalker(ctx,{type:'stb',action:'get_profile',hd:'1',num_banks:'2',sn:'0000000000000',stb_type:'MAG250',image_version:'218',hw_version:'1.7-BD-00',device_id:'',device_id2:'',signature:'',auth_second_step:'0',video_out:'hdmi',metrics:'{"mac":"'+a.mac+'","sn":"","model":"MAG250","type":"STB","uid":"","random":""}'});
  if(prof&&(prof.blocked==='1'||prof.blocked===1))throw new Error('البورتال بيقول الحساب/الماك محظور (blocked). كلم صاحب البورتال يفعّله.');
  return ctx;
}
async function loadMAC(k){
  if(k==='live'){
    const genres=await stalker(macCtx,{type:'itv',action:'get_genres'});
    cats=(Array.isArray(genres)?genres:[]).map(g=>({category_id:String(g.id),category_name:g.title}));
    const all=await stalker(macCtx,{type:'itv',action:'get_all_channels'});
    items=((all&&all.data)||[]).map(c=>({id:'mac-live-'+c.id,name:c.name,img:c.logo?macCtx.base+'/'+String(c.logo).replace(/^\//,''):'',cat:String(c.tv_genre_id),cmd:c.cmd}));
  }else{
    const type=k==='vod'?'vod':'series';
    const catRes=await stalker(macCtx,{type,action:'get_categories'});
    cats=(Array.isArray(catRes)?catRes:[]).map(c=>({category_id:String(c.id),category_name:c.title}));
    const res=await stalker(macCtx,{type,action:'get_ordered_list',category:'*',fav:'0',sortby:'added',hd:'0',p:'1'});
    items=((res&&res.data)||[]).map(c=>({id:'mac-'+type+'-'+c.id,name:c.name,img:c.screenshot_uri||c.logo||'',cat:String(c.category_id||'*'),cmd:c.cmd,macType:type}));
  }
  if(!items.length)showMsg($('appMsg'),'البورتال دخل بس ما رجّعش عناوين في القسم ده. ممكن الاشتراك فاضي أو القسم مش متفعل على الماك ده.','err');
}
async function macLink(item){
  const type=item.macType||'itv';
  const res=await stalker(macCtx,{type,action:'create_link',cmd:item.cmd,series:'0',forced_storage:'0',disable_ad:'0',download:'0'});
  const m=String((res&&res.cmd)||'').match(/https?:\/\/\S+/);
  if(!m)throw new Error('البورتال ما ادناش رابط تشغيل للقناة دي. ممكن تكون واقفة أو مش ضمن الاشتراك.');
  return m[0];
}
;
/* ===== المشغّل الثابت: عنصر فيديو واحد، وتحرير البث القديم قبل الجديد ===== */
const video=$('video');
function candidatesFor(item,url){
  const out=[],seen=new Set();
  const add=(u,type,label)=>{if(u&&!seen.has(u+type)){seen.add(u+type);out.push({url:u,type,label});}};
  const clean=url.split('?')[0],q=url.includes('?')?'?'+url.split('?').slice(1).join('?'):'';
  if(item.xtreamLive||/\/live\/[^/]+\/[^/]+\/\d+/.test(clean)){
    const base=clean.replace(/\.(m3u8|ts)$/i,'');
    add(base+'.m3u8'+q,'hls','HLS');add(base+'.ts'+q,'mpegts','TS');add(base+q,'mpegts','TS بدون امتداد');
  }else if(/\.m3u8$/i.test(clean)){
    add(url,'hls','HLS');add(clean.replace(/\.m3u8$/i,'.ts')+q,'mpegts','TS');
  }else if(/\.ts$/i.test(clean)){
    add(url,'mpegts','TS');add(clean.replace(/\.ts$/i,'.m3u8')+q,'hls','HLS');
  }else if(/\.(mkv|avi|mov)$/i.test(clean)){
    add(url,'direct','مباشر');add(clean.replace(/\.(mkv|avi|mov)$/i,'.mp4')+q,'direct','MP4');
  }else if(/\.(mp4|webm|m4v)$/i.test(clean)){
    add(url,'direct','مباشر');
  }else{
    add(url,'mpegts','TS');add(url,'direct','مباشر');add(url,'hls','HLS');
  }
  return out;
}
function setOverlay(title,sub,spinner){
  const o=$('playOverlay');
  if(!title){o.classList.remove('show');return;}
  $('overlayTitle').textContent=title;
  $('overlayTitle').classList.toggle('failedWord',title==='فايلد');
  $('overlaySub').textContent=sub||'';
  $('overlaySpinner').style.display=spinner?'block':'none';
  o.classList.add('show');
}
function cleanupPlayers(){
  window.__jnoudDebug.cleanups++;
  if(hls){try{hls.destroy();}catch(e){}hls=null;}
  if(mpegtsPlayer){try{mpegtsPlayer.pause();mpegtsPlayer.unload();mpegtsPlayer.detachMediaElement();mpegtsPlayer.destroy();}catch(e){}mpegtsPlayer=null;}
  video.pause();video.removeAttribute('src');video.load();
}
function attempt(cand,seq){
  window.__jnoudDebug.attempts++;
  return new Promise(resolve=>{
    let done=false,netRetry=0,mediaRetry=0,reason='timeout',detail='';
    const finish=ok=>{if(done)return;done=true;clearTimeout(timer);
      video.removeEventListener('playing',onPlay);video.removeEventListener('timeupdate',onTime);video.removeEventListener('error',onErr,true);
      resolve({ok:!!(ok&&seq===playSeq),reason,detail});};
    const onPlay=()=>finish(true);
    const onTime=()=>{if(video.currentTime>0.15&&video.readyState>=2)finish(true);};
    const onErr=()=>{
      const c=video.error?video.error.code:0;
      reason=(c===3||c===4)?'codec':'network';detail='video-error-'+c;
      finish(false);
    };
    const timer=setTimeout(()=>{reason='timeout';finish(false);},14000);
    video.addEventListener('playing',onPlay);video.addEventListener('timeupdate',onTime);video.addEventListener('error',onErr,true);
    const tryPlay=()=>{video.play().catch(()=>{video.muted=true;$('muteBtn').textContent='🔇';video.play().catch(()=>{});});};
    try{
      if(cand.type==='hls'&&window.Hls&&Hls.isSupported()){
        // 1.1: بافر أهدى للايف من غير تسريع لحاق — التنتيش كان وقفة وبعدها سرعة
        const hlsCfg={enableWorker:true,backBufferLength:30,capLevelToPlayerSize:true,
          maxBufferLength:nowKind==='live'?30:60,maxMaxBufferLength:90,maxBufferSize:60*1000*1000,
          liveSyncDurationCount:4,liveMaxLatencyDurationCount:10,maxLiveSyncPlaybackRate:1.0,
          manifestLoadingTimeOut:10000,manifestLoadingMaxRetry:2,levelLoadingTimeOut:10000,levelLoadingMaxRetry:2,
          fragLoadingTimeOut:20000,fragLoadingMaxRetry:4,fragLoadingRetryDelay:1000};
        window.__jnoudDebug.lastHlsConfig=hlsCfg;
        hls=new Hls(hlsCfg);
        hls.loadSource(cand.url);hls.attachMedia(video);
        hls.on(Hls.Events.MANIFEST_PARSED,tryPlay);
        hls.on(Hls.Events.ERROR,(_,d)=>{
          if(!d.fatal)return;
          const code=(d.response&&d.response.code)||
            (d.networkDetails&&d.networkDetails.status)||
            (/404/.test(String(d.details||''))?404:0);
          if(done){ // خطأ قاتل بعد ما البث اشتغل: إعادة اتصال محدودة
            if(seq===playSeq&&nowItem){diagLog('انقطع البث','hls');scheduleReconnect(seq,'hls-'+String(d.details||'error'));}
            return;
          }
          if(d.type===Hls.ErrorTypes.NETWORK_ERROR&&netRetry<1){netRetry++;hls.startLoad();}
          else if(d.type===Hls.ErrorTypes.MEDIA_ERROR&&mediaRetry<1){mediaRetry++;hls.recoverMediaError();}
          else{
            reason=d.type===Hls.ErrorTypes.MEDIA_ERROR?'codec':(code===404?'notfound':'network');
            detail=String(d.details||'')+(code?' HTTP '+code:'');
            finish(false);
          }
        });
      }else if(cand.type==='mpegts'&&window.mpegts&&mpegts.isSupported()){
        window.__jnoudDebug.lastMpegtsConfig={enableStashBuffer:true,stashInitialSize:512*1024,liveBufferLatencyChasing:false};
        mpegtsPlayer=mpegts.createPlayer({type:'mpegts',isLive:nowKind==='live',url:cand.url},
          {enableWorker:true,enableStashBuffer:true,stashInitialSize:512*1024,liveBufferLatencyChasing:false});
        mpegtsPlayer.attachMediaElement(video);
        mpegtsPlayer.on(mpegts.Events.ERROR,(t,d)=>{
          reason=/MEDIA|CODEC|FORMAT/i.test(String(t)+' '+String(d))?'codec':'network';
          detail=String(t||'')+' '+String(d||'');
          finish(false);
        });
        mpegtsPlayer.load();tryPlay();
      }else if(cand.type==='hls'&&video.canPlayType('application/vnd.apple.mpegurl')){
        video.src=cand.url;tryPlay();
      }else if(cand.type==='direct'){
        video.src=cand.url;tryPlay();
      }else{reason='codec';finish(false);}
    }catch(e){reason='network';detail=String(e&&e.message||e);finish(false);}
  });
}
function markSelected(){
  document.querySelectorAll('#grid .item').forEach(d=>{
    d.classList.toggle('sel',!!(nowItem&&d.dataset.id===nowItem.id));
  });
}
async function resolveEntry(item){
  // لقطة مفضلة/آخر مشاهدة: نرجع للعنصر الحقيقي من القائمة الحالية
  // (الرابط بيتبني من الحساب الحالي، ومفيش رابط محفوظ على القرص)
  if(!item.entry)return item;
  if(item.kind&&item.kind!==kind)await loadKind(item.kind);
  const real=items.find(x=>x.id===item.id);
  if(!real)throw new Error('العنوان ده مش موجود في قائمة الحساب الحالي دلوقتي. ممكن اتشال من السيرفر.');
  return real;
}
function saveResume(){
  if(!nowResumeKey||nowKind==='live')return;
  const t=video.currentTime,d=video.duration;
  if(!isFinite(d)||d<=0)return;
  prefs.resume=prefs.resume||{};
  if(t>8&&t<d-5)prefs.resume[nowResumeKey]={t:Math.floor(t),d:Math.floor(d),at:Date.now(),
    epId:nowEpisodes[nowEpIndex]?String(nowEpisodes[nowEpIndex].id):''};
  else delete prefs.resume[nowResumeKey];
  storeSave();
}
function toastName(text){
  const t=$('nameToast');t.textContent=text;t.classList.add('show');
  clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('show'),2300);
}
async function play(item,epIndex){$('failedToast').classList.add('hidden');scheduleListHide(900);
  if(isItemLocked(item)&&!parentalUnlocked){
    askPin('«'+item.name+'» محمي بالقفل الأبوي.',()=>play(item,epIndex));return;
  }
  hideMsg($('playMsg'));saveResume();
  let title=item.name;
  try{ item=await resolveEntry(item); }
  catch(e){showPlayError(item,e.message);return;}
  let url=item.url;
  nowKind=item.kind||kind;
  nowEpisodes=[];nowEpIndex=-1;nowSeriesItem=null;
  try{
    if(item.cmd&&mode==='mac')url=await macLink(item);
    if(item.seriesId){
      const info=await fetchJSON(xtreamApi(current,'get_series_info','&series_id='+item.seriesId));
      nowEpisodes=Object.values(info.episodes||{}).flat();
      if(!nowEpisodes.length)throw new Error('مفيش حلقات متاحة للمسلسل ده على السيرفر.');
      nowSeriesItem=item;
      const saved=prefs.resume&&prefs.resume[accKey()+'|'+item.id];
      let idx=(typeof epIndex==='number')?epIndex:-1;
      if(idx<0&&saved&&saved.epId)idx=nowEpisodes.findIndex(e=>String(e.id)===saved.epId);
      nowEpIndex=idx>=0?idx:0;
      const ep=nowEpisodes[nowEpIndex];
      url=`${current.server}/series/${enc(current.username)}/${enc(current.password)}/${ep.id}.${ep.container_extension||'mp4'}`;
      title=item.name+' — '+ep.title;
    }
  }catch(e){showPlayError(item,e.message);return;}
  nowItem=item;markSelected();
  if(nowKind==='live'){speedIdx=1;video.playbackRate=1;}
  document.body.classList.remove('noItem');
  document.body.classList.toggle('liveMode',nowKind==='live');
  reconnectCount=0;clearTimeout(reconnectTimer);
  nowResumeKey=accKey()+'|'+item.id;
  $('nowTitle').textContent='▶ '+title;
  $('miniTitle').textContent=title;
  const catName=(cats.find(c=>String(c.category_id)===String(item.cat))||{}).category_name||item.catName||'';
  $('nowSub').textContent=(nowKind==='live'?'بث مباشر':nowKind==='vod'?'فيلم':'مسلسل')+(catName?' · '+catName:'');
  toastName(title);
  setControlsEnabled(true);
  renderEpisodes();
  pushRecent(entryOf(item,nowKind));
  const seq=++playSeq,cands=candidatesFor(item,url),tried=[];
  currentPlay={item,url,title,seq};
  let lastRes={reason:'network',detail:''};
  for(const cand of cands){
    if(seq!==playSeq)return;
    cleanupPlayers();
    setOverlay('جاري تشغيل «'+title+'»','بنجهز البث بصيغة '+cand.label+'…',true);
    tried.push(cand.label);
    const res=await attempt(cand,seq);
    if(lastRes.reason!=='notfound')lastRes=res;
    if(res.ok){
      setOverlay('');hideMsg($('playMsg'));updatePlayBtn();refreshTrackButtons();
      // استكمال فيلم/مسلسل من مكان ما وقف
      if(nowKind!=='live'){
        const saved=prefs.resume&&prefs.resume[nowResumeKey];
        const epOk=!nowEpisodes.length||!saved||!saved.epId||
          String(nowEpisodes[nowEpIndex].id)===saved.epId;
        if(saved&&saved.t>8&&epOk&&isFinite(video.duration)&&saved.t<video.duration-5){
          video.currentTime=saved.t;
          toastName('استكملنا «'+title+'» من '+fmt(saved.t));
        }
      }
      armWatchdog(seq);loadEpg(item);
      return;
    }
  }
  if(seq!==playSeq)return;
  // تصنيف أدق للسبب: نسأل السيرفر عن حالة رابط البث نفسه
  if(lastRes.reason==='network'&&navigator.onLine!==false){
    try{
      const r=await fetch(url,{method:'GET'});
      if(r.body&&r.body.cancel)r.body.cancel().catch(()=>{});
      if(r.status===404)lastRes={reason:'notfound',detail:'HTTP 404'};
      else if(r.status>=400)lastRes={reason:'network',detail:'HTTP '+r.status};
    }catch(e){/* يفضل السبب شبكة */}
  }
  if(seq!==playSeq)return;
  cleanupPlayers();
  setOverlay('فايلد','',false);
  showPlayError(item,'البث ده ما اشتغلش بعد تجربة الصيغ دي: '+tried.join('، ')+'.',
    navigator.onLine===false?'offline':lastRes.reason,lastRes.detail);
}

/* ===== إعادة اتصال محدودة: قطع الاتصال ورجوعه ===== */
function armWatchdog(seq){
  clearInterval(watchdogTimer);
  lastProgressAt=Date.now();lastProgressTime=video.currentTime;
  watchdogTimer=setInterval(()=>{
    if(seq!==playSeq||!nowItem||video.paused||video.ended)return;
    if(video.currentTime>lastProgressTime+0.2){
      lastProgressTime=video.currentTime;lastProgressAt=Date.now();reconnectCount=0;
      return;
    }
    // البث وقف ومفيش تقدم 9 ثواني: إعادة اتصال محدودة
    if(Date.now()-lastProgressAt>6000&&video.readyState<3)
      scheduleReconnect(seq,'stall');
  },1500);
}
function scheduleReconnect(seq,why){
  if(seq!==playSeq||!currentPlay||reconnectTimer)return;
  if(reconnectCount>=MAX_RECONNECT){
    clearInterval(watchdogTimer);cleanupPlayers();
    setOverlay('فايلد','',false);
    showPlayError(currentPlay.item,
      'البث قطع وحاولنا نعيد الاتصال '+MAX_RECONNECT+' مرات وما نفعش.',
      navigator.onLine===false?'offline':'network',why);
    return;
  }
  reconnectCount++;window.__jnoudDebug.reconnects++;
  const delay=RECONNECT_DELAYS[Math.min(reconnectCount-1,RECONNECT_DELAYS.length-1)];
  setOverlay('انقطع البث… بنعيد الاتصال',
    'محاولة '+reconnectCount+' من '+MAX_RECONNECT+' — «'+currentPlay.title+'»',true);
  reconnectTimer=setTimeout(async()=>{
    reconnectTimer=null;
    if(seq!==playSeq||!currentPlay)return;
    const {item,url,title}=currentPlay;
    let lastRes={reason:'network',detail:why};
    for(const cand of candidatesFor(item,url)){
      if(seq!==playSeq)return;
      cleanupPlayers();
      const res=await attempt(cand,seq);
      lastRes=res;
      if(res.ok){
        setOverlay('');hideMsg($('playMsg'));updatePlayBtn();refreshTrackButtons();
        toastName('رجع البث: '+title);
        lastProgressAt=Date.now();lastProgressTime=video.currentTime;
        armWatchdog(seq);
        return;
      }
    }
    if(seq===playSeq)scheduleReconnect(seq,lastRes.reason);
  },delay);
}
window.addEventListener('offline',()=>{
  $('netBanner').classList.add('show');
  if(nowItem&&currentPlay)setOverlay('النت قطع','هنعيد الاتصال لوحده لما النت يرجع…',true);
});
window.addEventListener('online',()=>{
  $('netBanner').classList.remove('show');
  if(nowItem&&currentPlay&&video.paused===false||nowItem&&currentPlay&&video.readyState<3){
    reconnectCount=0;clearTimeout(reconnectTimer);reconnectTimer=null;
    scheduleReconnect(playSeq,'online');
  }
});
video.addEventListener('error',()=>{
  if(nowItem&&currentPlay&&video.readyState<2&&!video.paused)
    scheduleReconnect(playSeq,'video-error');
},true);
function renderEpisodes(){
  const box=$('episodesBox'),list=$('episodesList');
  const has=nowEpisodes.length>0;
  box.classList.toggle('hidden',!has);
  $('episodesBtn').classList.toggle('hidden',!has);
  list.innerHTML='';
  nowEpisodes.forEach((ep,i)=>{
    const b=document.createElement('button');
    b.className='epBtn'+(i===nowEpIndex?' on':'');
    b.textContent=ep.title||('حلقة '+(i+1));
    b.onclick=()=>{if(nowSeriesItem)play(nowSeriesItem,i);};
    list.append(b);
  });
}
function reasonText(reason,detail){
  if(reason==='notfound')return 'السبب: السيرفر رد إن البث مش موجود (404) — القناة ممكن تكون واقفة أو اتشالت من السيرفر.';
  if(reason==='codec')return 'السبب: صيغة أو كودك البث مش مدعوم في المشغّل.';
  if(reason==='timeout')return 'السبب: البث ما بدأش في وقت معقول — ممكن السيرفر بطيء أو القناة واقفة.';
  if(reason==='offline')return 'السبب: النت قطع. لما النت يرجع دوس إعادة المحاولة.';
  return 'السبب: مشكلة اتصال بالسيرفر (ممكن يكون واقف أو مانع التشغيل CORS).';
}
function showPlayError(item,text,reason,detail){
  window.__jnoudDebug.lastError=(reason||'')+' '+(detail||'');diagLog('خطأ بث: '+(reason||'غير مصنف'),detail);
  setOverlay('');
  const t=$('failedToast');$('failedReason').textContent=reasonText(reason,detail).replace(/^السبب: /,'');
  t.classList.remove('hidden');
  $('failedRetry').onclick=()=>{t.classList.add('hidden');play(item);};
  $('failedNext').onclick=()=>{t.classList.add('hidden');stepChannel(1);};
  clearTimeout(t._h);t._h=setTimeout(()=>t.classList.add('hidden'),12000);
  const el=$('playMsg');el.className='msg failed';el.innerHTML='';
}
function stepChannel(dir){
  if(!nowList.length)return;
  const i=nowItem?nowList.findIndex(x=>x.id===nowItem.id):-1;
  const n=nowList[(i+dir+nowList.length)%nowList.length];
  if(n)play(n);
}
function stopVideo(){
  saveResume();
  playSeq++;currentPlay=null;reconnectCount=0;
  clearTimeout(reconnectTimer);reconnectTimer=null;clearInterval(watchdogTimer);
  document.body.classList.add('noItem');document.body.classList.remove('liveMode');
  cleanupPlayers();setOverlay('');hideMsg($('playMsg'));
  nowItem=null;$('epgBox').classList.add('hidden');nowResumeKey=null;nowEpisodes=[];nowEpIndex=-1;nowSeriesItem=null;
  markSelected();updatePlayBtn();renderEpisodes();
  if(viewMode==='mini')setViewMode('browse');
  $('nowTitle').textContent='لسه ما اخترتش قناة';
  $('nowSub').textContent='اختار قناة من القائمة وهتشتغل هنا، والمشغّل هيفضل ثابت قدامك وانت بتسكرول.';
  $('seekWrap').classList.remove('show');$('ovSeekRow').classList.remove('show');
  setControlsEnabled(false);
}
function setControlsEnabled(on){
  ['prevBtn','playPauseBtn','nextBtn','muteBtn','vol','favBtn','back10Btn','fwd10Btn',
   'speedBtn','stopBtn','fsBtn','miniBtn','seek',
   'ovPrev','ovPlay','ovNext','ovBack10','ovFwd10','ovMute','ovVol','ovQuality',
   'ovAudio','ovSubs','ovAspect','ovSpeed','ovMini','ovFs','ovSeek']
   .forEach(id=>{const el=$(id);if(el)el.disabled=!on;});
  const vod=on&&nowKind!=='live';
  $('back10Btn').disabled=!vod;$('fwd10Btn').disabled=!vod;$('speedBtn').disabled=!vod;
  $('ovBack10').disabled=!vod;$('ovFwd10').disabled=!vod;$('ovSpeed').disabled=!vod;
  if(!on)$('videoWrap').classList.remove('showOv');
  updateFavBtn();
}
function updateFavBtn(){
  const b=$('favBtn');if(!b)return;
  const on=!!(nowItem&&isFav(nowItem.id));
  b.textContent=on?'★':'☆';b.classList.toggle('on',on);
  b.title=on?'شيل من المفضلة':'ضيف للمفضلة';
}
function renderRecent(){
  const list=$('recentList');if(!list)return;
  list.innerHTML='';
  const rows=recentList().slice(0,6);
  if(!rows.length){
    list.innerHTML='<p class="note">لسه مفيش حاجة اتشافت. أول قناة أو فيلم تشغّله هيظهر هنا.</p>';
    return;
  }
  rows.forEach(e=>{
    const b=document.createElement('button');b.className='recentRow';
    const nm=document.createElement('span');nm.className='rn';nm.textContent=e.name;
    const kk=document.createElement('span');kk.className='rk';
    kk.textContent=e.kind==='live'?'مباشر':e.kind==='vod'?'فيلم':'مسلسل';
    b.append(thumbOf(e),nm,kk);
    b.onclick=()=>play({...e,entry:true});
    list.append(b);
  });
}

/* ===== تحكمات: مباشر خفيفة من غير شريط وقت، وأفلام كاملة ===== */
function updatePlayBtn(){
  const ic=video.paused?'▶':'⏸';
  $('playPauseBtn').textContent=ic;$('ovPlay').textContent=ic;
}
function togglePlay(){
  if(!nowItem)return;
  if(video.paused)video.play().catch(()=>{});else video.pause();
  setTimeout(updatePlayBtn,60);
}
$('playPauseBtn').onclick=togglePlay;
$('ovPlay').onclick=togglePlay;
video.addEventListener('play',()=>{updatePlayBtn();pokeOverlay();});
video.addEventListener('pause',()=>{updatePlayBtn();saveResume();pokeOverlay(true);});
video.addEventListener('ended',()=>{
  saveResume();
  if(nowSeriesItem&&nowEpIndex>=0&&nowEpIndex<nowEpisodes.length-1)
    play(nowSeriesItem,nowEpIndex+1);
});
$('prevBtn').onclick=()=>stepChannel(-1);
$('nextBtn').onclick=()=>stepChannel(1);
$('ovPrev').onclick=()=>stepChannel(-1);
$('ovNext').onclick=()=>stepChannel(1);
$('stopBtn').onclick=stopVideo;
$('favBtn').onclick=()=>{if(nowItem)toggleFav(entryOf(nowItem,nowKind));};
function setMute(m){
  video.muted=m;
  $('muteBtn').textContent=m?'🔇':'🔊';$('ovMute').textContent=m?'🔇':'🔊';
}
$('muteBtn').onclick=()=>setMute(!video.muted);
$('ovMute').onclick=()=>setMute(!video.muted);
function setVol(v){
  video.volume=v/100;setMute(video.volume===0);
  $('vol').value=v;$('ovVol').value=v;
}
$('vol').addEventListener('input',e=>setVol(+e.target.value));
$('ovVol').addEventListener('input',e=>setVol(+e.target.value));
video.volume=0.9;
function seekBy(sec){
  if(nowKind==='live'||!isFinite(video.duration))return;
  video.currentTime=Math.max(0,Math.min(video.duration-0.2,video.currentTime+sec));
  toastName((sec>0?'تقديم ':'رجوع ')+Math.abs(sec)+' ثواني — '+fmt(video.currentTime));
}
$('back10Btn').onclick=()=>seekBy(-10);
$('fwd10Btn').onclick=()=>seekBy(10);
$('ovBack10').onclick=()=>seekBy(-10);
$('ovFwd10').onclick=()=>seekBy(10);
function cycleSpeed(){
  speedIdx=(speedIdx+1)%SPEEDS.length;
  video.playbackRate=SPEEDS[speedIdx];
  const lbl=SPEEDS[speedIdx]+'×';
  $('speedBtn').textContent=lbl;$('ovSpeed').textContent=lbl;
  toastName('سرعة التشغيل '+lbl);
}
$('speedBtn').onclick=cycleSpeed;
$('ovSpeed').onclick=cycleSpeed;
$('episodesBtn').onclick=()=>{
  $('episodesBox').classList.toggle('hidden');
  $('episodesBox').scrollIntoView({behavior:'smooth',block:'nearest'});
};
/* نسبة العرض: احتواء / ملء / تمديد */
const ASPECTS=[['contain','احتواء'],['cover','ملء الشاشة'],['fill','تمديد']];
$('ovAspect').onclick=()=>{
  const i=(ASPECTS.findIndex(a=>a[0]===aspectMode)+1)%ASPECTS.length;
  aspectMode=ASPECTS[i][0];video.style.objectFit=aspectMode;
  $('ovAspect').textContent=ASPECTS[i][1];
  toastName('نسبة العرض: '+ASPECTS[i][1]);
};
/* جودة وصوت وترجمة لو البث يدعمها */
function trackMenu(title,options,currentIdx,onPick){
  const m=$('trackMenu');m.innerHTML='';
  const h=document.createElement('h4');h.textContent=title;m.append(h);
  options.forEach((label,i)=>{
    const b=document.createElement('button');
    b.textContent=label;if(i===currentIdx)b.classList.add('on');
    b.onclick=()=>{onPick(i);m.classList.add('hidden');pokeOverlay();};
    m.append(b);
  });
  m.classList.remove('hidden');pokeOverlay(true);
}
function refreshTrackButtons(){
  const hasQ=!!(hls&&hls.levels&&hls.levels.length>1);
  const hasA=!!(hls&&hls.audioTracks&&hls.audioTracks.length>1);
  const hasS=!!((hls&&hls.subtitleTracks&&hls.subtitleTracks.length)||
    (video.textTracks&&video.textTracks.length));
  $('ovQuality').disabled=!hasQ;$('ovAudio').disabled=!hasA;$('ovSubs').disabled=!hasS;
  $('ovQuality').title=hasQ?'جودة البث':'الجودة مش متاحة للاختيار في البث ده';
  $('ovAudio').title=hasA?'مسار الصوت':'مفيش مسارات صوت بديلة في البث ده';
  $('ovSubs').title=hasS?'الترجمة':'مفيش ترجمة في البث ده';
}
$('ovQuality').onclick=()=>{
  if(!hls||!hls.levels)return;
  const opts=['تلقائي'].concat(hls.levels.map(l=>
    (l.height?l.height+'p':Math.round((l.bitrate||0)/1000)+'kbps')));
  trackMenu('جودة البث',opts,hls.autoLevelEnabled?0:hls.currentLevel+1,i=>{
    hls.currentLevel=i-1;
    toastName('الجودة: '+opts[i]);
  });
};
$('ovAudio').onclick=()=>{
  if(!hls||!hls.audioTracks)return;
  const opts=hls.audioTracks.map((t,i)=>t.name||t.lang||('مسار '+(i+1)));
  trackMenu('مسار الصوت',opts,hls.audioTrack,i=>{
    hls.audioTrack=i;toastName('الصوت: '+opts[i]);
  });
};
$('ovSubs').onclick=()=>{
  if(hls&&hls.subtitleTracks&&hls.subtitleTracks.length){
    const opts=['من غير ترجمة'].concat(hls.subtitleTracks.map((t,i)=>t.name||t.lang||('ترجمة '+(i+1))));
    trackMenu('الترجمة',opts,hls.subtitleTrack+1,i=>{
      hls.subtitleTrack=i-1;toastName(i?'الترجمة: '+opts[i]:'الترجمة مقفولة');
    });
  }else if(video.textTracks&&video.textTracks.length){
    const opts=['من غير ترجمة'].concat([...video.textTracks].map((t,i)=>t.label||t.language||('ترجمة '+(i+1))));
    const cur=[...video.textTracks].findIndex(t=>t.mode==='showing');
    trackMenu('الترجمة',opts,cur+1,i=>{
      [...video.textTracks].forEach((t,j)=>t.mode=(j===i-1)?'showing':'disabled');
      toastName(i?'الترجمة: '+opts[i]:'الترجمة مقفولة');
    });
  }
};
document.addEventListener('click',e=>{
  if(!$('trackMenu').contains(e.target)&&!['ovQuality','ovAudio','ovSubs'].includes(e.target.id))
    $('trackMenu').classList.add('hidden');
});
/* تحكمات فوقية تظهر مع الماوس وتختفي بعد ثواني */
let ovTimer=null;
function pokeOverlay(sticky){
  if(!nowItem)return;
  $('videoWrap').classList.add('showOv');
  clearTimeout(ovTimer);
  if(!sticky&&!video.paused)
    ovTimer=setTimeout(()=>{
      if($('trackMenu').classList.contains('hidden'))
        $('videoWrap').classList.remove('showOv');
    },2600);
}
/* 1.4: في الشاشة الكاملة حركة الماوس تظهر الشريط الأسفل والبيانات،
   وتختفي بعد 3 ثواني من غير حركة (وتفضل لو الفيديو واقف مؤقتاً
   أو الماوس فوق الشريط نفسه) */
let fsUiTimer=null,fsUiHover=false;
function inFullscreen(){return fsMode||!!document.fullscreenElement||document.body.classList.contains('fsMode');}
function pokeFsUi(){
  if(!inFullscreen())return;
  document.body.classList.add('fsShow');
  clearTimeout(fsUiTimer);
  fsUiTimer=setTimeout(()=>{
    if(!fsUiHover&&!(typeof video!=='undefined'&&video.paused))
      document.body.classList.remove('fsShow');
  },3000);
}
function clearFsUi(){clearTimeout(fsUiTimer);document.body.classList.remove('fsShow');}
document.addEventListener('mousemove',()=>{if(inFullscreen())pokeFsUi();});
$('nowBox').addEventListener('mouseenter',()=>{fsUiHover=true;clearTimeout(fsUiTimer);if(inFullscreen())document.body.classList.add('fsShow');});
$('nowBox').addEventListener('mouseleave',()=>{fsUiHover=false;pokeFsUi();});
window.__jnoudFsUi={pokeFsUi,clearFsUi,inFullscreen};
$('videoWrap').addEventListener('mousemove',e=>{
  pokeOverlay();
  if(e.target.id==='ovSeek'&&nowKind!=='live'&&typeof showSeekTip==='function')
    showSeekTip(e.target,e.clientX);
});
$('videoWrap').addEventListener('mouseleave',()=>{
  if(!video.paused&&$('trackMenu').classList.contains('hidden'))
    $('videoWrap').classList.remove('showOv');
});
function fmt(t){if(!isFinite(t))return '0:00';const m=Math.floor(t/60),s=Math.floor(t%60);return m+':'+String(s).padStart(2,'0');}
let lastResumeSave=0,seekDragging=false;
video.addEventListener('timeupdate',()=>{
  const seekable=isFinite(video.duration)&&video.duration>0&&nowKind!=='live';
  $('seekWrap').classList.toggle('show',seekable);
  $('ovSeekRow').classList.toggle('show',seekable);
  if(seekable){
    const v=Math.round(video.currentTime/video.duration*1000);
    const fill=(video.currentTime/video.duration*100).toFixed(2)+'%';
    if(!seekDragging){
      $('seek').value=v;$('ovSeek').value=v;
      $('seek').style.setProperty('--fill',fill);
      $('ovSeek').style.setProperty('--fill',fill);
    }
    const lbl=fmt(video.currentTime)+' / '+fmt(video.duration)+
      ' · -'+fmt(Math.max(0,video.duration-video.currentTime));
    $('timeLbl').textContent=lbl;$('ovTime').textContent=lbl;
    if(Date.now()-lastResumeSave>4000){lastResumeSave=Date.now();saveResume();}
  }
  // مباشر: مؤشر بس، وزر رجوع للمباشر لو متأخر فعلاً عن الحافة
  if(nowKind==='live'&&video.seekable&&video.seekable.length){
    const edge=video.seekable.end(video.seekable.length-1);
    $('backLiveBtn').classList.toggle('behind',isFinite(edge)&&edge-video.currentTime>12);
  }else $('backLiveBtn').classList.remove('behind');
});
function seekInput(e){
  if(isFinite(video.duration)&&video.duration>0&&nowKind!=='live'){
    video.currentTime=e.target.value/1000*video.duration;
    const fill=(e.target.value/10)+'%';
    $('seek').style.setProperty('--fill',fill);
    $('ovSeek').style.setProperty('--fill',fill);
    showSeekTip(e.target);
  }
}
function showSeekTip(input,clientX){
  if(!isFinite(video.duration)||video.duration<=0)return;
  const r=input.getBoundingClientRect();
  const ratio=clientX!==undefined?Math.max(0,Math.min(1,(clientX-r.left)/r.width)):input.value/1000;
  const tip=$('seekTip');
  tip.textContent=fmt(ratio*video.duration);
  tip.style.left=(r.left+ratio*r.width)+'px';
  tip.style.top=r.top+'px';
  tip.classList.add('show');
}
function hideSeekTip(){$('seekTip').classList.remove('show');}
[$('seek'),$('ovSeek')].forEach(input=>{
  input.addEventListener('input',seekInput);
  input.addEventListener('pointermove',e=>{
    if(nowKind!=='live')showSeekTip(input,e.clientX);
  });
  input.addEventListener('pointerleave',()=>{if(!seekDragging)hideSeekTip();});
  input.addEventListener('pointerdown',()=>{
    seekDragging=true;input.classList.add('dragging');pokeOverlay(true);
  });
  window.addEventListener('pointerup',()=>{
    if(seekDragging){seekDragging=false;input.classList.remove('dragging');
      hideSeekTip();pokeOverlay();}
  });
});
$('backLiveBtn').onclick=()=>{
  if(video.seekable&&video.seekable.length)
    video.currentTime=Math.max(0,video.seekable.end(video.seekable.length-1)-2);
};

/* ===== أوضاع العرض: تصفح / تركيز / مصغّر / ملء شاشة ===== */
function setViewMode(m){
  const wrap=$('videoWrap');
  if(m==='mini'&&!nowItem)return;
  if(viewMode==='mini'&&m!=='mini'){
    wrap.classList.remove('mini');
    wrap.style.left='';wrap.style.top='';wrap.style.width='';wrap.style.height='';
    $('miniPlaceholder').classList.remove('show');
    document.body.classList.remove('miniMode');
  }
  viewMode=m;
  document.body.classList.toggle('focusMode',m==='focus');
  $('focusBtn').textContent=m==='focus'?'تصفح':'تركيز';
  $('focusBtn').classList.toggle('on',m==='focus');
  if(m==='mini'){
    $('miniPlaceholder').style.height=wrap.offsetHeight+'px';
    $('miniPlaceholder').classList.add('show');
    wrap.classList.add('mini');
    const mw=(prefs.settings.layout&&prefs.settings.layout.miniW)||320;
    wrap.style.width=mw+'px';wrap.style.height=Math.round(mw*9/16)+'px';
    wrap.style.left='18px';
    wrap.style.top=(window.innerHeight-Math.round(mw*9/16)-48)+'px';
    document.body.classList.add('miniMode');
    // ادفع محتوى عمود المشغّل لفوق عشان آخر مشاهدة ونص الإرشاد
    // ما يتغطوش بالمصغّر، وكرر بعد استقرار التوزيع (توست/صور)
    const pushAboveMini=()=>{
      if(viewMode!=='mini')return;
      const pc=$('playerCol'),rb=$('recentBox'),hint=document.querySelector('.idleHint');
      const miniTop=wrap.getBoundingClientRect().top;
      const bottom=Math.max(rb?rb.getBoundingClientRect().bottom:0,
        hint?hint.getBoundingClientRect().bottom:0);
      if(bottom>miniTop-16)pc.scrollTop+=bottom-(miniTop-16);
    };
    requestAnimationFrame(()=>requestAnimationFrame(pushAboveMini));
    setTimeout(pushAboveMini,120);setTimeout(pushAboveMini,420);
    toastName('صورة مصغرة — البث مكمل وانت بتتصفح');
  }
}
$('focusBtn').onclick=()=>setViewMode(viewMode==='focus'?'browse':'focus');
$('miniBtn').onclick=()=>setViewMode('mini');
$('ovMini').onclick=()=>setViewMode('mini');
$('miniRestoreBtn').onclick=()=>setViewMode('browse');
$('miniRestoreBtn2').onclick=()=>setViewMode('browse');
$('miniCloseBtn').onclick=()=>stopVideo();
/* سحب المصغّر */
(function(){
  const bar=$('miniBar'),wrap=$('videoWrap');
  let drag=null;
  bar.addEventListener('pointerdown',e=>{
    if(e.target.tagName==='BUTTON')return;
    const r=wrap.getBoundingClientRect();
    drag={dx:e.clientX-r.left,dy:e.clientY-r.top};
    e.preventDefault();
  });
  window.addEventListener('pointermove',e=>{
    if(!drag)return;
    const x=Math.max(0,Math.min(window.innerWidth-wrap.offsetWidth,e.clientX-drag.dx));
    const y=Math.max(0,Math.min(window.innerHeight-wrap.offsetHeight,e.clientY-drag.dy));
    wrap.style.left=x+'px';wrap.style.top=y+'px';
  });
  window.addEventListener('pointerup',()=>drag=null);
})();
/* ملء الشاشة: دبل كليك أو زرار، وEsc يرجع لنفس المكان */
let fsScrollTop=0,fsKbIndex=-1,fsMode=false;
async function toggleFullscreen(){
  if(!nowItem&&!fsMode)return;
  const w=$('videoWrap');
  if(fsMode||document.fullscreenElement){
    fsMode=false;document.body.classList.remove('fsMode');clearFsUi();
    if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
    if(window.jnoudWin)await window.jnoudWin.setFullscreen(false);
    // الرجوع لنفس مكان السكرول والاختيار بالظبط بعد ما النافذة ترجع لحجمها
    setTimeout(()=>{
      $('contentScroll').scrollTop=fsScrollTop;
      kbIndex=fsKbIndex;markKb(false);
    },380);
  }else{
    fsScrollTop=$('contentScroll').scrollTop;fsKbIndex=kbIndex;
    fsMode=true;document.body.classList.add('fsMode');
    if(window.jnoudWin)await window.jnoudWin.setFullscreen(true);
    else if(w.requestFullscreen)w.requestFullscreen().catch(()=>{});
    pokeOverlay();pokeFsUi();
  }
}
$('fsBtn').onclick=toggleFullscreen;
$('ovFs').onclick=toggleFullscreen;
video.addEventListener('dblclick',toggleFullscreen);
$('videoWrap').addEventListener('dblclick',e=>{
  if(e.target===video)return;
  if(e.target.closest('button,input,#ovControls,#miniBar,#trackMenu'))return;
  toggleFullscreen();
});
document.addEventListener('fullscreenchange',()=>{
  if(!document.fullscreenElement&&fsMode&&!window.jnoudWin)toggleFullscreen();
  if(!document.fullscreenElement&&!fsMode)clearFsUi();
  if(document.fullscreenElement)pokeFsUi();
});

/* ===== تنقل الكيبورد في القائمة ===== */
function gridCols(){
  const itemsEl=document.querySelectorAll('#grid .item');
  if(itemsEl.length<2)return 1;
  const top=itemsEl[0].offsetTop;let c=0;
  for(const el of itemsEl){if(el.offsetTop===top)c++;else break;}
  return Math.max(1,c);
}
function markKb(scroll=true){
  document.querySelectorAll('#grid .item').forEach(d=>{
    d.classList.toggle('kb',+d.dataset.idx===kbIndex);
  });
  const el=document.querySelector('#grid .item.kb');
  if(el&&scroll)el.scrollIntoView({block:'nearest'});
}
function moveKb(delta){
  const list=filteredItems();
  if(!list.length)return;
  if(kbIndex<0)kbIndex=nowItem?Math.max(0,list.findIndex(i=>i.id===nowItem.id)):0;
  else kbIndex=Math.max(0,Math.min(list.length-1,kbIndex+delta));
  if(kbIndex>=visibleCount){visibleCount=kbIndex+PAGE;render(false);}
  markKb();
}
document.addEventListener('keydown',e=>{
  const tag=(e.target.tagName||'').toLowerCase();
  if(tag==='input'||tag==='select'||tag==='textarea')return;
  if($('appView').classList.contains('hidden'))return;
  const cols=gridCols();
  if(e.key==='ArrowDown'){e.preventDefault();moveKb(cols);}
  else if(e.key==='ArrowUp'){e.preventDefault();moveKb(-cols);}
  else if(e.key==='ArrowLeft'){e.preventDefault();moveKb(1);}   // RTL: الشمال هو اللي بعده
  else if(e.key==='ArrowRight'){e.preventDefault();moveKb(-1);}
  else if(e.key==='PageDown'){e.preventDefault();moveKb(cols*4);}
  else if(e.key==='PageUp'){e.preventDefault();moveKb(-cols*4);}
  else if(e.key==='Enter'){
    const list=filteredItems();
    if(kbIndex>=0&&list[kbIndex]){e.preventDefault();play(list[kbIndex]);}
  }
  else if(e.key===' '){e.preventDefault();togglePlay();}
  else if(e.key==='f'||e.key==='F'){toggleFullscreen();}
  else if(e.key==='m'||e.key==='M'){if(nowItem)setMute(!video.muted);}
  else if(e.key==='Escape'&&fsMode){toggleFullscreen();}
  else if(e.key==='Escape'&&viewMode==='mini'){
    setViewMode('browse');
  }
});

/* ===== البداية: فتح على آخر حساب ===== */
(async()=>{
  const data=await storeLoad();
  accounts=data.accounts||[];lastId=data.lastId||null;
  if(data.prefs){prefs.fav=data.prefs.fav||{};prefs.recent=data.prefs.recent||{};prefs.resume=data.prefs.resume||{};
    if(data.prefs.settings)prefs.settings={...prefs.settings,...data.prefs.settings,
      parental:{...prefs.settings.parental,...(data.prefs.settings.parental||{})}};
    prefs.settings.updateUrl=normalizeUpdateUrl(prefs.settings.updateUrl);}
  applyTheme();renderSettings();
  renderAccounts();setControlsEnabled(false);renderRecent();
  const last=accounts.find(a=>a.id===lastId)||accounts[0];
  if(last){
    showLogin(false);
    showMsg($('loginMsg'),'جاري الدخول على آخر حساب «'+(last.name||typeLabel(last.type))+'»…','ok');
    const entered=await connectAccount(last);
    if(!entered){
      // بعد التحديث أو أول فتح ممكن النت/السيرفر يتأخر ثواني:
      // محاولة تانية واحدة قبل ما نسيبه على شاشة الدخول.
      showMsg($('loginMsg'),'بنحاول ندخل على آخر حساب مرة تانية…','ok');
      await new Promise(r=>setTimeout(r,2500));
      await connectAccount(last);
    }
  }else{
    showLogin(false);
    if(storeLoadError)showMsg($('loginMsg'),'⚠️ '+storeLoadError,'err');
  }
})();
;
/* ===== المرحلة الرابعة: ثيمات وتشخيص وقفل أبوي وEPG وتحديث ===== */
function applyTheme(){
  const light=prefs.settings.theme==='light';
  document.body.classList.toggle('light',light);
  $('themeBtn').textContent=light?'🌙':'☀️';
  $('themeDarkBtn').classList.toggle('on',!light);
  $('themeLightBtn').classList.toggle('on',light);
}
async function setTheme(th){prefs.settings.theme=th;applyTheme();await storeSave();}
$('themeBtn').onclick=()=>setTheme(prefs.settings.theme==='light'?'dark':'light');
$('themeDarkBtn').onclick=()=>setTheme('dark');
$('themeLightBtn').onclick=()=>setTheme('light');

/* --- القفل الأبوي --- */
function parental(){return prefs.settings.parental;}
function isCatLocked(catId){
  const p=parental();if(!p.enabled)return false;
  return p.lockedCats.some(c=>c.key===kind+':'+catId);
}
function isItemLocked(item){
  const p=parental();if(!p.enabled||!item)return false;
  const k=item.kind||kind;
  if(p.lockedItems.some(x=>x.id===item.id))return true;
  return p.lockedCats.some(c=>c.key===k+':'+String(item.cat||''));
}
async function pinHash(pin,salt){
  const data=new TextEncoder().encode(salt+':'+pin);
  const buf=await crypto.subtle.digest('SHA-256',data);
  return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
function askPin(why,cb){
  pinPending=cb;$('pinWhy').textContent=why+' اكتب الرقم السري عشان تكمل.';
  $('pinInput').value='';hideMsg($('pinMsg'));
  $('pinModal').classList.add('show');setTimeout(()=>$('pinInput').focus(),60);
}
$('pinCancelBtn').onclick=()=>{$('pinModal').classList.remove('show');pinPending=null;};
async function pinSubmit(){
  const pin=$('pinInput').value.trim(),p=parental();
  if((await pinHash(pin,p.salt))!==p.hash){
    showMsg($('pinMsg'),'الرقم السري غلط. جرّب تاني.','err');diagLog('قفل أبوي','محاولة فتح برقم غلط');return;
  }
  parentalUnlocked=true;$('pinModal').classList.remove('show');
  toastName('اتفتح القفل الأبوي لحد ما تقفل البرنامج أو تقفله بنفسك');
  renderSettings();renderCats();render(false);
  const cb=pinPending;pinPending=null;if(cb)cb();
}
$('pinOkBtn').onclick=pinSubmit;
$('pinInput').addEventListener('keydown',e=>{if(e.key==='Enter')pinSubmit();});
$('parentalEnableBtn').onclick=async()=>{
  const pin=$('pinNew').value.trim();
  if(!/^\d{4,8}$/.test(pin)){$('parentalMsg').textContent='الرقم السري لازم 4–8 أرقام.';return;}
  const p=parental();
  p.salt=[...crypto.getRandomValues(new Uint8Array(12))].map(b=>b.toString(16).padStart(2,'0')).join('');
  p.hash=await pinHash(pin,p.salt);p.enabled=true;parentalUnlocked=true;
  $('pinNew').value='';await storeSave();renderSettings();renderCats();
  $('parentalMsg').textContent='اتفعّل القفل الأبوي ✓ علّم على التصنيفات المحمية تحت.';
};
$('parentalLockNowBtn').onclick=()=>{
  parentalUnlocked=false;renderSettings();renderCats();render(false);
  $('parentalMsg').textContent='اتقفل 🔒 المحتوى المحمي هيطلب الرقم السري.';
};
$('parentalDisableBtn').onclick=()=>{
  const doDisable=async()=>{
    const p=parental();p.enabled=false;p.salt='';p.hash='';p.lockedCats=[];p.lockedItems=[];
    parentalUnlocked=false;await storeSave();renderSettings();renderCats();render(false);
    $('parentalMsg').textContent='اتلغى القفل الأبوي.';
  };
  if(parentalUnlocked)doDisable();else askPin('إلغاء القفل الأبوي محتاج الرقم السري.',doDisable);
};
$('lockCurrentBtn').onclick=async()=>{
  if(!nowItem){$('parentalMsg').textContent='شغّل قناة الأول وبعدين اقفلها.';return;}
  const p=parental();
  if(!p.lockedItems.some(x=>x.id===nowItem.id))
    p.lockedItems.push({id:nowItem.id,name:nowItem.name});
  await storeSave();renderSettings();render(false);
  $('parentalMsg').textContent='«'+nowItem.name+'» بقت محمية 🔒';
};
function renderLockCats(){
  const box=$('lockCatsList');box.innerHTML='';
  if(!cats.length){box.innerHTML='<p class="note">ادخل على حساب الأول عشان تظهر التصنيفات.</p>';return;}
  const p=parental();
  cats.forEach(c=>{
    const key=kind+':'+String(c.category_id);
    const row=document.createElement('label');row.className='lockCatRow';
    const cb=document.createElement('input');cb.type='checkbox';
    cb.checked=p.lockedCats.some(x=>x.key===key);
    cb.onchange=async()=>{
      if(cb.checked)p.lockedCats.push({key,name:c.category_name});
      else p.lockedCats=p.lockedCats.filter(x=>x.key!==key);
      await storeSave();renderCats();render(false);
    };
    const sp=document.createElement('span');sp.textContent='🔒 '+c.category_name;
    row.append(cb,sp);box.append(row);
  });
  const li=$('lockedItemsList');
  li.textContent=p.lockedItems.length?
    'قنوات محمية: '+p.lockedItems.map(x=>x.name).join('، '):'مفيش قنوات محمية لوحدها لسه.';
}

/* --- التشخيص: من غير روابط أو بيانات دخول --- */
function diagText(){
  const st=!nowItem?'مفيش بث شغال':
    (video.paused?'واقف مؤقتاً':'شغال')+' · '+(nowKind==='live'?'بث مباشر':nowKind==='vod'?'فيلم':'مسلسل')+
    (video.videoWidth?' · '+video.videoWidth+'×'+video.videoHeight:'')+
    (hls&&hls.levels&&hls.levels[hls.currentLevel]?' · جودة '+(hls.levels[hls.currentLevel].height||'?')+'p':'');
  const lines=[
    'مشغّل جنود الخفاء — تشخيص',
    'الإصدار: '+APP_VERSION,
    'النظام: '+(/Win64|x64|WOW64/.test(navigator.userAgent)?'ويندوز 64-bit':/Windows/.test(navigator.userAgent)?'ويندوز':navigator.platform),
    'الثيم: '+(prefs.settings.theme==='light'?'فاتح':'غامق'),
    'حسابات محفوظة: '+accounts.length+' (الأسماء والبيانات مش بتظهر هنا)',
    'ملف الحسابات: '+(storeStatus?(storeStatus.fileExists?'موجود ('+storeStatus.fileSize+' بايت)':'مش موجود لسه')+
      ' · آخر حفظ: '+(storeStatus.lastSaveOk===null?'لسه ما حصلش في الجلسة دي':
        storeStatus.lastSaveOk?'نجح ✓':'فشل ('+(storeStatus.lastSaveError||'؟')+')')+
      (storeStatus.lastLoadError?' · آخر قراءة فشلت ('+storeStatus.lastLoadError+')':'')+
      (storeStatus.quarantined?' · نسخة محفوظة من ملف تالف: '+storeStatus.quarantined:''):'غير معروف'),
    'مفضلة الحساب الحالي: '+favList().length+' · آخر مشاهدة: '+recentList().length,
    'القفل الأبوي: '+(parental().enabled?'مفعّل':'مش مفعّل'),
    'حالة البث: '+st,
    'النت: '+(navigator.onLine===false?'قاطع':'متصل'),
    'أخطاء أخيرة مصنفة:',
    ...(diagErrors.length?diagErrors.map(e=>'• '+e.at+' — '+e.kind+(e.clean?' ('+e.clean+')':'')):['• مفيش أخطاء مسجلة في الجلسة دي'])
  ];
  return lines.join('\n');
}
async function renderDiag(){
  if(window.jnoudStore&&window.jnoudStore.status){
    try{const r=await window.jnoudStore.status();if(r&&r.status)storeStatus=r.status;}catch(e){}
  }
  $('diagBox').textContent=diagText();
}
$('diagRefreshBtn').onclick=renderDiag;
$('diagCopyBtn').onclick=async()=>{
  try{await navigator.clipboard.writeText(diagText());toastName('اتنسخ التشخيص 📋');}
  catch(e){toastName('ما قدرناش ننسخ، حدّد النص وانسخه يدوياً');}
};

/* --- الإعدادات: فتح وقفل --- */
function renderSettings(){
  $('updateUrl').value=prefs.settings.updateUrl||'';
  const on=parental().enabled;
  $('parentalOff').classList.toggle('hidden',on);
  $('parentalOn').classList.toggle('hidden',!on);
  if(on)$('parentalState').textContent=parentalUnlocked?'القفل مفتوح دلوقتي 🔓':'القفل مقفول دلوقتي 🔒';
  renderLockCats();renderDiag();
}
$('settingsBtn').onclick=e=>{
  e.stopPropagation();renderSettings();
  $('settingsPanel').classList.toggle('hidden');
};
$('closeSettingsBtn').onclick=()=>$('settingsPanel').classList.add('hidden');
document.addEventListener('click',e=>{
  if(!$('settingsPanel').contains(e.target)&&e.target.id!=='settingsBtn')
    $('settingsPanel').classList.add('hidden');
});

/* --- EPG: الآن/التالي وجدول بسيط، من غير ما يعطّل التشغيل --- */
const epgCache=new Map();
function b64(s){try{return decodeURIComponent(escape(atob(s||'')));}catch(e){return s||'';}}
function epgTime(ts){return new Date(ts*1000).toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit'});}
async function fetchEpg(item){
  if(mode==='xtream'&&item.streamId){
    const data=await fetchJSON(xtreamApi(current,'get_short_epg','&stream_id='+item.streamId+'&limit=12'));
    const list=(data&&data.epg_listings)||[];
    return list.map(e=>({
      title:b64(e.title)||'برنامج',desc:b64(e.description),
      start:Number(e.start_timestamp),end:Number(e.stop_timestamp)
    })).filter(e=>e.start&&e.end).sort((a,b)=>a.start-b.start);
  }
  return [];
}
async function loadEpg(item){
  const box=$('epgBox'),body=$('epgBody');
  if(nowKind!=='live'){box.classList.add('hidden');return;}
  box.classList.remove('hidden');
  const key=accKey()+'|'+item.id,cached=epgCache.get(key);
  if(cached&&Date.now()-cached.at<600000){renderEpg(cached.list);return;}
  body.innerHTML='<p class="note">بنجيب دليل البرامج…</p>';
  try{
    const list=await fetchEpg(item);
    epgCache.set(key,{at:Date.now(),list});
    if(nowItem&&nowItem.id===item.id)renderEpg(list);
  }catch(e){
    if(nowItem&&nowItem.id===item.id)
      body.innerHTML='<p class="note">دليل البرامج مش متاح من المصدر للقناة دي، والتشغيل مكمل عادي.</p>';
    diagLog('دليل برامج','مش متاح من المصدر');
  }
}
function renderEpg(list){
  const body=$('epgBody');body.innerHTML='';
  const now=Math.floor(Date.now()/1000);
  const cur=list.find(e=>e.start<=now&&now<e.end);
  const upcoming=list.filter(e=>e.end>now).slice(0,6);
  if(!upcoming.length){
    body.innerHTML='<p class="note">دليل البرامج مش متاح من المصدر للقناة دي، والتشغيل مكمل عادي.</p>';return;
  }
  if(cur){
    const d=document.createElement('div');d.className='epgNow';
    d.textContent='▶ الآن: '+cur.title+' ('+epgTime(cur.start)+' – '+epgTime(cur.end)+')';
    body.append(d);
    const bar=document.createElement('div');bar.id='epgBar';
    const fill=document.createElement('div');fill.id='epgBarFill';
    fill.style.width=Math.min(100,Math.max(0,(now-cur.start)/(cur.end-cur.start)*100))+'%';
    bar.append(fill);body.append(bar);
    if(cur.desc){const ds=document.createElement('div');ds.className='epgNext';ds.textContent=cur.desc;body.append(ds);}
  }
  const nxt=upcoming.find(e=>e!==cur);
  if(nxt){
    const d=document.createElement('div');d.className='epgNext';
    d.textContent='⏭ التالي: '+nxt.title+' — '+epgTime(nxt.start);body.append(d);
  }
  upcoming.forEach(e=>{
    const r=document.createElement('div');r.className='epgRow'+(e===cur?' cur':'');
    const t=document.createElement('span');t.className='et';t.textContent=epgTime(e.start);
    const n=document.createElement('span');n.textContent=e.title;
    r.append(t,n);body.append(r);
  });
}

/* --- التحديث أون لاين من جوه التطبيق --- */
function verParts(v){return String(v||'').replace(/-.*$/,'').split('.').map(n=>parseInt(n,10)||0);}
function isNewer(a,b){
  const x=verParts(a),y=verParts(b);
  for(let i=0;i<Math.max(x.length,y.length);i++){
    if((x[i]||0)>(y[i]||0))return true;
    if((x[i]||0)<(y[i]||0))return false;
  }
  return false;
}
$('updateCheckBtn').onclick=async()=>{
  const url=$('updateUrl').value.trim();
  prefs.settings.updateUrl=url;await storeSave();
  const msg=$('updateMsg');msg.textContent='بنشوف لو فيه إصدار أحدث…';
  $('updateInstallBtn').classList.add('hidden');updateInfo=null;
  try{
    let info;
    if(window.jnoudUpdate){
      const r=await window.jnoudUpdate.check(url);
      if(!r.ok)throw new Error(r.error||'فحص التحديث فشل.');
      info=r.info;
    }else{
      const r=await fetch(url);if(!r.ok)throw new Error('عنوان التحديث رد بخطأ '+r.status+'.');
      info=await r.json();
    }
    if(info&&info.version&&isNewer(info.version,APP_VERSION)){
      updateInfo=info;
      msg.textContent='يوجد إصدار أحدث: '+info.version+
        (info.notes?' — '+info.notes:'')+
        ' التثبيت فوق القديم بيحافظ على حساباتك وإعداداتك ومفضلتك.';
      $('updateInstallBtn').classList.remove('hidden');
    }else{
      msg.textContent='إنت على أحدث إصدار ('+APP_VERSION+') ✓';
    }
  }catch(e){
    msg.textContent='ما قدرناش نفحص التحديث: '+e.message;
    diagLog('فحص تحديث','فشل الاتصال بعنوان التحديث');
  }
};
$('updateInstallBtn').onclick=async()=>{
  if(!updateInfo)return;
  const msg=$('updateMsg');
  if(!window.jnoudUpdate){msg.textContent='التثبيت من جوه البرنامج متاح في نسخة الكمبيوتر.';return;}
  msg.textContent='بنحدّث من جوه التطبيق للإصدار '+updateInfo.version+'…';
  try{
    const i=await window.jnoudUpdate.apply(updateInfo);
    if(!i.ok)throw new Error(i.error||'التثبيت فشل.');
    msg.textContent='اتحدّث من جوه التطبيق ✓ الواجهة هتتجدّد لوحدها وحساباتك محفوظة، من غير قفل ولا شاشة خارجية.';
  }catch(e){
    msg.textContent='التحديث ما كملش: '+e.message+' نسختك الحالية شغالة زي ما هي.';
    diagLog('تحديث','فشل التنزيل أو التثبيت');
  }
};
/* --- النسخ الاحتياطي والاستعادة (المرحلة الخامسة) --- */
let pendingRestore=null;
function backupPayload(){
  const clean=accounts.map(a=>{const c={...a};delete c._items;delete c._ctx;return c;});
  return{format:'jnoud-backup-payload',version:1,appVersion:APP_VERSION,
    exportedAt:new Date().toISOString(),accounts:clean,lastId,
    prefs:JSON.parse(JSON.stringify(prefs))};
}
function backupCounts(p){
  const sum=o=>Object.values(o||{}).reduce((n,v)=>n+(Array.isArray(v)?v.length:Object.keys(v||{}).length),0);
  return{accounts:p.accounts.length,fav:sum(p.prefs.fav),recent:sum(p.prefs.recent),
    resume:Object.keys(p.prefs.resume||{}).length,theme:p.prefs.settings.theme,
    parental:!!p.prefs.settings.parental.enabled};
}
function clearBackupPass(){$('backupPass').value='';$('backupPass2').value='';}
$('backupExportBtn').onclick=async()=>{
  const msg=$('backupMsg'),pass=$('backupPass').value,pass2=$('backupPass2').value;
  if(!window.jnoudBackup){msg.textContent='النسخ الاحتياطي متاح في نسخة الكمبيوتر.';return;}
  if(pass.length<8){msg.textContent='كلمة مرور النسخة لازم 8 حروف على الأقل.';return;}
  if(pass!==pass2){msg.textContent='كلمة المرور وتأكيدها مش زي بعض، راجعهم وجرّب تاني.';return;}
  msg.textContent='بنعمل النسخة المشفرة…';
  const r=await window.jnoudBackup.export(backupPayload(),pass);
  clearBackupPass();
  msg.textContent=r.ok?
    'اتعملت النسخة الاحتياطية المشفرة ✓ ('+r.file+') احفظها في مكان آمن وما تبعتهاش لحد.':
    r.error;
  if(r.ok)diagLog('نسخ احتياطي','اتصدّرت نسخة مشفرة');
};
$('backupImportBtn').onclick=async()=>{
  const msg=$('backupMsg'),pass=$('backupPass').value;
  pendingRestore=null;$('backupSummary').textContent='';
  $('backupRestoreBtn').classList.add('hidden');
  $('backupCancelRestoreBtn').classList.add('hidden');
  if(!window.jnoudBackup){msg.textContent='الاستعادة متاحة في نسخة الكمبيوتر.';return;}
  if(!pass){msg.textContent='اكتب كلمة مرور النسخة الأول، وبعدين اختار الملف.';return;}
  msg.textContent='بنقرأ النسخة ونتحقق منها…';
  const r=await window.jnoudBackup.import(pass);
  clearBackupPass();
  if(!r.ok){msg.textContent=r.error;diagLog('استعادة','اترفضت نسخة: كلمة غلط أو ملف تالف');return;}
  pendingRestore=r.data;
  const c=backupCounts(r.data);
  $('backupSummary').textContent='النسخة سليمة وكلمة المرور صح ✓ فيها: '+
    c.accounts+' حساب، '+c.fav+' مفضلة، '+c.recent+' آخر مشاهدة، '+
    c.resume+' استكمال، ثيم '+(c.theme==='light'?'فاتح':'غامق')+
    '، وقفل أبوي '+(c.parental?'مفعّل':'مش مفعّل')+
    '. الاستعادة هتستبدل الحالي كله، ولسه ما اتغيرش حاجة.';
  $('backupRestoreBtn').classList.remove('hidden');
  $('backupCancelRestoreBtn').classList.remove('hidden');
  msg.textContent='راجع الملخص، ولو تمام دوس تأكيد الاستعادة.';
};
$('backupCancelRestoreBtn').onclick=()=>{
  pendingRestore=null;$('backupSummary').textContent='';
  $('backupRestoreBtn').classList.add('hidden');
  $('backupCancelRestoreBtn').classList.add('hidden');
  $('backupMsg').textContent='اتلغت الاستعادة، وحاليّاً ما اتغيرش حاجة.';
};
$('backupRestoreBtn').onclick=async()=>{
  if(!pendingRestore)return;
  const data=pendingRestore;pendingRestore=null;
  $('backupRestoreBtn').classList.add('hidden');
  $('backupCancelRestoreBtn').classList.add('hidden');
  stopVideo();
  accounts=data.accounts;lastId=data.lastId;
  prefs={fav:data.prefs.fav||{},recent:data.prefs.recent||{},resume:data.prefs.resume||{},
    settings:{theme:'dark',updateUrl:'https://muons2002.dpdns.org/jnoud-calm/version.json',
      parental:{enabled:false,salt:'',hash:'',lockedCats:[],lockedItems:[]},
      ...data.prefs.settings,
      parental:{enabled:false,salt:'',hash:'',lockedCats:[],lockedItems:[],
        ...(data.prefs.settings.parental||{})}}};
  prefs.settings.updateUrl=normalizeUpdateUrl(prefs.settings.updateUrl);
  parentalUnlocked=false;epgCache.clear();
  await storeSave();
  applyTheme();renderAccounts();renderSettings();renderRecent();setControlsEnabled(false);
  $('backupSummary').textContent='';
  $('backupMsg').textContent='اتستعادت النسخة ✓ الحسابات والمفضلة وآخر مشاهدة والاستكمال والثيم والقفل رجعوا زي ما كانوا.';
  diagLog('استعادة','اتستعادت نسخة احتياطية بنجاح');
  const last=accounts.find(a=>a.id===lastId)||accounts[0];
  if(last)await connectAccount(last);
  else{current=null;showLogin(false);}
  renderSettings();
  $('backupMsg').textContent='اتستعادت النسخة ✓ الحسابات والمفضلة وآخر مشاهدة والاستكمال والثيم والقفل رجعوا زي ما كانوا.';
};
window.__jnoudPhase4={diagText,loadEpg,isItemLocked,isCatLocked,APP_VERSION};
window.__jnoudPhase5={backupPayload,backupCounts,APP_VERSION};
;
/* ===== ملاحظات محمد 28 ديسمبر 2026 ===== */
/* 1) كليك يمين في خانات الدخول: لصق ونسخ وقص وتحديد الكل */
(function(){
  const menu=$('ctxMenu');let target=null;
  function hide(){menu.classList.remove('show');target=null;}
  async function clipRead(){
    if(window.jnoudClip)return window.jnoudClip.readText();
    try{return await navigator.clipboard.readText();}catch(e){return '';}
  }
  async function clipWrite(s){
    if(window.jnoudClip)return window.jnoudClip.writeText(s);
    try{await navigator.clipboard.writeText(s);}catch(e){}
  }
  function insert(el,text){
    const s=el.selectionStart??el.value.length,e=el.selectionEnd??el.value.length;
    el.setRangeText(text,s,e,'end');
    el.dispatchEvent(new Event('input',{bubbles:true}));
    el.focus();
  }
  document.addEventListener('contextmenu',e=>{
    const el=e.target.closest('input,textarea');
    if(!el||el.type==='file'||el.type==='range'||el.type==='checkbox')return;
    e.preventDefault();target=el;el.focus();
    menu.innerHTML='';
    const items=[
      ['📋 لصق',async()=>{const txt=await clipRead();if(txt)insert(el,txt);}],
      ['نسخ',async()=>{const s=el.value.slice(el.selectionStart,el.selectionEnd);if(s)await clipWrite(s);}],
      ['قص',async()=>{const s=el.value.slice(el.selectionStart,el.selectionEnd);
        if(s){await clipWrite(s);insert(el,'');}}],
      ['تحديد الكل',()=>{el.select();}]
    ];
    items.forEach(([label,fn])=>{
      const b=document.createElement('button');b.textContent=label;
      b.onclick=async()=>{hide();await fn();};
      menu.append(b);
    });
    menu.classList.add('show');
    const mw=menu.offsetWidth,mh=menu.offsetHeight;
    menu.style.left=Math.max(4,Math.min(e.clientX,window.innerWidth-mw-4))+'px';
    menu.style.top=Math.max(4,Math.min(e.clientY,window.innerHeight-mh-4))+'px';
  });
  document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target))hide();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')hide();});
})();

/* 2) سحب لتكبير وتصغير المشغّل وقائمة القنوات والتصنيفات والمصغّر */
function layout(){prefs.settings.layout=prefs.settings.layout||{catsW:240,playerW:0,miniW:320};return prefs.settings.layout;}
function applyLayout(){
  const L=layout(),app=$('appView');
  app.style.setProperty('--listW',(L.listW||280)+'px');
}
function dragDivider(el,onMove){
  el.addEventListener('pointerdown',e=>{
    e.preventDefault();el.classList.add('dragging');
    const move=ev=>onMove(ev);
    const up=()=>{el.classList.remove('dragging');
      window.removeEventListener('pointermove',move);
      window.removeEventListener('pointerup',up);storeSave();};
    window.addEventListener('pointermove',move);
    window.addEventListener('pointerup',up);
  });
}
dragDivider($('playerDrag'),e=>{
  const L=layout();
  L.listW=Math.max(200,Math.min(420,window.innerWidth-e.clientX));
  applyLayout();pokeList();
});
/* مقبض المصغّر: سحب يكبّر ويصغّر بنسبة 16:9 */
(function(){
  const handle=$('miniResize'),wrap=$('videoWrap');let start=null;
  handle.addEventListener('pointerdown',e=>{
    e.preventDefault();e.stopPropagation();
    start={x:e.clientX,w:wrap.offsetWidth};
    const move=ev=>{
      if(!start)return;
      const w=Math.max(240,Math.min(760,start.w+(start.x-ev.clientX)));
      wrap.style.width=w+'px';wrap.style.height=Math.round(w*9/16)+'px';
      layout().miniW=w;
    };
    const up=()=>{start=null;storeSave();
      window.removeEventListener('pointermove',move);
      window.removeEventListener('pointerup',up);};
    window.addEventListener('pointermove',move);
    window.addEventListener('pointerup',up);
  });
})();

/* 3) تثبيت فوق التطبيقات */
async function setAlwaysOnTop(on,save=true){
  let state=!!on;
  if(window.jnoudWin&&window.jnoudWin.setAlwaysOnTop){
    const r=await window.jnoudWin.setAlwaysOnTop(state);
    if(r&&typeof r.alwaysOnTop==='boolean')state=r.alwaysOnTop;
  }
  prefs.settings.alwaysOnTop=state;
  $('pinBtn').classList.toggle('on',state);
  $('pinBtn').textContent='📌';
  if(save)await storeSave();
  return state;
}
$('pinBtn').onclick=async()=>{
  const on=await setAlwaysOnTop(!prefs.settings.alwaysOnTop);
  toastName(on?'المشغّل مثبّت فوق باقي التطبيقات 📌':'اتلغى التثبيت فوق التطبيقات');
};
/* تطبيق التخطيط والتثبيت المحفوظين بعد تحميل الإعدادات */
setTimeout(async()=>{
  applyLayout();
  if(prefs.settings.alwaysOnTop)await setAlwaysOnTop(true,false);
  else{$('pinBtn').classList.remove('on');}
},900);

/* 4) حرف A من الكيبورد: صلاحية الحساب فوق المشغّل (مش زر) */
let accountCardTimer=null;
function hideAccountCard(){
  $('accountCard').classList.remove('show');
  clearTimeout(accountCardTimer);
}
function toggleAccountCard(){
  const card=$('accountCard');
  if(card.classList.contains('show')){hideAccountCard();return;}
  const info=window.__accountInfo;
  let html='<h4>صلاحية الحساب</h4>';
  if(!info||(info.expDate===null&&info.activeCons===null&&info.maxCons===null&&!info.status)){
    html+='<div>صلاحية الحساب غير متاحة من هذا المصدر</div>';
  }else{
    if(info.expDate){
      const exp=new Date(info.expDate*1000);
      const days=Math.ceil((exp-Date.now())/86400000);
      html+='<div>تاريخ انتهاء الاشتراك: <b>'+exp.toLocaleDateString('ar-EG')+'</b></div>';
      html+='<div>المتبقي: <b>'+(days>=0?days+' يوم':'انتهى من '+Math.abs(days)+' يوم')+'</b></div>';
    }
    if(info.activeCons!==null||info.maxCons!==null)
      html+='<div>المتصلين: <b>'+(info.activeCons!==null?info.activeCons:'؟')+
        ' / '+(info.maxCons!==null?info.maxCons:'؟')+'</b></div>';
    if(info.status){
      const st=/active/i.test(info.status)?'فعال ✅':
        /expir/i.test(info.status)?'منتهي ❌':
        /ban|block|disabl|suspend/i.test(info.status)?'موقوف ⛔':info.status;
      html+='<div>حالة الحساب: <b>'+st+'</b></div>';
    }
  }
  card.innerHTML=html;
  card.classList.add('show');
  clearTimeout(accountCardTimer);
  accountCardTimer=setTimeout(hideAccountCard,6000);
}
document.addEventListener('keydown',e=>{
  const tag=(e.target.tagName||'').toLowerCase();
  if(tag==='input'||tag==='select'||tag==='textarea')return;
  if(e.key==='Escape'&&$('accountCard').classList.contains('show')){
    hideAccountCard();return;
  }
  if((e.code==='KeyA'||e.key==='a'||e.key==='A')&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
    if($('appView').classList.contains('hidden')||!nowItem)return;
    e.preventDefault();toggleAccountCard();
  }
});

/* 5) عجلة الماوس فوق المشغّل تعلّي وتوطّي الصوت */
$('videoWrap').addEventListener('wheel',e=>{
  if(!nowItem)return;
  e.preventDefault();
  const cur=Math.round(video.volume*100);
  const next=Math.max(0,Math.min(100,cur+(e.deltaY<0?5:-5)));
  setVol(next);
  const toast=$('volToast');
  toast.textContent=(next===0?'🔇 ':'🔊 ')+next+'%';
  toast.classList.add('show');
  clearTimeout(toast._h);
  toast._h=setTimeout(()=>toast.classList.remove('show'),1200);
},{passive:false});
window.__jnoudNotes={applyLayout,setAlwaysOnTop,APP_VERSION};
/* ===== الروقان: قائمة تختفي لوحدها + إعدادات هادية ===== */
let listHideTimer=null;
function calmSettings(){prefs.settings.calm=prefs.settings.calm||{autoUpdate:false,autoHide:true,clock:false,noSleep:false,font:15,timeout:14,maxVol:100};return prefs.settings.calm;}
function showList(){document.body.classList.remove('listHidden');pokeList();}
function hideList(){if(calmSettings().autoHide&&nowItem)document.body.classList.add('listHidden');}
function scheduleListHide(ms){clearTimeout(listHideTimer);listHideTimer=setTimeout(hideList,ms||4000);}
function pokeList(){scheduleListHide(4000);}
$('listBtn').onclick=()=>{document.body.classList.contains('listHidden')?showList():(document.body.classList.add('listHidden'),clearTimeout(listHideTimer));};
document.addEventListener('mousemove',e=>{
  if(document.body.classList.contains('listHidden')){
    if(e.clientX>window.innerWidth-24||e.clientY>window.innerHeight-70)showList();
  }else pokeList();
});
document.addEventListener('click',e=>{if(e.target.closest('#grid .item'))scheduleListHide(900);});
function applyCalm(){
  const c=calmSettings();
  $('setAutoUpdate').checked=!!c.autoUpdate;$('setAutoHide').checked=c.autoHide!==false;
  $('setClock').checked=!!c.clock;$('setNoSleep').checked=!!c.noSleep;
  $('setFont').value=c.font||15;$('setTimeout').value=c.timeout||14;$('setMaxVol').value=c.maxVol||100;
  document.documentElement.style.fontSize=(c.font||15)+'px';
  $('clockLbl').classList.toggle('hidden',!c.clock);
  if(window.jnoudWin&&window.jnoudWin.setNoSleep)window.jnoudWin.setNoSleep(!!c.noSleep&&!!nowItem);
  if(!c.autoHide)document.body.classList.remove('listHidden');
}
['setAutoUpdate','setAutoHide','setClock','setNoSleep','setFont','setTimeout','setMaxVol'].forEach(id=>{
  $(id).addEventListener('change',async()=>{
    const c=calmSettings();
    c.autoUpdate=$('setAutoUpdate').checked;c.autoHide=$('setAutoHide').checked;
    c.clock=$('setClock').checked;c.noSleep=$('setNoSleep').checked;
    c.font=+$('setFont').value;c.timeout=Math.max(3,Math.min(60,+$('setTimeout').value||14));
    c.maxVol=+$('setMaxVol').value;applyCalm();await storeSave();
  });
});
setInterval(()=>{const c=calmSettings();if(c.clock)$('clockLbl').textContent=new Date().toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit'});},1000);
const _setVol=setVol;setVol=function(v){_setVol(Math.min(v,calmSettings().maxVol||100));};
setTimeout(()=>{applyCalm();if(calmSettings().autoUpdate&&current)$('updateCheckBtn').click();},1200);
/* البحث فوق القائمة على طول */
$('catsCol').prepend($('searchBox'));
$('searchBox').style.cssText='margin:8px 10px 2px;max-width:none';
window.__jnoudCalm={showList,hideList,APP_VERSION,storeSave,
  get storeStatus(){return storeStatus;},
  get storeLoadError(){return storeLoadError;},
  get accountsCount(){return accounts.length;},
  get currentType(){return current?current.type:null;}};
