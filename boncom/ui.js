/* Boncom look: small page behaviours. boncom-design-framework 0.1.0. MIT.
   A classic script (not a module) so pages work when opened from disk.
   Everything here is optional: without it the page still reads top to bottom.

   - Phone menu:   <nav class="site-nav" data-nav> with a .menu-toggle button
   - Tabs:         <div class="tabs" data-tabs> with .tabs__panel sections,
                   each holding an h2/h3 .tabs__panel-title (becomes the tab name)
   - Filters:      <form class="filters" data-filters="#target-id">; chips,
                   selects and a search field filter [data-filter-item] rows
   - Reveal:       [data-reveal] fades in when it scrolls into view
   - Year:         <span data-current-year></span> gets the current year
   - Print:        <button data-print> opens the print dialog (save as PDF) */
(function () {
  "use strict";
  var doc = document;
  doc.documentElement.classList.add("js");

  function each(list, fn) { Array.prototype.forEach.call(list, fn); }

  /* Phone menu */
  function initNav() {
    each(doc.querySelectorAll("[data-nav]"), function (nav) {
      var button = nav.querySelector(".menu-toggle");
      var list = nav.querySelector(".site-nav__list");
      if (!button || !list) return;
      if (!list.id) list.id = "site-nav-" + Math.random().toString(36).slice(2, 8);
      button.setAttribute("aria-controls", list.id);
      button.setAttribute("aria-expanded", "false");
      function set(open) {
        nav.classList.toggle("is-open", open);
        button.setAttribute("aria-expanded", String(open));
      }
      button.addEventListener("click", function () { set(!nav.classList.contains("is-open")); });
      doc.addEventListener("click", function (event) {
        if (nav.classList.contains("is-open") && !nav.contains(event.target)) set(false);
      });
      nav.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && nav.classList.contains("is-open")) { set(false); button.focus(); }
      });
      nav.addEventListener("focusout", function (event) {
        if (event.relatedTarget && !nav.contains(event.relatedTarget)) set(false);
      });
      list.addEventListener("click", function (event) { if (event.target.closest("a")) set(false); });
    });
  }

  /* Tabs: builds the tab buttons from each panel's title */
  function initTabs() {
    each(doc.querySelectorAll("[data-tabs]"), function (root, n) {
      var panels = root.querySelectorAll(":scope > .tabs__panel");
      if (panels.length < 2) return;
      var list = doc.createElement("div");
      list.className = "tabs__list";
      list.setAttribute("role", "tablist");
      if (root.getAttribute("aria-label")) list.setAttribute("aria-label", root.getAttribute("aria-label"));
      var tabs = [];
      each(panels, function (panel, i) {
        var title = panel.querySelector(".tabs__panel-title");
        var id = "tabs-" + n + "-" + i;
        var tab = doc.createElement("button");
        tab.type = "button";
        tab.className = "tabs__tab";
        tab.id = id + "-tab";
        tab.setAttribute("role", "tab");
        tab.textContent = title ? title.textContent.trim() : "Tab " + (i + 1);
        panel.id = panel.id || id;
        tab.setAttribute("aria-controls", panel.id);
        panel.setAttribute("role", "tabpanel");
        panel.setAttribute("aria-labelledby", tab.id);
        panel.tabIndex = 0;
        list.appendChild(tab);
        tabs.push(tab);
      });
      root.insertBefore(list, panels[0]);
      function select(index, focus) {
        tabs.forEach(function (tab, i) {
          var on = i === index;
          tab.setAttribute("aria-selected", String(on));
          tab.tabIndex = on ? 0 : -1;
          panels[i].hidden = !on;
        });
        if (focus) tabs[index].focus();
        /* charts.js redraws a chart when its panel appears (ResizeObserver) */
      }
      var start = 0;
      tabs.forEach(function (tab, i) {
        if (location.hash && panels[i].id === location.hash.slice(1)) start = i;
        tab.addEventListener("click", function () { select(i, false); });
        tab.addEventListener("keydown", function (event) {
          var next = null;
          if (event.key === "ArrowRight") next = (i + 1) % tabs.length;
          else if (event.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
          else if (event.key === "Home") next = 0;
          else if (event.key === "End") next = tabs.length - 1;
          if (next !== null) { event.preventDefault(); select(next, true); }
        });
      });
      select(start, false);
    });
  }

  /* Filters: chips (aria-pressed buttons with data-filter="key" data-value),
     selects (name="key") and a search box (type="search"). Rows carry
     data-key="value" attributes; data-search holds extra searchable text. */
  function initFilters() {
    each(doc.querySelectorAll("[data-filters]"), function (form) {
      var target = doc.querySelector(form.getAttribute("data-filters"));
      if (!target) return;
      var items = target.querySelectorAll("[data-filter-item]");
      var count = form.querySelector(".filters__count");
      var empty = doc.querySelector(form.getAttribute("data-filters-empty") || "#__none");
      form.addEventListener("submit", function (event) { event.preventDefault(); });
      function chosen() {
        var rules = {};
        each(form.querySelectorAll("[data-filter]"), function (chip) {
          var key = chip.getAttribute("data-filter");
          rules[key] = rules[key] || [];
          if (chip.getAttribute("aria-pressed") === "true" && chip.getAttribute("data-value") !== "*") {
            rules[key].push(chip.getAttribute("data-value"));
          }
        });
        each(form.querySelectorAll("select[name]"), function (select) {
          if (select.value && select.value !== "*") rules[select.name] = [select.value];
        });
        return rules;
      }
      function apply() {
        var rules = chosen();
        var searchField = form.querySelector("input[type=search]");
        var query = searchField ? searchField.value.trim().toLowerCase() : "";
        var shown = 0;
        each(items, function (item) {
          var ok = Object.keys(rules).every(function (key) {
            if (!rules[key].length) return true;
            var values = (item.getAttribute("data-" + key) || "").split(/\s*,\s*/);
            return rules[key].some(function (value) { return values.indexOf(value) > -1; });
          });
          if (ok && query) {
            ok = (item.textContent + " " + (item.getAttribute("data-search") || "")).toLowerCase().indexOf(query) > -1;
          }
          item.hidden = !ok;
          if (ok) shown++;
        });
        if (count) count.textContent = shown + " of " + items.length + " shown";
        if (empty) empty.hidden = shown > 0;
      }
      each(form.querySelectorAll("[data-filter]"), function (chip) {
        chip.addEventListener("click", function () {
          var key = chip.getAttribute("data-filter");
          var group = form.querySelectorAll('[data-filter="' + key + '"]');
          var isAll = chip.getAttribute("data-value") === "*";
          if (isAll || chip.hasAttribute("data-single")) {
            each(group, function (other) { other.setAttribute("aria-pressed", String(other === chip)); });
          } else {
            chip.setAttribute("aria-pressed", String(chip.getAttribute("aria-pressed") !== "true"));
            var any = Array.prototype.some.call(group, function (other) {
              return other.getAttribute("data-value") !== "*" && other.getAttribute("aria-pressed") === "true";
            });
            each(group, function (other) {
              if (other.getAttribute("data-value") === "*") other.setAttribute("aria-pressed", String(!any));
            });
          }
          apply();
        });
      });
      form.addEventListener("input", apply);
      form.addEventListener("change", apply);
      form.addEventListener("reset", function () {
        setTimeout(function () {
          each(form.querySelectorAll("[data-filter]"), function (chip) {
            chip.setAttribute("aria-pressed", String(chip.getAttribute("data-value") === "*"));
          });
          apply();
        });
      });
      apply();
    });
  }

  /* Reveal on scroll */
  function initReveal() {
    var targets = doc.querySelectorAll("[data-reveal]");
    if (!targets.length) return;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) {
      each(targets, function (el) { el.classList.add("is-visible"); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add("is-visible"); observer.unobserve(entry.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    each(targets, function (el) { observer.observe(el); });
    /* printing shows everything */
    window.addEventListener("beforeprint", function () { each(targets, function (el) { el.classList.add("is-visible"); }); });
  }

  function initYear() {
    each(doc.querySelectorAll("[data-current-year]"), function (el) { el.textContent = String(new Date().getFullYear()); });
  }

  function initPrint() {
    each(doc.querySelectorAll("[data-print]"), function (button) {
      button.hidden = false;
      button.addEventListener("click", function () { window.print(); });
    });
  }

  function start() { initNav(); initTabs(); initFilters(); initReveal(); initYear(); initPrint(); }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", start);
  else start();
  window.BoncomUI = { init: start };
})();
