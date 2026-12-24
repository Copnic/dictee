/*
 * qrcode.js — Fabrique un QR code (image SVG) sans bibliothèque ni Internet.
 *
 * Mode « octets » (texte UTF-8), niveau de correction L (le plus compact :
 * le QR code est fait pour être affiché sur un écran), versions 1 à 40.
 * L'algorithme suit la norme ISO/IEC 18004 :
 *  1. on transforme le texte en bits (mode, longueur, données, remplissage) ;
 *  2. on ajoute les codes correcteurs de Reed-Solomon, bloc par bloc ;
 *  3. on dessine les motifs fixes (repères, alignement, synchronisation) ;
 *  4. on place les données en zigzag, puis on applique le meilleur des 8 masques.
 *
 * D.qrcode.svg(texte) renvoie le code SVG, ou null si le texte est trop long.
 */
(function (D) {
  "use strict";

  // Codes correcteurs par bloc et nombre de blocs, pour le niveau L (index = version)
  var ECC_PAR_BLOC = [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28,
    28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30];
  var NB_BLOCS = [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8,
    8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25];
  var BITS_FORMAT_L = 1; // niveau L dans les bits de format

  /* ---------------- Capacité ---------------- */

  /** Nombre de modules disponibles pour les données et la correction. */
  function modulesBruts(v) {
    var r = (16 * v + 128) * v + 64;
    if (v >= 2) {
      var nbAlign = Math.floor(v / 7) + 2;
      r -= (25 * nbAlign - 10) * nbAlign - 55;
      if (v >= 7) r -= 36;
    }
    return r;
  }
  function octetsDonnees(v) {
    return Math.floor(modulesBruts(v) / 8) - ECC_PAR_BLOC[v] * NB_BLOCS[v];
  }

  /* ---------------- Reed-Solomon (corps de Galois GF(256)) ---------------- */

  function multiplier(x, y) {
    var z = 0;
    for (var i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11D);
      z ^= ((y >>> i) & 1) * x;
    }
    return z;
  }
  function diviseur(degre) {
    var r = [];
    for (var i = 0; i < degre - 1; i++) r.push(0);
    r.push(1);
    var racine = 1;
    for (i = 0; i < degre; i++) {
      for (var j = 0; j < r.length; j++) {
        r[j] = multiplier(r[j], racine);
        if (j + 1 < r.length) r[j] ^= r[j + 1];
      }
      racine = multiplier(racine, 0x02);
    }
    return r;
  }
  function reste(donnees, div) {
    var r = div.map(function () { return 0; });
    donnees.forEach(function (b) {
      var facteur = b ^ r.shift();
      r.push(0);
      div.forEach(function (coef, i) { r[i] ^= multiplier(coef, facteur); });
    });
    return r;
  }

  /** Coupe les données en blocs, ajoute la correction et entrelace les octets. */
  function ajouterCorrection(donnees, v) {
    var nbBlocs = NB_BLOCS[v], eccLong = ECC_PAR_BLOC[v];
    var brut = Math.floor(modulesBruts(v) / 8);
    var nbCourts = nbBlocs - brut % nbBlocs;
    var longCourt = Math.floor(brut / nbBlocs);
    var div = diviseur(eccLong), blocs = [], k = 0;
    for (var i = 0; i < nbBlocs; i++) {
      var dat = donnees.slice(k, k + longCourt - eccLong + (i < nbCourts ? 0 : 1));
      k += dat.length;
      var ecc = reste(dat, div);
      if (i < nbCourts) dat.push(0); // case vide, ignorée à l'entrelacement
      blocs.push(dat.concat(ecc));
    }
    var res = [];
    for (i = 0; i < blocs[0].length; i++) {
      for (var j = 0; j < blocs.length; j++) {
        if (i !== longCourt - eccLong || j >= nbCourts) res.push(blocs[j][i]);
      }
    }
    return res;
  }

  /* ---------------- Encodage du texte ---------------- */

  function octetsUtf8(texte) {
    var o = [], s = unescape(encodeURIComponent(texte));
    for (var i = 0; i < s.length; i++) o.push(s.charCodeAt(i));
    return o;
  }

  /** Choisit la plus petite version et renvoie { version, octets } (données complètes). */
  function encoder(texte) {
    var donnees = octetsUtf8(texte);
    for (var v = 1; v <= 40; v++) {
      var bitsLongueur = v <= 9 ? 8 : 16;
      var capacite = octetsDonnees(v) * 8;
      var total = 4 + bitsLongueur + donnees.length * 8;
      if (total > capacite) continue;
      var bits = [];
      var ajouter = function (val, n) { for (var i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
      ajouter(4, 4); // mode octets : 0100
      ajouter(donnees.length, bitsLongueur);
      donnees.forEach(function (b) { ajouter(b, 8); });
      ajouter(0, Math.min(4, capacite - bits.length)); // terminateur
      ajouter(0, (8 - bits.length % 8) % 8);
      for (var remplissage = 0xEC; bits.length < capacite; remplissage ^= 0xEC ^ 0x11) ajouter(remplissage, 8);
      var octets = [];
      for (var i = 0; i < bits.length; i += 8) {
        var b = 0;
        for (var j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
        octets.push(b);
      }
      return { version: v, octets: ajouterCorrection(octets, v) };
    }
    return null;
  }

  /* ---------------- Dessin de la grille ---------------- */

  function positionsAlignement(v, taille) {
    if (v === 1) return [];
    var nb = Math.floor(v / 7) + 2;
    var pas = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (nb * 2 - 2)) * 2;
    var r = [6];
    for (var pos = taille - 7; r.length < nb; pos -= pas) r.splice(1, 0, pos);
    return r;
  }

  function Grille(v) {
    var taille = v * 4 + 17;
    this.v = v;
    this.taille = taille;
    this.m = [];   // modules : true = noir
    this.fixe = []; // true = motif fixe (ne reçoit pas de données)
    for (var y = 0; y < taille; y++) {
      this.m.push(new Array(taille).fill(false));
      this.fixe.push(new Array(taille).fill(false));
    }
  }
  Grille.prototype.poser = function (x, y, noir) {
    this.m[y][x] = noir;
    this.fixe[y][x] = true;
  };
  Grille.prototype.motifsFixes = function () {
    var t = this.taille, self = this, i;
    for (i = 0; i < t; i++) { this.poser(6, i, i % 2 === 0); this.poser(i, 6, i % 2 === 0); }
    // Les trois grands carrés de repérage (avec leur bordure blanche)
    [[3, 3], [t - 4, 3], [3, t - 4]].forEach(function (c) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var x = c[0] + dx, y = c[1] + dy, d = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && x < t && y >= 0 && y < t) self.poser(x, y, d !== 2 && d !== 4);
      }
    });
    // Petits carrés d'alignement
    var pos = positionsAlignement(this.v, t), n = pos.length;
    for (i = 0; i < n; i++) for (var j = 0; j < n; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) continue;
      for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) {
        this.poser(pos[i] + dx, pos[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      }
    }
    this.format(0); // réserve les cases du format (rempli plus tard)
    // Numéro de version (versions 7 et plus)
    if (this.v >= 7) {
      var r = this.v;
      for (i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25);
      var bits = this.v << 12 | r;
      for (i = 0; i < 18; i++) {
        var bit = ((bits >>> i) & 1) === 1, a = t - 11 + i % 3, b = Math.floor(i / 3);
        this.poser(a, b, bit);
        this.poser(b, a, bit);
      }
    }
  };
  Grille.prototype.format = function (masque) {
    var donnees = BITS_FORMAT_L << 3 | masque, r = donnees, i, t = this.taille;
    for (i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    var bits = (donnees << 10 | r) ^ 0x5412;
    var bit = function (k) { return ((bits >>> k) & 1) === 1; };
    for (i = 0; i <= 5; i++) this.poser(8, i, bit(i));
    this.poser(8, 7, bit(6));
    this.poser(8, 8, bit(7));
    this.poser(7, 8, bit(8));
    for (i = 9; i < 15; i++) this.poser(14 - i, 8, bit(i));
    for (i = 0; i < 8; i++) this.poser(t - 1 - i, 8, bit(i));
    for (i = 8; i < 15; i++) this.poser(8, t - 15 + i, bit(i));
    this.poser(8, t - 8, true); // module toujours noir
  };
  /** Place les octets en zigzag, deux colonnes à la fois, de droite à gauche. */
  Grille.prototype.placer = function (octets) {
    var t = this.taille, i = 0;
    for (var droite = t - 1; droite >= 1; droite -= 2) {
      if (droite === 6) droite = 5; // on saute la colonne de synchronisation
      for (var vert = 0; vert < t; vert++) {
        for (var j = 0; j < 2; j++) {
          var x = droite - j, montant = ((droite + 1) & 2) === 0;
          var y = montant ? t - 1 - vert : vert;
          if (!this.fixe[y][x] && i < octets.length * 8) {
            this.m[y][x] = ((octets[i >>> 3] >>> (7 - (i & 7))) & 1) === 1;
            i++;
          }
        }
      }
    }
  };
  var MASQUES = [
    function (x, y) { return (x + y) % 2 === 0; },
    function (x, y) { return y % 2 === 0; },
    function (x) { return x % 3 === 0; },
    function (x, y) { return (x + y) % 3 === 0; },
    function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; },
    function (x, y) { return x * y % 2 + x * y % 3 === 0; },
    function (x, y) { return (x * y % 2 + x * y % 3) % 2 === 0; },
    function (x, y) { return ((x + y) % 2 + x * y % 3) % 2 === 0; }
  ];
  Grille.prototype.masquer = function (k) {
    for (var y = 0; y < this.taille; y++) for (var x = 0; x < this.taille; x++) {
      if (!this.fixe[y][x] && MASQUES[k](x, y)) this.m[y][x] = !this.m[y][x];
    }
  };
  /** Pénalité de la norme : plus elle est basse, plus le code se lit facilement. */
  Grille.prototype.penalite = function () {
    var t = this.taille, m = this.m, p = 0, x, y, noirs = 0;
    var lire = function (x, y, colonne) { return colonne ? m[x][y] : m[y][x]; };
    var motif = [true, false, true, true, true, false, true];
    for (var colonne = 0; colonne < 2; colonne++) {
      for (y = 0; y < t; y++) {
        var suite = 1;
        for (x = 1; x <= t; x++) {
          if (x < t && lire(x, y, colonne) === lire(x - 1, y, colonne)) { suite++; continue; }
          if (suite >= 5) p += suite - 2; // règle 1 : longues suites de même couleur
          suite = 1;
        }
        // règle 3 : motif qui ressemble à un carré de repérage
        for (x = 0; x + 7 <= t; x++) {
          var ok = true;
          for (var k = 0; k < 7 && ok; k++) ok = lire(x + k, y, colonne) === motif[k];
          if (!ok) continue;
          var blancAvant = true, blancApres = true;
          for (k = 1; k <= 4; k++) {
            if (x - k >= 0 && lire(x - k, y, colonne)) blancAvant = false;
            if (x + 6 + k < t && lire(x + 6 + k, y, colonne)) blancApres = false;
          }
          if (blancAvant || blancApres) p += 40;
        }
      }
    }
    for (y = 0; y < t; y++) for (x = 0; x < t; x++) {
      if (m[y][x]) noirs++;
      // règle 2 : carrés 2 × 2 d'une même couleur
      if (x < t - 1 && y < t - 1 && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3;
    }
    // règle 4 : équilibre entre noir et blanc
    var total = t * t;
    p += (Math.ceil(Math.abs(noirs * 20 - total * 10) / total) - 1) * 10;
    return p;
  };

  /** Renvoie la matrice du QR code (tableau de lignes de booléens), ou null. */
  function matrice(texte) {
    var e = encoder(texte);
    if (!e) return null;
    var meilleure = null, meilleurePenalite = Infinity;
    for (var k = 0; k < 8; k++) {
      var g = new Grille(e.version);
      g.motifsFixes();
      g.placer(e.octets);
      g.masquer(k);
      g.format(k);
      var p = g.penalite();
      if (p < meilleurePenalite) { meilleurePenalite = p; meilleure = g; }
    }
    return meilleure.m;
  }

  /** Image SVG du QR code, avec la marge blanche obligatoire de 4 modules. */
  function svg(texte, etiquette) {
    var m = matrice(texte);
    if (!m) return null;
    var t = m.length, marge = 4, cote = t + 2 * marge, chemin = "";
    for (var y = 0; y < t; y++) for (var x = 0; x < t; x++) {
      if (m[y][x]) chemin += "M" + (x + marge) + "," + (y + marge) + "h1v1h-1z";
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + cote + " " + cote +
      '" shape-rendering="crispEdges" role="img" aria-label="' + (etiquette || "QR code") + '">' +
      '<rect width="100%" height="100%" fill="#fff"/><path d="' + chemin + '" fill="#000"/></svg>';
  }

  D.qrcode = { matrice: matrice, svg: svg, encoder: encoder };
})(window.Dictee = window.Dictee || {});
