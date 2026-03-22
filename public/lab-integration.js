/**
 * Gửi dữ liệu form LadiPage về backend lab (song song với submit gốc tới LadiPage).
 */
(function () {
  function collectForm(form) {
    var data = {};
    form.querySelectorAll("input, textarea, select").forEach(function (el) {
      var t = (el.type || "").toLowerCase();
      if (t === "submit" || t === "button") return;
      var key =
        el.name ||
        el.placeholder ||
        el.id ||
        el.getAttribute("aria-label") ||
        "";
      if (!key) key = "field_" + (data._n = (data._n || 0) + 1);
      data[key] = el.value;
    });
    if (data._n !== undefined) delete data._n;
    return data;
  }

  document.addEventListener(
    "click",
    function (e) {
      var btn = e.target && e.target.closest && e.target.closest(".ladi-form .ladi-button");
      if (!btn) return;
      var form = btn.closest(".ladi-form");
      if (!form) return;
      var fields = collectForm(form);
      fetch("/api/lab/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ source: "ladipage", fields: fields }),
      }).catch(function () {});
    },
    true
  );
})();
