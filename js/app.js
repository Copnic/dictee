/*
 * app.js — Relie l'interface (index.html) aux modules :
 * bibliothèque, lecture vocale, saisie, correction, historique, réglages.
 */
(function (D) {
  "use strict";

  /* ---------- Raccourcis ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var CLE_BROUILLON = "dictee.brouillon";
  var CLE_BAREME = "dictee.bareme";
  var CLE_OPTIONS = "dictee.options";
  var CLE_RYTHME = "dictee.rythme";
  var CLE_ORTHOGRAPHE = "dictee.orthographe"; // "traditionnelle" ou "1990"

  /* ---------- État de l'application ---------- */
  var etat = {
    dictee: null,   // { id, titre, niveau, texte }
    phrases: [],    // phrases découpées (ou mots, pour une dictée de mots)
    aLire: null,    // texte prononcé pour chaque élément s'il diffère (révision : mot + phrase)
    sons: {},       // voix enregistrée de l'enseignant : { indexPhrase: Blob }
    resultat: null, // dernière correction (pour le partage et l'impression)
    index: 0,       // phrase en cours (0 = première)
    dejaLue: false, // la phrase en cours a-t-elle été lue au moins une fois ?
    verrouillee: false // saisie bloquée après la relecture finale
  };

  /** Échappe le HTML d'un texte saisi par l'utilisateur avant affichage. */
  function echapper(t) {
    return String(t).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /** Formate un nombre à la française (virgule décimale). */
  function nombre(n) {
    return Number(n).toLocaleString("fr-FR", { maximumFractionDigits: 2 });
  }

  /** Lecture / écriture JSON sûre dans le localStorage. */
  function lire(cle, defaut) {
    try { var v = JSON.parse(localStorage.getItem(cle)); return v === null ? defaut : v; }
    catch (e) { return defaut; }
  }
  function ecrire(cle, valeur) {
    try { localStorage.setItem(cle, JSON.stringify(valeur)); } catch (e) { /* stockage plein ou bloqué */ }
  }

  /* =====================================================================
   * Onglets et écrans
   * ===================================================================== */
  function afficherOnglet(nom) {
    document.querySelectorAll(".onglet").forEach(function (b) {
      b.classList.toggle("actif", b.dataset.onglet === nom);
    });
    document.querySelectorAll(".panneau").forEach(function (p) {
      p.hidden = p.id !== "onglet-" + nom;
    });
    if (nom !== "dictee") arreterTout();
    if (nom === "historique") afficherHistorique();
  }

  function afficherEcran(nom) {
    ["choix", "dictee", "correction"].forEach(function (e) {
      $("ecran-" + e).hidden = e !== nom;
    });
    // De retour à la bibliothèque : on met à jour les meilleures notes
    if (nom === "choix") afficherBibliotheque();
    window.scrollTo(0, 0);
  }

  /* =====================================================================
   * Bibliothèque (écran de choix)
   * ===================================================================== */
  /* Courte description affichée sous le nom de chaque niveau */
  var DESCRIPTIONS = {
    mots: "Des mots seuls, lus un par un, pour débuter",
    debutant: "Phrases courtes et mots du quotidien",
    intermediaire: "Accords, passé composé et ponctuation variée",
    avance: "Participes passés, subjonctif et phrases longues",
    expert: "Les pièges des grandes dictées"
  };

  /** Meilleure note obtenue pour chaque titre (d'après l'historique). */
  function meilleuresNotes() {
    var res = {};
    D.historique.lister().forEach(function (r) {
      if (res[r.titre] === undefined || r.note > res[r.titre]) res[r.titre] = r.note;
    });
    return res;
  }

  function afficherBibliotheque() {
    var conteneur = $("bibliotheque");
    var meilleures = meilleuresNotes();
    conteneur.innerHTML = "";
    ["mots", "debutant", "intermediaire", "avance", "expert"].forEach(function (niveau) {
      var bloc = document.createElement("section");
      bloc.className = "niveau niveau-" + niveau;
      bloc.innerHTML = '<div class="niveau-entete"><img class="icone-niveau" src="images/niveau-' + niveau +
        '.svg" alt="" width="40" height="40"><h3>' + D.NIVEAUX[niveau] + "</h3><p>" +
        (DESCRIPTIONS[niveau] || "") + "</p></div>";
      var liste = document.createElement("div");
      liste.className = "liste-textes";
      D.textes.filter(function (t) { return t.niveau === niveau; }).forEach(function (t) {
        var b = document.createElement("button");
        b.className = "choix-texte";
        var record = meilleures[t.titre];
        var meta = t.mots ? "<span>" + t.mots.length + " mots</span>"
          : "<span>" + D.decoupage.decouperPhrases(t.texte).length + " phrases</span><span>" +
            D.decoupage.compterMots(t.texte) + " mots</span>";
        b.innerHTML = "<strong>" + echapper(t.titre) + '</strong><span class="meta">' + meta +
          (record !== undefined ? '<span class="meilleure" title="Ta meilleure note">★ ' + nombre(record) + "/20</span>" : "") +
          "</span>";
        b.addEventListener("click", function () { commencer(t); });
        liste.appendChild(b);
      });
      bloc.appendChild(liste);
      conteneur.appendChild(bloc);
    });
    afficherReprise();
    afficherDuJour();
    afficherCarnet();
  }

  /* =====================================================================
   * Dictée du jour et série de jours d'affilée
   * ===================================================================== */
  function texteDuJour() {
    return D.motivation.dicteeDuJour(D.textes);
  }

  function afficherDuJour() {
    var t = texteDuJour(), liste = D.historique.lister();
    if (!t) { $("du-jour").hidden = true; return; }
    $("du-jour-titre").textContent = t.titre;
    $("du-jour-niveau").textContent = (D.NIVEAUX[t.niveau] || "") + " · " +
      (t.mots ? t.mots.length + " mots" : D.decoupage.compterMots(t.texte) + " mots");
    var faite = D.motivation.duJourFaite(liste, t);
    var b = $("btn-du-jour");
    b.textContent = faite ? "✅ Faite ! La refaire" : "Commencer";
    b.classList.toggle("principal", !faite);
    $("du-jour").classList.toggle("faite", faite);

    var s = D.motivation.serie(liste);
    var serie = $("serie");
    if (s.jours >= 1 && s.aujourdhui) {
      serie.innerHTML = "🔥 <b>" + s.jours + "</b> jour" + (s.jours > 1 ? "s" : "") + " d'affilée" +
        (s.jours === 1 ? " : reviens demain !" : " !");
    } else if (s.jours >= 1) {
      serie.innerHTML = "🔥 <b>" + s.jours + "</b> jour" + (s.jours > 1 ? "s" : "") +
        " d'affilée : fais une dictée aujourd'hui pour continuer !";
    } else {
      serie.textContent = "Fais une dictée chaque jour pour allumer ta série 🔥";
    }
    serie.classList.toggle("eteinte", !s.jours);
  }

  function commencerDuJour() {
    var t = texteDuJour();
    if (t) commencer(Object.assign({}, t, { duJour: D.motivation.cleJour() }));
  }

  /* =====================================================================
   * Carnet de mots à revoir
   * ===================================================================== */
  var CERCLES = function (serie) {
    var n = D.carnet.REUSSITES_POUR_SORTIR, t = "";
    for (var i = 0; i < n; i++) t += i < serie ? "●" : "○";
    return t;
  };

  /** Affiche la carte du carnet sur l'écran d'accueil (cachée s'il est vide). */
  function afficherCarnet() {
    var mots = D.carnet.lister();
    $("carnet").hidden = !mots.length;
    if (!mots.length) return;
    $("carnet-nombre").textContent = mots.length + " mot" + (mots.length > 1 ? "s" : "");
    $("carnet-mots").innerHTML = mots.map(function (e) {
      return '<li title="Raté ' + e.erreurs + " fois – réussites de suite : " + e.serie + "/" +
        D.carnet.REUSSITES_POUR_SORTIR + '"><span>' + echapper(e.mot) + '</span><small aria-hidden="true">' +
        CERCLES(e.serie) + "</small></li>";
    }).join("");
    var n = Math.min(mots.length, D.carnet.TAILLE_REVISION);
    $("btn-reviser").textContent = "📒 Réviser mes erreurs (" + n + " mot" + (n > 1 ? "s" : "") + ")";
  }

  /** Lance une dictée de révision avec les mots du carnet. */
  function commencerRevision() {
    var choix = D.carnet.selection();
    if (!choix.length) return;
    commencer({
      id: "revision",
      niveau: "revision",
      titre: "Révision de mes erreurs",
      mots: choix.map(function (e) { return e.mot; }),
      // Le mot est lu seul, puis dans sa phrase (utile pour « et / est »), puis seul de nouveau
      lectures: choix.map(function (e) {
        return e.phrase ? e.mot + ". " + e.phrase + " " + e.mot + "." : e.mot;
      })
    });
  }

  /* Mots écrits en minuscule quelque part dans la bibliothèque (pour savoir
   * si un mot en début de phrase est un nom propre ou non). */
  var motsMinuscules = null;
  function existeEnMinuscule(mot) {
    if (!motsMinuscules) {
      motsMinuscules = {};
      D.textes.forEach(function (t) {
        D.correction.decouperJetons(t.texte || t.mots.join(" ")).forEach(function (j) { motsMinuscules[j] = true; });
      });
    }
    return !!motsMinuscules[mot];
  }

  /** Phrase de la dictée qui contient ce mot (pour le relire en contexte). */
  function phraseDuMot(mot) {
    for (var i = 0; i < etat.phrases.length; i++) {
      if (D.correction.decouperJetons(etat.phrases[i]).indexOf(mot) >= 0) return etat.phrases[i];
    }
    return "";
  }

  /**
   * Met à jour le carnet après une correction et renvoie le message à afficher.
   * Dictée normale : chaque mot raté est ajouté. Révision : réussite ou erreur pour chaque mot.
   */
  function majCarnet(elements) {
    var revision = etat.dictee.niveau === "revision";
    var ajoutes = [], reussis = [], sortis = [], rates = [];
    var k = 0; // rang du mot attendu (en révision, il correspond à etat.phrases[k])
    elements.forEach(function (el) {
      if (!el.attendu) return; // mot en trop : rien à apprendre
      var rang = k++;
      if (D.correction.estPonctuation(el.attendu)) return;
      var rate = el.type === "oubli" ||
        (el.type === "faute" && el.fautes.some(function (f) { return f !== "majuscule"; }));
      if (revision) {
        var mot = etat.phrases[rang];
        if (mot === undefined) return;
        if (rate) { D.carnet.noterErreur(mot); rates.push(mot); }
        else if (D.carnet.noterReussite(mot) >= D.carnet.REUSSITES_POUR_SORTIR) sortis.push(mot);
        else reussis.push(mot);
        return;
      }
      if (!rate) return;
      // Dictée de mots : pas de phrase autour du mot
      var phrase = etat.dictee.mots ? "" : phraseDuMot(el.attendu);
      var forme = el.attendu;
      // « Quand » en début de phrase devient « quand » ; « Léa » reste « Léa »
      var minus = forme.charAt(0).toLocaleLowerCase("fr") + forme.slice(1);
      if (minus !== forme && D.correction.decouperJetons(phrase)[0] === forme && existeEnMinuscule(minus)) forme = minus;
      if (D.carnet.noterErreur(forme, phrase) && ajoutes.indexOf(forme) < 0) ajoutes.push(forme);
    });

    var liste = function (t) { return t.map(function (m) { return "<b>" + echapper(m) + "</b>"; }).join(", "); };
    var html = [];
    if (revision) {
      if (sortis.length) html.push("🎉 Mot" + (sortis.length > 1 ? "s" : "") + " maîtrisé" + (sortis.length > 1 ? "s" : "") +
        ", retiré" + (sortis.length > 1 ? "s" : "") + " du carnet : " + liste(sortis));
      if (reussis.length) html.push("✅ Réussi" + (reussis.length > 1 ? "s" : "") + " : " + liste(reussis) +
        " – encore quelques réussites pour les retirer du carnet.");
      if (rates.length) html.push("🔁 À revoir encore : " + liste(rates));
    } else if (ajoutes.length) {
      html.push("📒 Ajouté" + (ajoutes.length > 1 ? "s" : "") + " à ton carnet de mots à revoir : " + liste(ajoutes));
    }
    return html.join("<br>");
  }

  /** Affiche le bandeau « Reprendre » si un brouillon existe. */
  function afficherReprise() {
    var b = lire(CLE_BROUILLON, null);
    $("reprise").hidden = !(b && b.dictee);
    if (b && b.dictee) $("reprise-titre").textContent = b.dictee.titre;
  }

  /** Lance la dictée avec un texte personnel collé par l'utilisateur. */
  function commencerTextePerso() {
    var texte = D.decoupage.nettoyerEspaces($("perso-texte").value);
    var erreur = $("perso-erreur");
    if (texte.split(" ").length < 3) {
      erreur.textContent = "Le texte est trop court : écris au moins quelques mots.";
      erreur.hidden = false;
      return;
    }
    erreur.hidden = true;
    commencer({
      id: "perso",
      niveau: "perso",
      titre: $("perso-titre").value.trim() || "Texte personnel",
      texte: $("perso-texte").value
    });
  }

  /* =====================================================================
   * Étape 1 : lecture vocale
   * ===================================================================== */

  /** Démarre une nouvelle dictée (ou reprend un brouillon si fourni). */
  function commencer(dictee, brouillon) {
    arreterTout();
    etat.dictee = { id: dictee.id, titre: dictee.titre, niveau: dictee.niveau, texte: dictee.texte,
      duJour: dictee.duJour || null };
    if (dictee.mots) {
      // Dictée de mots : chaque « phrase » est un mot ; le texte de référence les met bout à bout
      etat.dictee.mots = dictee.mots.slice();
      if (dictee.lectures) etat.dictee.lectures = dictee.lectures.slice();
      etat.dictee.texte = dictee.mots.join(" · ");
      etat.phrases = dictee.mots.slice();
      etat.aLire = dictee.lectures || null;
    } else {
      etat.phrases = D.decoupage.decouperPhrases(dictee.texte);
      etat.aLire = null;
    }
    $("saisie").placeholder = dictee.mots ? "Écris chaque mot ici, séparé par un espace ou un retour à la ligne…"
      : "Écris la dictée ici…";
    etat.index = brouillon ? Math.min(brouillon.index || 0, etat.phrases.length - 1) : 0;
    etat.dejaLue = !!brouillon;
    $("saisie").value = brouillon ? brouillon.saisie || "" : "";
    chargerSons();
    $("dictee-titre").textContent = dictee.titre;
    $("dictee-niveau").textContent = D.NIVEAUX[dictee.niveau] || "";
    $("dictee-niveau").className = "badge niveau-" + dictee.niveau;
    afficherEcran("dictee");
    // Un brouillon déjà bloqué le reste après rechargement de la page
    verrouillerSaisie(!!(brouillon && brouillon.verrouillee));
    if (!etat.verrouillee) $("saisie").focus();
  }

  /** Vitesse choisie (0,7 ou 1). */
  function vitesse() {
    var choix = document.querySelector('input[name="vitesse"]:checked');
    return D.voix.VITESSES[choix ? choix.value : "normal"];
  }

  /** Texte réellement prononcé pour une phrase (avec ou sans ponctuation). */
  function texteALire(phrase) {
    // Dictée de mots : pas de ponctuation à écrire, donc rien à prononcer
    if (etat.dictee && etat.dictee.mots) return phrase;
    return $("opt-ponctuation").checked ? D.decoupage.versionPonctuation(phrase) : phrase;
  }

  /** Texte prononcé pour l'élément n° i (en révision : le mot, sa phrase, le mot). */
  function texteDe(i) {
    return texteALire(etat.aLire ? etat.aLire[i] : etat.phrases[i]);
  }

  /** Lit la phrase en cours (en mode automatique : recommence sa boucle). */
  function lirePhrase() {
    if (!etat.phrases.length) return;
    if (auto.actif) { bouclerPhrase(); $("saisie").focus(); return; }
    etat.dejaLue = true;
    mettreAJourLecteur();
    lancerLecture([etat.index]);
    $("saisie").focus();
  }

  /** Lit tout le texte d'un trait (comme la première lecture d'une vraie dictée). */
  function lireTout() {
    arreterTout();
    lancerLecture(etat.phrases.map(function (p, i) { return i; }), true);
  }

  /* ---------------------------------------------------------------------
   * Dictée automatique : chaque phrase est relue en boucle pendant une
   * durée qui dépend de sa longueur, puis, après une petite pause, on
   * enchaîne avec la phrase suivante.
   * ------------------------------------------------------------------- */
  var auto = {
    actif: false,
    tour: 0,          // numéro du cycle en cours : un cycle périmé ne fait plus rien
    minuteur: null,   // prochaine lecture ou prochaine phrase
    secours: null,    // filet de sécurité si le navigateur n'envoie pas « fin de lecture »
    affichage: null   // mise à jour du compte à rebours
  };

  /** Réglages du rythme (secondes par mot, pauses…). */
  function rythme() {
    return Object.assign({}, D.decoupage.RYTHME_DEFAUT, lire(CLE_RYTHME, {}));
  }

  /** Annule tous les minuteurs du mode automatique. */
  function viderMinuteurs() {
    clearTimeout(auto.minuteur);
    clearTimeout(auto.secours);
    clearInterval(auto.affichage);
  }

  /** Arrête toute lecture, automatique ou non. */
  function arreterTout(message) {
    auto.tour++;
    viderMinuteurs();
    numeroLecture++;
    D.voix.arreter();
    D.enregistrement.arreter();
    if (auto.actif) {
      auto.actif = false;
      majBoutonAuto();
    }
    $("etat-lecture").textContent = message || "";
    $("barre-temps").hidden = true;
  }

  function majBoutonAuto() {
    var b = $("btn-auto");
    b.classList.toggle("en-cours", auto.actif);
    b.textContent = auto.actif ? "⏸ Mettre en pause"
      : (etat.dejaLue ? "🔁 Reprendre la dictée automatique" : "🔁 Lancer la dictée automatique");
  }

  /** Bouton Lancer / Pause. */
  function basculerAuto() {
    if (auto.actif) {
      arreterTout("⏸ En pause");
      return;
    }
    if (!D.voix.disponible() && !aDesSons()) {
      $("etat-lecture").textContent = "Lecture vocale indisponible : enregistre ta voix (🎙 plus bas).";
      return;
    }
    auto.actif = true;
    majBoutonAuto();
    bouclerPhrase();
    $("saisie").focus();
  }

  /**
   * Lance le cycle de la phrase en cours : lecture, silence, relecture…
   * jusqu'à la fin de la durée prévue, puis petite pause et phrase suivante.
   */
  function bouclerPhrase() {
    viderMinuteurs();
    var tour = ++auto.tour;
    var r = rythme();
    var phrase = etat.phrases[etat.index];
    var duree = D.decoupage.dureeRepetition(phrase, r) * 1000;
    var debut = Date.now();
    var lectures = 0;

    etat.dejaLue = true;
    mettreAJourLecteur();
    enregistrerBrouillon();
    $("barre-temps").hidden = false;

    // Compte à rebours affiché et barre de temps orange
    function afficher(texte) {
      var ecoule = Date.now() - debut;
      var reste = Math.max(0, Math.ceil((duree - ecoule) / 1000));
      $("etat-lecture").textContent = texte || ("🔁 Lecture " + lectures + " · encore " + reste + " s");
      $("barre-temps-remplie").style.width = Math.min(100, (ecoule / duree) * 100) + "%";
    }
    auto.affichage = setInterval(function () { if (tour === auto.tour) afficher(); }, 500);

    function lireUneFois() {
      if (tour !== auto.tour) return;
      lectures++;
      afficher();
      var suiteFaite = false;
      // Appelée à la fin de la lecture (une seule fois)
      function suite() {
        if (suiteFaite || tour !== auto.tour) return;
        suiteFaite = true;
        clearTimeout(auto.secours);
        var ecoule = Date.now() - debut;
        if (ecoule + r.pauseRepetition * 1000 < duree) {
          // Il reste du temps : silence, puis on relit la même phrase
          auto.minuteur = setTimeout(lireUneFois, r.pauseRepetition * 1000);
        } else {
          // Temps écoulé : petite pause puis phrase suivante
          auto.minuteur = setTimeout(phraseTerminee, Math.max(0, duree - ecoule) + r.pausePhrase * 1000);
        }
      }
      var texte = texteDe(etat.index);
      lireElements([etat.index], { fin: suite });
      // Filet de sécurité : si « fin de lecture » n'arrive pas (bug connu de
      // certains navigateurs), on continue après une durée largement suffisante.
      var estimation = (texte.split(" ").length * 0.6 / vitesse() + 3) * 2000;
      auto.secours = setTimeout(suite, estimation);
    }

    function phraseTerminee() {
      if (tour !== auto.tour) return;
      if (etat.index < etat.phrases.length - 1) {
        etat.index++;
        bouclerPhrase();
      } else {
        relectureFinale();
      }
    }

    /**
     * Après la dernière phrase : relecture du texte entier d'un trait
     * (l'utilisateur peut encore corriger pendant cette lecture),
     * puis blocage de la saisie.
     */
    function relectureFinale() {
      if (tour !== auto.tour) return;
      clearInterval(auto.affichage);
      $("barre-temps").hidden = true;
      $("etat-lecture").textContent = "📖 Relecture du texte entier…";
      var textes = etat.phrases.map(texteALire);
      var finie = false;
      function fin() {
        if (finie || tour !== auto.tour) return;
        finie = true;
        arreterTout("🔒 Dictée terminée : la saisie est bloquée.");
        verrouillerSaisie(true);
      }
      lireElements(etat.phrases.map(function (p, i) { return i; }), { fin: fin }, true);
      // Filet de sécurité si « fin de lecture » n'arrive jamais
      var mots = textes.join(" ").split(" ").length;
      auto.secours = setTimeout(fin, (mots * 0.6 / vitesse() + 5) * 2000);
    }

    lireUneFois();
  }

  /** Lance la lecture d'éléments et affiche l'état « lecture en cours ». */
  function lancerLecture(indices, entier) {
    var etatLecture = $("etat-lecture");
    var ok = lireElements(indices, {
      debut: function () { etatLecture.textContent = "🔊 Lecture…"; },
      fin: function () { etatLecture.textContent = ""; }
    }, entier);
    if (!ok) etatLecture.textContent = "";
  }

  /* ---------------------------------------------------------------------
   * Lecture des éléments : avec la voix enregistrée de l'enseignant quand
   * elle existe (et que l'option est cochée), sinon avec la voix de synthèse.
   * entier = true : lecture du texte entier (en révision : les mots seuls).
   * ------------------------------------------------------------------- */
  var numeroLecture = 0;

  function sonDe(i) {
    return $("opt-ma-voix").checked && etat.sons[i] ? etat.sons[i] : null;
  }
  function aDesSons() {
    return $("opt-ma-voix").checked && Object.keys(etat.sons).length > 0;
  }

  function lireElements(indices, rappels, entier) {
    rappels = rappels || {};
    var texteDu = function (i) { return entier ? texteALire(etat.phrases[i]) : texteDe(i); };
    var tour = ++numeroLecture;
    D.enregistrement.arreter();
    // Aucune phrase enregistrée : une seule lecture de synthèse, plus fluide
    if (!indices.some(sonDe)) return D.voix.parler(indices.map(texteDu), vitesse(), rappels);
    if (!D.voix.disponible() && !indices.every(sonDe)) {
      // Pas de synthèse : on ne lit que les phrases enregistrées
      indices = indices.filter(sonDe);
    }
    var k = 0, premier = true;
    function debut() { if (premier && rappels.debut) rappels.debut(); premier = false; }
    function suivant() {
      if (tour !== numeroLecture) return; // lecture annulée
      if (k >= indices.length) { if (rappels.fin) rappels.fin(); return; }
      var i = indices[k++], son = sonDe(i);
      if (son) D.enregistrement.jouer(son, vitesse(), { debut: debut, fin: suivant });
      else D.voix.parler(texteDu(i), vitesse(), { debut: debut, fin: suivant });
    }
    suivant();
    return true;
  }

  function phraseSuivante() {
    if (etat.index < etat.phrases.length - 1) {
      etat.index++;
      enregistrerBrouillon();
      lirePhrase();
    }
  }

  function phrasePrecedente() {
    if (etat.index > 0) {
      etat.index--;
      enregistrerBrouillon();
      lirePhrase();
    }
  }

  /** Met à jour l'indicateur « Phrase x / n », la barre et l'état des boutons. */
  function mettreAJourLecteur() {
    var n = etat.phrases.length;
    $("indicateur").textContent = (etat.dictee && etat.dictee.mots ? "Mot " : "Phrase ") + (etat.index + 1) + " / " + n;
    $("barre-remplie").style.width = (n ? ((etat.index + 1) / n) * 100 : 0) + "%";
    $("btn-precedente").disabled = etat.index === 0;
    $("btn-suivante").disabled = etat.index >= n - 1;
    $("btn-relire").disabled = !etat.dejaLue;
    $("btn-lire").textContent = etat.dejaLue ? "▶ Lire" : "▶ Commencer";
    majBoutonAuto();
    // Saisie bloquée : plus aucune lecture possible, il ne reste qu'à corriger
    if (etat.verrouillee) {
      ["btn-auto", "btn-lire", "btn-relire", "btn-precedente", "btn-suivante", "btn-lire-tout"]
        .forEach(function (id) { $(id).disabled = true; });
    } else {
      $("btn-auto").disabled = false;
      $("btn-lire").disabled = false;
      $("btn-lire-tout").disabled = false;
    }
  }

  /** Bloque (ou débloque) la zone de saisie à la fin de la dictée. */
  function verrouillerSaisie(bloquer) {
    etat.verrouillee = bloquer;
    var zone = $("saisie");
    zone.readOnly = bloquer;
    zone.classList.toggle("verrouillee", bloquer);
    $("message-verrou").hidden = !bloquer;
    mettreAJourLecteur();
    enregistrerBrouillon();
    if (bloquer) $("btn-corriger").focus();
  }

  /* Étapes pour installer une voix française, selon l'appareil. */
  var GUIDES_VOIX = {
    android: [
      "Ouvre <b>Paramètres</b> → <b>Système</b> → <b>Langues et saisie</b> → <b>Synthèse vocale</b> " +
        "(Samsung : <b>Gestion globale</b> → <b>Synthèse vocale</b>). Astuce : tape « synthèse vocale » dans la recherche des Paramètres.",
      "Comme moteur, choisis <b>Services Google Speech</b> (ou « Synthèse vocale de Google »). S'il n'apparaît pas, " +
        "installe gratuitement l'application <b>Speech Services by Google</b> depuis le Play Store.",
      "Touche la roue dentée ⚙ à côté du moteur → <b>Installer des données vocales</b> → <b>Français (France)</b>, et télécharge une voix.",
      "Ferme complètement l'application Dictée, puis rouvre-la. Utilise de préférence <b>Chrome</b>."
    ],
    ios: [
      "Ouvre <b>Réglages</b> → <b>Accessibilité</b> → <b>Contenu énoncé</b> → <b>Voix</b>.",
      "Choisis <b>Français</b>, puis touche une voix pour la télécharger. Les voix « Améliorée » sont plus naturelles.",
      "Ferme l'application Dictée (balaye-la vers le haut), puis rouvre-la."
    ],
    windows: [
      "Ouvre <b>Paramètres</b> → <b>Heure et langue</b> → <b>Voix</b>.",
      "Touche <b>Ajouter des voix</b>, choisis <b>Français (France)</b> et installe-la.",
      "Ferme puis rouvre le navigateur. Avec <b>Edge</b>, des voix françaises très naturelles sont déjà disponibles."
    ],
    mac: [
      "Ouvre <b>Réglages Système</b> → <b>Accessibilité</b> → <b>Contenu énoncé</b>.",
      "À côté de <b>Voix du système</b>, ouvre <b>Gérer les voix</b>, puis coche et télécharge une voix française.",
      "Ferme puis rouvre le navigateur."
    ]
  };

  /** Type d'appareil, pour afficher les bonnes étapes. */
  function appareil() {
    var ua = navigator.userAgent || "";
    if (/iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
    if (/Android/i.test(ua)) return "android";
    if (/Macintosh/.test(ua)) return "mac";
    return "windows";
  }

  /** Affiche les étapes du guide pour l'appareil choisi. */
  function afficherGuideVoix(type) {
    $("guide-voix-etapes").innerHTML = GUIDES_VOIX[type].map(function (e) { return "<li>" + e + "</li>"; }).join("");
    document.querySelectorAll(".guide-appareils [data-appareil]").forEach(function (b) {
      b.classList.toggle("actif", b.dataset.appareil === type);
      b.setAttribute("aria-pressed", b.dataset.appareil === type ? "true" : "false");
    });
  }

  /** Affiche un avertissement si aucune voix française n'est disponible. */
  function verifierVoix() {
    var alerte = $("alerte-voix"), texte = $("alerte-voix-texte");
    if (!D.voix.disponible()) {
      texte.textContent = "Ton navigateur ne permet pas la lecture vocale. Essaie avec une version récente de Chrome, Edge, Firefox ou Safari.";
      $("guide-voix").hidden = true;
      alerte.hidden = false;
    } else if (!D.voix.listeVoix().length) {
      texte.textContent = "Aucune voix française n'a été trouvée sur cet appareil : la lecture risque d'avoir un accent étranger. " +
        "Tu peux en installer une gratuitement, en deux minutes, ou enregistrer ta propre voix (🎙 plus bas).";
      if ($("guide-voix").hidden) afficherGuideVoix(appareil());
      $("guide-voix").hidden = false;
      alerte.hidden = false;
    } else {
      alerte.hidden = true;
    }
    remplirChoixVoix();
  }

  /** Bouton « J'ai installé la voix » : on relit la liste des voix. */
  function reverifierVoix() {
    D.voix.recharger();
    verifierVoix();
    $("guide-voix-resultat").textContent = D.voix.listeVoix().length ? "" :
      "Toujours aucune voix française. Ferme complètement l'application (ou le navigateur), puis rouvre-la.";
    if (D.voix.listeVoix().length) $("etat-lecture").textContent = "✅ Voix française trouvée !";
  }

  /* =====================================================================
   * Étape 2 : saisie (brouillon enregistré automatiquement)
   * ===================================================================== */
  var minuterieBrouillon = null;

  function enregistrerBrouillon() {
    if (!etat.dictee) return;
    ecrire(CLE_BROUILLON, { dictee: etat.dictee, index: etat.index, saisie: $("saisie").value,
      verrouillee: !!etat.verrouillee });
  }

  /** Enregistre le brouillon peu après la dernière frappe (évite d'écrire à chaque touche). */
  function brouillonDiffere() {
    clearTimeout(minuterieBrouillon);
    minuterieBrouillon = setTimeout(enregistrerBrouillon, 400);
  }

  function supprimerBrouillon() {
    localStorage.removeItem(CLE_BROUILLON);
    afficherReprise();
  }

  /** Raccourcis clavier dans la zone de saisie. */
  function raccourcis(e) {
    if (etat.verrouillee) return; // dictée terminée : plus de lecture
    if (e.key === "Escape") {
      e.preventDefault();
      lirePhrase();
    } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      if (!etat.dejaLue) lirePhrase(); else phraseSuivante();
    }
  }

  /* =====================================================================
   * Étape 3 : correction
   * ===================================================================== */

  /** Faut-il une espace avant ce jeton ? (pas avant , . … ) ni après ( ) */
  function espaceAvant(jeton, precedent) {
    if (precedent === null) return "";
    if (/^[,.…)]$/.test(jeton)) return "";
    if (precedent === "(") return "";
    return " ";
  }

  /** Construit le HTML du texte corrigé, coloré mot par mot. */
  function htmlCorrection(elements) {
    var L = D.correction.LIBELLES;
    var html = "", precedent = null, numero = 0;
    elements.forEach(function (el) {
      var jeton = el.attendu || el.saisi;
      html += espaceAvant(jeton, precedent);
      precedent = jeton;
      var titre = el.fautes.map(function (f) { return L[f]; }).join(" + ");
      // Chaque faute est numérotée : un appui dessus montre son explication
      var lien = ' data-faute="' + (el.type === "juste" || el.type === "variante" ? "" : ++numero) + '"';
      if (el.type === "juste") {
        html += '<span class="ok">' + echapper(el.attendu) + "</span>";
      } else if (el.type === "variante") {
        html += '<span class="variante" title="Variante acceptée (réforme de 1990) – orthographe traditionnelle : ' +
          echapper(el.attendu) + '">' + echapper(el.saisi) + "</span>";
      } else if (el.type === "faute") {
        html += '<span' + lien + ' title="' + echapper(titre) + '"><span class="faute">' + echapper(el.saisi) +
          '</span><span class="corr">' + echapper(el.attendu) + "</span></span>";
      } else if (el.type === "oubli") {
        html += '<span class="oubli"' + lien + ' title="' + echapper(titre) + '">' + echapper(el.attendu) + "</span>";
      } else {
        html += '<span class="ajout"' + lien + ' title="' + echapper(titre) + '">' + echapper(el.saisi) + "</span>";
      }
    });
    return html;
  }

  /* =====================================================================
   * Voix de l'enseignant enregistrée phrase par phrase
   * ===================================================================== */
  var enr = { index: 0 };

  /** Clé des enregistrements : l'empreinte du texte (le même texte retrouve ses sons). */
  function cleSons() {
    return "t:" + D.partage.empreinte(etat.dictee.texte);
  }

  function chargerSons() {
    etat.sons = {};
    enr.index = 0;
    var revision = etat.dictee.niveau === "revision";
    // La révision change de mots à chaque fois : pas d'enregistrement possible
    $("enregistreur").hidden = revision || !D.enregistrement.disponible();
    $("btn-ouvrir-enregistreur").hidden = $("enregistreur").hidden;
    $("enregistreur").open = false;
    majEnregistreur();
    if (revision) return;
    var cle = cleSons(), dictee = etat.dictee;
    D.enregistrement.charger(cle).then(function (sons) {
      if (etat.dictee !== dictee) return; // l'utilisateur a changé de dictée entre-temps
      etat.sons = sons;
      majEnregistreur();
    });
  }

  /** Met à jour le panneau d'enregistrement. */
  function majEnregistreur() {
    var n = etat.phrases.length, faits = Object.keys(etat.sons).length;
    var enCours = D.enregistrement.enregistre();
    $("enr-indicateur").textContent = (etat.dictee && etat.dictee.mots ? "Mot " : "Phrase ") + (enr.index + 1) + " / " + n +
      (etat.sons[enr.index] ? " · ✔ enregistrée" : "");
    $("enr-texte").textContent = etat.phrases[enr.index] || "";
    $("enr-liste").innerHTML = etat.phrases.map(function (p, i) {
      return '<li><button type="button" data-i="' + i + '" class="' + (etat.sons[i] ? "fait" : "") +
        (i === enr.index ? " actuel" : "") + '" aria-label="' + (i + 1) + (etat.sons[i] ? " (enregistrée)" : "") + '">' +
        (i + 1) + "</button></li>";
    }).join("");
    $("btn-enr").textContent = enCours ? "■ Arrêter" : (etat.sons[enr.index] ? "● Refaire" : "● Enregistrer");
    $("btn-enr").classList.toggle("en-cours", enCours);
    $("btn-enr-ecouter").disabled = enCours || !etat.sons[enr.index];
    $("btn-enr-precedente").disabled = enCours || enr.index === 0;
    $("btn-enr-suivante").disabled = enCours || enr.index >= n - 1;
    $("enr-compte").textContent = faits + " / " + n + " " + (etat.dictee && etat.dictee.mots ? "mots" : "phrases") +
      " enregistrée" + (etat.dictee && etat.dictee.mots ? "s" : "s");
    $("opt-ma-voix").parentNode.hidden = !faits;
    $("btn-enr-supprimer").hidden = !faits;
  }

  /** Bouton ● Enregistrer / ■ Arrêter. */
  function basculerEnregistrement() {
    var etatEnr = $("enr-etat");
    if (D.enregistrement.enregistre()) {
      var index = enr.index, cle = cleSons(), dictee = etat.dictee;
      D.enregistrement.arreterEnregistrement().then(function (blob) {
        if (!blob) { etatEnr.textContent = "Aucun son reçu du micro. Réessaie."; majEnregistreur(); return null; }
        return D.enregistrement.sauver(cle, index, blob).then(function (sons) {
          if (etat.dictee !== dictee) return;
          etat.sons = sons;
          etatEnr.textContent = "✔ Phrase " + (index + 1) + " enregistrée.";
          // On passe à la phrase suivante pas encore enregistrée
          if (enr.index === index && index < etat.phrases.length - 1) enr.index++;
          majEnregistreur();
        });
      }).catch(function () {
        etatEnr.textContent = "Impossible d'enregistrer le son sur cet appareil (mémoire pleine ou navigation privée ?).";
        majEnregistreur();
      });
      return;
    }
    arreterTout();
    etatEnr.textContent = "Autorise le micro si le navigateur le demande…";
    D.enregistrement.demarrer().then(function () {
      etatEnr.textContent = "🔴 Enregistrement… Lis la phrase, puis touche « Arrêter ».";
      majEnregistreur();
    }, function () {
      etatEnr.textContent = "Le micro n'est pas accessible. Autorise-le dans les réglages du navigateur " +
        "(il faut ouvrir l'application depuis son adresse en ligne, pas depuis un fichier).";
      majEnregistreur();
    });
  }

  function ecouterEnregistrement() {
    var son = etat.sons[enr.index];
    if (!son) return;
    arreterTout();
    D.enregistrement.jouer(son, 1, {});
  }

  function changerPhraseEnregistreur(i) {
    if (D.enregistrement.enregistre() || i < 0 || i >= etat.phrases.length) return;
    enr.index = i;
    $("enr-etat").textContent = "";
    majEnregistreur();
  }

  function supprimerEnregistrements() {
    if (!confirm("Supprimer tous tes enregistrements pour ce texte ?")) return;
    arreterTout();
    D.enregistrement.supprimer(cleSons()).then(function () {
      etat.sons = {};
      enr.index = 0;
      $("enr-etat").textContent = "Enregistrements supprimés.";
      majEnregistreur();
    });
  }

  /* =====================================================================
   * Partage : lien de dictée, résultat, impression
   * ===================================================================== */

  /** Crée le lien de la dictée personnelle (pour le groupe WhatsApp de la classe). */
  function creerLien() {
    var texte = D.decoupage.nettoyerEspaces($("perso-texte").value);
    var erreur = $("perso-erreur");
    if (texte.split(" ").length < 3) {
      erreur.textContent = "Écris d'abord le texte de la dictée (au moins quelques mots).";
      erreur.hidden = false;
      return;
    }
    erreur.hidden = true;
    var titre = $("perso-titre").value.trim() || "Dictée de la classe";
    var lien = D.partage.lienDictee(titre, texte);
    $("lien-texte").value = lien;
    $("btn-lien-whatsapp").href = D.partage.lienWhatsApp("📝 Dictée : « " + titre + " »\nOuvre ce lien pour faire la dictée :\n" + lien);
    $("btn-lien-partager").hidden = !navigator.share;
    $("lien-message").textContent = "";
    $("qr-code").hidden = true;
    $("btn-lien-qr").textContent = "Afficher le QR code";
    $("lien-partage").hidden = false;
  }

  function basculerQr() {
    var zone = $("qr-code");
    if (!zone.hidden) { zone.hidden = true; $("btn-lien-qr").textContent = "Afficher le QR code"; return; }
    var svg = D.qrcode.svg($("lien-texte").value, "QR code de la dictée");
    if (!svg) {
      $("lien-message").textContent = "Le texte est trop long pour un QR code : envoie plutôt le lien.";
      return;
    }
    zone.innerHTML = svg + '<p class="aide">Les élèves le scannent avec l\'appareil photo de leur téléphone.</p>';
    zone.hidden = false;
    $("btn-lien-qr").textContent = "Cacher le QR code";
  }

  /** Ouvre la dictée contenue dans l'adresse (#d=…), si elle en contient une. */
  function ouvrirLien() {
    var d = D.partage.lireLien(window.location.hash);
    if (!d) return false;
    // On retire la dictée de l'adresse : recharger la page ne la relance pas (le brouillon s'en charge)
    if (window.history && history.replaceState) history.replaceState(null, "", location.pathname + location.search);
    afficherOnglet("dictee");
    commencer({ id: "partage", niveau: "perso", titre: d.titre || "Dictée de la classe", texte: d.texte });
    return true;
  }

  /** Message de résultat avec le nom de l'élève. */
  function messageResultat() {
    return D.partage.messageNote(etat.resultat, $("nom-eleve").value);
  }

  function majPartageNote() {
    if (!etat.resultat) return;
    $("btn-note-whatsapp").href = D.partage.lienWhatsApp(messageResultat());
    $("btn-note-partager").hidden = !navigator.share;
  }

  function partagerNative(texte, message) {
    navigator.share({ text: texte }).catch(function () { /* partage annulé */ });
    message.textContent = "";
  }

  function copierAvecMessage(texte, message, ok) {
    D.partage.copier(texte).then(function (reussi) {
      message.textContent = reussi ? ok : "La copie n'a pas marché : sélectionne le texte et copie-le à la main.";
    });
  }

  /** Prépare la page à l'impression : en-tête (nom, date) et détails ouverts. */
  function preparerImpression() {
    if ($("ecran-correction").hidden || !etat.resultat) return;
    var nom = $("nom-eleve").value.trim();
    $("impression-entete").innerHTML = "<p><b>Nom :</b> " + (nom ? echapper(nom) : "…………………………………") +
      "</p><p><b>Date :</b> " + new Date().toLocaleDateString("fr-FR") + "</p>";
    document.querySelectorAll("#ecran-correction details").forEach(function (d) {
      d.dataset.ouvertAvant = d.open ? "1" : "";
      d.open = true;
    });
  }
  function apresImpression() {
    document.querySelectorAll("#ecran-correction details").forEach(function (d) {
      if (d.dataset.ouvertAvant !== undefined) d.open = d.dataset.ouvertAvant === "1";
    });
  }

  /** Liste « Comprendre mes fautes » : une explication par faute, dans l'ordre du texte. */
  function afficherExplications(elements) {
    var items = [];
    elements.forEach(function (el) {
      var x = D.explications.expliquer(el);
      if (!x) return;
      var mots = el.type === "oubli" ? '<span class="oubli">' + echapper(el.attendu) + "</span>"
        : el.type === "ajout" ? '<span class="ajout">' + echapper(el.saisi) + "</span>"
        : '<span class="faute">' + echapper(el.saisi) + '</span> → <span class="corr">' + echapper(el.attendu) + "</span>";
      items.push('<li id="explication-' + (items.length + 1) + '"><div class="explication-mots">' + mots +
        ' <small>' + echapper(x.titre) + "</small></div><p>" + echapper(x.texte) + "</p></li>");
    });
    $("explications").hidden = !items.length;
    $("explications-liste").innerHTML = items.join("");
    $("explications-nombre").textContent = items.length;
  }

  /** Appui sur une faute du texte corrigé : on ouvre et on montre son explication. */
  function montrerExplication(e) {
    var cible = e.target.closest("[data-faute]");
    if (!cible || !cible.dataset.faute) return;
    var item = $("explication-" + cible.dataset.faute);
    if (!item) return;
    $("explications").open = true;
    item.scrollIntoView({ behavior: "smooth", block: "center" });
    item.classList.remove("surligne");
    void item.offsetWidth; // relance l'animation
    item.classList.add("surligne");
  }

  function corrigerDictee() {
    if (!etat.dictee) return;
    var saisie = $("saisie").value;
    if (!saisie.trim() && !confirm("Tu n'as rien écrit. Corriger quand même ?")) return;
    arreterTout();

    var bareme = lire(CLE_BAREME, D.correction.BAREME_DEFAUT);
    var r = D.correction.corriger(etat.dictee.texte, saisie, bareme, {
      reforme1990: localStorage.getItem(CLE_ORTHOGRAPHE) === "1990",
      // Mots isolés : pas de majuscule attendue
      ignorerMajuscules: !!etat.dictee.mots
    });

    // Note précédente sur ce même texte (avant d'enregistrer celle-ci)
    var precedente;
    D.historique.lister().forEach(function (h) { if (h.titre === etat.dictee.titre) precedente = h.note; });

    // Note colorée selon le résultat
    var bloc = $("note-bloc");
    bloc.className = "note " + (r.note >= 15 ? "bonne" : r.note >= 10 ? "moyenne" : "faible");

    // Résumé des fautes par catégorie
    var lignes = Object.keys(r.compte).filter(function (k) { return r.compte[k] > 0; }).map(function (k) {
      var points = r.compte[k] * (Number(bareme[k]) || 0);
      return "<li>" + D.correction.LIBELLES[k] + " : <b>" + r.compte[k] + "</b> (−" + nombre(points) + " pt)</li>";
    });
    $("resume-fautes").innerHTML = lignes.length
      ? "<li><b>" + r.nbFautes + "</b> faute" + (r.nbFautes > 1 ? "s" : "") + " au total</li>" + lignes.join("")
      : "<li>🎉 Aucune faute, bravo !</li>";
    if (r.nbVariantes) {
      $("resume-fautes").innerHTML += "<li>Variante" + (r.nbVariantes > 1 ? "s" : "") +
        " de la réforme de 1990 acceptée" + (r.nbVariantes > 1 ? "s" : "") + " : <b>" + r.nbVariantes + "</b> (0 pt)</li>";
    }

    $("correction-titre").textContent = "Correction – " + etat.dictee.titre;
    $("texte-corrige").innerHTML = htmlCorrection(r.elements);
    afficherExplications(r.elements);
    var messageCarnet = majCarnet(r.elements);
    $("message-carnet").innerHTML = messageCarnet;
    $("message-carnet").hidden = !messageCarnet;
    $("texte-original").textContent = D.decoupage.nettoyerEspaces(etat.dictee.texte);

    // Étape 4 : enregistrement dans l'historique
    var liste = D.historique.ajouter({
      titre: etat.dictee.titre, niveau: etat.dictee.niveau,
      note: r.note, nbFautes: r.nbFautes, compte: r.compte,
      duJour: etat.dictee.duJour === D.motivation.cleJour()
    });
    supprimerBrouillon();
    etat.resultat = { titre: etat.dictee.titre, niveau: etat.dictee.niveau, note: r.note,
      nbFautes: r.nbFautes, compte: r.compte };
    majPartageNote();
    $("note-message").textContent = "";

    // Encouragements, comparaison avec la fois précédente et nouveaux badges
    $("message-note").textContent = D.motivation.message(r.note);
    var comp = D.motivation.comparaison(r.note, precedente);
    $("comparaison").hidden = !comp;
    if (comp) {
      $("comparaison").textContent = comp.texte;
      $("comparaison").className = "comparaison " + (comp.ecart > 0 ? "hausse" : comp.ecart < 0 ? "baisse" : "");
    }
    var nouveaux = D.motivation.verifierBadges(liste, D.carnet.maitrises());
    afficherNouveauxBadges(nouveaux);

    afficherEcran("correction");
    animerNote(r.note, r.note >= 20 || (comp && comp.ecart > 0) || nouveaux.length > 0);
  }

  /** Préférence « réduire les animations » du système. */
  function sansAnimation() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  /** La note monte de 0 jusqu'au résultat, l'anneau se remplit ; fête si bon résultat. */
  function animerNote(note, fete) {
    var bloc = $("note-bloc"), valeur = $("note-valeur");
    var poser = function (n) {
      valeur.textContent = nombre(Math.round(n * 2) / 2);
      bloc.style.setProperty("--pct", (n / 20) * 100);
    };
    if (sansAnimation()) { poser(note); valeur.textContent = nombre(note); return; }
    var debut = null, duree = 900;
    function etape(t) {
      if (debut === null) debut = t;
      var p = Math.min(1, (t - debut) / duree);
      var ease = 1 - Math.pow(1 - p, 3);
      if (p < 1) { poser(note * ease); requestAnimationFrame(etape); }
      else {
        poser(note);
        valeur.textContent = nombre(note); // valeur exacte (ex. 13,75)
        if (fete) feter();
      }
    }
    poser(0);
    requestAnimationFrame(etape);
  }

  /** Petite pluie de confettis autour de la note. */
  function feter() {
    var zone = document.querySelector("#ecran-correction .resultat");
    var couleurs = ["#2043a1", "#1d8a50", "#e2a400", "#c2410c", "#7a3fb0", "#e84a5f"];
    var bloc = $("note-bloc");
    var x = bloc.offsetLeft + bloc.offsetWidth / 2, y = bloc.offsetTop + bloc.offsetHeight / 2;
    for (var i = 0; i < 28; i++) {
      var c = document.createElement("span");
      c.className = "confetti";
      var angle = (i / 28) * Math.PI * 2 + Math.random() * 0.4;
      var distance = 70 + Math.random() * 70;
      c.style.left = x + "px";
      c.style.top = y + "px";
      c.style.background = couleurs[i % couleurs.length];
      c.style.setProperty("--dx", Math.cos(angle) * distance + "px");
      c.style.setProperty("--dy", Math.sin(angle) * distance + "px");
      c.style.setProperty("--r", (Math.random() * 720 - 360) + "deg");
      zone.appendChild(c);
      setTimeout(function (el) { el.remove(); }, 1400, c);
    }
    bloc.classList.remove("rebond");
    void bloc.offsetWidth;
    bloc.classList.add("rebond");
  }

  /** Carte « Nouveau badge ! » sur l'écran de correction. */
  function afficherNouveauxBadges(nouveaux) {
    var carte = $("nouveaux-badges");
    carte.hidden = !nouveaux.length;
    carte.innerHTML = nouveaux.length ? "<h3>🏅 Nouveau" + (nouveaux.length > 1 ? "x badges" : " badge") + " !</h3><ul>" +
      nouveaux.map(function (b) {
        return '<li><span class="badge-icone">' + b.icone + "</span><span><b>" + echapper(b.nom) + "</b><br><small>" +
          echapper(b.but) + "</small></span></li>";
      }).join("") + "</ul>" : "";
  }

  /** Grille de tous les badges dans l'onglet Progression. */
  function afficherBadges() {
    var gagnes = D.motivation.badgesGagnes(), total = D.motivation.BADGES.length;
    var n = D.motivation.BADGES.filter(function (b) { return gagnes[b.id]; }).length;
    $("badges-nombre").textContent = n + " / " + total;
    $("badges").innerHTML = D.motivation.BADGES.map(function (b) {
      var g = gagnes[b.id];
      return '<li class="' + (g ? "gagne" : "verrouille") + '" title="' + echapper(b.but) + '">' +
        '<span class="badge-icone" aria-hidden="true">' + (g ? b.icone : "🔒") + "</span><b>" + echapper(b.nom) +
        "</b><small>" + (g ? "Gagné le " + new Date(g).toLocaleDateString("fr-FR") : echapper(b.but)) + "</small></li>";
    }).join("");
  }

  /* =====================================================================
   * Étape 4 : historique
   * ===================================================================== */
  function afficherHistorique() {
    var liste = D.historique.lister();
    var s = D.historique.statistiques(liste);
    var stats = $("stats");
    if (s) {
      var evo = s.evolution === null ? "—" :
        (s.evolution >= 0 ? "+" : "−") + nombre(Math.abs(s.evolution));
      stats.innerHTML =
        '<div class="stat"><b>' + s.nombre + "</b><span>dictée" + (s.nombre > 1 ? "s" : "") + "</span></div>" +
        '<div class="stat"><b>' + nombre(s.moyenne) + "</b><span>moyenne / 20</span></div>" +
        '<div class="stat"><b>' + nombre(s.meilleure) + "</b><span>meilleure note</span></div>" +
        '<div class="stat" title="Moyenne des 5 derniers essais comparée aux 5 précédents"><b>' + evo +
        "</b><span>progression récente</span></div>" +
        '<div class="stat"><b>🔥 ' + D.motivation.serie(liste).jours + "</b><span>jours d'affilée (record : " +
        D.motivation.serieMax(liste) + ")</span></div>";
    } else {
      stats.innerHTML = "";
    }
    D.historique.dessinerGraphique($("graphique"), liste);

    // Tableau : les plus récents en premier
    $("historique-lignes").innerHTML = liste.slice().reverse().slice(0, 50).map(function (r) {
      var d = new Date(r.date);
      return "<tr><td>" + d.toLocaleDateString("fr-FR") + " " +
        d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) + "</td><td>" +
        echapper(r.titre) + "</td><td><b>" + nombre(r.note) + "</b>/20</td><td>" + r.nbFautes + "</td></tr>";
    }).join("");
    $("historique-vide").hidden = liste.length > 0;
    $("historique-plein").hidden = liste.length === 0;
    $("btn-effacer-historique").hidden = liste.length === 0;
    afficherBadges();
  }

  /* =====================================================================
   * Réglages : barème et voix
   * ===================================================================== */
  function afficherBareme() {
    var bareme = lire(CLE_BAREME, D.correction.BAREME_DEFAUT);
    var conteneur = $("bareme");
    conteneur.innerHTML = "";
    Object.keys(D.correction.BAREME_DEFAUT).forEach(function (cle) {
      var label = document.createElement("label");
      label.htmlFor = "bareme-" + cle;
      label.textContent = D.correction.LIBELLES[cle];
      var champ = document.createElement("input");
      champ.type = "number"; champ.id = "bareme-" + cle;
      champ.min = "0"; champ.max = "20"; champ.step = "0.25";
      champ.value = bareme[cle] !== undefined ? bareme[cle] : D.correction.BAREME_DEFAUT[cle];
      champ.addEventListener("change", enregistrerBareme);
      conteneur.appendChild(label);
      conteneur.appendChild(champ);
    });
  }

  function enregistrerBareme() {
    var bareme = {};
    Object.keys(D.correction.BAREME_DEFAUT).forEach(function (cle) {
      var v = parseFloat(String($("bareme-" + cle).value).replace(",", "."));
      bareme[cle] = isNaN(v) || v < 0 ? 0 : v;
    });
    ecrire(CLE_BAREME, bareme);
  }

  /* Réglages du rythme de la dictée automatique */
  var LIBELLES_RYTHME = {
    secondesParMot: "Secondes par mot (temps d'écriture)",
    dureeMinimale: "Durée minimale d'une phrase (s)",
    pauseRepetition: "Silence entre deux lectures (s)",
    pausePhrase: "Pause avant la phrase suivante (s)"
  };

  function afficherRythme() {
    var r = rythme();
    var conteneur = $("rythme");
    conteneur.innerHTML = "";
    Object.keys(LIBELLES_RYTHME).forEach(function (cle) {
      var label = document.createElement("label");
      label.htmlFor = "rythme-" + cle;
      label.textContent = LIBELLES_RYTHME[cle];
      var champ = document.createElement("input");
      champ.type = "number"; champ.id = "rythme-" + cle;
      champ.min = "0"; champ.max = "120"; champ.step = "0.5";
      champ.value = r[cle];
      champ.addEventListener("change", enregistrerRythme);
      conteneur.appendChild(label);
      conteneur.appendChild(champ);
    });
    afficherExempleRythme();
  }

  function enregistrerRythme() {
    var r = {};
    Object.keys(LIBELLES_RYTHME).forEach(function (cle) {
      var v = parseFloat(String($("rythme-" + cle).value).replace(",", "."));
      r[cle] = isNaN(v) || v < 0 ? D.decoupage.RYTHME_DEFAUT[cle] : v;
    });
    ecrire(CLE_RYTHME, r);
    afficherExempleRythme();
  }

  /** Exemple concret pour comprendre l'effet des réglages. */
  function afficherExempleRythme() {
    var r = rythme();
    var court = D.decoupage.dureeRepetition("Il est gris et blanc.", r);
    var long = D.decoupage.dureeRepetition("un deux trois quatre cinq six sept huit neuf dix onze douze quinze", r);
    $("rythme-exemple").textContent = "Exemple : une phrase de 5 mots est répétée pendant " + nombre(court) +
      " s, une phrase de 13 mots pendant " + nombre(long) + " s.";
  }

  /* =====================================================================
   * Choix de la voix et voix personnalisées
   * ===================================================================== */
  var editeur = { idPerso: null, initialise: false }; // voix personnalisée en cours d'édition

  /** Remplit les deux listes de voix (Réglages et lecteur) avec le même contenu. */
  function remplirChoixVoix() {
    var profils = D.voix.listeProfils(), actuel = D.voix.choixActuel();
    function options(type) {
      return profils.filter(function (p) { return p.type === type; }).map(function (p) {
        return '<option value="' + echapper(p.id) + '"' + (p.id === actuel ? " selected" : "") + ">" +
          echapper(p.nom) + "</option>";
      }).join("");
    }
    var html = profils.length
      ? '<optgroup label="Voix de l\'appareil">' + options("systeme") + "</optgroup>" +
        (D.voix.lirePerso().length ? '<optgroup label="Mes voix">' + options("perso") + "</optgroup>" : "")
      : "<option>Aucune voix française disponible</option>";
    document.querySelectorAll(".choix-voix").forEach(function (s) {
      s.innerHTML = html;
      s.disabled = !profils.length;
    });

    // Avertissement si la voix de départ d'une voix personnalisée manque sur cet appareil
    var p = D.voix.profil(actuel);
    $("voix-info").textContent = p && p.voixManquante
      ? "La voix de départ de « " + p.nom + " » n'existe pas sur cet appareil : une autre voix française la remplace."
      : (p && p.type === "perso" ? "Voix personnalisée." : "");

    remplirVoixDeBase();
    if (!editeur.initialise) {
      editeur.initialise = true;
      chargerEditeur(actuel);
    }
  }

  /** Liste « Voix de départ » de l'éditeur (en gardant la sélection en cours). */
  function remplirVoixDeBase() {
    var select = $("perso-base"), garde = select.value;
    var voix = D.voix.listeVoix();
    select.innerHTML = voix.length
      ? voix.map(function (v) {
          return '<option value="' + echapper(v.voiceURI) + '">' + echapper(v.name + " (" + v.lang + ")") + "</option>";
        }).join("")
      : '<option value="">Voix par défaut du navigateur</option>';
    if (garde && voix.some(function (v) { return v.voiceURI === garde; })) select.value = garde;
  }

  /** Prépare les curseurs (limites, pas) une fois pour toutes. */
  function preparerCurseurs() {
    ["hauteur", "debit", "volume"].forEach(function (cle) {
      var c = $("perso-" + cle), l = D.voix.LIMITES[cle];
      c.min = l.min; c.max = l.max; c.step = l.pas;
      c.addEventListener("input", afficherValeursCurseurs);
    });
  }

  /** Affiche la valeur de chaque curseur à côté de son nom. */
  function afficherValeursCurseurs() {
    $("val-hauteur").textContent = nombre($("perso-hauteur").value);
    $("val-debit").textContent = "× " + nombre($("perso-debit").value);
    $("val-volume").textContent = Math.round($("perso-volume").value * 100) + " %";
  }

  /**
   * Charge une voix dans l'éditeur :
   * - une voix personnalisée → on la modifie ;
   * - une voix de l'appareil (ou rien) → nouvelle voix qui part de celle-ci.
   */
  function chargerEditeur(id) {
    var p = D.voix.profil(id);
    var perso = p && p.type === "perso";
    editeur.idPerso = perso ? p.idPerso : null;
    var reglages = perso ? p : D.voix.REGLAGES_NEUTRES;
    $("perso-nom").value = perso ? p.nom : "";
    var base = perso ? p.voiceURI : (p && p.voix ? p.voix.voiceURI : "");
    if (base && D.voix.voixSysteme(base)) $("perso-base").value = base;
    $("perso-hauteur").value = reglages.hauteur;
    $("perso-debit").value = reglages.debit;
    $("perso-volume").value = reglages.volume;
    $("editeur-titre").textContent = perso ? "Modifier « " + p.nom + " »" : "Créer ma voix";
    $("btn-perso-supprimer").hidden = !perso;
    $("perso-message").textContent = "";
    afficherValeursCurseurs();
  }

  /** Réglages actuellement affichés dans l'éditeur. */
  function lireEditeur() {
    return {
      id: editeur.idPerso,
      nom: $("perso-nom").value,
      voiceURI: $("perso-base").value,
      hauteur: parseFloat($("perso-hauteur").value),
      debit: parseFloat($("perso-debit").value),
      volume: parseFloat($("perso-volume").value)
    };
  }

  /** Écoute la voix en cours de réglage, sans l'enregistrer. */
  function ecouterEditeur() {
    var r = lireEditeur();
    var profil = Object.assign({}, r, { voix: D.voix.voixSysteme(r.voiceURI) || D.voix.listeVoix()[0] || null });
    var phrase = $("perso-phrase").value.trim() || "Bonjour, voici ma voix.";
    D.voix.parler(phrase, vitesse(), null, profil);
  }

  function enregistrerEditeur() {
    var r = lireEditeur();
    if (!r.nom.trim()) {
      $("perso-message").textContent = "Donne un nom à ta voix pour l'enregistrer.";
      $("perso-nom").focus();
      return;
    }
    var id = D.voix.enregistrerPerso(r);
    D.voix.choisir(id);
    remplirChoixVoix();
    chargerEditeur(id);
    $("perso-message").textContent = "✔ « " + r.nom.trim() + " » est enregistrée et sera utilisée pour les dictées.";
  }

  function supprimerEditeur() {
    if (!editeur.idPerso) return;
    var nom = $("perso-nom").value;
    if (!confirm("Supprimer la voix « " + nom + " » ?")) return;
    D.voix.supprimerPerso(editeur.idPerso);
    remplirChoixVoix();
    chargerEditeur(D.voix.choixActuel());
    $("perso-message").textContent = "Voix « " + nom + " » supprimée.";
  }

  /** Changement de voix depuis l'une des deux listes. */
  function changerVoix(e) {
    D.voix.choisir(e.target.value);
    remplirChoixVoix();
    chargerEditeur(e.target.value);
  }

  /* ---------- Options mémorisées (vitesse, ponctuation) ---------- */
  function chargerOptions() {
    var o = lire(CLE_OPTIONS, {});
    if (o.vitesse) {
      var radio = document.querySelector('input[name="vitesse"][value="' + o.vitesse + '"]');
      if (radio) radio.checked = true;
    }
    if (typeof o.ponctuation === "boolean") $("opt-ponctuation").checked = o.ponctuation;
  }
  function enregistrerOptions() {
    ecrire(CLE_OPTIONS, {
      vitesse: document.querySelector('input[name="vitesse"]:checked').value,
      ponctuation: $("opt-ponctuation").checked
    });
  }

  /* =====================================================================
   * Démarrage : branchement des événements
   * ===================================================================== */
  function demarrer() {
    document.querySelectorAll(".onglet").forEach(function (b) {
      b.addEventListener("click", function () { afficherOnglet(b.dataset.onglet); });
    });

    // Choix du texte
    afficherBibliotheque();
    $("btn-perso").addEventListener("click", commencerTextePerso);
    $("btn-reprendre").addEventListener("click", function () {
      var b = lire(CLE_BROUILLON, null);
      if (b && b.dictee) commencer(b.dictee, b);
    });
    $("btn-oublier-brouillon").addEventListener("click", supprimerBrouillon);

    // Lecteur
    $("btn-auto").addEventListener("click", basculerAuto);
    $("btn-lire").addEventListener("click", lirePhrase);
    $("btn-relire").addEventListener("click", lirePhrase);
    $("btn-suivante").addEventListener("click", phraseSuivante);
    $("btn-precedente").addEventListener("click", phrasePrecedente);
    $("btn-lire-tout").addEventListener("click", lireTout);
    document.querySelectorAll('input[name="vitesse"]').forEach(function (r) {
      r.addEventListener("change", enregistrerOptions);
    });
    $("opt-ponctuation").addEventListener("change", enregistrerOptions);
    chargerOptions();

    // Saisie
    $("saisie").addEventListener("input", brouillonDiffere);
    $("saisie").addEventListener("keydown", raccourcis);
    // Clavier intégré (sans suggestions) à la place de celui du téléphone
    D.clavier.init($("saisie"), $("clavier"), $("aide-clavier"));
    document.querySelectorAll('input[name="clavier"]').forEach(function (r) {
      r.checked = r.value === D.clavier.mode();
      r.addEventListener("change", function () { if (r.checked) D.clavier.choisirMode(r.value); });
    });
    $("btn-quitter").addEventListener("click", function () {
      enregistrerBrouillon();
      arreterTout();
      afficherReprise();
      afficherEcran("choix");
    });

    // Correction
    $("btn-corriger").addEventListener("click", corrigerDictee);
    $("texte-corrige").addEventListener("click", montrerExplication);

    // Dictée du jour
    $("btn-du-jour").addEventListener("click", commencerDuJour);

    // Lien de partage d'une dictée personnelle
    $("btn-creer-lien").addEventListener("click", creerLien);
    $("btn-lien-copier").addEventListener("click", function () {
      copierAvecMessage($("lien-texte").value, $("lien-message"), "✔ Lien copié : colle-le dans le groupe de la classe.");
    });
    $("btn-lien-partager").addEventListener("click", function () {
      partagerNative($("lien-texte").value, $("lien-message"));
    });
    $("btn-lien-qr").addEventListener("click", basculerQr);
    $("lien-texte").addEventListener("focus", function () { this.select(); });
    window.addEventListener("hashchange", ouvrirLien);

    // Résultat : envoi et impression
    $("nom-eleve").value = lire("dictee.nom", "");
    $("nom-eleve").addEventListener("input", function () {
      ecrire("dictee.nom", $("nom-eleve").value);
      majPartageNote();
    });
    $("btn-note-copier").addEventListener("click", function () {
      copierAvecMessage(messageResultat(), $("note-message"), "✔ Message copié : colle-le où tu veux.");
    });
    $("btn-note-partager").addEventListener("click", function () { partagerNative(messageResultat(), $("note-message")); });
    $("btn-imprimer").addEventListener("click", function () { window.print(); });
    window.addEventListener("beforeprint", preparerImpression);
    window.addEventListener("afterprint", apresImpression);

    // Enregistrement de la voix de l'enseignant
    $("btn-ouvrir-enregistreur").addEventListener("click", function () {
      var panneau = $("enregistreur");
      panneau.open = true;
      panneau.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    $("btn-enr").addEventListener("click", basculerEnregistrement);
    $("btn-enr-ecouter").addEventListener("click", ecouterEnregistrement);
    $("btn-enr-precedente").addEventListener("click", function () { changerPhraseEnregistreur(enr.index - 1); });
    $("btn-enr-suivante").addEventListener("click", function () { changerPhraseEnregistreur(enr.index + 1); });
    $("enr-liste").addEventListener("click", function (e) {
      var b = e.target.closest("button[data-i]");
      if (b) changerPhraseEnregistreur(Number(b.dataset.i));
    });
    $("btn-enr-supprimer").addEventListener("click", supprimerEnregistrements);
    $("opt-ma-voix").checked = lire("dictee.maVoix", true);
    $("opt-ma-voix").addEventListener("change", function () { ecrire("dictee.maVoix", $("opt-ma-voix").checked); });

    // Guide d'installation d'une voix française
    document.querySelectorAll(".guide-appareils [data-appareil]").forEach(function (b) {
      b.addEventListener("click", function () { afficherGuideVoix(b.dataset.appareil); });
    });
    $("btn-reverifier-voix").addEventListener("click", reverifierVoix);

    // Carnet de mots à revoir
    $("btn-reviser").addEventListener("click", commencerRevision);
    $("btn-vider-carnet").addEventListener("click", function () {
      if (confirm("Vider le carnet de mots à revoir ?")) {
        D.carnet.effacer();
        afficherCarnet();
      }
    });
    $("btn-refaire").addEventListener("click", function () { commencer(etat.dictee); });
    $("btn-autre").addEventListener("click", function () { afficherReprise(); afficherEcran("choix"); });

    // Historique
    $("btn-effacer-historique").addEventListener("click", function () {
      if (confirm("Effacer tout l'historique ? Cette action est définitive. Les badges déjà gagnés sont conservés.")) {
        D.historique.effacer();
        afficherHistorique();
      }
    });

    // Réglages
    afficherBareme();
    $("btn-bareme-defaut").addEventListener("click", function () {
      localStorage.removeItem(CLE_BAREME);
      afficherBareme();
    });
    // Orthographe acceptée : traditionnelle seule ou aussi la réforme de 1990
    var ortho = localStorage.getItem(CLE_ORTHOGRAPHE) || "traditionnelle";
    document.querySelectorAll('input[name="orthographe"]').forEach(function (r) {
      r.checked = r.value === ortho;
      r.addEventListener("change", function () { localStorage.setItem(CLE_ORTHOGRAPHE, r.value); });
    });
    afficherRythme();
    $("btn-rythme-defaut").addEventListener("click", function () {
      localStorage.removeItem(CLE_RYTHME);
      afficherRythme();
    });
    document.querySelectorAll(".choix-voix").forEach(function (s) {
      s.addEventListener("change", changerVoix);
    });
    preparerCurseurs();
    $("btn-perso-ecouter").addEventListener("click", ecouterEditeur);
    $("btn-perso-enregistrer").addEventListener("click", enregistrerEditeur);
    $("btn-perso-nouvelle").addEventListener("click", function () {
      // Nouvelle voix : on part de la voix de l'appareil actuellement choisie
      var p = D.voix.profil(D.voix.choixActuel());
      chargerEditeur(p && p.voix ? "sys:" + p.voix.voiceURI : null);
      $("perso-nom").focus();
    });
    $("btn-perso-supprimer").addEventListener("click", supprimerEditeur);
    $("btn-tester-voix").addEventListener("click", function () {
      D.voix.parler("Bonjour ! Voici la voix qui lira tes dictées.", vitesse());
    });

    // Voix : la liste arrive parfois après le chargement de la page
    D.voix.init(verifierVoix);

    // Dictée reçue par un lien (#d=…)
    ouvrirLien();

    // Sauvegarde du brouillon si on ferme la page
    window.addEventListener("beforeunload", function () {
      if (!$("ecran-dictee").hidden) enregistrerBrouillon();
    });
  }

  demarrer();
})(window.Dictee);

