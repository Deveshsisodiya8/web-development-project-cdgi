/* ==========================================================================
   Padma Vana - script.js
   Every feature is wrapped in its own function and only runs if the elements
   it needs exist on the current page, so one file can serve all four pages.
   ========================================================================== */

/* localStorage can throw an error in private browsing, so we wrap it safely */
const store = {
  get(key) { try { return localStorage.getItem(key); } catch (e) { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* ignore */ } }
};

const THEMES = {
  rose:     { name: "Blush Rose",     hex: "#D47A83" },
  lavender: { name: "Lavender Mist",  hex: "#8C7AA9" },
  peach:    { name: "Peach Sorbet",   hex: "#E5906D" },
  sage:     { name: "Sage Garden",    hex: "#698269" }
};
/* Background gradients. The actual colours live in style.css under html[data-gradient="..."] */
const GRADIENTS = {
  dusk:     "Lotus Dusk",
  ember:    "Marigold Ember",
  pond:     "Emerald Pond",
  saffron:  "Saffron Glow",
  midnight: "Midnight Bloom",
  solid:    "Solid colour"
};

/* ---------- 1. THEME (accent colour + gradient + dark mode) ---------- */
function applyTheme(themeKey, isDark, gradientKey) {
  const root = document.documentElement;            // the <html> element
  Object.keys(THEMES).forEach(function (key) { root.classList.remove("theme-" + key); });
  root.classList.add("theme-" + themeKey);
  root.classList.toggle("dark-mode", isDark);
  root.setAttribute("data-gradient", gradientKey);  // CSS picks the gradient from this attribute
}

function initTheme() {
  // Read the saved choices (or use defaults) and apply them on every page
  let themeKey = store.get("pb-theme");
  if (!THEMES[themeKey]) themeKey = "rose";
  let gradientKey = store.get("pb-gradient");
  if (!GRADIENTS[gradientKey]) gradientKey = "dusk";
  let isDark = store.get("pb-dark") !== "false";     // deep dark look is the default
  applyTheme(themeKey, isDark, gradientKey);

  const panel = document.getElementById("customizer-panel");
  if (!panel) return;

  const toggleBtn = document.getElementById("customizer-toggle");
  const swatches = panel.querySelectorAll(".swatch[data-theme]");
  const gradButtons = panel.querySelectorAll(".swatch[data-gradient]");
  const darkSwitch = document.getElementById("dark-switch");
  const status = document.getElementById("theme-status");
  const gradStatus = document.getElementById("gradient-status");

  function refreshUI() {
    swatches.forEach(function (btn) { btn.setAttribute("aria-pressed", String(btn.dataset.theme === themeKey)); });
    gradButtons.forEach(function (btn) { btn.setAttribute("aria-pressed", String(btn.dataset.gradient === gradientKey)); });
    darkSwitch.setAttribute("aria-checked", String(isDark));
    status.textContent = "Current Accent: " + THEMES[themeKey].name;     // live status text
    gradStatus.textContent = "Current Gradient: " + GRADIENTS[gradientKey];
  }

  // Open / close the panel
  toggleBtn.addEventListener("click", function () {
    const willOpen = panel.hidden;
    panel.hidden = !willOpen;
    toggleBtn.setAttribute("aria-expanded", String(willOpen));
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !panel.hidden) { panel.hidden = true; toggleBtn.setAttribute("aria-expanded", "false"); toggleBtn.focus(); }
  });

  // One listener per accent swatch
  swatches.forEach(function (btn) {
    btn.addEventListener("click", function () {
      themeKey = btn.dataset.theme;
      applyTheme(themeKey, isDark, gradientKey);
      store.set("pb-theme", themeKey);
      refreshUI();
    });
  });

  // One listener per gradient swatch
  gradButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      gradientKey = btn.dataset.gradient;
      applyTheme(themeKey, isDark, gradientKey);
      store.set("pb-gradient", gradientKey);
      refreshUI();
    });
  });

  darkSwitch.addEventListener("click", function () {
    isDark = !isDark;
    applyTheme(themeKey, isDark, gradientKey);
    store.set("pb-dark", String(isDark));
    refreshUI();
  });

  refreshUI();
}

