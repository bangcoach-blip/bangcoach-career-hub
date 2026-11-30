/* 방코치 연습 도구 공통: 내 기록 저장·불러오기·처음부터 다시 하기, 목록 버튼 크게
   사용: <script src="/js/tool-kit.js" data-prefix="ins3:" data-name="인성면접"></script>
   data-prefix는 쉼표로 여러 개를 줄 수 있습니다(이 글자로 시작하는 저장값을 한 묶음으로 다룹니다). */
(function () {
  var me = document.currentScript;
  var PRE = String(me.dataset.prefix || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  var NAME = me.dataset.name || '연습';
  var LAST = '__bcbak:' + PRE[0];
  if (!PRE.length) return;

  function ls() { try { return window.localStorage; } catch (e) { return null; } }
  function mine(k) { return PRE.some(function (p) { return k.indexOf(p) === 0; }); }
  function keys() { var s = ls(), out = []; if (!s) return out; for (var i = 0; i < s.length; i++) { var k = s.key(i); if (k && mine(k)) out.push(k); } return out; }
  function stamp() { var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); }; return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '_' + p(d.getHours()) + p(d.getMinutes()); }
  function when(t) { if (!t) return '아직 없음'; var d = new Date(+t); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); }

  /* 브라우저가 공간이 부족할 때 기록을 지우지 않도록 요청 */
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}

  function backup(silent) {
    var s = ls(), data = {}; keys().forEach(function (k) { data[k] = s.getItem(k); });
    if (!Object.keys(data).length) { if (!silent) say('아직 저장된 기록이 없습니다'); return false; }
    var blob = new Blob([JSON.stringify({ kind: 'bangcoach-backup', tool: NAME, prefix: PRE, savedAt: new Date().toISOString(), data: data }, null, 1)], { type: 'application/json' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = '방코치_' + NAME + '_기록_' + stamp() + '.json';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    try { s.setItem(LAST, String(Date.now())); } catch (e) {}
    if (!silent) say('기록 파일을 내려받았습니다');
    return true;
  }

  function restore(file) {
    var r = new FileReader();
    r.onload = function () {
      try {
        var d = JSON.parse(r.result);
        if (d.kind !== 'bangcoach-backup' || !d.data) throw new Error('방코치 기록 파일이 아닙니다.');
        var ks = Object.keys(d.data).filter(mine);
        if (!ks.length) throw new Error((d.tool || '다른') + ' 도구의 기록 파일입니다. 해당 도구에서 불러오세요.');
        if (keys().length && !confirm('지금 이 브라우저에 있는 ' + NAME + ' 기록을 파일 내용으로 바꿉니다. 계속할까요?')) return;
        var s = ls(); keys().forEach(function (k) { s.removeItem(k); });
        ks.forEach(function (k) { s.setItem(k, d.data[k]); });
        location.hash = ''; location.reload();
      } catch (e) { alert('불러올 수 없습니다: ' + e.message); }
    };
    r.readAsText(file);
  }

  function reset() {
    if (!keys().length) { say('지울 기록이 없습니다'); return; }
    if (!confirm('처음부터 다시 시작할까요?\n\n지금까지 만든 질문과 답변이 이 브라우저에서 모두 지워집니다.\n지우기 전에 기록 파일을 자동으로 내려받아 두니, 나중에 ‘기록 불러오기’로 되살릴 수 있습니다.')) return;
    backup(true);
    setTimeout(function () { var s = ls(); keys().forEach(function (k) { s.removeItem(k); }); location.hash = ''; location.reload(); }, 600);
  }

  function say(m) {
    var t = document.getElementById('bcKitToast');
    if (!t) { t = document.createElement('div'); t.id = 'bcKitToast'; document.body.appendChild(t); }
    t.textContent = m; t.className = 'on'; clearTimeout(say.t); say.t = setTimeout(function () { t.className = ''; }, 2200);
  }

  var css = document.createElement('style');
  css.textContent =
    /* 목록으로 돌아가는 버튼을 눈에 띄게 */
    '.topbar>a[href="#"],.dock>a[href="#"],#toList{display:inline-flex!important;align-items:center;gap:6px;font-size:15px!important;font-weight:800!important;padding:9px 16px!important;border-radius:10px!important;background:#1c60ef!important;color:#fff!important;border:1px solid #1c60ef!important;text-decoration:none!important;line-height:1.2}' +
    '.topbar>a[href="#"]:hover,.dock>a[href="#"]:hover,#toList:hover{background:#174fc4!important}' +
    '#bcKit{position:fixed;left:14px;bottom:62px;z-index:45;font-family:inherit;display:flex;gap:8px}' +
    '#bcKit>button.rs{color:#dc2626;border-color:#fecaca}#bcKit>button.rs:hover{background:#fef2f2}' +
    '#bcKit>button{font:inherit;font-size:14px;font-weight:800;display:flex;align-items:center;gap:6px;padding:10px 15px;border-radius:999px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;box-shadow:0 8px 24px rgba(15,23,42,.14);cursor:pointer}' +
    '#bcKit .m{position:absolute;left:0;bottom:52px;width:270px;background:#fff;border:1px solid #e2e8f0;border-radius:14px;box-shadow:0 16px 40px rgba(15,23,42,.18);padding:10px}' +
    '#bcKit .m[hidden]{display:none}' +
    '#bcKit .m button{font:inherit;width:100%;text-align:left;display:block;padding:10px 12px;border:0;border-radius:10px;background:none;cursor:pointer;font-size:14px;font-weight:700;color:#0f172a}' +
    '#bcKit .m button small{display:block;font-size:12px;font-weight:500;color:#64748b;margin-top:2px}' +
    '#bcKit .m button:hover{background:#f1f5f9}' +
    '#bcKit .m button.r{color:#dc2626}' +
    '#bcKit .m p{margin:6px 12px 2px;font-size:12px;color:#64748b}' +
    '#bcKitToast{position:fixed;left:50%;bottom:80px;transform:translateX(-50%);background:#0f172a;color:#fff;padding:10px 16px;border-radius:10px;font-size:14px;opacity:0;pointer-events:none;transition:opacity .2s;z-index:60}' +
    '#bcKitToast.on{opacity:1}' +
    '#bcKitHost #bcKit{position:relative;left:auto;bottom:auto;top:auto;right:auto}#bcKitHost #bcKit>button{box-shadow:none;padding:8px 12px;font-size:13px}#bcKitHost #bcKit .m{bottom:auto;top:46px;left:auto;right:0}' +
    '@media print{#bcKit,#bcKitToast{display:none!important}}' +
    '@media(max-width:560px){#bcKit{left:auto;right:10px;top:10px;bottom:auto}#bcKit>button{padding:8px 12px;font-size:13px}#bcKit .m{left:auto;right:0;bottom:auto;top:46px;width:min(270px,calc(100vw - 20px))}.dock{bottom:60px!important;right:10px!important}}';
  document.head.appendChild(css);

  function mount() {
    var box = document.createElement('div'); box.id = 'bcKit'; place.box = box;
    box.innerHTML = '<button type="button" class="tg" aria-expanded="false">💾 내 기록 ▾</button><button type="button" class="rs" title="기록 파일을 자동으로 받은 뒤 모두 지우고 처음부터 시작합니다">↺ 처음부터 다시</button><div class="m" hidden>' +
      '<button type="button" data-k="save">기록 파일로 저장<small>지금까지 만든 내용을 파일로 남깁니다. 다른 컴퓨터에서도 이어 할 수 있습니다.</small></button>' +
      '<button type="button" data-k="load">기록 불러오기<small>저장해 둔 기록 파일을 열어 이어서 합니다.</small></button>' +
      '<button type="button" data-k="reset" class="r">처음부터 다시 하기<small>기록 파일을 자동으로 받은 뒤 모두 지웁니다.</small></button>' +
      '<p>마지막 파일 저장: <b data-k="last"></b></p><input type="file" accept=".json,application/json" hidden></div>';
    /* 왼쪽 메뉴가 있는 화면이면 메뉴 맨 아래에 넣는다 */
    var side = document.getElementById('side');
    if (side) {
      var foot = document.createElement('div'); foot.className = 'sb-foot';
      foot.appendChild(box);
      var slug = { '인성면접': 'insung', '경험면접': 'exp', '상황면접': 'sit', '1분자기소개': 'intro', 'PT면접': 'pt', '자기소개서': 'cover' }[NAME] || 'start';
      var gd = document.createElement('a'); gd.className = 'sb-link'; gd.href = '/tools/guide.html#' + slug; gd.target = '_blank'; gd.rel = 'noopener';
      gd.innerHTML = '<span>📘 사용 가이드 · 막혔을 때</span>'; foot.appendChild(gd);
      var back = document.querySelector('.bc-back'); if (back) foot.appendChild(back);
      side.appendChild(foot);
    } else if (!place()) document.body.appendChild(box);
    var tg = box.querySelector('.tg'), menu = box.querySelector('.m'), file = box.querySelector('input');
    function open(v) { menu.hidden = !v; tg.setAttribute('aria-expanded', String(v)); if (v) { var s = ls(); box.querySelector('[data-k=last]').textContent = when(s && s.getItem(LAST)); } }
    tg.onclick = function () { open(menu.hidden); };
    box.querySelector('.rs').onclick = function () { open(false); reset(); };
    document.addEventListener('click', function (e) { if (!box.contains(e.target)) open(false); });
    menu.onclick = function (e) {
      var b = e.target.closest('button[data-k]'); if (!b) return; open(false);
      if (b.dataset.k === 'save') backup(); else if (b.dataset.k === 'load') file.click(); else reset();
    };
    file.onchange = function () { if (file.files[0]) restore(file.files[0]); file.value = ''; };
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
  /* 페이지가 #bcKitHost 자리를 주면 그 안에 둔다 (다시 그려도 다시 옮김) */
  function place() { var host = document.getElementById('bcKitHost'), box = document.getElementById('bcKit') || place.box; if (!host || !box) return false; place.box = box; if (box.parentNode !== host) host.appendChild(box); return true; }
  window.BCKit = { backup: backup, reset: reset, place: place };
})();
