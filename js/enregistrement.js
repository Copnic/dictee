/*
 * enregistrement.js — La voix de l'enseignant, enregistrée phrase par phrase.
 *
 *  - enregistrement au micro (MediaRecorder) ;
 *  - rangement des sons dans le navigateur (IndexedDB : le localStorage est trop petit) ;
 *  - lecture d'un son, à la vitesse choisie.
 * Les sons d'une dictée sont rangés sous une « clé » (empreinte du texte) :
 * { cle, phrases: { 0: Blob, 1: Blob, … } }.
 */
(function (D) {
  "use strict";

  var BASE = "dictee", MAGASIN = "voix-enregistrees";

  function disponible() {
    return !!(window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.indexedDB);
  }

  /* ---------------- Rangement (IndexedDB) ---------------- */
  var ouverture = null;
  function base() {
    if (!ouverture) {
      ouverture = new Promise(function (ok, erreur) {
        var req = indexedDB.open(BASE, 1);
        req.onupgradeneeded = function () { req.result.createObjectStore(MAGASIN, { keyPath: "cle" }); };
        req.onsuccess = function () { ok(req.result); };
        req.onerror = function () { ouverture = null; erreur(req.error); };
      });
    }
    return ouverture;
  }
  function transaction(mode, action) {
    return base().then(function (db) {
      return new Promise(function (ok, erreur) {
        var t = db.transaction(MAGASIN, mode), resultat;
        var req = action(t.objectStore(MAGASIN));
        if (req) req.onsuccess = function () { resultat = req.result; };
        t.oncomplete = function () { ok(resultat); };
        t.onerror = t.onabort = function () { erreur(t.error); };
      });
    });
  }

  /** Sons d'une dictée : { indexPhrase: Blob } ({} si aucun). */
  function charger(cle) {
    if (!window.indexedDB) return Promise.resolve({});
    return transaction("readonly", function (s) { return s.get(cle); })
      .then(function (r) { return (r && r.phrases) || {}; }, function () { return {}; });
  }

  /** Enregistre (ou remplace) le son d'une phrase. */
  function sauver(cle, index, blob) {
    return charger(cle).then(function (phrases) {
      phrases[index] = blob;
      return transaction("readwrite", function (s) { return s.put({ cle: cle, phrases: phrases, date: new Date().toISOString() }); })
        .then(function () { return phrases; });
    });
  }

  function supprimer(cle) {
    return transaction("readwrite", function (s) { return s.delete(cle); });
  }

  /* ---------------- Micro ---------------- */
  var enCours = null; // { recorder, flux, morceaux }

  /** Démarre l'enregistrement (le navigateur demande l'autorisation d'utiliser le micro). */
  function demarrer() {
    if (enCours) return Promise.resolve();
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      .then(function (flux) {
        var rec = new MediaRecorder(flux);
        var morceaux = [];
        rec.ondataavailable = function (e) { if (e.data && e.data.size) morceaux.push(e.data); };
        rec.start();
        enCours = { recorder: rec, flux: flux, morceaux: morceaux };
      });
  }

  /** Arrête l'enregistrement et renvoie le son (Blob). */
  function arreterEnregistrement() {
    if (!enCours) return Promise.resolve(null);
    var e = enCours;
    enCours = null;
    return new Promise(function (ok) {
      e.recorder.onstop = function () {
        e.flux.getTracks().forEach(function (p) { p.stop(); }); // libère le micro
        ok(e.morceaux.length ? new Blob(e.morceaux, { type: e.recorder.mimeType || e.morceaux[0].type }) : null);
      };
      e.recorder.stop();
    });
  }

  function enregistre() { return !!enCours; }

  /* ---------------- Lecture ---------------- */
  var audio = null, adresse = null, numero = 0;

  /** Joue un son ; rappels.fin est appelé à la fin (ou en cas d'erreur). */
  function jouer(blob, vitesse, rappels) {
    arreter();
    rappels = rappels || {};
    var mon = ++numero;
    adresse = URL.createObjectURL(blob);
    audio = new Audio(adresse);
    audio.playbackRate = vitesse || 1;
    if ("preservesPitch" in audio) audio.preservesPitch = true; // la voix ralentie ne devient pas grave
    var fini = false;
    function fin() {
      if (fini || mon !== numero) return;
      fini = true;
      if (rappels.fin) rappels.fin();
    }
    audio.onended = fin;
    audio.onerror = fin;
    audio.onplaying = function () { if (mon === numero && rappels.debut) rappels.debut(); };
    var p = audio.play();
    if (p && p.catch) p.catch(fin);
    return true;
  }

  /** Arrête le son en cours (sans appeler sa fin). */
  function arreter() {
    numero++;
    if (audio) { audio.pause(); audio.onended = audio.onerror = null; audio = null; }
    if (adresse) { URL.revokeObjectURL(adresse); adresse = null; }
  }

  D.enregistrement = {
    disponible: disponible,
    charger: charger,
    sauver: sauver,
    supprimer: supprimer,
    demarrer: demarrer,
    arreterEnregistrement: arreterEnregistrement,
    enregistre: enregistre,
    jouer: jouer,
    arreter: arreter
  };
})(window.Dictee = window.Dictee || {});
