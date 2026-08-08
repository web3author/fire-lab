/* ==========================================================================
   FIRE Lab kit — the plumbing every tool in the suite shares.

     Kit.Store      localStorage that degrades to memory when blocked
     Kit.profile    the handoff contract: figures one tool computes, another reads
     Kit.fmt*       Indian-format money, percentages, words
     Kit.initShell  app bar, tool switcher, theme, install, reset, cards, segments
     Kit.toast      transient message

   Each tool keeps its own full state under its own key. The profile is only
   the small set of figures that are worth sharing across tools.
   ========================================================================== */
(function (root) {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------------- storage (degrades to memory if blocked) --------------- */
  var Store = (function () {
    var mem = {}, ok = false;
    try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); ok = true; } catch (e) {}
    return {
      ok: ok,
      get: function (k) { try { return ok ? localStorage.getItem(k) : mem[k]; } catch (e) { return mem[k]; } },
      set: function (k, v) { try { ok ? localStorage.setItem(k, v) : (mem[k] = v); } catch (e) { mem[k] = v; } },
      del: function (k) { try { ok ? localStorage.removeItem(k) : delete mem[k]; } catch (e) { delete mem[k]; } }
    };
  })();

  /* ---------------- the tools ---------------- */
  var ICON = {
    fire: '<path d="M12 48 L26 30 L38 38 L52 14" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    shield: '<path d="M32 7 L54 16 v17 c0 13-9.5 20.5-22 24.5 -12.5-4-22-11.5-22-24.5 V16z" fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>',
    roof: '<path d="M9 31 L32 12 L55 31 M16 27 v22 h32 V27" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>',
    paths: '<path d="M9 32 L25 32 M25 32 L52 11 M25 32 L52 32 M25 32 L52 53" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>',
    goals: '<circle cx="32" cy="32" r="21" fill="none" stroke="#fff" stroke-width="6"/><circle cx="32" cy="32" r="7.5" fill="#fff"/>',
    emi: '<path d="M13 11 v40 h40" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 20 C 32 24, 38 43, 52 46" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>',
    harvest: '<path d="M17 50 V38 M32 50 V29 M47 50 V17" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M10 24 H54" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
    slate: '<path d="M8 23 L32 13 L56 23 L32 33 Z" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><path d="M19 28 v13 c0 5 26 5 26 0 V28" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>'
  };
  var TOOLS = [
    { id: 'fire', href: './index.html', name: 'FIRE Lab', tag: 'Corpus, inflation, milestones', tone: '--s1', icon: ICON.fire },
    { id: 'shield', href: './shield.html', name: 'Shield', tag: 'Insurance & emergency fund', tone: '--s3', icon: ICON.shield },
    { id: 'roof', href: './roof.html', name: 'Roof', tag: 'Rent vs buy', tone: '--s2', icon: ICON.roof },
    { id: 'paths', href: './paths.html', name: 'Paths', tag: 'Monte Carlo & sequence risk', tone: '--s2', icon: ICON.paths },
    { id: 'goals', href: './goals.html', name: 'Goals', tag: 'Every goal competing for one SIP', tone: '--s3', icon: ICON.goals },
    { id: 'emi', href: './emi.html', name: 'Loan', tag: 'EMI, prepayment & refinance', tone: '--crit', icon: ICON.emi },
    { id: 'harvest', href: './harvest.html', name: 'Harvest', tag: 'Capital gains & tax-loss harvesting', tone: '--s1', icon: ICON.harvest },
    { id: 'slate', href: './slate.html', name: 'Slate', tag: 'Child education, stage by stage', tone: '--s2', icon: ICON.slate }
  ];
  function toolById(id) { for (var i = 0; i < TOOLS.length; i++) if (TOOLS[i].id === id) return TOOLS[i]; return TOOLS[0]; }

  /* ---------------- shared profile ----------------------------------------
     One tool computes a figure, another needs it. Rather than making the user
     type their age and expenses into every page, each tool patches what it
     knows here and reads what it needs. Never holds a tool's full state.
  -------------------------------------------------------------------------- */
  var PKEY = 'firelab.profile.v1';
  var profile = {
    get: function () {
      try { return JSON.parse(Store.get(PKEY) || '{}') || {}; } catch (e) { return {}; }
    },
    /* Only writes when something actually changed, so `from` stays meaningful. */
    patch: function (from, obj) {
      var cur = profile.get(), dirty = false;
      Object.keys(obj).forEach(function (k) {
        var v = obj[k];
        if (v == null || (typeof v === 'number' && !isFinite(v))) return;
        if (cur[k] !== v) { cur[k] = v; dirty = true; }
      });
      if (!dirty) return cur;
      cur.v = 1;
      cur.from = from;
      Store.set(PKEY, JSON.stringify(cur));
      return cur;
    },
    clear: function () { Store.del(PKEY); }
  };

  /* ---------------- formatting ---------------- */
  var inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
  function fmtFull(v) { return '₹' + inr.format(Math.round(v || 0)); }
  function fmtShort(v) {
    if (v == null || !isFinite(v)) return '—';
    var s = v < 0 ? '−' : '', a = Math.abs(v);
    if (a >= 1e7) return s + '₹' + (a / 1e7).toFixed(a >= 1e9 ? 0 : a >= 1e8 ? 1 : 2) + ' Cr';
    if (a >= 1e5) return s + '₹' + (a / 1e5).toFixed(a >= 1e6 ? 1 : 2) + ' L';
    if (a >= 1e3) return s + '₹' + (a / 1e3).toFixed(a >= 1e4 ? 0 : 1) + 'K';
    return s + '₹' + Math.round(a);
  }
  function fmtShortBare(v) { return fmtShort(v).replace('₹', ''); }
  function pct(v, d) { return (v * 100).toFixed(d === undefined ? 1 : d) + '%'; }
  function words(v) {
    var a = Math.abs(v);
    if (a >= 1e7) return (a / 1e7).toFixed(2) + ' crore';
    if (a >= 1e5) return (a / 1e5).toFixed(2) + ' lakh';
    return inr.format(Math.round(a));
  }
  function css(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }

  /* ---------------- theme (shared across pages, so the suite matches) ------ */
  var TKEY = 'firelab.theme';
  var theme = {
    apply: function () {
      var t = Store.get(TKEY);
      if (t) document.documentElement.dataset.theme = t;
    },
    /* Older builds kept the theme inside FIRE Lab's own blob. */
    adopt: function (t) { if (t && !Store.get(TKEY)) { Store.set(TKEY, t); document.documentElement.dataset.theme = t; } },
    cycle: function () {
      var cur = document.documentElement.dataset.theme || 'auto';
      var next = cur === 'auto' ? 'light' : cur === 'light' ? 'dark' : 'auto';
      document.documentElement.dataset.theme = next;
      Store.set(TKEY, next);
      return next;
    }
  };
  theme.apply();

  /* ---------------- toast ---------------- */
  var toastTimer = null;
  function toast(msg) {
    var t = $('#toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; t.id = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('on'); }, 1700);
  }

  /* ---------------- tool switcher ---------------- */
  function buildSwitcher(mount, currentId) {
    var cur = toolById(currentId);
    mount.className = 'switcher';
    mount.innerHTML =
      '<button class="switch-btn" id="kitToolBtn" aria-expanded="false" aria-haspopup="menu">' +
        '<span class="dot" style="width:22px;height:22px;border-radius:7px;background:var(' + cur.tone + ');display:grid;place-items:center;flex:none">' +
          '<svg viewBox="0 0 64 64" style="width:14px;height:14px">' + cur.icon + '</svg>' +
        '</span>' +
        '<span class="nm">' + cur.name + '</span>' +
        '<span class="cv">▼</span>' +
      '</button>' +
      '<div class="switch-menu" id="kitToolMenu" role="menu" hidden>' +
        '<div class="mt">Switch tool</div>' +
        TOOLS.map(function (t) {
          var here = t.id === currentId;
          return '<a class="switch-item" role="menuitem" href="' + t.href + '"' + (here ? ' aria-current="page"' : '') + '>' +
            '<span class="ic" style="background:var(' + t.tone + ')">' +
              '<svg viewBox="0 0 64 64">' + t.icon + '</svg>' +
            '</span>' +
            '<span class="tx"><span class="a">' + t.name + '</span><span class="b">' + t.tag + '</span></span>' +
            (here ? '<span class="tick">●</span>' : '') +
          '</a>';
        }).join('') +
        '<div class="switch-item soon"><span class="ic" style="background:var(--axis)">' +
          '<svg viewBox="0 0 64 64"><path d="M14 44h10V26H14zm13 0h10V14H27zm13 0h10V32H40z" fill="#fff"/></svg>' +
        '</span><span class="tx"><span class="a">More tools</span><span class="b">Cashflow, income tax, education</span></span>' +
        '</span><span class="tx"><span class="a">More tools</span><span class="b">Cashflow, taxes, goals</span></span>' +
        '</span><span class="tx"><span class="a">More tools</span><span class="b">Cashflow, Monte Carlo, withdrawals</span></span>' +
        '<span class="tick">soon</span></div>' +
      '</div>';

    var btn = $('#kitToolBtn', mount), menu = $('#kitToolMenu', mount);
    function close() { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
    function open() { menu.hidden = false; btn.setAttribute('aria-expanded', 'true'); }
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      menu.hidden ? open() : close();
    });
    document.addEventListener('click', function (e) { if (!mount.contains(e.target)) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  }

  /* ---------------- shell ------------------------------------------------
     Wires the furniture every page has: switcher, theme, install, reset,
     collapsible cards, segmented controls. Returns nothing — pages keep
     their own state and their own recompute.
  ------------------------------------------------------------------------ */
  function initShell(opts) {
    opts = opts || {};

    var mount = $('#toolSwitch');
    if (mount) buildSwitcher(mount, opts.tool);

    var themeBtn = $('#themeBtn');
    if (themeBtn) themeBtn.addEventListener('click', function () {
      var next = theme.cycle();
      toast('Theme: ' + next);
      if (opts.onTheme) setTimeout(opts.onTheme, 30);
    });

    var resetBtn = $('#resetBtn');
    if (resetBtn && opts.resetKey) resetBtn.addEventListener('click', function () {
      if (!confirm('Reset every input on this page back to the defaults?')) return;
      Store.del(opts.resetKey);
      location.reload();
    });

    /* install */
    var deferred = null, installBtn = $('#installBtn');
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault(); deferred = e; if (installBtn) installBtn.hidden = false;
    });
    if (installBtn) installBtn.addEventListener('click', function () {
      if (!deferred) return;
      deferred.prompt(); deferred = null; installBtn.hidden = true;
    });

    /* collapsible cards */
    $$('[data-sect] .card-h').forEach(function (h) {
      h.addEventListener('click', function () { h.parentNode.classList.toggle('open'); });
    });

    /* segmented controls */
    $$('[data-seg]').forEach(function (g) {
      g.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        $$('button', g).forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
        if (opts.onChange) opts.onChange();
      });
    });

    /* bottom tabs */
    $$('.tabbar button').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('.tabbar button').forEach(function (x) { x.setAttribute('aria-selected', x === b); });
        $$('.tabpage').forEach(function (p) { p.classList.remove('on'); });
        var pg = $('#pg-' + b.dataset.tab);
        if (pg) pg.classList.add('on');
        window.scrollTo(0, 0);
        if (opts.onTab) opts.onTab(b.dataset.tab);
      });
    });

    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
      window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () {}); });
    }

    if (!Store.ok) setTimeout(function () { toast('Storage blocked here — inputs kept for this session only'); }, 900);
  }

  root.Kit = {
    $: $, $$: $$,
    Store: Store, profile: profile, theme: theme,
    inr: inr, fmtFull: fmtFull, fmtShort: fmtShort, fmtShortBare: fmtShortBare, pct: pct, words: words, css: css,
    toast: toast, initShell: initShell, TOOLS: TOOLS, ICON: ICON
  };
})(typeof window !== 'undefined' ? window : globalThis);
