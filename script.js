/* script.js – Zum Mönchberger
   1. Abschnitte stapeln sich beim Scrollen (wie kuvanmedia.de)
   2. Vollbild-Menü
   3. Sprungmarken trotz gestapelter Abschnitte
   4. Telefon und Mail einblenden
   5. Live-Status "Jetzt geöffnet / Gerade geschlossen / Heute geschlossen"
      für den Mönchberger und das Déjà Vu (Daten aus /oeffnungszeiten.json,
      sonst die festen Zeiten unten) */
"use strict";
(function () {
  var red = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 1. Stapeln: jeder Abschnitt bleibt stehen, bis der nächste sich darüber schiebt */
  var main = document.querySelector("main.stack");
  var secs = main ? [].slice.call(main.children).filter(function (x) { return x.tagName === "SECTION"; }) : [];
  function hd() { var h = document.querySelector("header.top"); return h ? h.offsetHeight : 0; }
  function stick() {
    var vh = innerHeight, top = hd();
    secs.forEach(function (sec, i) { sec.style.zIndex = i + 1; sec.style.top = Math.min(top, vh - sec.offsetHeight) + "px"; });
  }
  window.__stick = stick;
  if (secs.length) {
    stick();
    addEventListener("resize", stick);
    addEventListener("load", stick);
    if (document.fonts) document.fonts.ready.then(stick);
    if (!red) {
      secs.forEach(function (x) { x.classList.add("dim"); });
      var tick = false;
      addEventListener("scroll", function () {
        if (tick) return; tick = true;
        requestAnimationFrame(function () {
          tick = false;
          for (var i = 0; i < secs.length - 1; i++) {
            var n = secs[i + 1].getBoundingClientRect().top, vh = innerHeight;
            secs[i].style.setProperty("--o", (Math.max(0, Math.min(1, (vh - n) / vh)) * .55).toFixed(3));
          }
        });
      }, { passive: true });
    }
  }

  /* 2. Menü */
  var m = document.getElementById("menu"), mb = document.getElementById("menuBtn"), mc = document.getElementById("menuClose");
  function menu(o) {
    if (!m) return;
    m.hidden = !o;
    mb.setAttribute("aria-expanded", o ? "true" : "false");
    document.body.style.overflow = o ? "hidden" : "";
    if (o) mc.focus(); else mb.focus({ preventScroll: true });
  }
  if (m && mb && mc) {
    mb.addEventListener("click", function () { menu(true); });
    mc.addEventListener("click", function () { menu(false); });
    [].forEach.call(m.querySelectorAll("a"), function (a) { a.addEventListener("click", function () { if (!a.hasAttribute("data-u")) menu(false); }); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !m.hidden) menu(false); });
  }

  /* 3. Sprungmarken: wegen der gestapelten Abschnitte die echte Position selbst berechnen */
  function natTop(el) {
    var sec = el.closest("main.stack>section");
    if (!sec || !main) return el.getBoundingClientRect().top + scrollY;
    var y = main.getBoundingClientRect().top + scrollY, p = sec.previousElementSibling;
    while (p) { if (p.tagName === "SECTION") y += p.offsetHeight; p = p.previousElementSibling; }
    if (el !== sec) { var q = el; while (q && q !== sec) { y += q.offsetTop; q = q.offsetParent; } }
    return y;
  }
  function goTo(id, smooth) {
    var t = document.getElementById(id); if (!t) return false;
    var off = hd();
    var y = natTop(t) - (t.closest("main.stack>section") === t ? off : off + 16);
    scrollTo({ top: Math.max(0, y), behavior: smooth && !red ? "smooth" : "auto" });
    return true;
  }
  document.addEventListener("click", function (e) {
    var l = e.target.closest('a[href*="#"]'); if (!l || l.hasAttribute("data-u")) return;
    var u = new URL(l.href, location.href);
    if (u.pathname.replace(/index\.html$/, "") !== location.pathname.replace(/index\.html$/, "") || !u.hash) return;
    var id = decodeURIComponent(u.hash.slice(1)); if (!document.getElementById(id)) return;
    e.preventDefault();
    if (m && !m.hidden) menu(false);
    setTimeout(function () { goTo(id, true); history.replaceState(null, "", u.hash); }, 30);
  });
  if (location.hash && main) addEventListener("load", function () {
    setTimeout(function () { stick(); goTo(decodeURIComponent(location.hash.slice(1)), false); }, 80);
  });

  /* 4. Telefon und Mail einblenden */
  function toggle(btnId, wrapId, show, hide) {
    var b = document.getElementById(btnId), w = document.getElementById(wrapId);
    if (!b || !w) return;
    b.addEventListener("click", function () {
      var on = w.hidden;
      w.hidden = !on;
      b.textContent = on ? hide : show;
      b.setAttribute("aria-expanded", on ? "true" : "false");
      if (window.__stick) window.__stick();
    });
  }
  var pl = document.getElementById("phoneLink");
  if (pl) { var p1 = "07032", p2 = "73552"; pl.textContent = p1 + " " + p2; pl.href = "tel:+49" + p1.slice(1) + p2; }
  toggle("showPhoneBtn", "phoneWrap", "Telefon anzeigen", "Telefon ausblenden");
  toggle("showMailBtn", "mailWrap", "Mail anzeigen", "Mail ausblenden");

  /* 5. Live-Status */
  // Feste Zeiten in Minuten ab Mitternacht (0 = Sonntag). Gelten, wenn Google nichts liefert.
  var FEST = {
    moench: { 0: [[660, 780], [990, 1140]], 2: [[1020, 1200]], 4: [[1020, 1200]], 5: [[1020, 1260]], 6: [[960, 1200]] },
    deja:   { 3: [[1200, 1440]], 4: [[1200, 1440]], 5: [[1200, 1740]], 6: [[1200, 1740]] }
  };
  var TAG = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function uhr(min) { min = min % 1440; var h = Math.floor(min / 60), mi = min % 60; return h + (mi ? "." + pad(mi) : "") + " Uhr"; }
  function schliess(ort, d) { return ort === "moench" && window.moenchSchliesstag ? window.moenchSchliesstag(iso(d)) : null; }

  // Zeiträume eines Tages aus den Google-Daten (oder null, wenn Google den Tag nicht abdeckt)
  function googleTag(o, d) {
    if (!o || !o.perioden || !o.stand) return null;
    if (Date.now() - new Date(o.stand).getTime() > 2 * 864e5) return null;
    var tag = iso(d), liste = [], abgedeckt = false;
    o.perioden.forEach(function (p) {
      if (!p.open || !p.open.date) return;
      var od = p.open.date.year + "-" + pad(p.open.date.month) + "-" + pad(p.open.date.day);
      abgedeckt = abgedeckt || od >= tag;
      if (od !== tag) return;
      var von = p.open.hour * 60 + (p.open.minute || 0);
      var bis = p.close ? p.close.hour * 60 + (p.close.minute || 0) : 1440;
      if (bis <= von) bis += 1440;
      liste.push([von, bis]);
    });
    if (!liste.length && !abgedeckt) return null;
    return liste;
  }
  function zeitenAm(ort, d, g) {
    if (schliess(ort, d)) return [];
    var gt = googleTag(g, d);
    return gt !== null ? gt : (FEST[ort][d.getDay()] || []).slice();
  }
  function berechne(ort, g) {
    var jetzt = new Date(), min = jetzt.getHours() * 60 + jetzt.getMinutes();
    var gestern = new Date(jetzt.getTime() - 864e5);
    var heute = zeitenAm(ort, jetzt, g);
    // Nacht von gestern, die über Mitternacht geht (Bar bis 5 Uhr)
    var offenBis = null;
    zeitenAm(ort, gestern, g).forEach(function (z) { if (z[1] > 1440 && min < z[1] - 1440) offenBis = z[1]; });
    heute.forEach(function (z) { if (min >= z[0] && min < z[1]) offenBis = z[1]; });
    if (offenBis !== null) return { k: "offen", t: "Jetzt geöffnet", l: "bis " + uhr(offenBis) };
    var spaeter = heute.filter(function (z) { return z[0] > min; })[0];
    if (spaeter) return { k: "zu", t: "Gerade geschlossen", l: "heute ab " + uhr(spaeter[0]) };
    var naechst = "";
    for (var i = 1; i <= 7; i++) {
      var d = new Date(jetzt.getTime() + i * 864e5), z = zeitenAm(ort, d, g);
      if (z.length) { naechst = (i === 1 ? "morgen" : TAG[d.getDay()]) + " ab " + uhr(z[0][0]); break; }
    }
    var grund = schliess(ort, jetzt);
    if (!heute.length) return { k: "zu", t: "Heute geschlossen", l: (grund ? grund + ", " : "") + (naechst ? "wieder " + naechst : "") };
    return { k: "zu", t: "Gerade geschlossen", l: naechst ? "wieder " + naechst : "" };
  }
  function zeigen(el, s) {
    if (!el) return;
    el.classList.remove("offen", "zu"); el.classList.add(s.k);
    el.innerHTML = '<span class="dot" aria-hidden="true"></span><span><span class="haupt"></span> <span class="lang"></span></span>';
    el.querySelector(".haupt").textContent = s.t;
    el.querySelector(".lang").textContent = s.l || "";
  }
  function alle(daten) {
    var o = daten && daten.orte ? daten.orte : {};
    [].forEach.call(document.querySelectorAll("[data-status]"), function (el) {
      var ort = el.getAttribute("data-status");
      if (FEST[ort]) zeigen(el, berechne(ort, o[ort]));
    });
    var h = new Date().getDay(), row = document.querySelector('.hours-row[data-tag="' + h + '"]');
    if (row) row.classList.add("heute");
  }
  if (document.querySelector("[data-status]")) {
    alle(null);
    if (window.fetch) fetch("/oeffnungszeiten.json", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (j) { window.__oz = j; alle(j); } })
      .catch(function () {});
    setInterval(function () { alle(window.__oz || null); }, 60000);
  }
})();
