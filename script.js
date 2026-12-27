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
  function setupFilters(opts) {
    var grid = document.getElementById(opts.grid);
    if (!grid) return;
    var cards = Array.prototype.slice.call(grid.querySelectorAll(".pcard"));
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

  /* ---------------- condition prices (prices.json) ---------------- */
  var PRICES = { phones: {} };

  function priceFor(slug, grade) {
    var entry = PRICES && PRICES.phones ? PRICES.phones[slug] : null;
    if (!entry) return null;
    var v = entry[String(grade).toLowerCase()];
    return typeof v === "number" && v > 0 ? v : null;
  }

  function loadPrices() {
    if (typeof fetch !== "function") return;
    fetch("prices.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !data.phones) return;
        PRICES = data;
        document.dispatchEvent(new CustomEvent("prices:ready"));
      })
      .catch(function () { /* keep the prices already in the page */ });
  }

  /* ---------------- product detail view ---------------- */
  (function productDetail() {
    var overlay = document.getElementById("pdetail");
    var pane = document.getElementById("pdetail-body");
    var backBtn = document.getElementById("pdetail-back");
    if (!overlay || !pane) return;

    var cards = Array.prototype.slice.call(document.querySelectorAll(".pcard"));
    if (!cards.length) return;

    var DOTS = {
      red: "#c8102e", "rose-gold": "#e3c0ad", gold: "#e6d3a3", silver: "#d7d9dd",
      black: "#1c1c1e", "jet-black": "#0d0d0d", "space-grey": "#5b5f66", white: "#f4f4f4",
      green: "#a9c9a4", yellow: "#f2e39b", purple: "#cbb6d6", starlight: "#efe4d8",
      midnight: "#2b3242", blue: "#33548f", pink: "#f0c6cf"
    };

    var GRADES = [
      { name: "Premium", note: "Top quality, fully checked" },
      { name: "Good", note: "Decent condition, works well" },
      { name: "Fair", note: "Low grade, works but shows wear" }
    ];
    var DEFAULT_GRADE = "Good";

    var bySlug = {};
    var lastList = "#mobile";
    var openSlug = "";

    function slugify(s) {
      return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    }
    function nice(code) {
      return String(code).replace(/-/g, " ").replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); });
    }
    function rupees(n) { return "₹" + Number(n).toLocaleString("en-IN"); }
    function esc(s) {
      return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }
    function listOf(value) {
      return (value || "").split(" ").filter(function (s) { return s !== ""; });
    }

    function applyCardPrices() {
      cards.forEach(function (card) {
        var nameEl = card.querySelector(".pcard__name");
        if (!nameEl) return;
        var good = priceFor(slugify(nameEl.textContent.trim()), "Good");
        if (!good) return;
        var priceEl = card.querySelector(".pcard__price");
        if (priceEl) priceEl.textContent = rupees(good);
        card.setAttribute("data-price", String(good));
      });
    }
    document.addEventListener("prices:ready", applyCardPrices);

    cards.forEach(function (card) {
      var nameEl = card.querySelector(".pcard__name");
      if (!nameEl) return;
      var name = nameEl.textContent.trim();
      var slug = slugify(name);
      if (!slug || bySlug[slug]) return;
      bySlug[slug] = card;
      card.setAttribute("tabindex", "0");
      card.setAttribute("role", "link");
      card.setAttribute("aria-label", "Open details for " + name);
      card.addEventListener("click", function (ev) {
        if (ev.target.closest && ev.target.closest("a")) return;
        location.hash = "p/" + slug;
      });
      card.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " " || ev.key === "Spacebar") {
          ev.preventDefault();
          location.hash = "p/" + slug;
        }
      });
    });

    function waHref(name, storage, colour, condition) {
      var bits = [name];
      if (storage) bits.push(storage);
      if (colour) bits.push(colour);
      if (condition) bits.push(condition + " condition");
      return waLink("Hi " + SHOP + ", I want the " + bits.join(" · ") +
        ". Is it available, and what is the price?");
    }

    function build(card) {
      var nameEl = card.querySelector(".pcard__name");
      var name = nameEl ? nameEl.textContent.trim() : "";
      var condEl = card.querySelector(".pcard__cond");
      var img = card.querySelector(".pcard__media img");
      var price = card.getAttribute("data-price") || "";
      var storages = listOf(card.getAttribute("data-storage"));
      var colours = listOf(card.getAttribute("data-colour"));

      var out = "";
      if (img) {
        out += '<div class="pdetail__media"><img src="' + esc(img.getAttribute("src")) + '" alt="' +
          esc(img.getAttribute("alt") || name) + '"' +
          (img.getAttribute("width") ? ' width="' + esc(img.getAttribute("width")) + '"' : "") +
          (img.getAttribute("height") ? ' height="' + esc(img.getAttribute("height")) + '"' : "") +
          "></div>";
      }
      out += '<div class="pdetail__body">';
      out += '<h1 class="pdetail__name">' + esc(name) + "</h1>";
      if (condEl) out += '<p class="pdetail__cond">' + esc(condEl.textContent.trim()) + "</p>";
      if (price) {
        out += '<div class="pdetail__price">' + rupees(price) + "</div>";
        if (storages.length || colours.length) {
          out += '<p class="pdetail__gradeline">Good condition price</p>';
          out += '<p class="pdetail__note">Premium and Fair rates are confirmed on WhatsApp. ' +
            "Storage or colour can also change the price.</p>";
        }
      }

      if (storages.length) {
        out += '<div class="pdetail__group"><h2>Storage</h2><div class="pdetail__opts" data-group="storage">';
        storages.forEach(function (s, i) {
          out += '<button type="button" class="pdopt' + (i === 0 ? " is-on" : "") +
            '" data-value="' + esc(s) + '" aria-pressed="' + (i === 0 ? "true" : "false") + '">' +
            esc(s) + " GB</button>";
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

    function wire(card, slug) {
      var nameEl = card.querySelector(".pcard__name");
      var name = nameEl ? nameEl.textContent.trim() : "";
      var basePrice = card.getAttribute("data-price") || "";
      var priceEl = pane.querySelector(".pdetail__price");
      var gradeLine = pane.querySelector(".pdetail__gradeline");
      var noteEl = pane.querySelector(".pdetail__note");
      var storages = listOf(card.getAttribute("data-storage"));
      var colours = listOf(card.getAttribute("data-colour"));
      var hasOptions = storages.length > 0 || colours.length > 0;
      var state = {
        storage: storages[0] || "",
        colour: colours[0] || "",
        condition: hasOptions ? DEFAULT_GRADE : ""
      };
      var cta = pane.querySelector("#pdetail-cta");

      function refresh() {
        if (priceEl) {
          var gradePrice = state.condition ? priceFor(slug, state.condition) : null;
          var shown = gradePrice || basePrice;
          if (shown) priceEl.textContent = rupees(shown);
          if (gradeLine) {
            gradeLine.textContent = gradePrice
              ? state.condition + " condition price"
              : "Good condition price";
          }
          if (noteEl) {
            noteEl.textContent = gradePrice
              ? "Storage or colour can change the price - message us on WhatsApp to confirm."
              : "Premium and Fair rates are confirmed on WhatsApp. " +
                "Storage or colour can also change the price.";
          }
        }
        if (!cta) return;
        cta.setAttribute("href", waHref(
          name,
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
      var card = bySlug[slug];
      if (!card) return false;
      pane.innerHTML = build(card);
      overlay.hidden = false;
      document.body.classList.add("pd-open");
      var scroller = overlay.querySelector(".pdetail__scroll");
      if (scroller) scroller.scrollTop = 0;
      openSlug = slug;
      wire(card, slug);
      return true;
    }

    function closeDetail() {
      if (overlay.hidden) { openSlug = ""; return; }
      overlay.hidden = true;
      document.body.classList.remove("pd-open");
      pane.innerHTML = "";
      openSlug = "";
    }

    function goBack() {
      location.hash = lastList.replace(/^#/, "");
    }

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
    document.addEventListener("prices:ready", function () {
      if (openSlug) openDetail(openSlug);
    });
    sync();
    loadPrices();
  })();

})();
