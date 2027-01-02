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
  var CATALOG = { phones: [] };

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
    if (phone.spec) return phone.spec;
    return storageList(phone).map(function (s) { return s.size + " GB"; }).join(" · ");
  }
  function pctOff(mrp, price) {
    if (!mrp || !price || price >= mrp) return 0;
    return Math.round((mrp - price) / mrp * 100);
  }
  function waHref(name, storage, colour, condition) {
    var bits = [name];
    if (storage) bits.push(storage);
    if (colour) bits.push(colour);
    if (condition) bits.push(condition + " condition");
    return waLink("Hi " + SHOP + ", I want the " + bits.join(" · ") +
      ". Is it available, and what is the price?");
  }

  /* ---------- product photos ----------
     A listing can carry several photos. The first one is the card image; the rest
     show on the detail page as a thumbnail strip under the main photo. */
  function photoList(phone) {
    var list = [];
    var raw = phone && phone.images;
    if (raw && raw.length) {
      for (var i = 0; i < raw.length; i++) {
        var it = raw[i];
        if (!it) continue;
        if (typeof it === "string") { if (it) list.push({ src: it }); }
        else if (it.src) list.push(it);
      }
    }
    if (!list.length && phone && phone.image) list.push({ src: phone.image });
    return list;
  }

  function firstPhoto(phone) {
    var list = photoList(phone);
    return list.length ? list[0].src : "";
  }

  /* ---------- render the phone grid from the catalog ---------- */
  function defaultColourFor(phone, colours) {
    var preferred = phone && phone.defaultColour;
    return preferred && colours.indexOf(preferred) !== -1 ? preferred : (colours[0] || "");
  }

  function cardHtml(phone) {
    var slug = phone.slug;
    var storages = storageList(phone);
    var colours = phone.colours || [];
    var from = lowestGood(phone);
    var price = from ? (phone.mrp ? rupees(from) : "From " + rupees(from)) : "";
    var selectedColour = defaultColourFor(phone, colours);
    var wa = waHref(phone.name, storages[0] ? storages[0].size + " GB" : "", selectedColour ? nice(selectedColour) : "", DEFAULT_GRADE);
    var out = '<article class="pcard" data-price="' + (from || 0) + '" data-storage="' +
      esc(storages.map(function (s) { return s.size; }).join(" ")) +
      '" data-colour="' + esc(colours.join(" ")) + '" data-cat="" data-slug="' + esc(slug) + '">';
    var cover = firstPhoto(phone);
    out += '<div class="pcard__media"><img src="' + esc(cover) + '"' +
      (phone.imageWidth ? ' width="' + esc(phone.imageWidth) + '"' : "") +
      (phone.imageHeight ? ' height="' + esc(phone.imageHeight) + '"' : "") +
      ' alt="' + esc(phone.name) + ' second-hand phone at Tech With Jihan" loading="lazy" decoding="async"></div>';
    out += '<div class="pcard__body">';
    out += '<h3 class="pcard__name">' + esc(phone.name) + "</h3>";
    out += '<p class="pcard__spec">' + esc(specLine(phone)) + "</p>";
    out += '<div class="pcard__price">' + price + "</div>";
    if (phone.mrp && from) {
      out += '<p class="pcard__mrp"><s>' + rupees(phone.mrp) + "</s>" +
        '<span class="pcard__off">' + pctOff(phone.mrp, from) + "% off</span></p>";
      out += '<p class="pcard__gradeline">You save ' + rupees(phone.mrp - from) + "</p>";
    } else {
      out += '<p class="pcard__gradeline">Good condition price</p>';
    }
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

  function loadCatalog() {
    if (typeof fetch !== "function") return;
    fetch("catalog.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !data.phones || !data.phones.length) return;
        CATALOG = data;
        renderPhones();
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
      var shots = (item.gallery && item.gallery.length) ? item.gallery : (item.image ? [item.image] : []);
      var out = shots.length
        ? galleryHtml({ name: item.name, images: shots.map(function (src) { return { src: src }; }) })
        : '<div class="pdetail__media pdetail__media--empty"><span class="pdetail__nophoto">Photo coming soon</span></div>';
      out += '<div class="pdetail__body">';
      out += '<h1 class="pdetail__name">' + esc(item.name) + "</h1>";
      if (item.soldOut) out += '<p class="pdetail__soldout">Sold out</p>';
      if (item.intro) out += '<p class="pdetail__intro">' + esc(item.intro) + "</p>";
      if (item.price) {
        out += '<div class="pdetail__price">' + rupees(item.price) + "</div>";
        if (item.mrp && item.mrp > item.price) {
          out += '<p class="pdetail__mrp">MRP <s>' + rupees(item.mrp) + "</s>" +
            '<span class="pdetail__off">' + pctOff(item.mrp, item.price) + "% off</span></p>";
        } else {
          out += '<p class="pdetail__gradeline">' + (item.soldOut ? "Last price" : "Price at the shop") + "</p>";
        }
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

    function galleryHtml(phone) {
      var photos = photoList(phone);
      var alt = esc(phone.name) + " at Tech With Jihan";
      if (!photos.length) {
        return '<div class="pdetail__media pdetail__media--empty"><span class="pdetail__nophoto">Photo coming soon</span></div>';
      }
      if (photos.length === 1) {
        return '<div class="pdetail__media"><img src="' + esc(photos[0].src) + '" alt="' + alt + '"></div>';
      }
      var out = '<div class="pdetail__gallery">';
      out += '<div class="pdetail__media pdetail__media--frame">' +
        '<button type="button" class="pdetail__zoom" id="pdetail-zoom" aria-label="Open larger photo">' +
        '<img id="pdetail-photo" src="' + esc(photos[0].src) + '" alt="' + alt + '"></button>' +
        '<button type="button" class="pdetail__nav pdetail__nav--prev" id="pdetail-prev" aria-label="Previous photo">‹</button>' +
        '<button type="button" class="pdetail__nav pdetail__nav--next" id="pdetail-next" aria-label="Next photo">›</button>' +
        '<span class="pdetail__count" id="pdetail-count">1 / ' + photos.length + '</span>';
      out += "</div>";
      out += '<div class="pdetail__thumbs" role="tablist" aria-label="Product photos">';
      for (var i = 0; i < photos.length; i++) {
        out += '<button type="button" class="pthumb' + (i === 0 ? " is-on" : "") +
          '" role="tab" aria-selected="' + (i === 0 ? "true" : "false") +
          '" aria-label="Photo ' + (i + 1) + ' of ' + photos.length + '" data-src="' + esc(photos[i].src) + '">' +
          '<img src="' + esc(photos[i].src) + '" alt="" decoding="async"></button>';
      }
      out += "</div></div>";
      return out;
    }

    function lightboxOpen(src, alt) {
      var box = document.getElementById("lightbox");
      if (!box) {
        box = document.createElement("div");
        box.id = "lightbox";
        box.className = "lightbox";
        box.innerHTML = '<button type="button" class="lightbox__close" aria-label="Close larger photo">\u00d7</button>' +
          '<img alt="">';
        box.addEventListener("click", function (ev) {
          if (ev.target === box || (ev.target.classList && ev.target.classList.contains("lightbox__close"))) {
            lightboxClose();
          }
        });
        document.body.appendChild(box);
        document.addEventListener("keydown", function (ev) {
          if (ev.key === "Escape") lightboxClose();
        });
      }
      var img = box.querySelector("img");
      img.src = src;
      img.alt = alt || "";
      box.classList.add("is-open");
      document.body.classList.add("lightbox-open");
    }

    function lightboxClose() {
      var box = document.getElementById("lightbox");
      if (!box) return;
      box.classList.remove("is-open");
      document.body.classList.remove("lightbox-open");
    }

    function wireGallery(root) {
      if (!root) return;
      var main = root.querySelector("#pdetail-photo");
      var thumbs = root.querySelectorAll(".pthumb");
      var count = root.querySelector("#pdetail-count");
      var prev = root.querySelector("#pdetail-prev");
      var next = root.querySelector("#pdetail-next");
      var current = 0;

      function show(n) {
        if (!main || !thumbs.length) return;
        current = ((n % thumbs.length) + thumbs.length) % thumbs.length;
        main.src = thumbs[current].getAttribute("data-src");
        if (count) count.textContent = (current + 1) + " / " + thumbs.length;
        for (var j = 0; j < thumbs.length; j++) {
          var on = j === current;
          thumbs[j].classList.toggle("is-on", on);
          thumbs[j].setAttribute("aria-selected", on ? "true" : "false");
        }
        var strip = thumbs[current].parentNode;
        if (strip && strip.scrollTo) {
          var left = thumbs[current].offsetLeft - strip.offsetLeft;
          if (left < strip.scrollLeft ||
              left + thumbs[current].offsetWidth > strip.scrollLeft + strip.clientWidth) {
            strip.scrollTo({ left: left - 12, behavior: "smooth" });
          }
        }
      }

      for (var i = 0; i < thumbs.length; i++) {
        (function (btn, idx) {
          btn.addEventListener("click", function () { show(idx); });
        })(thumbs[i], i);
      }
      if (prev) prev.addEventListener("click", function () { show(current - 1); });
      if (next) next.addEventListener("click", function () { show(current + 1); });

      /* swipe the main photo left/right on a phone */
      var frame = root.querySelector(".pdetail__media--frame");
      if (frame) {
        var x0 = null, y0 = null;
        frame.addEventListener("touchstart", function (ev) {
          if (!ev.touches || ev.touches.length !== 1) { x0 = null; return; }
          x0 = ev.touches[0].clientX;
          y0 = ev.touches[0].clientY;
        }, { passive: true });
        frame.addEventListener("touchend", function (ev) {
          if (x0 === null) return;
          var t = ev.changedTouches && ev.changedTouches[0];
          var dx = t ? t.clientX - x0 : 0;
          var dy = t ? t.clientY - y0 : 0;
          x0 = null;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) {
            show(dx < 0 ? current + 1 : current - 1);
          }
        }, { passive: true });
      }

      var zoom = root.querySelector("#pdetail-zoom");
      if (zoom && main) {
        zoom.addEventListener("click", function () { lightboxOpen(main.src, main.alt); });
      }
    }

    function build(phone) {
      if (phone.standalone) return buildItem(phone);
      var storages = storageList(phone);
      var colours = phone.colours || [];
      var selectedColour = defaultColourFor(phone, colours);
      var good = lowestGood(phone);
      var out = galleryHtml(phone);
      out += '<div class="pdetail__body">';
      out += '<h1 class="pdetail__name">' + esc(phone.name) + "</h1>";
      if (good) {
        out += '<div class="pdetail__price">' + rupees(good) + "</div>";
        if (phone.mrp) {
          out += '<p class="pdetail__mrp">MRP <s>' + rupees(phone.mrp) + "</s>" +
            '<span class="pdetail__off">' + pctOff(phone.mrp, good) + "% off</span></p>";
          out += '<p class="pdetail__note">You save ' + rupees(phone.mrp - good) + " on this phone.</p>";
        } else {
          out += '<p class="pdetail__gradeline">Good condition price</p>';
          out += '<p class="pdetail__note">Premium rates are confirmed on WhatsApp. ' +
            "Storage or colour can also change the price.</p>";
        }
      }
      if (phone.intro) out += '<p class="pdetail__intro">' + esc(phone.intro) + "</p>";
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
          out += '<button type="button" class="pdopt' + (c === selectedColour ? " is-on" : "") +
            '" data-value="' + esc(c) + '" aria-pressed="' + (c === selectedColour ? "true" : "false") + '">' +
            '<span class="pdopt__dot" style="--dot:' + esc(DOTS[c] || "#cccccc") + '"></span>' +
            esc(nice(c)) + "</button>";
        });
        out += "</div></div>";
      }
      if (!phone.mrp && (storages.length || colours.length)) {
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
      if (phone.details && phone.details.length) {
        out += '<div class="pdetail__group"><h2>Details</h2><ul class="pdetail__details">';
        phone.details.forEach(function (line) {
          out += "<li>" + esc(line) + "</li>";
        });
        out += "</ul></div>";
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
        colour: defaultColourFor(phone, colours),
        condition: (hasOptions && !phone.mrp) ? DEFAULT_GRADE : ""
      };
      var cta = pane.querySelector("#pdetail-cta");
      var priceEl = pane.querySelector(".pdetail__price");
      var gradeLine = pane.querySelector(".pdetail__gradeline");
      var noteEl = pane.querySelector(".pdetail__note");

      function refresh() {
        if (priceEl && phone.mrp) {
          var mrpPrice = priceFor(phone.slug, state.storage, "good") || lowestGood(phone);
          if (mrpPrice) {
            priceEl.textContent = rupees(mrpPrice);
            if (gradeLine) gradeLine.innerHTML = "MRP <s>" + rupees(phone.mrp) + "</s>" +
              '<span class="pdetail__off">' + pctOff(phone.mrp, mrpPrice) + "% off</span>";
            if (noteEl) noteEl.textContent = "You save " + rupees(phone.mrp - mrpPrice) + " on this phone.";
          }
        } else if (priceEl) {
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
          mrp: Number(card.getAttribute("data-mrp")) || null,
          gallery: (card.getAttribute("data-gallery") || "").split("|").filter(function (t) { return t !== ""; }),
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
      wireGallery(pane);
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
    document.addEventListener("catalog:ready", function () {
      if (openSlug) { openDetail(openSlug); return; }
      sync();   /* a shared #/p/... link opened before the catalog arrived */
    });
    sync();
  })();

  loadCatalog();
})();

