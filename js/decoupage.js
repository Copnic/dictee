/*
 * decoupage.js — Découpage du texte en phrases et préparation du texte à lire.
 *
 * - decouperPhrases(texte) : renvoie un tableau de phrases.
 * - versionPonctuation(phrase) : renvoie la phrase où chaque signe de
 *   ponctuation est remplacé par son nom (« virgule », « point »…),
 *   pour que la voix le prononce.
 */
(function (D) {
  "use strict";

  /**
   * Nettoie les espaces : retours à la ligne, tabulations et espaces
   * multiples deviennent une seule espace.
   */
  function nettoyerEspaces(texte) {
    return String(texte).replace(/[\s  ]+/g, " ").trim();
  }

  /**
   * Découpe un texte en phrases.
   * Une phrase se termine par . ! ? … (ou « ... ») éventuellement suivi
   * d'un guillemet fermant. Le dernier morceau sans ponctuation finale est
   * gardé lui aussi.
   */
  function decouperPhrases(texte) {
    var propre = nettoyerEspaces(texte);
    if (!propre) return [];
    // [^.!?…]+  : le corps de la phrase
    // [.!?…]+   : la ponctuation finale (gère aussi « ... » et « ?! »)
    // (\s*[»"”])? : un guillemet fermant éventuel
    var morceaux = propre.match(/[^.!?…]+(?:[.!?…]+(?:\s*[»"”])?|$)|[.!?…]+/g) || [];
    return morceaux
      .map(function (m) { return m.trim(); })
      .filter(function (m) { return m.length > 0; });
  }

  // Nom prononcé pour chaque signe de ponctuation
  var NOMS_PONCTUATION = {
    ",": "virgule",
    ".": "point",
    ";": "point-virgule",
    ":": "deux-points",
    "!": "point d'exclamation",
    "?": "point d'interrogation",
    "…": "points de suspension",
    "...": "points de suspension",
    "«": "ouvrez les guillemets",
    "»": "fermez les guillemets",
    "“": "ouvrez les guillemets",
    "”": "fermez les guillemets",
    "(": "ouvrez la parenthèse",
    ")": "fermez la parenthèse"
  };

  /**
   * Remplace la ponctuation par des mots à prononcer.
   * Le remplacement se fait en une seule passe pour ne pas retraiter les
   * mots ajoutés (par exemple le trait d'union de « point-virgule »).
   * Les traits d'union à l'intérieur des mots (grand-oncle) sont conservés ;
   * seul un tiret isolé (dialogue) est lu « tiret ».
   */
  function versionPonctuation(phrase) {
    var guillemetOuvert = false; // pour les guillemets droits " qui servent à ouvrir et fermer
    var resultat = nettoyerEspaces(phrase).replace(
      /\.\.\.|[…,.;:!?«»“”()"]|(?:^|\s)[-–—](?=\s)/g,
      function (signe) {
        var s = signe.trim();
        var nom;
        if (s === '"') {
          nom = guillemetOuvert ? "fermez les guillemets" : "ouvrez les guillemets";
          guillemetOuvert = !guillemetOuvert;
        } else if (s === "-" || s === "–" || s === "—") {
          nom = "tiret";
        } else {
          nom = NOMS_PONCTUATION[s];
        }
        // Des espaces autour du nom pour qu'il ne se colle pas aux mots voisins.
        return " " + nom + " ";
      }
    );
    return nettoyerEspaces(resultat);
  }

  /** Compte les mots d'une phrase (la ponctuation seule ne compte pas). */
  function compterMots(phrase) {
    return nettoyerEspaces(phrase).split(" ").filter(function (m) {
      return /[\p{L}\p{N}]/u.test(m);
    }).length;
  }

  /* Réglages par défaut de la dictée automatique (en secondes). */
  var RYTHME_DEFAUT = {
    secondesParMot: 2.5,   // temps laissé pour écrire chaque mot
    dureeMinimale: 8,      // une phrase courte reste au moins ce temps
    pauseRepetition: 3,    // silence entre deux lectures de la même phrase
    pausePhrase: 2         // petite pause avant de passer à la phrase suivante
  };

  /**
   * Durée (en secondes) pendant laquelle une phrase est répétée en boucle :
   * nombre de mots × secondes par mot, avec un minimum.
   * Exemple avec le réglage par défaut : 10 mots → 25 s, 2 mots → 8 s.
   */
  function dureeRepetition(phrase, rythme) {
    rythme = Object.assign({}, RYTHME_DEFAUT, rythme || {});
    return Math.max(rythme.dureeMinimale, compterMots(phrase) * rythme.secondesParMot);
  }

  D.decoupage = {
    nettoyerEspaces: nettoyerEspaces,
    decouperPhrases: decouperPhrases,
    versionPonctuation: versionPonctuation,
    compterMots: compterMots,
    dureeRepetition: dureeRepetition,
    RYTHME_DEFAUT: RYTHME_DEFAUT
  };
})(window.Dictee = window.Dictee || {});
