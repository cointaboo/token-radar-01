/* Token Radar dashboard — vanilla JS, offline, reads window.RADAR written by main.ts */
(function () {
  'use strict';
  var RADAR = window.RADAR || { rows: [] };
  var R = RADAR;
  var ROWS = (R.rows || []).slice();

  var $ = function (id) { return document.getElementById(id); };
  var state = { q: '', cat: '', chain: '', sort: 'implied', watch: false, sel: null };

  // ---------- 格式化 ----------
  function money(n) {
    if (n === null || n === undefined || !isFinite(n)) return '—';
    var a = Math.abs(n);
    if (a >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (a >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (a >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + Math.round(n);
  }
  function pct(n) {
    if (n === null || n === undefined || !isFinite(n)) return '—';
    return (n > 0 ? '+' : '') + n.toFixed(1) + '%';
  }
  function cls(n) {
    if (n === null || n === undefined) return 'flat';
    return n > 0.05 ? 'up' : n < -0.05 ? 'down' : 'flat';
  }
  function age(d) {
    if (d === null || d === undefined) return '—';
    if (d < 90) return d + 'd';
    if (d < 730) return Math.round(d / 30) + 'mo';
    return (d / 365).toFixed(1) + 'y';
  }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // ---------- 头部统计 ----------
  function renderStats() {
    var maxImp = ROWS.reduce(function (m, r) { return Math.max(m, r.implied_value_usd || 0); }, 0);
    var cats = {};
    ROWS.forEach(function (r) { var k = r.category || 'Uncategorized'; cats[k] = (cats[k] || 0) + 1; });
    var topCat = Object.keys(cats).sort(function (a, b) { return cats[b] - cats[a]; })[0] || '—';
    var items = [
      ['Watchlist', R.watchlist_size || 0],
      ['Ranked', ROWS.length],
      ['Top implied', money(maxImp)],
      ['Biggest group', topCat],
      ['As of', R.as_of || '—']
    ];
    $('stats').innerHTML = items.map(function (it) {
      return '<div><dt>' + esc(it[0]) + '</dt><dd>' + esc(it[1]) + '</dd></div>';
    }).join('');
    $('subline').textContent = (R.board_size || ROWS.length) + ' pre-token protocols · ' +
      (R.watchlist_size || 0) + ' on the watchlist · data from DefiLlama, ' + (R.as_of || '');
    $('provenance').textContent = (R.source || '') + ' · model ' + (R.model_version || 'radar-1');
  }

  // ---------- 筛选 ----------
  function options() {
    var cats = {}, chains = {};
    ROWS.forEach(function (r) {
      if (r.category) cats[r.category] = 1;
      (r.chains || []).forEach(function (c) { chains[c] = 1; });
    });
    $('cat').innerHTML = '<option value="">All (' + Object.keys(cats).length + ')</option>' +
      Object.keys(cats).sort().map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('');
    $('chain').innerHTML = '<option value="">All</option>' +
      Object.keys(chains).sort().map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('');
  }

  function filtered() {
    var q = state.q.trim().toLowerCase();
    var out = ROWS.filter(function (r) {
      if (state.watch && r.rank > (R.watchlist_size || 0)) return false;
      if (state.cat && (r.category || '') !== state.cat) return false;
      if (state.chain && (r.chains || []).indexOf(state.chain) < 0) return false;
      if (q) {
        var hay = (r.name + ' ' + r.slug + ' ' + (r.category || '') + ' ' +
          (r.chains || []).join(' ')).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    var key = state.sort;
    out.sort(function (a, b) {
      if (key === 'rank') return a.rank - b.rank;
      if (key === 'tvl') return (b.tvl_usd || 0) - (a.tvl_usd || 0);
      if (key === 'growth') return (b.change_7d === null ? -1e9 : b.change_7d) - (a.change_7d === null ? -1e9 : a.change_7d);
      if (key === 'age') return (a.age_days === null ? 1e9 : a.age_days) - (b.age_days === null ? 1e9 : b.age_days);
      return (b.implied_value_usd || 0) - (a.implied_value_usd || 0);
    });
    return out;
  }

  // ---------- 涨跌榜 ----------
  function renderMovers() {
    var with7d = ROWS.filter(function (r) { return r.change_7d !== null && r.change_7d !== undefined; });
    var up = with7d.slice().sort(function (a, b) { return b.change_7d - a.change_7d; }).slice(0, 3);
    var down = with7d.slice().sort(function (a, b) { return a.change_7d - b.change_7d; }).slice(0, 3);
    function chip(r, cls) {
      return '<button class="mover ' + cls + '" data-slug="' + esc(r.slug) + '">' +
        '<span class="mv-name">' + esc(r.name) + '</span>' +
        '<span class="mv-pct">' + pct(r.change_7d) + '</span></button>';
    }
    $('movers').innerHTML =
      '<div class="mv-group"><span class="mv-label" title="' + with7d.length + ' of ' + ROWS.length +
        ' rows carry a 7d change">7d gainers · ' + with7d.length + '/' + ROWS.length + '</span>' +
        up.map(function (r) { return chip(r, 'up'); }).join('') + '</div>' +
      '<div class="mv-group"><span class="mv-label">7d losers</span>' + down.map(function (r) { return chip(r, 'down'); }).join('') + '</div>';
  }

  // ---------- 导出 ----------
  function exportCsv() {
    var rows = filtered();
    var head = ['rank', 'slug', 'name', 'category', 'chains', 'tvl_usd', 'change_7d', 'implied_value_usd', 'multiple', 'age_days'];
    var lines = [head.join(',')];
    rows.forEach(function (r) {
      var cells = [
        r.rank, r.slug, r.name, r.category || '', (r.chains || []).join('|'),
        r.tvl_usd, r.change_7d === null ? '' : r.change_7d.toString(),
        r.implied_value_usd, (r.model ? r.model.base_multiple : ''), r.age_days === null ? '' : r.age_days
      ].map(function (c) {
        var s = String(c);
        return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      });
      lines.push(cells.join(','));
    });
    var blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'token-radar-board.csv';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  // ---------- 表格 ----------
  function render() {
    var rows = filtered();
    var maxImp = rows.reduce(function (m, r) { return Math.max(m, r.implied_value_usd || 0); }, 0) || 1;
    $('rows').innerHTML = rows.map(function (r) {
      var chains = (r.chains || []).slice(0, 3).map(function (c) {
        return '<span class="chip">' + esc(c) + '</span>';
      }).join('');
      if ((r.chains || []).length > 3) {
        chains += '<span class="chip more">+' + ((r.chains || []).length - 3) + '</span>';
      }
      var w = Math.max(2, Math.round((r.implied_value_usd || 0) / maxImp * 100));
      return '<tr data-slug="' + esc(r.slug) + '"' + (state.sel === r.slug ? ' class="sel"' : '') + '>' +
        '<td class="num">' + r.rank + '</td>' +
        '<td class="name">' + esc(r.name) + '<span class="slug">' + esc(r.slug) + '</span></td>' +
        '<td><span class="pill">' + esc(r.category || '—') + '</span></td>' +
        '<td><div class="chips">' + chains + '</div></td>' +
        '<td class="num">' + money(r.tvl_usd) + '</td>' +
        '<td class="num ' + cls(r.change_7d) + '">' + pct(r.change_7d) + '</td>' +
        '<td class="num"><b>' + money(r.implied_value_usd) + '</b>' +
          '<span class="bar"><i style="width:' + w + '%"></i></span></td>' +
        '<td class="num">' + (r.model ? r.model.base_multiple.toFixed(3) : '—') + '</td>' +
        '<td class="num">' + age(r.age_days) + '</td>' +
      '</tr>';
    }).join('');
    $('empty').hidden = rows.length > 0;
    $('count').textContent = rows.length === ROWS.length
      ? 'Showing all ' + rows.length + ' rows'
      : 'Showing ' + rows.length + ' of ' + ROWS.length + ' rows';
  }

  // ---------- 详情 ----------
  function flags(r) {
    var out = [];
    if (r.change_7d !== null && r.change_7d <= -25) out.push(['bad', '7d drawdown ' + pct(r.change_7d)]);
    else if (r.change_7d !== null && r.change_7d >= 40) out.push(['warn', '7d spike ' + pct(r.change_7d)]);
    if (r.tvl_usd >= 1e9) out.push(['ok', 'over $1B TVL']);
    if ((r.chains || []).length >= 6) out.push(['ok', 'multi-chain ' + r.chains.length]);
    if (r.age_days !== null && r.age_days < 120) out.push(['warn', 'young: ' + age(r.age_days)]);
    if (r.rank <= (R.watchlist_size || 0)) out.push(['ok', 'on the watchlist']);
    return out;
  }

  function open(slug) {
    var r = null;
    for (var i = 0; i < ROWS.length; i++) if (ROWS[i].slug === slug) { r = ROWS[i]; break; }
    if (!r) return;
    state.sel = slug;
    render();

    var m = r.model || {};
    var steps = (r.farm_steps || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    var fl = flags(r).map(function (f) {
      return '<span class="flag ' + f[0] + '">' + esc(f[1]) + '</span>';
    }).join('');

    $('detailBody').innerHTML =
      '<h2>' + esc(r.name) + '</h2>' +
      '<p class="meta">' + esc(r.slug) + ' · rank ' + r.rank + ' · ' +
        esc(r.category || 'uncategorized') + (r.listed_at ? ' · listed ' + esc(r.listed_at) : '') + '</p>' +
      '<div class="flags">' + fl + '</div>' +
      '<dl class="kv">' +
        '<div><dt>TVL</dt><dd>' + money(r.tvl_usd) + '</dd></div>' +
        '<div><dt>Implied value</dt><dd>' + money(r.implied_value_usd) + '</dd></div>' +
        '<div><dt>7d change</dt><dd class="' + cls(r.change_7d) + '">' + pct(r.change_7d) + '</dd></div>' +
        '<div><dt>Age</dt><dd>' + age(r.age_days) + '</dd></div>' +
        '<div><dt>Chains</dt><dd style="font-size:12px">' + esc((r.chains || []).join(', ') || '—') + '</dd></div>' +
        '<div><dt>Implied / TVL</dt><dd>' +
          (r.tvl_usd ? (r.implied_value_usd / r.tvl_usd).toFixed(3) + '×' : '—') + '</dd></div>' +
      '</dl>' +
      '<h3>Why this number</h3>' +
      '<div class="math">' +
        money(r.tvl_usd) + ' TVL<br>' +
        '× <b>' + (m.base_multiple || 0).toFixed(3) + '</b> category multiple' +
          (m.base_multiple ? ' <span style="opacity:.7">(median mcap/TVL of peers, ×0.6 pre-token discount)</span>' : '') + '<br>' +
        '× <b>' + (m.growth_multiplier || 1).toFixed(3) + '</b> growth (' + pct(m.growth_pct || 0) + ' 7d)<br>' +
        '× <b>' + (m.maturity_multiplier || 1).toFixed(3) + '</b> maturity (' + age(r.age_days) + ')<br>' +
        '= <span class="res">' + money(r.implied_value_usd) + '</span>' +
      '</div>' +
      '<h3>How to farm it</h3>' +
      '<ol class="steps">' + steps + '</ol>';

    $('detail').hidden = false;
    $('closeDetail').focus();
  }

  function close() {
    state.sel = null;
    $('detail').hidden = true;
    render();
  }

  // ---------- 事件 ----------
  $('q').addEventListener('input', function (e) { state.q = e.target.value; render(); });
  $('cat').addEventListener('change', function (e) { state.cat = e.target.value; render(); });
  $('chain').addEventListener('change', function (e) { state.chain = e.target.value; render(); });
  $('sort').addEventListener('change', function (e) { state.sort = e.target.value; render(); });
  $('watch').addEventListener('change', function (e) { state.watch = e.target.checked; render(); });
  $('reset').addEventListener('click', function () {
    state = { q: '', cat: '', chain: '', sort: 'implied', watch: false, sel: null };
    $('q').value = ''; $('cat').value = ''; $('chain').value = ''; $('sort').value = 'implied'; $('watch').checked = false;
    $('detail').hidden = true;
    render();
  });
  $('rows').addEventListener('click', function (e) {
    var tr = e.target.closest('tr');
    if (tr && tr.getAttribute('data-slug')) open(tr.getAttribute('data-slug'));
  });
  $('closeDetail').addEventListener('click', close);
  $('export').addEventListener('click', exportCsv);
  $('movers').addEventListener('click', function (e) {
    var b = e.target.closest('.mover');
    if (b && b.getAttribute('data-slug')) open(b.getAttribute('data-slug'));
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') close();
    if (e.key === '/' && document.activeElement !== $('q')) { e.preventDefault(); $('q').focus(); }
    // 上下键在行间移动，回车打开详情
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      var trs = Array.prototype.slice.call(document.querySelectorAll('#rows tr'));
      if (!trs.length) return;
      e.preventDefault();
      var at = -1;
      for (var i = 0; i < trs.length; i++) if (trs[i].getAttribute('data-slug') === state.sel) at = i;
      var next = e.key === 'ArrowDown' ? Math.min(trs.length - 1, at + 1) : Math.max(0, at <= 0 ? 0 : at - 1);
      var slug = trs[next].getAttribute('data-slug');
      if (slug) open(slug);
      trs[next].scrollIntoView({ block: 'nearest' });
    }
  });

  // ---------- 启动 ----------
  options();
  renderStats();
  renderMovers();
  render();
  document.body.setAttribute('data-ready', '1');

  // ---------- 页脚注释 ----------
  // 记录 window.RADAR 里的模型版本与排名行数，追加到 <title> 后缀
  var FOOTER_MODEL = (RADAR.model_version || 'radar-1');
  var FOOTER_RANKED = ROWS.length;
  document.title = document.title.replace(/\s+·\s+model\s+\S+(\s+·\s+\d+\s+rows)?$/, '') +
    ' · model ' + FOOTER_MODEL + ' · ' + FOOTER_RANKED + ' rows';
  var prov = $('provenance');
  if (prov) prov.textContent += ' · ' + FOOTER_RANKED + ' ranked rows';

  // 供截图脚本直接定位到某一行
  window.__radar = {
    open: open,
    filter: function (cat, chain) {
      if (cat !== undefined) { state.cat = cat; $('cat').value = cat; }
      if (chain !== undefined) { state.chain = chain; $('chain').value = chain; }
      render();
    },
    state: function () { return state; }
  };
})();
