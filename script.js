/* Tech With Jihan — tabs, filters, repair steps and the sell form.
   Everything renders from static HTML; this script only switches what is
   visible. With JavaScript off, all four views stay on the page. */

(function () {
  "use strict";

  var WA_NUMBER = "917439096206";
  var SHOP = "Tech With Jihan";
  var VIEWS = ["mobile", "accessories", "repair", "sell"];

  function waLink(text) {
    return "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(text);
  }

  /* ---------------- tabs / hash routing ---------------- */
  document.body.classList.add("js");

  var viewEls = Array.prototype.slice.call(document.querySelectorAll("section.view[data-view]"));
  var tabEls = Array.prototype.slice.call(document.querySelectorAll(".tab[data-view]"));

  function currentView() {
    var h = (location.hash || "").replace(/^#\/?/, "");
    return VIEWS.indexOf(h) > -1 ? h : "mobile";
  }

  function showView(name, scroll) {
    viewEls.forEach(function (el) {
      var on = el.getAttribute("data-view") === name;
      el.classList.toggle("is-active", on);
      el.hidden = !on;
    });
    tabEls.forEach(function (t) {
      if (t.getAttribute("data-view") === name) t.setAttribute("aria-current", "page");
      else t.removeAttribute("aria-current");
    });
    if (scroll) window.scrollTo(0, 0);
  }

  showView(currentView(), false);
  window.addEventListener("hashchange", function () {
    showView(currentView(), true);
  });

  /* ---------------- price helpers ---------------- */
  function rupees(n) {
    return "₹" + Number(n).toLocaleString("en-IN");
  }

  /* ---------------- listing filters ---------------- */
  var GRID_REFRESH = {};

  function setupFilters(opts) {
    var grid = document.getElementById(opts.grid);
    if (!grid) return;
    function cardsNow() {
      return Array.prototype.slice.call(grid.querySelectorAll(".pcard"));
    }
    var countEl = document.getElementById(opts.count);
    var emptyEl = document.getElementById(opts.empty);
    var sortEl = document.getElementById(opts.sort);
    var clearEl = emptyEl ? emptyEl.querySelector("button") : null;
    var state = { storage: "all", colour: "all", cat: "all" };
    var groupEls = {};

    Array.prototype.forEach.call(
      document.querySelectorAll('[data-filter-group="' + opts.group + '"] .chip'),
      function (chip) {
        var key = chip.getAttribute("data-key");
        (groupEls[key] = groupEls[key] || []).push(chip);
        chip.addEventListener("click", function () {
          state[key] = chip.getAttribute("data-value");
          groupEls[key].forEach(function (c) {
            c.setAttribute("aria-pressed", String(c === chip));
          });
          apply();
        });
      }
    );

    function matches(card) {
      if (state.storage !== "all") {
        var stor = (card.getAttribute("data-storage") || "").split(" ");
        if (stor.indexOf(state.storage) < 0) return false;
      }
      if (state.colour !== "all") {
        var cols = (card.getAttribute("data-colour") || "").split(" ");
        if (cols.indexOf(state.colour) < 0) return false;
      }
      if (state.cat !== "all") {
        if (card.getAttribute("data-cat") !== state.cat) return false;
      }
      return true;
    }

    function apply() {
      var cards = cardsNow();
      var shown = 0;
      cards.forEach(function (card) {
        var on = matches(card);
        card.hidden = !on;
        if (on) shown++;
      });
      if (sortEl) {
        var dir = sortEl.value;
        if (dir === "asc" || dir === "desc") {
          cards
            .slice()
            .sort(function (a, b) {
              var d = Number(a.getAttribute("data-price")) - Number(b.getAttribute("data-price"));
              return dir === "asc" ? d : -d;
            })
            .forEach(function (card) {
              grid.appendChild(card);
            });
        }
      }
      if (countEl) {
        countEl.textContent = shown + (shown === 1 ? opts.unitOne : opts.unitMany);
      }
      if (emptyEl) emptyEl.classList.toggle("is-on", shown === 0);
    }

    GRID_REFRESH[opts.grid] = apply;
    if (sortEl) sortEl.addEventListener("change", apply);
    if (clearEl) {
      clearEl.addEventListener("click", function () {
        state.storage = "all";
        state.colour = "all";
        state.cat = "all";
        Object.keys(groupEls).forEach(function (key) {
          groupEls[key].forEach(function (c) {
            c.setAttribute("aria-pressed", String(c.getAttribute("data-value") === "all"));
          });
        });
        apply();
      });
    }
    apply();
  }

  setupFilters({ grid: "grid-mobile", count: "count-mobile", empty: "empty-mobile", sort: "sort-mobile", group: "mobile", unitOne: " phone", unitMany: " phones" });
  setupFilters({ grid: "grid-acc", count: "count-acc", empty: "empty-acc", sort: "sort-acc", group: "acc", unitOne: " item", unitMany: " items" });

  /* ---------------- repair: model, then repair ---------------- */
  (function repair() {
    var modelWrap = document.getElementById("model-opts");
    if (!modelWrap) return;
    var typeWrap = document.getElementById("type-opts");
    var step2 = document.getElementById("rstep2");
    var otherBox = document.getElementById("r-other");
    var otherInput = document.getElementById("r-other-input");
    var sumEl = document.getElementById("r-sum");
    var hintEl = document.getElementById("r-hint");
    var sendEl = document.getElementById("r-send");
    var state = { model: "", type: "" };

    function modelLabel() {
      if (state.model === "Other model") {
        var typed = (otherInput && otherInput.value || "").trim();
        return typed ? typed : "";
      }
      return state.model;
    }

    function update() {
      var model = modelLabel();
      var type = state.type;
      var parts = [];
      if (model) parts.push(model);
      if (type) parts.push(type);

      if (sumEl) sumEl.textContent = parts.length ? parts.join(" · ") : "Nothing selected yet";

      if (hintEl) {
        if (!model && !type) hintEl.textContent = "Choose a model to start";
        else if (!model) hintEl.textContent = "Choose your phone model above";
        else if (!type) hintEl.textContent = "Now choose what needs fixing";
        else hintEl.textContent = "Quote on WhatsApp";
      }

      if (step2) {
        var unlocked = !!model;
        step2.classList.toggle("is-locked", !unlocked);
        step2.setAttribute("aria-disabled", String(!unlocked));
      }

      if (sendEl) {
        var ready = !!model && !!type;
        sendEl.classList.toggle("is-off", !ready);
        if (ready) {
          sendEl.href = waLink(
            "Hi " + SHOP + ", I need a repair.\nModel: " + model + "\nRepair: " + type + "\nCan you give me a quote?"
          );
        } else {
          sendEl.setAttribute("href", "#");
        }
      }
    }

    Array.prototype.forEach.call(modelWrap.querySelectorAll(".opt"), function (btn) {
      btn.addEventListener("click", function () {
        state.model = btn.getAttribute("data-model");
        Array.prototype.forEach.call(modelWrap.querySelectorAll(".opt"), function (b) {
          b.setAttribute("aria-pressed", String(b === btn));
        });
        var isOther = state.model === "Other model";
        if (otherBox) otherBox.hidden = !isOther;
        if (isOther && otherInput) setTimeout(function () { otherInput.focus(); }, 30);
        update();
      });
    });

    if (otherInput) otherInput.addEventListener("input", update);

    Array.prototype.forEach.call(typeWrap.querySelectorAll(".opt"), function (btn) {
      btn.addEventListener("click", function () {
        state.type = btn.getAttribute("data-type");
        Array.prototype.forEach.call(typeWrap.querySelectorAll(".opt"), function (b) {
          b.setAttribute("aria-pressed", String(b === btn));
        });
        update();
      });
    });

    update();
  })();

  /* ---------------- sell: two-step form ---------------- */
  (function sell() {
    var form = document.getElementById("sell-form");
    if (!form) return;
    var steps = Array.prototype.slice.call(form.querySelectorAll("[data-wstep]"));
    var dots = Array.prototype.slice.call(document.querySelectorAll(".wiz__dot"));
    var label = document.getElementById("wiz-label");
    var next = document.getElementById("wiz-next");
    var back = document.getElementById("wiz-back");
    var err = document.getElementById("sell-err");
    var storageInput = document.getElementById("s-storage-value");
    var storageWrap = document.getElementById("s-storage");
    var step = 1;

    function setStep(n) {
      step = n;
      steps.forEach(function (el) {
        el.hidden = Number(el.getAttribute("data-wstep")) !== n;
      });
      dots.forEach(function (d, i) {
        d.classList.toggle("is-on", i < n);
      });
      if (label) label.textContent = n === 1 ? "Step 1 of 2 · Your phone" : "Step 2 of 2 · Price and contact";
      if (err) err.classList.remove("is-on");
    }

    function showErr(msg) {
      if (!err) return;
      err.textContent = msg;
      err.classList.add("is-on");
    }

    if (storageWrap) {
      Array.prototype.forEach.call(storageWrap.querySelectorAll(".chip"), function (chip) {
        chip.addEventListener("click", function () {
          Array.prototype.forEach.call(storageWrap.querySelectorAll(".chip"), function (c) {
            c.setAttribute("aria-pressed", String(c === chip));
          });
          if (storageInput) storageInput.value = chip.getAttribute("data-value");
        });
      });
    }

    if (next) {
      next.addEventListener("click", function () {
        var model = form.querySelector('[name="model"]');
        if (!model || !model.value.trim()) {
          showErr("Please enter the phone model.");
          if (model) model.focus();
          return;
        }
        setStep(2);
        var price = form.querySelector('[name="price"]');
        if (price) price.focus();
      });
    }

    if (back) back.addEventListener("click", function () { setStep(1); });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var data = new FormData(form);
      var model = String(data.get("model") || "").trim();
      if (!model) {
        setStep(1);
        showErr("Please enter the phone model.");
        return;
      }
      var lines = ["Hi " + SHOP + ", I want to sell my phone.", "Model: " + model];
      var storage = String(data.get("storage") || "").trim();
      var colour = String(data.get("colour") || "").trim();
      var condition = String(data.get("condition") || "").trim();
      var price = String(data.get("price") || "").trim();
      var name = String(data.get("name") || "").trim();
      if (storage) lines.push("Storage: " + storage);
      if (colour) lines.push("Colour: " + colour);
      if (condition) lines.push("Condition: " + condition);
      if (price) lines.push("Expected price: Rs " + price);
      if (name) lines.push("Name: " + name);
      lines.push("Is this something you would buy?");
      window.open(waLink(lines.join("\n")), "_blank", "noopener");
    });

    setStep(1);
  })();

  /* ---------------- catalog: phones, photos and condition prices ---------------- */
  var CATALOG = { phones: [], accessories: [] };

  var DOTS = {
    red: "#c8102e", "rose-gold": "#e3c0ad", gold: "#e6d3a3", silver: "#d7d9dd",
    black: "#1c1c1e", "jet-black": "#0d0d0d", "space-grey": "#5b5f66", white: "#f4f4f4",
    green: "#a9c9a4", yellow: "#f2e39b", purple: "#cbb6d6", starlight: "#efe4d8",
    midnight: "#2b3242", blue: "#33548f", pink: "#f0c6cf"
  };

  var GRADES = [
    { name: "Premium", note: "Top quality, fully checked" },
    { name: "Good", note: "Decent condition, works well" }
  ];
  var DEFAULT_GRADE = "Good";

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function nice(code) {
    return String(code).replace(/-/g, " ").replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); });
  }
  function rupees(n) { return "₹" + Number(n).toLocaleString("en-IN"); }
  function slugify(s) {
    return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }
  function listOf(value) {
    return (value || "").split(" ").filter(function (s) { return s !== ""; });
  }
  function phoneBySlug(slug) {
    for (var i = 0; i < CATALOG.phones.length; i++) {
      if (CATALOG.phones[i].slug === slug) return CATALOG.phones[i];
    }
    return null;
  }
  /* ---------- accessories (same catalog file as the phones) ---------- */
  var SHIELD_SVG = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 4.5 6v6c0 4.4 3.2 8.2 7.5 9 4.3-.8 7.5-4.6 7.5-9V6L12 3Z"/><path d="M9.5 12.2l1.8 1.8 3.4-3.6"/></svg>';

  function accessoryBySlug(slug) {
    var list = CATALOG.accessories || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].slug === slug) return list[i];
    }
    return null;
  }
  function categoryLabel(cat) {
    if (cat === "glass") return "Tempered glass";
    if (cat === "earbuds") return "Earbuds";
    if (cat === "cables") return "Cables";
    return nice(cat || "");
  }
  /* Discount is worked out from the MRP, never typed: whole percent, rounded down. */
  function offPct(item) {
    var price = Number(item && item.price), mrp = Number(item && item.mrp);
    if (!price || !mrp || mrp <= price) return 0;
    return Math.floor((mrp - price) * 100 / mrp);
  }
  function accPriceHtml(item) {
    var out = rupees(item.price);
    var off = offPct(item);
    if (off) {
      out += ' <s class="pcard__mrp">' + rupees(item.mrp) + '</s>' +
        '<span class="pcard__off">' + off + '% off</span>';
    }
    return out;
  }

  function accWaHref(item) {
    if (item.soldOut) {
      return waLink("Hi " + SHOP + ", the " + item.name +
        " shows sold out. Do you have something similar?");
    }
    return waLink("Hi " + SHOP + ", I want the " + item.name +
      (item.price ? " at " + rupees(item.price) : "") + ". Is it available?");
  }

  function storageList(phone) {
    return (phone && phone.storages ? phone.storages : []).map(function (s) {
      return typeof s === "string" ? { size: s, prices: {} } : s;
    });
  }
  function priceFor(slug, size, grade) {
    var phone = phoneBySlug(slug);
    if (!phone) return null;
    var list = storageList(phone);
    for (var i = 0; i < list.length; i++) {
      if (String(list[i].size) === String(size)) {
        var v = list[i].prices ? list[i].prices[String(grade).toLowerCase()] : null;
        return typeof v === "number" && v > 0 ? v : null;
      }
    }
    return null;
  }
  function lowestGood(phone) {
    var best = null;
    storageList(phone).forEach(function (s) {
      var v = s.prices ? s.prices.good : null;
      if (typeof v === "number" && v > 0 && (best === null || v < best)) best = v;
    });
    return best;
  }
  function specLine(phone) {
    return storageList(phone).map(function (s) { return s.size + " GB"; }).join(" · ");
  }
  function waHref(name, storage, colour, condition) {
    var bits = [name];
    if (storage) bits.push(storage);
    if (colour) bits.push(colour);
    if (condition) bits.push(condition + " condition");
    return waLink("Hi " + SHOP + ", I want the " + bits.join(" · ") +
      ". Is it available, and what is the price?");
  }

  /* ---------- render the phone grid from the catalog ---------- */
  function cardHtml(phone) {
    var slug = phone.slug;
    var storages = storageList(phone);
    var colours = phone.colours || [];
    var from = lowestGood(phone);
    var price = from ? "From " + rupees(from) : "";
    var wa = waHref(phone.name, storages[0] ? storages[0].size + " GB" : "", colours[0] ? nice(colours[0]) : "", DEFAULT_GRADE);
    var out = '<article class="pcard" data-price="' + (from || 0) + '" data-storage="' +
      esc(storages.map(function (s) { return s.size; }).join(" ")) +
      '" data-colour="' + esc(colours.join(" ")) + '" data-cat="" data-slug="' + esc(slug) + '">';
    out += '<div class="pcard__media"><img src="' + esc(phone.image) + '"' +
      (phone.imageWidth ? ' width="' + esc(phone.imageWidth) + '"' : "") +
      (phone.imageHeight ? ' height="' + esc(phone.imageHeight) + '"' : "") +
      ' alt="' + esc(phone.name) + ' second-hand phone at Tech With Jihan" loading="lazy" decoding="async"></div>';
    out += '<div class="pcard__body">';
    out += '<h3 class="pcard__name">' + esc(phone.name) + "</h3>";
    out += '<p class="pcard__spec">' + esc(specLine(phone)) + "</p>";
    out += '<div class="pcard__price">' + price + "</div>";
    out += '<p class="pcard__gradeline">Good condition price</p>';
    out += '<a class="btn btn--wa" href="' + esc(wa) + '" aria-label="Ask on WhatsApp for ' + esc(phone.name) + '">' +
      '<span>Ask on WhatsApp</span></a>';
    out += "</div></article>";
    return out;
  }

  function renderPhones() {
    var grid = document.getElementById("grid-mobile");
    if (!grid || !CATALOG.phones.length) return;
    var html = "";
    CATALOG.phones.forEach(function (phone) { html += cardHtml(phone); });
    grid.innerHTML = html;
    if (GRID_REFRESH["grid-mobile"]) GRID_REFRESH["grid-mobile"]();
  }

  /* ---------- render the accessory shelf from the same catalog ---------- */
  function accCardHtml(item) {
    var details = (item.details || []).join("|");
    var tag = item.soldOut ? '<span class="tag">Sold out</span>' : "";
    var media;
    if (item.image) {
      media = '<div class="pcard__media"><img src="' + esc(item.image) + '"' +
        (item.imageWidth ? ' width="' + esc(item.imageWidth) + '"' : "") +
        (item.imageHeight ? ' height="' + esc(item.imageHeight) + '"' : "") +
        ' alt="' + esc(item.name) + ' at Tech With Jihan" loading="lazy" decoding="async">' +
        tag + "</div>";
    } else {
      media = '<div class="pcard__media pcard__media--empty"' +
        (tag ? "" : ' aria-hidden="true"') + ">" + SHIELD_SVG +
        "<span>" + esc(categoryLabel(item.category)) + "</span>" + tag + "</div>";
    }
    var out = '<article class="pcard" data-price="' + (item.price || 0) +
      '" data-storage="" data-colour="" data-cat="' + esc(item.category || "") +
      '" data-slug="' + esc(item.slug) + '" data-intro="' + esc(item.intro || "") +
      '" data-details="' + esc(details) + '">';
    out += media;
    out += '<div class="pcard__body">';
    out += '<h3 class="pcard__name">' + esc(item.name) + "</h3>";
    if (item.spec) out += '<p class="pcard__spec">' + esc(item.spec) + "</p>";
    if (item.condition) out += '<p class="pcard__cond">' + esc(item.condition) + "</p>";
    if (item.price) out += '<div class="pcard__price">' + accPriceHtml(item) + "</div>";
    out += '<a class="btn btn--wa" href="' + esc(accWaHref(item)) + '" aria-label="' +
      (item.soldOut ? "Ask for something similar to " : "Ask on WhatsApp for ") +
      esc(item.name) + '"><span>' + (item.soldOut ? "Ask for similar" : "Ask on WhatsApp") +
      "</span></a>";
    out += "</div></article>";
    return out;
  }

  function renderAccessories() {
    var grid = document.getElementById("grid-acc");
    if (!grid) return;
    var html = "";
    (CATALOG.accessories || []).forEach(function (item) { html += accCardHtml(item); });
    grid.innerHTML = html;
    if (GRID_REFRESH["grid-acc"]) GRID_REFRESH["grid-acc"]();
  }

  function loadCatalog() {
    if (typeof fetch !== "function") return;
    fetch("catalog.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data) return;
        CATALOG = { phones: data.phones || [], accessories: data.accessories || [] };
        renderPhones();
        renderAccessories();
        document.dispatchEvent(new CustomEvent("catalog:ready"));
      })
      .catch(function () { /* keep the cards already in the page */ });
  }

  /* ---------- product detail view ---------- */
  (function productDetail() {
    var overlay = document.getElementById("pdetail");
    var pane = document.getElementById("pdetail-body");
    var backBtn = document.getElementById("pdetail-back");
    if (!overlay || !pane) return;

    var lastList = "#mobile";
    var openSlug = "";

    function slugFromCard(card) {
      var s = card.getAttribute("data-slug");
      if (s) return s;
      var nameEl = card.querySelector(".pcard__name");
      return nameEl ? slugify(nameEl.textContent.trim()) : "";
    }

    function cardForSlug(slug) {
      var cards = document.querySelectorAll(".pcard");
      for (var i = 0; i < cards.length; i++) {
        if (slugFromCard(cards[i]) === slug) return cards[i];
      }
      return null;
    }

    /* delegated: works for cards rendered later too */
    document.addEventListener("click", function (ev) {
      var card = ev.target.closest ? ev.target.closest(".pcard") : null;
      if (!card) return;
      if (ev.target.closest("a")) return;
      var slug = slugFromCard(card);
      if (slug) location.hash = "p/" + slug;
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key !== "Enter" && ev.key !== " " && ev.key !== "Spacebar") return;
      var card = document.activeElement && document.activeElement.classList &&
        document.activeElement.classList.contains("pcard") ? document.activeElement : null;
      if (!card) return;
      ev.preventDefault();
      var slug = slugFromCard(card);
      if (slug) location.hash = "p/" + slug;
    });
    document.addEventListener("focusin", function (ev) {
      var card = ev.target.closest ? ev.target.closest(".pcard") : null;
      if (card && !card.hasAttribute("tabindex")) card.setAttribute("tabindex", "0");
    });

    /* Detail page for a non-catalog item (accessories): photo, name, spec,
       condition, price and the item's own WhatsApp link. No storage/colour/grade. */
    function buildItem(item) {
      var out = '<div class="pdetail__media' + (item.image ? "" : " pdetail__media--empty") + '">';
      out += item.image
        ? '<img src="' + esc(item.image) + '" alt="' + esc(item.name) + ' at Tech With Jihan">'
        : '<span class="pdetail__nophoto">Photo coming soon</span>';
      out += "</div>";
      out += '<div class="pdetail__body">';
      out += '<h1 class="pdetail__name">' + esc(item.name) + "</h1>";
      if (item.soldOut) out += '<p class="pdetail__soldout">Sold out</p>';
      if (item.intro) out += '<p class="pdetail__intro">' + esc(item.intro) + "</p>";
      if (item.price) {
        var off = offPct(item);
        out += '<div class="pdetail__price">' + rupees(item.price) +
          (off ? ' <s class="pdetail__mrp">' + rupees(item.mrp) + "</s>" : "") + "</div>";
        out += '<p class="pdetail__gradeline">' + (item.soldOut ? "Last price" : "Price at the shop") +
          (off ? " · " + off + "% off" : "") + "</p>";
      }
      if (item.spec) out += '<p class="pdetail__spec">' + esc(item.spec) + "</p>";
      if (item.condition) out += '<p class="pdetail__cond">' + esc(item.condition) + "</p>";
      if (item.details && item.details.length) {
        out += '<div class="pdetail__group"><h2>Details</h2><ul class="pdetail__details">';
        item.details.forEach(function (line) {
          out += "<li>" + esc(line) + "</li>";
        });
        out += "</ul></div>";
      }
      out += '<a class="btn btn--wa pdetail__cta" id="pdetail-cta" href="' + esc(item.ctaHref || "#") + '">' +
        (item.soldOut ? "Ask for something similar" : "Ask on WhatsApp") + "</a>";
      out += '<a class="pdetail__call" href="tel:+917439096206">Or call the shop: +91 74390 96206</a>';
      out += '<p class="pdetail__hint">' + (item.soldOut
        ? "This one is gone. Message us - we usually have something close."
        : "Stock changes daily. Message us to check this item.") + "</p>";
      out += "</div>";
      return out;
    }

    function build(phone) {
      if (phone.standalone) return buildItem(phone);
      var storages = storageList(phone);
      var colours = phone.colours || [];
      var good = lowestGood(phone);
      var out = '<div class="pdetail__media"><img src="' + esc(phone.image) + '" alt="' +
        esc(phone.name) + ' second-hand phone at Tech With Jihan"></div>';
      out += '<div class="pdetail__body">';
      out += '<h1 class="pdetail__name">' + esc(phone.name) + "</h1>";
      if (good) {
        out += '<div class="pdetail__price">' + rupees(good) + "</div>";
        out += '<p class="pdetail__gradeline">Good condition price</p>';
        out += '<p class="pdetail__note">Premium rates are confirmed on WhatsApp. ' +
          "Storage or colour can also change the price.</p>";
      }
      if (storages.length) {
        out += '<div class="pdetail__group"><h2>Storage</h2><div class="pdetail__opts" data-group="storage">';
        storages.forEach(function (s, i) {
          out += '<button type="button" class="pdopt' + (i === 0 ? " is-on" : "") +
            '" data-value="' + esc(s.size) + '" aria-pressed="' + (i === 0 ? "true" : "false") + '">' +
            esc(s.size) + " GB</button>";
        });
        out += "</div></div>";
      }
      if (colours.length) {
        out += '<div class="pdetail__group"><h2>Colour</h2><div class="pdetail__opts" data-group="colour">';
        colours.forEach(function (c, i) {
          out += '<button type="button" class="pdopt' + (i === 0 ? " is-on" : "") +
            '" data-value="' + esc(c) + '" aria-pressed="' + (i === 0 ? "true" : "false") + '">' +
            '<span class="pdopt__dot" style="--dot:' + esc(DOTS[c] || "#cccccc") + '"></span>' +
            esc(nice(c)) + "</button>";
        });
        out += "</div></div>";
      }
      if (storages.length || colours.length) {
        out += '<div class="pdetail__group"><h2>Condition</h2><div class="pdetail__opts" data-group="condition">';
        GRADES.forEach(function (g) {
          var on = g.name === DEFAULT_GRADE;
          out += '<button type="button" class="pdopt pdgrade' + (on ? " is-on" : "") +
            '" data-value="' + esc(g.name) + '" aria-pressed="' + (on ? "true" : "false") + '">' +
            "<b>" + esc(g.name) + "</b>" +
            '<span class="pdgrade__note">' + esc(g.note) + "</span></button>";
        });
        out += "</div></div>";
      }
      out += '<a class="btn btn--wa pdetail__cta" id="pdetail-cta" href="#">Ask on WhatsApp</a>';
      out += '<a class="pdetail__call" href="tel:+917439096206">Or call the shop: +91 74390 96206</a>';
      out += '<p class="pdetail__hint">Stock changes daily. Message us to check this model.</p>';
      out += "</div>";
      return out;
    }

    function wire(phone) {
      /* Accessories keep the WhatsApp link written on their own card. */
      if (phone.standalone) return;
      var storages = storageList(phone);
      var colours = phone.colours || [];
      var hasOptions = storages.length > 0 || colours.length > 0;
      var state = {
        storage: storages[0] ? storages[0].size : "",
        colour: colours[0] || "",
        condition: hasOptions ? DEFAULT_GRADE : ""
      };
      var cta = pane.querySelector("#pdetail-cta");
      var priceEl = pane.querySelector(".pdetail__price");
      var gradeLine = pane.querySelector(".pdetail__gradeline");
      var noteEl = pane.querySelector(".pdetail__note");

      function refresh() {
        if (priceEl) {
          var gradePrice = state.condition ? priceFor(phone.slug, state.storage, state.condition) : null;
          if (gradePrice) {
            priceEl.textContent = rupees(gradePrice);
            if (gradeLine) gradeLine.textContent = state.condition + " condition price";
            if (noteEl) {
              noteEl.textContent = "Colour does not change the price. Message us on WhatsApp to confirm stock.";
            }
          } else {
            priceEl.textContent = "Price on WhatsApp";
            if (gradeLine) gradeLine.textContent = "";
            if (noteEl) {
              noteEl.textContent = "Is storage aur condition ka rate WhatsApp par confirm hota hai.";
            }
          }
        }
        if (!cta) return;
        cta.setAttribute("href", waHref(
          phone.name,
          state.storage ? state.storage + " GB" : "",
          state.colour ? nice(state.colour) : "",
          state.condition
        ));
      }

      Array.prototype.forEach.call(pane.querySelectorAll(".pdopt"), function (btn) {
        btn.addEventListener("click", function () {
          var wrap = btn.parentNode;
          var group = wrap.getAttribute("data-group");
          if (group) state[group] = btn.getAttribute("data-value");
          Array.prototype.forEach.call(wrap.querySelectorAll(".pdopt"), function (b) {
            b.classList.toggle("is-on", b === btn);
            b.setAttribute("aria-pressed", String(b === btn));
          });
          refresh();
        });
      });
      refresh();
    }

    function openDetail(slug) {
      var phone = phoneBySlug(slug);
      var card = cardForSlug(slug);
      if (!phone && !card) return false;
      if (!phone) {
        /* An accessory from catalog.json: its own spec, condition, price,
           sold-out state and details, instead of the phone options. */
        var acc = accessoryBySlug(slug);
        if (acc) {
          phone = {
            standalone: true,
            slug: acc.slug,
            name: acc.name,
            image: acc.image || "",
            spec: acc.spec || "",
            condition: acc.condition || "",
            price: acc.price || null,
            mrp: acc.mrp || null,
            soldOut: !!acc.soldOut,
            ctaHref: accWaHref(acc),
            intro: acc.intro || "",
            details: (acc.details || []).slice(),
            storages: [],
            colours: [],
            prices: {}
          };
        }
      }
      if (!phone) {
        /* Not a phone in catalog.json - an accessory card, built straight from the
           card's own markup so its spec, condition, price and WhatsApp link carry over. */
        var waLink = card.querySelector("a.btn--wa");
        var tagEl = card.querySelector(".tag");
        phone = {
          standalone: true,
          slug: slug,
          name: (card.querySelector(".pcard__name") || {}).textContent || slug,
          image: (card.querySelector(".pcard__media img") || {}).src || "",
          spec: (card.querySelector(".pcard__spec") || {}).textContent || "",
          condition: (card.querySelector(".pcard__cond") || {}).textContent || "",
          price: Number(card.getAttribute("data-price")) || null,
          soldOut: !!(tagEl && /sold\s*out/i.test(tagEl.textContent || "")),
          ctaHref: waLink ? waLink.getAttribute("href") : "",
          intro: card.getAttribute("data-intro") || "",
          details: (card.getAttribute("data-details") || "").split("|").filter(function (t) { return t !== ""; }),
          storages: [],
          colours: [],
          prices: {}
        };
      }
      pane.innerHTML = build(phone);
      overlay.hidden = false;
      document.body.classList.add("pd-open");
      var scroller = overlay.querySelector(".pdetail__scroll");
      if (scroller) scroller.scrollTop = 0;
      openSlug = slug;
      wire(phone);
      return true;
    }

    function closeDetail() {
      if (overlay.hidden) { openSlug = ""; return; }
      overlay.hidden = true;
      document.body.classList.remove("pd-open");
      pane.innerHTML = "";
      openSlug = "";
    }

    function goBack() { location.hash = lastList.replace(/^#/, ""); }

    function sync() {
      var h = (location.hash || "").replace(/^#\/?/, "");
      if (h.indexOf("p/") === 0) {
        if (!openDetail(h.slice(2))) closeDetail();
      } else {
        lastList = "#" + (VIEWS.indexOf(h) > -1 ? h : "mobile");
        closeDetail();
      }
    }

    if (backBtn) backBtn.addEventListener("click", goBack);
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && openSlug) goBack();
    });
    window.addEventListener("hashchange", sync);
    /* The catalog also renders the accessory cards, so a deep link straight to an
       accessory detail (#p/<slug>) only resolves once the catalog has arrived. */
    document.addEventListener("catalog:ready", function () { sync(); });
    sync();
  })();

  loadCatalog();
})();
