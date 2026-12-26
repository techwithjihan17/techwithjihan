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
})();
