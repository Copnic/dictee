/*
 * explications.js — Explique chaque faute de la correction en langage simple.
 *
 * expliquer(element) reçoit un élément renvoyé par D.correction.corriger()
 * ({ type, attendu, saisi, fautes }) et renvoie { titre, texte } :
 *  - titre : le type de faute (« Homophone », « Faute d'accent »…) ;
 *  - texte : une phrase qui dit ce qui ne va pas et, si possible, la règle.
 * Les mots justes et les variantes acceptées n'ont pas d'explication (null).
 */
(function (D) {
  "use strict";

  /* Homophones courants : des mots qui se prononcent pareil mais ne s'écrivent pas pareil. */
  var HOMOPHONES = [
    { mots: ["a", "à"],
      regle: "« a » est le verbe avoir : on peut le remplacer par « avait ». Sinon, on écrit « à »." },
    { mots: ["et", "est"],
      regle: "« est » est le verbe être : on peut dire « était ». « et » relie deux mots ou deux idées : on peut dire « et puis »." },
    { mots: ["son", "sont"],
      regle: "« sont » est le verbe être : on peut dire « étaient ». « son » veut dire « le sien » : on peut dire « mon »." },
    { mots: ["on", "ont"],
      regle: "« ont » est le verbe avoir : on peut dire « avaient ». « on » est un pronom : on peut dire « il »." },
    { mots: ["ou", "où"],
      regle: "« ou » marque un choix : on peut dire « ou bien ». « où » indique un lieu ou un moment." },
    { mots: ["ces", "ses"],
      regle: "« ses » veut dire « les siens » : on peut dire « mes ». « ces » montre quelque chose : on peut dire « ces …-là »." },
    { mots: ["ce", "se"],
      regle: "« se » s'écrit devant un verbe : on peut dire « me » (il se lave → je me lave). « ce » s'écrit devant un nom ou devant « est »." },
    { mots: ["la", "là", "l'a"],
      regle: "« là » indique un lieu : on peut dire « ici ». « la » est un article ou un pronom : on peut dire « le ». « l'a » vient du verbe avoir : on peut dire « l'avait »." },
    { mots: ["c'est", "s'est"],
      regle: "« c'est » veut dire « cela est ». « s'est » vient d'un verbe avec « se » : on peut dire « je me suis »." },
    { mots: ["peu", "peut", "peux"],
      regle: "« peut » et « peux » viennent du verbe pouvoir : on peut dire « pouvait ». « peu » veut dire « pas beaucoup »." },
    { mots: ["leur", "leurs"],
      regle: "Devant un verbe, « leur » ne prend jamais de « s » (je leur parle). Devant un nom au pluriel, on écrit « leurs » (leurs cahiers)." },
    { mots: ["quand", "quant", "qu'en"],
      regle: "« quand » indique le moment : on peut dire « lorsque ». « quant » s'écrit seulement dans « quant à ». « qu'en » = « que » + « en »." },
    { mots: ["mais", "mes"],
      regle: "« mes » veut dire « les miens » : on peut dire « tes ». « mais » marque une opposition : on peut dire « pourtant »." },
    { mots: ["sans", "s'en", "cent", "sang"],
      regle: "« sans » est le contraire de « avec ». « cent » est le nombre 100. « sang » coule dans les veines. « s'en » = « se » + « en » (il s'en va)." },
    { mots: ["ni", "n'y"],
      regle: "« n'y » = « ne » + « y » (il n'y a pas). « ni » sert à relier deux négations (ni pain ni sel)." }
  ];

  /* Nom des signes de ponctuation, avec leur article. */
  var SIGNES = {
    ".": "un point", ",": "une virgule", ";": "un point-virgule", ":": "deux-points",
    "!": "un point d'exclamation", "?": "un point d'interrogation", "…": "des points de suspension",
    '"': "des guillemets", "(": "une parenthèse", ")": "une parenthèse", "-": "un tiret"
  };

  /* Nom de l'accent porté par chaque lettre accentuée. */
  var ACCENTS = {
    "é": "un accent aigu",
    "è": "un accent grave", "à": "un accent grave", "ù": "un accent grave",
    "â": "un accent circonflexe", "ê": "un accent circonflexe", "î": "un accent circonflexe",
    "ô": "un accent circonflexe", "û": "un accent circonflexe",
    "ë": "un tréma", "ï": "un tréma", "ü": "un tréma", "ÿ": "un tréma",
    "ç": "une cédille"
  };

  /* Terminaisons qui se prononcent [é] ou presque : é, er, ez, ait… */
  var TERMINAISONS_E = ["aient", "ées", "ais", "ait", "ée", "és", "er", "ez", "ai", "é"];

  function minuscules(mot) { return String(mot).normalize("NFC").toLocaleLowerCase("fr"); }
  function q(mot) { return "« " + mot + " »"; }
  function sansAccent(lettre) { return lettre.normalize("NFD").replace(/[̀-ͯ]/g, ""); }

  /** Groupe d'homophones contenant les deux mots (différents), ou null. */
  function homophones(attendu, saisi) {
    var a = minuscules(attendu), s = minuscules(saisi);
    if (a === s) return null;
    for (var i = 0; i < HOMOPHONES.length; i++) {
      var g = HOMOPHONES[i].mots;
      if (g.indexOf(a) >= 0 && g.indexOf(s) >= 0) return HOMOPHONES[i];
    }
    return null;
  }

  /** Explique une faute d'accent en nommant l'accent attendu. */
  function expliquerAccent(attendu, saisi) {
    var a = minuscules(attendu), s = minuscules(saisi);
    if (/[œæ]/.test(a) && a.length !== s.length) {
      return "Écris " + q(/œ/.test(a) ? "œ" : "æ") + " (les deux lettres collées), comme dans " + q(attendu) + ".";
    }
    if (a.length === s.length) {
      for (var i = 0; i < a.length; i++) {
        if (a[i] === s[i]) continue;
        var base = sansAccent(a[i]);
        if (ACCENTS[a[i]] && sansAccent(s[i]) === s[i]) {
          return "Il manque " + ACCENTS[a[i]] + " sur le " + q(base) + " : " + q(a[i]) + ".";
        }
        if (!ACCENTS[a[i]] && ACCENTS[s[i]]) {
          return "Pas d'accent sur ce " + q(base) + " : on écrit " + q(attendu) + ".";
        }
        if (ACCENTS[a[i]] && ACCENTS[s[i]]) {
          return "Ce n'est pas le bon accent : il faut " + q(a[i]) + " (" + ACCENTS[a[i]].replace(/^une? /, "") +
            "), pas " + q(s[i]) + ".";
        }
      }
    }
    return "Attention aux accents : on écrit " + q(attendu) + ".";
  }

  /** Explique une faute de majuscule. */
  function expliquerMajuscule(attendu) {
    var maj = attendu.charAt(0) !== attendu.charAt(0).toLocaleLowerCase("fr");
    return maj
      ? "Il faut une majuscule : au début d'une phrase et pour un nom propre."
      : "Pas de majuscule ici : on écrit " + q(attendu) + ".";
  }

  /** Coupe un mot en radical + terminaison qui se prononce [é] (ou null). */
  function terminaisonE(mot) {
    for (var i = 0; i < TERMINAISONS_E.length; i++) {
      var t = TERMINAISONS_E[i];
      if (mot.length > t.length && mot.slice(-t.length) === t) {
        return { radical: mot.slice(0, -t.length), fin: t };
      }
    }
    return null;
  }

  /** Retire les lettres doublées (« appelle » → « apele »). */
  function sansDoubles(mot) { return mot.replace(/(.)\1+/g, "$1"); }

  /** Cherche une règle connue derrière une faute d'orthographe. */
  function expliquerOrthographe(attendu, saisi) {
    var a = minuscules(attendu), s = minuscules(saisi);

    // Accord du verbe : ils chantent / il chante
    if (a === s + "nt" && /ent$/.test(a)) return "Le sujet est au pluriel : le verbe se termine par « -nt ».";
    if (s === a + "nt" && /ent$/.test(s)) return "Le sujet est au singulier : le verbe ne prend pas « -nt ».";
    // Pluriel des noms et des adjectifs
    if (a === s + "s" || a === s + "x") return "Le mot est au pluriel : il faut un " + q("-" + a.slice(-1)) + " à la fin.";
    if (s === a + "s" || s === a + "x") return "Ici, le mot est au singulier : pas de " + q("-" + s.slice(-1)) + ".";
    // Accord au féminin
    if (a === s + "e" || a === s + "es") return "Accord au féminin : il faut un « -e » à la fin.";
    if (s === a + "e" || s === a + "es") return "Le mot est au masculin : pas de « -e » à la fin.";

    // Terminaisons qui se prononcent [é] : -é, -er, -ez, -ait…
    var ta = terminaisonE(a), ts = terminaisonE(s);
    if (ta && ts && ta.radical === ts.radical && ta.fin !== ts.fin) {
      var fins = [ta.fin, ts.fin];
      var participe = function (f) { return /^é/.test(f); };
      if (fins.indexOf("er") >= 0 && (participe(ta.fin) || participe(ts.fin))) {
        return "Infinitif ou participe passé ? Remplace par « vendre » ou « vendu » : " +
          "si « vendre » convient, écris « -er » ; si « vendu » convient, écris « -é ».";
      }
      if (fins.some(function (f) { return /^ai/.test(f); })) {
        return "À l'imparfait : je, tu → « -ais » ; il, elle → « -ait » ; ils, elles → « -aient ». " +
          "Remplace par « vendait » pour vérifier.";
      }
      if (fins.indexOf("ez") >= 0) return "« -ez » s'écrit avec « vous » (vous chantez).";
      return "Ces terminaisons se prononcent pareil : il fallait " + q(attendu) + ".";
    }

    // Fin du verbe au présent : je dors, tu dors / il dort, il prend
    if (a.slice(0, -1) === s.slice(0, -1) && /[td]$/.test(a) && /s$/.test(s)) {
      return "Avec il ou elle, le verbe se termine par " + q("-" + a.slice(-1)) + " (il " + a + ") ; avec je ou tu, par « -s ».";
    }
    if (a.slice(0, -1) === s.slice(0, -1) && /s$/.test(a) && /[td]$/.test(s)) {
      return "Avec je ou tu, le verbe se termine par « -s » ; « -t » ou « -d » s'écrit avec il ou elle.";
    }
    // Lettres doubles
    if (sansDoubles(a) === sansDoubles(s)) {
      return /(.)\1/.test(a)
        ? "Attention aux lettres doubles : on écrit " + q(attendu) + "."
        : "Pas de lettre double ici : on écrit " + q(attendu) + ".";
    }
    // h muet
    if (a.replace(/h/g, "") === s.replace(/h/g, "")) {
      return "Attention au « h » qui ne s'entend pas : on écrit " + q(attendu) + ".";
    }
    // Lettre muette à la fin du mot
    if (a.indexOf(s) === 0 && a.length - s.length <= 2) {
      return "Il manque la fin du mot : " + q(a.slice(s.length)) + " ne s'entend pas, mais s'écrit.";
    }
    return "Le mot s'écrit " + q(attendu) + ". Regarde bien ses lettres et épelle-le à voix basse.";
  }

  /**
   * Explication d'un élément de correction.
   * @returns {{titre: string, texte: string}|null}
   */
  function expliquer(el) {
    var L = D.correction.LIBELLES;
    var ponct = D.correction.estPonctuation;
    if (!el || el.type === "juste" || el.type === "variante") return null;

    if (el.type === "oubli") {
      return ponct(el.attendu)
        ? { titre: "Ponctuation oubliée", texte: "Il manquait " + (SIGNES[el.attendu] || q(el.attendu)) + " ici." }
        : { titre: L.oubli, texte: "Tu as oublié le mot " + q(el.attendu) + ". Écoute bien chaque mot de la phrase." };
    }
    if (el.type === "ajout") {
      return ponct(el.saisi)
        ? { titre: "Ponctuation en trop", texte: "Il n'y a pas " +
            (SIGNES[el.saisi] || q(el.saisi)).replace(/^(un|une|des|deux)[- ]/, "de ") + " ici." }
        : { titre: L.ajout, texte: "Le mot " + q(el.saisi) + " n'est pas dans le texte." };
    }

    // Remplacement d'un mot (ou d'un signe) par un autre
    if (ponct(el.attendu) || ponct(el.saisi)) {
      return { titre: L.ponctuation, texte: "Il fallait " + (SIGNES[el.attendu] || q(el.attendu)) +
        ", pas " + (SIGNES[el.saisi] || q(el.saisi)) + "." };
    }
    var groupe = homophones(el.attendu, el.saisi);
    if (groupe) {
      var texte = groupe.regle;
      if (el.fautes.indexOf("majuscule") >= 0) texte += " " + expliquerMajuscule(el.attendu);
      return { titre: "Homophones " + groupe.mots.join(" / "), texte: texte };
    }
    var parties = [];
    if (el.fautes.indexOf("orthographe") >= 0) parties.push(expliquerOrthographe(el.attendu, el.saisi));
    if (el.fautes.indexOf("accent") >= 0) parties.push(expliquerAccent(el.attendu, el.saisi));
    if (el.fautes.indexOf("majuscule") >= 0) parties.push(expliquerMajuscule(el.attendu));
    return {
      titre: el.fautes.map(function (f) { return L[f]; }).join(" + "),
      texte: parties.join(" ")
    };
  }

  D.explications = {
    HOMOPHONES: HOMOPHONES,
    homophones: homophones,
    expliquer: expliquer
  };
})(window.Dictee = window.Dictee || {});
