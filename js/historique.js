/*
 * historique.js — Enregistrement des résultats dans le localStorage
 * et dessin du graphique de progression (SVG, sans bibliothèque).
 */
(function (D) {
  "use strict";

  var CLE = "dictee.historique";
  var MAXIMUM = 500; // on garde au plus 500 résultats

  /** Renvoie la liste des résultats, du plus ancien au plus récent. */
  function lister() {
    try {
      var donnees = JSON.parse(localStorage.getItem(CLE) || "[]");
      return Array.isArray(donnees) ? donnees : [];
    } catch (e) {
      return []; // données abîmées : on repart de zéro plutôt que de planter
    }
  }

  /**
   * Ajoute un résultat.
   * @param {object} r { titre, niveau, note, nbFautes, compte, duJour }
   */
  function ajouter(r) {
    var liste = lister();
    liste.push({
      date: new Date().toISOString(),
      titre: r.titre,
      niveau: r.niveau,
      note: r.note,
      nbFautes: r.nbFautes,
      compte: r.compte,
      duJour: !!r.duJour   // faite comme « dictée du jour »
    });
    if (liste.length > MAXIMUM) liste = liste.slice(liste.length - MAXIMUM);
    localStorage.setItem(CLE, JSON.stringify(liste));
    return liste;
  }

  function effacer() {
    localStorage.removeItem(CLE);
  }

  /** Statistiques simples sur la liste. */
  function statistiques(liste) {
    if (!liste.length) return null;
    var notes = liste.map(function (r) { return r.note; });
    var somme = notes.reduce(function (a, b) { return a + b; }, 0);
    // Progression : moyenne des 5 derniers essais comparée aux 5 précédents
    var derniers = notes.slice(-5), precedents = notes.slice(-10, -5);
    var moy = function (t) { return t.reduce(function (a, b) { return a + b; }, 0) / t.length; };
    return {
      nombre: liste.length,
      moyenne: somme / liste.length,
      meilleure: Math.max.apply(null, notes),
      derniere: notes[notes.length - 1],
      evolution: precedents.length ? moy(derniers) - moy(precedents) : null
    };
  }

  /**
   * Dessine la courbe des notes (les 30 dernières) dans un élément <svg>
   * dont le viewBox fait 600 × 240.
   */
  function dessinerGraphique(svg, liste) {
    var NS = "http://www.w3.org/2000/svg";
    var L = 600, H = 240, marge = { g: 34, d: 14, h: 14, b: 26 };
    var largeur = L - marge.g - marge.d, hauteur = H - marge.h - marge.b;
    var points = liste.slice(-30);
    svg.innerHTML = "";

    function element(nom, attributs, texte) {
      var el = document.createElementNS(NS, nom);
      Object.keys(attributs).forEach(function (k) { el.setAttribute(k, attributs[k]); });
      if (texte !== undefined) el.textContent = texte;
      svg.appendChild(el);
      return el;
    }
    var y = function (note) { return marge.h + hauteur * (1 - note / 20); };

    // Lignes horizontales de 0 à 20
    [0, 5, 10, 15, 20].forEach(function (n) {
      element("line", { x1: marge.g, x2: L - marge.d, y1: y(n), y2: y(n), "class": "grille" });
      element("text", { x: marge.g - 8, y: y(n) + 4, "text-anchor": "end", "class": "axe-texte" }, n);
    });

    if (!points.length) {
      element("text", { x: L / 2, y: H / 2, "text-anchor": "middle", "class": "axe-texte" },
        "Ta courbe apparaîtra après ta première dictée.");
      return;
    }

    var pas = points.length > 1 ? largeur / (points.length - 1) : 0;
    var x = function (i) { return points.length > 1 ? marge.g + i * pas : marge.g + largeur / 2; };
    var coords = points.map(function (r, i) { return x(i) + "," + y(r.note); });
    // Surface colorée sous la courbe
    if (points.length > 1) {
      element("polygon", {
        points: x(0) + "," + y(0) + " " + coords.join(" ") + " " + x(points.length - 1) + "," + y(0),
        "class": "aire"
      });
    }
    element("polyline", { points: coords.join(" "), "class": "courbe" });

    points.forEach(function (r, i) {
      var c = element("circle", { cx: x(i), cy: y(r.note), r: 4.5, "class": "point" });
      // Infobulle au survol
      var titre = document.createElementNS(NS, "title");
      titre.textContent = new Date(r.date).toLocaleDateString("fr-FR") + " — " + r.titre + " : " +
        String(r.note).replace(".", ",") + "/20";
      c.appendChild(titre);
    });

    // Légende de l'axe horizontal
    element("text", { x: marge.g, y: H - 6, "class": "axe-texte" },
      points.length > 1 ? "← plus ancien" : "");
    element("text", { x: L - marge.d, y: H - 6, "text-anchor": "end", "class": "axe-texte" }, "plus récent →");
  }

  D.historique = {
    lister: lister,
    ajouter: ajouter,
    effacer: effacer,
    statistiques: statistiques,
    dessinerGraphique: dessinerGraphique
  };
})(window.Dictee = window.Dictee || {});
