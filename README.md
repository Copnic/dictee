# ✍️ Dictée – entraînement à l'orthographe

Application web pour s'entraîner à la dictée en français. Le texte est lu à voix haute, phrase par phrase.
Tu écris ce que tu entends, puis l'application corrige et note ta copie.

## Lancer l'application

Double-clique sur **`index.html`** : elle s'ouvre dans ton navigateur. Il n'y a rien à installer, et aucun serveur ni connexion Internet n'est nécessaire.

Navigateurs conseillés : Chrome, Edge, Safari ou Firefox, dans une version récente.
La lecture utilise les voix installées sur ton appareil. Si un message indique qu'aucune voix française n'a été trouvée, ajoute-en une :
- Windows : *Paramètres → Heure et langue → Voix* ;
- macOS : *Réglages → Accessibilité → Contenu énoncé* ;
- Android et iOS : réglages de synthèse vocale du téléphone.

## Utilisation

1. **Choisis une dictée** dans la bibliothèque (24 textes, 6 par niveau : débutant, intermédiaire, avancé et expert).
   Tu peux aussi coller ton propre texte avec *Utiliser mon propre texte*.
   Pour débuter (CP – CE), le niveau **Mots** propose 7 listes de 10 mots (animaux, école, maison, famille, marché, corps, nature).
   Chaque mot est lu seul ; écris-les séparés par un espace ou un retour à la ligne. Les majuscules ne comptent pas.
   **📅 Dictée du jour** : chaque jour, un texte différent est proposé en haut de l'accueil (le même toute la journée).
   La carte affiche ta **série 🔥** : le nombre de jours d'affilée où tu as fait au moins une dictée.
2. **Écoute et écris.**

   **🔁 Dictée automatique** (conseillé) : chaque phrase est relue en boucle pendant une durée calculée d'après sa longueur
   (nombre de mots × 2,5 s, au moins 8 s), avec 3 s de silence entre deux lectures. Ensuite, après une pause de 2 s,
   l'application passe toute seule à la phrase suivante. Une barre orange indique le temps restant.
   Après la dernière phrase, **le texte entier est relu d'un trait**. Tu peux encore te corriger pendant cette relecture.
   Ensuite, **la saisie est bloquée** : il ne reste qu'à cliquer sur *Terminer et corriger*. Le blocage est conservé
   si tu recharges la page. *Refaire cette dictée* ou *Changer de texte* repart de zéro.
   Le même bouton met en pause puis reprend la dictée. Ces durées se règlent dans l'onglet *Réglages*.
   Pendant la boucle, *Précédente*, *Suivante* et *Relire* relancent la boucle sur la phrase choisie.

   Commandes manuelles :
   - **▶ Lire** lit la phrase en cours ;
   - **↻ Relire** la relit, autant de fois que tu veux ;
   - **◀ Précédente** et **Suivante ▶** changent de phrase ;
   - **Lire tout le texte** lit le texte d'un trait, comme la lecture d'introduction ou la relecture finale.

   Deux options : **vitesse** lente ou normale, et **lecture avec ponctuation** (la voix dit « virgule », « point »…).
   Raccourcis dans la zone de saisie : `Échap` relit la phrase, `Ctrl + Entrée` passe à la suivante.
   Ton brouillon est enregistré automatiquement : si tu fermes la page, tu pourras reprendre ta dictée plus tard.
3. **Clique sur *Terminer et corriger*.** Tu obtiens :
   - les mots justes en vert, les fautes barrées en rouge avec la bonne orthographe à côté ;
   - les mots oubliés (soulignés en orange) et les mots en trop (barrés en violet) ;
   - une note sur 20 et le détail des fautes, avec un message d'encouragement adapté à la note
     et la comparaison avec ta dernière note sur ce texte (confettis si tu progresses ou si tu as 20/20) ;
   - **💡 Comprendre mes fautes** : chaque faute est expliquée simplement (accent manquant, pluriel, « -er » ou « -é »,
     lettres doubles…). Les homophones courants (a/à, et/est, son/sont, on/ont, ou/où, ces/ses, ce/se, la/là…) sont repérés,
     avec un moyen de les distinguer. Touche une faute dans le texte corrigé pour voir son explication.
4. **📒 Carnet de mots à revoir** : chaque mot raté est noté automatiquement, avec sa phrase. Sur l'écran d'accueil,
   *Réviser mes erreurs* dicte jusqu'à 10 de ces mots : chacun est lu seul, puis dans sa phrase, puis seul de nouveau
   (utile pour « et / est »). Un mot sort du carnet quand il est réussi 3 fois de suite (●●●) ; une nouvelle erreur remet sa série à zéro.
5. **🏅 Badges** (onglet *Progression*) : 13 badges à gagner, par exemple *Zéro faute*, *Maître des accents*
   (5 dictées sans faute d'accent), *Une semaine entière* (7 jours d'affilée) ou *Carnet maîtrisé* (10 mots retirés du carnet).
   Un nouveau badge est annoncé sur l'écran de correction. Les badges gagnés restent, même si tu effaces l'historique.
