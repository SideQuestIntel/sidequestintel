/* SideQuest Intel — shared client-side table search/filter.
   Each guide page calls SQI.init() with:
     json: path to the JSON data file
     tbodyId / countId: element ids to fill
     searchFields: row fields searched by the search box
     rowHtml: function(row) -> <tr>...</tr> HTML string
     match: optional extra filter function(row, state) -> boolean
     defaultSort: optional { field, dir } initial sort (dir 1 asc, -1 desc)
   Filter controls use data-filter="field" (selects) and
   data-search (the search box). No external libraries. */
(function () {
  "use strict";

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function linkOrText(text, url) {
    if (!text) return "";
    if (url) {
      return '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(text) + "</a>";
    }
    return esc(text);
  }

  function badge(value) {
    var v = String(value || "").toLowerCase();
    if (v === "yes") return '<span class="badge yes">Yes</span>';
    if (v === "no") return '<span class="badge no">No</span>';
    return esc(value || "");
  }

  function init(cfg) {
    var tbody = document.getElementById(cfg.tbodyId);
    var countEl = document.getElementById(cfg.countId);
    var searchInput = document.querySelector("[data-search]");
    var selects = Array.prototype.slice.call(document.querySelectorAll("select[data-filter]"));
    var sortHeaders = Array.prototype.slice.call(document.querySelectorAll("th[data-sort]"));
    var allRows = [];
    // Optional cfg.defaultSort = { field, dir } sets the initial order
    // (and header indicator); clicking that header first toggles it.
    var sortField = cfg.defaultSort ? cfg.defaultSort.field : null;
    var sortDir = cfg.defaultSort && cfg.defaultSort.dir === -1 ? -1 : 1; // 1 = ascending (A-Z / earliest first), -1 = descending
    var defaultSortField = sortField, defaultSortDir = sortDir;

    // Shareable links: filters/search/sort live in the URL query string.
    // e.g. ?upgradeable=Discount&cost=under5&q=zelda&sort=cost_value&dir=desc
    (function applyUrlParams() {
      var params;
      try { params = new URLSearchParams(window.location.search); } catch (e) { return; }
      if (searchInput && params.get("q")) searchInput.value = params.get("q");
      selects.forEach(function (sel) {
        var v = params.get(sel.getAttribute("data-filter"));
        if (v && Array.prototype.some.call(sel.options, function (o) { return o.value === v; })) sel.value = v;
      });
      var sort = params.get("sort");
      if (sort && sortHeaders.some(function (h) { return h.getAttribute("data-sort") === sort; })) {
        sortField = sort;
        sortDir = params.get("dir") === "desc" ? -1 : 1;
      }
    })();

    function syncUrl() {
      if (!window.history || !history.replaceState) return;
      var params = new URLSearchParams();
      if (searchInput && searchInput.value.trim()) params.set("q", searchInput.value.trim());
      selects.forEach(function (sel) { if (sel.value) params.set(sel.getAttribute("data-filter"), sel.value); });
      if (sortField && (sortField !== defaultSortField || sortDir !== defaultSortDir)) {
        params.set("sort", sortField);
        if (sortDir === -1) params.set("dir", "desc");
      }
      var qs = params.toString();
      history.replaceState(null, "", window.location.pathname + (qs ? "?" + qs : "") + window.location.hash);
    }

    function state() {
      var s = { q: "", filters: {} };
      if (searchInput) s.q = searchInput.value.trim().toLowerCase();
      selects.forEach(function (sel) {
        s.filters[sel.getAttribute("data-filter")] = sel.value;
      });
      return s;
    }

    function matches(row, st) {
      if (st.q) {
        var hay = cfg.searchFields.map(function (f) { return String(row[f] || ""); }).join(" ").toLowerCase();
        if (hay.indexOf(st.q) === -1) return false;
      }
      for (var key in st.filters) {
        var want = st.filters[key];
        if (!want) continue;
        if (key === "cost") {
          if (cfg.costBucket && cfg.costBucket(row) !== want) return false;
        } else if (String(row[key] || "") !== want &&
                   String(row[key] || "").split(" / ").indexOf(want) === -1) {
          return false;
        }
      }
      if (cfg.match && !cfg.match(row, st)) return false;
      return true;
    }

    function compareRows(a, b) {
      var field = sortField;
      var av = a[field], bv = b[field];
      // Dates sort by ISO value; TBA / missing dates always go last.
      // Full Price counts as the highest cost, not as missing.
      if (field === "cost_value") {
        if (a.cost === "Full Price") av = Infinity;
        if (b.cost === "Full Price") bv = Infinity;
      }
      var aTba = av == null || av === "" || av === "TBA", bTba = bv == null || bv === "" || bv === "TBA";
      if (aTba && bTba) return 0;
      if (aTba) return 1;
      if (bTba) return -1;
      var cmp = (typeof av === "number" && typeof bv === "number") ? (av === bv ? 0 : av < bv ? -1 : 1) : String(av).localeCompare(String(bv), undefined, { sensitivity: "base", numeric: true });
      var aName = a.game || a.title, bName = b.game || b.title;
      if (cmp === 0 && field !== "game" && field !== "title" && aName && bName) {
        cmp = String(aName).localeCompare(String(bName), undefined, { sensitivity: "base" });
        return cmp; // tie-break stays A-Z regardless of direction
      }
      return cmp * sortDir;
    }

    function render() {
      var st = state();
      var shown = allRows.filter(function (row) { return matches(row, st); });
      if (sortField) shown = shown.slice().sort(compareRows);
      tbody.innerHTML = shown.length
        ? shown.map(cfg.rowHtml).join("")
        : '<tr><td colspan="10" class="muted">No games match those filters. Try clearing the search or a filter.</td></tr>';
      if (countEl) {
        countEl.textContent = shown.length + " of " + allRows.length + " games";
      }
      syncUrl();
    }

    function bind(el) {
      if (el) el.addEventListener("input", render);
    }
    bind(searchInput);
    selects.forEach(function (sel) { sel.addEventListener("change", render); });

    function paintSortHeaders() {
      sortHeaders.forEach(function (h) {
        var active = h.getAttribute("data-sort") === sortField;
        h.setAttribute("aria-sort", active ? (sortDir === 1 ? "ascending" : "descending") : "none");
        h.querySelector(".sort-arrow").textContent = active ? (sortDir === 1 ? "▲" : "▼") : "";
      });
    }

    sortHeaders.forEach(function (th) {
      th.classList.add("sortable");
      th.setAttribute("tabindex", "0");
      th.setAttribute("title", "Click to sort");
      var arrow = document.createElement("span");
      arrow.className = "sort-arrow";
      arrow.setAttribute("aria-hidden", "true");
      th.appendChild(arrow);
      function activate() {
        var field = th.getAttribute("data-sort");
        if (sortField === field) {
          sortDir = -sortDir;
        } else {
          sortField = field;
          sortDir = 1;
        }
        paintSortHeaders();
        render();
      }
      th.addEventListener("click", activate);
      th.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); activate(); }
      });
    });
    paintSortHeaders(); // show the default sort indicator before data loads

    fetch(cfg.json)
      .then(function (res) {
        if (!res.ok) throw new Error("Could not load " + cfg.json + " (" + res.status + ")");
        return res.json();
      })
      .then(function (rows) {
        allRows = rows;
        render();
      })
      .catch(function (err) {
        tbody.innerHTML = '<tr><td colspan="10">Could not load the data. ' + esc(err.message) + "</td></tr>";
        if (countEl) countEl.textContent = "";
      });
  }

  window.SQI = { init: init, esc: esc, linkOrText: linkOrText, badge: badge };
})();

/* Top scrollbar synced with each table, so wide tables can scroll from the top too */
document.querySelectorAll(".table-wrap").forEach(function (wrap) {
  var top = document.createElement("div");
  top.className = "table-scroll-top";
  top.setAttribute("aria-hidden", "true");
  var inner = document.createElement("div");
  top.appendChild(inner);
  wrap.parentNode.insertBefore(top, wrap);
  function syncWidth() {
    inner.style.width = wrap.scrollWidth + "px";
    top.style.display = wrap.scrollWidth > wrap.clientWidth + 1 ? "" : "none";
  }
  var lock = false;
  top.addEventListener("scroll", function () { if (!lock) { lock = true; wrap.scrollLeft = top.scrollLeft; lock = false; } });
  wrap.addEventListener("scroll", function () { if (!lock) { lock = true; top.scrollLeft = wrap.scrollLeft; lock = false; } });
  syncWidth();
  window.addEventListener("resize", syncWidth);
  new MutationObserver(syncWidth).observe(wrap, { childList: true, subtree: true });
});