/* ---------- 1b. 3D EFFECTS ---------- */
// Skip all tilt effects for people who asked their system for less motion, and on touch screens
function wantsTilt() {
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches && window.matchMedia("(hover: hover)").matches;
}

// Hero: the whole stage rotates a little toward the mouse, so layers at different depths shift
function initStage() {
  const stage = document.getElementById("stage");
  if (!stage || !wantsTilt()) return;
  const inner = stage.querySelector(".stage-inner");
  stage.addEventListener("mousemove", function (e) {
    const box = stage.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - 0.5;     // -0.5 (left) to 0.5 (right)
    const y = (e.clientY - box.top) / box.height - 0.5;     // -0.5 (top) to 0.5 (bottom)
    inner.style.setProperty("--ry", (x * 20) + "deg");
    inner.style.setProperty("--rx", (-y * 16) + "deg");
  });
  stage.addEventListener("mouseleave", function () {
    inner.style.setProperty("--ry", "0deg");
    inner.style.setProperty("--rx", "0deg");
  });
}

// Cards: tilt toward the pointer and move a soft highlight with it
function initTilt() {
  if (!wantsTilt()) return;
  document.querySelectorAll(".card, .review, .benefit, .steps li").forEach(function (el) {
    el.classList.add("tilt");
    el.addEventListener("mousemove", function (e) {
      const box = el.getBoundingClientRect();
      const px = (e.clientX - box.left) / box.width;
      const py = (e.clientY - box.top) / box.height;
      el.style.transform = "perspective(900px) rotateX(" + ((0.5 - py) * 10) + "deg) rotateY(" + ((px - 0.5) * 12) + "deg) translateY(-6px)";
      el.style.setProperty("--mx", (px * 100) + "%");
      el.style.setProperty("--my", (py * 100) + "%");
    });
    el.addEventListener("mouseleave", function () { el.style.transform = ""; });
  });
}

/* ---------- 2. MOBILE NAVIGATION ---------- */
function initNav() {
  const toggle = document.getElementById("menu-toggle");
  const links = document.getElementById("nav-links");
  if (!toggle || !links) return;

  function setOpen(open) {
    links.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));   // tells screen readers the state
    toggle.querySelector("i").className = open ? "fa-solid fa-xmark" : "fa-solid fa-bars";
  }
  toggle.addEventListener("click", function () { setOpen(!links.classList.contains("is-open")); });
  links.addEventListener("click", function (e) { if (e.target.closest("a")) setOpen(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setOpen(false); });
}

/* ---------- 3. CART BADGE + QUICK ADD ---------- */
function initCart() {
  const badge = document.getElementById("cart-count");
  if (!badge) return;
  let count = parseInt(store.get("pb-cart"), 10) || 0;
  badge.textContent = count;

  document.querySelectorAll("[data-add-to-cart]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      count += 1;
      store.set("pb-cart", String(count));
      badge.textContent = count;
      // Brief confirmation on the button itself
      const original = btn.innerHTML;
      btn.innerHTML = '<i class="fa-solid fa-check"></i> Added';
      setTimeout(function () { btn.innerHTML = original; }, 1400);
    });
  });
}

/* ---------- 4. IMAGE FALLBACK ----------
   If a photo file is missing, hide the broken <img> so the tinted tile shows. */
function initImageFallback() {
  document.querySelectorAll(".media img").forEach(function (img) {
    function hide() { img.style.display = "none"; }
    img.addEventListener("error", hide);
    if (img.complete && img.naturalWidth === 0) hide();
  });
}

/* ---------- 5. NEWSLETTER ---------- */
function initNewsletter() {
  const form = document.getElementById("newsletter-form");
  if (!form) return;
  const input = form.querySelector("input");
  const note = document.getElementById("newsletter-note");
  form.addEventListener("submit", function (e) {
    e.preventDefault();                                   // stop the page from reloading
    if (!input.checkValidity()) { note.textContent = "Please enter a valid email address, like name@example.com."; input.focus(); return; }
    note.textContent = "Thank you! Your first seasonal letter is on its way.";
    form.reset();
  });
}

