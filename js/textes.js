/*
 * textes.js — Bibliothèque des dictées intégrées.
 *
 * Tous les textes sont originaux (écrits pour cette application).
 * Pour ajouter une dictée, il suffit d'ajouter un objet au tableau :
 *   { id: identifiant unique, niveau: "debutant" | "intermediaire" | "avance" | "expert",
 *     titre: "…", texte: "…" }
 * Une dictée de mots (niveau "mots") a une liste « mots » à la place du texte :
 * chaque mot est lu seul, puis l'élève l'écrit.
 */
(function (D) {
  "use strict";

  // Libellés affichés pour chaque niveau
  D.NIVEAUX = {
    mots: "Mots (CP – CE)",
    revision: "Révision",
    debutant: "Débutant",
    intermediaire: "Intermédiaire",
    avance: "Avancé",
    expert: "Expert",
    perso: "Texte personnel"
  };

  D.textes = [
    // ----- Dictées de mots (CP – CE) -----
    { id: "mots-animaux", niveau: "mots", titre: "Les animaux",
      mots: ["chat", "chien", "poule", "lapin", "vache", "mouton", "cheval", "oiseau", "poisson", "souris"] },
    { id: "mots-ecole", niveau: "mots", titre: "À l'école",
      mots: ["école", "maître", "élève", "classe", "cahier", "crayon", "livre", "craie", "tableau", "cartable"] },
    { id: "mots-maison", niveau: "mots", titre: "La maison",
      mots: ["maison", "porte", "fenêtre", "table", "chaise", "lit", "cuisine", "toit", "mur", "clé"] },
    { id: "mots-famille", niveau: "mots", titre: "La famille",
      mots: ["papa", "maman", "frère", "sœur", "bébé", "oncle", "tante", "fille", "garçon", "grand-mère"] },
    { id: "mots-marche", niveau: "mots", titre: "Au marché",
      mots: ["pain", "riz", "maïs", "tomate", "piment", "mangue", "banane", "orange", "œuf", "sel"] },
    { id: "mots-corps", niveau: "mots", titre: "Mon corps",
      mots: ["tête", "bras", "main", "pied", "jambe", "dos", "nez", "bouche", "oreille", "œil"] },
    { id: "mots-nature", niveau: "mots", titre: "La nature",
      mots: ["soleil", "lune", "étoile", "pluie", "vent", "ciel", "arbre", "fleur", "rivière", "sable"] },

    // ----- Débutant -----
    {
      id: "chat-voisine",
      niveau: "debutant",
      titre: "Le chat de la voisine",
      texte: "Le chat de la voisine dort sur le mur du jardin. Il est gris et blanc. " +
        "Quand il fait beau, il regarde les oiseaux. Le soir, il rentre à la maison pour manger. " +
        "Ma sœur aime beaucoup ce petit chat."
    },
    {
      id: "rentree",
      niveau: "debutant",
      titre: "La rentrée",
      texte: "Demain, c'est la rentrée. Léa a préparé son cartable avec soin. " +
        "Elle a des crayons neufs, une trousse rouge et un cahier bleu. " +
        "Elle est un peu inquiète, mais elle a hâte de revoir ses amis."
    },
    {
      id: "marche",
      niveau: "debutant",
      titre: "Au marché",
      texte: "Le samedi matin, nous allons au marché avec papa. Il y a des fruits, des légumes et des fleurs. " +
        "Papa achète des pommes, des carottes et du pain frais. " +
        "Moi, je choisis un bouquet de tulipes pour maman."
    },

    // ----- Intermédiaire -----
    {
      id: "orage",
      niveau: "intermediaire",
      titre: "L'orage",
      texte: "Depuis le matin, l'air était lourd et le ciel se couvrait peu à peu. " +
        "Vers midi, les premiers éclairs ont déchiré les nuages. " +
        "Les promeneurs se sont réfugiés sous les arbres, tandis que les enfants couraient vers le village. " +
        "Une heure plus tard, le soleil brillait de nouveau sur les champs mouillés."
    },
    {
      id: "phare",
      niveau: "intermediaire",
      titre: "Le vieux phare",
      texte: "Au bout de la jetée se dresse un vieux phare abandonné. " +
        "Ses murs, rongés par le sel, ont perdu leur couleur d'autrefois. " +
        "Pourtant, chaque été, des curieux viennent l'admirer. " +
        "Ils imaginent les gardiens qui, pendant des années, ont veillé sur les navires perdus dans la tempête."
    },
    {
      id: "lettre",
      niveau: "intermediaire",
      titre: "Une lettre inattendue",
      texte: "« Tu as reçu du courrier ! » s'écria ma mère en ouvrant la porte. " +
        "Je pris l'enveloppe avec étonnement : personne ne m'écrivait jamais. " +
        "À l'intérieur, une carte jaunie portait quelques mots tracés d'une écriture élégante. " +
        "Mon grand-oncle, que je n'avais jamais rencontré, m'invitait à passer les vacances chez lui."
    },

    // ----- Avancé -----
    {
      id: "foret-hiver",
      niveau: "avance",
      titre: "La forêt en hiver",
      texte: "Les arbres, qu'avait dépouillés l'automne, se dressaient tels des sentinelles silencieuses. " +
        "Sous nos pas, la neige craquait doucement ; on eût dit que la forêt tout entière retenait son souffle. " +
        "Çà et là, quelques traces de chevreuils, à demi effacées, rappelaient que la vie ne s'était pas tout à fait éteinte. " +
        "Nous marchâmes longtemps, sans échanger un mot, de peur de rompre ce charme fragile."
    },
    {
      id: "bibliothecaire",
      niveau: "avance",
      titre: "Le bibliothécaire",
      texte: "Quels que fussent les ouvrages qu'on lui demandait, le vieux bibliothécaire les retrouvait sans hésiter. " +
        "Il connaissait chacune des étagères, chacun des recoins poussiéreux où s'étaient accumulés, au fil des siècles, des milliers de volumes. " +
        "Les étudiants, qui s'étaient d'abord moqués de ses manières désuètes, avaient fini par lui vouer une admiration sincère. " +
        "Lorsqu'il prit sa retraite, ils se sentirent tous un peu orphelins."
    },
    {
      id: "depart",
      niveau: "avance",
      titre: "Le départ",
      texte: "Le jour s'était à peine levé lorsque la diligence quitta la ville. " +
        "Assise près de la fenêtre, Hélène regardait défiler les maisons qu'elle avait tant aimées… " +
        "Elle s'était promis de ne pas pleurer ; pourtant, ses yeux s'embuèrent malgré elle. " +
        "« Reviendrai-je un jour ? » murmura-t-elle. " +
        "Personne ne lui répondit, et le cocher, impassible, fouetta ses chevaux."
    },

    // ===== Nouvelles dictées =====

    // ----- Débutant -----
    {
      id: "jardin-grand-mere",
      niveau: "debutant",
      titre: "Le jardin de grand-mère",
      texte: "Grand-mère a un grand jardin derrière sa maison. " +
        "Elle y plante des tomates, des salades et des haricots. " +
        "Chaque matin, elle arrose ses légumes avec un vieil arrosoir vert. " +
        "Quand je viens la voir, je l'aide à cueillir les fraises."
    },
    {
      id: "pluie",
      niveau: "debutant",
      titre: "Un jour de pluie",
      texte: "Il pleut depuis ce matin. Les enfants ne peuvent pas sortir dans la cour. " +
        "Ils jouent aux cartes et dessinent des maisons. " +
        "Tom regarde par la fenêtre et attend le soleil."
    },
    {
      id: "chien-filou",
      niveau: "debutant",
      titre: "Mon chien Filou",
      texte: "J'ai un petit chien qui s'appelle Filou. " +
        "Il a de longues oreilles et une queue toute frisée. " +
        "Il adore courir après les balles dans le parc. " +
        "Le soir, il dort au pied de mon lit."
    },

    // ----- Intermédiaire -----
    {
      id: "fete-village",
      niveau: "intermediaire",
      titre: "La fête du village",
      texte: "Chaque année, au mois de juillet, le village organise une grande fête. " +
        "Les habitants installent des tables sur la place et décorent les rues de guirlandes colorées. " +
        "Les enfants attendent avec impatience le feu d'artifice, qui illumine le ciel à minuit. " +
        "Tout le monde danse jusqu'à l'aube."
    },
    {
      id: "marche-dantokpa",
      niveau: "intermediaire",
      titre: "Le grand marché",
      texte: "Au grand marché de Dantokpa, à Cotonou, les allées sont pleines de monde dès le lever du jour. " +
        "Les commerçantes vantent leurs tissus aux couleurs vives, leurs épices et leurs fruits mûrs. " +
        "On entend des voix qui rient, qui appellent et qui marchandent. " +
        "Les visiteurs, un peu perdus, se laissent porter par la foule."
    },
    {
      id: "premier-velo",
      niveau: "intermediaire",
      titre: "Mon premier vélo",
      texte: "Pour mon anniversaire, mes parents m'ont offert un vélo rouge. " +
        "Au début, je tombais sans cesse et mes genoux étaient couverts de bleus. " +
        "Mon père courait derrière moi en tenant la selle. " +
        "Un matin, il l'a lâchée sans me prévenir : je roulais seul !"
    },

    // ----- Avancé -----
    {
      id: "baobab",
      niveau: "avance",
      titre: "Le vieux baobab",
      texte: "Au milieu de la savane se dressait un baobab que les anciens disaient millénaire. " +
        "Son tronc énorme, creusé par les ans, avait abrité des générations de voyageurs fatigués. " +
        "Les enfants du village, qui s'y étaient souvent réfugiés pendant les orages, lui prêtaient mille légendes. " +
        "On racontait qu'il avait vu naître et mourir tant de rois qu'il en avait oublié les noms."
    },
    {
      id: "exile",
      niveau: "avance",
      titre: "Les lettres de l'exilé",
      texte: "Bien qu'il eût quitté son pays depuis de longues années, il n'avait jamais cessé d'y penser. " +
        "Les lettres qu'il avait reçues de sa sœur, il les avait gardées précieusement dans une boîte en fer. " +
        "Parfois, le soir, il les relisait à la lueur d'une lampe, et les souvenirs resurgissaient, plus vifs que jamais. " +
        "Qu'importaient la distance et le temps : son cœur était resté là-bas."
    },
    {
      id: "luthier",
      niveau: "avance",
      titre: "L'atelier du luthier",
      texte: "Dans son atelier encombré de copeaux, le vieux luthier travaillait sans relâche. " +
        "Les violons qu'il avait fabriqués s'étaient vendus jusqu'à l'autre bout du monde, mais il n'en tirait aucune vanité. " +
        "Ce qui lui importait, c'était le son : ni trop sourd ni trop éclatant, il devait toucher l'âme. " +
        "Combien de nuits avait-il passées à polir une seule pièce ?"
    },

    // ----- Expert -----
    // Participes passés des verbes pronominaux, nombres, mots composés,
    // « quelque » / « quel que », adjectifs de couleur, subjonctif imparfait…
    {
      id: "marquise",
      niveau: "expert",
      titre: "Les invités de la marquise",
      texte: "Quelque cent vingt invités s'étaient succédé dans les salons de la marquise, tous plus empressés les uns que les autres. " +
        "Les quelques chandeliers qu'on avait laissés allumés jetaient sur les tapisseries des lueurs mordorées. " +
        "Les demi-heures s'égrenaient ; les maîtres d'hôtel, quoique exténués, s'étaient imposé de sourire jusqu'au bout. " +
        "Quelle qu'ait été leur lassitude, aucun d'eux ne s'en est plaint."
    },
    {
      id: "cabinet-curiosites",
      niveau: "expert",
      titre: "Le cabinet de curiosités",
      texte: "Dans le cabinet de curiosités de mon arrière-grand-oncle s'entassaient des coquillages nacrés, des scarabées chatoyants et des hippocampes desséchés. " +
        "Il y avait aussi des chauves-souris empaillées, des presse-papiers en cristal et une collection d'ex-voto d'une valeur inestimable. " +
        "Les visiteurs, si blasés qu'ils fussent, restaient bouche bée devant tant de bric-à-brac. " +
        "Mon aïeul, lui, ne s'était jamais lassé de ces trésors hétéroclites."
    },
    {
      id: "partie-chasse",
      niveau: "expert",
      titre: "La partie de chasse",
      texte: "Les perdrix qu'ils avaient vues s'envoler au-dessus des chaumes s'étaient posées un peu plus loin, dans un fourré de ronces. " +
        "Les chasseurs, que la fatigue avait rendus taciturnes, se sont rappelé les conseils de leur vieux guide. " +
        "Ils se sont avancés à pas feutrés, mais les oiseaux, plus rusés qu'eux, se sont envolés de nouveau. " +
        "Bredouilles et fourbus, ils sont rentrés au crépuscule, en se promettant une revanche."
    },
    {
      id: "eloge-lenteur",
      niveau: "expert",
      titre: "Éloge de la lenteur",
      texte: "Il est des jours où l'on aimerait que le temps se fût arrêté. " +
        "Ce sont ces matins d'automne où les brumes, effilochées par le vent, découvrent peu à peu les coteaux roux et or. " +
        "On flâne alors sans but, on s'attarde au bord des étangs, on écoute les feuilles mortes crisser sous ses pas. " +
        "Que de fois me suis-je surpris à souhaiter que ces instants-là ne finissent jamais !"
    },
    {
      id: "proces-verbal",
      niveau: "expert",
      titre: "Le commissaire",
      texte: "Le commissaire relut une dernière fois les procès-verbaux que ses adjoints avaient rédigés à la hâte. " +
        "Les témoignages, contradictoires pour la plupart, ne lui avaient guère appris davantage. " +
        "Quant aux deux suspects, ils s'étaient succédé dans son bureau sans se départir de leur flegme. " +
        "Ces dépositions, il les avait crues sincères ; il les savait désormais mensongères."
    },
    {
      id: "festin",
      niveau: "expert",
      titre: "Le festin",
      texte: "Les mets qu'on nous avait servis étaient plus raffinés les uns que les autres : des pâtés en croûte, des faisans rôtis, des crèmes brûlées au parfum de vanille. " +
        "Les convives, que l'abondance n'avait pas rassasiés, se sont resservis plusieurs fois. " +
        "Les bouteilles de vin, quatre-vingts au bas mot, avaient été débouchées dès les hors-d'œuvre. " +
        "Jamais je n'ai vu tant de gens se régaler de si bon cœur."
    }
  ];
})(window.Dictee = window.Dictee || {});
