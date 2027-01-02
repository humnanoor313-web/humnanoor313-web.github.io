/* Humna Noor Baloch portfolio — vanilla JS, no libraries, no trackers loaded by default. */
(function () {
  "use strict";

  /* Analytics readiness: set GA4_MEASUREMENT_ID only when a real ID is provided.
     Until then nothing is loaded and no data leaves the page. Click events are
     tagged with data-event attributes so they can be wired up later. */
  var GA4_MEASUREMENT_ID = ""; // e.g. "G-XXXXXXXXXX" — leave empty until provided
  if (GA4_MEASUREMENT_ID) {
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA4_MEASUREMENT_ID);
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", GA4_MEASUREMENT_ID);
    document.querySelectorAll("[data-event]").forEach(function (el) {
      el.addEventListener("click", function () {
        window.gtag("event", el.getAttribute("data-event"), {
          event_label: el.getAttribute("data-event-label") || el.textContent.trim()
        });
      });
    });
  }

  /* Dark / light mode: stored choice wins, otherwise the OS preference
     (applied before paint by the small inline script in each page head). */
  var themeToggle = document.getElementById("theme-toggle");
  function syncThemeButton() {
    if (!themeToggle) return;
    var dark = document.documentElement.getAttribute("data-theme") === "dark";
    themeToggle.setAttribute("aria-pressed", dark ? "true" : "false");
    themeToggle.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
    themeToggle.textContent = dark ? "☀" : "☾";
  }
  if (themeToggle) {
    syncThemeButton();
    themeToggle.addEventListener("click", function () {
      var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try { localStorage.setItem("theme", next); } catch (e) { /* private mode */ }
      syncThemeButton();
    });
  }

  /* Mobile navigation */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    });
    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("open")) {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
      }
    });
  }

  /* Active navigation highlighting for in-page sections */
  var navLinks = nav ? nav.querySelectorAll('a[href*="#"]') : [];
  var sections = [];
  navLinks.forEach(function (link) {
    var hash = link.getAttribute("href").split("#")[1];
    if (!hash) return;
    var el = document.getElementById(hash);
    if (el) sections.push({ el: el, link: link });
  });
  if ("IntersectionObserver" in window && sections.length) {
    var navObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          sections.forEach(function (s) { s.link.classList.toggle("active", s.el === entry.target); });
        }
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    sections.forEach(function (s) { navObserver.observe(s.el); });
  }

  /* Project filtering */
  var filterBar = document.querySelector(".filter-bar");
  if (filterBar) {
    var buttons = filterBar.querySelectorAll(".filter-btn");
    var cards = document.querySelectorAll("[data-category]");
    var status = document.getElementById("filter-status");
    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var filter = btn.getAttribute("data-filter");
        buttons.forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
        var shown = 0;
        cards.forEach(function (card) {
          var match = filter === "all" || (card.getAttribute("data-category") || "").split(" ").indexOf(filter) !== -1;
          card.hidden = !match;
          if (match) shown++;
        });
        if (status) status.textContent = "Showing " + shown + " project" + (shown === 1 ? "" : "s") + ".";
      });
    });
  }

  /* FAQ accordion */
  document.querySelectorAll(".faq-q").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var answer = btn.closest(".faq-item").querySelector(".faq-a");
      var open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", open ? "false" : "true");
      if (answer) answer.hidden = open;
    });
  });

  /* Image lightbox (preview only — images are portfolio screenshots, not downloads) */
  var dialog = document.getElementById("lightbox");
  if (dialog && typeof dialog.showModal === "function") {
    var img = document.getElementById("lightbox-img");
    var caption = document.getElementById("lightbox-caption");
    document.querySelectorAll(".thumb[data-full]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var thumb = btn.querySelector("img");
        img.src = btn.getAttribute("data-full");
        img.alt = thumb ? thumb.alt : "";
        caption.textContent = btn.getAttribute("data-caption") || (thumb ? thumb.alt : "");
        dialog.showModal();
      });
    });
    var closeBtn = document.getElementById("lightbox-close");
    if (closeBtn) closeBtn.addEventListener("click", function () { dialog.close(); });
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) dialog.close();
    });
  }

  /* Contact form: validates, then submits to Formspree via fetch.
     Success is shown only after Formspree confirms the submission.
     The form action holds the public Formspree endpoint; no secrets,
     tokens, or phone numbers belong in this file. */
  var form = document.getElementById("contact-form");
  if (form) {
    var statusBox = document.getElementById("form-status");
    var submitBtn = form.querySelector('button[type="submit"]');
    var submitting = false;
    function showStatus(text, kind) {
      if (!statusBox) return;
      statusBox.textContent = text;
      statusBox.className = "form-status show" + (kind ? " " + kind : "");
    }
    function validateField(field) {
      var wrap = field.closest(".field");
      var valid = field.checkValidity() && field.value.trim() !== "";
      if (field.type === "email" && valid) {
        valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(field.value.trim());
      }
      if (wrap) wrap.classList.toggle("invalid", !valid);
      field.setAttribute("aria-invalid", valid ? "false" : "true");
      return valid;
    }
    form.querySelectorAll("input, textarea, select").forEach(function (field) {
      field.addEventListener("blur", function () { if (field.value) validateField(field); });
      field.addEventListener("input", function () {
        var wrap = field.closest(".field");
        if (wrap && wrap.classList.contains("invalid")) validateField(field);
      });
    });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (submitting) return;
      var name = document.getElementById("cf-name");
      var email = document.getElementById("cf-email");
      var message = document.getElementById("cf-message");
      var allValid = [name, email, message].map(validateField).every(Boolean);
      if (!allValid) {
        showStatus("Please complete the highlighted fields, then try again.", "error");
        var firstInvalid = form.querySelector(".field.invalid input, .field.invalid textarea");
        if (firstInvalid) firstInvalid.focus();
        return;
      }
      submitting = true;
      var originalLabel = submitBtn ? submitBtn.textContent : "";
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Sending…";
        submitBtn.setAttribute("aria-busy", "true");
      }
      showStatus("Sending your enquiry…", "");
      var formData = new FormData(form);
      formData.set("_subject", "New enquiry from " + name.value.trim() + " (" + email.value.trim() + ")");
      fetch(form.action, {
        method: "POST",
        body: formData,
        headers: { "Accept": "application/json" }
      }).then(function (response) {
        if (response.ok) {
          form.reset();
          showStatus("Thank you for contacting me! Your enquiry has been received. I'll get back to you as soon as possible.", "success");
          return;
        }
        return response.json().catch(function () { return null; }).then(function (data) {
          var detail = "";
          if (data && data.errors && data.errors.length) {
            detail = " " + data.errors.map(function (e) { return e.message; }).join(" ");
          }
          throw new Error(detail || "Submission failed.");
        });
      }).catch(function () {
        showStatus("Sorry, your enquiry could not be sent just now. Please try again in a moment, or email humnanoor1801069@gmail.com directly.", "error");
      }).finally(function () {
        submitting = false;
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalLabel;
          submitBtn.removeAttribute("aria-busy");
        }
      });
    });
  }

  /* Back to top */
  var backTop = document.getElementById("back-to-top");
  if (backTop) {
    window.addEventListener("scroll", function () {
      backTop.classList.toggle("show", window.scrollY > 600);
    }, { passive: true });
    backTop.addEventListener("click", function () {
      var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    });
  }

  /* Subtle scroll reveal */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    revealEls.forEach(function (el) { observer.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("visible"); });
  }


  /* Client-side search: filters cards/items by title, category and keywords.
     Markup: <input data-search-input="group-id">, items carry
     data-search-group="group-id" and data-search-text="...". */
  document.querySelectorAll("[data-search-input]").forEach(function (input) {
    var group = input.getAttribute("data-search-input");
    var items = document.querySelectorAll('[data-search-group="' + group + '"]');
    var status = document.querySelector('[data-search-status="' + group + '"]');
    var empty = document.querySelector('[data-search-empty="' + group + '"]');
    function run() {
      var q = input.value.trim().toLowerCase();
      var shown = 0;
      items.forEach(function (item) {
        var hay = (item.getAttribute("data-search-text") || item.textContent).toLowerCase();
        var match = !q || q.split(/\s+/).every(function (w) { return hay.indexOf(w) !== -1; });
        item.hidden = !match;
        if (match) shown++;
      });
      if (status) status.textContent = q ? shown + " result" + (shown === 1 ? "" : "s") + ' for "' + input.value.trim() + '".' : "";
      if (empty) empty.hidden = shown !== 0;
    }
    input.addEventListener("input", run);
    var clear = document.querySelector('[data-search-clear="' + group + '"]');
    if (clear) clear.addEventListener("click", function () { input.value = ""; run(); input.focus(); });
  });

  /* Footer year */
  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();
