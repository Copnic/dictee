/*
 * correction.js — Comparaison mot à mot du texte saisi avec l'original.
 *
 * Principe :
 *  1. On normalise les deux textes (espaces multiples, apostrophes et
 *     guillemets typographiques, « ... » → « … »).
 *  2. On les découpe en « jetons » : les mots et chaque signe de ponctuation.
 *  3. On aligne les deux suites de jetons avec un algorithme de distance
 *     d'édition (type Levenshtein appliqué aux mots). Un mot mal écrit est
 *     ainsi rapproché du bon mot au lieu d'être compté comme oublié + ajouté.
 *  4. On classe chaque différence : orthographe, accent, majuscule,
 *     ponctuation, mot oublié, mot en trop. Puis on calcule la note.
 */
(function (D) {
  "use strict";

  /* Barème par défaut : points retirés pour chaque type de faute. */
  var BAREME_DEFAUT = {
    orthographe: 1,
    accent: 0.5,
    majuscule: 0.5,
    ponctuation: 0.5,
    oubli: 1,
    ajout: 1
  };

  /* Libellés lisibles des types de faute. */
  var LIBELLES = {
    orthographe: "Faute d'orthographe",
    accent: "Faute d'accent",
    majuscule: "Faute de majuscule",
    ponctuation: "Faute de ponctuation",
    oubli: "Mot oublié",
    ajout: "Mot en trop"
  };

  /**
   * Normalise un texte avant découpage. Ces différences ne sont pas des
   * fautes : ce sont des variantes de saisie selon le clavier.
   */
  function normaliser(texte) {
    return String(texte)
      .replace(/[   \t\r\n]/g, " ") // espaces insécables, tabulations…
      .replace(/[’‘`´ʼ]/g, "'")                     // apostrophes
      .replace(/[«»“”„]/g, '"')                     // tous les guillemets
      .replace(/\.\.\./g, "…")                      // trois points = points de suspension
      .replace(/[–—]/g, "-");                       // tirets longs
  }

  /**
   * Découpe un texte en jetons.
   * - un mot = lettres/chiffres, avec apostrophes ou traits d'union internes
   *   (« l'enfant », « aujourd'hui », « murmura-t-elle » forment un seul mot) ;
   * - chaque signe de ponctuation est un jeton à part.
   * Les espaces (simples ou multiples) ne comptent donc jamais.
   */
  function decouperJetons(texte) {
    var motif = /[\p{L}\p{N}]+(?:['-][\p{L}\p{N}]+)*'?|[…"().,;:!?-]/gu;
    return normaliser(texte).match(motif) || [];
  }

  /** Vrai si le jeton est un signe de ponctuation. */
  function estPonctuation(jeton) {
    return /^[…"().,;:!?-]$/.test(jeton);
  }

  /** Retire les accents (é → e, ç → c) et développe œ / æ. */
  function sansAccents(mot) {
    return mot.normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/œ/g, "oe").replace(/Œ/g, "OE").replace(/æ/g, "ae").replace(/Æ/g, "AE");
  }

  /** Forme « de base » d'un mot : minuscules et sans accents. */
  function base(mot) {
    return sansAccents(mot).toLowerCase();
  }

  /** Distance de Levenshtein entre deux chaînes (nombre de lettres à changer). */
  function levenshtein(a, b) {
    var ligne = [];
    for (var j = 0; j <= b.length; j++) ligne[j] = j;
    for (var i = 1; i <= a.length; i++) {
      var precedent = ligne[0];
      ligne[0] = i;
      for (j = 1; j <= b.length; j++) {
        var temp = ligne[j];
        ligne[j] = Math.min(
          ligne[j] + 1,
          ligne[j - 1] + 1,
          precedent + (a[i - 1] === b[j - 1] ? 0 : 1)
        );
        precedent = temp;
      }
    }
    return ligne[b.length];
  }

  /**
   * Compare un jeton attendu à un jeton saisi et renvoie la liste des
   * fautes ([] si c'est juste). Exemples :
   *   "été"  / "ete"  → ["accent"]
   *   "Léa"  / "léa"  → ["majuscule"]
   *   "Été"  / "ete"  → ["accent", "majuscule"]
   *   "chat" / "chas" → ["orthographe"]
   */
  /* Réglage « accepter aussi la réforme de 1990 » (fixé par corriger()). */
  var reforme1990 = false;

  /** Les deux mots sont-ils deux orthographes admises (si le réglage est actif) ? */
  function estVariante1990(a, b) {
    return reforme1990 && !!D.reforme1990 && D.reforme1990.variantes(a, b);
  }

  /** La majuscule initiale diffère-t-elle entre les deux mots ? */
  function casseDifferente(a, b) {
    var majA = a.charAt(0) !== a.charAt(0).toLowerCase();
    var majB = b.charAt(0) !== b.charAt(0).toLowerCase();
    return majA !== majB;
  }

  /**
   * Crée l'élément de correction pour un mot remplacé par un autre.
   * Une variante admise par la réforme de 1990 ne coûte aucun point
   * (sauf une éventuelle faute de majuscule).
   */
  function elementRemplacement(a, b) {
    if (a.toLowerCase() !== b.toLowerCase() && estVariante1990(a, b)) {
      var maj = casseDifferente(a, b);
      return { type: maj ? "faute" : "variante", attendu: a, saisi: b,
        fautes: maj ? ["majuscule"] : [], variante: true };
    }
    return { type: "faute", attendu: a, saisi: b, fautes: classer(a, b) };
  }

  function classer(attendu, saisi) {
    if (attendu === saisi) return [];
    if (estPonctuation(attendu) || estPonctuation(saisi)) return ["ponctuation"];
    if (attendu.toLowerCase() === saisi.toLowerCase()) return ["majuscule"];
    if (base(attendu) === base(saisi)) {
      var fautes = ["accent"];
      // Si la casse diffère aussi (une fois les accents retirés), on le compte.
      if (sansAccents(attendu) !== sansAccents(saisi)) fautes.push("majuscule");
      return fautes;
    }
    return ["orthographe"];
  }

  /**
   * Coût du remplacement d'un jeton par un autre dans l'alignement.
   * Un oubli ou un ajout coûte 1. Un remplacement coûte :
   *  - 0 si identique, 0,1 pour une simple faute d'accent ou de majuscule ;
   *  - entre 1 et 2 pour un mot mal orthographié, selon sa ressemblance
   *    (toujours moins que « oubli + ajout » = 2 : on préfère parler de faute) ;
   *  - impossible entre un mot et un signe de ponctuation.
   */
  function coutRemplacement(a, b) {
    if (a === b) return 0;
    var pa = estPonctuation(a), pb = estPonctuation(b);
    if (pa !== pb) return Infinity;
    if (pa) return 1;
    var ba = base(a), bb = base(b);
    if (ba === bb || estVariante1990(a, b)) return 0.1;
    return 1 + levenshtein(ba, bb) / Math.max(ba.length, bb.length);
  }

  /**
   * Aligne deux listes de jetons (programmation dynamique) et renvoie la
   * suite des opérations : juste, faute, oubli (manque dans la saisie) ou
   * ajout (en trop dans la saisie).
   */
  function aligner(ref, sai) {
    var n = ref.length, m = sai.length, i, j;
    // cout[i][j] = coût minimal pour aligner ref[0..i) avec sai[0..j)
    var cout = [];
    for (i = 0; i <= n; i++) {
      cout.push(new Float64Array(m + 1));
      cout[i][0] = i;
    }
    for (j = 0; j <= m; j++) cout[0][j] = j;
    for (i = 1; i <= n; i++) {
      for (j = 1; j <= m; j++) {
        cout[i][j] = Math.min(
          cout[i - 1][j - 1] + coutRemplacement(ref[i - 1], sai[j - 1]),
          cout[i - 1][j] + 1, // oubli
          cout[i][j - 1] + 1  // ajout
        );
      }
    }

    // Remontée depuis la fin pour retrouver le chemin choisi.
    var operations = [];
    i = n; j = m;
    var EPS = 1e-9;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 &&
          Math.abs(cout[i][j] - (cout[i - 1][j - 1] + coutRemplacement(ref[i - 1], sai[j - 1]))) < EPS) {
        var a = ref[i - 1], b = sai[j - 1];
        operations.push(a === b
          ? { type: "juste", attendu: a, saisi: b, fautes: [] }
          : elementRemplacement(a, b));
        i--; j--;
      } else if (i > 0 && Math.abs(cout[i][j] - (cout[i - 1][j] + 1)) < EPS) {
        var oublie = ref[i - 1];
        operations.push({ type: "oubli", attendu: oublie, saisi: "",
          fautes: [estPonctuation(oublie) ? "ponctuation" : "oubli"] });
        i--;
      } else {
        var ajoute = sai[j - 1];
        operations.push({ type: "ajout", attendu: "", saisi: ajoute,
          fautes: [estPonctuation(ajoute) ? "ponctuation" : "ajout"] });
        j--;
      }
    }
    operations.reverse();

    // Réforme de 1990 : « laissé » suivi d'un infinitif peut rester invariable
    if (reforme1990 && D.reforme1990) {
      operations.forEach(function (el, k) {
        var suivant = operations[k + 1];
        if (el.type === "faute" && !el.variante && suivant &&
            D.reforme1990.laisseInfinitif(el.attendu, el.saisi, suivant.attendu || suivant.saisi)) {
          el.type = "variante"; el.fautes = []; el.variante = true;
        }
      });
    }
    return operations;
  }

  /**
   * Corrige la dictée.
   * @param {string} original  texte de référence
   * @param {string} saisie    texte écrit par l'utilisateur
   * @param {object} bareme    points retirés par type de faute (facultatif)
   * @param {object} options   { reforme1990: true } pour accepter aussi la nouvelle orthographe,
   *                           { ignorerMajuscules: true } pour ne pas compter les majuscules
   * @returns {{elements, compte, nbFautes, nbVariantes, penalite, note}}
   */
  function corriger(original, saisie, bareme, options) {
    bareme = Object.assign({}, BAREME_DEFAUT, bareme || {});
    reforme1990 = !!(options && options.reforme1990);
    var ref = decouperJetons(original), sai = decouperJetons(saisie);
    if (reforme1990 && D.reforme1990) {
      // « cent vingt » et « cent-vingt » deviennent le même jeton des deux côtés
      ref = D.reforme1990.fusionnerNombres(ref);
      sai = D.reforme1990.fusionnerNombres(sai);
    }
    var elements;
    try {
      elements = aligner(ref, sai);
    } finally {
      reforme1990 = false;
    }
    // Mots isolés (révision) : la majuscule n'a pas de sens hors de la phrase
    if (options && options.ignorerMajuscules) {
      elements.forEach(function (el) {
        if (el.type !== "faute") return;
        el.fautes = el.fautes.filter(function (f) { return f !== "majuscule"; });
        if (!el.fautes.length) {
          if (el.variante) el.type = "variante";
          else { el.type = "juste"; el.saisi = el.attendu; }
        }
      });
    }
    var nbVariantes = elements.filter(function (el) { return el.variante; }).length;

    var compte = { orthographe: 0, accent: 0, majuscule: 0, ponctuation: 0, oubli: 0, ajout: 0 };
    var penalite = 0;
    elements.forEach(function (el) {
      el.fautes.forEach(function (f) {
        compte[f]++;
        penalite += Number(bareme[f]) || 0;
      });
    });
    var nbFautes = Object.keys(compte).reduce(function (s, k) { return s + compte[k]; }, 0);
    // Arrondi à 0,01 pour éviter les erreurs de calcul en virgule flottante.
    var note = Math.max(0, Math.round((20 - penalite) * 100) / 100);

    return { elements: elements, compte: compte, nbFautes: nbFautes, nbVariantes: nbVariantes,
      penalite: penalite, note: note };
  }

  D.correction = {
    BAREME_DEFAUT: BAREME_DEFAUT,
    LIBELLES: LIBELLES,
    normaliser: normaliser,
    decouperJetons: decouperJetons,
    estPonctuation: estPonctuation,
    classer: classer,
    aligner: aligner,
    corriger: corriger
  };
})(window.Dictee = window.Dictee || {});
