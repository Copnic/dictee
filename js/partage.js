/*
 * partage.js — Partager sans serveur.
 *
 *  - Lien de dictée : le titre et le texte sont rangés DANS le lien, après le « # »
 *    (codés en base64 pour que l'élève ne puisse pas lire le texte dans l'adresse).
 *    Ce qui suit « # » n'est jamais envoyé à un serveur : la dictée reste privée.
 *  - Message de résultat : le texte prêt à envoyer sur WhatsApp (nom, dictée, note, fautes).
 */
(function (D) {
  "use strict";

  // Adresse publique de l'application (utilisée si on l'ouvre depuis l'ordinateur, en file://)
  var ADRESSE_EN_LIGNE = "https://copnic.github.io/dictee/";

  /** Adresse à mettre dans les liens partagés. */
  function adresseApp() {
    var l = window.location;
    var local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(l.hostname);
    if (/^https?:$/.test(l.protocol) && !local) return l.origin + l.pathname.replace(/index\.html$/, "");
    return ADRESSE_EN_LIGNE;
  }

  /* base64 « pour les adresses » (sans + / =), à partir de texte UTF-8 */
  function versBase64(texte) {
    return btoa(unescape(encodeURIComponent(texte))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function depuisBase64(code) {
    var b = code.replace(/-/g, "+").replace(/_/g, "/");
    while (b.length % 4) b += "=";
    return decodeURIComponent(escape(atob(b)));
  }

  /** Lien qui ouvre directement la dictée. */
  function lienDictee(titre, texte) {
    return adresseApp() + "#d=" + versBase64(JSON.stringify({ t: titre || "", x: texte }));
  }

  /**
   * Lit la dictée contenue dans la fin d'une adresse (« #d=… »).
   * @returns {{titre: string, texte: string}|null} null si le lien n'en contient pas ou est abîmé
   */
  function lireLien(hash) {
    var m = /^#?d=([A-Za-z0-9_-]+)/.exec(hash || "");
    if (!m) return null;
    try {
      var o = JSON.parse(depuisBase64(m[1]));
      if (!o || typeof o.x !== "string" || !o.x.trim()) return null;
      return { titre: String(o.t || "").slice(0, 80), texte: o.x.slice(0, 5000) };
    } catch (e) {
      return null;
    }
  }

  /** Empreinte courte d'un texte (pour reconnaître une dictée partagée ou ses enregistrements). */
  function empreinte(texte) {
    var h = 0x811c9dc5, s = D.decoupage ? D.decoupage.nettoyerEspaces(texte) : String(texte);
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(36);
  }

  function nombre(n) { return Number(n).toLocaleString("fr-FR", { maximumFractionDigits: 2 }); }

  /**
   * Message de résultat à envoyer à l'enseignant.
   * @param {object} r { titre, niveau, note, nbFautes, compte }
   */
  function messageNote(r, nom, date) {
    var L = D.correction.LIBELLES;
    var detail = Object.keys(r.compte || {}).filter(function (k) { return r.compte[k] > 0; }).map(function (k) {
      return r.compte[k] + " × " + L[k].toLowerCase();
    });
    var lignes = [
      "📝 Dictée : « " + r.titre + " »" + (D.NIVEAUX[r.niveau] ? " (" + D.NIVEAUX[r.niveau] + ")" : ""),
      "👤 " + (nom && nom.trim() ? nom.trim() : "Élève"),
      "✅ Note : " + nombre(r.note) + "/20",
      "✏️ " + (r.nbFautes ? r.nbFautes + " faute" + (r.nbFautes > 1 ? "s" : "") + " : " + detail.join(", ") : "aucune faute 🎉"),
      "📅 " + (date || new Date()).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
      "",
      "Envoyé depuis l'application Dictée : " + ADRESSE_EN_LIGNE
    ];
    return lignes.join("\n");
  }

  /** Lien qui ouvre WhatsApp avec le message déjà écrit (l'utilisateur choisit à qui l'envoyer). */
  function lienWhatsApp(message) {
    return "https://wa.me/?text=" + encodeURIComponent(message);
  }

  /** Copie un texte dans le presse-papiers (avec une solution de secours pour les vieux navigateurs). */
  function copier(texte) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(texte).then(function () { return true; }, function () { return copierSecours(texte); });
    }
    return Promise.resolve(copierSecours(texte));
  }
  function copierSecours(texte) {
    var zone = document.createElement("textarea");
    zone.value = texte;
    zone.setAttribute("readonly", "");
    zone.style.position = "fixed";
    zone.style.opacity = "0";
    document.body.appendChild(zone);
    zone.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    zone.remove();
    return ok;
  }

  D.partage = {
    ADRESSE_EN_LIGNE: ADRESSE_EN_LIGNE,
    adresseApp: adresseApp,
    lienDictee: lienDictee,
    lireLien: lireLien,
    empreinte: empreinte,
    messageNote: messageNote,
    lienWhatsApp: lienWhatsApp,
    copier: copier
  };
})(window.Dictee = window.Dictee || {});
