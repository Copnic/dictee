/* Tests des explications de fautes, du carnet de mots et des dictées de mots. */
(function () {
  var X = Dictee.explications, C = Dictee.correction;

  /** Explication de la première faute trouvée en corrigeant « saisie ». */
  function expl(original, saisie, options) {
    var r = C.corriger(original, saisie, null, options);
    for (var i = 0; i < r.elements.length; i++) {
      var x = X.expliquer(r.elements[i]);
      if (x) return x;
    }
    return null;
  }

  section("Explication des fautes");
  lancer("explications", function () {
    egal("mot juste : pas d'explication", expl("Le chat dort.", "Le chat dort."), null);
    egal("homophones et / est", expl("Il est gris.", "Il et gris.").titre, "Homophones et / est");
    egal("homophones a / à (faute d'accent)", expl("Il va à Cotonou.", "Il va a Cotonou.").titre, "Homophones a / à");
    egal("homophones son / sont", /étaient/.test(expl("Ils sont là.", "Ils son là.").texte), true);
    egal("accent aigu manquant", expl("Il a été là.", "Il a ete là.").texte, "Il manque un accent aigu sur le « e » : « é ».");
    egal("mauvais accent", /accent grave/.test(expl("Mon père.", "Mon péré.").texte) ||
      /bon accent/.test(expl("Mon père.", "Mon pére.").texte), true);
    egal("œ", /œ/.test(expl("Ma sœur.", "Ma soeur.").texte), true);
    egal("pluriel", /pluriel/.test(expl("Les chats.", "Les chat.").texte), true);
    egal("verbe au pluriel -nt", /-nt/.test(expl("Ils chantent.", "Ils chante.").texte), true);
    egal("infinitif / participe", /vendre/.test(expl("Il a mangé.", "Il a manger.").texte), true);
    egal("imparfait -ait / -ais", /imparfait/i.test(expl("Il chantait.", "Il chantais.").texte), true);
    egal("verbe : il dort / tu dors", /il dort/.test(expl("Il dort.", "Il dors.").texte), true);
    egal("lettre double", /lettres doubles/.test(expl("Il appelle.", "Il apele.").texte), true);
    egal("majuscule", /majuscule/.test(expl("Le chat.", "le chat.").texte), true);
    egal("mot oublié", expl("Le petit chat.", "Le chat.").texte.indexOf("« petit »") > 0, true);
    egal("virgule oubliée", expl("Le soir, il dort.", "Le soir il dort.").texte, "Il manquait une virgule ici.");
    egal("point en trop", expl("Il dort", "Il dort.").texte, "Il n'y a pas de point ici.");
    egal("mot en trop", expl("Le chat.", "Le gros chat.").titre, C.LIBELLES.ajout);
  });

  section("Correction des mots isolés");
  lancer("mots", function () {
    var r = C.corriger("chat · école", "Chat ecole", null, { ignorerMajuscules: true });
    egal("majuscule ignorée, accent compté", [r.compte.majuscule, r.compte.accent, r.nbFautes], [0, 1, 1]);
    egal("le point médian ne compte pas", C.corriger("chat · chien", "chat chien").nbFautes, 0);
    egal("listes de mots dans la bibliothèque",
      Dictee.textes.filter(function (t) { return t.niveau === "mots"; }).length >= 6, true);
    egal("chaque mot d'une liste = un seul jeton", Dictee.textes.filter(function (t) { return t.mots; })
      .every(function (t) { return C.decouperJetons(t.mots.join(" ")).length === t.mots.length; }), true);
  });

  section("Carnet de mots à revoir");
  lancer("carnet", function () {
    var K = Dictee.carnet, sauvegarde = localStorage.getItem("dictee.carnet");
    try {
      K.effacer();
      egal("nouveau mot", K.noterErreur("été", "Il a été là."), true);
      egal("mot déjà noté", K.noterErreur("été"), false);
      egal("compte des erreurs, phrase gardée", [K.lire()["été"].erreurs, K.lire()["été"].phrase], [2, "Il a été là."]);
      K.noterErreur("chat");
      egal("le plus raté en premier", K.lister().map(function (e) { return e.mot; }), ["été", "chat"]);
      egal("réussite 1", K.noterReussite("été"), 1);
      egal("réussite 2", K.noterReussite("été"), 2);
      egal("une erreur remet la série à zéro", (K.noterErreur("été"), K.lire()["été"].serie), 0);
      K.noterReussite("chat"); K.noterReussite("chat");
      egal("3 réussites de suite : le mot sort", K.noterReussite("chat"), 3);
      egal("il n'est plus dans le carnet", Object.keys(K.lire()), ["été"]);
      egal("révision : 10 mots au plus", (function () {
        for (var i = 0; i < 15; i++) K.noterErreur("mot" + i);
        return K.selection().length;
      })(), 10);
      K.effacer();
      egal("carnet vidé", K.lister().length, 0);
    } finally {
      if (sauvegarde === null) localStorage.removeItem("dictee.carnet");
      else localStorage.setItem("dictee.carnet", sauvegarde);
    }
  });

  section("Dictée du jour, série et badges");
  lancer("motivation", function () {
    var M = Dictee.motivation;
    var jour = function (j, h) { return new Date(2026, 11, j, h || 10).toISOString(); };
    egal("clé du jour", M.cleJour(new Date(2026, 0, 5, 23, 30)), "2026-01-05");
    var t1 = M.dicteeDuJour(Dictee.textes, new Date(2026, 11, 24, 8));
    egal("même dictée toute la journée", M.dicteeDuJour(Dictee.textes, new Date(2026, 11, 24, 22)).id, t1.id);
    egal("autre dictée le lendemain", M.dicteeDuJour(Dictee.textes, new Date(2026, 11, 25, 8)).id !== t1.id, true);
    egal("tous les textes passent en un cycle", (function () {
      var vus = {};
      for (var i = 0; i < Dictee.textes.length; i++) vus[M.dicteeDuJour(Dictee.textes, new Date(2026, 0, 1 + i, 12)).id] = 1;
      return Object.keys(vus).length;
    })(), Dictee.textes.length);

    var l = [{ date: jour(20) }, { date: jour(22) }, { date: jour(23) }, { date: jour(23, 18) }, { date: jour(24) }];
    egal("série de 3 jours", M.serie(l, new Date(2026, 11, 24, 20)), { jours: 3, aujourdhui: true });
    egal("rien aujourd'hui : la série d'hier compte encore", M.serie(l, new Date(2026, 11, 25, 9)), { jours: 3, aujourdhui: false });
    egal("série cassée", M.serie(l, new Date(2026, 11, 27, 9)).jours, 0);
    egal("record", M.serieMax(l.concat([{ date: jour(10) }])), 3);
    egal("dictée du jour faite", M.duJourFaite([{ titre: "A", date: jour(24) }], { titre: "A" }, new Date(2026, 11, 24, 20)), true);
    egal("pas faite hier", M.duJourFaite([{ titre: "A", date: jour(23) }], { titre: "A" }, new Date(2026, 11, 24, 20)), false);

    var sauvegarde = localStorage.getItem("dictee.badges");
    try {
      localStorage.removeItem("dictee.badges");
      var c = { orthographe: 0, accent: 0, majuscule: 0, ponctuation: 0, oubli: 0, ajout: 0 };
      var h = [{ date: jour(24), titre: "A", niveau: "debutant", note: 12, nbFautes: 4, compte: c }];
      egal("premier badge", M.verifierBadges(h).map(function (b) { return b.id; }), ["premiere"]);
      egal("déjà gagné : pas annoncé deux fois", M.verifierBadges(h).length, 0);
      h.push({ date: jour(24, 12), titre: "A", niveau: "debutant", note: 20, nbFautes: 0, compte: c });
      egal("20/20 et +8 points", M.verifierBadges(h).map(function (b) { return b.id; }), ["sans-faute", "progres"]);
      egal("carnet : 10 mots maîtrisés", M.verifierBadges(h, 10).map(function (b) { return b.id; }), ["carnet"]);
      egal("13 badges en tout", M.BADGES.length, 13);
    } finally {
      if (sauvegarde === null) localStorage.removeItem("dictee.badges");
      else localStorage.setItem("dictee.badges", sauvegarde);
    }

    egal("message 20/20", /Parfait/.test(M.message(20)), true);
    egal("message note faible encourageant", /décourage/.test(M.message(4)), true);
    egal("pas d'essai précédent", M.comparaison(14, undefined), null);
    egal("progression", M.comparaison(16.5, 14).texte, "📈 +2,5 points depuis la dernière fois (14 → 16,5) : bravo !");
    egal("baisse", M.comparaison(13, 14).ecart, -1);
    egal("même note", M.comparaison(14, 14).ecart, 0);
  });

  section("Partage : lien, message, QR code");
  lancer("partage", function () {
    var P = Dictee.partage, Q = Dictee.qrcode;
    var texte = "Léa a préparé son cartable. « Demain, c'est la rentrée ! » dit-elle… L'œil vif.";
    var lien = P.lienDictee("Ma dictée", texte);
    egal("le lien pointe vers le site en ligne", lien.indexOf("https://copnic.github.io/dictee/#d=") === 0, true);
    egal("le texte n'est pas lisible dans le lien", lien.indexOf("cartable") < 0, true);
    egal("aller-retour (accents, guillemets, œ)", P.lireLien(lien.slice(lien.indexOf("#"))), { titre: "Ma dictée", texte: texte });
    egal("lien abîmé : rien", P.lireLien("#d=%%%"), null);
    egal("pas de dictée dans l'adresse", P.lireLien("#reglages"), null);
    egal("empreinte stable (espaces ignorés)", P.empreinte("Le  chat\ndort.") === P.empreinte("Le chat dort."), true);
    egal("empreinte différente pour un autre texte", P.empreinte("Le chat dort.") !== P.empreinte("Le chien dort."), true);
    var msg = P.messageNote({ titre: "La rentrée", niveau: "debutant", note: 17.5, nbFautes: 3,
      compte: { orthographe: 2, accent: 1, majuscule: 0, ponctuation: 0, oubli: 0, ajout: 0 } }, " Koffi ", new Date(2026, 11, 24));
    egal("message : nom, note, détail", [/👤 Koffi\n/.test(msg), /17,5\/20/.test(msg), /2 × faute d'orthographe, 1 × faute d'accent/.test(msg)],
      [true, true, true]);
    egal("lien WhatsApp", P.lienWhatsApp("a b").indexOf("https://wa.me/?text=a%20b"), 0);
    egal("QR : version 1 pour un texte court", Q.matrice("Bonjour").length, 21);
    egal("QR : 17 octets tiennent en version 1", Q.encoder("a".repeat(17)).version, 1);
    egal("QR : 18 octets passent en version 2", Q.encoder("a".repeat(18)).version, 2);
    egal("QR : capacité maximale 2953 octets", [Q.encoder("a".repeat(2953)).version, Q.matrice("a".repeat(2954))], [40, null]);
    egal("QR : SVG produit", /^<svg/.test(Q.svg("Bonjour")), true);
  });
})();
