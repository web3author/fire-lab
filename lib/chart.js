/* ==========================================================================
   FIRE Lab kit — the SVG chart used across the suite. No dependencies.

     Viz.drawChart(svg, cfg)   cfg: { x, series[], xLabel, xTip, yFmt, tipFmt,
                                      refs[], markers[], height, log, yMin,
                                      ticks, padL, padT, tip, extraTip }
     series[]: { name, color, type: 'line'|'area'|'stack', values[], opacity,
                 dash, width, sq, endLabel, hideTip, fill }
     Viz.legend(node, series)

   Requires Kit (for css() and fmtShort()).
   ========================================================================== */
(function (root) {
  'use strict';

  var Kit = root.Kit;
  var css = Kit.css, fmtShort = Kit.fmtShort;

  var NS = 'http://www.w3.org/2000/svg';
  function el(t, a) { var e = document.createElementNS(NS, t); for (var k in a) if (a[k] != null) e.setAttribute(k, a[k]); return e; }

  function niceTicks(min, max, n) {
    if (max === min) { max = min + 1; }
    var span = max - min, step = Math.pow(10, Math.floor(Math.log10(span / n)));
    var err = (span / n) / step;
    if (err >= 7.5) step *= 10; else if (err >= 3.5) step *= 5; else if (err >= 1.5) step *= 2;
    var t = [], s = Math.ceil(min / step) * step;
    for (var v = s; v <= max + step * 0.001; v += step) t.push(+v.toFixed(10));
    return t;
  }

  function drawChart(svg, cfg) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var wrap = svg.parentNode;
    var W = Math.max(280, wrap.clientWidth || 320);
    var H = cfg.height || 240;
    var padL = cfg.padL || 54, padR = 14, padT = cfg.padT || 16, padB = 30;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('width', W); svg.setAttribute('height', H);
    var n = cfg.x.length; if (!n) return;
    var iw = W - padL - padR, ih = H - padT - padB;
    var step = n > 1 ? iw / (n - 1) : 0;
    var X = function (i) { return padL + i * step; };

    /* --- domain --- */
    var stacks = cfg.series.filter(function (s) { return s.type === 'stack'; });
    var others = cfg.series.filter(function (s) { return s.type !== 'stack'; });
    var lo = cfg.yMin != null ? cfg.yMin : 0, hi = -Infinity;
    for (var i = 0; i < n; i++) {
      var sum = 0; stacks.forEach(function (s) { sum += s.values[i] || 0; });
      if (sum > hi) hi = sum;
      others.forEach(function (s) { var v = s.values[i]; if (v != null && isFinite(v)) { if (v > hi) hi = v; if (cfg.yMin == null && v < lo) lo = v; } });
    }
    (cfg.refs || []).forEach(function (r) { if (isFinite(r.v) && r.v > hi) hi = r.v; });
    if (!isFinite(hi) || hi <= lo) hi = lo + 1;
    var ticks, top, Y;
    if (cfg.log) {
      var minPos = Infinity;
      cfg.series.forEach(function (s) { s.values.forEach(function (v) { if (v > 0 && v < minPos) minPos = v; }); });
      if (!isFinite(minPos)) minPos = 1;
      lo = Math.pow(10, Math.floor(Math.log10(minPos)));
      top = Math.pow(10, Math.ceil(Math.log10(hi)));
      ticks = [];
      for (var e10 = Math.log10(lo); e10 <= Math.log10(top) + 0.001; e10++) {
        [1, 3].forEach(function (mant) { var v = mant * Math.pow(10, e10); if (v >= lo && v <= top) ticks.push(v); });
      }
      if (ticks.length > 7) ticks = ticks.filter(function (t, i) { return i % 2 === 0; });
      var L0 = Math.log10(lo), L1 = Math.log10(top);
      Y = function (v) { var q = Math.log10(Math.max(lo, v || lo)); return padT + ih - ((q - L0) / (L1 - L0)) * ih; };
    } else {
      ticks = niceTicks(lo, hi, cfg.ticks || 4);
      top = Math.max(hi, ticks[ticks.length - 1]);
      Y = function (v) { return padT + ih - ((v - lo) / (top - lo)) * ih; };
    }

    var g = el('g');
    /* --- grid + y labels --- */
    ticks.forEach(function (t) {
      g.appendChild(el('line', { x1: padL, x2: W - padR, y1: Y(t), y2: Y(t), stroke: css('--grid'), 'stroke-width': 1 }));
      var lb = el('text', { x: padL - 7, y: Y(t) + 3.5, 'text-anchor': 'end', fill: css('--ink-3'), 'font-size': 10, 'font-family': 'var(--font)' });
      lb.textContent = (cfg.yFmt || fmtShort)(t); g.appendChild(lb);
    });
    g.appendChild(el('line', { x1: padL, x2: W - padR, y1: Y(lo), y2: Y(lo), stroke: css('--axis'), 'stroke-width': 1 }));

    /* --- x labels --- */
    var every = Math.max(1, Math.ceil(n / (W < 380 ? 4 : 6)));
    for (var j = 0; j < n; j += every) {
      var tx = el('text', { x: X(j), y: H - 10, 'text-anchor': j === 0 ? 'start' : 'middle', fill: css('--ink-3'), 'font-size': 10, 'font-family': 'var(--font)' });
      tx.textContent = cfg.xLabel(j); g.appendChild(tx);
    }

    /* --- stacked areas (2px surface gap between fills) --- */
    if (stacks.length) {
      var base = new Array(n).fill(0);
      stacks.forEach(function (s, si) {
        var dTop = [], dBot = [];
        for (var i2 = 0; i2 < n; i2++) {
          var b = base[i2], t2 = b + (s.values[i2] || 0);
          dTop.push(X(i2) + ',' + Y(t2)); dBot.push(X(i2) + ',' + Y(b));
          base[i2] = t2;
        }
        var p = el('path', { d: 'M' + dTop.join(' L') + ' L' + dBot.reverse().join(' L') + ' Z', fill: s.color, 'fill-opacity': s.opacity || 0.9, stroke: si > 0 ? css('--surface-1') : 'none', 'stroke-width': si > 0 ? 2 : 0 });
        g.appendChild(p);
      });
    }

    /* --- area fills + lines --- */
    others.forEach(function (s) {
      var pts = [], any = false;
      for (var i3 = 0; i3 < n; i3++) { var v = s.values[i3]; if (v == null || !isFinite(v)) continue; pts.push(X(i3) + ',' + Y(v)); any = true; }
      if (!any) return;
      if (s.type === 'area') {
        g.appendChild(el('path', { d: 'M' + pts.join(' L') + ' L' + X(n - 1) + ',' + Y(lo) + ' L' + X(0) + ',' + Y(lo) + ' Z', fill: s.fill || s.color, 'fill-opacity': s.opacity != null ? s.opacity : 0.16, stroke: 'none' }));
      }
      g.appendChild(el('polyline', {
        points: pts.join(' '), fill: 'none', stroke: s.color, 'stroke-width': s.width || 2,
        'stroke-linecap': 'round', 'stroke-linejoin': 'round',
        'stroke-dasharray': s.dash ? '5 4' : null
      }));
    });

    /* --- reference line --- */
    (cfg.refs || []).forEach(function (r) {
      g.appendChild(el('line', { x1: padL, x2: W - padR, y1: Y(r.v), y2: Y(r.v), stroke: r.color || css('--ink-3'), 'stroke-width': 1.5, 'stroke-dasharray': '4 4', opacity: .8 }));
      var t3 = el('text', { x: W - padR - 2, y: Y(r.v) - 5, 'text-anchor': 'end', fill: r.color || css('--ink-3'), 'font-size': 10, 'font-weight': 600, 'font-family': 'var(--font)' });
      t3.textContent = r.label; g.appendChild(t3);
    });

    /* --- milestone markers --- */
    (cfg.markers || []).forEach(function (mk, mi) {
      if (mk.i == null || mk.i < 0 || mk.i >= n) return;
      var x = X(mk.i);
      g.appendChild(el('line', { x1: x, x2: x, y1: padT, y2: padT + ih, stroke: mk.color || css('--ink-3'), 'stroke-width': 1, opacity: .55 }));
      var ly = padT + 9 + (mi % 2) * 15;
      var lab = el('text', { x: Math.min(x + 5, W - padR - 2), y: ly, 'text-anchor': x > W - 90 ? 'end' : 'start', fill: mk.color || css('--ink-2'), 'font-size': 10, 'font-weight': 700, 'font-family': 'var(--font)' });
      lab.textContent = mk.label; g.appendChild(lab);
      if (x > W - 90) lab.setAttribute('x', Math.max(padL + 2, x - 5));
      if (mk.dotV != null) g.appendChild(el('circle', { cx: x, cy: Y(mk.dotV), r: 4.5, fill: mk.color, stroke: css('--surface-1'), 'stroke-width': 2 }));
    });

    /* --- direct end labels --- */
    (cfg.series || []).forEach(function (s) {
      if (!s.endLabel) return;
      var v = s.values[n - 1]; if (v == null || !isFinite(v)) return;
      var t4 = el('text', { x: W - padR - 2, y: Math.max(padT + 10, Y(v) - 7), 'text-anchor': 'end', fill: s.color, 'font-size': 10.5, 'font-weight': 700, 'font-family': 'var(--font)' });
      t4.textContent = (cfg.yFmt || fmtShort)(v); g.appendChild(t4);
    });

    svg.appendChild(g);

    /* --- hover layer --- */
    var hov = el('g', { opacity: 0 });
    var cross = el('line', { y1: padT, y2: padT + ih, stroke: css('--ink-3'), 'stroke-width': 1 });
    hov.appendChild(cross);
    var dots = cfg.series.map(function (s) { var c = el('circle', { r: 4, fill: s.color, stroke: css('--surface-1'), 'stroke-width': 2 }); hov.appendChild(c); return c; });
    svg.appendChild(hov);
    var hit = el('rect', { x: 0, y: 0, width: W, height: H, fill: 'transparent' });
    svg.appendChild(hit);

    var tip = cfg.tip;
    function move(ev) {
      var r = svg.getBoundingClientRect();
      var px = (ev.clientX - r.left) * (W / r.width);
      var i4 = Math.round((px - padL) / (step || 1));
      i4 = Math.max(0, Math.min(n - 1, i4));
      hov.setAttribute('opacity', 1);
      cross.setAttribute('x1', X(i4)); cross.setAttribute('x2', X(i4));
      var stackBase = 0;
      cfg.series.forEach(function (s, si) {
        var v = s.values[i4], yv;
        if (s.type === 'stack') { stackBase += (v || 0); yv = stackBase; } else yv = v;
        if (yv == null || !isFinite(yv)) { dots[si].setAttribute('opacity', 0); return; }
        dots[si].setAttribute('opacity', 1);
        dots[si].setAttribute('cx', X(i4)); dots[si].setAttribute('cy', Y(yv));
      });
      if (tip) {
        var html = '<div class="th">' + cfg.xTip(i4) + '</div>';
        cfg.series.forEach(function (s) {
          if (s.hideTip) return;
          var v = s.values[i4];
          html += '<div class="tr"><i class="swatch" style="background:' + s.color + '"></i>' + s.name + '<b>' + (v == null || !isFinite(v) ? '—' : (cfg.tipFmt || cfg.yFmt || fmtShort)(v)) + '</b></div>';
        });
        if (cfg.extraTip) html += cfg.extraTip(i4);
        tip.innerHTML = html; tip.classList.add('on');
        var tw = tip.offsetWidth, rx = X(i4) * (r.width / W);
        tip.style.left = Math.max(4, Math.min(r.width - tw - 4, rx - tw / 2)) + 'px';
        tip.style.top = '4px';
      }
    }
    function leave() { hov.setAttribute('opacity', 0); if (tip) tip.classList.remove('on'); }
    svg.addEventListener('pointermove', move);
    svg.addEventListener('pointerdown', move);
    svg.addEventListener('pointerleave', leave);
    svg.addEventListener('pointercancel', leave);
  }

  function legend(node, series) {
    node.innerHTML = series.map(function (s) {
      return '<span><i class="' + (s.sq ? 'sq' : '') + '" style="background:' + s.color + (s.dash ? ';color:' + s.color : '') + '"></i>' + s.name + '</span>';
    }).join('');
  }

  root.Viz = { el: el, niceTicks: niceTicks, drawChart: drawChart, legend: legend };
})(typeof window !== 'undefined' ? window : globalThis);
