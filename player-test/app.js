// مشغّل جنود الخفاء — منطق التطبيق كاملاً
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
      f_m3u_url: 'رابط القائمة', btn_load_list: 'تحميل القائمة', or_file: 'أو اختر ملفاً من جهازك',
      choose_file: 'اختيار ملف M3U',
      login_note: 'بياناتك تبقى على جهازك فقط ولا تُرسل لأي خادم خارجي.',
      login_note2: 'لا تتبع ولا إعلانات ولا جمع بيانات.',
      app_title: 'مشغّل جنود الخفاء للكمبيوتر', app_sub: 'تصور واجهة خفيفة وسريعة',
      search_ph: 'بحث في القنوات...', account: 'حسابي', settings: 'الإعدادات',
      no_channel: 'القناة المختارة', empty_epg: 'اختر قناة من القائمة لبدء المشاهدة',
      epg_none: 'لا يوجد برنامج حالي', play: 'تشغيل', pause: 'إيقاف مؤقت',
      prev: 'السابق', next: 'التالي', sound: 'الصوت', mute: 'كتم', fullscreen: 'ملء الشاشة',
      card_search: 'بحث فوري', card_search_s: 'بالاسم أو الرقم',
      card_epg: 'دليل البرامج', card_epg_s: 'الآن والتالي',
      card_fav: 'المفضلة', card_fav_s: 'وصول فوري',
      card_settings: 'الإعدادات', card_settings_s: 'جودة وخط ولغة',
      kbd_hint: 'لوحة المفاتيح: ↑ ↓ للتنقل • Enter للتشغيل • مسافة إيقاف/تشغيل • F ملء الشاشة • M كتم • N / P القناة التالية/السابقة',
      channels: 'القنوات', all: 'الكل',
      s_quality: 'جودة التشغيل', q_auto: 'تلقائي',
      s_font: 'حجم الخط', font_small: 'صغير', font_medium: 'متوسط', font_large: 'كبير',
      s_lang: 'لغة الواجهة', s_account: 'الحساب الحالي', logout: 'تغيير الحساب',
      s_data: 'البيانات المحلية', clear_data: 'مسح البيانات المحلية', close: 'إغلاق',
      epg_title: 'دليل البرامج', epg_now: 'الآن', epg_next: 'التالى',
      epg_unavailable: 'لا يوجد دليل برامج متاح لهذه القناة.',
      err_connect: 'تعذّر الاتصال — تحقّق من البيانات وحاول مجدداً.',
      err_no_channels: 'لم يتم العثور على قنوات في هذه القائمة.',
      err_play: 'تعذّر تشغيل هذه القناة.',
      err_m3u: 'تعذّر تحميل القائمة — تحقّق من الرابط أو الملف.',
      toast_saved: 'تم الحفظ', toast_cleared: 'تم مسح البيانات المحلية.',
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
      f_m3u_url: 'Playlist URL', btn_load_list: 'Load playlist', or_file: 'Or pick a file from your device',
      choose_file: 'Choose M3U file',
      login_note: 'Your data stays on your device only and is never sent to any outside server.',
      login_note2: 'No tracking, no ads, no usage data.',
      app_title: 'Jnoud Al Khafa Player for PC', app_sub: 'Light and fast interface',
      search_ph: 'Search channels...', account: 'Account', settings: 'Settings',
      no_channel: 'Selected channel', empty_epg: 'Pick a channel from the list to start watching',
      epg_none: 'No current program', play: 'Play', pause: 'Pause',
      prev: 'Previous', next: 'Next', sound: 'Sound', mute: 'Muted', fullscreen: 'Fullscreen',
      card_search: 'Instant search', card_search_s: 'By name or number',
      card_epg: 'Program guide', card_epg_s: 'Now and next',
      card_fav: 'Favourites', card_fav_s: 'Quick access',
      card_settings: 'Settings', card_settings_s: 'Quality, font, language',
      kbd_hint: 'Keyboard: ↑ ↓ navigate • Enter play • Space pause • F fullscreen • M mute • N / P next/previous channel',
      channels: 'Channels', all: 'All',
      s_quality: 'Playback quality', q_auto: 'Auto',
      s_font: 'Font size', font_small: 'Small', font_medium: 'Medium', font_large: 'Large',
      s_lang: 'Interface language', s_account: 'Current account', logout: 'Change account',
      s_data: 'Local data', clear_data: 'Clear local data', close: 'Close',
      epg_title: 'Program guide', epg_now: 'Now', epg_next: 'Next',
      epg_unavailable: 'No program guide available for this channel.',
      err_connect: 'Could not connect — check your details and try again.',
      err_no_channels: 'No channels found in this list.',
      err_play: 'Could not play this channel.',
      err_m3u: 'Could not load the playlist — check the link or file.',
      toast_saved: 'Saved', toast_cleared: 'Local data cleared.',
      toast_fav_add: 'Added to favourites', toast_fav_del: 'Removed from favourites',
      toast_loading: 'Loading channels...', toast_playing: 'Playing...',
      confirm_clear: 'This clears all local data (account, favourites, settings). Continue?',
      program_now: 'Current program', program_next: 'Next program',
      no_results: 'No matching results.', fav_empty: 'No favourites yet — tap the star next to any channel.'
    }
  };

  /* ================= التخزين ================= */
  var K = { acc: 'jnoud_account', fav: 'jnoud_favs', last: 'jnoud_last', vol: 'jnoud_vol', set: 'jnoud_settings' };
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }

  var settings = Object.assign({ quality: 'auto', font: 'medium', lang: 'ar' }, lsGet(K.set, {}));
  var favorites = new Set(lsGet(K.fav, []));
  var account = lsGet(K.acc, null);

  var t = function (key) { return (I18N[settings.lang] || I18N.ar)[key] || key; };
  var $ = function (id) { return document.getElementById(id); };

  /* ================= الحالة ================= */
  var channels = [];        // {id,num,name,cat,url,icon,epgId}
  var categories = [];      // [{id,name}]
  var activeCat = 'all';
  var favOnly = false;
  var query = '';
  var current = null;       // القناة المشغلة حالياً
  var focusedIdx = -1;
  var hls = null, mpegtsPlayer = null;
  var epgTimer = null;

  /* ================= أدوات ================= */
  var toastTimer = null;
  function toast(msg) {
    var el = $('toast'); el.textContent = msg; el.style.display = 'block';
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.style.display = 'none'; }, 2600);
  }
  function fmtTime(epochSec) {
    var d = new Date(epochSec * 1000);
    var h = d.getHours(), m = d.getMinutes();
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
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
    renderCats(); renderList(); updateEpgBar(null);
  }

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

  function startApp() {
    $('login-screen').style.display = 'none';
    $('app').classList.add('ready');
    loadChannels();
  }

  $('btn-login').addEventListener('click', function () {
    var server = $('in-server').value.trim().replace(/\/+$/, '');
    var user = $('in-user').value.trim();
    var pass = $('in-pass').value;
    if (!server || !user || !pass) { showLoginError(); return; }
    if (!/^https?:\/\//i.test(server)) server = 'http://' + server;
    hideLoginError();
    account = { type: 'xtream', server: server, username: user, password: pass };
    lsSet(K.acc, account);
    toast(t('toast_loading'));
    startApp();
  });

  $('btn-m3u').addEventListener('click', function () {
    var url = $('in-m3u').value.trim();
    if (!url) { $('login-error').textContent = t('err_m3u'); $('login-error').style.display = 'block'; return; }
    hideLoginError();
    account = { type: 'm3u', url: url };
    lsSet(K.acc, account);
    startApp();
  });

  $('in-m3u-file').addEventListener('change', function (ev) {
    var f = ev.target.files && ev.target.files[0];
    if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      account = { type: 'm3u', text: String(rd.result || '') };
      lsSet(K.acc, { type: 'm3u', text: account.text });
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
    } else if (account.text) {
      p = Promise.resolve(parseM3U(account.text));
    } else {
      p = fetch(account.url).then(function (r) { if (!r.ok) throw new Error('http'); return r.text(); })
        .then(parseM3U);
    }
    p.then(function () {
      if (!channels.length) { toast(t('err_no_channels')); return; }
      channels.sort(function (a, b) { return a.num - b.num; });
      renderCats(); renderList();
      var lastId = lsGet(K.last, null);
      var last = lastId ? channels.find(function (c) { return c.id === lastId; }) : null;
      if (last) playChannel(last, true);
    }).catch(function () {
      toast(t('err_connect'));
      account = null; lsDel(K.acc);
      $('login-screen').style.display = 'flex';
      $('app').classList.remove('ready');
      showLoginError();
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

  /* ================= العرض: الفئات والقائمة ================= */
  function visibleChannels() {
    return channels.filter(function (c) {
      if (favOnly && !favorites.has(c.id)) return false;
      if (activeCat !== 'all' && c.cat !== activeCat) return false;
      if (query) {
        var q = query.toLowerCase();
        if (c.name.toLowerCase().indexOf(q) === -1 && String(c.num).indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function renderCats() {
    var box = $('cats'); box.innerHTML = '';
    var all = document.createElement('button');
    all.className = 'cat' + (activeCat === 'all' ? ' active' : '');
    all.textContent = t('all');
    all.addEventListener('click', function () { clearFavFilter(); activeCat = 'all'; renderCats(); renderList(); });
    box.appendChild(all);
    categories.slice(0, 14).forEach(function (cat) {
      var b = document.createElement('button');
      b.className = 'cat' + (activeCat === cat.id ? ' active' : '');
      b.textContent = cat.name;
      b.addEventListener('click', function () { clearFavFilter(); activeCat = cat.id; renderCats(); renderList(); });
      box.appendChild(b);
    });
  }

  // اختيار أي فئة يلغي فلتر المفضلة حتى لا تظهر القائمة ناقصة بلا سبب واضح
  function clearFavFilter() {
    favOnly = false;
    $('card-fav').style.borderColor = '';
  }

  function renderList() {
    var box = $('ch-list'); box.innerHTML = '';
    var list = visibleChannels();
    if (!list.length) {
      var d = document.createElement('div');
      d.className = 'ch-empty';
      d.textContent = favOnly ? t('fav_empty') : t('no_results');
      box.appendChild(d); return;
    }
    list.forEach(function (c, i) {
      var row = document.createElement('button');
      row.className = 'ch-row' + (current && current.id === c.id ? ' active' : '') + (i === focusedIdx ? ' focused' : '');
      row.dataset.id = c.id;
      var star = document.createElement('span');
      star.className = 'ch-star' + (favorites.has(c.id) ? ' fav' : '');
      star.textContent = favorites.has(c.id) ? '★' : '☆';
      star.addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (favorites.has(c.id)) { favorites.delete(c.id); toast(t('toast_fav_del')); }
        else { favorites.add(c.id); toast(t('toast_fav_add')); }
        lsSet(K.fav, Array.from(favorites));
        renderList();
      });
      var num = document.createElement('span'); num.className = 'ch-num'; num.textContent = c.num;
      var nm = document.createElement('span'); nm.className = 'ch-name'; nm.textContent = c.name;
      row.appendChild(star); row.appendChild(num); row.appendChild(nm);
      row.addEventListener('click', function () { focusedIdx = i; playChannel(c); });
      row.addEventListener('dblclick', function () { playChannel(c); });
      box.appendChild(row);
    });
  }

  /* ================= المشغّل ================= */
  var video = $('video');
  function destroyPlayer() {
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

  function playChannel(ch, silent) {
    if (!ch) return;
    current = ch;
    lsSet(K.last, ch.id);
    destroyPlayer();
    $('video-empty').style.display = 'none';
    video.style.display = 'block';
    var url = ch.url;
    var vol = lsGet(K.vol, 80);
    video.volume = vol / 100; video.muted = vol === 0;
    $('vol').value = vol;
    updatePlayBtn();
    var onErr = function () { toast(t('err_play')); };
    if (/\.m3u8(\?|$)/i.test(url) && window.Hls && Hls.isSupported()) {
      hls = new Hls({ maxBufferLength: 30, liveSyncDurationCount: 3 });
      hls.loadSource(url);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, function () { applyQuality(); video.play().catch(function () {}); });
      hls.on(Hls.Events.ERROR, function (_e, data) { if (data && data.fatal) onErr(); });
    } else if (/\.ts(\?|$)/i.test(url) && window.mpegts && mpegts.getFeatureList().mseLivePlayback) {
      mpegtsPlayer = mpegts.createPlayer({ type: 'mse', isLive: true, url: url });
      mpegtsPlayer.attachMediaElement(video);
      mpegtsPlayer.load();
      mpegtsPlayer.play().catch(function () {});
    } else {
      video.src = url;
      video.play().catch(function () {});
      video.addEventListener('error', onErr, { once: true });
    }
    renderList();
    loadEpg(ch);
    if (!silent) toast(t('toast_playing'));
  }

  function updatePlayBtn() {
    var b = $('btn-play');
    b.textContent = video.paused ? t('play') : t('pause');
  }
  video.addEventListener('play', updatePlayBtn);
  video.addEventListener('pause', updatePlayBtn);
  $('btn-play').addEventListener('click', function () {
    if (!current) { var first = visibleChannels()[0]; if (first) playChannel(first); return; }
    if (video.paused) video.play().catch(function () {}); else video.pause();
  });
  $('btn-big-play').addEventListener('click', function () {
    var first = visibleChannels()[0]; if (first) playChannel(first);
  });

  function stepChannel(dir) {
    if (!channels.length) return;
    var list = visibleChannels().length ? visibleChannels() : channels;
    var idx = current ? list.findIndex(function (c) { return c.id === current.id; }) : -1;
    idx = (idx + dir + list.length) % list.length;
    playChannel(list[idx]);
  }
  $('btn-next').addEventListener('click', function () { stepChannel(1); });
  $('btn-prev').addEventListener('click', function () { stepChannel(-1); });

  /* الصوت */
  $('vol').addEventListener('input', function () {
    var v = Number($('vol').value);
    video.volume = v / 100; video.muted = v === 0;
    lsSet(K.vol, v); updateMuteBtn();
  });
  function updateMuteBtn() { $('btn-mute').textContent = video.muted || video.volume === 0 ? t('mute') : t('sound'); }
  $('btn-mute').addEventListener('click', function () {
    video.muted = !video.muted;
    if (!video.muted && video.volume === 0) { video.volume = 0.8; $('vol').value = 80; lsSet(K.vol, 80); }
    updateMuteBtn();
  });

  /* ملء الشاشة */
  function toggleFs() {
    var w = $('video-wrap');
    if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
    else w.requestFullscreen().catch(function () {});
  }
  $('btn-fs').addEventListener('click', toggleFs);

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
  $('search').addEventListener('input', function () {
    query = $('search').value.trim();
    focusedIdx = -1;
    renderList();
  });

  /* ================= البطاقات السفلية ================= */
  $('card-search').addEventListener('click', function () { $('search').focus(); });
  $('card-fav').addEventListener('click', function () {
    favOnly = !favOnly;
    $('card-fav').style.borderColor = favOnly ? 'var(--gold)' : '';
    renderList();
  });
  $('card-epg').addEventListener('click', openEpgModal);
  $('card-settings').addEventListener('click', function () { $('settings-modal').classList.add('open'); });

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
  $('btn-logout').addEventListener('click', function () {
    lsDel(K.acc); location.reload();
  });
  $('btn-clear').addEventListener('click', function () {
    if (!confirm(t('confirm_clear'))) return;
    Object.values(K).forEach(lsDel);
    toast(t('toast_cleared'));
    setTimeout(function () { location.reload(); }, 600);
  });
  $('btn-account').addEventListener('click', function () { $('settings-modal').classList.add('open'); });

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
      ev.preventDefault(); $('search').focus(); return;
    }
    if (typing) { if (ev.key === 'Escape') ev.target.blur(); return; }
    var list = visibleChannels();
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault();
      if (!list.length) return;
      focusedIdx = ev.key === 'ArrowDown'
        ? Math.min(list.length - 1, focusedIdx + 1)
        : Math.max(0, focusedIdx - 1);
      renderList();
      var rows = document.querySelectorAll('.ch-row');
      if (rows[focusedIdx]) rows[focusedIdx].scrollIntoView({ block: 'nearest' });
    } else if (ev.key === 'Enter') {
      if (focusedIdx >= 0 && list[focusedIdx]) playChannel(list[focusedIdx]);
      else if (list[0]) playChannel(list[0]);
    } else if (ev.key === ' ') {
      ev.preventDefault();
      if (!current) { if (list[0]) playChannel(list[0]); return; }
      if (video.paused) video.play().catch(function () {}); else video.pause();
    } else if (ev.key === 'f' || ev.key === 'F') { toggleFs(); }
    else if (ev.key === 'm' || ev.key === 'M') { $('btn-mute').click(); }
    else if (ev.key === 'n' || ev.key === 'N') { stepChannel(1); }
    else if (ev.key === 'p' || ev.key === 'P') { stepChannel(-1); }
    else if (ev.key === 'ArrowRight') { video.volume = Math.min(1, video.volume + 0.05); $('vol').value = Math.round(video.volume * 100); lsSet(K.vol, Math.round(video.volume * 100)); updateMuteBtn(); }
    else if (ev.key === 'ArrowLeft') { video.volume = Math.max(0, video.volume - 0.05); $('vol').value = Math.round(video.volume * 100); lsSet(K.vol, Math.round(video.volume * 100)); updateMuteBtn(); }
  });

  /* ================= بدء التشغيل ================= */
  applyI18n();
  updateMuteBtn();
  if (account) {
    $('login-screen').style.display = 'none';
    $('app').classList.add('ready');
    loadChannels();
  }
})();
