/*
 * tests-correction.js — Tests de la correction, de la note et de l'historique.
 * Chargé par tests.html (utilise les fonctions section, egal et lancer).
 */
(function () {
  var C = Dictee.correction;

  /** Résumé lisible d'une correction : liste « type:attendu>saisi[fautes] ». */
  function resume(original, saisie) {
    return C.corriger(original, saisie).elements
      .filter(function (e) { return e.type !== "juste"; })
      .map(function (e) { return e.type + ":" + e.attendu + ">" + e.saisi + "[" + e.fautes.join("+") + "]"; });
  }

  section("Découpage en jetons");
  lancer("jetons", function () {
    egal("mots et ponctuation séparés", C.decouperJetons("Le soir, il rentre."),
      ["Le", "soir", ",", "il", "rentre", "."]);
    egal("apostrophes et traits d'union dans le mot",
      C.decouperJetons("Aujourd'hui, l’enfant murmura-t-elle."),
      ["Aujourd'hui", ",", "l'enfant", "murmura-t-elle", "."]);
    egal("guillemets « » et \" équivalents", C.decouperJetons("« Oui »"), C.decouperJetons('"Oui"'));
    egal("... équivaut à …", C.decouperJetons("Rien..."), ["Rien", "…"]);
  });

  section("Comparaison");
  lancer("comparaison", function () {
    egal("texte identique : aucune faute", resume("Le chat dort.", "Le chat dort."), []);
    egal("doubles espaces ignorés", resume("Le chat dort.", "  Le   chat\n dort . "), []);
    egal("espace avant ; : ! ? ignorée", resume("Il dort ; elle lit !", "Il dort; elle lit!"), []);
    egal("apostrophe droite ou courbe", resume("l’été", "l'été"), []);
    egal("faute d'accent", resume("Il a été là.", "Il a ete là."), ["faute:été>ete[accent]"]);
    egal("accent en trop", resume("Il a mangé.", "Il à mangé."), ["faute:a>à[accent]"]);
    egal("faute de majuscule", resume("Léa chante.", "léa chante."), ["faute:Léa>léa[majuscule]"]);
    egal("accent + majuscule", resume("À demain.", "a demain."), ["faute:À>a[accent+majuscule]"]);
    egal("faute d'orthographe", resume("Les chevaux courent.", "Les chevaus courent."),
      ["faute:chevaux>chevaus[orthographe]"]);
    egal("faute d'accord", resume("Les maisons blanches.", "Les maisons blanche."),
      ["faute:blanches>blanche[orthographe]"]);
    egal("mot oublié", resume("Le petit chat dort.", "Le chat dort."), ["oubli:petit>[oubli]"]);
    egal("mot en trop", resume("Le chat dort.", "Le gros chat dort."), ["ajout:>gros[ajout]"]);
    egal("virgule oubliée", resume("Le soir, il dort.", "Le soir il dort."), ["oubli:,>[ponctuation]"]);
    egal("point en trop", resume("Il dort", "Il dort."), ["ajout:>.[ponctuation]"]);
    egal("mauvaise ponctuation", resume("Tu viens ?", "Tu viens !"), ["faute:?>![ponctuation]"]);
    egal("œ et oe : faute légère (accent)", resume("Ma sœur.", "Ma soeur."), ["faute:sœur>soeur[accent]"]);
    egal("mot coupé en deux = faute + mot en trop",
      resume("Il est parti aujourd'hui.", "Il est parti aujour d'hui.").length > 0, true);
    egal("saisie vide : tout est oublié",
      resume("Le chat dort.", ""), ["oubli:Le>[oubli]", "oubli:chat>[oubli]", "oubli:dort>[oubli]", "oubli:.>[ponctuation]"]);
  });

  section("Note sur 20");
  lancer("note", function () {
    egal("sans faute : 20", C.corriger("Le chat dort.", "Le chat dort.").note, 20);
    egal("1 orthographe + 1 accent : 18,5",
      C.corriger("Les chevaux ont été vus.", "Les chevaus ont ete vus.").note, 18.5);
    egal("1 majuscule + 1 ponctuation : 19",
      C.corriger("Léa dort, puis mange.", "léa dort puis mange.").note, 19);
    egal("oubli + ajout : 18", C.corriger("Le petit chat dort.", "Le chat dort bien.").note, 18);
    egal("la note ne descend pas sous 0", C.corriger(Dictee.textes.filter(function (t) { return t.texte; })[0].texte, "").note, 0); // ~40 mots oubliés → note plancher
    egal("barème personnalisé (accent à 1, orthographe à 2)",
      C.corriger("Les chevaux ont été vus.", "Les chevaus ont ete vus.", { accent: 1, orthographe: 2 }).note, 17);
    egal("barème à 0 pour la ponctuation",
      C.corriger("Le soir, il dort.", "Le soir il dort", { ponctuation: 0 }).note, 20);
    var r = C.corriger("Le soir, Léa a été là.", "le soir Léa à ete la");
    egal("comptage par catégorie", r.compte,
      { orthographe: 0, accent: 3, majuscule: 1, ponctuation: 2, oubli: 0, ajout: 0 });
    egal("nombre total de fautes", r.nbFautes, 6);
  });

  section("Réforme de l'orthographe de 1990");
  lancer("réforme 1990", function () {
    var R90 = { reforme1990: true };
    function resume90(original, saisie) {
      return C.corriger(original, saisie, null, R90).elements
        .filter(function (e) { return e.type !== "juste"; })
        .map(function (e) { return e.type + ":" + e.attendu + ">" + e.saisi + "[" + e.fautes.join("+") + "]"; });
    }
    // Sans le réglage, rien ne change
    egal("réglage désactivé : maitre = faute d'accent", resume("Le maître parle.", "Le maitre parle."),
      ["faute:maître>maitre[accent]"]);
    // Avec le réglage
    egal("circonflexe sur i : maître / maitre", resume90("Le maître parle.", "Le maitre parle."),
      ["variante:maître>maitre[]"]);
    egal("circonflexe sur u : croûte, brûlées", resume90("des croûtes brûlées", "des croutes brulées"),
      ["variante:croûtes>croutes[]", "variante:brûlées>brulées[]"]);
    egal("circonflexe gardé : sûr, mûrs, dû", resume90("sûr, mûrs, dû", "sur, murs, du"),
      ["faute:sûr>sur[accent]", "faute:mûrs>murs[accent]", "faute:dû>du[accent]"]);
    egal("circonflexe gardé : qu'il fût, qu'il eût", resume90("qu'il fût, qu'il eût", "qu'il fut, qu'il eut"),
      ["faute:fût>fut[accent]", "faute:eût>eut[accent]"]);
    egal("il connaît → il connait", resume90("il connaît", "il connait"), ["variante:connaît>connait[]"]);
    egal("goût → gout", resume90("le goût", "le gout"), ["variante:goût>gout[]"]);
    egal("mots soudés : ex-voto, chauves-souris, week-end",
      resume90("ex-voto, chauves-souris, week-end", "exvoto, chauvesouris, weekend"),
      ["variante:ex-voto>exvoto[]", "variante:chauves-souris>chauvesouris[]", "variante:week-end>weekend[]"]);
    egal("accent grave : événements → évènements", resume90("les événements", "les évènements"),
      ["variante:événements>évènements[]"]);
    egal("futur : céderai → cèderai", resume90("je céderai", "je cèderai"), ["variante:céderai>cèderai[]"]);
    egal("tréma : aiguë → aigüe", resume90("une note aiguë", "une note aigüe"), ["variante:aiguë>aigüe[]"]);
    egal("anomalies : oignon → ognon", resume90("un oignon", "un ognon"), ["variante:oignon>ognon[]"]);
    egal("nombres : cent vingt → cent-vingt", resume90("Quelque cent vingt invités", "Quelque cent-vingt invités"),
      ["variante:cent vingt>cent-vingt[]"]);
    egal("nombres : vingt et un → vingt-et-un", resume90("vingt et un ans", "vingt-et-un ans"),
      ["variante:vingt et un>vingt-et-un[]"]);
    egal("nombres identiques : aucune faute", resume90("deux cent trente-cinq", "deux cent trente-cinq"), []);
    egal("quatre vingts sans trait d'union : faute", resume90("quatre-vingts", "quatre vingts").length, 1);
    egal("nombre oublié en partie : faute", resume90("cent vingt invités", "cent invités").length, 1);
    egal("laissé + infinitif : s'est laissé tomber", resume90("Elle s'est laissée tomber.", "Elle s'est laissé tomber."),
      ["variante:laissée>laissé[]"]);
    egal("laissés + adjectif : l'accord reste obligatoire",
      resume90("qu'on avait laissés allumés", "qu'on avait laissé allumés"), ["faute:laissés>laissé[orthographe]"]);
    egal("variante + majuscule : seule la majuscule compte", resume90("Maître", "maitre"),
      ["faute:Maître>maitre[majuscule]"]);
    egal("une vraie faute reste une faute", resume90("le maître", "le metre"), ["faute:maître>metre[orthographe]"]);
    var r = C.corriger("Le maître mange une croûte.", "Le maitre mange une croute.", null, R90);
    egal("note : 20/20 avec 2 variantes", [r.note, r.nbFautes, r.nbVariantes], [20, 0, 2]);
  });

  section("Toutes les dictées intégrées");
  lancer("dictées intégrées", function () {
    Dictee.textes.forEach(function (t) {
      egal("« " + t.titre + " » recopiée : 20/20", C.corriger(t.texte, t.texte).note, 20);
    });
  });

  section("Historique (localStorage)");
  lancer("historique", function () {
    var H = Dictee.historique;
    var sauvegarde = localStorage.getItem("dictee.historique"); // on préserve les vraies données
    try {
      H.effacer();
      egal("vide au départ", H.lister(), []);
      H.ajouter({ titre: "A", niveau: "debutant", note: 12, nbFautes: 6, compte: {} });
      H.ajouter({ titre: "B", niveau: "avance", note: 16.5, nbFautes: 3, compte: {} });
      var l = H.lister();
      egal("deux résultats enregistrés", l.map(function (r) { return r.titre + ":" + r.note; }), ["A:12", "B:16.5"]);
      egal("date enregistrée", typeof l[0].date === "string" && !isNaN(Date.parse(l[0].date)), true);
      var s = H.statistiques(l);
      egal("statistiques", [s.nombre, s.moyenne, s.meilleure, s.derniere], [2, 14.25, 16.5, 16.5]);
      localStorage.setItem("dictee.historique", "{abîmé");
      egal("données abîmées : liste vide sans erreur", H.lister(), []);
      var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      H.dessinerGraphique(svg, l);
      egal("graphique : 2 points dessinés", svg.querySelectorAll("circle").length, 2);
    } finally {
      if (sauvegarde === null) localStorage.removeItem("dictee.historique");
      else localStorage.setItem("dictee.historique", sauvegarde);
    }
  });
})();
