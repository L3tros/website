/* infofenster.js – Infofenster beim Besuch der Webseite
   Hier oben die Texte pflegen. Datum immer JJJJ-MM-TT.
   Jeder Eintrag verschwindet nach seinem Tag ("bis") von allein.
   Ist nichts mehr übrig, kommt auch kein Fenster mehr.
   Pro Besuch erscheint es einmal, bis man auf "Verstanden" klickt. */
"use strict";
(function () {
  var KUECHE = [
    { bis: "2027-01-02", tag: "Samstag, 2.1.",  zeit: "17 bis 20 Uhr", text: "Keine Küche, nur Getränke", rot: true },
    { bis: "2027-01-03", tag: "Sonntag, 3.1.",  zeit: "11 bis 14 Uhr und 16.30 bis 19 Uhr", text: "Keine Küche, nur Getränke", rot: true },
    { bis: "2027-01-04", tag: "Montag, 4.1.",   text: "Ruhetag" },
    { bis: "2027-01-05", tag: "Dienstag, 5.1.", text: "Küche offen, solange der Vorrat reicht" },
    { bis: "2027-01-06", tag: "Mittwoch, 6.1.", zeit: "10 bis 16 Uhr", text: "Kleine Karte" }
  ];
  var FERIEN = {
    bis: "2027-02-15",
    titel: "Betriebsferien",
    zeit: "7. Januar bis 14. Februar",
    text: "Aufgrund einer Baustelle dauern sie dieses Mal etwas länger. Ab Dienstag, 16. Februar, sind wir wieder für euch da."
  };

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function el(tag, klasse, text) {
    var e = document.createElement(tag);
    if (klasse) e.className = klasse;
    if (text) e.textContent = text;
    return e;
  }

  var jetzt = new Date(), heute = iso(jetzt);
  var morgen = iso(new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate() + 1));
  var tage = KUECHE.filter(function (t) { return t.bis >= heute; });
  var ferien = FERIEN.bis >= heute;
  if (!tage.length && !ferien) return;

  var KEY = "moench-info-" + heute;
  try { if (sessionStorage.getItem(KEY)) return; } catch (e) {}

  var d = el("dialog", "info-fenster");
  if (!d.showModal) return;
  d.setAttribute("aria-labelledby", "infoTitel");

  var logo = el("img", "info-logo");
  logo.src = "/img/logo-192.webp"; logo.alt = ""; logo.width = 72; logo.height = 72;
  d.appendChild(logo);
  var h = el("h2", "", "Kurze Info"); h.id = "infoTitel";
  d.appendChild(h);

  if (tage.length) {
    d.appendChild(el("h3", "", "Unsere Küche in den nächsten Tagen"));
    var liste = el("ul", "info-tage");
    tage.forEach(function (t) {
      var li = el("li", t.rot ? "rot" : "");
      var vor = t.bis === heute ? "Heute, " : t.bis === morgen ? "Morgen, " : "";
      li.appendChild(el("b", "", vor + t.tag));
      if (t.zeit) li.appendChild(el("em", "", t.zeit));
      li.appendChild(el("span", "", t.text));
      liste.appendChild(li);
    });
    d.appendChild(liste);
  }
  if (ferien) {
    var box = el("div", "info-ferien");
    box.appendChild(el("h3", "", FERIEN.titel));
    box.appendChild(el("strong", "", FERIEN.zeit));
    box.appendChild(el("p", "", FERIEN.text));
    d.appendChild(box);
  }

  var ok = el("button", "btn", "Verstanden");
  ok.type = "button"; ok.autofocus = true;
  ok.addEventListener("click", function () { d.close(); });
  var fuss = el("div", "info-fuss");
  fuss.appendChild(ok);
  d.appendChild(fuss);
  d.addEventListener("close", function () {
    document.body.style.overflow = "";
    try { sessionStorage.setItem(KEY, "1"); } catch (e) {}
    d.remove();
  });

  document.body.appendChild(d);
  document.body.style.overflow = "hidden";
  d.showModal();
  d.scrollTop = 0;
})();
