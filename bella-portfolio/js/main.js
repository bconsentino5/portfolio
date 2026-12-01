/* =========================================================
   BELLA — PORTFOLIO SCRIPTS
   - mobile nav toggle
   - renders project previews from projects-data.js
   - parallax shapes  (add data-speed="0.3" to any element)
   - scroll rotation  (add data-rotate="0.05" to any element)
   - reveal-on-scroll (add class="reveal" to any element)
   ========================================================= */
(function () {
  "use strict";

  // Pages inside /projects/ set data-root="../" on <body> so paths still work.
  var root = document.body.getAttribute("data-root") || "";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var projects = window.PROJECTS || [];

  /* ---------- Mobile nav ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
    });
  }

  /* ---------- Footer year ---------- */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  /* ---------- Helpers ---------- */
  function esc(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function pageUrl(p) { return root + "projects/" + p.slug + ".html"; }

  /* Each project preview is a vintage matchbook label: double-rule frame,
     number + year printed on top, and a slight hand-placed tilt. */
  var CARDS  = ["var(--marigold)", "var(--sky)", "var(--flame)"];
  var TILTS  = ["-1.4deg", ".9deg", "-.5deg", "1.2deg"];
  function label(p, i, titleTag, withBlurb) {
    return (
      '<a class="label" href="' + pageUrl(p) + '" style="--card:' + CARDS[i % CARDS.length] + ";--tilt:" + TILTS[i % TILTS.length] + '">' +
        '<span class="label__top"><span>No. ' + String(i + 1).padStart(2, "0") + " · " + esc(p.year) + "</span><span>" + esc(p.category) + "</span></span>" +
        '<span class="label__img"><img src="' + esc(root + p.image) + '" alt="' + esc(p.alt || p.title) + '" loading="lazy"></span>' +
        "<" + titleTag + ' class="label__title">' + esc(p.title) + "</" + titleTag + ">" +
        (withBlurb && p.blurb ? '<span class="label__blurb">' + esc(p.blurb) + "</span>" : "") +
        '<span class="label__cta">View project →</span>' +
      "</a>"
    );
  }

  /* ---------- Home: 3 featured projects ---------- */
  var featuredEl = document.getElementById("featured-projects");
  if (featuredEl) {
    var featured = projects.filter(function (p) { return p.featured; }).slice(0, 3);
    featuredEl.innerHTML = featured.map(function (p, i) { return label(p, i, "h3", false); }).join("");
  }

  /* ---------- Projects page: full grid ---------- */
  var gridEl = document.getElementById("project-grid");
  if (gridEl) {
    gridEl.innerHTML = projects.map(function (p, i) { return label(p, i, "h2", true); }).join("");
  }

  /* ---------- Project page: "next project" link ---------- */
  var nextEl = document.getElementById("project-next");
  var currentSlug = document.body.getAttribute("data-project");
  if (nextEl && projects.length > 1) {
    var idx = projects.findIndex(function (p) { return p.slug === currentSlug; });
    var next = projects[(idx + 1) % projects.length];
    nextEl.innerHTML =
      '<a href="' + pageUrl(next) + '">' +
        '<span class="project-next__label">Next project →</span>' +
        '<span class="project-next__title">' + esc(next.title) + "</span>" +
      "</a>";
  }

  /* ---------- Reveal on scroll ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) { el.classList.add("is-visible"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Parallax + scroll rotation ---------- */
  var movers = Array.prototype.slice.call(document.querySelectorAll("[data-speed], [data-rotate]"));
  if (!reduceMotion && movers.length) {
    var ticking = false;
    var update = function () {
      var vh = window.innerHeight;
      movers.forEach(function (el) {
        // Measure the section the shape lives in, so the shape's own movement doesn't feed back
        var scope = el.closest("[data-parallax-scope]") || el.parentElement;
        var r = scope.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return; // off-screen, skip
        if (el.dataset.speed) {
          var delta = r.top + r.height / 2 - vh / 2;
          el.style.translate = "0 " + (-delta * parseFloat(el.dataset.speed)).toFixed(1) + "px";
        }
        if (el.dataset.rotate) {
          el.style.rotate = (window.scrollY * parseFloat(el.dataset.rotate)).toFixed(2) + "deg";
        }
      });
      ticking = false;
    };
    window.addEventListener("scroll", function () {
      if (!ticking) { window.requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
    window.addEventListener("resize", update);
    update();
  }
})();
