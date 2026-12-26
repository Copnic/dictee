/*
 * sw.js — « Service worker » : garde une copie des fichiers de l'application
 * pour qu'elle s'ouvre même sans connexion, une fois installée sur le téléphone.
 * Il ne fonctionne que si l'application est servie par un site (https://…),
 * pas en ouvrant index.html directement depuis le disque.
 *
 * Quand tu modifies un fichier de l'application, change le numéro de VERSION :
 * les téléphones téléchargeront alors la nouvelle version.
 */
var VERSION = "dictee-v9";

var FICHIERS = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/style.css",
  "js/textes.js",
  "js/explications.js",
  "js/carnet.js",
  "js/motivation.js",
  "js/partage.js",
  "js/qrcode.js",
  "js/enregistrement.js",
  "js/clavier.js",
  "js/decoupage.js",
  "js/voix.js",
  "js/reforme1990.js",
  "js/correction.js",
  "js/historique.js",
  "js/app.js",
  "images/logo-128.png",
  "images/classe-dictee.jpg",
  "images/historique-vide.svg",
  "images/niveau-debutant.svg",
  "images/niveau-intermediaire.svg",
  "images/niveau-avance.svg",
  "images/niveau-expert.svg",
  "images/niveau-mots.svg",
  "images/icones/favicon-48.png",
  "images/icones/icone-192.png",
  "images/icones/icone-512.png",
  "images/icones/icone-maskable-192.png",
  "images/icones/icone-maskable-512.png",
  "images/icones/apple-touch-icon.png"
];

// Installation : on met tous les fichiers en réserve.
self.addEventListener("install", function (evenement) {
  evenement.waitUntil(
    caches.open(VERSION).then(function (cache) { return cache.addAll(FICHIERS); })
      .then(function () { return self.skipWaiting(); })
  );
});

// Activation : on supprime les réserves des anciennes versions.
self.addEventListener("activate", function (evenement) {
  evenement.waitUntil(
    caches.keys().then(function (noms) {
      return Promise.all(noms.filter(function (nom) { return nom !== VERSION; })
        .map(function (nom) { return caches.delete(nom); }));
    }).then(function () { return self.clients.claim(); })
  );
});

// Chaque demande : d'abord le réseau (pour avoir la dernière version),
// et si on est hors ligne, la copie en réserve.
self.addEventListener("fetch", function (evenement) {
  if (evenement.request.method !== "GET") return;
  evenement.respondWith(
    fetch(evenement.request).then(function (reponse) {
      var copie = reponse.clone();
      if (reponse.ok && new URL(evenement.request.url).origin === location.origin) {
        caches.open(VERSION).then(function (cache) { cache.put(evenement.request, copie); });
      }
      return reponse;
    }).catch(function () {
      return caches.match(evenement.request, { ignoreSearch: true });
    })
  );
});
