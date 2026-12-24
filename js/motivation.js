/*
 * motivation.js — Ce qui donne envie de revenir :
 *  - la dictée du jour (la même pour tout le monde, un texte différent chaque jour) ;
 *  - la série de jours d'affilée avec au moins une dictée ;
 *  - les badges, gagnés d'après l'historique ;
 *  - le message d'encouragement adapté à la note.
 * Les calculs se font à partir de l'historique (D.historique) : rien d'autre à enregistrer,
 * sauf la liste des badges déjà gagnés (pour annoncer les nouveaux).
 */
(function (D) {
  "use strict";

  var CLE_BADGES = "dictee.badges";
  var JOUR_MS = 24 * 3600 * 1000;

  /* ---------------- Jours ---------------- */

  /** Clé du jour local, par exemple « 2026-12-24 ». */
  function cleJour(date) {
    var d = date ? new Date(date) : new Date();
    var m = d.getMonth() + 1, j = d.getDate();
    return d.getFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (j < 10 ? "0" : "") + j;
  }

  /** Numéro du jour (nombre de jours depuis 1970, à l'heure locale). */
  function numeroJour(date) {
    var d = date ? new Date(date) : new Date();
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / JOUR_MS);
  }

  function pgcd(a, b) { return b ? pgcd(b, a % b) : a; }

  /**
   * Dictée du jour : on avance de 7 textes chaque jour dans la bibliothèque
   * (pour changer de niveau d'un jour à l'autre) et on fait le tour de tous les textes.
   */
  function dicteeDuJour(textes, date) {
    var n = textes.length;
    if (!n) return null;
    var pas = pgcd(7, n) === 1 ? 7 : 1;
    return textes[(numeroJour(date) * pas) % n];
  }

  /**
   * Série de jours d'affilée avec au moins une dictée corrigée.
   * Si rien n'est fait aujourd'hui, la série d'hier compte encore (elle continue
   * si on fait une dictée aujourd'hui).
   * @returns {{jours: number, aujourdhui: boolean}}
   */
  function serie(liste, date) {
    var jours = {};
    liste.forEach(function (r) { jours[numeroJour(r.date)] = true; });
    var j = numeroJour(date);
    var aujourdhui = !!jours[j];
    if (!aujourdhui) j--;
    var n = 0;
    while (jours[j - n]) n++;
    return { jours: n, aujourdhui: aujourdhui };
  }

  /** La dictée du jour a-t-elle déjà été faite aujourd'hui ? */
  function duJourFaite(liste, texte, date) {
    var j = cleJour(date);
    return liste.some(function (r) { return r.titre === texte.titre && cleJour(r.date) === j; });
  }

  /* ---------------- Badges ---------------- */

  function compter(liste, condition) { return liste.filter(condition).length; }
  var estTexte = function (r) { return r.niveau !== "mots" && r.niveau !== "revision"; };
  // Les dictées presque vides ne comptent pas pour les badges « sans faute de… »
  var serieuse = function (r) { return r.note >= 10; };

  /** Plus forte progression en refaisant une même dictée (en points). */
  function meilleurProgres(liste) {
    var derniere = {}, meilleur = 0;
    liste.forEach(function (r) {
      if (derniere[r.titre] !== undefined) meilleur = Math.max(meilleur, r.note - derniere[r.titre]);
      derniere[r.titre] = r.note;
    });
    return meilleur;
  }

  /*
   * Chaque badge : icône, nom, ce qu'il faut faire, et un test sur le contexte
   * { liste (historique), serieMax, maitrises (mots retirés du carnet) }.
   */
  var BADGES = [
    { id: "premiere", icone: "🌱", nom: "Premier pas", but: "Termine ta première dictée.",
      test: function (c) { return c.liste.length >= 1; } },
    { id: "sans-faute", icone: "⭐", nom: "Zéro faute", but: "Obtiens 20/20 à une dictée.",
      test: function (c) { return c.liste.some(function (r) { return r.nbFautes === 0 && r.note === 20; }); } },
    { id: "dix", icone: "📚", nom: "Grand lecteur", but: "Fais 10 dictées.",
      test: function (c) { return c.liste.length >= 10; } },
    { id: "cinquante", icone: "🏆", nom: "Champion", but: "Fais 50 dictées.",
      test: function (c) { return c.liste.length >= 50; } },
    { id: "accents", icone: "🎯", nom: "Maître des accents", but: "Fais 5 dictées sans aucune faute d'accent.",
      test: function (c) {
        return compter(c.liste, function (r) { return serieuse(r) && r.compte && r.compte.accent === 0; }) >= 5;
      } },
    { id: "ponctuation", icone: "✒️", nom: "As de la ponctuation", but: "Fais 5 dictées de textes sans faute de ponctuation.",
      test: function (c) {
        return compter(c.liste, function (r) {
          return estTexte(r) && serieuse(r) && r.compte && r.compte.ponctuation === 0;
        }) >= 5;
      } },
    { id: "serie3", icone: "🔥", nom: "Bien parti", but: "Fais une dictée 3 jours d'affilée.",
      test: function (c) { return c.serieMax >= 3; } },
    { id: "serie7", icone: "🌟", nom: "Une semaine entière", but: "Fais une dictée 7 jours d'affilée.",
      test: function (c) { return c.serieMax >= 7; } },
    { id: "du-jour", icone: "📅", nom: "Fidèle au rendez-vous", but: "Fais 5 dictées du jour.",
      test: function (c) { return compter(c.liste, function (r) { return r.duJour; }) >= 5; } },
    { id: "explorateur", icone: "🧭", nom: "Explorateur", but: "Fais au moins une dictée de chaque niveau.",
      test: function (c) {
        return ["mots", "debutant", "intermediaire", "avance", "expert"].every(function (n) {
          return c.liste.some(function (r) { return r.niveau === n; });
        });
      } },
    { id: "expert", icone: "🎓", nom: "Expert", but: "Obtiens au moins 15/20 à une dictée de niveau expert.",
      test: function (c) { return c.liste.some(function (r) { return r.niveau === "expert" && r.note >= 15; }); } },
    { id: "progres", icone: "📈", nom: "En progrès", but: "Gagne 5 points ou plus en refaisant une dictée.",
      test: function (c) { return meilleurProgres(c.liste) >= 5; } },
    { id: "carnet", icone: "📒", nom: "Carnet maîtrisé", but: "Retire 10 mots de ton carnet en les réussissant.",
      test: function (c) { return c.maitrises >= 10; } }
  ];

  /** Plus longue série de jours d'affilée de tout l'historique. */
  function serieMax(liste) {
    var jours = {};
    liste.forEach(function (r) { jours[numeroJour(r.date)] = true; });
    var max = 0;
    Object.keys(jours).forEach(function (k) {
      var j = Number(k);
      if (jours[j - 1]) return; // pas le début d'une série
      var n = 0;
      while (jours[j + n]) n++;
      max = Math.max(max, n);
    });
    return max;
  }

  /** Badges déjà gagnés : { id: date }. */
  function badgesGagnes() {
    try {
      var b = JSON.parse(localStorage.getItem(CLE_BADGES) || "{}");
      return b && typeof b === "object" ? b : {};
    } catch (e) { return {}; }
  }

  /**
   * Vérifie les badges et enregistre ceux qui viennent d'être gagnés.
   * Un badge gagné reste gagné, même si l'historique est effacé.
   * @returns {Array} la liste des nouveaux badges
   */
  function verifierBadges(liste, maitrises) {
    var gagnes = badgesGagnes(), nouveaux = [];
    var contexte = { liste: liste, serieMax: serieMax(liste), maitrises: maitrises || 0 };
    BADGES.forEach(function (b) {
      if (!gagnes[b.id] && b.test(contexte)) {
        gagnes[b.id] = new Date().toISOString();
        nouveaux.push(b);
      }
    });
    if (nouveaux.length) {
      try { localStorage.setItem(CLE_BADGES, JSON.stringify(gagnes)); } catch (e) { /* stockage plein */ }
    }
    return nouveaux;
  }

  /* ---------------- Encouragements ---------------- */

  /** Message adapté à la note. */
  function message(note) {
    if (note >= 20) return "Parfait ! Aucune faute : tu es un champion de l'orthographe !";
    if (note >= 16) return "Très bien ! Encore un petit effort et ce sera parfait.";
    if (note >= 12) return "Bien joué ! Regarde tes fautes pour faire encore mieux la prochaine fois.";
    if (note >= 8) return "Courage, tu progresses ! Lis les explications, puis refais la dictée.";
    return "Ne te décourage pas : chaque dictée te fait progresser. Essaie la vitesse lente ou un niveau plus facile.";
  }

  /**
   * Comparaison avec la fois précédente sur le même texte.
   * @returns {{ecart: number, texte: string}|null} null s'il n'y a pas d'essai précédent
   */
  function comparaison(note, precedente) {
    if (precedente === undefined || precedente === null) return null;
    var ecart = Math.round((note - precedente) * 100) / 100;
    var f = function (n) { return Number(n).toLocaleString("fr-FR", { maximumFractionDigits: 2 }); };
    var points = function (n) { return f(Math.abs(n)) + " point" + (Math.abs(n) >= 2 ? "s" : ""); };
    var avant = " (" + f(precedente) + " → " + f(note) + ")";
    if (ecart > 0) return { ecart: ecart, texte: "📈 +" + points(ecart) + " depuis la dernière fois" + avant + " : bravo !" };
    if (ecart < 0) return { ecart: ecart, texte: "📉 " + points(ecart) + " de moins que la dernière fois" + avant +
      ". Ce n'est pas grave : tu feras mieux la prochaine fois !" };
    return { ecart: 0, texte: "➡️ La même note que la dernière fois (" + f(note) + "). Essaie de la battre !" };
  }

  D.motivation = {
    cleJour: cleJour,
    dicteeDuJour: dicteeDuJour,
    serie: serie,
    serieMax: serieMax,
    duJourFaite: duJourFaite,
    BADGES: BADGES,
    badgesGagnes: badgesGagnes,
    verifierBadges: verifierBadges,
    message: message,
    comparaison: comparaison
  };
})(window.Dictee = window.Dictee || {});
