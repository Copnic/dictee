/*
 * clavier.js — Clavier AZERTY intégré à l'application.
 *
 * Sur téléphone, le clavier du système propose des mots et corrige les fautes :
 * impossible de faire une vraie dictée. Ce clavier le remplace dans la zone
 * d'écriture : aucune suggestion, aucune correction, aucune majuscule automatique.
 *
 * - La zone garde son curseur (on peut toucher le texte pour se placer),
 *   mais l'attribut inputmode="none" empêche le clavier du système de s'ouvrir.
 * - Le choix est enregistré dans localStorage (clé "dictee.clavier") :
 *   "auto" (clavier intégré sur écran tactile), "integre" ou "systeme".
 */
(function (D) {
  "use strict";

  var CLE = "dictee.clavier";
  var MODES = ["auto", "integre", "systeme"];

  // Disposition des touches. Une chaîne = un caractère à écrire ;
  // un objet = touche spéciale (action) ou touche plus large.
  var ACCENTS = ["é", "è", "ê", "à", "ç", "ù", "â", "î", "ô", "û"];
  var PAGES = {
    lettres: [
      ACCENTS,
      ["a", "z", "e", "r", "t", "y", "u", "i", "o", "p"],
      ["q", "s", "d", "f", "g", "h", "j", "k", "l", "m"],
      [{ action: "maj", libelle: "⇧", nom: "Majuscule", large: 1.3 },
        "w", "x", "c", "v", "b", "n", "œ", "'",
        { action: "effacer", libelle: "⌫", nom: "Effacer", large: 1.3 }],
      [{ action: "page", vers: "signes", libelle: "?123", nom: "Ponctuation et chiffres", large: 1.6 },
        ",", { action: "espace", libelle: "espace", nom: "Espace", large: 4.6 }, ".",
        { action: "ligne", libelle: "↵", nom: "Retour à la ligne", large: 1.6 }]
    ],
    signes: [
      ACCENTS,
      ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
      [".", ",", ";", ":", "!", "?", "'", "-", "«", "»"],
      [{ action: "maj", libelle: "⇧", nom: "Majuscule", large: 1.5 },
        "ë", "ï", "ü", "œ", "æ", "…", "\"",
        { action: "effacer", libelle: "⌫", nom: "Effacer", large: 1.5 }],
      [{ action: "page", vers: "lettres", libelle: "abc", nom: "Lettres", large: 1.6 },
        "(", { action: "espace", libelle: "espace", nom: "Espace", large: 4.6 }, ")",
        { action: "ligne", libelle: "↵", nom: "Retour à la ligne", large: 1.6 }]
    ]
  };

  // Appui long sur une lettre : ses variantes (comme sur les claviers de téléphone).
  var VARIANTES = {
    a: ["à", "â", "æ", "ä"],
    c: ["ç"],
    e: ["é", "è", "ê", "ë"],
    i: ["î", "ï"],
    o: ["ô", "œ", "ö"],
    u: ["ù", "û", "ü"],
    y: ["ÿ"]
  };
  var DELAI_APPUI_LONG = 380; // millisecondes

  var zone = null;        // la zone d'écriture (textarea)
  var boite = null;       // le conteneur du clavier
  var aide = null;        // l'aide « désactive les suggestions » (clavier du système)
  var page = "lettres";
  var majuscule = 0;      // 0 = minuscules, 1 = une majuscule, 2 = verrouillage
  var dernierMaj = 0;     // pour détecter le double appui sur ⇧
  var repetition = null;  // effacement continu quand on garde le doigt sur ⌫
  var attente = null;     // lettre à variantes en cours d'appui : { touche, minuteur, ouvert }
  var bulle = null;       // la bulle des variantes, quand elle est ouverte

  /* ---------- Réglage ---------- */

  function mode() {
    var m = localStorage.getItem(CLE);
    return MODES.indexOf(m) >= 0 ? m : "auto";
  }

  function choisirMode(m) {
    if (MODES.indexOf(m) < 0) return;
    localStorage.setItem(CLE, m);
    appliquer();
  }

  /** Écran tactile (téléphone, tablette) ? */
  function tactile() {
    return !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  }

  /** Le clavier intégré est-il utilisé avec le réglage actuel ? */
  function actif() {
    var m = mode();
    return m === "integre" || (m === "auto" && tactile());
  }

  /* ---------- Écriture dans la zone ---------- */

  /** Prévient l'application que le texte a changé (brouillon, etc.). */
  function signalerChangement() {
    zone.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function ecrire(texte) {
    if (zone.readOnly || zone.disabled) return;
    var debut = zone.selectionStart, fin = zone.selectionEnd;
    zone.setRangeText(texte, debut, fin, "end");
    signalerChangement();
    garderCurseurVisible();
  }

  function effacer() {
    if (zone.readOnly || zone.disabled) return;
    var debut = zone.selectionStart, fin = zone.selectionEnd;
    if (debut === fin) {
      if (debut === 0) return;
      // Un caractère hors du plan de base (rare) occupe deux positions.
      var code = zone.value.charCodeAt(debut - 1);
      debut -= (code >= 0xdc00 && code <= 0xdfff && debut > 1) ? 2 : 1;
    }
    zone.setRangeText("", debut, fin, "end");
    signalerChangement();
    garderCurseurVisible();
  }

  /** Fait défiler la zone pour que le curseur reste visible. */
  function garderCurseurVisible() {
    if (zone.selectionEnd === zone.value.length) zone.scrollTop = zone.scrollHeight;
  }

  /* ---------- Construction du clavier ---------- */

  /** Applique la majuscule en cours à un caractère. */
  function casse(t) {
    var car = majuscule ? t.toLocaleUpperCase("fr") : t;
    // « ß » ou autres cas où la majuscule fait deux lettres : on garde la minuscule.
    return car.length !== t.length ? t : car;
  }

  function dessiner() {
    fermerVariantes();
    boite.innerHTML = "";
    PAGES[page].forEach(function (rangee, numero) {
      var ligne = document.createElement("div");
      ligne.className = "clavier-rangee" + (numero === 0 ? " clavier-accents" : "");
      rangee.forEach(function (t) {
        var touche = document.createElement("button");
        touche.type = "button";
        touche.className = "touche";
        if (typeof t === "string") {
          var car = casse(t);
          touche.textContent = car;
          touche.dataset.car = car;
          touche.setAttribute("aria-label", car);
          if (VARIANTES[t]) {
            touche.dataset.base = t;
            touche.classList.add("a-variantes");
            touche.title = "Appui long : " + VARIANTES[t].map(casse).join(" ");
          }
        } else {
          touche.textContent = t.libelle;
          touche.dataset.action = t.action;
          if (t.vers) touche.dataset.vers = t.vers;
          touche.setAttribute("aria-label", t.nom);
          touche.classList.add("speciale", "touche-" + t.action);
          if (t.action === "maj") {
            touche.setAttribute("aria-pressed", majuscule ? "true" : "false");
            if (majuscule) touche.classList.add("enfoncee");
            if (majuscule === 2) touche.classList.add("verrou");
          }
        }
        touche.style.flexGrow = (typeof t === "object" && t.large) || 1;
        ligne.appendChild(touche);
      });
      boite.appendChild(ligne);
    });
  }

  function appuyer(touche) {
    if (touche.dataset.car) {
      ecrire(touche.dataset.car);
      if (majuscule === 1) { majuscule = 0; dessiner(); } // une seule majuscule
      return;
    }
    switch (touche.dataset.action) {
      case "espace": ecrire(" "); break;
      case "ligne": ecrire("\n"); break;
      case "effacer": effacer(); break;
      case "page": page = touche.dataset.vers; dessiner(); break;
      case "maj":
        var maintenant = Date.now();
        if (majuscule === 0) majuscule = 1;
        else if (majuscule === 1 && maintenant - dernierMaj < 350) majuscule = 2;
        else majuscule = 0;
        dernierMaj = maintenant;
        dessiner();
        break;
    }
  }

  /* ---------- Bulle des variantes (appui long) ---------- */

  function ouvrirVariantes(touche) {
    fermerVariantes();
    bulle = document.createElement("div");
    bulle.className = "clavier-variantes";
    bulle.setAttribute("role", "group");
    bulle.setAttribute("aria-label", "Variantes de " + touche.dataset.car);
    VARIANTES[touche.dataset.base].forEach(function (v) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "touche variante";
      b.textContent = casse(v);
      b.dataset.car = casse(v);
      b.setAttribute("aria-label", casse(v));
      bulle.appendChild(b);
    });
    boite.appendChild(bulle);
    // Placée juste au-dessus de la touche, sans dépasser du clavier.
    var rb = boite.getBoundingClientRect(), rt = touche.getBoundingClientRect();
    var gauche = rt.left - rb.left + rt.width / 2 - bulle.offsetWidth / 2;
    gauche = Math.max(4, Math.min(gauche, rb.width - bulle.offsetWidth - 4));
    bulle.style.left = gauche + "px";
    bulle.style.top = (rt.top - rb.top - bulle.offsetHeight - 6) + "px";
  }

  function fermerVariantes() {
    if (bulle && bulle.parentNode) bulle.parentNode.removeChild(bulle);
    bulle = null;
  }

  /** Écrit une variante choisie dans la bulle. */
  function choisirVariante(b) {
    ecrire(b.dataset.car);
    fermerVariantes();
    if (majuscule === 1) { majuscule = 0; dessiner(); }
  }

  function annulerAttente() {
    if (attente) clearTimeout(attente.minuteur);
    attente = null;
  }

  function arreterRepetition() {
    clearTimeout(repetition);
    clearInterval(repetition);
    repetition = null;
  }

  /** Branche les événements du clavier (une seule fois). */
  function brancher() {
    // pointerdown + preventDefault : la zone garde le focus et son curseur.
    boite.addEventListener("pointerdown", function (e) {
      var touche = e.target.closest(".touche");
      if (!touche) { fermerVariantes(); return; }
      e.preventDefault();
      if (document.activeElement !== zone) zone.focus({ preventScroll: true });
      // Toucher une variante dans la bulle ouverte
      if (touche.classList.contains("variante")) { choisirVariante(touche); return; }
      fermerVariantes();
      touche.classList.add("appuyee");
      // Lettre à variantes : on attend de savoir si c'est un appui long.
      if (touche.dataset.base) {
        annulerAttente();
        attente = { touche: touche, ouvert: false };
        attente.minuteur = setTimeout(function () {
          if (!attente) return;
          attente.ouvert = true;
          ouvrirVariantes(touche);
        }, DELAI_APPUI_LONG);
        return;
      }
      appuyer(touche);
      if (touche.dataset.action === "effacer") {
        // Garder le doigt sur ⌫ efface en continu.
        repetition = setTimeout(function () {
          repetition = setInterval(effacer, 70);
        }, 450);
      }
    });
    // Doigt levé : appui court → la lettre ; appui long → on peut glisser sur une variante.
    boite.addEventListener("pointerup", function (e) {
      boite.querySelectorAll(".appuyee").forEach(function (t) { t.classList.remove("appuyee"); });
      arreterRepetition();
      if (!attente) return;
      var a = attente;
      annulerAttente();
      if (!a.ouvert) { appuyer(a.touche); return; }
      var sous = document.elementFromPoint(e.clientX, e.clientY);
      var variante = sous && sous.closest && sous.closest(".variante");
      if (variante) choisirVariante(variante); // sinon la bulle reste ouverte pour un toucher
    });
    boite.addEventListener("pointercancel", function () {
      boite.querySelectorAll(".appuyee").forEach(function (t) { t.classList.remove("appuyee"); });
      arreterRepetition();
      annulerAttente();
    });
    // Toucher ailleurs que sur le clavier ferme la bulle.
    document.addEventListener("pointerdown", function (e) {
      if (bulle && !boite.contains(e.target)) fermerVariantes();
    });
    // Accessibilité : le clavier reste utilisable avec Entrée/Espace sur une touche.
    boite.addEventListener("click", function (e) {
      if (e.detail !== 0) return; // vrai clic déjà traité par pointerdown
      var touche = e.target.closest(".touche");
      if (touche) appuyer(touche);
    });
    boite.addEventListener("contextmenu", function (e) { e.preventDefault(); });

    // La zone verrouillée (fin de dictée) masque le clavier.
    new MutationObserver(afficherSelonEtat).observe(zone, { attributes: true, attributeFilter: ["readonly", "disabled"] });
    if (window.matchMedia) {
      var requete = window.matchMedia("(pointer: coarse)");
      if (requete.addEventListener) requete.addEventListener("change", appliquer);
    }
  }

  function afficherSelonEtat() {
    var utiliser = actif();
    boite.hidden = !utiliser || zone.readOnly || zone.disabled;
  }

  /** Applique le réglage : clavier intégré ou clavier du système. */
  function appliquer() {
    if (!zone) return;
    var utiliser = actif();
    if (utiliser) zone.setAttribute("inputmode", "none");
    else zone.removeAttribute("inputmode");
    document.body.classList.toggle("avec-clavier-integre", utiliser);
    afficherSelonEtat();
    // L'aide pour couper les suggestions ne sert qu'avec le clavier du système, sur écran tactile.
    if (aide) aide.hidden = utiliser || !tactile();
  }

  /**
   * Installe le clavier sous la zone d'écriture.
   * @param {HTMLTextAreaElement} zoneSaisie
   * @param {HTMLElement} conteneur  élément vide qui recevra les touches
   * @param {HTMLElement} [blocAide] aide « désactive les suggestions »
   */
  function init(zoneSaisie, conteneur, blocAide) {
    zone = zoneSaisie;
    boite = conteneur;
    aide = blocAide || null;
    dessiner();
    brancher();
    appliquer();
  }

  D.clavier = {
    init: init,
    mode: mode,
    choisirMode: choisirMode,
    actif: actif,
    tactile: tactile,
    PAGES: PAGES
  };
})(window.Dictee = window.Dictee || {});