/* ---------------- installable app (manifest + service worker) ---------------- */
(function () {
  "use strict";

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(function () {
        /* the shop works fine without it */
      });
    });
  }

  var btn = document.getElementById("install-app");
  var tip = document.getElementById("install-tip");
  var tipClose = document.getElementById("install-tip-close");
  if (!btn) return;

  function installed() {
    var standalone = window.matchMedia && window.matchMedia("(display-mode: standalone)").matches;
    return standalone || window.navigator.standalone === true;
  }
  if (installed()) return;   /* already on the home screen */

  var deferred = null;
  var isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  window.addEventListener("beforeinstallprompt", function (ev) {
    ev.preventDefault();
    deferred = ev;
    btn.hidden = false;
  });

  window.addEventListener("appinstalled", function () {
    deferred = null;
    btn.hidden = true;
    if (tip) tip.hidden = true;
  });

  /* iOS never fires the prompt event, so the button leads to the Share hint */
  if (isIOS) btn.hidden = false;

  btn.addEventListener("click", function () {
    if (deferred) {
      deferred.prompt();
      deferred.userChoice.then(function (choice) {
        if (choice && choice.outcome === "accepted") btn.hidden = true;
        deferred = null;
      });
      return;
    }
    if (tip) tip.hidden = false;
  });

  if (tipClose) {
    tipClose.addEventListener("click", function () { tip.hidden = true; });
  }
})();

