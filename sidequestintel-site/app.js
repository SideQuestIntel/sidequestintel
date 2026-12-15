/* SideQuest Intel — shared client-side table search/filter.
   Each guide page calls SQI.init() with:
     json: path to the JSON data file
     tbodyId / countId: element ids to fill
     searchFields: row fields searched by the search box
     rowHtml: function(row) -> <tr>...</tr> HTML string
     match: optional extra filter function(row, state) -> boolean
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
    var allRows = [];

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
        } else if (String(row[key] || "") !== want) {
          return false;
        }
      }
      if (cfg.match && !cfg.match(row, st)) return false;
      return true;
    }

    function render() {
      var st = state();
      var shown = allRows.filter(function (row) { return matches(row, st); });
      tbody.innerHTML = shown.length
        ? shown.map(cfg.rowHtml).join("")
        : '<tr><td colspan="10" class="muted">No games match those filters. Try clearing the search or a filter.</td></tr>';
      if (countEl) {
        countEl.textContent = shown.length + " of " + allRows.length + " games";
      }
    }

    function bind(el) {
      if (el) el.addEventListener("input", render);
    }
    bind(searchInput);
    selects.forEach(function (sel) { sel.addEventListener("change", render); });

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
