(function () {
  var $ = function (id) { return document.getElementById(id); };
  var P = [];
  var activeBargainItem = null;
  var activeMinOffer = 0;

  var DEFAULT_SETTINGS = {
    name: "Tech with Jihan",
    tagline: "Phones fixed. Phones found.",
    sub: "Repair, accessories and quality-checked second-hand phones. iPhone, Android, all brands.",
    address: "Hatisala, Six Lane, New Town, Kolkata - 700135",
    phone: "+91 74330 96286",
    whatsapp: "917433096286",
    accent: ""
  };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&#39;" }[c];
    });
  }

  function rs(n) {
    return "\u20b9" + Number(n || 0).toLocaleString("en-IN");
  }

  function waUrl(text) {
    var num = (window.CFG && window.CFG.whatsapp) || DEFAULT_SETTINGS.whatsapp;
    return "https://wa.me/" + encodeURIComponent(num) + "?text=" + encodeURIComponent(text);
  }

  // Price-based smart bargain limit for Second-Hand Phones only.
  // Higher phone price allows a proportionally larger discount within safe limits.
  function calcBargainRule(price) {
    var p = Math.max(500, Number(price) || 0);
    var maxCut = 300;
    if (p <= 5000) {
      maxCut = Math.min(500, Math.round(p * 0.08));
    } else if (p <= 12000) {
      maxCut = Math.min(1200, Math.round(p * 0.10));
    } else if (p <= 20000) {
      maxCut = Math.min(2400, Math.round(p * 0.12));
    } else {
      maxCut = Math.min(3500, Math.round(p * 0.14));
    }
    maxCut = Math.max(200, Math.round(maxCut / 50) * 50);
    var minAllowed = Math.max(500, p - maxCut);
    return {
      price: p,
      maxCut: maxCut,
      minAllowed: minAllowed
    };
  }

  function isSecondHandPhone(item) {
    var cat = String((item && item.category) || "").toLowerCase();
    return (
      cat.indexOf("second") !== -1 ||
      cat.indexOf("used") !== -1 ||
      cat.indexOf("refurb") !== -1 ||
      cat.indexOf("pre-owned") !== -1 ||
      cat === "phones" ||
      cat === "phone"
    );
  }

  function classifyBucket(item) {
    var cat = String((item && item.category) || "").toLowerCase();
    var title = String((item && item.title) || "").toLowerCase();
    if (isSecondHandPhone(item)) return "phones";
    if (cat.indexOf("cover") !== -1 || cat.indexOf("case") !== -1 || title.indexOf("cover") !== -1 || title.indexOf("case") !== -1) {
      return "covers";
    }
    return "accessories";
  }

  // Theme handling (persisted locally + respects site_settings default)
  var savedTheme = localStorage.getItem("twj_theme");
  if (savedTheme === "light") {
    document.body.classList.add("light");
  }
  var themeBtn = $("tt");
  function syncThemeLabel() {
    if (!themeBtn) return;
    themeBtn.textContent = document.body.classList.contains("light") ? "Dark Mode" : "Light Mode";
  }
  syncThemeLabel();
  if (themeBtn) {
    themeBtn.onclick = function () {
      document.body.classList.toggle("light");
      localStorage.setItem("twj_theme", document.body.classList.contains("light") ? "light" : "dark");
      syncThemeLabel();
    };
  }

  // Supabase client setup
  var sb = null;
  if (window.supabase && window.CFG && window.CFG.supabaseUrl && window.CFG.supabaseKey) {
    sb = window.supabase.createClient(window.CFG.supabaseUrl, window.CFG.supabaseKey);
  }

  function applySettings(row) {
    if (!row) return;
    var merged = Object.assign({}, DEFAULT_SETTINGS, row);
    if (merged.whatsapp) {
      window.CFG = Object.assign({}, window.CFG || {}, { whatsapp: merged.whatsapp });
    }
    document.querySelectorAll("[data-s]").forEach(function (el) {
      var key = el.getAttribute("data-s");
      if (merged[key]) el.textContent = merged[key];
    });
    document.querySelectorAll("[data-tel]").forEach(function (el) {
      var clean = String(merged.phone || "").replace(/[^+\d]/g, "");
      if (clean) el.setAttribute("href", "tel:" + clean);
    });
    if (merged.accent) {
      document.documentElement.style.setProperty("--accent", merged.accent);
    }
  }

  function loadSettings() {
    if (!sb) return;
    sb.from("site_settings").select("*").limit(1).then(function (res) {
      if (!res.error && res.data && res.data[0]) {
        applySettings(res.data[0]);
      }
    }).catch(function () {});
  }

  function renderCard(item, allowBargain) {
    var photos = Array.isArray(item.photos) && item.photos.length ? item.photos : ["logo.png"];
    var soldBadge = item.status === "sold" ? '<span class="sold">Sold</span>' : "";
    var rule = allowBargain ? calcBargainRule(item.price) : null;
    var bargainLine = allowBargain
      ? '<div class="bargain-hint">Bargain allowed up to ' + rs(rule.minAllowed) + " (max -" + rs(rule.maxCut) + ")</div>"
      : "";
    var bargainBtn = allowBargain
      ? '<button type="button" class="btn sm bargain-btn" data-bargain="' + esc(item.id) + '">Bargain</button>'
      : "";

    return (
      '<article class="card">' +
        '<div class="ph">' +
          '<img loading="lazy" src="' + esc(photos[0]) + '" alt="' + esc(item.title) + '">' +
          soldBadge +
        "</div>" +
        '<div class="card-body">' +
          '<h3 class="card-title">' + esc(item.title) + "</h3>" +
          '<div class="card-meta">' + esc(item.brand || "") + (item.condition ? " &middot; " + esc(item.condition) : "") + "</div>" +
          bargainLine +
          '<div class="pr">' + rs(item.price) + "</div>" +
        "</div>" +
        '<div class="card-actions">' +
          '<button type="button" class="btn o sm" data-view="' + esc(item.id) + '">Details</button>' +
          bargainBtn +
        "</div>" +
      "</article>"
    );
  }

  function openProductModal(item) {
    var dlg = $("dlg");
    if (!dlg || !item) return;
    var photos = Array.isArray(item.photos) && item.photos.length ? item.photos : ["logo.png"];
    $("dlg-title").textContent = item.title || "Product";
    var galHtml = photos.map(function (src) {
      return '<img src="' + esc(src) + '" alt="' + esc(item.title) + '">';
    }).join("");
    var waMsg = "Hi Tech with Jihan, I am interested in: " + item.title + " (" + rs(item.price) + ")";
    $("dlg-body").innerHTML =
      '<div class="gal">' + galHtml + "</div>" +
      '<p class="pr">' + rs(item.price) + "</p>" +
      '<p class="mu">' + esc(item.specs || item.description || "Quality-checked item available at store.") + "</p>" +
      '<a class="btn" target="_blank" rel="noopener" href="' + esc(waUrl(waMsg)) + '">Enquire on WhatsApp</a>';
    if (typeof dlg.showModal === "function") dlg.showModal();
  }

  function openBargainModal(item) {
    if (!item || !isSecondHandPhone(item)) return;
    activeBargainItem = item;
    var rule = calcBargainRule(item.price);
    activeMinOffer = rule.minAllowed;

    var dlg = $("bargain-dlg");
    $("bg-summary").innerHTML =
      "<strong>" + esc(item.title) + "</strong> &middot; Listed Price: <strong>" + rs(item.price) + "</strong>";
    $("bg-limit-info").innerHTML =
      "Price-based bargain limit: Offer can be up to <strong>" + rs(rule.maxCut) + "</strong> lower. " +
      "Minimum allowed offer for this phone is <strong>" + rs(rule.minAllowed) + "</strong>.";

    var offerInput = $("bg-offer");
    offerInput.min = String(rule.minAllowed);
    offerInput.max = String(rule.price);
    offerInput.step = "50";
    offerInput.value = String(rule.minAllowed);
    $("bg-err").textContent = "";

    if (typeof dlg.showModal === "function") dlg.showModal();
  }

  function draw() {
    var q = (($("q") && $("q").value) || "").trim().toLowerCase();
    var sortVal = ($("sort") && $("sort").value) || "newest";

    var filtered = P.filter(function (item) {
      if (!q) return true;
      var hay = ((item.title || "") + " " + (item.brand || "") + " " + (item.category || "") + " " + (item.specs || "")).toLowerCase();
      return hay.indexOf(q) !== -1;
    });

    if (sortVal === "a") {
      filtered.sort(function (a, b) { return Number(a.price || 0) - Number(b.price || 0); });
    } else if (sortVal === "d") {
      filtered.sort(function (a, b) { return Number(b.price || 0) - Number(a.price || 0); });
    }

    var buckets = { phones: [], covers: [], accessories: [] };
    filtered.forEach(function (item) {
      var b = classifyBucket(item);
      buckets[b].push(item);
    });

    var map = [
      { key: "phones", grid: "grid-phones", msg: "msg-phones", count: "count-phones", empty: "No second-hand phones match right now.", bargain: true },
      { key: "covers", grid: "grid-covers", msg: "msg-covers", count: "count-covers", empty: "No phone covers match right now.", bargain: false },
      { key: "accessories", grid: "grid-accessories", msg: "msg-accessories", count: "count-accessories", empty: "No phone accessories match right now.", bargain: false }
    ];

    map.forEach(function (cfg) {
      var items = buckets[cfg.key];
      var gridEl = $(cfg.grid);
      var msgEl = $(cfg.msg);
      var countEl = $(cfg.count);
      if (countEl) countEl.textContent = items.length + (items.length === 1 ? " item" : " items");
      if (gridEl) gridEl.innerHTML = items.map(function (it) { return renderCard(it, cfg.bargain); }).join("");
      if (msgEl) msgEl.textContent = items.length ? "" : cfg.empty;
    });
  }

  document.addEventListener("click", function (ev) {
    var viewBtn = ev.target.closest("[data-view]");
    if (viewBtn) {
      var id = viewBtn.getAttribute("data-view");
      var found = P.find(function (x) { return String(x.id) === String(id); });
      if (found) openProductModal(found);
      return;
    }

    var bgBtn = ev.target.closest("[data-bargain]");
    if (bgBtn) {
      var bid = bgBtn.getAttribute("data-bargain");
      var phoneItem = P.find(function (x) { return String(x.id) === String(bid); });
      if (phoneItem) openBargainModal(phoneItem);
    }
  });

  if ($("dlg-close")) $("dlg-close").onclick = function () { $("dlg").close(); };
  if ($("bg-close")) $("bg-close").onclick = function () { $("bargain-dlg").close(); };

  if ($("bg-min-btn")) {
    $("bg-min-btn").onclick = function () {
      if (activeMinOffer > 0) {
        $("bg-offer").value = String(activeMinOffer);
        $("bg-err").textContent = "";
      }
    };
  }

  var bgForm = $("bg-form");
  if (bgForm) {
    bgForm.onsubmit = function (ev) {
      ev.preventDefault();
      if (!activeBargainItem) return;
      var offerVal = Number($("bg-offer").value || 0);
      var listedPrice = Number(activeBargainItem.price || 0);

      if (offerVal < activeMinOffer) {
        $("bg-err").textContent =
          "Offer too low! Minimum allowed offer for this phone is " + rs(activeMinOffer) + ".";
        return;
      }
      if (offerVal > listedPrice) {
        $("bg-err").textContent =
          "Your offer is higher than listed price (" + rs(listedPrice) + ").";
        return;
      }

      $("bg-err").textContent = "";
      var cname = $("bg-name").value.trim();
      var cphone = $("bg-phone").value.trim();
      var msg =
        "Hi Tech with Jihan, Smart Bargain Offer:\n" +
        "Phone: " + activeBargainItem.title + "\n" +
        "Listed Price: " + rs(listedPrice) + "\n" +
        "My Offer: " + rs(offerVal) + "\n" +
        "Name: " + cname + "\n" +
        "Phone: " + cphone;

      window.open(waUrl(msg), "_blank", "noopener");
      $("bargain-dlg").close();
    };
  }

  var sellForm = $("sf");
  if (sellForm) {
    sellForm.onsubmit = function (ev) {
      ev.preventDefault();
      var f = new FormData(sellForm);
      var msg =
        "Hi Tech with Jihan, Sell Phone Request:\n" +
        "Name: " + f.get("name") + "\n" +
        "Phone: " + f.get("phone") + "\n" +
        "Model: " + f.get("model") + "\n" +
        "Condition: " + f.get("condition") + "\n" +
        "Expected Price: " + rs(f.get("expected_price")) + "\n" +
        "Box/Bill/Charger: " + f.get("accessories") + "\n" +
        "Details: " + (f.get("note") || "-");
      window.open(waUrl(msg), "_blank", "noopener");
    };
  }

  var repairForm = $("rf");
  if (repairForm) {
    repairForm.onsubmit = function (ev) {
      ev.preventDefault();
      var f = new FormData(repairForm);
      var msg =
        "Repair request\nName: " + f.get("name") +
        "\nPhone: " + f.get("phone") +
        "\nModel: " + f.get("model") +
        "\nService: " + f.get("service") +
        "\nProblem: " + (f.get("problem") || "-");
      window.open(waUrl(msg), "_blank", "noopener");
    };
  }

  if ($("q")) $("q").oninput = draw;
  if ($("sort")) $("sort").onchange = draw;

  loadSettings();

  if (sb) {
    sb.from("products").select("*").order("created_at", { ascending: false }).then(function (res) {
      if (!res.error && Array.isArray(res.data)) {
        P = res.data;
        draw();
      }
    }).catch(function () {
      draw();
    });
  } else {
    draw();
  }
})();
