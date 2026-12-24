/*
 * carnet.js — Carnet des mots à revoir (enregistré dans le localStorage).
 *
 * Chaque mot raté dans une dictée y est noté avec la phrase où il apparaît.
 * La révision dicte ensuite ces mots seuls. Un mot quitte le carnet quand
 * il a été réussi REUSSITES_POUR_SORTIR fois de suite en révision ; une
 * nouvelle erreur remet sa série à zéro.
 */
(function (D) {
  "use strict";

  var CLE = "dictee.carnet";
  var CLE_MAITRISES = "dictee.carnet.maitrises"; // nombre de mots retirés du carnet (pour les badges)
  var REUSSITES_POUR_SORTIR = 3;
  var MAXIMUM = 300;       // au-delà, on oublie les mots les plus anciens
  var TAILLE_REVISION = 10; // nombre de mots par révision

  /** Lit le carnet : { mot: { mot, phrase, erreurs, serie, ajoute, vu } }. */
  function lire() {
    try {
      var c = JSON.parse(localStorage.getItem(CLE) || "{}");
      return c && typeof c === "object" && !Array.isArray(c) ? c : {};
    } catch (e) {
      return {};
    }
  }

  function ecrire(c) {
    var mots = Object.keys(c);
    if (mots.length > MAXIMUM) {
      // On garde les mots vus le plus récemment
      mots.sort(function (a, b) { return c[a].vu < c[b].vu ? -1 : 1; })
        .slice(0, mots.length - MAXIMUM).forEach(function (m) { delete c[m]; });
    }
    try { localStorage.setItem(CLE, JSON.stringify(c)); } catch (e) { /* stockage plein ou bloqué */ }
  }

  /** Note une erreur sur un mot (l'ajoute au carnet s'il n'y est pas). */
  function noterErreur(mot, phrase) {
    var c = lire(), maintenant = new Date().toISOString();
    var e = c[mot] || { mot: mot, phrase: "", erreurs: 0, serie: 0, ajoute: maintenant };
    e.erreurs++;
    e.serie = 0;
    e.vu = maintenant;
    if (phrase) e.phrase = phrase;
    var nouveau = !c[mot];
    c[mot] = e;
    ecrire(c);
    return nouveau;
  }

  /**
   * Note une réussite en révision.
   * @returns {number} la série en cours, ou REUSSITES_POUR_SORTIR si le mot vient de sortir du carnet
   */
  function noterReussite(mot) {
    var c = lire();
    if (!c[mot]) return 0;
    c[mot].serie++;
    c[mot].vu = new Date().toISOString();
    var serie = c[mot].serie;
    if (serie >= REUSSITES_POUR_SORTIR) {
      delete c[mot];
      try { localStorage.setItem(CLE_MAITRISES, String(maitrises() + 1)); } catch (e) { /* stockage plein */ }
    }
    ecrire(c);
    return serie;
  }

  /** Liste des mots, les plus souvent ratés d'abord. */
  function lister() {
    var c = lire();
    return Object.keys(c).map(function (m) { return c[m]; }).sort(function (a, b) {
      return b.erreurs - a.erreurs || a.serie - b.serie || (a.vu < b.vu ? 1 : -1);
    });
  }

  /** Mots choisis pour une révision : les moins bien maîtrisés d'abord. */
  function selection(n) {
    return lister().sort(function (a, b) {
      return a.serie - b.serie || b.erreurs - a.erreurs;
    }).slice(0, n || TAILLE_REVISION);
  }

  /** Nombre total de mots retirés du carnet après 3 réussites. */
  function maitrises() {
    return Number(localStorage.getItem(CLE_MAITRISES)) || 0;
  }

  function retirer(mot) {
    var c = lire();
    delete c[mot];
    ecrire(c);
  }

  function effacer() { localStorage.removeItem(CLE); }

  D.carnet = {
    REUSSITES_POUR_SORTIR: REUSSITES_POUR_SORTIR,
    TAILLE_REVISION: TAILLE_REVISION,
    lire: lire,
    lister: lister,
    selection: selection,
    noterErreur: noterErreur,
    noterReussite: noterReussite,
    retirer: retirer,
    maitrises: maitrises,
    effacer: effacer
  };
})(window.Dictee = window.Dictee || {});
