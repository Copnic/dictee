/*
 * voix.js — Lecture à voix haute avec l'API Web Speech (speechSynthesis).
 *
 * Deux sortes de voix peuvent être choisies :
 *  - les voix françaises installées sur l'appareil (identifiant « sys:<voiceURI> ») ;
 *  - des voix personnalisées créées par l'utilisateur (identifiant « perso:<id> ») :
 *    une voix de l'appareil + des réglages de hauteur, de débit et de volume.
 *
 * Utilisation :
 *   Dictee.voix.init(function () { ... });   // appelé quand la liste des voix change
 *   Dictee.voix.parler(["phrase 1", "phrase 2"], 0.7, { debut, fin });
 *   Dictee.voix.arreter();
 */
(function (D) {
  "use strict";

  var CLE_CHOIX = "dictee.voix";        // identifiant de la voix choisie
  var CLE_PERSO = "dictee.voixPerso";   // liste des voix personnalisées

  /* Réglages neutres d'une voix (ceux d'une voix de l'appareil). */
  var REGLAGES_NEUTRES = { hauteur: 1, debit: 1, volume: 1 };
  /* Limites des réglages (celles acceptées par l'API). */
  var LIMITES = {
    hauteur: { min: 0.5, max: 2, pas: 0.05 },
    debit: { min: 0.5, max: 1.6, pas: 0.05 },
    volume: { min: 0.1, max: 1, pas: 0.05 }
  };

  var synthese = window.speechSynthesis || null;
  var voixFrancaises = [];      // voix de l'appareil dont la langue commence par « fr »
  var choixActuel = null;       // identifiant de la voix choisie
  // Chrome peut « oublier » un énoncé en cours si plus rien ne le référence :
  // on garde donc les énoncés en mémoire pendant la lecture.
  var enonces = [];
  var numeroLecture = 0;        // permet d'ignorer les événements d'une lecture annulée

  /** L'API est-elle disponible dans ce navigateur ? */
  function disponible() {
    return !!(synthese && window.SpeechSynthesisUtterance);
  }

  /* ---------------- Voix personnalisées (localStorage) ---------------- */

  function lirePerso() {
    try {
      var l = JSON.parse(localStorage.getItem(CLE_PERSO) || "[]");
      return Array.isArray(l) ? l : [];
    } catch (e) { return []; }
  }

  function ecrirePerso(liste) {
    localStorage.setItem(CLE_PERSO, JSON.stringify(liste));
  }

  /** Ramène une valeur dans ses limites (et remplace une valeur invalide). */
  function borner(cle, valeur) {
    var v = Number(valeur);
    if (isNaN(v)) v = REGLAGES_NEUTRES[cle];
    return Math.min(LIMITES[cle].max, Math.max(LIMITES[cle].min, v));
  }

  /**
   * Crée ou met à jour une voix personnalisée et renvoie son identifiant.
   * @param {object} p { id (facultatif), nom, voiceURI, hauteur, debit, volume }
   */
  function enregistrerPerso(p) {
    var liste = lirePerso();
    var profil = {
      id: p.id || ("v" + Date.now().toString(36)),
      nom: String(p.nom || "").trim() || "Ma voix",
      voiceURI: p.voiceURI || "",
      hauteur: borner("hauteur", p.hauteur),
      debit: borner("debit", p.debit),
      volume: borner("volume", p.volume)
    };
    var i = liste.findIndex(function (x) { return x.id === profil.id; });
    if (i >= 0) liste[i] = profil; else liste.push(profil);
    ecrirePerso(liste);
    return "perso:" + profil.id;
  }

  /** Supprime une voix personnalisée (et revient à la voix par défaut si c'était la voix choisie). */
  function supprimerPerso(id) {
    ecrirePerso(lirePerso().filter(function (x) { return x.id !== id; }));
    if (choixActuel === "perso:" + id) {
      localStorage.removeItem(CLE_CHOIX);
      choixActuel = null;
      choisirParDefaut();
    }
  }

  /* ---------------- Choix de la voix ---------------- */

  /** Lit la liste des voix de l'appareil. */
  function chargerVoix() {
    if (!disponible()) return;
    var toutes = synthese.getVoices() || [];
    voixFrancaises = toutes.filter(function (v) {
      return (v.lang || "").replace("_", "-").toLowerCase().indexOf("fr") === 0;
    });
    choisirParDefaut();
  }

  /**
   * Retrouve la voix choisie. Ordre de préférence : choix enregistré
   * (s'il existe encore) > une voix fr-FR > une autre voix française.
   */
  function choisirParDefaut() {
    var memorise = localStorage.getItem(CLE_CHOIX);
    // Compatibilité : les anciennes versions enregistraient directement le voiceURI
    if (memorise && memorise.indexOf("sys:") !== 0 && memorise.indexOf("perso:") !== 0) {
      memorise = "sys:" + memorise;
    }
    if (memorise && trouverProfil(memorise)) { choixActuel = memorise; return; }
    var v = voixFrancaises.find(function (x) { return /fr-FR/i.test(x.lang.replace("_", "-")); }) ||
      voixFrancaises[0];
    choixActuel = v ? "sys:" + v.voiceURI : null;
  }

  /** Voix de l'appareil correspondant à un voiceURI (ou la meilleure voix française). */
  function voixSysteme(voiceURI) {
    return voixFrancaises.find(function (v) { return v.voiceURI === voiceURI; }) || null;
  }

  /**
   * Renvoie le profil complet d'un identifiant :
   * { id, nom, type, voix (SpeechSynthesisVoice ou null), hauteur, debit, volume, voixManquante }
   */
  function trouverProfil(id) {
    if (!id) return null;
    if (id.indexOf("sys:") === 0) {
      var v = voixSysteme(id.slice(4));
      return v ? Object.assign({ id: id, nom: v.name, type: "systeme", voix: v }, REGLAGES_NEUTRES) : null;
    }
    if (id.indexOf("perso:") === 0) {
      var p = lirePerso().find(function (x) { return "perso:" + x.id === id; });
      if (!p) return null;
      var base = voixSysteme(p.voiceURI);
      return {
        id: id, nom: p.nom, type: "perso", idPerso: p.id, voiceURI: p.voiceURI,
        // Si la voix de base n'existe pas sur cet appareil, on prend une autre voix française
        voix: base || voixFrancaises[0] || null,
        voixManquante: !base,
        hauteur: p.hauteur, debit: p.debit, volume: p.volume
      };
    }
    return null;
  }

  /** Liste de toutes les voix proposées (appareil puis personnalisées). */
  function listeProfils() {
    var sys = voixFrancaises.map(function (v) {
      return { id: "sys:" + v.voiceURI, nom: v.name + " (" + v.lang + ")", type: "systeme" };
    });
    var perso = lirePerso().map(function (p) {
      return { id: "perso:" + p.id, nom: p.nom, type: "perso" };
    });
    return sys.concat(perso);
  }

  /** Change la voix utilisée et mémorise ce choix. */
  function choisir(id) {
    if (trouverProfil(id)) {
      choixActuel = id;
      localStorage.setItem(CLE_CHOIX, id);
    }
  }

  /**
   * Initialise le module. Les navigateurs chargent les voix de façon
   * asynchrone : on écoute donc l'événement « voiceschanged ».
   */
  function init(quandVoixChangent) {
    if (!disponible()) { if (quandVoixChangent) quandVoixChangent(); return; }
    chargerVoix();
    if (quandVoixChangent) quandVoixChangent();
    synthese.addEventListener("voiceschanged", function () {
      chargerVoix();
      if (quandVoixChangent) quandVoixChangent();
    });
  }

  /* ---------------- Lecture ---------------- */

  /** Arrête toute lecture en cours. */
  function arreter() {
    numeroLecture++;
    enonces = [];
    if (disponible()) synthese.cancel();
  }

  /**
   * Lit un texte ou une liste de textes, l'un après l'autre.
   * @param {string|string[]} textes  ce qu'il faut lire
   * @param {number} vitesse          1 = normal, 0.7 = lent (multipliée par le débit de la voix)
   * @param {object} rappels          { debut: fn, fin: fn } (facultatif)
   * @param {object} profil           réglages à utiliser à la place de la voix choisie
   *                                  (sert à « Écouter » une voix en cours de création)
   */
  function parler(textes, vitesse, rappels, profil) {
    rappels = rappels || {};
    if (!disponible()) return false;
    arreter(); // une nouvelle lecture remplace toujours la précédente
    var monNumero = numeroLecture;
    var liste = [].concat(textes).filter(function (t) { return t && t.trim(); });
    if (!liste.length) return false;
    var p = profil || trouverProfil(choixActuel) ||
      Object.assign({ voix: voixFrancaises[0] || null }, REGLAGES_NEUTRES);

    liste.forEach(function (texte, i) {
      var e = new SpeechSynthesisUtterance(texte);
      e.lang = p.voix ? p.voix.lang : "fr-FR";
      if (p.voix) e.voice = p.voix;
      e.rate = Math.min(10, Math.max(0.1, (vitesse || 1) * (p.debit || 1)));
      e.pitch = p.hauteur || 1;
      e.volume = p.volume === undefined ? 1 : p.volume;
      if (i === 0) {
        e.onstart = function () { if (monNumero === numeroLecture && rappels.debut) rappels.debut(); };
      }
      if (i === liste.length - 1) {
        var finir = function () {
          if (monNumero !== numeroLecture) return; // lecture annulée entre-temps
          enonces = [];
          if (rappels.fin) rappels.fin();
        };
        e.onend = finir;
        e.onerror = finir;
      }
      enonces.push(e);
    });

    // Petit délai : certains navigateurs ignorent un speak() lancé juste après cancel().
    setTimeout(function () {
      if (monNumero !== numeroLecture) return;
      enonces.forEach(function (e) { synthese.speak(e); });
    }, 60);
    return true;
  }

  D.voix = {
    disponible: disponible,
    init: init,
    parler: parler,
    arreter: arreter,
    // choix de la voix
    listeProfils: listeProfils,
    choisir: choisir,
    choixActuel: function () { return choixActuel; },
    profil: trouverProfil,
    voixSysteme: voixSysteme,
    listeVoix: function () { return voixFrancaises.slice(); },
    recharger: chargerVoix, // relit la liste des voix (après l'installation d'une voix)
    // voix personnalisées
    lirePerso: lirePerso,
    enregistrerPerso: enregistrerPerso,
    supprimerPerso: supprimerPerso,
    REGLAGES_NEUTRES: REGLAGES_NEUTRES,
    LIMITES: LIMITES,
    VITESSES: { lent: 0.7, normal: 1 }
  };
})(window.Dictee = window.Dictee || {});
