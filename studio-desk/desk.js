/* =========================================================
   STUDIO DESK — private project builder for the portfolio.
   Fill in the form → live preview → download a .zip that
   contains the new project page, the updated project list
   and your (resized) images, in the site's own folders.
   Nothing is uploaded anywhere; it all runs in the browser.
   ========================================================= */
(function () {
  "use strict";

  /* ---------------- tiny helpers ---------------- */
  function $(sel, el) { return (el || document).querySelector(sel); }
  function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  function esc(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function slugify(t) {
    return String(t || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
      .replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  }
  function uid() { return Math.random().toString(36).slice(2, 9); }
  // **bold**, *italic*, [text](url) — applied after escaping
  function inline(text) {
    var s = esc(text);
    s = s.replace(/\[([^\]]+)\]\(((?:https?:\/\/|mailto:|\/|\.\.?\/)[^)\s]+)\)/g, '<a href="$2">$1</a>');
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
    return s;
  }
  function paragraphs(text, cls) {
    return String(text || "").split(/\n\s*\n/).map(function (p) { return p.trim(); }).filter(Boolean)
      .map(function (p) { return "<p" + (cls ? ' class="' + cls + '"' : "") + ">" + inline(p).replace(/\n/g, "<br>") + "</p>"; })
      .join("\n        ");
  }

  /* ---------------- state ---------------- */
  // Image references are either {fid} (a new file picked here) or {path} (already on the site).
  var files = {};   // fid -> { file, url, name }
  function blank() {
    return {
      editing: null, slugTouched: false,
      title: "", slug: "", category: "", year: String(new Date().getFullYear()), blurb: "", featured: true,
      role: "Solo project", timeline: "", course: "", where: "", materials: "", tools: "",
      hero: null, heroAlt: "", useHeroAsPreview: true, preview: null,
      blocks: []
    };
  }
  var state = blank();
  var list = (window.PROJECTS || []).map(function (p) { return Object.assign({}, p, { _removed: false }); });

  /* ---------------- image handling ---------------- */
  function addFile(file) {
    var fid = uid();
    files[fid] = { file: file, url: URL.createObjectURL(file), name: file.name };
    return { fid: fid };
  }
  // URL for previews: new files → blob URL; existing files → path relative to this page
  function previewSrc(ref) {
    if (!ref) return "";
    if (ref.fid && files[ref.fid]) return files[ref.fid].url;
    if (ref.path) return "../" + ref.path;
    return "";
  }
  // Resize big photos so the site stays fast (max 2000px, JPEG quality .86)
  function processImage(file) {
    var type = file.type || "";
    var keep = /gif|svg/.test(type);
    if (keep || !/^image\//.test(type)) {
      return file.arrayBuffer().then(function (b) { return { bytes: new Uint8Array(b), ext: extOf(file.name, type) }; });
    }
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        var MAX = 2000;
        var w = img.naturalWidth, h = img.naturalHeight;
        var scale = Math.min(1, MAX / Math.max(w, h));
        var isPng = /png/.test(type);
        if (scale === 1 && file.size < 1.6e6) {        // already small enough: keep original
          file.arrayBuffer().then(function (b) { resolve({ bytes: new Uint8Array(b), ext: extOf(file.name, type) }); });
          return;
        }
        var c = document.createElement("canvas");
        c.width = Math.round(w * scale); c.height = Math.round(h * scale);
        var g = c.getContext("2d");
        if (!isPng) { g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); }
        g.drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(function (blob) {
          blob.arrayBuffer().then(function (b) { resolve({ bytes: new Uint8Array(b), ext: isPng ? "png" : "jpg" }); });
        }, isPng ? "image/png" : "image/jpeg", .86);
      };
      img.onerror = reject;
      img.src = URL.createObjectURL(file);
    });
  }
  function extOf(name, type) {
    var m = /\.([a-z0-9]+)$/i.exec(name || "");
    var e = m ? m[1].toLowerCase() : (type.split("/")[1] || "jpg");
    return e === "jpeg" ? "jpg" : e;
  }

  /* ---------------- building the project page ---------------- */
  // d: project data, src(ref) → URL for an image reference
  function headingId(text, used) {
    var base = slugify(text) || "section", id = base, n = 2;
    while (used[id]) id = base + "-" + n++;
    used[id] = true;
    return id;
  }
  // Turn a Google Drive / YouTube / Vimeo link into an embeddable player URL
  function embedURL(url) {
    var m;
    url = String(url || "").trim();
    if ((m = /drive\.google\.com\/file\/d\/([^/?#]+)/.exec(url))) return "https://drive.google.com/file/d/" + m[1] + "/preview";
    if ((m = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([\w-]{6,})/.exec(url))) return "https://www.youtube.com/embed/" + m[1];
    if ((m = /vimeo\.com\/(\d+)/.exec(url))) return "https://player.vimeo.com/video/" + m[1];
    return url;
  }
  function blockHTML(b, src) {
    var cap = function (t) { return t ? "\n          <figcaption>" + inline(t) + "</figcaption>" : ""; };
    switch (b.type) {
      case "h2": return b.text ? '<h2 id="' + b._id + '">' + inline(b.text) + "</h2>" : "";
      case "h3": return b.text ? "<h3>" + inline(b.text) + "</h3>" : "";
      case "text": return paragraphs(b.text);
      case "quote": return b.text ? '<blockquote class="pullquote">' + inline(b.text) + "</blockquote>" : "";
      case "image":
        if (!src(b.image)) return "";
        return '<figure class="media reveal">\n          <img src="' + esc(src(b.image)) + '" alt="' + esc(b.alt || b.caption || "") + '" loading="lazy">' + cap(b.caption) + "\n        </figure>";
      case "row":
        var imgs = (b.images || []).filter(function (r) { return src(r); });
        if (!imgs.length) return "";
        var shape = b.shape === "tall" ? " gallery--tall" : b.shape === "square" ? " gallery--square" : "";
        return '<figure class="gallery gallery--n' + Math.max(2, imgs.length) + shape + ' reveal">\n          <div class="gallery__imgs">\n' +
          imgs.map(function (r) { return '            <img src="' + esc(src(r)) + '" alt="' + esc(b.alt || b.caption || "") + '" loading="lazy">'; }).join("\n") +
          "\n          </div>" + cap(b.caption) + "\n        </figure>";
      case "video":
        if (!b.url) return "";
        return '<figure class="video reveal">\n          <div class="video__frame">\n            <iframe src="' + esc(embedURL(b.url)) + '" title="' + esc(b.caption || "Video") + '" allow="autoplay; fullscreen" allowfullscreen loading="lazy"></iframe>\n          </div>' +
          "\n          <figcaption>" + (b.caption ? inline(b.caption) + " " : "") + '<a href="' + esc(b.url) + '" target="_blank" rel="noopener">Open the video in a new tab ↗</a></figcaption>\n        </figure>';
    }
    return "";
  }

  var FACTS = [["Summary", "blurb"], ["Role", "role"], ["Timeline", "timeline"], ["Course", "course"], ["Where", "where"], ["Materials", "materials"], ["Tools", "tools"]];
  function pageHTML(d, src, sourceJSON) {
    var title = esc(d.title || "Untitled project");
    var used = { overview: true };
    d.blocks.forEach(function (b) { if (b.type === "h2" && b.text) b._id = headingId(b.navLabel || b.text, used); });
    var nav = d.blocks.filter(function (b) { return b.type === "h2" && b.text; }).map(function (b) {
      return '<a href="#' + b._id + '">' + esc(b.navLabel || b.text) + "</a>";
    });
    var facts = FACTS.filter(function (f) { return String(d[f[1]] || "").trim(); }).map(function (f) {
      return "<dt>" + f[0] + "</dt><dd>" + inline(d[f[1]]) + "</dd>";
    });
    var hero = src(d.hero)
      ? '<figure class="project-hero reveal">\n        <img src="' + esc(src(d.hero)) + '" alt="' + esc(d.heroAlt || d.title) + '">\n      </figure>'
      : "";
    var body = (facts.length ? ['<dl class="facts" id="overview">\n          ' + facts.join("\n          ") + "\n        </dl>"] : [])
      .concat(d.blocks.map(function (b) { return blockHTML(b, src); }))
      .filter(Boolean).join("\n\n        ");
    var source = sourceJSON
      ? '\n  <!-- Made with the Studio Desk. Open this file there to edit it. -->\n  <script type="application/json" id="project-source">' +
        JSON.stringify(sourceJSON).replace(/</g, "\\u003c") + "</script>"
      : "";

    return '<!DOCTYPE html>\n<html lang="en">\n<head>\n' +
      '  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n' +
      "  <title>" + title + " — Bella Consentino</title>\n" +
      '  <meta name="description" content="' + esc(d.blurb || d.title) + '">\n' +
      '  <link rel="icon" href="../assets/shapes/peace.svg" type="image/svg+xml">\n' +
      '  <link rel="stylesheet" href="https://use.typekit.net/crs5tgp.css">\n' +
      '  <link rel="stylesheet" href="../css/style.css">\n</head>\n' +
      '<body data-root="../" data-project="' + esc(d.slug) + '">\n' +
      '  <a class="skip-link" href="#main">Skip to content</a>\n\n' +
      '  <header class="site-header">\n' +
      '    <a class="logo" href="../index.html"><img class="logo__mark" src="../assets/shapes/peace.svg" alt="">Bella Consentino</a>\n' +
      '    <button class="nav-toggle" aria-expanded="false" aria-controls="site-nav">\n      <span></span><span></span><span></span><span class="sr-only">Menu</span>\n    </button>\n' +
      '    <nav id="site-nav" class="site-nav" aria-label="Main">\n' +
      '      <a href="../index.html">Home</a>\n      <a href="../projects.html" aria-current="page">Projects</a>\n' +
      '      <a href="../about.html">About</a>\n      <a href="../contact.html">Contact</a>\n    </nav>\n  </header>\n\n' +
      '  <main id="main">\n    <article>\n' +
      '      <header class="project-header" data-parallax-scope>\n' +
      '        <div class="rays" data-rotate="0.03" aria-hidden="true"></div>\n' +
      '        <span class="float" style="--x:8%;--y:22%;--s:48px" data-speed="0.08" aria-hidden="true"><img src="../assets/shapes/flower.svg" alt=""></span>\n' +
      '        <span class="float" style="--x:88%;--y:22%;--s:32px" data-speed="0.08" aria-hidden="true"><img src="../assets/shapes/sparkle.svg" alt=""></span>\n' +
      '        <div class="container">\n' +
      '          <a class="back-link" href="../projects.html">← All projects</a>\n' +
      '          <h1 class="project-title">' + title + "</h1>\n" +
      (nav.length ? '          <nav class="project-nav" aria-label="Sections">\n            ' + nav.join("\n            ") + "\n          </nav>\n" : "") +
      "        </div>\n      </header>\n\n      " + hero + "\n\n" +
      '      <div class="prose">\n        ' + body + "\n      </div>\n    </article>\n\n" +
      '    <nav id="project-next" class="project-next" aria-label="Next project"></nav>\n  </main>\n\n' +
      '  <footer class="site-footer">\n    <div class="container footer__inner">\n' +
      '      <p class="footer__big">Thanks for stopping by!</p>\n' +
      '      <nav class="footer__links" aria-label="Footer">\n        <a href="../index.html">Home</a>\n        <a href="../projects.html">Projects</a>\n        <a href="../about.html">About</a>\n        <a href="../contact.html">Contact</a>\n      </nav>\n' +
      '      <p class="footer__small">© <span data-year></span> Bella Consentino. All rights reserved.</p>\n' +
      "    </div>\n  </footer>\n" + source + "\n\n" +
      '  <script src="../js/projects-data.js"></script>\n  <script src="../js/main.js"></script>\n</body>\n</html>\n';
  }

  /* ---------------- projects-data.js ---------------- */
  var DATA_HEADER =
    "/* =========================================================\n" +
    "   PROJECT LIST — the one place to add / edit projects.\n" +
    "   (Updated by the Studio Desk. You can still edit it by hand.)\n\n" +
    "   Every project here shows up on the Projects page.\n" +
    "   Projects with `featured: true` show on the Home page (first 3).\n\n" +
    "   Fields:\n" +
    "     slug     – the file name of the project page, without .html\n" +
    "     title    – project name\n" +
    "     category – short label, e.g. \"Woodworking\"\n" +
    "     year     – e.g. \"2026\"\n" +
    "     image    – preview image, path from the site root\n" +
    "     alt      – description of the image for screen readers\n" +
    "     blurb    – one or two sentences shown on the project card\n" +
    "     featured – true to show on the Home page\n" +
    "   ========================================================= */\n\n";
  function dataJS(entries) {
    var clean = entries.filter(function (p) { return !p._removed; }).map(function (p) {
      return { slug: p.slug, title: p.title, category: p.category || "", year: String(p.year || ""),
        image: p.image || "", alt: p.alt || "", blurb: p.blurb || "", featured: !!p.featured };
    });
    return DATA_HEADER + "window.PROJECTS = " + JSON.stringify(clean, null, 2) + ";\n";
  }
  function currentSlug() { return slugify(state.slug || state.title) || "untitled-project"; }
  function currentEntry(previewPath) {
    return {
      slug: currentSlug(), title: state.title || "Untitled project", category: state.category, year: state.year,
      image: previewPath, alt: state.useHeroAsPreview ? (state.heroAlt || state.title) : (state.title),
      blurb: state.blurb, featured: !!state.featured, _new: true
    };
  }
  // Put the project being edited into the list (replacing an old copy with the same slug)
  function listWithCurrent(previewPath) {
    var entry = currentEntry(previewPath);
    var slugs = [currentSlug(), state.editing].filter(Boolean);
    var idx = list.findIndex(function (p) { return slugs.indexOf(p.slug) > -1 || p._new; });
    var out = list.slice();
    if (idx > -1) {
      entry.featured = out[idx]._new ? entry.featured : (state.featured);
      out[idx] = Object.assign({}, entry, { _removed: out[idx]._removed });
    } else {
      out.unshift(entry);
    }
    return out;
  }

  /* ---------------- ZIP (store, no compression) ---------------- */
  var CRC = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  function crc32(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function makeZip(entries) {
    var enc = new TextEncoder(), parts = [], central = [], offset = 0;
    var d = new Date();
    var time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    var date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    entries.forEach(function (e) {
      var name = enc.encode(e.name), data = e.data, crc = crc32(data);
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, time, true); h.setUint16(12, date, true); h.setUint32(14, crc, true);
      h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), name, data);
      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
      c.setUint16(12, time, true); c.setUint16(14, date, true); c.setUint32(16, crc, true);
      c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, name.length, true);
      c.setUint16(30, 0, true); c.setUint16(32, 0, true); c.setUint16(34, 0, true); c.setUint16(36, 0, true);
      c.setUint32(38, 0, true); c.setUint32(42, offset, true);
      central.push(new Uint8Array(c.buffer), name);
      offset += 30 + name.length + data.length;
    });
    var cdSize = central.reduce(function (s, p) { return s + p.length; }, 0);
    var end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, entries.length, true); end.setUint16(10, entries.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [new Uint8Array(end.buffer)]), { type: "application/zip" });
  }
  function download(blob, name) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }

  /* ---------------- export ---------------- */
  var exportStatus = $("#export-status");
  function say(el, msg, err) { el.textContent = msg; el.classList.toggle("err", !!err); }

  async function exportZip() {
    if (!state.title.trim()) return say(exportStatus, "Add a project title first (step 1).", true);
    if (!state.hero) return say(exportStatus, "Add a hero image first (step 2).", true);
    say(exportStatus, "Packing your files…");
    try {
      var slug = currentSlug(), dir = "assets/images/" + slug + "/";
      var out = [], counter = 0, enc = new TextEncoder();
      // Assign each image its final path; new files get processed + added to the zip
      async function place(ref, baseName) {
        if (!ref) return null;
        if (ref.path) return { path: ref.path };
        var f = files[ref.fid]; if (!f) return null;
        var processed = await processImage(f.file);
        var path = dir + baseName + "." + processed.ext;
        out.push({ name: path, data: processed.bytes });
        return { path: path };
      }
      var d = JSON.parse(JSON.stringify(state));
      d.slug = slug;
      d.hero = await place(state.hero, "hero");
      d.preview = state.useHeroAsPreview ? d.hero : (await place(state.preview, "card") || d.hero);
      for (var i = 0; i < state.blocks.length; i++) {
        var b = state.blocks[i], nb = d.blocks[i];
        if (b.type === "image") nb.image = await place(b.image, String(++counter).padStart(2, "0"));
        if (b.type === "row") {
          nb.images = [];
          for (var j = 0; j < (b.images || []).length; j++) {
            var placed = await place(b.images[j], String(++counter).padStart(2, "0"));
            if (placed) nb.images.push(placed);
          }
        }
      }
      var src = function (ref) { return ref && ref.path ? "../" + ref.path : ""; };
      var source = Object.assign({}, d, { editing: undefined, slugTouched: undefined });
      out.unshift({ name: "projects/" + slug + ".html", data: enc.encode(pageHTML(d, src, source)) });
      out.push({ name: "js/projects-data.js", data: enc.encode(dataJS(listWithCurrent(d.preview.path))) });
      out.push({ name: "HOW-TO-UPLOAD.txt", data: enc.encode(
        "Studio Desk update for \"" + state.title + "\"\n\n" +
        "1. Copy the folders in this zip (projects, js, assets) into your website folder.\n" +
        "   When asked, choose REPLACE.\n" +
        "2. Upload the changed files to your web host.\n\n" +
        "Files in this update:\n" + out.map(function (e) { return " - " + e.name; }).join("\n") + "\n") });
      download(makeZip(out), "portfolio-update-" + slug + ".zip");
      say(exportStatus, "Downloaded portfolio-update-" + slug + ".zip. Unzip it into your site folder, then upload.");
      clearDraft();
    } catch (e) {
      console.error(e);
      say(exportStatus, "Something went wrong while packing: " + e.message, true);
    }
  }
  function exportListOnly() {
    var entries = list.filter(function (p) { return !p._new; });
    download(new Blob([dataJS(entries)], { type: "text/javascript" }), "projects-data.js");
    say(exportStatus, "Downloaded projects-data.js. Put it in your site's js/ folder (replace the old one), then upload it.");
  }

  /* ---------------- form binding ---------------- */
  function syncFields() {
    $$("[data-field]").forEach(function (el) {
      var k = el.getAttribute("data-field");
      if (el.type === "checkbox") el.checked = !!state[k]; else el.value = state[k] == null ? "" : state[k];
    });
    $("#slug-preview").textContent = currentSlug();
    $("#preview-field").hidden = !!state.useHeroAsPreview;
    renderDrops();
  }
  $$("[data-field]").forEach(function (el) {
    el.addEventListener("input", function () {
      var k = el.getAttribute("data-field");
      state[k] = el.type === "checkbox" ? el.checked : el.value;
      if (k === "slug") state.slugTouched = !!el.value;
      if (k === "title" && !state.slugTouched) { state.slug = slugify(state.title); $('[data-field="slug"]').value = state.slug; }
      if (k === "useHeroAsPreview") $("#preview-field").hidden = !!state.useHeroAsPreview;
      $("#slug-preview").textContent = currentSlug();
      changed();
    });
  });

  // Image pickers (click or drag a file onto them)
  function dropHTML(ref, label) {
    var src = previewSrc(ref);
    var name = ref ? (ref.fid && files[ref.fid] ? files[ref.fid].name : ref.path) : "";
    return '<span class="thumb" style="' + (src ? "background-image:url('" + src + "')" : "") + '">' + (src ? "" : "＋") + "</span>" +
      '<span class="meta"><b>' + esc(label || (src ? "Replace image" : "Choose an image")) + "</b>" +
      (name ? esc(name) : "Click, or drag a photo here") + "</span>" +
      '<input type="file" accept="image/*">';
  }
  function wireDrop(el, get, set) {
    el.innerHTML = dropHTML(get());
    var input = $("input", el);
    el.onclick = function (e) { if (e.target !== input) input.click(); };
    input.onchange = function () { if (input.files[0]) { set(addFile(input.files[0])); el.innerHTML = ""; wireDrop(el, get, set); changed(); } };
    el.ondragover = function (e) { e.preventDefault(); el.classList.add("is-over"); };
    el.ondragleave = function () { el.classList.remove("is-over"); };
    el.ondrop = function (e) {
      e.preventDefault(); el.classList.remove("is-over");
      var f = e.dataTransfer.files[0];
      if (f && /^image\//.test(f.type)) { set(addFile(f)); wireDrop(el, get, set); changed(); }
    };
  }
  function renderDrops() {
    wireDrop($('[data-img="hero"]'), function () { return state.hero; }, function (r) { state.hero = r; });
    wireDrop($('[data-img="preview"]'), function () { return state.preview; }, function (r) { state.preview = r; });
  }

  /* ---------------- blocks editor ---------------- */
  var BLOCK_NAMES = { h2: "Section (adds a button to the mini nav)", h3: "Sub-header", text: "Text", image: "Image (shown horizontal)", row: "Row of images (one caption)", video: "Video", quote: "Quote" };
  var blocksEl = $("#blocks");
  function renderBlocks() {
    blocksEl.innerHTML = "";
    state.blocks.forEach(function (b, i) {
      var el = document.createElement("div");
      el.className = "block";
      var body = "";
      if (b.type === "h2") body = '<div class="row"><label class="field"><span>Heading (Title Case)</span><input type="text" data-k="text" placeholder="Building the Base"></label>' +
        '<label class="field"><span>Mini-nav label</span><input type="text" data-k="navLabel" placeholder="Base"></label></div>';
      if (b.type === "h3") body = '<input type="text" data-k="text" placeholder="Why Walnut?">';
      if (b.type === "video") body = '<label class="field"><span>Video link</span><input type="text" data-k="url" placeholder="Google Drive, YouTube or Vimeo link"><small>Google Drive videos must be shared as "Anyone with the link".</small></label>' +
        '<label class="field"><span>Caption</span><input type="text" data-k="caption" placeholder="A timelapse of the full assembly."></label>';
      if (b.type === "text") body = '<textarea data-k="text" rows="4" placeholder="Tell the story of this part…"></textarea>';
      if (b.type === "quote") body = '<input type="text" data-k="text" placeholder="A highlight or key idea">';
      if (b.type === "image") body =
        '<div class="drop" data-slot="image"></div>' +
        '<label class="field" style="margin-top:.6rem"><span>Caption</span><input type="text" data-k="caption"></label>' +
        '<label class="field"><span>Description (alt)</span><input type="text" data-k="alt" placeholder="What\'s in the photo"></label>' +
        '<small>Shown as a horizontal 3:2 image. Crop out empty background before adding it.</small>';
      if (b.type === "row") {
        b.images = b.images || [];
        body = '<div class="row-imgs">' + [0, 1, 2, 3].map(function (k) { return '<div class="drop" data-row="' + k + '"></div>'; }).join("") + "</div>" +
          '<div class="row" style="margin-top:.6rem"><label class="field"><span>Tile shape</span><select data-k="shape"><option value="">Landscape (4:3)</option><option value="tall">Portrait (4:5)</option><option value="square">Square</option></select></label>' +
          '<label class="field"><span>Description (alt)</span><input type="text" data-k="alt"></label></div>' +
          '<label class="field"><span>One caption for the row</span><input type="text" data-k="caption" placeholder="From left to right: …, …, and …."></label>' +
          '<small>Add 2–4 images. Empty slots are skipped.</small>';
      }
      el.innerHTML =
        '<div class="block__bar"><span class="block__type">' + BLOCK_NAMES[b.type] + "</span>" +
        '<span class="block__tools"><button class="icon-btn" type="button" data-act="up" title="Move up">↑</button>' +
        '<button class="icon-btn" type="button" data-act="down" title="Move down">↓</button>' +
        '<button class="icon-btn" type="button" data-act="del" title="Remove">×</button></span></div>' + body;
      $$("[data-k]", el).forEach(function (f) {
        var k = f.getAttribute("data-k");
        f.value = b[k] || "";
        f.addEventListener("input", function () { b[k] = f.value; changed(); });
      });
      $$(".drop[data-slot]", el).forEach(function (d) {
        var slot = d.getAttribute("data-slot");
        wireDrop(d, function () { return b[slot]; }, function (r) { b[slot] = r; });
      });
      $$(".drop[data-row]", el).forEach(function (d) {
        var k = +d.getAttribute("data-row");
        wireDrop(d, function () { return b.images[k]; }, function (r) { b.images[k] = r; });
      });
      $$("[data-act]", el).forEach(function (btn) {
        btn.onclick = function () {
          var act = btn.getAttribute("data-act");
          if (act === "del") state.blocks.splice(i, 1);
          if (act === "up" && i > 0) state.blocks.splice(i - 1, 0, state.blocks.splice(i, 1)[0]);
          if (act === "down" && i < state.blocks.length - 1) state.blocks.splice(i + 1, 0, state.blocks.splice(i, 1)[0]);
          renderBlocks(); changed();
        };
      });
      blocksEl.appendChild(el);
    });
  }
  $$("[data-add]").forEach(function (btn) {
    btn.onclick = function () {
      state.blocks.push({ id: uid(), type: btn.getAttribute("data-add"), text: "", caption: "", alt: "", images: [] });
      renderBlocks(); changed();
      var last = blocksEl.lastElementChild; if (last) last.scrollIntoView({ behavior: "smooth", block: "center" });
    };
  });

  /* ---------------- project list manager ---------------- */
  var plistEl = $("#plist");
  function renderList() {
    var shown = listWithCurrent(state.hero ? "(new)" : "");
    if (!state.title) shown = shown.filter(function (p) { return !p._new; });
    plistEl.innerHTML = "";
    shown.forEach(function (p) {
      var li = document.createElement("li");
      if (p._new) li.className = "is-new";
      if (p._removed) li.className += " is-removed";
      li.innerHTML = '<div><div class="t">' + esc(p.title) + (p._new ? " <small>(this project)</small>" : "") + '</div><div class="s">' +
        esc([p.category, p.year].filter(Boolean).join(" · ")) + "</div></div>" +
        '<div class="tools"><button class="star' + (p.featured ? " on" : "") + '" type="button" title="Feature on home page">★</button>' +
        '<button class="icon-btn" type="button" data-m="up" title="Move up">↑</button>' +
        '<button class="icon-btn" type="button" data-m="down" title="Move down">↓</button>' +
        (p._new ? "" : '<button class="icon-btn" type="button" data-m="rm" title="' + (p._removed ? "Bring back" : "Remove from site") + '">' + (p._removed ? "↺" : "×") + "</button>") + "</div>";
      $(".star", li).onclick = function () {
        if (p._new) { state.featured = !state.featured; syncFields(); }
        else { var o = list.find(function (x) { return x.slug === p.slug; }); o.featured = !o.featured; }
        changed();
      };
      $$("[data-m]", li).forEach(function (b) {
        b.onclick = function () {
          var m = b.getAttribute("data-m");
          ensureNewInList();
          var i = list.findIndex(function (x) { return p._new ? x._new : x.slug === p.slug; });
          if (m === "rm") list[i]._removed = !list[i]._removed;
          if (m === "up" && i > 0) list.splice(i - 1, 0, list.splice(i, 1)[0]);
          if (m === "down" && i < list.length - 1) list.splice(i + 1, 0, list.splice(i, 1)[0]);
          changed();
        };
      });
      plistEl.appendChild(li);
    });
  }
  // the project being built gets a real slot in `list` once it is moved
  function ensureNewInList() {
    if (!state.title || list.some(function (x) { return x._new; })) return;
    var at = state.editing ? list.findIndex(function (x) { return x.slug === state.editing; }) : -1;
    var e = currentEntry("");
    if (at > -1) list[at] = e; else list.unshift(e);
  }

  /* ---------------- live preview ---------------- */
  var iframe = $("#preview"), timer = null;
  function renderPreview() {
    var d = Object.assign({}, state, { slug: currentSlug() });
    var html = pageHTML(d, previewSrc, null);
    var y = 0;
    try { y = iframe.contentWindow.scrollY || 0; } catch (e) { /* ignore */ }
    iframe.onload = function () {
      try {
        var doc = iframe.contentDocument;
        doc.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("is-visible"); });
        iframe.contentWindow.scrollTo(0, y);
      } catch (e) { /* ignore */ }
    };
    iframe.srcdoc = html;
    // card preview (same markup as the live site's matchbook label)
    var img = state.useHeroAsPreview ? previewSrc(state.hero) : (previewSrc(state.preview) || previewSrc(state.hero));
    $("#card-stage").innerHTML =
      '<a class="label" style="--card:var(--marigold);--tilt:-1.4deg">' +
      '<span class="label__top"><span>No. 01 · ' + esc(state.year) + "</span><span>" + esc(state.category || "Category") + "</span></span>" +
      '<span class="label__img">' + (img ? '<img src="' + img + '" alt="">' : "") + "</span>" +
      '<span class="label__title">' + esc(state.title || "Project title") + "</span>" +
      (state.blurb ? '<span class="label__blurb">' + esc(state.blurb) + "</span>" : "") +
      '<span class="label__cta">View project →</span></a>';
  }
  function changed() {
    renderList();
    saveDraft();
    clearTimeout(timer);
    timer = setTimeout(renderPreview, 250);
  }
  $$("[data-tab]").forEach(function (b) {
    b.onclick = function () {
      var t = b.getAttribute("data-tab");
      $$("[data-tab]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      $("#frame-page").hidden = t !== "page"; $("#frame-card").hidden = t !== "card";
    };
  });

  /* ---------------- drafts (text only; images must be re-added) ---------------- */
  var DRAFT_KEY = "studioDeskDraft";
  function saveDraft() {
    try {
      var copy = JSON.parse(JSON.stringify(state, function (k, v) { return v && v.fid ? null : v; }));
      localStorage.setItem(DRAFT_KEY, JSON.stringify(copy));
    } catch (e) { /* storage unavailable: fine */ }
  }
  function clearDraft() { try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* ignore */ } }
  try {
    var draft = localStorage.getItem(DRAFT_KEY);
    if (draft && JSON.parse(draft).title) {
      var rb = $("#btn-restore"); rb.hidden = false;
      rb.onclick = function () {
        state = Object.assign(blank(), JSON.parse(draft));
        rb.hidden = true;
        say($("#start-status"), "Draft restored. Re-add any new images; text and existing site images are back.");
        refreshAll();
      };
    }
  } catch (e) { /* ignore */ }

  /* ---------------- start / open ---------------- */
  $("#btn-new").onclick = function () {
    if (state.title && !confirmReset()) return;
    state = blank(); list = list.filter(function (p) { return !p._new; });
    say($("#start-status"), "Fresh project. Fill in the steps below.");
    refreshAll();
  };
  function confirmReset() {
    var b = $("#btn-new");
    if (b.dataset.armed) { delete b.dataset.armed; b.textContent = "New project"; return true; }
    b.dataset.armed = "1"; b.textContent = "Click again to clear the form";
    setTimeout(function () { delete b.dataset.armed; b.textContent = "New project"; }, 3500);
    return false;
  }
  $("#open-file").onchange = function () {
    var f = this.files[0]; if (!f) return;
    f.text().then(function (txt) {
      var doc = new DOMParser().parseFromString(txt, "text/html");
      var src = doc.getElementById("project-source");
      if (!src) return say($("#start-status"), "That page wasn't made with the Studio Desk, so it can't be opened here (edit it by hand, or rebuild it here).", true);
      var d = JSON.parse(src.textContent);
      state = Object.assign(blank(), d, { editing: d.slug, slugTouched: true });
      var existing = list.find(function (p) { return p.slug === d.slug; });
      if (existing) state.featured = !!existing.featured;
      say($("#start-status"), "Opened \"" + d.title + "\". Changes will replace the old version when you download.");
      refreshAll();
    });
    this.value = "";
  };

  function refreshAll() { syncFields(); renderBlocks(); changed(); }
  $("#btn-export").onclick = exportZip;
  $("#btn-list-only").onclick = exportListOnly;

  // A new project starts with a sensible outline
  state.blocks = [
    { id: uid(), type: "h2", text: "The Brief", navLabel: "Brief" }, { id: uid(), type: "text", text: "" },
    { id: uid(), type: "h2", text: "Design", navLabel: "Design" }, { id: uid(), type: "text", text: "" }, { id: uid(), type: "row", images: [] },
    { id: uid(), type: "h2", text: "Process", navLabel: "Process" }, { id: uid(), type: "text", text: "" }, { id: uid(), type: "image" },
    { id: uid(), type: "h2", text: "Final Result", navLabel: "Result" }, { id: uid(), type: "text", text: "" }, { id: uid(), type: "row", images: [], shape: "tall" },
    { id: uid(), type: "h2", text: "What I Took Away", navLabel: "Takeaways" }, { id: uid(), type: "text", text: "" }
  ];
  refreshAll();
})();