6. L'onglet **Historique** montre tes notes, ta moyenne et la courbe de ta progression.

## Pour l'enseignant

**🔗 Partager une dictée avec la classe.** Dans *Utiliser mon propre texte*, écris le texte puis touche
*Créer un lien pour la classe*. Le texte est rangé dans le lien lui-même (après le `#`, codé pour que l'élève ne le lise pas) :
aucun serveur n'est nécessaire et rien n'est envoyé sur Internet. Envoie le lien sur WhatsApp, copie-le, ou affiche le
**QR code** au tableau : en l'ouvrant, chaque élève commence directement la dictée.
Les liens pointent vers le site en ligne (https://copnic.github.io/dictee/).

**🎙 Enregistrer sa voix.** Sur l'écran de la dictée, touche *🎙 Enregistrer ma voix* (sous les boutons de lecture) **avant** la dictée : le panneau affiche le texte.
Lis chaque phrase dans le micro (● Enregistrer, puis ■ Arrêter) ; tu peux réécouter et refaire chaque phrase.
L'application lit ensuite ta voix à la place de la voix de synthèse (case *Lire la dictée avec ma voix*), y compris en dictée
automatique et en vitesse lente. Une phrase non enregistrée est lue par la voix de synthèse.
Les enregistrements restent **sur cet appareil** (ils ne passent pas dans le lien de partage) : c'est utile pour un téléphone
ou un ordinateur partagé en classe. Le micro demande l'adresse en ligne (https), il ne marche pas en ouvrant le fichier directement.

**📤 Recevoir les résultats.** Après la correction, l'élève écrit son nom et touche *WhatsApp* : le message est prêt
(dictée, nom, note, détail des fautes, date). Il peut aussi le copier ou utiliser *Partager…*.
**🖨 Imprimer / PDF** donne une page propre : nom, date, note, texte corrigé, explications et texte original.
Pour un PDF, choisis « Enregistrer au format PDF » comme imprimante.

## Pas de voix française sur l'appareil ?

L'application utilise les voix installées sur l'appareil. S'il n'y a pas de voix française, un message s'affiche au-dessus
du lecteur avec **📲 Comment installer une voix française ?** : les étapes s'affichent automatiquement pour Android, iPhone,
Windows ou Mac (des boutons permettent de choisir un autre appareil). Après l'installation, touche *J'ai installé la voix : vérifier*.
Autre solution : l'enseignant peut enregistrer sa propre voix (voir ci-dessus).

## Choisir ou créer sa voix (onglet *Réglages*)

- **Choisir une voix** : la liste propose les voix françaises installées sur l'appareil, puis tes voix personnalisées.
  Une seconde liste, **Voix**, permet aussi de changer de voix pendant la dictée.
- **Créer ma voix** :
  1. choisis une voix de départ ;
  2. règle la **hauteur** (plus grave ↔ plus aiguë), le **débit** (multiplie la vitesse lente ou normale) et le **volume** ;
  3. clique sur *▶ Écouter* pour entendre le résultat sur une phrase d'essai ;
  4. donne-lui un nom et clique sur *Enregistrer et utiliser*.
- Choisir une voix personnalisée dans la liste l'ouvre dans l'éditeur pour la **modifier** ou la **supprimer**.
- Les voix personnalisées sont enregistrées dans le navigateur. Si tu ouvres l'application sur un autre appareil où la voix
  de départ n'existe pas, une autre voix française la remplace, avec les mêmes réglages.

## Clavier de l'application (onglet *Réglages*)

Sur téléphone, le clavier de l'appareil propose des mots et corrige les fautes, ce qui fausse la dictée.
L'application affiche donc **son propre clavier AZERTY** sous la zone d'écriture : aucune suggestion, aucune correction, aucune majuscule automatique.

- Rangée du haut : les accents les plus fréquents (é è ê à ç ù â î ô û).
- **⇧** : une majuscule ; deux appuis rapides : majuscules bloquées. Les lettres accentuées passent aussi en majuscule (É, À, Ç…).
- **œ** a sa propre touche, à côté du *n* (*sœur*, *cœur*, *œuf*).
- **Appui long** sur une lettre marquée d'un petit point : ses variantes s'affichent (*o* → ô œ ö, *e* → é è ê ë, *a* → à â æ ä, *i* → î ï, *u* → ù û ü, *c* → ç, *y* → ÿ). Touche la variante, ou glisse le doigt dessus et relâche.
- **?123** : chiffres, ponctuation (. , ; : ! ? ' - « » … ( ) "), et ë ï ü œ æ.
- Garder le doigt sur **⌫** efface en continu. On peut toucher le texte pour placer le curseur.

Dans *Réglages → Clavier* : *Automatique* (clavier de l'application sur téléphone et tablette, clavier habituel sur ordinateur), *Toujours le clavier de l'application* ou *Toujours le clavier de l'appareil*.

## Barème (onglet *Réglages*)

| Faute | Points retirés par défaut |
|---|---|
| Orthographe (lettre fausse, accord…) | 1 |
| Accent (é/e, à/a, œ/oe) | 0,5 |
| Majuscule | 0,5 |
| Ponctuation (manquante, en trop ou fausse) | 0,5 |
| Mot oublié | 1 |
| Mot en trop | 1 |

La note ne descend jamais sous 0. Le barème est modifiable et il est enregistré.

**Différences qui ne comptent pas comme des fautes :** les espaces en trop, les retours à la ligne,
l'espace avant `; : ! ?`, l'apostrophe droite ou courbe (`'` / `’`), les guillemets `"` ou `« »`, et `...` à la place de `…`.

## Orthographe de la réforme de 1990 (onglet *Réglages*)

Par défaut, seule l'orthographe traditionnelle est acceptée. Choisis **Accepter aussi la réforme de 1990** pour que
les deux orthographes soient justes. Une variante acceptée ne coûte aucun point et s'affiche **en bleu** dans la correction.
Passe la souris sur le mot pour voir la forme traditionnelle.

Règles reconnues :
- circonflexe supprimé sur *i* et *u* : *maitre*, *croute*, *il connait*. Il reste obligatoire dans *dû*, *mûr*, *sûr*, *jeûne*
  et dans les conjugaisons (*qu'il fût*, *qu'il eût*) ;
- traits d'union dans tous les nombres : *cent-vingt*, *vingt-et-un*. La forme traditionnelle reste acceptée,
  mais *quatre vingts* sans trait d'union reste une faute ;
- mots soudés (*weekend*, *exvoto*, *chauvesouris*…) et pluriel des noms composés (*un compte-goutte*) ;
- accent grave : *évènement*, *règlementaire*, *je cèderai* ;
- tréma : *aigüe*, *ambigüité* ;
- *laissé* suivi d'un infinitif reste invariable : *elle s'est laissé tomber* ;
- quelques mots isolés : *ognon*, *nénufar*, *charriot*, *assoir*… ;
- mots étrangers : *des matchs*, *des maximums*, *révolver*.

Seuls les mots les plus courants touchés par la réforme sont reconnus : la liste se trouve dans `js/reforme1990.js`.

## Installer l'application sur un téléphone

L'application peut s'installer sur l'écran d'accueil, avec son icône et son nom « Dictée ». Elle s'ouvre alors en plein écran, comme une vraie application, et fonctionne ensuite sans connexion.

Pour cela, elle doit être **mise en ligne sur un site en `https://`** : un téléphone ne peut pas installer un fichier `index.html` ouvert depuis le disque. Il suffit de déposer tout le dossier sur un hébergement gratuit de pages statiques (GitHub Pages, Netlify, Cloudflare Pages…).

- **Android (Chrome)** : ouvre le site, menu ⋮ → *Installer l'application* (ou *Ajouter à l'écran d'accueil*).
- **iPhone (Safari)** : ouvre le site, bouton *Partager* → *Sur l'écran d'accueil*.

Si tu modifies l'application après l'avoir mise en ligne, change le numéro `VERSION` au début de `sw.js` pour que les téléphones récupèrent la nouvelle version.

## Données

Tout est enregistré dans le navigateur (`localStorage`) : l'historique, le carnet de mots, les badges, le nom de l'élève, les voix enregistrées (IndexedDB), le barème, le brouillon, les voix personnalisées et les options. Rien n'est envoyé sur Internet.
Ces données sont propres à chaque navigateur. Vider les données du site les efface.

## Pour les développeurs

```
index.html          page unique
manifest.webmanifest  nom, couleurs et icônes pour l'installation sur téléphone
sw.js               copie hors ligne de l'application installée
css/style.css       mise en page (mobile d'abord, mode sombre automatique)
images/             logo (logo.png, source 1024 px) et photo de classe d'accueil (Canva), icônes des niveaux (SVG)
images/icones/      icônes de l'application (192, 512, adaptatives, iPhone)
js/textes.js        bibliothèque des dictées : ajoute tes textes ici
js/decoupage.js     découpage en phrases, version « avec ponctuation »
js/voix.js          synthèse vocale (speechSynthesis)
js/clavier.js       clavier AZERTY intégré, sans suggestions
js/reforme1990.js   variantes admises par la réforme de 1990
js/correction.js    alignement mot à mot, classement des fautes, note
js/explications.js  explication des fautes et homophones
js/carnet.js        carnet des mots à revoir
js/motivation.js    dictée du jour, série de jours, badges, encouragements
js/partage.js       lien de dictée (#d=…), message de résultat, copie
js/qrcode.js        QR code en SVG, sans bibliothèque (norme ISO 18004, niveau L)
js/enregistrement.js  voix de l'enseignant : micro, IndexedDB, lecture
js/historique.js    localStorage et graphique SVG
js/app.js           liaison avec l'interface
tests/tests.html    tests automatiques
```

Ouvre `tests/tests.html` dans le navigateur pour lancer les tests. Si ton navigateur bloque les scripts en `file://`, sers le dossier avec `python -m http.server`.
Les scripts sont classiques, sans modules ES : c'est ce qui permet à l'application de fonctionner en ouvrant directement `index.html`.
