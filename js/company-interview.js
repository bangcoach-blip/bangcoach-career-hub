/* 기업별 면접 정보: 노션 '기업면접' 페이지를 읽어 면접 솔루션마다
   기업의 면접 전형·이 유형의 기출질문·준비 전략·전략 파일을 보여 주고, 프롬프트에 붙인다.
   노션 형식
   - 첫머리(첫 제목 위): 글머리 목록 '**면접전형**: 1차 실무(PT·토론) → 2차 임원(인성)', '**기준연도**: 2026 하' 등, 전략 파일(PDF 등)
   - 제목(H2/H3) = 면접 유형: 인성면접 / 경험면접 / 역량면접 / 상황면접 / PT면접 / 토론면접 / 1분 자기소개 / 공통 전략
   - 제목 아래 글머리 목록 = 기출질문, 문단·콜아웃 = 준비 전략, 파일 블록 = 전략 파일, 코드 블록 = AI에 같이 줄 지침 */
(function () {
  'use strict';
  var PAGE = (location.pathname.match(/([a-z-]+?)(?:\.html)?$/) || [])[1] || '';
  var MAP = {
    'self-intro': { name: '1분 자기소개', keys: ['1분', '자기소개'] },
    'personality-interview': { name: '인성면접', keys: ['인성'] },
    'experience-interview': { name: '경험·역량면접', keys: ['경험', '역량'] },
    'situational-interview': { name: '상황면접', keys: ['상황'] },
    'pt-interview': { name: 'PT면접', keys: ['pt', '발표', '프레젠테이션'] },
    'discussion-interview': { name: '토론·토의면접', keys: ['토론', '토의'] }
  };
  var LINK = { '인성': 'personality-interview', '경험': 'experience-interview', '역량': 'experience-interview', '상황': 'situational-interview', 'pt': 'pt-interview', '발표': 'pt-interview', '토론': 'discussion-interview', '토의': 'discussion-interview', '1분': 'self-intro', '자기소개': 'self-intro' };
  var ME = MAP[PAGE]; if (!ME) return;
  var CUR = 'bc:iv:cur', ON = 'bc:iv:on';
  var LIST = null, DET = {}, ERR = '';

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(s) { return String(s || '').toLowerCase().replace(/[\s()㈜·\-_.]/g, ''); }
  function hit(title, keys) { var t = norm(title); return keys.some(function (k) { return t.indexOf(norm(k)) >= 0; }); }

  /* 노션 페이지 → 면접 정보 */
  function parse(d) {
    var box = document.createElement('div'); box.innerHTML = d.intro || '';
    var rows = [].slice.call(box.querySelectorAll('li')).map(function (li) { var t = li.textContent.replace(/\s+/g, ' ').trim(), m = t.match(/^([^:：]{1,14})[:：]\s*(.+)$/); return m ? [m[1].trim(), m[2].trim()] : null; }).filter(Boolean);
    var files = [].slice.call(box.querySelectorAll('a[href]')).filter(function (a) { return !/^#/.test(a.getAttribute('href')); }).map(function (a) { return { href: a.href, name: a.textContent.trim() || '전략 파일' }; });
    var secs = (d.sections || []).map(function (s) {
      var g = document.createElement('div'); g.innerHTML = s.guide || '';
      var qs = [].slice.call(g.querySelectorAll('li')).map(function (li) { return li.textContent.replace(/\s+/g, ' ').trim(); }).filter(Boolean);
      var fl = [].slice.call(g.querySelectorAll('a[href]')).map(function (a) { return { href: a.href, name: a.textContent.trim() || '전략 파일' }; });
      [].slice.call(g.querySelectorAll('ul,ol')).forEach(function (x) { x.remove(); });
      return { title: String(s.title || '').trim(), qs: qs, tip: g.innerHTML.trim(), tipText: g.textContent.replace(/\s+/g, ' ').trim(), files: fl, prompt: s.prompt || '' };
    });
    return { rows: rows, files: files, secs: secs };
  }
  function mine(info) { return info.secs.filter(function (s) { return hit(s.title, ME.keys); }); }
  function common(info) { return info.secs.filter(function (s) { return hit(s.title, ['공통', '전략', '총평']) && !hit(s.title, ME.keys); }); }

  function loadList() {
    if (LIST) return Promise.resolve(LIST);
    return fetch('/api/items?type=' + encodeURIComponent('기업면접'), { cache: 'no-store' }).then(function (r) { return r.json(); })
      .then(function (j) { LIST = (j.items || []); return LIST; })
      .catch(function () { LIST = []; ERR = '기업 면접 정보를 불러오지 못했습니다.'; return LIST; });
  }
  function loadDet(id) {
    if (DET[id]) return Promise.resolve(DET[id]);
    return fetch('/api/items?id=' + encodeURIComponent(id) + '&sections=1').then(function (r) {
      if (r.status === 403) throw new Error('locked'); if (!r.ok) throw new Error('load'); return r.json();
    }).then(function (d) { DET[id] = parse(d); return DET[id]; });
  }
  /* 자소서에서 고른 기업과 이름이 맞으면 그 기업을 먼저 고른다 */
  function pickDefault() {
    var id = get(CUR); if (id && LIST.some(function (c) { return c.id === id; })) return id;
    var name = '';
    try { var s = window.BCDocs && BCDocs.state(); name = s && s.pick ? s.pick.company : ''; } catch (e) {}
    var m = name && LIST.filter(function (c) { var a = norm(c.title), b = norm(name); return a && b && (a.indexOf(b) >= 0 || b.indexOf(a) >= 0); })[0];
    return m ? m.id : '';
  }

  var CSS = '.bci{margin:16px 0 0;padding:18px 20px;border:1.5px solid #e6e6e6;border-radius:14px;background:#fff;font-size:14px;color:#111}' +
    '.bci h3{margin:0 0 4px;font-size:16px}.bci p.s{margin:0 0 12px;color:#555;font-size:13px}.bci select{padding:8px 10px;border:1px solid #ddd;border-radius:8px;font:inherit;max-width:100%}' +
    '.bci .row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.bci label{display:flex;gap:6px;align-items:center;font-weight:700;cursor:pointer}' +
    '.bci .flow{margin:12px 0 0;padding:10px 12px;background:#f7f7f7;border-radius:10px}.bci .flow span{display:inline-block;min-width:70px;color:#c41a1f;font-weight:700}' +
    '.bci h4{margin:14px 0 6px;font-size:14px}.bci ol{margin:0;padding-left:20px}.bci ol li{padding:3px 0}' +
    '.bci details{margin-top:10px}.bci summary{cursor:pointer;font-weight:700;color:#c41a1f}.bci .tip{margin-top:6px;color:#333;line-height:1.7}' +
    '.bci .files{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.bci .files a{padding:6px 12px;border:1px solid #f0c4c5;border-radius:99px;color:#c41a1f;text-decoration:none;font-weight:700;font-size:13px}' +
    '.bci .other{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}.bci .other a{padding:5px 11px;border-radius:99px;background:#f5f5f5;color:#111;text-decoration:none;font-size:12.5px;font-weight:700}.bci .other a:hover{background:#fcefef;color:#c41a1f}' +
    '.bci .empty{color:#777}';

  function body(info, c) {
    var my = mine(info), cm = common(info), qs = [];
    my.forEach(function (s) { qs = qs.concat(s.qs); });
    var flow = info.rows.filter(function (r) { return /전형|단계|면접|방식|연도|시간|인원/.test(r[0]); });
    var files = info.files.slice(); my.concat(cm).forEach(function (s) { files = files.concat(s.files); });
    var tips = my.concat(cm).filter(function (s) { return s.tipText; });
    var others = info.secs.filter(function (s) { return !hit(s.title, ME.keys) && s.qs.length; }).map(function (s) {
      var k = Object.keys(LINK).filter(function (x) { return hit(s.title, [x]); })[0]; return k ? '<a href="/tools/' + LINK[k] + '.html">' + esc(s.title) + ' ' + s.qs.length + '개 →</a>' : '';
    }).filter(Boolean);
    return (flow.length ? '<div class="flow">' + flow.map(function (r) { return '<div><span>' + esc(r[0]) + '</span>' + esc(r[1]) + '</div>'; }).join('') + '</div>' : '') +
      '<h4>' + esc(ME.name) + ' 기출질문 ' + qs.length + '개</h4>' +
      (qs.length ? '<ol>' + qs.map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ol>' : '<p class="empty">이 기업은 ' + esc(ME.name) + ' 기출질문이 아직 없습니다.</p>') +
      (tips.length ? '<details><summary>' + esc(c.title) + ' 면접 준비 전략</summary>' + tips.map(function (s) { return '<div class="tip"><b>' + esc(s.title) + '</b>' + s.tip + '</div>'; }).join('') + '</details>' : '') +
      (files.length ? '<div class="files">' + files.map(function (f) { return '<a href="' + esc(f.href) + '" target="_blank" rel="noopener">📄 ' + esc(f.name) + '</a>'; }).join('') + '</div>' : '') +
      (others.length ? '<div class="other">' + others.join('') + '</div>' : '');
  }
  function card(id, inner) {
    var on = get(ON) !== '0';
    return '<div class="bci" data-bci-card><h3>기업별 면접 정보</h3>' +
      '<p class="s">지원 기업을 고르면 면접 전형, ' + esc(ME.name) + ' 기출질문, 준비 전략을 보여 주고 프롬프트에 같이 붙입니다.</p>' +
      '<div class="row"><select data-bci="cur" aria-label="면접 볼 기업"><option value="">기업 선택 (' + LIST.length + '곳)</option>' +
      LIST.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === id ? ' selected' : '') + '>' + esc(c.title + (c.category ? ' · ' + c.category : '')) + '</option>'; }).join('') + '</select>' +
      (id ? '<label><input type="checkbox" data-bci="on"' + (on ? ' checked' : '') + '> 프롬프트에 기출질문·전략 붙이기</label>' : '') + '</div>' +
      '<div data-bci-body>' + (inner || '') + '</div></div>';
  }
  function draw() {
    var app = document.getElementById('app'); if (!app || !LIST) return;
    var acts = window.BCDocs && BCDocs.promptRow ? BCDocs.promptRow(app) : app.querySelector('.acts'); if (!acts || app.querySelector('[data-bci-card]')) return;
    if (!LIST.length) return; // 등록된 기업이 없으면 카드를 띄우지 않음
    var anchor = app.querySelector('[data-bcd-card]') || acts;
    var id = pickDefault();
    anchor.insertAdjacentHTML('afterend', card(id, id ? '<p class="empty">불러오는 중…</p>' : ''));
    if (id) fill(id);
  }
  function fill(id) {
    var c = LIST.filter(function (x) { return x.id === id; })[0], b = document.querySelector('[data-bci-body]'); if (!c || !b) return;
    loadDet(id).then(function (info) { var bb = document.querySelector('[data-bci-body]'); if (bb) bb.innerHTML = body(info, c); })
      .catch(function (e) { var bb = document.querySelector('[data-bci-body]'); if (bb) bb.innerHTML = '<p class="empty">' + (e.message === 'locked' ? '코드가 필요한 자료입니다. 사이트에서 코드를 입력한 뒤 다시 열어 주세요.' : '면접 정보를 불러오지 못했습니다.') + '</p>'; });
  }
  function redraw() { var c = document.querySelector('[data-bci-card]'); if (c) c.remove(); draw(); }

  document.addEventListener('change', function (e) {
    var t = e.target, k = t && t.getAttribute && t.getAttribute('data-bci'); if (!k) return;
    if (k === 'cur') { set(CUR, t.value || null); redraw(); }
    else if (k === 'on') set(ON, t.checked ? '1' : '0');
  });

  /* 프롬프트에 붙일 글 */
  function extra() {
    var id = get(CUR) || (LIST && pickDefault()); if (!id || get(ON) === '0' || !DET[id]) return '';
    var c = (LIST || []).filter(function (x) { return x.id === id; })[0] || { title: '' }, info = DET[id], my = mine(info), cm = common(info);
    var out = ['', '', '────────', '[기업 면접 정보] ' + c.title + ' (방코치 기업별 면접 DB)'];
    var flow = info.rows.map(function (r) { return r[0] + ': ' + r[1]; }); if (flow.length) out.push(flow.join('\n'));
    var qs = []; my.forEach(function (s) { qs = qs.concat(s.qs); });
    if (qs.length) out.push('', '[' + ME.name + ' 기출질문] 아래 질문을 우선 포함해 질문을 구성하세요.', qs.map(function (q, i) { return (i + 1) + '. ' + q; }).join('\n'));
    var tips = my.concat(cm).map(function (s) { return s.tipText + (s.prompt ? '\n' + s.prompt : ''); }).filter(Boolean).join('\n');
    if (tips) out.push('', '[준비 전략] 답변과 평가에 이 기업 기준을 반영하세요.', tips.slice(0, 3000));
    return out.join('\n');
  }

  function boot() {
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    if (window.BCDocs && !BCDocs._ivWrapped) {
      var w = BCDocs.wrap; BCDocs.wrap = function (p) { return w(p) + extra(); }; BCDocs._ivWrapped = true;
    }
    loadList().then(function () {
      var id = pickDefault(); if (id) loadDet(id).catch(function () {});
      var app = document.getElementById('app'); if (!app) return;
      draw(); new MutationObserver(draw).observe(app, { childList: true, subtree: true });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.BCInterview = { parse: parse, extra: extra };
})();
