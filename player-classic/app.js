// مشغّل جنود الخفاء — منطق التطبيق كاملاً (v1.1)
// الخصوصية: كل البيانات في localStorage على الجهاز فقط. لا تُسجَّل بيانات الدخول
// في أي سجل أو رسالة خطأ، ولا تُرسل لأي خادم خارجي.
(function () {
  'use strict';

  /* ================= اللغة ================= */
  var I18N = {
    ar: {
      login_title: 'مشغّل جنود الخفاء', login_sub: 'تطبيق ويندوز خفيف وسريع لتشغيل القنوات',
      tab_xtream: 'اشتراك Xtream', tab_m3u: 'قائمة M3U',
      f_server: 'الخادم', f_user: 'اسم المستخدم', f_pass: 'كلمة المرور', btn_login: 'دخول',
      btn_save_edit: 'حفظ التعديلات',
      f_name: 'اسم الاشتراك (اختياري)', f_name_ph: 'مثلاً: اشتراك محمد', acc_rename: 'تغيير الاسم',
      acc_edit_server: 'تعديل بيانات السيرفر',
      f_m3u_url: 'رابط القائمة', btn_load_list: 'تحميل القائمة', or_file: 'أو اختر ملفاً من جهازك',
      choose_file: 'اختيار ملف M3U',
      login_note: 'بياناتك تبقى على جهازك فقط ولا تُرسل لأي خادم خارجي.',
      login_note2: 'لا تتبع ولا إعلانات ولا جمع بيانات.',
      back_acc: '← الحسابات',
      acc_title: 'بأي حساب تبدأ؟', acc_sub: 'اختر حساباً للبدء، أو أضف حساباً جديداً',
      acc_add: 'إضافة حساب جديد', acc_type_xtream: 'اشتراك Xtream', acc_type_m3u: 'قائمة M3U',
      acc_delete_confirm: 'حذف هذا الحساب من القائمة؟',
      confirm_title: 'تأكيد', confirm_ok: 'موافق', confirm_cancel: 'إلغاء',
      app_title: 'مشغّل جنود الخفاء للكمبيوتر', app_sub: 'تصور واجهة خفيفة وسريعة',
      search_ph: 'بحث في القنوات...', account: 'حسابي', settings: 'الإعدادات',
      subscription: 'الاشتراك', channels_btn: 'القنوات',
      no_channel: 'القناة المختارة', empty_epg: 'اختر قناة من القائمة لبدء المشاهدة',
      epg_none: 'لا يوجد برنامج حالي', play: '▶ تشغيل', pause: '⏸ إيقاف مؤقت',
      prev: 'السابق', next: 'التالي', sound: 'الصوت', mute: 'كتم', fullscreen: 'ملء الشاشة',
      exit_fs: 'تصغير',
      card_search: 'بحث فوري', card_search_s: 'بالاسم أو الرقم',
      card_epg: 'دليل البرامج', card_epg_s: 'الآن والتالي',
      card_fav: 'المفضلة', card_fav_s: 'وصول فوري',
      card_settings: 'الإعدادات', card_settings_s: 'جودة وخط ولغة ومظهر',
      kbd_hint: 'لوحة المفاتيح: ↑ ↓ للتنقل • Enter للتشغيل • مسافة إيقاف/تشغيل • F ملء الشاشة • M كتم • N / P القناة التالية/السابقة',
      channels: 'القنوات', all: 'الكل',
      back: '← رجوع', all_channels: 'كل القنوات', search_results: 'نتائج البحث',
      s_quality: 'جودة التشغيل', q_auto: 'تلقائي',
      s_font: 'حجم الخط', font_small: 'صغير', font_medium: 'متوسط', font_large: 'كبير',
      s_lang: 'لغة الواجهة', s_theme: 'المظهر', theme_gold: 'ذهبي كحلي', theme_black: 'أسود ملكي', theme_royalblue: 'أزرق ملكي', theme_royal: 'الذهبي الملكي',
      s_account: 'الحساب الحالي', logout: 'تغيير الحساب',
      s_data: 'البيانات المحلية', clear_data: 'مسح البيانات المحلية', close: 'إغلاق',
      epg_title: 'دليل البرامج', epg_now: 'الآن', epg_next: 'التالى',
      epg_unavailable: 'لا يوجد دليل برامج متاح لهذه القناة.',
      sub_title: 'الاشتراك', sub_user: 'اسم المستخدم', sub_status: 'الحالة',
      sub_active: 'المتصلون الآن', sub_max: 'الحد الأقصى للاتصالات', sub_exp: 'تاريخ الانتهاء',
      sub_refresh: 'تحديث البيانات',
      sub_none: 'لا يوجد اشتراك — هذه قائمة M3U وليست اشتراك Xtream.',
      sub_no_exp: 'غير محدد', sub_active_status: 'نشط', sub_expired: 'منتهي',
      sub_loading: 'جارٍ التحميل...',
      failed_title: 'القناة لا تعمل', failed_try_next: 'القناة التالية', failed_dismiss: 'إخفاء الرسالة',
      toast_updated: 'تم تحديث الواجهة أونلاين ✓',
      err_fs: 'تعذّر ملء الشاشة في هذا المتصفح — جرّب من تطبيق ويندوز.',
      err_fs_disabled: 'ملء الشاشة غير مفعّل في هذا المتصفح.',
      err_connect: 'تعذّر الاتصال — تحقّق من البيانات وحاول مجدداً.',
      err_no_channels: 'لم يتم العثور على قنوات في هذه القائمة.',
      err_play: 'تعذّر تشغيل هذه القناة.',
      err_m3u: 'تعذّر تحميل القائمة — تحقّق من الرابط أو الملف.',
      toast_saved: 'تم الحفظ', toast_edit_saved: 'تم حفظ تعديلات الحساب ✓', toast_cleared: 'تم مسح البيانات المحلية.',
      toast_fav_add: 'أُضيفت إلى المفضلة', toast_fav_del: 'أُزيلت من المفضلة',
      toast_loading: 'جارٍ تحميل القنوات...', toast_playing: 'جارٍ التشغيل...',
      confirm_clear: 'سيتم مسح كل البيانات المحلية (الحساب والمفضلة والإعدادات). متابعة؟',
      program_now: 'البرنامج الحالي', program_next: 'البرنامج التالي',
      no_results: 'لا توجد نتائج مطابقة.', fav_empty: 'لا توجد قنوات مفضلة بعد — اضغط النجمة بجانب أي قناة.'
    },
    en: {
      login_title: 'Jnoud Al Khafa Player', login_sub: 'A light, fast Windows app for channels',
      tab_xtream: 'Xtream Account', tab_m3u: 'M3U Playlist',
      f_server: 'Server', f_user: 'Username', f_pass: 'Password', btn_login: 'Sign in',
      btn_save_edit: 'Save changes',
      f_name: 'Subscription name (optional)', f_name_ph: "e.g. Mohamed's subscription", acc_rename: 'Rename',
      acc_edit_server: 'Edit server details',
      f_m3u_url: 'Playlist URL', btn_load_list: 'Load playlist', or_file: 'Or pick a file from your device',
      choose_file: 'Choose M3U file',
      login_note: 'Your data stays on your device only and is never sent to any outside server.',
      login_note2: 'No tracking, no ads, no usage data.',
      back_acc: '← Accounts',
      acc_title: 'Which account to start with?', acc_sub: 'Pick an account to start, or add a new one',
      acc_add: 'Add a new account', acc_type_xtream: 'Xtream account', acc_type_m3u: 'M3U playlist',
      acc_delete_confirm: 'Remove this account from the list?',
      confirm_title: 'Confirm', confirm_ok: 'OK', confirm_cancel: 'Cancel',
      app_title: 'Jnoud Al Khafa Player for PC', app_sub: 'Light and fast interface',
      search_ph: 'Search channels...', account: 'Account', settings: 'Settings',
      subscription: 'Subscription', channels_btn: 'Channels',
      no_channel: 'Selected channel', empty_epg: 'Pick a channel from the list to start watching',
      epg_none: 'No current program', play: '▶ Play', pause: '⏸ Pause',
      prev: 'Previous', next: 'Next', sound: 'Sound', mute: 'Muted', fullscreen: 'Fullscreen',
      exit_fs: 'Exit fullscreen',
      card_search: 'Instant search', card_search_s: 'By name or number',
      card_epg: 'Program guide', card_epg_s: 'Now and next',
      card_fav: 'Favourites', card_fav_s: 'Quick access',
      card_settings: 'Settings', card_settings_s: 'Quality, font, language, theme',
      kbd_hint: 'Keyboard: ↑ ↓ navigate • Enter play • Space pause • F fullscreen • M mute • N / P next/previous channel',
      channels: 'Channels', all: 'All',
      back: '← Back', all_channels: 'All channels', search_results: 'Search results',
      s_quality: 'Playback quality', q_auto: 'Auto',
      s_font: 'Font size', font_small: 'Small', font_medium: 'Medium', font_large: 'Large',
      s_lang: 'Interface language', s_theme: 'Appearance', theme_gold: 'Gold navy', theme_black: 'Royal black', theme_royalblue: 'Royal blue', theme_royal: 'Royal gold',
      s_account: 'Current account', logout: 'Change account',
      s_data: 'Local data', clear_data: 'Clear local data', close: 'Close',
      epg_title: 'Program guide', epg_now: 'Now', epg_next: 'Next',
      epg_unavailable: 'No program guide available for this channel.',
      sub_title: 'Subscription', sub_user: 'Username', sub_status: 'Status',
      sub_active: 'Connected now', sub_max: 'Max connections', sub_exp: 'Expiry date',
      sub_refresh: 'Refresh',
      sub_none: 'No subscription — this is an M3U list, not an Xtream account.',
      sub_no_exp: 'Not set', sub_active_status: 'Active', sub_expired: 'Expired',
      sub_loading: 'Loading...',
      failed_title: 'Channel not working', failed_try_next: 'Next channel', failed_dismiss: 'Dismiss',
      toast_updated: 'Interface updated online ✓',
      err_fs: 'Fullscreen failed in this browser — try the Windows app.',
      err_fs_disabled: 'Fullscreen is not enabled in this browser.',
      err_connect: 'Could not connect — check your details and try again.',
      err_no_channels: 'No channels found in this list.',
      err_play: 'Could not play this channel.',
      err_m3u: 'Could not load the playlist — check the link or file.',
      toast_saved: 'Saved', toast_edit_saved: 'Account updated ✓', toast_cleared: 'Local data cleared.',
      toast_fav_add: 'Added to favourites', toast_fav_del: 'Removed from favourites',
      toast_loading: 'Loading channels...', toast_playing: 'Playing...',
      confirm_clear: 'This clears all local data (account, favourites, settings). Continue?',
      program_now: 'Current program', program_next: 'Next program',
      no_results: 'No matching results.', fav_empty: 'No favourites yet — tap the star next to any channel.'
    }
  };

  /* ================= التخزين ================= */
  var K = { acc: 'jnoud_account', accounts: 'jnoud_accounts', fav: 'jnoud_favs', last: 'jnoud_last', vol: 'jnoud_vol', set: 'jnoud_settings', hist: 'jnoud_history' };
  function lsGet(k, d) { try { if (window.jnoud && jnoud.storeGet) { var sv = jnoud.storeGet(k); if (sv !== null && sv !== undefined) return JSON.parse(sv); } var v = localStorage.getItem(k); if (v !== null && window.jnoud && jnoud.storeSet) jnoud.storeSet(k, v); return v === null ? d : JSON.parse(v); } catch (e) { return d; } } /*jnoud-file-store-107*/
  function lsSet(k, v) { try { var txt = JSON.stringify(v); localStorage.setItem(k, txt); if (window.jnoud && jnoud.storeSet) jnoud.storeSet(k, txt); return true; } catch (e) { return false; } }
  function lsDel(k) { try { localStorage.removeItem(k); if (window.jnoud && jnoud.storeDel) jnoud.storeDel(k); } catch (e) {} }

  var settings = Object.assign({ quality: 'auto', font: 'medium', lang: 'ar', theme: 'gold' }, lsGet(K.set, {}));
  var favorites = new Set(lsGet(K.fav, []));
  var account = lsGet(K.acc, null);
  var accounts = lsGet(K.accounts, null);
  // ترحيل الحساب الواحد القديم إلى قائمة الحسابات
  if ((!accounts || !accounts.length) && account) {
    accounts = [Object.assign({ id: 'acc-' + Date.now(), name: accountNameFor(account) }, account)];
    lsSet(K.accounts, accounts);
  }
  if (!accounts) accounts = [];
  var userInfo = null;
  var userInfoFailed = false;

  function accountNameFor(acc) {
    if (!acc) return '';
    if (acc.type === 'xtream') return acc.username || 'Xtream';
    if (acc.url) { try { return new URL(acc.url).hostname; } catch (e) { return 'M3U'; } }
    return acc.fileName || 'ملف M3U';
  }

  var t = function (key) { return (I18N[settings.lang] || I18N.ar)[key] || key; };
  var $ = function (id) { return document.getElementById(id); };

  /* ================= الحالة ================= */
  var channels = [];        // {id,num,name,cat,url,icon,epgId}
  var categories = [];      // [{id,name}]
  var sideTab = 'live';     // live | vod | series — تبويبات القائمة زي SFVIP
  var vodItems = [], vodCategories = [], serItems = [], serCategories = [], episodeItems = [];
  var tabLoaded = { vod: false, series: false };
  function activeItems() { return sideTab === 'vod' ? vodItems : sideTab === 'series' ? serItems : channels; }
  function activeCats() { return sideTab === 'vod' ? vodCategories : sideTab === 'series' ? serCategories : categories; }
  var level = { type: 'packages' };   // packages | channels | favs — التنقل في قائمة واحدة (ملاحظة 11)
  var displayedRows = [];             // صفوف المستوى الحالي للتنقل بالكيبورد: {kind:'pkg'|'ch', ...}
  var query = '';
  var current = null;       // القناة المشغلة حالياً
  var focusedIdx = -1;
  var hls = null, mpegtsPlayer = null;
  var epgTimer = null;
  var overlayTimer = null, playTimeout = null;

  /* ================= أدوات ================= */
  var toastTimer = null;
  function toast(msg, ms, isErr) {
    var el = $('toast'); el.textContent = msg; el.style.display = 'block';
    el.classList.toggle('err', !!isErr);
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.style.display = 'none'; }, ms || 2600);
  }
  function hideToast() { clearTimeout(toastTimer); $('toast').style.display = 'none'; }
  function fmtTime(epochSec) {
    var d = new Date(epochSec * 1000);
    var h = d.getHours(), m = d.getMinutes();
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }
  function fmtDate(epochSec) {
    if (!epochSec || Number(epochSec) <= 0) return t('sub_no_exp');
    var d = new Date(Number(epochSec) * 1000);
    try { return d.toLocaleDateString(settings.lang === 'ar' ? 'ar-EG' : 'en-GB', { year: 'numeric', month: 'long', day: 'numeric' }); }
    catch (e) { return d.toLocaleDateString(); }
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ================= اللغة والخط ================= */
  function applyI18n() {
    document.documentElement.lang = settings.lang;
    document.documentElement.dir = settings.lang === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    document.querySelectorAll('[data-i18n-ph]').forEach(function (el) { el.placeholder = t(el.getAttribute('data-i18n-ph')); });
    var fs = { small: '15px', medium: '17px', large: '20px' }[settings.font] || '17px';
    document.documentElement.style.setProperty('--fs', fs);
    $('set-quality').value = settings.quality;
    $('set-font').value = settings.font;
    $('set-lang').value = settings.lang;
    applyTheme();
    renderSideHeader(); renderList(); updateEpgBar(null); updatePlayBtn(); updateMuteBtn(); updateFsUI();
    if ($('account-screen').style.display === 'flex') renderAccounts();
  }

  /* ================= المظهر (الثيمات) ================= */
  function applyTheme() {
    var th = (settings.theme === 'black' || settings.theme === 'royalblue') ? settings.theme : 'gold';
    if (th === 'gold') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', th);
    var sel = $('set-theme'); if (sel) sel.value = th;
    document.querySelectorAll('[data-theme-pick]').forEach(function (b) { b.classList.toggle('active', b.dataset.themePick === th); });
  }

  /* ================= شاشات: دخول / حسابات / تطبيق ================= */
  function showOnly(which) {
    $('login-screen').style.display = which === 'login' ? 'flex' : 'none';
    $('account-screen').style.display = which === 'accounts' ? 'flex' : 'none';
    if (which === 'app') { $('app').classList.add('ready'); if (!$('side').classList.contains('open')) $('side-edge').classList.add('show'); } else { $('app').classList.remove('ready'); $('a-overlay').classList.remove('open'); $('side-edge').classList.remove('show'); }
    if (which === 'login') $('btn-back-acc').style.display = accounts.length ? 'block' : 'none';
  }
  function showLoginScreen() { cancelEdit(); hideLoginError(); $('in-name').value = ''; showOnly('login'); }
  function showAccountScreen() {
    if (!accounts.length) { showLoginScreen(); return; }
    renderAccounts();
    showOnly('accounts');
  }
  function startApp() {
    showOnly('app');
    loadChannels();
  }

  /* ================= الحسابات (ملاحظة 9) ================= */
  var editingId = null; // id الحساب الجاري تعديل بيانات سيرفره (ملاحظة 14)
  function cancelEdit() {
    editingId = null;
    $('btn-login').textContent = t('btn_login');
    $('btn-m3u').textContent = t('btn_load_list');
  }
  function startEditAccount(acc) {
    editingId = acc.id;
    hideLoginError();
    $('in-name').value = acc.name || '';
    if (acc.type === 'xtream') {
      $('tab-xtream').click();
      $('in-server').value = acc.server || '';
      $('in-user').value = acc.username || '';
      $('in-pass').value = acc.password || '';
      $('in-pass').type = 'password'; $('btn-eye').textContent = '👁';
    } else {
      $('tab-m3u').click();
      $('in-m3u').value = acc.url || '';
    }
    $('btn-login').textContent = t('btn_save_edit');
    $('btn-m3u').textContent = t('btn_save_edit');
    showOnly('login');
    $('btn-back-acc').style.display = 'block';
  }
  function finishEdit(acc) {
    // يحدّث الحساب نفسه بالـid حتى لو تغيّر الخادم/المستخدم — فلا ينشئ نسخة جديدة
    if (!acc.name) delete acc.name;
    var found = accounts.find(function (a) { return a.id === editingId; });
    if (found) {
      Object.assign(found, acc);
      if (account && account.id === editingId) { Object.assign(account, acc); lsSet(K.acc, account); }
    }
    lsSet(K.accounts, accounts);
    editingId = null;
    cancelEdit();
    toast(t('toast_edit_saved'));
    showAccountScreen();
  }
  function saveAccount(acc) {
    var key = acc.type === 'xtream' ? acc.type + '|' + acc.server + '|' + acc.username
      : acc.type === 'm3u' && acc.url ? 'm3u|' + acc.url : null;
    var found = null;
    if (key) found = accounts.find(function (a) {
      if (a.type === 'xtream') return a.type + '|' + a.server + '|' + a.username === key;
      if (a.type === 'm3u' && a.url) return 'm3u|' + a.url === key;
      return false;
    });
    if (found) {
      Object.assign(found, acc);
      account = found;
    } else {
      acc.id = 'acc-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
      acc.name = acc.name || accountNameFor(acc);
      accounts.push(acc);
      account = acc;
    }
    lsSet(K.accounts, accounts);
    lsSet(K.acc, account);
  }
  /* ================= تأكيد داخل التطبيق (ملاحظة 16) ================= */
  // بديل لنافذة confirm() الأصلية — التنبيه يظهر جوّا التطبيق مش برّه
  var confirmResolve = null;
  function showConfirm(msg) {
    return new Promise(function (resolve) {
      $('confirm-msg').textContent = msg;
      $('confirm-modal').classList.add('open');
      confirmResolve = resolve;
    });
  }
  function closeConfirm(result) {
    $('confirm-modal').classList.remove('open');
    if (confirmResolve) { var r = confirmResolve; confirmResolve = null; r(result); }
  }
  $('btn-confirm-ok').addEventListener('click', function () { closeConfirm(true); });
  $('btn-confirm-cancel').addEventListener('click', function () { closeConfirm(false); });
  $('confirm-modal').addEventListener('click', function (e) { if (e.target === $('confirm-modal')) closeConfirm(false); });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && $('confirm-modal').classList.contains('open')) closeConfirm(false);
  });

  function applyAccSize(sz) {
    var map = { s: ['260px','52px','205px'], m: ['320px','64px','232px'], l: ['380px','76px','255px'] };
    var v = map[sz] || map.m;
    document.documentElement.style.setProperty('--acc-min', v[0]);
    document.documentElement.style.setProperty('--acc-avatar', v[1]);
    document.documentElement.style.setProperty('--acc-h', v[2]);
    try { localStorage.setItem('jnoud-acc-size', sz); } catch (e) {}
    document.querySelectorAll('#acc-size button').forEach(function (b) { b.classList.toggle('active', b.dataset.size === sz); });
  }
  document.querySelectorAll('#acc-size button').forEach(function (b) {
    b.addEventListener('click', function () { applyAccSize(b.dataset.size); });
  });
  applyAccSize((function () { try { return localStorage.getItem('jnoud-acc-size') || 'm'; } catch (e) { return 'm'; } })());

  function renderAccounts() {
    var grid = $('acc-grid'); grid.innerHTML = '';
    accounts.forEach(function (acc) {
      var card = document.createElement('div');
      card.className = 'acc-card';
      var av = document.createElement('div'); av.className = 'acc-avatar';
      var nm0 = (acc.name || accountNameFor(acc) || '؟').trim();
      /* حرف الاشتراك جوه الدائرة الذهبية (كان محسوباً ومش معروض) */
      var lt = document.createElement('span'); lt.className = 'acc-letter';
      var nmClean = nm0.replace(/^اشتراك\s+/, '');
      lt.textContent = /^\d+$/.test(nmClean) ? nmClean : (nmClean.charAt(0) || '؟');
      if (lt.textContent.length > 1) lt.style.fontSize = '.72em';
      /*jnoud-classic-clean-108*/
      /* حالة الاشتراك وتاريخه من آخر بيانات معروفة (subCache) إن وجدت، من غير اختراع */
      var st = document.createElement('div'); st.className = 'acc-status';
      var badge = document.createElement('span'); badge.className = 'acc-badge';
      var cache = acc.subCache || null;
      if (acc.type === 'xtream' && cache && (cache.exp_date || cache.status)) {
        var expS = Number(cache.exp_date || 0);
        var expiredS = expS > 0 && expS * 1000 < Date.now();
        var disabledS = /disab|ban|suspend/i.test(String(cache.status || ''));
        var stateTxt = expiredS ? t('sub_expired') : (disabledS ? 'معلّق' : 'نشط');
        st.textContent = stateTxt + (expS > 0 ? ' • ' + (expiredS ? 'انتهى في: ' : 'يجدد في: ') + fmtDate(expS) : '');
        badge.textContent = '● ' + (expiredS ? 'منتهي' : (disabledS ? 'معلّق' : 'مفعّل'));
        badge.className += expiredS ? ' bad' : (disabledS ? ' warn' : ' ok');
      } else if (acc.type === 'xtream') {
        st.textContent = 'الحالة وتاريخ الانتهاء يظهران بعد أول دخول';
        badge.textContent = '● ' + t('acc_type_xtream'); badge.className += ' warn';
      } else {
        st.textContent = t('acc_type_m3u');
        badge.textContent = '● M3U'; badge.className += ' warn';
      }

      var nm = document.createElement('div'); nm.className = 'acc-name'; nm.textContent = acc.name || accountNameFor(acc);
      var tp = document.createElement('div'); tp.className = 'acc-type'; tp.textContent = acc.type === 'xtream' ? t('acc_type_xtream') : t('acc_type_m3u');
      var edit = document.createElement('button'); edit.className = 'acc-edit'; edit.textContent = '✎'; edit.setAttribute('aria-label', t('acc_rename'));
      edit.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var inp = document.createElement('input');
        inp.className = 'acc-name-edit'; inp.type = 'text'; inp.value = acc.name || accountNameFor(acc);
        inp.addEventListener('click', function (e) { e.stopPropagation(); });
        nm.replaceWith(inp); inp.focus(); inp.select();
        var done = false;
        function commit(save) {
          if (done) return; done = true;
          if (save) { var v = inp.value.trim(); if (v) { acc.name = v; lsSet(K.accounts, accounts); } }
          renderAccounts();
        }
        inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') commit(true); else if (e.key === 'Escape') commit(false); });
        inp.addEventListener('blur', function () { commit(true); });
      });
      // زرار تعديل بيانات السيرفر (ملاحظة 14) — يظهر للحسابات ذات البيانات القابلة للتعديل فقط
      var srv = null;
      if (acc.type === 'xtream' || (acc.type === 'm3u' && acc.url)) {
        srv = document.createElement('button'); srv.className = 'acc-server-edit'; srv.textContent = '⚙';
        srv.setAttribute('aria-label', t('acc_edit_server')); srv.title = t('acc_edit_server');
        srv.addEventListener('click', function (ev) { ev.stopPropagation(); startEditAccount(acc); });
      }
      var del = document.createElement('button'); del.className = 'acc-del'; del.textContent = '✕'; del.setAttribute('aria-label', 'حذف');
      del.addEventListener('click', function (ev) {
        ev.stopPropagation();
        showConfirm(t('acc_delete_confirm')).then(function (ok) {
          if (!ok) return;
          accounts = accounts.filter(function (a) { return a.id !== acc.id; });
          lsSet(K.accounts, accounts);
          if (account && account.id === acc.id) { account = null; lsDel(K.acc); }
          if (!accounts.length) showLoginScreen(); else renderAccounts();
        });
      });
      card.appendChild(del); if (!srv) card.appendChild(edit); if (srv) card.appendChild(srv); if (acc.type !== 'xtream') { av.style.borderColor = '#1e9be0'; tp.textContent = 'M3U'; tp.style.fontSize = '.7rem'; tp.style.padding = '1px 8px'; card.appendChild(av); card.appendChild(nm); card.appendChild(tp); } else { card.appendChild(av); card.appendChild(nm); }
      card.addEventListener('click', function () { pickAccount(acc); });
      grid.appendChild(card);
    });
    var add = document.createElement('div');
    add.className = 'acc-card acc-add';
    add.innerHTML = '<div style="font-size:2rem">＋</div><div></div>';
    add.lastChild.textContent = t('acc_add');
    add.addEventListener('click', function () {
      // نموذج إضافة جديد يفتح فارغاً تماماً (لا يحتفظ ببيانات آخر حساب اتعدّل)
      $('in-server').value = ''; $('in-user').value = ''; $('in-pass').value = ''; $('in-m3u').value = '';
      showLoginScreen();
    });
    grid.appendChild(add);
    /* سطر إجمالي الحسابات (من غير حد أقصى — تصحيح بابا 16 ديسمبر 2026) */
    var tot = document.createElement('div'); tot.className = 'acc-total';
    tot.textContent = 'إجمالي الحسابات: ' + accounts.length;
    /*jnoud-classic-no-total-108*/
  }
  function pickAccount(acc) {
    account = acc;
    lsSet(K.acc, account);
    userInfo = null;
    startApp();
  }
  $('btn-back-acc').addEventListener('click', function () { cancelEdit(); showAccountScreen(); });

  /* ================= الدخول ================= */
  function showLoginError() { var e = $('login-error'); e.textContent = t('err_connect'); e.style.display = 'block'; }
  function hideLoginError() { $('login-error').style.display = 'none'; }

  $('tab-xtream').addEventListener('click', function () {
    $('tab-xtream').classList.add('active'); $('tab-m3u').classList.remove('active');
    $('form-xtream').style.display = 'block'; $('form-m3u').style.display = 'none'; hideLoginError();
  });
  $('tab-m3u').addEventListener('click', function () {
    $('tab-m3u').classList.add('active'); $('tab-xtream').classList.remove('active');
    $('form-m3u').style.display = 'block'; $('form-xtream').style.display = 'none'; hideLoginError();
  });

  // إظهار/إخفاء كلمة المرور (ملاحظة 6)
  $('btn-eye').addEventListener('click', function () {
    var inp = $('in-pass');
    var show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    $('btn-eye').textContent = show ? '🙈' : '👁';
    inp.focus();
  });

  $('btn-login').addEventListener('click', function () {
    var server = $('in-server').value.trim().replace(/\/+$/, '');
    var user = $('in-user').value.trim();
    var pass = $('in-pass').value;
    if (!server || !user || !pass) { showLoginError(); return; }
    if (!/^https?:\/\//i.test(server)) server = 'http://' + server;
    hideLoginError();
    var acc = { type: 'xtream', server: server, username: user, password: pass };
    var nm = $('in-name').value.trim(); if (nm) acc.name = nm;
    if (editingId) { finishEdit(acc); return; }
    saveAccount(acc);
    toast(t('toast_loading'));
    startApp();
  });

  $('btn-m3u').addEventListener('click', function () {
    var url = $('in-m3u').value.trim();
    if (!url) { $('login-error').textContent = t('err_m3u'); $('login-error').style.display = 'block'; return; }
    hideLoginError();
    var accM = { type: 'm3u', url: url };
    var nm2 = $('in-name').value.trim(); if (nm2) accM.name = nm2;
    if (editingId) { finishEdit(accM); return; }
    saveAccount(accM);
    startApp();
  });

  $('in-m3u-file').addEventListener('change', function (ev) {
    var f = ev.target.files && ev.target.files[0];
    if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      var acc = { type: 'm3u', text: String(rd.result || ''), fileName: f.name };
      // ملفات M3U الكبيرة قد تتجاوز حد التخزين — تُستخدم للجلسة فقط عندها
      var nm3 = $('in-name').value.trim();
      var accObj = Object.assign({ id: 'acc-' + Date.now(), name: nm3 || f.name }, acc);
      if (lsSet(K.accounts, accounts.concat([accObj]))) accounts.push(accObj);
      account = acc;
      lsSet(K.acc, { type: 'm3u', fileName: f.name });
      startApp();
    };
    rd.readAsText(f);
  });

  /* ================= تحميل القنوات ================= */
  function xtreamApi(action, extra) {
    var u = account.server + '/player_api.php?username=' + encodeURIComponent(account.username) +
      '&password=' + encodeURIComponent(account.password) + '&action=' + action + (extra || '');
    return fetch(u).then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); });
  }
  function streamUrl(ch) {
    return account.server + '/live/' + encodeURIComponent(account.username) + '/' +
      encodeURIComponent(account.password) + '/' + ch.id + '.m3u8';
  }

  function loadChannels() {
    toast(t('toast_loading'));
    var p;
    if (account.type === 'xtream') {
      p = Promise.all([
        xtreamApi('get_live_categories').catch(function () { return []; }),
        xtreamApi('get_live_streams').catch(function () { return null; })
      ]).then(function (res) {
        var cats = res[0] || [], streams = res[1];
        if (!streams) throw new Error('no streams');
        categories = cats.map(function (c) { return { id: String(c.category_id), name: c.category_name }; });
        channels = streams.map(function (s, i) {
          return {
            id: String(s.stream_id), num: s.num ? Number(s.num) : i + 1,
            name: s.name || ('قناة ' + (i + 1)), cat: String(s.category_id || ''),
            url: streamUrl({ id: String(s.stream_id) }),
            icon: s.stream_icon || '', epgId: String(s.stream_id)
          };
        });
      });
      fetchUserInfo();
    } else if (account.text) {
      p = Promise.resolve(parseM3U(account.text));
    } else {
      p = fetch(account.url).then(function (r) { if (!r.ok) throw new Error('http'); return r.text(); })
        .then(parseM3U);
    }
    p.then(function () {
      hideToast();
      if (!channels.length) { toast(t('err_no_channels')); return; }
      channels.sort(function (a, b) { return a.num - b.num; });
      renderSideHeader(); renderList();
      var lastId = lsGet(K.last, null);
      var last = lastId ? channels.find(function (c) { return c.id === lastId; }) : null;
      if (last) playChannel(last, true);
    }).catch(function () {
      toast(t('err_connect'));
      /*jnoud-keep-account-107*/ if (accounts.length) showAccountScreen(); else { showLoginScreen(); showLoginError(); }
    });
  }

  function parseM3U(text) {
    var lines = String(text || '').split(/\r?\n/);
    var cats = {}, list = [], cur = null, n = 0;
    lines.forEach(function (line) {
      line = line.trim();
      if (!line) return;
      if (line.indexOf('#EXTINF') === 0) {
        var name = line.split(',').slice(1).join(',').trim() || ('قناة ' + (n + 1));
        var g = (line.match(/group-title="([^"]*)"/) || [])[1] || '';
        var logo = (line.match(/tvg-logo="([^"]*)"/) || [])[1] || '';
        var id = (line.match(/tvg-id="([^"]*)"/) || [])[1] || '';
        cur = { name: name, cat: g, icon: logo, epgId: id };
      } else if (line.charAt(0) !== '#') {
        if (cur) {
          n++;
          if (cur.cat && !cats[cur.cat]) cats[cur.cat] = true;
          list.push({ id: 'm3u-' + n, num: n, name: cur.name, cat: cur.cat, url: line, icon: cur.icon, epgId: cur.epgId });
          cur = null;
        }
      }
    });
    categories = Object.keys(cats).map(function (c) { return { id: c, name: c }; });
    channels = list;
  }

  /* ================= الاشتراك (ملاحظة 4) ================= */
  function fetchUserInfo() {
    if (!account || account.type !== 'xtream') { userInfo = null; updateSubButton(); return; }
    var u = account.server + '/player_api.php?username=' + encodeURIComponent(account.username) +
      '&password=' + encodeURIComponent(account.password);
    userInfoFailed = false;
    fetch(u).then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); })
      .then(function (j) {
        userInfo = (j && j.user_info) || null; updateSubButton();
        /* حفظ آخر حالة/انتهاء معروفين على الحساب عشان يظهروا على بطاقته قبل الدخول */
        if (userInfo && account) {
          account.subCache = { exp_date: userInfo.exp_date || 0, status: userInfo.status || '', at: Date.now() };
          var stored = accounts.find(function (a) { return a.id === account.id; });
          if (stored && stored !== account) stored.subCache = account.subCache;
          lsSet(K.accounts, accounts); lsSet(K.acc, account);
        }
        if ($('sub-modal').classList.contains('open')) renderSubModal();
        if ($('a-overlay').classList.contains('open')) renderAOverlay();
      })
      .catch(function () {
        if (!userInfo) userInfoFailed = true;
        updateSubButton();
        if ($('a-overlay').classList.contains('open')) renderAOverlay();
      });
  }
  function updateSubButton() {
    $('btn-sub').style.display = (account && account.type === 'xtream') ? '' : 'none';
  }
  function renderSubModal() {
    var isXtream = account && account.type === 'xtream';
    $('sub-body').style.display = isXtream ? '' : 'none';
    $('sub-none').style.display = isXtream ? 'none' : 'block';
    $('btn-sub-refresh').style.display = isXtream ? '' : 'none';
    if (!isXtream || !userInfo) {
      if (isXtream) {
        $('sub-user').textContent = account.username;
        $('sub-status').textContent = t('sub_loading');
        $('sub-active').textContent = '—'; $('sub-max').textContent = '—'; $('sub-exp').textContent = '—';
      }
      return;
    }
    $('sub-user').textContent = userInfo.username || account.username || '—';
    var exp = Number(userInfo.exp_date || 0);
    var expired = exp > 0 && exp * 1000 < Date.now();
    $('sub-status').textContent = expired ? t('sub_expired') : (userInfo.status || t('sub_active_status'));
    $('sub-active').textContent = (userInfo.active_cons == null ? '—' : String(userInfo.active_cons));
    $('sub-max').textContent = (userInfo.max_connections == null ? '—' : String(userInfo.max_connections));
    $('sub-exp').textContent = fmtDate(exp);
  }
  /* حرف A: صندوق صغير أعلى يسار الفيديو زي SFVIP، مش كارت الاشتراك */
  function fmtExpiryA(epochSec) {
    if (!epochSec || Number(epochSec) <= 0) return 'Not set';
    var d = new Date(Number(epochSec) * 1000);
    try {
      return d.toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).replace(' at ', ', ');
    } catch (e) { return d.toLocaleString(); }
  }
  function renderAOverlay() {
    var el = $('a-overlay'); if (!el) return;
    if (!account || account.type !== 'xtream') { el.textContent = 'Status: No subscription'; return; }
    if (!userInfo) {
      el.textContent = userInfoFailed
        ? 'Status: —\nExpiry Date: —\nMax connections: —\nActive connections: —'
        : 'Status: Loading...\nExpiry Date: —\nMax connections: —\nActive connections: —';
      return;
    }
    var exp = Number(userInfo.exp_date || 0);
    var expired = exp > 0 && exp * 1000 < Date.now();
    el.textContent =
      'Status: ' + (expired ? 'Expired' : (userInfo.status || 'Active')) + '\n' +
      'Expiry Date: ' + fmtExpiryA(exp) + '\n' +
      'Max connections: ' + (userInfo.max_connections == null ? '—' : String(userInfo.max_connections)) + '\n' +
      'Active connections: ' + (userInfo.active_cons == null ? '—' : String(userInfo.active_cons));
  }
  var aOverlayTimer = null;
  function toggleAOverlay() {
    var el = $('a-overlay'); if (!el) return;
    if (!$('app').classList.contains('ready')) return;
    var opening = !el.classList.contains('open');
    clearTimeout(aOverlayTimer);
    el.classList.toggle('open', opening);
    if (opening) {
      renderAOverlay();
      if (account && account.type === 'xtream') fetchUserInfo();
      /* يختفي لوحده بعد 5 ثواني (طلب بابا) */
      aOverlayTimer = setTimeout(function () { el.classList.remove('open'); }, 5000);
    }
  }
  $('btn-sub').addEventListener('click', function () {
    renderSubModal();
    $('sub-modal').classList.add('open');
    if (account && account.type === 'xtream' && !userInfo) fetchUserInfo();
  });
  $('btn-sub-close').addEventListener('click', function () { $('sub-modal').classList.remove('open'); });
  $('btn-sub-refresh').addEventListener('click', function () {
    fetchUserInfo();
    setTimeout(renderSubModal, 800);
    toast(t('toast_loading'));
  });

  /* ================= العرض: الفئات والقائمة ================= */
  /* ================= العرض: باقات وقنوات في قائمة واحدة (ملاحظة 11) ================= */
  function searchMatches() {
    var q = query.toLowerCase();
    return activeItems().filter(function (c) { return c.name.toLowerCase().indexOf(q) !== -1 || String(c.num).indexOf(q) !== -1; });
  }
  function visibleChannels() {
    // القنوات القابلة للتشغيل/التنقل في السياق الحالي (التالي/السابق والتشغيل الأول)
    if (query) return searchMatches();
    if (level.type === 'episodes') return episodeItems.slice();
    if (level.type === 'hist') return lsGet(K.hist, []);
    if (level.type === 'channels') return level.cat === 'all' ? activeItems().slice() : activeItems().filter(function (c) { return c.cat === level.cat; });
    if (level.type === 'favs') return activeItems().filter(function (c) { return favorites.has(c.id); });
    return activeItems().slice();
  }
  function catCount(id) { return id === 'all' ? activeItems().length : activeItems().filter(function (c) { return c.cat === id; }).length; }
  function categoryName(id) {
    var found = null;
    activeCats().forEach(function (cat) { if (cat.id === id) found = cat.name; });
    return found;
  }
  function renderSideHeader() {
    var title = $('side-title'), back = $('btn-back');
    if (query) { title.textContent = t('search_results'); back.classList.add('show'); return; }
    if (level.type === 'channels') {
      title.textContent = level.cat === 'all' ? t('all_channels') : (categoryName(level.cat) || t('channels'));
      back.classList.add('show'); return;
    }
    if (level.type === 'favs') { title.textContent = t('card_fav'); back.classList.add('show'); return; }
    if (level.type === 'episodes') { title.textContent = level.name || 'Series'; back.classList.add('show'); return; }
    if (level.type === 'hist') { title.textContent = 'آخر ما شاهدت'; back.classList.add('show'); return; }
    title.textContent = sideTab === 'vod' ? 'Vod' : sideTab === 'series' ? 'Series' : t('channels');
    back.classList.remove('show');
  }
  function drillInto(r) {
    if (!r) return;
    focusedIdx = -1;
    level = r.id === '__fav' ? { type: 'favs' } : r.id === '__hist' ? { type: 'hist' } : { type: 'channels', cat: r.id };
    renderSideHeader(); renderList();
  }
  function goBack() {
    if (query) { query = ''; $('side-search').value = ''; }
    focusedIdx = -1;
    level = { type: 'packages' };
    renderSideHeader(); renderList();
  }
  function activateRow(r) {
    if (!r) return;
    if (r.kind === 'pkg') drillInto(r);
    else if (r.ch && r.ch.kind === 'series') openSeries(r.ch);
    else playChannel(r.ch);
  }
  function openSeries(s) {
    if (!account || account.type !== 'xtream') return;
    toast(t('toast_loading'));
    xtreamApi('get_series_info', '&series_id=' + encodeURIComponent(s.rawId)).then(function (info) {
      hideToast();
      episodeItems = [];
      var eps = (info && info.episodes) || {};
      Object.keys(eps).sort(function (x, y) { return Number(x) - Number(y); }).forEach(function (season) {
        (eps[season] || []).forEach(function (ep, i) {
          episodeItems.push({
            id: 'ep-' + ep.id, num: episodeItems.length + 1,
            name: 'S' + season + ' E' + (ep.episode_num || i + 1) + (ep.title ? ' — ' + ep.title : ''),
            cat: '', kind: 'episode',
            url: account.server + '/series/' + encodeURIComponent(account.username) + '/' + encodeURIComponent(account.password) + '/' + ep.id + '.' + (ep.container_extension || 'mp4')
          });
        });
      });
      level = { type: 'episodes', name: s.name };
      renderSideHeader(); renderList();
    }).catch(function () { toast(t('err_connect'), 4000, true); });
  }
  function loadTab(tab) {
    sideTab = tab; level = { type: 'packages' }; focusedIdx = -1;
    document.querySelectorAll('#side-tabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === tab); });
    renderSideHeader();
    if (tab === 'live' || tabLoaded[tab]) { renderList(); return; }
    if (!account || account.type !== 'xtream') { renderList(); return; }
    toast(t('toast_loading'));
    var catAction = tab === 'vod' ? 'get_vod_categories' : 'get_series_categories';
    var itemAction = tab === 'vod' ? 'get_vod_streams' : 'get_series';
    Promise.all([xtreamApi(catAction).catch(function () { return []; }), xtreamApi(itemAction).catch(function () { return null; })])
      .then(function (res) {
        hideToast();
        var cats = (res[0] || []).map(function (c) { return { id: String(c.category_id), name: c.category_name }; });
        var items = (res[1] || []).map(function (s, i) {
          if (tab === 'vod') return { id: 'vod-' + s.stream_id, rawId: String(s.stream_id), num: s.num ? Number(s.num) : i + 1, name: s.name || ('فيلم ' + (i + 1)), cat: String(s.category_id || ''), kind: 'vod', icon: s.stream_icon || '', url: account.server + '/movie/' + encodeURIComponent(account.username) + '/' + encodeURIComponent(account.password) + '/' + s.stream_id + '.' + (s.container_extension || 'mp4') };
          return { id: 'ser-' + s.series_id, rawId: String(s.series_id), num: i + 1, name: s.name || ('مسلسل ' + (i + 1)), cat: String(s.category_id || ''), kind: 'series', icon: s.cover || '', url: '' };
        });
        if (tab === 'vod') { vodCategories = cats; vodItems = items; } else { serCategories = cats; serItems = items; }
        tabLoaded[tab] = true;
        renderSideHeader(); renderList();
      }).catch(function () { toast(t('err_connect'), 4000, true); });
  }
  function emptyBox(box, msg) {
    var d = document.createElement('div');
    d.className = 'ch-empty'; d.textContent = msg; box.appendChild(d);
  }
  function packageRow(name, count, idx) {
    var row = document.createElement('button');
    row.className = 'pkg-row' + (idx === focusedIdx ? ' focused' : '');
    var nm = document.createElement('span'); nm.className = 'pkg-name'; nm.textContent = name;
    var ct = document.createElement('span'); ct.className = 'pkg-count'; ct.textContent = '(' + count + ')';
    var ar = document.createElement('span'); ar.className = 'pkg-arrow'; ar.textContent = settings.lang === 'ar' ? '‹' : '›';
    row.appendChild(nm); row.appendChild(ct); row.appendChild(ar);
    row.addEventListener('click', function () { focusedIdx = idx; drillInto(displayedRows[idx]); });
    return row;
  }
  function channelRow(c, i) {
    var row = document.createElement('button');
    row.className = 'ch-row' + (current && current.id === c.id ? ' active' : '') + (i === focusedIdx ? ' focused' : '');
    row.dataset.id = c.id;
    var star = document.createElement('span');
    star.className = 'ch-star' + (favorites.has(c.id) ? ' fav' : '');
    star.textContent = favorites.has(c.id) ? '♥' : '♡';
    star.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (favorites.has(c.id)) { favorites.delete(c.id); toast(t('toast_fav_del')); }
      else { favorites.add(c.id); toast(t('toast_fav_add')); }
      lsSet(K.fav, Array.from(favorites));
      renderList();
    });
    var num = document.createElement('span'); num.className = 'ch-num'; num.textContent = c.num;
    var nm = document.createElement('span'); nm.className = 'ch-name'; nm.textContent = c.name;
    row.appendChild(star); row.appendChild(num);
    { var im = document.createElement('img'); im.className = (c.kind === 'vod' || c.kind === 'series') ? 'ch-poster' : 'ch-logo'; im.loading = 'lazy'; im.onerror = function () { if (im.src.indexOf('gs-emblem') < 0) im.src = 'assets/gs-emblem.png'; }; im.src = (c.icon && /^https?:\/\//.test(c.icon)) ? c.icon : 'assets/gs-emblem.png'; row.appendChild(im); }
    row.appendChild(nm);
    row.addEventListener('click', function () {
      focusedIdx = i;
      if (c.kind === 'series') { openSeries(c); return; }
      playChannel(c);
      $('side').classList.remove('open');
    });
    row.addEventListener('dblclick', function () { playChannel(c); });
    return row;
  }
  function renderList() {
    var box = $('ch-list'); box.innerHTML = '';
    displayedRows = [];
    if (query) {
      var res = searchMatches();
      if (!res.length) { emptyBox(box, t('no_results')); return; }
      res.forEach(function (c, i) { displayedRows.push({ kind: 'ch', ch: c }); box.appendChild(channelRow(c, i)); });
      return;
    }
    if (level.type === 'packages') {
      displayedRows.push({ kind: 'pkg', id: 'all', name: t('all_channels') });
      box.appendChild(packageRow(t('all_channels'), activeItems().length, 0));
      activeCats().forEach(function (cat) {
        var n = catCount(cat.id);
        if (!n) return;
        displayedRows.push({ kind: 'pkg', id: cat.id, name: cat.name });
        box.appendChild(packageRow(cat.name, n, displayedRows.length - 1));
      });
      var hist = lsGet(K.hist, []);
      if (hist.length) {
        displayedRows.push({ kind: 'pkg', id: '__hist', name: 'آخر ما شاهدت' });
        box.appendChild(packageRow('آخر ما شاهدت', hist.length, displayedRows.length - 1));
      }
      var favs = activeItems().filter(function (c) { return favorites.has(c.id); }).length;
      if (favs) {
        displayedRows.push({ kind: 'pkg', id: '__fav', name: t('card_fav') });
        box.appendChild(packageRow(t('card_fav'), favs, displayedRows.length - 1));
      }
      return;
    }
    var list = visibleChannels();
    if (!list.length) { emptyBox(box, level.type === 'favs' ? t('fav_empty') : t('no_results')); return; }
    list.forEach(function (c, i) { displayedRows.push({ kind: 'ch', ch: c }); box.appendChild(channelRow(c, i)); });
  }

  /* ================= المشغّل ================= */
  var video = $('video');
  function destroyPlayer() {
    clearTimeout(playTimeout);
    try { if (hls) { hls.destroy(); hls = null; } } catch (e) {}
    try { if (mpegtsPlayer) { mpegtsPlayer.destroy(); mpegtsPlayer = null; } } catch (e) {}
    try { video.removeAttribute('src'); video.load(); } catch (e) {}
  }

  function applyQuality() {
    if (!hls || !hls.levels || !hls.levels.length) return;
    if (settings.quality === 'auto') { hls.currentLevel = -1; return; }
    var target = Number(settings.quality);
    var best = -1, bestDiff = 1e9;
    hls.levels.forEach(function (lv, i) {
      var diff = Math.abs((lv.height || 0) - target);
      if (diff < bestDiff) { bestDiff = diff; best = i; }
    });
    if (best >= 0) hls.currentLevel = best;
  }

  // إشعار فشل القناة (ملاحظة 7)
  function showFailure(ch) {
    if (!ch) return;
    clearTimeout(playTimeout);
    $('failed-name').textContent = ch.name;
    $('video-failed').classList.add('show');
    hideOverlay();
    toast(t('failed_title') + ' — ' + ch.name, 6000, true);
  }
  function hideFailure() { $('video-failed').classList.remove('show'); }

  function playChannel(ch, silent) {
    if (!ch) return;
    current = ch;
    lsSet(K.last, ch.id);
    try {
      var hist = lsGet(K.hist, []).filter(function (x) { return x.id !== ch.id; });
      var prev = lsGet(K.hist, []).find(function (x) { return x.id === ch.id; });
      hist.unshift({ id: ch.id, num: ch.num, name: ch.name, cat: ch.cat || '', kind: ch.kind || 'live', icon: ch.icon || '', url: ch.url, pos: prev ? prev.pos || 0 : 0, at: Date.now() });
      lsSet(K.hist, hist.slice(0, 30));
      ch._resume = (ch.kind === 'vod' || ch.kind === 'episode') && prev && prev.pos > 10 ? prev.pos : 0;
    } catch (e) {}
    destroyPlayer();
    hideFailure();
    $('video-empty').style.display = 'none';
    video.style.display = 'block';
    var url = ch.url;
    var vol = lsGet(K.vol, 80);
    setVolume(vol, true);
    updatePlayBtn();
    $('vo-title').textContent = ch.name;
    // مهلة: لو البث مبدأش خالص خلال 15 ثانية يُعتبر فشلاً
    clearTimeout(playTimeout);
    playTimeout = setTimeout(function () {
      if (current && current.id === ch.id && !video.paused && video.currentTime === 0 && video.readyState < 3) showFailure(ch);
    }, 15000);
    if (/\.m3u8(\?|$)/i.test(url) && window.Hls && Hls.isSupported()) {
      hls = new Hls({ maxBufferLength: 30, liveSyncDurationCount: 3 });
      hls.loadSource(url);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, function () { applyQuality(); video.play().catch(function () {}); });
      hls.on(Hls.Events.ERROR, function (_e, data) { if (data && data.fatal) showFailure(ch); });
    } else if (/\.ts(\?|$)/i.test(url) && window.mpegts && mpegts.getFeatureList().mseLivePlayback) {
      mpegtsPlayer = mpegts.createPlayer({ type: 'mse', isLive: true, url: url });
      mpegtsPlayer.attachMediaElement(video);
      mpegtsPlayer.load();
      try { mpegtsPlayer.on(mpegts.Events.ERROR, function () { showFailure(ch); }); } catch (e) {}
      mpegtsPlayer.play().catch(function () { showFailure(ch); });
    } else {
      video.src = url;
      video.play().catch(function () {});
      video.addEventListener('error', function () { showFailure(ch); }, { once: true });
    }
    if (ch._resume) {
      var seekTo = ch._resume;
      video.addEventListener('loadedmetadata', function once() { try { video.currentTime = seekTo; } catch (e) {} }, { once: true });
      toast('نكمل من مكان ما وقفت');
    }
    renderList();
    loadEpg(ch);
    if (!silent) toast(t('toast_playing'));
  }

  function togglePlay() {
    if (!current) { var first = visibleChannels()[0]; if (first) playChannel(first); return; }
    if (video.paused) { video.play().catch(function () {}); flashCenter('▶'); }
    else { video.pause(); flashCenter('⏸'); }
  }
  function flashCenter(icon) {
    var c = $('center-icon');
    c.textContent = icon;
    $('video-center').classList.add('show');
    setTimeout(function () { $('video-center').classList.remove('show'); }, 600);
  }
  function updatePlayBtn() {
    var label = video.paused ? t('play') : t('pause');
    $('vo-play').textContent = label;
    if (current) $('vo-title').textContent = current.name;
  }
  video.addEventListener('play', updatePlayBtn);
  video.addEventListener('pause', updatePlayBtn);
  video.addEventListener('playing', function () { clearTimeout(playTimeout); hideFailure(); updatePlayBtn(); });
  /* ضغطة واحدة على الشاشة ما تعملش حاجة؛ الدبل كليك بس يكبّر ويصغّر (طلب بابا) */
  $('video-wrap').addEventListener('dblclick', function (ev) {
    if (ev.target.closest && ev.target.closest('button,input,select')) return;
    toggleFs();
  });
  $('vo-play').addEventListener('click', function () { togglePlay(); });
  $('btn-big-play').addEventListener('click', function () {
    var first = visibleChannels()[0]; if (first) playChannel(first);
  });
  $('btn-failed-close').addEventListener('click', function () { hideFailure(); });

  function stepChannel(dir) {
    if (!channels.length) return;
    var list = visibleChannels().length ? visibleChannels() : channels;
    var idx = current ? list.findIndex(function (c) { return c.id === current.id; }) : -1;
    idx = (idx + dir + list.length) % list.length;
    playChannel(list[idx]);
  }
  $('vo-next').addEventListener('click', function () { stepChannel(1); });
  $('vo-prev').addEventListener('click', function () { stepChannel(-1); });

  /* شريط التحكم العائم فوق الفيديو (ملاحظة 2) */
  function showOverlay() {
    var ov = $('video-overlay');
    ov.classList.add('visible');
    $('video-wrap').classList.remove('hide-cursor');
    clearTimeout(overlayTimer);
    overlayTimer = setTimeout(hideOverlay, 2500);
  }
  function hideOverlay() {
    $('video-overlay').classList.remove('visible');
    if (document.fullscreenElement) $('video-wrap').classList.add('hide-cursor');
  }
  $('video-wrap').addEventListener('mousemove', function () { showOverlay(); });
  $('video-wrap').addEventListener('mouseleave', function () { hideOverlay(); });
  document.addEventListener('fullscreenchange', function () { updateFsUI(); });
  function updateFsUI() {
    var fs = !!document.fullscreenElement;
    $('vo-fs').textContent = fs ? t('exit_fs') : t('fullscreen');
    $('vo-x').style.display = fs ? '' : 'none';
    if (fs) showOverlay(); else hideOverlay();
  }
  $('vo-x').addEventListener('click', function () {
    if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
  });
  $('vo-fs').addEventListener('click', function () { toggleFs(); });
  /* إضافات S Player: مصغّر PiP + تسجيل + تنزيل + استكمال */
  $('vo-pip').addEventListener('click', function () {
    if (document.pictureInPictureElement) document.exitPictureInPicture().catch(function () {});
    else if (video.requestPictureInPicture) video.requestPictureInPicture().catch(function () { toast('المصغّر مش متاح دلوقتي', 4000, true); });
  });
  var recorder = null, recChunks = [];
  $('vo-rec').addEventListener('click', function () {
    if (recorder && recorder.state === 'recording') { recorder.stop(); return; }
    if (!video.captureStream || !window.MediaRecorder) { toast('التسجيل مش متاح في النسخة دي', 4000, true); return; }
    try {
      recChunks = [];
      recorder = new MediaRecorder(video.captureStream());
      recorder.ondataavailable = function (ev) { if (ev.data && ev.data.size) recChunks.push(ev.data); };
      recorder.onstop = function () {
        $('vo-rec').textContent = '● تسجيل';
        var blob = new Blob(recChunks, { type: 'video/webm' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = ((current && current.name) || 'jnoud') + '-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.webm';
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        toast('التسجيل اتحفظ');
      };
      recorder.start();
      $('vo-rec').textContent = '■ إيقاف التسجيل';
      toast('بدأ التسجيل');
    } catch (e) { toast('التسجيل مش متاح دلوقتي', 4000, true); }
  });
  $('vo-dl').addEventListener('click', function () {
    if (!current) { toast('شغّل حاجة الأول', 3000, true); return; }
    if (current.kind === 'vod' || current.kind === 'episode') {
      var a = document.createElement('a'); a.href = current.url; a.download = ''; a.target = '_blank'; a.click();
      toast('بدأ التنزيل');
    } else toast('للقنوات المباشرة استخدم زر التسجيل', 4000);
  });
  var lastPosSave = 0;
  video.addEventListener('timeupdate', function () {
    if (!current || (current.kind !== 'vod' && current.kind !== 'episode')) return;
    var now = Date.now();
    if (now - lastPosSave < 5000) return;
    lastPosSave = now;
    try {
      var hist = lsGet(K.hist, []);
      var it = hist.find(function (x) { return x.id === current.id; });
      if (it) { it.pos = Math.floor(video.currentTime); lsSet(K.hist, hist); }
    } catch (e) {}
  });

  /* شريط تقدم الفيديو — منفصل عن شريط الصوت (ملحوظة بابا 23 ديسمبر 2026) */
  var seekEl = $('vo-seek'), seekWrap = $('vo-seek-wrap'), seeking = false;
  function fmtTime(s) {
    if (!isFinite(s) || s < 0) return '0:00';
    s = Math.floor(s);
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    var mm = h ? String(m).padStart(2, '0') : String(m);
    return (h ? h + ':' : '') + mm + ':' + String(sec).padStart(2, '0');
  }
  function effDuration() {
    var d = video.duration;
    if (isFinite(d) && d > 0) return d;
    try { if (video.seekable && video.seekable.length) { var e = video.seekable.end(video.seekable.length - 1); if (isFinite(e) && e > 0) return e; } } catch (err) {}
    return 0;
  }
  function updateSeek() {
    var d = effDuration();
    var isVod = current && (current.kind === 'vod' || current.kind === 'episode');
    seekWrap.style.display = (isVod || d > 0) ? 'flex' : 'none';
    seekEl.disabled = !(d > 0);
    if (!seeking && d > 0) seekEl.value = Math.round((video.currentTime / d) * 1000);
    $('vo-time-cur').textContent = fmtTime(video.currentTime);
    $('vo-time-dur').textContent = d > 0 ? fmtTime(d) : '--:--';
  }
  seekEl.addEventListener('input', function () {
    seeking = true;
    var d = effDuration();
    if (d > 0) $('vo-time-cur').textContent = fmtTime((seekEl.value / 1000) * d);
  });
  seekEl.addEventListener('change', function () {
    var d = effDuration();
    if (d > 0) { try { video.currentTime = (seekEl.value / 1000) * d; } catch (e) {} }
    seeking = false;
    updateSeek();
  });
  video.addEventListener('timeupdate', updateSeek);
  video.addEventListener('durationchange', updateSeek);
  video.addEventListener('loadedmetadata', updateSeek);
  updateSeek();

  /* الصوت */
  function setVolume(v, silent) {
    v = Math.max(0, Math.min(100, Number(v) || 0));
    video.volume = v / 100; video.muted = v === 0;
    $('vo-vol').value = v;
    if (!silent) lsSet(K.vol, v);
    updateMuteBtn();
  }
  $('vo-vol').addEventListener('input', function () { setVolume(Number($('vo-vol').value)); });
  function updateMuteBtn() {
    var label = video.muted || video.volume === 0 ? t('mute') : t('sound');
    $('vo-mute').textContent = label;
  }
  function toggleMute() {
    video.muted = !video.muted;
    if (!video.muted && video.volume === 0) setVolume(80);
    else { lsSet(K.vol, Math.round(video.volume * 100)); updateMuteBtn(); }
  }
  $('video-wrap').addEventListener('wheel', function(e){e.preventDefault();setVolume(Math.round(video.volume*100)+(e.deltaY<0?5:-5))},{passive:false});
  $('vo-mute').addEventListener('click', toggleMute);

  /* ملء الشاشة */
  function toggleFs() {
    var w = $('video-wrap');
    if (document.fullscreenElement) { document.exitFullscreen().catch(function () {}); return; }
    if (!document.fullscreenEnabled) { toast(t('err_fs_disabled'), 4000, true); return; }
    var p;
    try { p = w.requestFullscreen(); } catch (e) { toast(t('err_fs') + ' (' + (e && e.message ? e.message : '') + ')', 4000, true); return; }
    if (p && p.catch) p.catch(function (err) { toast(t('err_fs') + (err && err.message ? ' (' + err.message + ')' : ''), 4000, true); });
  }

  /* ================= دليل البرامج ================= */
  function updateEpgBar(epg) {
    var nowEl = $('epg-now'), timeEl = $('epg-time'), progEl = $('epg-prog'), nextEl = $('epg-next');
    if (!epg || !epg.length) {
      nowEl.textContent = current ? current.name : t('epg_none');
      timeEl.textContent = '';
      progEl.style.width = '0%';
      nextEl.textContent = current ? '' : t('epg_unavailable');
      return;
    }
    var now = epg[0], sec = Math.floor(Date.now() / 1000);
    nowEl.textContent = now.title;
    timeEl.textContent = t('program_now') + '  ' + fmtTime(now.start) + ' — ' + fmtTime(now.end);
    var pct = now.end > now.start ? Math.min(100, Math.max(0, (sec - now.start) / (now.end - now.start) * 100)) : 0;
    progEl.style.width = pct + '%';
    nextEl.textContent = epg[1] ? t('program_next') + ': ' + epg[1].title + '  ' + fmtTime(epg[1].start) + ' — ' + fmtTime(epg[1].end) : '';
  }

  function loadEpg(ch) {
    clearInterval(epgTimer);
    if (!ch) { updateEpgBar(null); return; }
    if (account.type !== 'xtream') { updateEpgBar(null); return; }
    var fetchEpg = function () {
      xtreamApi('get_short_epg', '&stream_id=' + encodeURIComponent(ch.epgId || ch.id) + '&limit=2')
        .then(function (j) {
          var list = (j && j.epg_listings) || [];
          updateEpgBar(list.map(function (e) {
            return { title: e.title || '', start: Number(e.start_timestamp || e.start || 0), end: Number(e.stop_timestamp || e.stop || 0) };
          }));
        })
        .catch(function () { updateEpgBar(null); });
    };
    fetchEpg();
    epgTimer = setInterval(fetchEpg, 60000);
  }

  /* ================= البحث ================= */

  /* ================= البطاقات السفلية ================= */
  $('side-search').addEventListener('input', function () {
    query = $('side-search').value.trim();
    focusedIdx = -1;
    renderSideHeader(); renderList();
  });
  document.querySelectorAll('#side-tabs button').forEach(function (b) {
    b.addEventListener('click', function () { loadTab(b.dataset.tab); });
  });

  function openEpgModal() {
    var body = $('epg-modal-body'); body.innerHTML = '';
    $('epg-modal-title').textContent = (current ? current.name + ' — ' : '') + t('epg_title');
    if (account.type !== 'xtream' || !current) {
      var d = document.createElement('div'); d.className = 'epg-item'; d.textContent = t('epg_unavailable');
      body.appendChild(d);
    } else {
      xtreamApi('get_short_epg', '&stream_id=' + encodeURIComponent(current.epgId || current.id) + '&limit=4')
        .then(function (j) {
          var list = (j && j.epg_listings) || [];
          if (!list.length) {
            var d2 = document.createElement('div'); d2.className = 'epg-item'; d2.textContent = t('epg_unavailable');
            body.appendChild(d2); return;
          }
          list.forEach(function (e, i) {
            var item = document.createElement('div'); item.className = 'epg-item';
            var b = document.createElement('b'); b.textContent = (i === 0 ? t('epg_now') + ': ' : t('epg_next') + ': ') + (e.title || '');
            var s = document.createElement('span'); s.textContent = fmtTime(Number(e.start_timestamp || e.start || 0)) + ' — ' + fmtTime(Number(e.stop_timestamp || e.stop || 0));
            item.appendChild(b); item.appendChild(s); body.appendChild(item);
          });
        })
        .catch(function () {
          var d3 = document.createElement('div'); d3.className = 'epg-item'; d3.textContent = t('epg_unavailable');
          body.appendChild(d3);
        });
    }
    $('epg-modal').classList.add('open');
  }
  $('btn-epg-close').addEventListener('click', function () { $('epg-modal').classList.remove('open'); });
  document.querySelectorAll('.modal').forEach(function (m) {
    m.addEventListener('click', function (ev) { if (ev.target === m) m.classList.remove('open'); });
  });

  /* ================= الإعدادات ================= */
  $('btn-settings').addEventListener('click', function () { $('settings-modal').classList.add('open'); });
  $('btn-settings-close').addEventListener('click', function () { $('settings-modal').classList.remove('open'); });
  $('set-quality').addEventListener('change', function () {
    settings.quality = $('set-quality').value; lsSet(K.set, settings); applyQuality(); toast(t('toast_saved'));
  });
  $('set-font').addEventListener('change', function () {
    settings.font = $('set-font').value; lsSet(K.set, settings); applyI18n(); toast(t('toast_saved'));
  });
  $('set-lang').addEventListener('change', function () {
    settings.lang = $('set-lang').value; lsSet(K.set, settings); applyI18n(); updatePlayBtn(); updateMuteBtn(); toast(t('toast_saved'));
  });
  var themeSel = $('set-theme');
  if (themeSel) themeSel.addEventListener('change', function () {
    settings.theme = themeSel.value; lsSet(K.set, settings); applyTheme(); toast(t('toast_saved'));
  });
  document.querySelectorAll('[data-theme-pick]').forEach(function (b) {
    b.addEventListener('click', function () {
      settings.theme = b.dataset.themePick; lsSet(K.set, settings); applyTheme(); toast(t('toast_saved'));
    });
  });
  $('btn-logout').addEventListener('click', function () {
    $('settings-modal').classList.remove('open');
    current = null; destroyPlayer(); hideFailure();
    showAccountScreen();
  });
  $('btn-clear').addEventListener('click', function () {
    $('settings-modal').classList.remove('open');
    showConfirm(t('confirm_clear')).then(function (ok) {
      if (!ok) return;
      Object.values(K).forEach(lsDel);
      toast(t('toast_cleared'));
      setTimeout(function () { location.reload(); }, 600);
    });
  });
  $('btn-back-home').addEventListener('click', function () {
    current = null; destroyPlayer(); hideFailure();
    showAccountScreen();
  });

  /* القائمة الجانبية في النوافذ الضيقة */
  /* قائمة القنوات العائمة: تظهر عند الاقتراب من الجنب وتختفي لما الماوس يبعد (طلب بابا) */
  var sideTimer = null;
  function openSide() { clearTimeout(sideTimer); $('side').classList.add('open'); $('side-edge').classList.remove('show'); }
  function closeSideSoon() { clearTimeout(sideTimer); sideTimer = setTimeout(function () { $('side').classList.remove('open'); if ($('app').classList.contains('ready')) $('side-edge').classList.add('show'); }, 700); }
  $('btn-channels').addEventListener('click', function () { openSide(); });
  var impBtn = $('btn-import'), impFile = $('import-file');
  if (impBtn && impFile) {
    impBtn.addEventListener('click', function () { impFile.click(); });
    impFile.addEventListener('change', function () {
      var f = impFile.files && impFile.files[0]; if (!f) return;
      f.text().then(function (txt) {
        try {
          var arr = JSON.parse(txt);
          if (!Array.isArray(arr)) throw 0;
          var cur = lsGet(K.accounts, []), added = 0;
          arr.forEach(function (acc) { if (acc && acc.id && !cur.some(function (x) { return x.id === acc.id; })) { cur.push(acc); added++; } });
          lsSet(K.accounts, cur); renderAccounts();
          toast(added ? ('استوردنا ' + added + ' حساب') : 'الحسابات موجودة أصلاً', 6000);
        } catch (e) { toast('الملف ده مش نسخة حسابات صح', 5000, true); }
      });
    });
  }
  var expBtn = $('btn-export');
  if (expBtn) expBtn.addEventListener('click', function () {
    var blob = new Blob([JSON.stringify(lsGet(K.accounts, []), null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'jnoud-accounts-backup.json';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    toast('اتحفظت نسخة حساباتك، خليها في مكان أمين', 6000);
  });
  var recBtn = $('btn-recover');
  if (recBtn) recBtn.addEventListener('click', function () {
    if (!window.jnoud || !jnoud.recoverAccounts) { toast('الاسترجاع محتاج تحديث البرنامج', 5000, true); return; }
    recBtn.textContent = 'بدوّر على حساباتك...';
    jnoud.recoverAccounts().then(function (found) {
      recBtn.textContent = 'استرجاع حساباتي';
      if (!found || !found.length) { toast('ما لقيتش حسابات محفوظة على الجهاز', 6000, true); return; }
      var cur = lsGet(K.accounts, []);
      var added = 0;
      found.forEach(function (acc) { if (!cur.some(function (x) { return x.id === acc.id; })) { cur.push(acc); added++; } });
      lsSet(K.accounts, cur);
      renderAccounts();
      toast(added ? ('رجعنا ' + added + ' حساب') : 'حساباتك موجودة أصلاً', 6000);
    }).catch(function () { recBtn.textContent = 'استرجاع حساباتي'; toast('حصلت مشكلة في الاسترجاع', 5000, true); });
  });
  $('btn-side-close').addEventListener('click', function () { $('side').classList.remove('open'); $('side-edge').classList.add('show'); });
  $('side-edge').addEventListener('mouseenter', openSide);
  $('side-edge').addEventListener('click', openSide);
  $('side').addEventListener('mouseenter', function () { clearTimeout(sideTimer); });
  $('side').addEventListener('mouseleave', closeSideSoon);
  document.addEventListener('mousemove', function (ev) { if (ev.clientX <= 18 && $('app').classList.contains('ready')) openSide(); });
  $('btn-back').addEventListener('click', function () { goBack(); });

  /* ================= لوحة المفاتيح ================= */
  document.addEventListener('keydown', function (ev) {
    // Escape يخرج من ملء الشاشة صراحةً (بعض المتصفحات لا تفعله تلقائياً)
    if (ev.key === 'Escape' && document.fullscreenElement) {
      document.exitFullscreen().catch(function () {});
      return;
    }
    var tag = (ev.target && ev.target.tagName) || '';
    var typing = tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';
    if ((ev.ctrlKey || ev.metaKey) && (ev.key === 'k' || ev.key === 'K' || ev.key === 'f' || ev.key === 'F')) {
      ev.preventDefault(); openSide(); setTimeout(function(){ $('side-search').focus(); }, 350); return;
    }
    if (typing) { if (ev.key === 'Escape') ev.target.blur(); return; }
    var rows = displayedRows;
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault();
      if (!rows.length) return;
      focusedIdx = ev.key === 'ArrowDown'
        ? Math.min(rows.length - 1, focusedIdx + 1)
        : Math.max(0, focusedIdx - 1);
      renderList();
      var els = document.querySelectorAll('.ch-row, .pkg-row');
      if (els[focusedIdx]) els[focusedIdx].scrollIntoView({ block: 'nearest' });
    } else if (ev.key === 'Enter') {
      if (focusedIdx >= 0 && rows[focusedIdx]) activateRow(rows[focusedIdx]);
      else if (rows[0]) activateRow(rows[0]);
    } else if (ev.key === ' ') {
      ev.preventDefault();
      togglePlay();
    } else if (ev.key === 'f' || ev.key === 'F') { toggleFs(); }
    else if (ev.key === 'm' || ev.key === 'M') { toggleMute(); }
    else if (ev.code === 'KeyA' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) { toggleAOverlay(); }
    else if (ev.key === 'n' || ev.key === 'N') { stepChannel(1); }
    else if (ev.key === 'p' || ev.key === 'P') { stepChannel(-1); }
    else if (ev.key === 'ArrowRight') { setVolume(Math.round(video.volume * 100) + 5); }
    else if (ev.key === 'ArrowLeft') { setVolume(Math.round(video.volume * 100) - 5); }
  });

  /* ================= بدء التشغيل ================= */
  applyI18n();
  updateMuteBtn();
  updateSubButton();
  if (new URLSearchParams(location.search).get('updated') === '1') {
    setTimeout(function () { toast(t('toast_updated'), 4000); }, 600);
  }
  if (account) {
    showOnly('app');
    loadChannels();
  } else if (accounts.length) {
    showAccountScreen();
  } else if (false) {
    showOnly('app');
    loadChannels();
  }
  /*jnoud-auto-recover-107*/ if (!accounts.length && window.jnoud && jnoud.recoverAccounts) { jnoud.recoverAccounts().then(function(found){ if(found&&found.length){ accounts=found; lsSet(K.accounts,accounts); if(!account) showAccountScreen(); } }).catch(function(){}); }
  // غير ذلك: شاشة الدخول ظاهرة افتراضياً
})();