/* ---------- 6. SERVICES FILTER ---------- */
function initFilter() {
  const buttons = document.querySelectorAll(".filter-btn");
  const cards = document.querySelectorAll(".service-card");
  const live = document.getElementById("filter-live");
  if (!buttons.length) return;

  buttons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      const category = btn.dataset.filter;
      buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });

      let shown = 0;
      cards.forEach(function (card) {
        const match = category === "all" || card.dataset.category === category;
        if (match) {
          shown += 1;
          card.hidden = false;
          card.classList.remove("is-hiding");
          card.classList.remove("fade-in");
          void card.offsetWidth;                          // restart the CSS animation
          card.classList.add("fade-in");
        } else {
          card.classList.add("is-hiding");                // fade out first...
          setTimeout(function () { if (card.classList.contains("is-hiding")) card.hidden = true; }, 300);   // ...then remove from layout
        }
      });
      if (live) live.textContent = "Showing " + shown + " service" + (shown === 1 ? "" : "s") + ".";
    });
  });
}

/* ---------- 7. PRICE ESTIMATOR ---------- */
function initEstimator() {
  const form = document.getElementById("estimator");
  if (!form) return;

  // Base price and per-guest rate for each event type
  const EVENTS = {
    wedding:   { label: "Wedding",            base: 500, perGuest: 6 },
    corporate: { label: "Corporate event",    base: 300, perGuest: 4 },
    birthday:  { label: "Birthday or party",  base: 120, perGuest: 3 },
    shower:    { label: "Baby or bridal shower", base: 150, perGuest: 3.5 }
  };
  // Floral elements: price may depend on the guest count
  const ELEMENTS = {
    bouquet:     { label: "Bridal bouquet",  cost: function () { return 150; } },
    centerpiece: { label: "Centerpieces",    cost: function (g) { return Math.ceil(g / 8) * 55; } },   // one per table of 8
    arch:        { label: "Floral arch",     cost: function () { return 450; } },
    boutonniere: { label: "Boutonnieres",    cost: function (g) { return Math.max(4, Math.round(g / 15)) * 18; } }
  };

  const typeSelect = document.getElementById("event-type");
  const slider = document.getElementById("guest-count");
  const sliderOut = document.getElementById("guest-output");
  const totalEl = document.getElementById("estimate-total");
  const linesEl = document.getElementById("estimate-lines");
  const money = function (n) { return "$" + Math.round(n).toLocaleString("en-US"); };

  function update() {
    const guests = parseInt(slider.value, 10);
    const event = EVENTS[typeSelect.value];
    sliderOut.textContent = guests + " guests";
    slider.setAttribute("aria-valuetext", guests + " guests");

    const lines = [[event.label + " styling (base + guests)", event.base + guests * event.perGuest]];
    form.querySelectorAll('input[name="element"]:checked').forEach(function (box) {
      const el = ELEMENTS[box.value];
      lines.push([el.label, el.cost(guests)]);
    });

    let total = 0;
    linesEl.innerHTML = "";
    lines.forEach(function (line) {
      total += line[1];
      const li = document.createElement("li");
      li.innerHTML = "<span></span><strong></strong>";
      li.firstChild.textContent = line[0];
      li.lastChild.textContent = money(line[1]);
      linesEl.appendChild(li);
    });
    totalEl.textContent = money(total);
  }

  // "input" fires continuously while dragging the slider; "change" for the dropdown & checkboxes
  form.addEventListener("input", update);
  form.addEventListener("change", update);
  form.addEventListener("submit", function (e) { e.preventDefault(); window.location.href = "contact.html"; });
  update();
}

/* ---------- 8. FAQ: keep only one answer open at a time ---------- */
function initFaq() {
  const items = document.querySelectorAll(".faq details");
  items.forEach(function (item) {
    item.addEventListener("toggle", function () {            // fires when a <details> opens or closes
      if (item.open) items.forEach(function (other) { if (other !== item) other.open = false; });
    });
  });
}

