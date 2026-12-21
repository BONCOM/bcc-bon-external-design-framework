/* charts.js — draws accessible SVG charts from plain HTML tables.
   Part of boncom-design-framework. Code: MIT. No dependencies. Works from disk.

   HOW TO USE
   Write the data as a normal table inside a figure. The script draws the chart
   from the table and keeps the table as the accessible version ("Show data").

     <figure class="chart" data-chart="column" data-format="number">
       <figcaption>
         <span class="chart-title">Leads by month</span>
         <span class="chart-sub">Sample data · Jan–Jun 2026</span>
       </figcaption>
       <table>
         <thead><tr><th>Month</th><th>Paid</th><th>Organic</th></tr></thead>
         <tbody>
           <tr><th>Jan</th><td>1,204</td><td>860</td></tr>
           ...
         </tbody>
       </table>
     </figure>
     <script src="charts.js" defer></script>

   data-chart:   column | stacked-column | bar | stacked-bar | line | area | segmented
   data-format:  number (default) | percent | currency | compact
   data-currency: ISO code for currency (default USD)
   data-unit:    text after each value, e.g. "h" or " pts"
   data-height:  plot height in px for column/line/area (default 260)
   data-y-max:   fix the top of the value axis (e.g. 100 for percentages)
   data-emphasis: 1-based series number to keep in colour; the others go grey
   On a header cell, data-color="3" pins that series to chart colour 3, so the
   same thing keeps the same colour across charts on a page.

   Sparklines for KPI tiles:  <span class="spark" data-values="4,6,5,8,9,12"></span>

   Colours come from the look's tokens (--chart-1 … --chart-8, --chart-muted,
   --chart-grid, --chart-axis, --chart-label, --surface-chart). Never pass
   colours in here.
*/
(function () {
  "use strict";

  var SVGNS = "http://www.w3.org/2000/svg";
  var MAX_SERIES = 8;
  var BAR_MAX = 24;      // bars never thicker than this
  var BAR_RADIUS = 4;    // rounded data end, square at the baseline
  var GAP = 2;           // surface gap between touching marks
  var uid = 0;
  // Repeat the same stroke pattern in the plot and its legend.
  var linePatterns = [null, "6 5", "1 5", "7 4 1 4", "12 5", "3 4", "9 4 3 4", "6 4 1 4 1 4"];

  /* ---------- small helpers ---------- */

  function svg(name, attrs, parent) {
    var node = document.createElementNS(SVGNS, name);
    if (attrs) {
      for (var key in attrs) {
        if (attrs[key] !== undefined && attrs[key] !== null) node.setAttribute(key, attrs[key]);
      }
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function html(name, className, parent, text) {
    var node = document.createElement(name);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    if (parent) parent.appendChild(node);
    return node;
  }

  function parseNumber(text) {
    if (text == null) return NaN;
    var s = String(text).trim();
    if (!s || s === "—" || s === "–" || s === "-") return NaN;
    var negative = /^\(.*\)$/.test(s) || /^[-−–]/.test(s);
    var cleaned = s.replace(/[^0-9.]/g, "");
    if (!cleaned) return NaN;
    var n = parseFloat(cleaned);
    var mult = /[\d.]\s*[kK]\b/.test(s) ? 1e3 : /[\d.]\s*[mM]\b/.test(s) ? 1e6 : /[\d.]\s*[bB]\b/.test(s) ? 1e9 : 1;
    n = n * mult;
    return negative ? -n : n;
  }

  function lang() {
    return document.documentElement.getAttribute("lang") || "en-US";
  }

  function formatter(fig) {
    var kind = fig.getAttribute("data-format") || "number";
    var unit = fig.getAttribute("data-unit") || "";
    var currency = fig.getAttribute("data-currency") || "USD";
    var locale = lang();
    function full(v) {
      if (!isFinite(v)) return "—";
      var out;
      if (kind === "percent") {
        out = new Intl.NumberFormat(locale, { maximumFractionDigits: Math.abs(v) < 10 ? 1 : 0 }).format(v) + "%";
      } else if (kind === "currency") {
        out = new Intl.NumberFormat(locale, { style: "currency", currency: currency, maximumFractionDigits: Math.abs(v) >= 1000 ? 0 : 2 }).format(v);
      } else if (kind === "compact") {
        out = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(v);
      } else {
        out = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(v);
      }
      return out + unit;
    }
    function axis(v, maxAbs) {
      if (!isFinite(v)) return "";
      var compact = maxAbs >= 10000;
      var opts = compact ? { notation: "compact", maximumFractionDigits: 1 } : { maximumFractionDigits: 2 };
      if (kind === "currency") {
        opts.style = "currency";
        opts.currency = currency;
        if (!compact) opts.maximumFractionDigits = 0;
      }
      var out = new Intl.NumberFormat(locale, opts).format(v);
      if (kind === "percent") out += "%";
      return out;
    }
    return { full: full, axis: axis };
  }

  function niceTicks(min, max, count) {
    if (min === max) { max = min + 1; }
    var range = max - min;
    var rough = range / Math.max(1, count);
    var pow = Math.pow(10, Math.floor(Math.log10(rough)));
    var steps = [1, 2, 2.5, 5, 10];
    var step = pow;
    for (var i = 0; i < steps.length; i++) {
      if (steps[i] * pow >= rough) { step = steps[i] * pow; break; }
    }
    var lo = Math.floor(min / step) * step;
    var hi = Math.ceil(max / step) * step;
    var ticks = [];
    for (var t = lo; t <= hi + step / 2; t += step) ticks.push(Math.round(t / step) * step);
    return { min: lo, max: hi, ticks: ticks };
  }

  var measureCtx = null;
  function textWidth(text, font) {
    if (!measureCtx) measureCtx = document.createElement("canvas").getContext("2d");
    measureCtx.font = font;
    return measureCtx.measureText(text).width;
  }

  // The tooltip and table always keep the complete category name.
  function fitLabel(text, font, width) {
    if (textWidth(text, font) <= width) return text;
    var chars = Array.from(text), lo = 0, hi = chars.length;
    while (lo + 1 < hi) {
      var mid = Math.floor((lo + hi) / 2);
      if (textWidth(chars.slice(0, mid).join("") + "…", font) <= width) lo = mid;
      else hi = mid;
    }
    return chars.slice(0, lo).join("").trimEnd() + "…";
  }

  // Try a second line before skipping any column labels.
  function columnLabel(text, font, width) {
    if (textWidth(text, font) <= width) return [text];
    var words = text.split(/\s+/);
    for (var i = 1; i < words.length; i++) {
      var first = words.slice(0, i).join(" ");
      if (textWidth(first, font) > width) break;
      var second = words.slice(i).join(" ");
      if (textWidth(second, font) <= width) return [first, second];
    }
    return [width >= 48 ? fitLabel(text, font, width) : text];
  }

  function fontOf(node, cls) {
    // Read the font the CSS gives axis text, so measuring matches drawing.
    var probe = svg("text", { "class": cls, x: -9999, y: -9999 });
    var host = node.querySelector("svg") || node;
    host.appendChild(probe);
    var cs = getComputedStyle(probe);
    var font = cs.fontStyle + " " + cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
    probe.remove();
    return font;
  }

  function cssVar(node, name) {
    return getComputedStyle(node).getPropertyValue(name).trim();
  }

  function luminance(color) {
    var m = /^#?([0-9a-f]{6})$/i.exec(color.replace("#", "").length === 3 ? expand(color) : color);
    if (!m) {
      var rgb = /rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/.exec(color);
      if (!rgb) return 0.2;
      return lum([+rgb[1], +rgb[2], +rgb[3]]);
    }
    var hex = m[1];
    return lum([parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)]);
    function expand(c) { c = c.replace("#", ""); return "#" + c[0] + c[0] + c[1] + c[1] + c[2] + c[2]; }
    function lum(arr) {
      var c = arr.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    }
  }

  /* Bar path with only the data end rounded. dir: "up" | "down" | "right" | "left" */
  function barPath(x, y, w, h, r, dir) {
    if (w <= 0 || h <= 0) return "";
    r = Math.min(r, (dir === "up" || dir === "down") ? Math.min(w / 2, h) : Math.min(h / 2, w));
    var x2 = x + w, y2 = y + h;
    if (dir === "up") {
      return "M" + x + "," + y2 + "V" + (y + r) + "Q" + x + "," + y + " " + (x + r) + "," + y + "H" + (x2 - r) + "Q" + x2 + "," + y + " " + x2 + "," + (y + r) + "V" + y2 + "Z";
    }
    if (dir === "down") {
      return "M" + x + "," + y + "V" + (y2 - r) + "Q" + x + "," + y2 + " " + (x + r) + "," + y2 + "H" + (x2 - r) + "Q" + x2 + "," + y2 + " " + x2 + "," + (y2 - r) + "V" + y + "Z";
    }
    if (dir === "right") {
      return "M" + x + "," + y + "H" + (x2 - r) + "Q" + x2 + "," + y + " " + x2 + "," + (y + r) + "V" + (y2 - r) + "Q" + x2 + "," + y2 + " " + (x2 - r) + "," + y2 + "H" + x + "Z";
    }
    return "M" + x2 + "," + y + "H" + (x + r) + "Q" + x + "," + y + " " + x + "," + (y + r) + "V" + (y2 - r) + "Q" + x + "," + y2 + " " + (x + r) + "," + y2 + "H" + x2 + "Z";
  }

  function rectPath(x, y, w, h) {
    if (w <= 0 || h <= 0) return "";
    return "M" + x + "," + y + "h" + w + "v" + h + "h" + (-w) + "Z";
  }

  /* ---------- reading the table ---------- */

  function readTable(table) {
    var headRow = table.tHead && table.tHead.rows.length ? table.tHead.rows[table.tHead.rows.length - 1] : null;
    var bodyRows = [];
    for (var b = 0; b < table.tBodies.length; b++) {
      for (var r = 0; r < table.tBodies[b].rows.length; r++) bodyRows.push(table.tBodies[b].rows[r]);
    }
    if (!headRow && bodyRows.length) { headRow = bodyRows.shift(); }
    if (!headRow) return null;
    var headCells = headRow.cells;
    var series = [];
    for (var i = 1; i < headCells.length && series.length < MAX_SERIES; i++) {
      var pinned = parseInt(headCells[i].getAttribute("data-color"), 10);
      series.push({ name: headCells[i].textContent.trim(), slot: pinned >= 1 && pinned <= MAX_SERIES ? pinned : series.length + 1, values: [] });
    }
    var categories = [];
    bodyRows.forEach(function (row) {
      if (!row.cells.length) return;
      categories.push(row.cells[0].textContent.trim());
      for (var s = 0; s < series.length; s++) {
        var cell = row.cells[s + 1];
        series[s].values.push(cell ? parseNumber(cell.getAttribute("data-value") || cell.textContent) : NaN);
      }
    });
    return { categoryLabel: headCells[0] ? headCells[0].textContent.trim() : "", categories: categories, series: series };
  }

  // Both orientations use a common zero. Positive and negative stacks
  // extend from it independently, even when their sum is zero.
  function valueBounds(data, stacked) {
    var lo = 0, hi = 0;
    data.categories.forEach(function (_, i) {
      var pos = 0, neg = 0;
      data.series.forEach(function (s) {
        var v = s.values[i];
        if (!isFinite(v)) return;
        if (!stacked) { pos = Math.max(pos, v); neg = Math.min(neg, v); }
        else if (v >= 0) pos += v;
        else neg += v;
      });
      hi = Math.max(hi, pos);
      lo = Math.min(lo, neg);
    });
    return { min: lo, max: hi };
  }

  /* ---------- the chart frame (legend, plot, tooltip, table toggle) ---------- */

  function setupFrame(fig, data, type) {
    var id = "chart-" + (++uid);
    var table = fig.querySelector("table");
    var caption = fig.querySelector("figcaption");
    var title = caption ? (caption.querySelector(".chart-title") || caption).textContent.trim() : "Chart";

    var plot = html("div", "chart-plot");
    plot.setAttribute("tabindex", "0");
    plot.setAttribute("role", "group");
    plot.setAttribute("aria-label", title + ". Chart. Use the arrow keys to read values, or open the data table.");
    var tip = html("div", "chart-tooltip", plot);
    tip.setAttribute("role", "status");
    tip.setAttribute("aria-live", "polite");
    tip.hidden = true;

    var legend = null;
    if (data.series.length > 1 || type === "segmented") {
      legend = html("ul", "chart-legend");
      legend.setAttribute("aria-label", "Legend");
      var items = type === "segmented" ? data.categories.map(function (c, i) { return { name: c, slot: i + 1 }; }) : data.series;
      items.forEach(function (s, i) {
        var li = html("li", null, legend);
        var isLine = type === "line" || type === "area";
        var key = html("span", "chart-key " + (isLine ? "is-line" : "is-block"), li);
        key.style.setProperty("--series", seriesColor(fig, s.slot, i));
        key.setAttribute("aria-hidden", "true");
        if (isLine) {
          var sample = svg("svg", { width: 28, height: 4 }, key);
          svg("path", { d: "M1 2H27", "class": "chart-line", "stroke-dasharray": linePatterns[i] }, sample);
        }
        html("span", null, li, s.name);
      });
    }

    var tools = html("div", "chart-tools");
    var toggle = html("button", "chart-toggle", tools, "Show data");
    toggle.type = "button";
    toggle.setAttribute("aria-label", "Show data for " + title);
    var tableWrap = html("div", "chart-table");
    tableWrap.id = id + "-table";
    tableWrap.setAttribute("role", "region");
    tableWrap.setAttribute("aria-label", title + " data");
    toggle.setAttribute("aria-controls", tableWrap.id);
    toggle.setAttribute("aria-expanded", "false");
    if (table) {
      table.parentNode.insertBefore(tableWrap, table);
      tableWrap.appendChild(table);
    }
    tableWrap.classList.add("is-collapsed");
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", open ? "false" : "true");
      toggle.textContent = open ? "Show data" : "Hide data";
      toggle.setAttribute("aria-label", toggle.textContent + " for " + title);
      tableWrap.classList.toggle("is-collapsed", open);
      if (open) tableWrap.removeAttribute("tabindex");
      else tableWrap.tabIndex = 0;
    });

    // Order: caption, tools, legend, plot, table
    var anchor = caption ? caption.nextSibling : fig.firstChild;
    fig.insertBefore(tools, anchor);
    if (legend) fig.insertBefore(legend, tools.nextSibling);
    fig.insertBefore(plot, (legend || tools).nextSibling);
    fig.classList.add("is-drawn");
    return { plot: plot, tip: tip, title: title };
  }

  function seriesColor(fig, slot, index) {
    var emphasis = parseInt(fig.getAttribute("data-emphasis"), 10);
    if (emphasis && emphasis !== index + 1) return "var(--chart-muted)";
    return "var(--chart-" + slot + ")";
  }

  // A hovered chart need not have keyboard focus. Keep one dismissible tip.
  var activeFrame = null;
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && activeFrame) activeFrame.clear();
  });
  document.addEventListener("pointerdown", function (event) {
    if (activeFrame && !activeFrame.plot.contains(event.target)) activeFrame.clear();
  });

  function showTip(frame, x, top, bottom, heading, rows, plotWidth) {
    if (activeFrame && activeFrame !== frame) activeFrame.clear();
    activeFrame = frame;
    var tip = frame.tip;
    tip.textContent = "";
    html("div", "chart-tooltip-head", tip, heading);
    rows.forEach(function (row) {
      var line = html("div", "chart-tooltip-row", tip);
      var key = html("span", "chart-tooltip-key", line);
      key.style.setProperty("--series", row.color);
      key.setAttribute("aria-hidden", "true");
      html("strong", null, line, row.value);
      html("span", null, line, row.name);
    });
    tip.hidden = false;
    var w = tip.offsetWidth, h = tip.offsetHeight;
    // Keep a direct path to the tip without crossing another category.
    tip.style.left = Math.max(0, Math.min(plotWidth - w, x - w / 2)) + "px";
    // Flip below the point or bar if the tip would cover it at the top.
    tip.style.top = (top >= h + 10 ? top - h - 10 : bottom + 4) + "px";
  }

  function hideTip(frame) {
    frame.tip.hidden = true;
    if (activeFrame === frame) activeFrame = null;
  }

  /* ---------- category charts: column, stacked-column, line, area ---------- */

  function drawVertical(fig, frame, data, type, width) {
    var fmt = formatter(fig);
    var height = parseInt(fig.getAttribute("data-height"), 10) || (width < 480 ? 220 : 260);
    var stacked = type === "stacked-column";
    var isLine = type === "line" || type === "area";
    var n = data.categories.length;

    var bounds = valueBounds(data, stacked);
    var lo = bounds.min, hi = bounds.max;
    var yMin = parseFloat(fig.getAttribute("data-y-min"));
    var yMax = parseFloat(fig.getAttribute("data-y-max"));
    if (isLine && isFinite(yMin) && yMin < hi) lo = yMin;
    var fixedMax = isFinite(yMax) && yMax >= hi && yMax > lo;
    if (fixedMax) hi = yMax;
    var scale = niceTicks(lo, hi, height < 240 ? 4 : 5);
    if (fixedMax) {
      scale.max = yMax;
      // Include the declared upper bound even if it falls between nice ticks.
      scale.ticks = scale.ticks.filter(function (t) { return (yMax - t) / (yMax - scale.min) * height > 24; });
      scale.ticks.push(yMax);
    }

    var root = svg("svg", { "class": "chart-svg", width: width, height: height, viewBox: "0 0 " + width + " " + height, role: "img", "aria-hidden": "true", focusable: "false" });
    frame.plot.insertBefore(root, frame.tip);
    var axisFont = fontOf(frame.plot, "chart-axis-text");
    var maxAbs = Math.max(Math.abs(scale.min), Math.abs(scale.max));
    // Measure the actual SVG labels. Canvas uses proportional figures even
    // when the chart's CSS requests tabular numbers.
    var grid = svg("g", { "class": "chart-grid" }, root);
    var tickLabels = scale.ticks.map(function (t) {
      var label = svg("text", { "class": "chart-axis-text", "text-anchor": "end", "dominant-baseline": "middle" }, grid);
      label.textContent = fmt.axis(t, maxAbs);
      return label;
    });
    var left = Math.ceil(grid.getBBox().width) + 10;

    // End labels for lines need room on the right
    var endLabels = isLine && data.series.length <= 4;
    var right = 8;
    if (endLabels) {
      data.series.forEach(function (s) {
        var last = lastFinite(s.values);
        if (last) right = Math.max(right, textWidth(fmt.full(last.v), axisFont) + 14);
      });
    }
    var pw = Math.max(40, width - left - right);
    var band = pw / n;
    // Tighten the gutter on narrow columns before dropping whole categories.
    var labelGap = !isLine && band < 64 ? 2 : 12;
    var labels = data.categories.map(function (c) {
      return isLine ? [c] : columnLabel(c, axisFont, band - labelGap);
    });
    var top = 10, bottom = labels.some(function (lines) { return lines.length > 1; }) ? 42 : 28;
    var ph = height - top - bottom;
    function y(v) { return top + ph - ((v - scale.min) / (scale.max - scale.min)) * ph; }

    // grid + y axis
    scale.ticks.forEach(function (t, i) {
      var yy = Math.round(y(t)) + 0.5;
      svg("line", { x1: left, x2: left + pw, y1: yy, y2: yy, "class": t === 0 ? "is-baseline" : null }, grid);
      tickLabels[i].setAttribute("x", left - 8);
      tickLabels[i].setAttribute("y", yy);
    });

    // x positions
    function cx(i) { return isLine ? (n === 1 ? left + pw / 2 : left + (pw * i) / (n - 1)) : left + band * i + band / 2; }

    // x labels, thinned so they never collide
    function labelWidth(lines) {
      return Math.max.apply(null, lines.map(function (line) { return textWidth(line, axisFont); }));
    }
    var labelW = Math.max.apply(null, labels.map(labelWidth));
    var spacing = isLine ? (n > 1 ? pw / (n - 1) : pw) : band;
    var every = Math.max(1, Math.ceil((labelW + labelGap) / spacing));
    var xAxis = svg("g", { "class": "chart-x" }, root);
    var shown = [];
    labels.forEach(function (lines, i) {
      var isLast = i === n - 1;
      if (i % every !== 0 && !(isLine && isLast && (n - 1) % every >= every / 2)) return;
      var anchor = "middle";
      if (isLine && i === 0) anchor = "start";
      if (isLine && isLast && n > 1) anchor = "end";
      lines = lines.map(function (line) { return fitLabel(line, axisFont, width - 4); });
      var w = labelWidth(lines);
      var x0 = anchor === "start" ? cx(i) : anchor === "end" ? cx(i) - w : cx(i) - w / 2;
      var shift = Math.max(2 - x0, Math.min(0, width - 2 - x0 - w));
      shown.push({ lines: lines, x: cx(i) + shift, anchor: anchor, x0: x0 + shift, x1: x0 + shift + w });
    });
    // The first and last labels sit flush with the plot edges, so they can
    // crowd their neighbours. Drop a middle label if the gutter is too small.
    for (var k = shown.length - 2; k > 0; k--) {
      if (shown[k].x1 + labelGap > shown[k + 1].x0 || shown[k - 1].x1 + labelGap > shown[k].x0) shown.splice(k, 1);
    }
    shown.forEach(function (l) {
      var t = svg("text", { x: l.x, y: top + ph + 18, "class": "chart-axis-text", "text-anchor": l.anchor }, xAxis);
      t.textContent = l.lines[0];
      if (l.lines.length > 1) svg("tspan", { x: l.x, dy: 14 }, t).textContent = l.lines[1];
    });

    var marks = svg("g", { "class": "chart-marks" }, root);
    var zero = y(Math.max(scale.min, Math.min(0, scale.max)));

    if (!isLine) {
      var groups = stacked ? 1 : data.series.length;
      var barW = Math.min(BAR_MAX, Math.max(3, (band * 0.72 - GAP * (groups - 1)) / groups));
      var groupW = barW * groups + GAP * (groups - 1);
      var showValues = !stacked && data.series.length === 1 && n <= 12;
      if (showValues) {
        var widest = Math.max.apply(null, data.series[0].values.map(function (v) { return textWidth(fmt.full(v), axisFont); }));
        if (widest + 4 > band) showValues = false;
      }
      data.categories.forEach(function (_, i) {
        var x0 = cx(i) - groupW / 2;
        var posBase = 0, negBase = 0;
        data.series.forEach(function (s, si) {
          var v = s.values[i];
          if (!isFinite(v)) return;
          var color = seriesColor(fig, s.slot, si);
          var path;
          if (stacked) {
            var from = v >= 0 ? posBase : negBase;
            var to = from + v;
            if (v >= 0) posBase = to; else negBase = to;
            var y1 = y(Math.max(from, to)), y2 = y(Math.min(from, to));
            var isTop = v >= 0 ? isTopPositive(data.series, i, si) : isTopNegative(data.series, i, si);
            var hgt = Math.max(0, y2 - y1 - (isTop ? 0 : GAP));
            var yTop = v >= 0 ? y1 + (isTop ? 0 : GAP) : y1;
            path = isTop ? barPath(x0, yTop, barW, hgt, BAR_RADIUS, v >= 0 ? "up" : "down") : rectPath(x0, yTop, barW, hgt);
          } else {
            var bx = x0 + si * (barW + GAP);
            var yv = y(v);
            path = v >= 0 ? barPath(bx, yv, barW, zero - yv, BAR_RADIUS, "up") : barPath(bx, zero, barW, yv - zero, BAR_RADIUS, "down");
            if (showValues) {
              var lt = svg("text", { x: bx + barW / 2, y: v >= 0 ? yv - 6 : yv + 14, "class": "chart-value-text", "text-anchor": "middle" }, marks);
              lt.textContent = fmt.full(v);
            }
          }
          if (path) svg("path", { d: path, "class": "chart-mark", style: "--series:" + color, "data-i": i }, marks);
        });
      });
    } else {
      data.series.forEach(function (s, si) {
        var color = seriesColor(fig, s.slot, si);
        var d = "", area = "", startX, lastPt;
        s.values.forEach(function (v, i) {
          if (!isFinite(v)) return;
          var x = cx(i).toFixed(1), point = x + "," + y(v).toFixed(1);
          var start = !i || !isFinite(s.values[i - 1]);
          if (start) startX = x;
          d += (start ? "M" : "L") + point;
          if (type === "area") {
            area += (start ? "M" : "L") + point;
            if (!isFinite(s.values[i + 1])) area += "L" + x + "," + zero + "L" + startX + "," + zero + "Z";
          }
          lastPt = [cx(i), y(v)];
        });
        if (!lastPt) return;
        var g = svg("g", { "class": "chart-series", style: "--series:" + color }, marks);
        if (area) svg("path", { d: area, "class": "chart-area" }, g);
        svg("path", { d: d, "class": "chart-line", "stroke-dasharray": linePatterns[si] }, g);
        svg("circle", { cx: lastPt[0], cy: lastPt[1], r: 4, "class": "chart-dot" }, g);
      });
      if (endLabels) placeEndLabels(fig, data, marks, y, cx, fmt, left + pw + 8);
    }

    // crosshair / hover layer
    var cross = svg("line", { "class": "chart-crosshair", y1: top, y2: top + ph, x1: -10, x2: -10 }, root);
    var hoverDots = svg("g", { "class": "chart-hover-dots" }, root);
    var current = -1;

    function focusIndex(i, pointerY) {
      if (i < 0 || i >= n || i === current) return;
      current = i;
      var x = cx(i);
      var rows = data.series.map(function (s, si) {
        return { name: s.name, value: fmt.full(s.values[i]), color: seriesColor(fig, s.slot, si) };
      });
      Array.prototype.forEach.call(marks.querySelectorAll(".chart-mark"), function (m) {
        m.classList.toggle("is-dim", +m.getAttribute("data-i") !== i);
      });
      if (isLine) {
        cross.setAttribute("x1", x); cross.setAttribute("x2", x);
        cross.classList.add("is-on");
        hoverDots.textContent = "";
        data.series.forEach(function (s, si) {
          var v = s.values[i];
          if (!isFinite(v)) return;
          svg("circle", { cx: x, cy: y(v), r: 4, "class": "chart-dot", style: "--series:" + seriesColor(fig, s.slot, si) }, hoverDots);
        });
      }
      // Keep the pointer's horizontal path clear as it crosses categories.
      // Keyboard navigation anchors to the highest value instead.
      var anchor = pointerY == null ? Math.min.apply(null, data.series.map(function (s) {
        return isFinite(s.values[i]) ? y(s.values[i]) : top + ph;
      })) : pointerY;
      showTip(frame, x, anchor, anchor + 8, data.categories[i], rows, width);
    }
    function clear() {
      current = -1;
      cross.classList.remove("is-on");
      hoverDots.textContent = "";
      Array.prototype.forEach.call(marks.querySelectorAll(".chart-mark"), function (m) { m.classList.remove("is-dim"); });
      hideTip(frame);
    }
    bindPointer(frame, function (evt) {
      var rect = root.getBoundingClientRect();
      var px = evt.clientX - rect.left;
      var i = isLine ? Math.round(((px - left) / pw) * (n - 1)) : Math.floor((px - left) / band);
      if (i >= 0 && i < n) focusIndex(i, evt.clientY - rect.top); else clear();
    }, clear, function (key) {
      if (key === "ArrowRight") focusIndex(current < 0 ? 0 : Math.min(n - 1, current + 1));
      else if (key === "ArrowLeft") focusIndex(current < 0 ? n - 1 : Math.max(0, current - 1));
      else if (key === "Home") focusIndex(0);
      else if (key === "End") focusIndex(n - 1);
    });
  }

  function isTopPositive(series, i, si) {
    for (var k = si + 1; k < series.length; k++) if (series[k].values[i] > 0) return false;
    return true;
  }
  function isTopNegative(series, i, si) {
    for (var k = si + 1; k < series.length; k++) if (series[k].values[i] < 0) return false;
    return true;
  }
  function lastFinite(values) {
    for (var i = values.length - 1; i >= 0; i--) if (isFinite(values[i])) return { i: i, v: values[i] };
    return null;
  }

  function placeEndLabels(fig, data, layer, y, cx, fmt, x) {
    var labels = [];
    data.series.forEach(function (s) {
      var last = lastFinite(s.values);
      if (last) labels.push({ y: y(last.v), text: fmt.full(last.v) });
    });
    labels.sort(function (a, b) { return a.y - b.y; });
    // If any two collide, drop the end labels: the legend and tooltip carry them.
    for (var i = 1; i < labels.length; i++) if (labels[i].y - labels[i - 1].y < 14) return;
    labels.forEach(function (l) {
      var t = svg("text", { x: x, y: l.y, "class": "chart-value-text", "dominant-baseline": "middle" }, layer);
      t.textContent = l.text;
    });
  }

  /* ---------- horizontal bars: bar, stacked-bar ---------- */

  function drawHorizontal(fig, frame, data, type, width) {
    var fmt = formatter(fig);
    var stacked = type === "stacked-bar";
    var n = data.categories.length;
    var groups = stacked ? 1 : data.series.length;
    var barH = groups > 1 ? 12 : (stacked ? 20 : 16);
    var probe = svg("svg", { "class": "chart-svg" });
    frame.plot.insertBefore(probe, frame.tip);
    var categoryFont = fontOf(frame.plot, "chart-axis-text is-category");
    var valueFont = fontOf(frame.plot, "chart-value-text");
    probe.remove();

    var bounds = valueBounds(data, stacked);
    var yMax = parseFloat(fig.getAttribute("data-y-max"));
    if (isFinite(yMax)) bounds.max = Math.max(bounds.max, yMax);

    // Move long category names above the bars instead of clipping them on the left.
    var labelCol = Math.ceil(Math.max.apply(null, data.categories.map(function (c) { return textWidth(c, categoryFont); }))) + 14;
    var narrow = width < 480 || labelCol > width * 0.32;
    if (narrow) labelCol = 0;
    var rowH = groups * barH + (groups - 1) * GAP + (narrow ? 26 : 18);
    var showValues = !stacked && groups === 1;
    var before = 0, after = 0;
    if (showValues) {
      data.series[0].values.forEach(function (v) {
        if (!isFinite(v)) return;
        var space = Math.ceil(textWidth(fmt.full(v), valueFont)) + 10;
        if (v < 0) before = Math.max(before, space);
        else after = Math.max(after, space);
      });
      if (before + after > width - labelCol - 44) { showValues = false; before = after = 0; }
    }
    var top = narrow ? 18 : 4;
    var pw = width - labelCol - before - after - 4;
    var height = top + n * rowH + 4;
    var root = svg("svg", { "class": "chart-svg", width: width, height: height, viewBox: "0 0 " + width + " " + height, role: "img", "aria-hidden": "true", focusable: "false" });
    frame.plot.insertBefore(root, frame.tip);
    function xv(v) { return labelCol + before + ((v - bounds.min) / (bounds.max - bounds.min || 1)) * pw; }
    var zero = xv(0);

    var marks = svg("g", { "class": "chart-marks" }, root);
    var track = svg("g", { "class": "chart-tracks" }, root);
    root.insertBefore(track, marks);

    data.categories.forEach(function (c, i) {
      var rowTop = top + i * rowH + (narrow ? 0 : (rowH - (groups * barH + (groups - 1) * GAP)) / 2);
      var label = svg("text", {
        x: narrow ? 0 : labelCol - 12,
        y: narrow ? rowTop - 6 : rowTop + (groups * barH + (groups - 1) * GAP) / 2,
        "class": "chart-axis-text is-category",
        "text-anchor": narrow ? "start" : "end",
        "dominant-baseline": narrow ? "auto" : "middle"
      }, marks);
      label.textContent = narrow ? fitLabel(c, categoryFont, width - 4) : c;
      var pos = 0, neg = 0;
      data.series.forEach(function (s, si) {
        var v = s.values[i];
        if (!isFinite(v)) return;
        var color = seriesColor(fig, s.slot, si);
        var dir = v < 0 ? "left" : "right";
        var path;
        if (stacked) {
          if (v === 0) return;
          var base = v < 0 ? neg : pos;
          if (v < 0) neg += v; else pos += v;
          var isEnd = v < 0 ? isTopNegative(data.series, i, si) : isTopPositive(data.series, i, si);
          var x1 = xv(base) + Math.sign(base) * GAP;
          var x2 = xv(base + v);
          var x = Math.min(x1, x2), w = (x2 - x1) * Math.sign(v);
          path = isEnd ? barPath(x, rowTop, w, barH, BAR_RADIUS, dir) : rectPath(x, rowTop, w, barH);
        } else {
          var by = rowTop + si * (barH + GAP);
          path = barPath(Math.min(zero, xv(v)), by, Math.abs(xv(v) - zero), barH, BAR_RADIUS, dir);
          if (showValues) {
            var vt = svg("text", { x: xv(v) + (v < 0 ? -8 : 8), y: by + barH / 2, "class": "chart-value-text", "text-anchor": v < 0 ? "end" : "start", "dominant-baseline": "middle" }, marks);
            vt.textContent = fmt.full(v);
          }
        }
        if (path) svg("path", { d: path, "class": "chart-mark", style: "--series:" + color, "data-i": i }, marks);
      });
      if (!stacked || bounds.min < 0) {
        svg("line", { x1: zero, x2: zero, y1: rowTop - 2, y2: rowTop + groups * barH + (groups - 1) * GAP + 2, "class": "chart-baseline" }, track);
      }
    });

    var current = -1;
    function focusIndex(i) {
      if (i < 0 || i >= n || i === current) return;
      current = i;
      Array.prototype.forEach.call(marks.querySelectorAll(".chart-mark"), function (m) {
        m.classList.toggle("is-dim", +m.getAttribute("data-i") !== i);
      });
      var rows = data.series.map(function (s, si) { return { name: s.name, value: fmt.full(s.values[i]), color: seriesColor(fig, s.slot, si) }; });
      var rowTop = top + i * rowH - (narrow ? 18 : 0);
      showTip(frame, labelCol + before + pw * 0.5, rowTop, rowTop + rowH, data.categories[i], rows, width);
    }
    function clear() {
      current = -1;
      Array.prototype.forEach.call(marks.querySelectorAll(".chart-mark"), function (m) { m.classList.remove("is-dim"); });
      hideTip(frame);
    }
    bindPointer(frame, function (evt) {
      var rect = root.getBoundingClientRect();
      var i = Math.floor((evt.clientY - rect.top - top + (narrow ? 18 : 0)) / rowH);
      if (i >= 0 && i < n) focusIndex(i); else clear();
    }, clear, function (key) {
      if (key === "ArrowRight") focusIndex(current < 0 ? 0 : Math.min(n - 1, current + 1));
      else if (key === "ArrowLeft") focusIndex(current < 0 ? n - 1 : Math.max(0, current - 1));
      else if (key === "Home") focusIndex(0);
      else if (key === "End") focusIndex(n - 1);
    });
  }

  /* ---------- segmented bar: one whole, split into parts ---------- */

  function drawSegmented(fig, frame, data, width) {
    var fmt = formatter(fig);
    var s = data.series[0];
    var total = s.values.reduce(function (a, v) { return a + (v > 0 ? v : 0); }, 0) || 1;
    var height = 28;
    var root = svg("svg", { "class": "chart-svg", width: width, height: height, viewBox: "0 0 " + width + " " + height, role: "img", "aria-hidden": "true", focusable: "false" });
    frame.plot.insertBefore(root, frame.tip);
    var font = fontOf(frame.plot, "chart-inset-text");
    var ink = luminance(cssVar(fig, "--theme-ink") || cssVar(fig, "--theme-dark-1")) + 0.05;
    var paper = luminance(cssVar(fig, "--theme-light-1")) + 0.05;
    var marks = svg("g", { "class": "chart-marks" }, root);
    var parts = s.values.map(function (v, i) { return { v: v > 0 ? v : 0, i: i }; }).filter(function (p) { return p.v > 0; });
    var avail = width - GAP * (parts.length - 1);
    var x = 0;
    var boxes = [];
    parts.forEach(function (p, k) {
      var w = (p.v / total) * avail;
      var color = "var(--chart-" + Math.min(MAX_SERIES, p.i + 1) + ")";
      var radius = Math.min(BAR_RADIUS, w / 2);
      svg("rect", { x: x, y: 0, width: Math.max(0, w), height: height, rx: radius, "class": "chart-mark", style: "--series:" + color, "data-i": p.i }, marks);
      var share = Math.round((p.v / total) * 100) + "%";
      var tw = textWidth(share, font);
      if (tw + 16 <= w) {
        var fill = luminance(cssVar(fig, "--chart-" + Math.min(MAX_SERIES, p.i + 1))) + 0.05;
        var darkText = Math.max(ink / fill, fill / ink);
        var lightText = Math.max(paper / fill, fill / paper);
        // If neither theme colour passes AA, leave the value to the tooltip and table.
        if (Math.max(darkText, lightText) >= 4.5) {
          var t = svg("text", { x: x + 8, y: height / 2, "class": "chart-inset-text " + (darkText > lightText ? "on-light" : "on-dark"), "dominant-baseline": "middle" }, marks);
          t.textContent = share;
        }
      }
      boxes.push({ x: x, w: w, i: p.i });
      x += w + GAP;
    });
    var current = -1;
    function focusPart(k) {
      if (k < 0 || k >= boxes.length || k === current) return;
      current = k;
      var b = boxes[k];
      Array.prototype.forEach.call(marks.querySelectorAll(".chart-mark"), function (m) { m.classList.toggle("is-active", +m.getAttribute("data-i") === b.i); });
      var v = s.values[b.i];
      showTip(frame, b.x + b.w / 2, 0, height, data.categories[b.i], [{ name: Math.round((v / total) * 100) + "% of " + fmt.full(total), value: fmt.full(v), color: "var(--chart-" + (b.i + 1) + ")" }], width);
    }
    function clear() {
      current = -1;
      Array.prototype.forEach.call(marks.querySelectorAll(".chart-mark"), function (m) { m.classList.remove("is-active"); });
      hideTip(frame);
    }
    bindPointer(frame, function (evt) {
      var rect = root.getBoundingClientRect();
      var px = evt.clientX - rect.left;
      for (var k = 0; k < boxes.length; k++) if (px >= boxes[k].x && px <= boxes[k].x + boxes[k].w + GAP) { focusPart(k); return; }
      clear();
    }, clear, function (key) {
      if (key === "ArrowRight") focusPart(current < 0 ? 0 : Math.min(boxes.length - 1, current + 1));
      else if (key === "ArrowLeft") focusPart(current < 0 ? boxes.length - 1 : Math.max(0, current - 1));
      else if (key === "Home") focusPart(0);
      else if (key === "End") focusPart(boxes.length - 1);
    });
  }

  function bindPointer(frame, onMove, onLeave, onKey) {
    var plot = frame.plot;
    frame.clear = onLeave;
    function point(e) {
      if (e.pointerType !== "touch" && !frame.tip.contains(e.target)) onMove(e);
    }
    plot._chartHandlers && plot._chartHandlers.forEach(function (h) { plot.removeEventListener(h[0], h[1]); });
    var handlers = [
      ["pointermove", point],
      ["pointerdown", point],
      // A tap fires pointerleave immediately. Wait for the next tap or blur instead.
      ["pointerup", function (e) {
        if (e.pointerType !== "touch") return;
        if (frame.tip.contains(e.target)) onLeave();
        else onMove(e);
      }],
      ["pointerleave", function (e) { if (e.pointerType !== "touch") onLeave(); }],
      ["blur", function () { onLeave(); }],
      ["keydown", function (e) {
        var key = e.key === "ArrowDown" ? "ArrowRight" : e.key === "ArrowUp" ? "ArrowLeft" : e.key;
        if (["ArrowRight", "ArrowLeft", "Home", "End"].indexOf(key) >= 0) { e.preventDefault(); onKey(key); }
      }]
    ];
    handlers.forEach(function (h) { plot.addEventListener(h[0], h[1]); });
    plot._chartHandlers = handlers;
  }

  /* ---------- sparkline ---------- */

  function drawSpark(node) {
    var values = (node.getAttribute("data-values") || "").split(",").map(parseNumber).filter(isFinite);
    if (values.length < 2) return;
    var w = node.clientWidth || 120, h = node.clientHeight || 32;
    node.textContent = "";
    var lo = Math.min.apply(null, values), hi = Math.max.apply(null, values);
    if (lo === hi) { lo -= 1; hi += 1; }
    var pad = 5;
    var root = svg("svg", { width: w, height: h, viewBox: "0 0 " + w + " " + h, "aria-hidden": "true", focusable: "false" }, node);
    var pts = values.map(function (v, i) { return [pad + (i / (values.length - 1)) * (w - pad * 2), pad + (1 - (v - lo) / (hi - lo)) * (h - pad * 2)]; });
    svg("path", { d: pts.map(function (p, i) { return (i ? "L" : "M") + p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(""), "class": "spark-line" }, root);
    var last = pts[pts.length - 1];
    svg("circle", { cx: last[0], cy: last[1], r: 3.5, "class": "spark-dot" }, root);
  }

  /* ---------- wiring ---------- */

  function draw(fig) {
    var type = fig.getAttribute("data-chart") || "column";
    var table = fig.querySelector("table");
    if (!table) return;
    var data = fig._chartData || readTable(table);
    if (!data || !data.series.length || !data.categories.length) return;
    fig._chartData = data;
    var frame = fig._chartFrame || (fig._chartFrame = setupFrame(fig, data, type));
    // A hidden tab can reopen at the same width. Keep its last drawing
    // until there's room to measure and replace it.
    var width = Math.floor(frame.plot.clientWidth);
    if (width < 40) return;
    var old = frame.plot.querySelector("svg");
    if (old) old.remove();
    hideTip(frame);
    if (type === "bar" || type === "stacked-bar") drawHorizontal(fig, frame, data, type, width);
    else if (type === "segmented") drawSegmented(fig, frame, data, width);
    else drawVertical(fig, frame, data, type, width);
    frame.lastWidth = width;
  }

  function init(scope) {
    scope = scope || document;
    var figs = scope.querySelectorAll("figure.chart[data-chart]");
    var sparks = scope.querySelectorAll(".spark[data-values]");
    Array.prototype.forEach.call(figs, function (fig) {
      try { draw(fig); } catch (err) { fig.classList.add("is-failed"); if (window.console) console.warn("charts.js:", err); }
    });
    Array.prototype.forEach.call(sparks, drawSpark);
    if ("ResizeObserver" in window) {
      var pending = false;
      var ro = new ResizeObserver(function () {
        if (pending) return;
        pending = true;
        requestAnimationFrame(function () {
          pending = false;
          Array.prototype.forEach.call(figs, function (fig) {
            var f = fig._chartFrame;
            if (f && Math.floor(f.plot.clientWidth) !== f.lastWidth) draw(fig);
          });
          Array.prototype.forEach.call(sparks, drawSpark);
        });
      });
      Array.prototype.forEach.call(figs, function (fig) { if (fig._chartFrame) ro.observe(fig._chartFrame.plot); });
      Array.prototype.forEach.call(sparks, function (s) { ro.observe(s); });
    }
  }

  window.BoncomCharts = { init: init, draw: draw };

  function start() {
    // Wait for web fonts so label measuring matches what is drawn.
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { init(); });
    else init();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
