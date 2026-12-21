/*
 * reforme1990.js — Rectifications de l'orthographe de 1990.
 *
 * Quand le réglage « Accepter aussi la réforme de 1990 » est activé, la
 * correction utilise ce module pour reconnaître les variantes correctes :
 * un mot écrit selon la nouvelle orthographe (ou l'ancienne) n'est alors
 * pas compté comme une faute.
 *
 * Principe : on ramène les deux mots à une « forme commune » (celle de la
 * réforme) et on les compare. Exemples :
 *   maître / maitre, croûte / croute, aiguë / aigüe, ex-voto / exvoto,
 *   événement / évènement, oignon / ognon, cent vingt / cent-vingt.
 */
(function (D) {
  "use strict";

  /*
   * Mots dont l'orthographe change (ancienne → nouvelle).
   * Les pluriels en -s sont ajoutés automatiquement plus bas.
   */
  var LISTE = {
    // Mots soudés
    "week-end": "weekend", "porte-monnaie": "portemonnaie", "ex-voto": "exvoto",
    "chauve-souris": "chauvesouris", "chauves-souris": "chauvesouris",
    "extra-terrestre": "extraterrestre", "pique-nique": "piquenique",
    "croque-monsieur": "croquemonsieur", "entre-temps": "entretemps",
    "plate-forme": "plateforme", "tic-tac": "tictac", "mille-pattes": "millepatte",
    "basket-ball": "basketball",
    // Noms composés : singulier sans -s, pluriel avec -s
    "compte-gouttes": "compte-goutte", "sèche-cheveux": "sèche-cheveu",
    "porte-avions": "porte-avion", "presse-papiers": "presse-papier",
    "pare-chocs": "pare-choc", "brise-glaces": "brise-glace",
    "porte-plumes": "porte-plume", "après-midis": "après-midi",
    // Accent grave selon la prononciation
    "événement": "évènement", "événementiel": "évènementiel",
    "réglementaire": "règlementaire", "réglementation": "règlementation",
    "réglementer": "règlementer", "crémerie": "crèmerie", "sécheresse": "sècheresse",
    "céleri": "cèleri", "allégement": "allègement", "abrégement": "abrègement",
    "empiétement": "empiètement",
    // Anomalies corrigées
    "oignon": "ognon", "nénuphar": "nénufar", "chariot": "charriot", "relais": "relai",
    "asseoir": "assoir", "bonhomie": "bonhommie", "combatif": "combattif",
    "combative": "combattive", "imbécillité": "imbécilité", "eczéma": "exéma",
    "douceâtre": "douçâtre", "joaillier": "joailler", "quincaillier": "quincailler",
    "boursoufler": "boursouffler", "persifler": "persiffler",
    // Mots étrangers : pluriel et accents réguliers
    "matches": "matchs", "maxima": "maximums", "minima": "minimums",
    "scenarii": "scénarios", "scénarii": "scénarios", "revolver": "révolver",
    "referendum": "référendum", "senior": "sénior"
  };
  // Ajout automatique des pluriels simples (oignons → ognons, événements → évènements…)
  Object.keys(LISTE).forEach(function (ancien) {
    var nouveau = LISTE[ancien];
    if (!/[sx]$/.test(ancien) && !/[sx]$/.test(nouveau) && !/er$/.test(ancien)) {
      LISTE[ancien + "s"] = nouveau + "s";
    }
  });

  /*
   * Accent circonflexe sur i et u : il disparaît, sauf
   *  - dans dû, mû, crû, mûr, sûr, jeûne (et leurs familles) ;
   *  - dans les terminaisons de conjugaison : qu'il fût, qu'il eût, nous fûmes…
   */
  function garderCirconflexe(mot) {
    if (/^(dû|mû|crû|recrû|mûr|sûr|jeûn)/.test(mot)) return true;
    // Noms terminés comme des verbes, mais qui perdent bien leur accent
    // (croûtes, voûtes, flûtes, gîtes ressemblent à « vous fûtes », « vous prîtes »)
    if (/^(goût|coût|août|ragoût|dégoût|surcoût|moût|affût|gîte|faîte|croûte|voûte|flûte|piqûre)s?$/.test(mot)) return false;
    // fût, eût, vînt, prît, fûmes, fûtes… (mais pas « il connaît », « il plaît »)
    if (/[îû](t|mes|tes)$/.test(mot) && !/aît$/.test(mot)) return true;
    return false;
  }

  /** Forme commune d'un mot (en minuscules), selon la nouvelle orthographe. */
  function formeCommune(mot) {
    var m = mot.toLowerCase();
    if (LISTE[m]) m = LISTE[m];
    if (!garderCirconflexe(m)) m = m.replace(/î/g, "i").replace(/û/g, "u");
    // Tréma sur le u prononcé : aiguë → aigüe, ambiguïté → ambigüité, arguer → argüer
    m = m.replace(/guë/g, "güe").replace(/guï/g, "güi").replace(/^argu(?=[eéèi])/, "argü");
    return m;
  }

  /*
   * Futur et conditionnel des verbes comme « céder » : je céderai → je cèderai.
   * Accepté seulement dans ce sens (le texte a « é », la copie « è »).
   */
  var FUTUR = /é([^aeiouyéèêëàâîïôûù]+er(?:ai|as|a|ons|ez|ont|ais|ait|ions|iez|aient))$/;
  function futurAccentGrave(attendu, saisi) {
    var a = attendu.toLowerCase(), s = saisi.toLowerCase();
    return FUTUR.test(a) && a.replace(FUTUR, "è$1") === s;
  }

  /**
   * Les deux mots sont-ils deux orthographes correctes du même mot ?
   * (La casse est vérifiée à part par la correction.)
   */
  function variantes(attendu, saisi) {
    if (attendu.toLowerCase() === saisi.toLowerCase()) return false; // ce n'est pas une variante
    if (estNombre(attendu) && estNombre(saisi)) return nombresEquivalents(attendu, saisi);
    return formeCommune(attendu) === formeCommune(saisi) || futurAccentGrave(attendu, saisi);
  }

  /**
   * Écriture traditionnelle d'un nombre : trait d'union entre dizaines et
   * unités, mais espaces autour de « cent », « mille » et « et ».
   * ["deux","cent","trente","cinq"] → « deux cent trente-cinq »
   */
  function ecritureTraditionnelle(parties) {
    var res = parties[0];
    for (var i = 1; i < parties.length; i++) {
      var espace = /^(cent|cents|mille|et)$/.test(parties[i - 1]) || /^(cent|cents|mille|et)$/.test(parties[i]);
      res += (espace ? " " : "-") + parties[i];
    }
    return res;
  }

  /**
   * Deux écritures d'un même nombre : on accepte seulement la forme
   * traditionnelle ou la forme 1990 (traits d'union partout).
   * « quatre vingts » (sans trait d'union) reste donc une faute.
   */
  function nombresEquivalents(attendu, saisi) {
    var pa = attendu.toLowerCase().split(/[ -]/), ps = saisi.toLowerCase().split(/[ -]/);
    if (pa.join(" ") !== ps.join(" ")) return false;
    var s = saisi.toLowerCase();
    return s === ps.join("-") || s === ecritureTraditionnelle(ps);
  }

  /* ---------------- Nombres : traits d'union partout ---------------- */

  var NOMBRES = ("zéro un une deux trois quatre cinq six sept huit neuf dix onze douze treize " +
    "quatorze quinze seize vingt vingts trente quarante cinquante soixante cent cents mille").split(" ");
  var DIZAINES = /(vingt|trente|quarante|cinquante|soixante)$/;

  /** Le jeton est-il un nombre écrit en lettres (« cent », « vingt-et-un »…) ? */
  function estNombre(jeton) {
    var parties = jeton.toLowerCase().split(/[ -]/);
    return parties.some(function (p) { return NOMBRES.indexOf(p) >= 0; }) &&
      parties.every(function (p) { return p === "et" || NOMBRES.indexOf(p) >= 0; });
  }

  /**
   * Réunit en un seul jeton un nombre écrit en plusieurs mots, en gardant
   * l'espace d'origine : « cent » + « vingt » → « cent vingt ».
   * Ainsi « cent vingt » et « cent-vingt » sont comparés d'un bloc
   * (voir nombresEquivalents) au lieu de compter un mot oublié.
   */
  function fusionnerNombres(jetons) {
    var res = [];
    for (var i = 0; i < jetons.length; i++) {
      var j = jetons[i], dernier = res[res.length - 1];
      var precedentNombre = dernier !== undefined && estNombre(dernier);
      // « et » entre une dizaine et « un / une / onze » (vingt et un, soixante et onze)
      if (j.toLowerCase() === "et" && precedentNombre && DIZAINES.test(dernier.toLowerCase()) &&
          /^(un|une|onze)$/i.test(jetons[i + 1] || "")) {
        res[res.length - 1] = dernier + " " + j;
        continue;
      }
      if (estNombre(j) && precedentNombre) {
        res[res.length - 1] = dernier + " " + j;
      } else {
        res.push(j);
      }
    }
    return res;
  }

  /* ---------------- « laissé » suivi d'un infinitif : invariable ---------------- */

  /** Vrai pour « elle s'est laissé tomber » au lieu de « laissée tomber » (et l'inverse). */
  function laisseInfinitif(attendu, saisi, motSuivant) {
    var forme = /^laiss(é|ée|és|ées)$/i;
    return forme.test(attendu) && forme.test(saisi) &&
      /^laissé$/i.test(attendu.length < saisi.length ? attendu : saisi) &&
      /(er|ir|re|oir)$/i.test(motSuivant || "");
  }

  D.reforme1990 = {
    variantes: variantes,
    formeCommune: formeCommune,
    fusionnerNombres: fusionnerNombres,
    laisseInfinitif: laisseInfinitif
  };
})(window.Dictee = window.Dictee || {});