/* ---------- 9. OPEN NOW / CLOSED (uses the visitor's local clock) ---------- */
function initOpenStatus() {
  const badge = document.getElementById("open-status");
  if (!badge) return;
  // [opening hour, closing hour] for each weekday, Sunday = 0
  const hours = { 0: [10, 16], 1: [9, 18], 2: [9, 18], 3: [9, 18], 4: [9, 18], 5: [9, 18], 6: [9, 17] };
  const now = new Date();
  const today = hours[now.getDay()];
  const hour = now.getHours() + now.getMinutes() / 60;
  const open = hour >= today[0] && hour < today[1];
  badge.textContent = open ? "Open now" : "Closed now";
  badge.classList.add(open ? "is-open" : "is-closed");
}

/* ---------- 10. CONTACT FORM VALIDATION ---------- */
function initContactForm() {
  const form = document.getElementById("inquiry-form");
  if (!form) return;

  // Each rule returns an error message, or "" when the value is fine
  const rules = {
    name:  function (v) { return v.trim().length < 2 ? "Please tell us your full name." : ""; },
    email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? "" : "Enter an email like name@example.com so we can reply."; },
    phone: function (v) { return v === "" || /^[+\d][\d\s()-]{6,}$/.test(v) ? "" : "Use digits only, for example +1 555 014 2290."; },
    type:  function (v) { return v ? "" : "Please choose what we can help you with."; },
    date:  function (v) {
      if (!v) return "";
      const picked = new Date(v + "T00:00:00");
      const today = new Date(); today.setHours(0, 0, 0, 0);
      return picked < today ? "That date has already passed. Choose today or later." : "";
    },
    message: function (v) { return v.trim().length < 10 ? "Add a few words (at least 10 characters) about what you have in mind." : ""; }
  };

  function check(field) {
    const rule = rules[field.name];
    if (!rule) return true;
    const message = rule(field.value);
    const group = field.closest(".form-group");
    group.querySelector(".error-msg").textContent = message;
    group.classList.toggle("has-error", message !== "");
    group.classList.toggle("is-valid", message === "" && field.value !== "");
    field.setAttribute("aria-invalid", String(message !== ""));
    return message === "";
  }

  // Live validation: check when the user leaves a field, and re-check while fixing an error
  form.querySelectorAll("input, select, textarea").forEach(function (field) {
    field.addEventListener("blur", function () { check(field); });
    field.addEventListener("input", function () { if (field.closest(".form-group").classList.contains("has-error")) check(field); });
  });

  // Show the names of chosen inspiration photos
  const fileInput = document.getElementById("photos");
  const fileText = document.getElementById("file-text");
  fileInput.addEventListener("change", function () {
    const n = fileInput.files.length;
    fileText.textContent = n === 0 ? "Share inspiration photos (optional)" : n + " photo" + (n === 1 ? "" : "s") + " selected";
  });

  const submitBtn = document.getElementById("submit-btn");
  const dialog = document.getElementById("success-dialog");

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    let firstBad = null;
    form.querySelectorAll("input, select, textarea").forEach(function (field) {
      if (!check(field) && !firstBad) firstBad = field;
    });
    if (firstBad) { firstBad.focus(); return; }

    // Loading state, then a simulated success (no server in this project)
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner" aria-hidden="true"></span> Sending...';
    setTimeout(function () {
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Send inquiry';
      form.reset();
      form.querySelectorAll(".is-valid").forEach(function (g) { g.classList.remove("is-valid"); });
      fileText.textContent = "Share inspiration photos (optional)";
      if (dialog.showModal) dialog.showModal(); else dialog.setAttribute("open", "");
    }, 1500);
  });

  dialog.querySelector("[data-close]").addEventListener("click", function () { dialog.close(); });
}

/* ---------- Start everything once the page has loaded ---------- */
document.addEventListener("DOMContentLoaded", function () {
  initTheme();
  initStage();
  initTilt();
  initNav();
  initCart();
  initImageFallback();
  initNewsletter();
  initFilter();
  initEstimator();
  initFaq();
  initOpenStatus();
  initContactForm();
});
