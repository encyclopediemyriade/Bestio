/* Bestio · page jouable (étape 3)
   Accueil (le menu, avec le choix « Où » et « Qui »), mystère (un indice à la fois), réponse « Choisir » / « Écrire », raté (règle B),
   trouvé (secousse, « paf », fête selon la rareté), carnet, thème clair ou foncé. */
(function () {
  'use strict';

  // ================= Réglages =================
  // Photos et silhouettes : sur le PC, lues dans FFS\Code (lecture seule) ; en ligne, dans le dossier medias/ du site
  // (window.BESTIO_MEDIAS est posé par Outils/preparer_publication.py dans Site/donnees.js).
  const EN_LIGNE = !!window.BESTIO_EN_LIGNE;
  const CHEMIN_FFS = window.BESTIO_MEDIAS || '../../FFS/Code/';
  // Deux façons de répondre (20/12/2026, choix d'Aubin) : « Choisir » parmi 4 noms (×1) ou « Écrire » son nom (×2).
  // Le Duo est supprimé. duo / carre / cash ne servent plus qu'à afficher les cartes gagnées avant (et une réponse commencée avant).
  const MULTI = { choisir: 1, ecrire: 2, duo: 1, carre: 2, cash: 3 };
  const NOM_MODE = { choisir: 'Choisir', ecrire: 'Écrire', duo: 'Duo', carre: 'Carré', cash: 'Cash' };
  const NB_CHOIX = 4;                                 // noms proposés dans « Choisir » (la bonne réponse comprise)
  const SUGGESTIONS_MAX = 6;                          // « Écrire » : noms proposés dès 3 lettres (même grand groupe, choix B du 30/11) ; s'il y en a d'autres, une ligne le dit
  const ATTENTE_RATEE = 3;                            // une espèce ratée revient après 3 autres mystères
  // Vies (29/11/2026, revu le 02/12/2026) : une rencontre ratée ou abandonnée coûte une vie ; trouver l'animal n'en coûte pas.
  // Une vie revient toutes les 10 minutes (RECHARGE_MIN ; un quart d'heure jusqu'au 22/12/2026). Il faut au moins une vie pour lancer une rencontre.
  const VIES_MAX = 5;                                 // réserve maximale (3 du 02 au 22/12/2026)
  const RECHARGE_MIN = 10;                            // minutes pour regagner une vie
  const PRIX_VIE = 30;                                // points pour acheter une vie (jamais d'argent réel)
  // Tirage selon la rareté (29/11/2026) : une rare sort rarement. Poids d'une espèce dans le tirage :
  const POIDS_TIRAGE = { commun: 1, rare: 0.45, epique: 0.2, legendaire: 0.07 };
  const GARANTIE_RARE = 8;                            // au plus 8 mystères de suite sans Rare (ou mieux) : le 8e en sera une
  const VERSION = '0.15 · 25/12/2026';                 // affichée dans les options ; 5 touchers rapides = vies illimitées (code de triche pour les essais)
                                                      // à changer avec : python Outils\changer_version.py 0.4
  // La progression (22/12/2026, choix d'Aubin) : le niveau vient du nombre d'animaux trouvés.
  // Lieu par lieu (23/12/2026, choix d'Aubin) : un lieu s'ouvre à mi-chemin du niveau, une famille au passage au niveau suivant.
  // On peut changer ces lignes après avoir joué : ce qui est déjà ouvert chez un joueur ne se referme jamais.
  const PAS_NIVEAUX = [3, 4, 5, 6, 8, 10, 12];        // animaux à trouver pour passer au niveau 2, puis 3, 4, 5, 6, 7 et 8
  const PAS_SUIVANT = 15;                             // ensuite, autant d'animaux pour chaque niveau
  const FAMILLES_DEPART = ['felins', 'canides', 'gros', 'rapaces', 'ruminants', 'primates'];   // noms courts de la table FAMILLES, plus bas
  const LIEUX_DEPART = ['europe_ouest', 'afrique_est'];   // noms courts de la table LIEUX ; les cartes partent du dernier
  const MOITIE_LIEU = 0.5;                            // le lieu s'ouvre à cette part du niveau, arrondie au-dessus (3 animaux sur 5)
  const MIN_ANIMAUX_LIEU = 5;                         // un lieu n'est proposé que s'il apporte au moins autant d'animaux (tant que c'est possible)
  const PAS_LOIN = 3;                                 // à partir de ce nombre de pas entre voisins, un lieu est « Très loin »
  const NB_FAMILLES_PROPOSEES = 2;                    // familles au choix à chaque ouverture
  // La difficulté (22/12/2026, choix d'Aubin) : chaque animal est très connu (1), connu (2) ou peu connu (3), selon Jeu/notoriete.js
  // (fait par Outils/notoriete.py). Le niveau du joueur décide desquels peuvent sortir. Les points ne changent pas.
  const NIVEAU_CONNUS = 4;                            // avant ce niveau : seulement des très connus ; à partir de lui, les connus s'ajoutent
  const NIVEAU_PEU_CONNUS = 8;                        // à partir de ce niveau : tous les animaux
  const PARTS_CONNUS = [0.35, 0.35, 0.30];            // et alors, la part de très connus, de connus et de peu connus dans les rencontres
  const NOMS_CONNUS = { 1: 'Très connu', 2: 'Connu', 3: 'Peu connu' };   // ce que dit l'annonce
  // Partager et donner son avis (22/12/2026)
  const LIEN_JEU = 'https://encyclopediemyriade.github.io/Bestio/';   // l'adresse envoyée par « Partager » (B majuscule)
  // LIEN_AVIS : l'adresse du formulaire, entre les deux ' ; vide : « Nous écrire » et « Signaler une erreur » ne s'affichent pas.
  // C'est le formulaire de Myriade (Tally) ; lienFormulaire ajoute les cases cachées (endroit, espèce, version « Bestio 0.14 »).
  const LIEN_AVIS = 'https://tally.so/embed/db0Rzo?hideTitle=1';
                                                      // jamais d'adresse mail ici : ce fichier est public
  // Les petites apparitions (24/12/2026, choix d'Aubin) : une tête dépasse de temps en temps. Tout se coupe dans les options.
  const CHANCE_TETE = 1 / 6;                          // le coucou (à chaque arrivée sur l'accueil) et le curieux (une fois par rencontre)
  const CHANCE_REACTION = 1 / 3;                      // la joie ou la déception, à la fin d'une rencontre
  const SOMMEIL_MS = 20000;                           // sans rien toucher sur l'accueil, le logo s'endort
  const TERRITOIRE = 'des Alpes';                    // le lot 1 ; le mystère du jour par territoire viendra à l'étape 4
  const GROUPES = {
    Mammiferes: { nom: 'Mammifère', depart: 'Un mammifère', les: 'Les mammifères', tous: 'Tous les mammifères', couleur: '#A4532E' },
    Oiseaux: { nom: 'Oiseau', depart: 'Un oiseau', les: 'Les oiseaux', tous: 'Tous les oiseaux', couleur: '#4E7A35' },
    Amphibiens: { nom: 'Amphibien', depart: 'Un amphibien', les: 'Les amphibiens', tous: 'Tous les amphibiens', couleur: '#2C7A6E' },
    Reptiles: { nom: 'Reptile', depart: 'Un reptile', les: 'Les reptiles', tous: 'Tous les reptiles', couleur: '#7D6A2A' }
  };
  const RARETES = {
    commun: { nom: 'Commun', couleur: '#FFFFFF', secousse: 500, ampli: 3 },
    rare: { nom: 'Rare', couleur: '#3A7BD5', secousse: 1000, ampli: 6 },
    epique: { nom: 'Épique', couleur: '#8A4FD6', secousse: 1600, ampli: 10 },
    legendaire: { nom: 'Légendaire', couleur: '#D6A028', secousse: 2500, ampli: 17 }
  };
  // Rareté Bestio (décidée par Aubin le 29/11/2026, option A) : rareté de Myriade + statut de menace en France.
  //   Commune    : commune, ou peu commune et non menacée
  //   Rare       : peu commune mais quasi menacée ou menacée, ou rare sans être menacée
  //   Épique     : rare et quasi menacée ou vulnérable
  //   Légendaire : rare et en danger, ou en danger critique
  function rareteBestio(myriade, statut) {
    const quasiOuMenacee = ['Quasi menacée', 'Vulnérable', 'En danger', 'En danger critique'].includes(statut);
    if (myriade === 'Rare') {
      if (statut === 'En danger' || statut === 'En danger critique') return 'legendaire';
      if (statut === 'Quasi menacée' || statut === 'Vulnérable') return 'epique';
      return 'rare';
    }
    if (myriade === 'Peu commun') return quasiOuMenacee ? 'rare' : 'commun';
    return 'commun';
  }
  const H_ASPIRE = ['herisson', 'hibou', 'heron', 'hulotte', 'huppe', 'harle', 'harelde', 'harfang', 'haut', 'hihi', 'huemul', 'hurleur'];

  // ================= Icônes (traits fins) =================
  const ICONES = {
    ou: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    vie: '<circle cx="12" cy="12" r="3.8"/><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M5.6 18.4l1.6-1.6M16.8 7.2l1.6-1.6"/>',
    repas: '<path d="M5 19C5 10.5 11 5 19 5c0 8.5-6 14-14 14z"/><path d="M5 19l8-8"/>',
    taille: '<rect x="2.5" y="8" width="19" height="8" rx="1.5"/><path d="M6.5 8v3M10.5 8v4M14.5 8v3M18.5 8v4"/>',
    allure: '<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>',
    trace: '<circle cx="6.5" cy="10" r="1.7"/><circle cx="10" cy="6.3" r="1.7"/><circle cx="14" cy="6.3" r="1.7"/><circle cx="17.5" cy="10" r="1.7"/><path d="M12 11.5c-2.8 0-5 3.2-5 5.3 0 1.6 1.2 2.4 2.6 2.1 1-.2 1.6-.6 2.4-.6s1.4.4 2.4.6c1.4.3 2.6-.5 2.6-2.1 0-2.1-2.2-5.3-5-5.3z"/>',
    signe: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5"/><path d="M8 10.5h5M10.5 8v5"/>',
    photo: '<path d="M4 8h3l2-2.5h6L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>',
    sosie: '<circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/>',
    fait: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M18.5 15.5v4.5M16.3 17.8h4.5"/>',
    coeur: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20z"/>',
    sablier: '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>',
    carnet: '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3"/><path d="M9 7.5h6M9 11h4"/>',
    cadenas: '<rect x="5.5" y="11" width="13" height="9" rx="2"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>',
    options: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    oeil: '<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>',
    partager: '<circle cx="17.5" cy="5.5" r="2.5"/><circle cx="6.5" cy="12" r="2.5"/><circle cx="17.5" cy="18.5" r="2.5"/><path d="M8.7 10.7l6.6-3.9M8.7 13.3l6.6 3.9"/>',
    bas: '<path d="M12 4.5v14M6 12.8l6 6 6-6"/>',
    retour: '<path d="M9 5L3 11l6 6"/><path d="M3 11h11a6 6 0 0 1 0 12h-2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    tourner: '<path d="M4 12a8 8 0 0 1 14-5.3L20 9"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5.3L4 15"/><path d="M4 20v-5h5"/>'
  };
  const ETOILE = '<svg class="ico" viewBox="0 0 24 24"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"/></svg>';
  function ico(nom, cls) { return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONES[nom] || ICONES.fait) + '</svg>'; }

  // ================= Sauvegarde (clés propres à Bestio) =================
  const CLES = { carnet: 'bestio-carnet', points: 'bestio-points', theme: 'bestio-theme', partie: 'bestio-partie', attente: 'bestio-attente', compteur: 'bestio-compteur', nouveau: 'bestio-nouveau', dernier: 'bestio-dernier', vies: 'bestio-vies', illimite: 'bestio-illimite', sansRare: 'bestio-sans-rare', lieux: 'bestio-lieux', ou: 'bestio-ou', quoi: 'bestio-quoi', ouverts: 'bestio-ouverts', etoiles: 'bestio-etoiles', aide: 'bestio-aide', filtre: 'bestio-filtre-carnet', apparitions: 'bestio-apparitions' };
  function lire(cle, defaut) { try { const v = localStorage.getItem(cle); return v === null ? defaut : JSON.parse(v); } catch (e) { return defaut; } }
  function ecrire(cle, val) { try { localStorage.setItem(cle, JSON.stringify(val)); } catch (e) { /* stockage indisponible : on joue sans sauvegarde */ } }

  const S = {
    carnet: lire(CLES.carnet, {}),       // id -> { etat: 'trouve' | 'vu', ... }
    points: lire(CLES.points, 0),
    theme: lire(CLES.theme, 'clair'),
    partie: lire(CLES.partie, null),     // mystère en cours
    attente: lire(CLES.attente, {}),     // id -> nombre de mystères avant son retour
    compteur: lire(CLES.compteur, 0),    // numéro du mystère
    nouveau: lire(CLES.nouveau, null),   // dernière carte trouvée
    dernier: lire(CLES.dernier, null),   // dernière espèce jouée
    vies: lire(CLES.vies, null),         // { n: vies en réserve, depuis: début de la recharge en cours (ms) }
    illimite: lire(CLES.illimite, false), // code de triche : vies illimitées
    sansRare: lire(CLES.sansRare, 0),     // mystères tirés de suite sans Rare ou mieux
    lieux: lire(CLES.lieux, []),          // ancien filtre par lieux des options (02/12/2026) : ne sert plus qu'à reprendre le choix (voir lireChoixAccueil)
    ou: lire(CLES.ou, null),              // « Où » (23/12/2026) : { sauf, choix: [lieux ou 'c:<continent>'] } ; avant : 'tout', 'c:…' ou 'l:<territoire>'
    quoi: lire(CLES.quoi, 'tout'),        // « Qui » (23/12/2026) : { sauf, choix: [familles ou 'g:<grand groupe>'] } ; avant : 'tout', 'g:…' ou 'f:…'
    ouverts: lire(CLES.ouverts, null),    // { familles, lieux (dans l'ordre d'ouverture), faites: nombre de moments déjà utilisés, propose: ce qui est proposé en ce moment }
    etoiles: lire(CLES.etoiles, {}),      // famille du joueur -> meilleur nombre d'étoiles atteint
    aide: lire(CLES.aide, false),         // l'explication du premier lancement a été vue (ou n'a plus lieu d'être)
    apparitions: lire(CLES.apparitions, true) !== false,   // les petites apparitions (24/12/2026) : oui au départ
    filtre: lire(CLES.filtre, null)      // filtres du carnet (23/12/2026) : { etat: 'vus' | 'manque' | 'tous', groupe, famille, rarete }
  };
  if (!Array.isArray(S.lieux)) S.lieux = [];
  if (!S.filtre || typeof S.filtre !== 'object') S.filtre = {};
  if (!S.vies || typeof S.vies.n !== 'number') S.vies = { n: VIES_MAX, depuis: Date.now() };
  function sauver() { for (const k in CLES) ecrire(CLES[k], S[k]); }

  // ================= Outils =================
  const $ = (sel) => document.querySelector(sel);
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function melanger(t) { const a = t.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function normaliser(t) {
    return String(t || '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae')
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[’'`\-_.,;:!?]/g, ' ').replace(/\s+/g, ' ').trim()
      .replace(/^(le|la|les|l|un|une) /, '');
  }
  function distance(a, b) {
    const m = a.length, n = b.length; if (Math.abs(m - n) > 1) return 2;
    let prec = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) cur[j] = Math.min(prec[j] + 1, cur[j - 1] + 1, prec[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prec = cur;
    }
    return prec[n];
  }
  function dateCourte(iso) { try { return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return iso; } }
  function num3(n) { return 'n° ' + String(n).padStart(3, '0'); }
  function avecArticle(e) {
    const n = e.nom, premier = normaliser(n).split(' ')[0];
    const debut = n.charAt(0).toLowerCase() + n.slice(1);
    if (/^[aeiouy]/.test(premier) || (premier.charAt(0) === 'h' && !H_ASPIRE.some((h) => premier.startsWith(h)))) return 'l’' + debut;
    return (e.feminin ? 'la ' : 'le ') + debut;
  }

  // ================= Familles du joueur et continents (20/12/2026, choix d'Aubin) =================
  // Le menu « Quoi » : le grand groupe, puis, si on veut, une famille du joueur (choix C).
  // Les 221 familles scientifiques des fiches (colonne famille_jeu) sont rangées ici dans 29 familles simples.
  // À RELIRE (choix de Claude). Une famille scientifique absente de la table va dans « Autres … » et la console le signale :
  // l'ajouter ici quand un nouveau lot en apporte une.
  // « un » : ce que dit l'annonce quand le joueur a choisi cette famille (choix A : « Un félin d'Afrique de l'Est »).
  const FAMILLES = {
    rapaces:     { groupe: 'Oiseaux', nom: 'Rapaces', un: 'Un rapace', aide: 'aigles, faucons, vautours, chouettes' },
    eau:         { groupe: 'Oiseaux', nom: 'Oiseaux d’eau', un: 'Un oiseau d’eau', aide: 'canards, oies, foulques, grèbes' },
    echassiers:  { groupe: 'Oiseaux', nom: 'Échassiers', un: 'Un échassier', aide: 'hérons, cigognes, ibis, grues, flamants' },
    rivage:      { groupe: 'Oiseaux', nom: 'Oiseaux de rivage', un: 'Un oiseau de rivage', aide: 'vanneaux, chevaliers, échasses' },
    mer:         { groupe: 'Oiseaux', nom: 'Oiseaux de mer', un: 'Un oiseau de mer', aide: 'mouettes, albatros, pélicans, cormorans, manchots' },
    marcheurs:   { groupe: 'Oiseaux', nom: 'Poules, tétras et coureurs', un: 'Un oiseau marcheur', aide: 'faisans, pintades, autruches, kiwis' },
    pigeons:     { groupe: 'Oiseaux', nom: 'Pigeons', un: 'Un pigeon', aide: 'pigeons, tourterelles' },
    coucous:     { groupe: 'Oiseaux', nom: 'Coucous', un: 'Un coucou', aide: 'coucous, coucals' },
    perroquets:  { groupe: 'Oiseaux', nom: 'Perroquets', un: 'Un perroquet', aide: 'perruches, cacatoès, aras' },
    vol:         { groupe: 'Oiseaux', nom: 'Hirondelles, martinets et colibris', un: 'Un as du vol', aide: 'hirondelles, martinets, colibris' },
    couleurs:    { groupe: 'Oiseaux', nom: 'Martins-pêcheurs et cousins', un: 'Un martin-pêcheur ou un cousin', aide: 'guêpiers, rolliers, calaos, huppes' },
    pics:        { groupe: 'Oiseaux', nom: 'Pics et toucans', un: 'Un pic ou un toucan', aide: 'pics, toucans, barbus' },
    passereaux:  { groupe: 'Oiseaux', nom: 'Passereaux', un: 'Un passereau', aide: 'petits oiseaux chanteurs, corbeaux, étourneaux' },
    felins:      { groupe: 'Mammiferes', nom: 'Félins', un: 'Un félin', aide: 'lions, léopards, chats sauvages' },
    canides:     { groupe: 'Mammiferes', nom: 'Loups, renards et hyènes', un: 'Un canidé ou une hyène', aide: 'loups, renards, chacals, hyènes' },
    ours:        { groupe: 'Mammiferes', nom: 'Ours', un: 'Un ours', aide: 'ours' },
    petits_carn: { groupe: 'Mammiferes', nom: 'Petits carnivores', un: 'Un petit carnivore', aide: 'belettes, loutres, mangoustes, ratons' },
    primates:    { groupe: 'Mammiferes', nom: 'Singes et lémuriens', un: 'Un primate', aide: 'singes, grands singes, lémuriens' },
    ruminants:   { groupe: 'Mammiferes', nom: 'Cerfs, antilopes et bovins', un: 'Un ruminant', aide: 'cerfs, antilopes, buffles, girafes, chamois' },
    gros:        { groupe: 'Mammiferes', nom: 'Éléphants, rhinocéros, zèbres et sangliers', un: 'Un gros mammifère', aide: 'aussi hippopotames, tapirs, pécaris' },
    marsupiaux:  { groupe: 'Mammiferes', nom: 'Kangourous et marsupiaux', un: 'Un marsupial', aide: 'kangourous, koalas, wombats, opossums' },
    rongeurs:    { groupe: 'Mammiferes', nom: 'Rongeurs et lapins', un: 'Un rongeur ou un lapin', aide: 'écureuils, castors, lièvres' },
    chauves:     { groupe: 'Mammiferes', nom: 'Chauves-souris', un: 'Une chauve-souris', aide: 'chauves-souris, roussettes' },
    aquatiques:  { groupe: 'Mammiferes', nom: 'Baleines, dauphins et phoques', un: 'Un mammifère aquatique', aide: 'aussi otaries, lamantins' },
    etonnants:   { groupe: 'Mammiferes', nom: 'Fourmiliers, paresseux et curiosités', un: 'Un mammifère étonnant', aide: 'tatous, pangolins, ornithorynque, hérisson' },
    grenouilles: { groupe: 'Amphibiens', nom: 'Grenouilles et crapauds', un: 'Une grenouille ou un crapaud', aide: 'grenouilles, crapauds, alyte' },
    salamandres: { groupe: 'Amphibiens', nom: 'Salamandres et tritons', un: 'Une salamandre ou un triton', aide: 'salamandres, tritons' },
    lezards:     { groupe: 'Reptiles', nom: 'Lézards', un: 'Un lézard', aide: 'lézards, orvet' },
    serpents:    { groupe: 'Reptiles', nom: 'Serpents', un: 'Un serpent', aide: 'vipères, couleuvres' }
  };
  const FAMILLE_DE = (() => {
    const t = {
      rapaces: 'Accipitridae Falconidae Pandionidae Sagittariidae Cathartidae Strigidae Tytonidae|Rapaces des campagnes|Rapaces des sommets|Rapaces nocturnes',
      eau: 'Anatidae Anseranatidae Anhimidae Heliornithidae Rallidae Podicipedidae Gaviidae Jacanidae',
      echassiers: 'Ardeidae Ciconiidae Threskiornithidae Scopidae Gruidae Aramidae Phoenicopteridae',
      rivage: 'Charadriidae Scolopacidae Haematopodidae Recurvirostridae Burhinidae Dromadidae',
      mer: 'Laridae Diomedeidae Procellariidae Sulidae Fregatidae Phaethontidae Spheniscidae Pelecanidae Phalacrocoracidae Anhingidae',
      marcheurs: 'Phasianidae Numididae Cracidae Megapodiidae Struthionidae Dromaiidae Apterygidae Otididae Cariamidae Tinamidae Opisthocomidae Odontophoridae Pteroclididae|Coqs de montagne',
      pigeons: 'Columbidae', coucous: 'Cuculidae', perroquets: 'Psittacidae Cacatuidae',
      vol: 'Apodidae Trochilidae Hirundinidae',
      couleurs: 'Alcedinidae Meropidae Coraciidae Momotidae Todidae Leptosomidae Trogonidae Upupidae Phoeniculidae Bucerotidae Coliidae Musophagidae',
      pics: 'Picidae Ramphastidae Bucconidae Megalaimidae Lybiidae Indicatoridae|Pics et grimpeurs',
      passereaux: 'Acanthisittidae Aegithalidae Aegithinidae Alaudidae Phylloscopidae Acrocephalidae Bombycillidae Dulidae Leiothrichidae Paradisaeidae Paridae Regulidae Sittidae Certhiidae Cettiidae Cotingidae Donacobiidae Sylviidae Troglodytidae Cardinalidae Cisticolidae Corvidae Cracticidae Dicaeidae Dicruridae Emberizidae Calcariidae Parulidae Estrildidae Fringillidae Furnariidae Icteridae Irenidae Laniidae Malaconotidae Buphagidae Maluridae Meliphagidae Mimidae Monarchidae Motacillidae Muscicapidae Nectariniidae Notiomystidae Oriolidae Passerellidae Passeridae Philepittidae Ploceidae Prunellidae Pycnonotidae Rhipiduridae Sturnidae Thamnophilidae Thraupidae Turdidae Tyrannidae Vangidae Viduidae Vireonidae Zosteropidae|Oiseaux des falaises|Oiseaux des forêts|Oiseaux des sommets|Oiseaux des villages',
      felins: 'Felidae', canides: 'Canidae Hyaenidae|Grands prédateurs', ours: 'Ursidae',
      petits_carn: 'Mustelidae Herpestidae Viverridae Procyonidae Mephitidae Eupleridae Nandiniidae|Petits carnivores',
      primates: 'Atelidae Aotidae Callitrichidae Pitheciidae Cebidae Cercopithecidae Hominidae Hylobatidae Cheirogaleidae Daubentoniidae Indriidae Lemuridae Lepilemuridae Lorisidae Tarsiidae',
      ruminants: 'Bovidae Camelidae Cervidae Giraffidae Antilocapridae Tragulidae|Cervidés|Ongulés des falaises',
      gros: 'Elephantidae Rhinocerotidae Hippopotamidae Equidae Tapiridae Suidae Tayassuidae|Ongulés des forêts',
      marsupiaux: 'Acrobatidae Burramyidae Dasyuridae Didelphidae Macropodidae Myrmecobiidae Peramelidae Petauridae Phalangeridae Phascolarctidae Potoroidae Pseudocheiridae Thylacomyidae Vombatidae',
      rongeurs: 'Castoridae Caviidae Chinchillidae Erethizontidae Octodontidae Cricetidae Cuniculidae Dasyproctidae Gliridae Hystricidae Muridae Myocastoridae Sciuridae Leporidae Ochotonidae|Bâtisseurs des rivières|Rongeurs des alpages|Rongeurs des forêts|Herbivores des sommets',
      chauves: 'Hipposideridae Molossidae Noctilionidae Phyllostomidae Pteropodidae Rhinolophidae Vespertilionidae Miniopteridae',
      aquatiques: 'Balaenidae Balaenopteridae Delphinidae Hyperoodontidae Kogiidae Eschrichtiidae Iniidae Monodontidae Odobenidae Phocoenidae Physeteridae Platanistidae Pontoporiidae Otariidae Phocidae Dugongidae Trichechidae',
      etonnants: 'Bradypodidae Megalonychidae Dasypodidae Myrmecophagidae Manidae Orycteropodidae Cynocephalidae Tupaiidae Ornithorhynchidae Procaviidae Talpidae Erinaceidae Soricidae|Petits mammifères des jardins'
    };
    const m = {};
    for (const k in t) for (const bloc of t[k].split('|')) for (const nom of (bloc.includes(' ') && !/idae/.test(bloc) ? [bloc] : bloc.split(' '))) m[nom] = k;
    return m;
  })();
  // Exceptions par espèce (les familles « de milieu » du lot des Alpes mélangent parfois deux familles du joueur)
  const FAMILLE_PAR_NOM = { 'Lagopède alpin': 'marcheurs', 'Chat forestier': 'felins' };
  function familleJoueur(nom, groupe, familleSci) {
    if (FAMILLE_PAR_NOM[nom]) return FAMILLE_PAR_NOM[nom];
    if (groupe === 'Amphibiens') return /salamandre|triton/i.test(nom) ? 'salamandres' : 'grenouilles';
    if (groupe === 'Reptiles') return /vipère|couleuvre|serpent/i.test(nom) ? 'serpents' : 'lezards';
    if (FAMILLE_DE[familleSci]) return FAMILLE_DE[familleSci];
    const k = 'autres_' + groupe;
    if (!FAMILLES[k]) {
      const g = GROUPES[groupe] || { nom: 'Animal' };
      FAMILLES[k] = { groupe: groupe, nom: 'Autres ' + g.nom.toLowerCase() + 's', un: g.depart || 'Un animal', aide: '' };
    }
    if (window.console) console.warn('Bestio : famille « ' + familleSci + ' » (' + nom + ') absente de la table FAMILLE_DE');
    return k;
  }

  // Les 25 lieux à ouvrir (23/12/2026, choix d'Aubin), rangés par continent. Un lieu regroupe un ou plusieurs « territoires » ;
  // le territoire (« d’Afrique de l’Est ») reste ce que disent l'annonce et les indices. « voisins » : toujours dans les deux sens.
  // Un territoire absent de la table devient un lieu à part, dans « Autres lieux », et la console le signale :
  // l'ajouter ici quand un nouveau lot arrive. L'atelier lit aussi ce bloc, de la table CONTINENTS à la fonction continentDe : garder ces deux noms.
  const CONTINENTS = ['Europe', 'Afrique', 'Asie', 'Océanie', 'Amérique du Nord et centrale', 'Amérique du Sud'];
  const LIEUX = {
    europe_ouest: { nom: 'Alpes et Europe de l’Ouest', continent: 'Europe', territoires: ['des Alpes', 'd’Europe de l’Ouest'], voisins: ['europe_nord', 'europe_sud_est', 'afrique_nord'] },
    europe_nord: { nom: 'Europe du Nord', continent: 'Europe', territoires: ['d’Europe du Nord'], voisins: ['europe_ouest', 'europe_sud_est', 'canada'] },
    europe_sud_est: { nom: 'Europe du Sud et de l’Est', continent: 'Europe', territoires: ['d’Europe centrale et de l’Est', 'd’Europe méditerranéenne'], voisins: ['europe_ouest', 'europe_nord', 'afrique_nord', 'asie_centrale'] },
    afrique_nord: { nom: 'Afrique du Nord', continent: 'Afrique', territoires: ['d’Afrique du Nord'], voisins: ['europe_ouest', 'europe_sud_est', 'afrique_ouest', 'afrique_centrale', 'afrique_est', 'asie_centrale'] },
    afrique_ouest: { nom: 'Afrique de l’Ouest', continent: 'Afrique', territoires: ['d’Afrique de l’Ouest'], voisins: ['afrique_nord', 'afrique_centrale'] },
    afrique_centrale: { nom: 'Afrique centrale', continent: 'Afrique', territoires: ['d’Afrique centrale'], voisins: ['afrique_nord', 'afrique_ouest', 'afrique_est', 'afrique_australe'] },
    afrique_est: { nom: 'Afrique de l’Est', continent: 'Afrique', territoires: ['d’Afrique de l’Est'], voisins: ['afrique_nord', 'afrique_centrale', 'afrique_australe', 'madagascar', 'asie_centrale'] },
    afrique_australe: { nom: 'Afrique australe', continent: 'Afrique', territoires: ['d’Afrique australe'], voisins: ['afrique_centrale', 'afrique_est', 'madagascar'] },
    madagascar: { nom: 'Madagascar', continent: 'Afrique', territoires: ['de Madagascar'], voisins: ['afrique_est', 'afrique_australe'] },
    asie_centrale: { nom: 'Asie centrale, Moyen-Orient et Sibérie', continent: 'Asie', territoires: ['du Moyen-Orient', 'd’Asie centrale', 'de Russie d’Asie et de Sibérie'], voisins: ['europe_sud_est', 'afrique_nord', 'afrique_est', 'asie_sud', 'chine', 'japon_coree', 'etats_unis'] },
    asie_sud: { nom: 'Inde et Asie du Sud', continent: 'Asie', territoires: ['d’Inde et d’Asie du Sud'], voisins: ['asie_centrale', 'chine', 'asie_sud_est'] },
    chine: { nom: 'Chine', continent: 'Asie', territoires: ['de Chine'], voisins: ['asie_centrale', 'asie_sud', 'japon_coree', 'asie_sud_est'] },
    japon_coree: { nom: 'Japon et Corée', continent: 'Asie', territoires: ['du Japon et de Corée'], voisins: ['asie_centrale', 'chine'] },
    asie_sud_est: { nom: 'Asie du Sud-Est', continent: 'Asie', territoires: ['d’Asie du Sud-Est'], voisins: ['asie_sud', 'chine', 'pacifique', 'australie'] },
    australie: { nom: 'Australie', continent: 'Océanie', territoires: ['d’Australie'], voisins: ['asie_sud_est', 'pacifique', 'nouvelle_zelande'] },
    nouvelle_zelande: { nom: 'Nouvelle-Zélande', continent: 'Océanie', territoires: ['de Nouvelle-Zélande'], voisins: ['australie', 'pacifique'] },
    pacifique: { nom: 'Nouvelle-Guinée et Pacifique', continent: 'Océanie', territoires: ['de Nouvelle-Guinée et du Pacifique'], voisins: ['asie_sud_est', 'australie', 'nouvelle_zelande'] },
    canada: { nom: 'Canada', continent: 'Amérique du Nord et centrale', territoires: ['du Canada'], voisins: ['etats_unis', 'europe_nord'] },
    etats_unis: { nom: 'États-Unis', continent: 'Amérique du Nord et centrale', territoires: ['des États-Unis'], voisins: ['canada', 'mexique', 'antilles', 'asie_centrale'] },
    mexique: { nom: 'Mexique et Amérique centrale', continent: 'Amérique du Nord et centrale', territoires: ['du Mexique et d’Amérique centrale'], voisins: ['etats_unis', 'antilles', 'andes_nord'] },
    antilles: { nom: 'Antilles', continent: 'Amérique du Nord et centrale', territoires: ['des Antilles'], voisins: ['etats_unis', 'mexique', 'andes_nord'] },
    andes_nord: { nom: 'Nord des Andes et Guyanes', continent: 'Amérique du Sud', territoires: ['du nord des Andes et des Guyanes'], voisins: ['mexique', 'antilles', 'bresil', 'perou'] },
    bresil: { nom: 'Brésil', continent: 'Amérique du Sud', territoires: ['du Brésil'], voisins: ['andes_nord', 'perou', 'cone_sud'] },
    perou: { nom: 'Pérou et Bolivie', continent: 'Amérique du Sud', territoires: ['du Pérou et de Bolivie'], voisins: ['andes_nord', 'bresil', 'cone_sud'] },
    cone_sud: { nom: 'Cône sud', continent: 'Amérique du Sud', territoires: ['du Cône sud'], voisins: ['bresil', 'perou'] }
  };
  // Ces noms de territoires sont ceux de TERRITOIRES dans Outils\monde\pistes_monde.py (les 28 régions, 20/12/2026), plus « des Alpes ».
  const LIEU_DE = {};                                 // territoire -> nom court du lieu
  for (const k in LIEUX) {
    for (const t of LIEUX[k].territoires) LIEU_DE[t] = k;
    for (const v of LIEUX[k].voisins) if ((!LIEUX[v] || !LIEUX[v].voisins.includes(k)) && window.console) console.warn('Bestio : « ' + k + ' » et « ' + v + ' » doivent être voisins dans les deux sens');
  }
  function lieuDe(t) {
    if (!LIEU_DE[t]) {
      LIEU_DE[t] = t;
      LIEUX[t] = { nom: nomLieu(t), continent: 'Autres lieux', territoires: [t], voisins: [] };
      if (window.console) console.warn('Bestio : territoire « ' + t + ' » absent de la table LIEUX');
    }
    return LIEU_DE[t];
  }
  function continentDe(t) { return LIEUX[lieuDe(t)].continent; }
  function nomLieu(t) { const n = t.replace(/^(des |du |de la |de l’|de l'|d’|d'|de )/, '').replace(/ et d’| et d'/, ' et '); return n.charAt(0).toUpperCase() + n.slice(1); }
  // Combien de pas pour aller du lieu « depart » à chaque autre, de voisin en voisin (un lieu sans voisin n'y est pas).
  function pasDepuis(depart) {
    const pas = { [depart]: 0 }, file = [depart];
    for (const k of file) for (const v of (LIEUX[k] || { voisins: [] }).voisins) if (!(v in pas)) { pas[v] = pas[k] + 1; file.push(v); }
    return pas;
  }

  // ================= Les espèces =================
  let ESP = [];          // dans l'ordre du carnet
  let PAR_ID = {};

  function construire(pistes, fiches) {
    const fid = {}; fiches.forEach((f) => { fid[f.id] = f; });
    const connus = window.BESTIO_CONNUS || {};           // sans notoriete.js, le jeu marche : tout vaut 3
    ESP = []; PAR_ID = {};
    Object.values(pistes).forEach((p, i) => {
      const f = fid[p.id] || {};
      // Espèces du monde (01/12/2026) : rareté déjà calculée (règle B2) et médias dans Données\Monde
      // (chemin_medias) ; vide = médias de Myriade, lus dans FFS\Code comme pour le lot des Alpes.
      const rarete = p.rarete_jeu || rareteBestio(p.rarete || f.rarete_myriade, f.statut_france);
      const photoEtape = p.piste.find((s) => s.indice === 'photo');
      // En ligne, les médias du monde sont dans medias/Monde/ (copiés par Outils/preparer_publication.py)
      const base = f.chemin_medias ? (window.BESTIO_MEDIAS ? window.BESTIO_MEDIAS + 'Monde/' : f.chemin_medias) : CHEMIN_FFS;
      const photo = photoEtape ? photoEtape.photo : f.photo;
      const e = {
        id: p.id, n: i + 1, nom: p.nom_courant, sci: f.nom_scientifique || '',
        feminin: (p.genre || f.genre_nom) === 'féminin',
        groupe: p.groupe, famille: f.famille_jeu || '', ordre: f.ordre || '',
        fj: familleJoueur(p.nom_courant, p.groupe, f.famille_jeu || ''),   // famille du joueur (menu « Qui »)
        rarete: rarete, statut: f.statut_france || '',
        connu: NOMS_CONNUS[connus[p.id]] ? connus[p.id] : 3,   // 1 très connu, 2 connu, 3 peu connu (ou absent du fichier)
        piste: p.piste,
        proches: p.sosies_proches || [],                 // les animaux presque pareils (noms ; Outils/sosies.py, 25/12/2026)
        sosies: (f.sosies || '').split(';').map((s) => s.trim()).filter(Boolean),
        reperes: [f.repere_1, f.repere_2, f.repere_3].filter(Boolean),   // la carte et la fiche du carnet
        territoire: p.territoire || TERRITOIRE,
        lieu: lieuDe(p.territoire || TERRITOIRE),        // le lieu à ouvrir (menu « Où »)
        photo: base + photo,
        mini: base + (f.mini || photo.replace(/^Images\//, 'Images/mini/')),   // miniature de 360 px (carnet)
        photoProvisoire: !!f.photo_provisoire,
        photoSilhouette: !!f.photo_silhouette,           // pas de photo libre utilisable : la silhouette pour de bon (03/12/2026)           // photo pas encore validée : la silhouette en tient lieu
        credit: [f.photo_auteur, f.photo_licence].filter(Boolean).join(' · '),
        silhouette: f.silhouette_chemin ? base + f.silhouette_chemin : (f.silhouette ? CHEMIN_FFS + 'Silhouettes/' + f.silhouette : ''),
        faits: [f.etonnant_bronze, f.etonnant_argent, f.etonnant_or].filter(Boolean),
        fiche: f
      };
      ESP.push(e); PAR_ID[e.id] = e;
    });
  }

  async function chargerDonnees() {
    // Servie par un petit serveur : on lit directement les .json du dossier Données.
    if (location.protocol.startsWith('http') && !EN_LIGNE) {
      try {
        const [a, b] = await Promise.all([fetch('../Données/pistes.json'), fetch('../Données/fiches_indices.json')]);
        if (a.ok && b.ok) {
          const pistes = await a.json(), fiches = await b.json();
          // Lots du monde (liste faite par Outils/preparer_jeu.py) : ajoutés au même carnet
          try {
            const l = await fetch('../Données/Monde/Pistes/lots_jeu.json');
            if (l.ok) for (const lot of await l.json()) {
              const [pm, fm] = await Promise.all([fetch('../Données/Monde/Pistes/' + lot.pistes), fetch('../Données/Monde/Pistes/' + lot.fiches)]);
              if (pm.ok && fm.ok) { Object.assign(pistes, await pm.json()); fiches.push(...await fm.json()); }
            }
          } catch (e) { /* sans les lots du monde */ }
          construire(pistes, fiches); return 'json';
        }
      } catch (e) { /* on passe à la copie */ }
    }
    // Ouverte par un double-clic : on lit la copie faite par Outils/preparer_jeu.py.
    if (window.BESTIO_PISTES && window.BESTIO_FICHES) { construire(window.BESTIO_PISTES, window.BESTIO_FICHES); return 'copie'; }
    throw new Error('Données introuvables');
  }

  // ================= La progression (22/12/2026, choix d'Aubin) =================
  // Tout part du carnet : pas d'expérience, pas de compteur en plus. Le nombre d'animaux trouvés donne le niveau ;
  // chaque niveau donne deux ouvertures : un lieu à mi-chemin, une famille au passage au niveau suivant (23/12/2026).
  function animauxPour(niveau) {                      // animaux trouvés qu'il faut pour atteindre ce niveau
    let t = 0;
    for (let i = 0; i < niveau - 1; i++) t += i < PAS_NIVEAUX.length ? PAS_NIVEAUX[i] : PAS_SUIVANT;
    return t;
  }
  function niveauPour(nb) { let n = 1; while (nb >= animauxPour(n + 1)) n += 1; return n; }
  // Compté dans le carnet, même si l'espèce a quitté le jeu depuis : le niveau ne baisse jamais.
  function nbTrouves() { return Object.values(S.carnet).filter((c) => c.etat === 'trouve').length; }
  function niveauJoueur() { return niveauPour(nbTrouves()); }

  function familleOuverte(fj) { return S.ouverts.familles.includes(fj); }
  function lieuOuvert(k) { return S.ouverts.lieux.includes(k); }
  function estOuverte(e) { return familleOuverte(e.fj) && lieuOuvert(e.lieu); }
  function famillesFermees() { return [...new Set(ESP.map((e) => e.fj))].filter((k) => !familleOuverte(k)); }
  function lieuxFermes() { return [...new Set(ESP.map((e) => e.lieu))].filter((k) => !lieuOuvert(k)); }
  // Une famille n'est proposée que si elle a au moins un animal dans les lieux ouverts.
  function famillesPossibles() { return famillesFermees().filter((k) => ESP.some((e) => e.fj === k && lieuOuvert(e.lieu))); }
  // Ce qu'un lieu fermé apporterait tout de suite : ses animaux pas encore trouvés, dans les familles ouvertes.
  function nouveauxDans(lieu) { return ESP.filter((e) => e.lieu === lieu && familleOuverte(e.fj) && !estTrouvee(e)).length; }

  // Lit la sauvegarde (ou part des réglages du haut). Une famille ou un lieu ouvert ne se referme jamais.
  function lireProgression() {
    const o = S.ouverts && typeof S.ouverts === 'object' ? S.ouverts : {};
    const liste = (x) => (Array.isArray(x) ? x : []);
    let lieux = liste(o.lieux).filter((k) => LIEUX[k]);
    // Un joueur d'avant le 23/12/2026 avait des continents entiers : il garde tous leurs lieux. Converti une seule fois.
    // (Sans « ouverts » mais avec des rencontres déjà jouées : un joueur d'avant la progression, traité de la même façon.)
    const ancien = !Array.isArray(o.lieux) && (Array.isArray(o.continents) || S.compteur > 0 || Object.keys(S.carnet).length > 0);
    if (ancien) {
      const continents = ['Europe', 'Afrique'].concat(liste(o.continents));
      lieux = Object.keys(LIEUX).filter((k) => continents.includes(LIEUX[k].continent) && !LIEUX_DEPART.includes(k)).concat(LIEUX_DEPART);
    }
    S.ouverts = {
      familles: [...new Set(FAMILLES_DEPART.concat(liste(o.familles)))],
      lieux: [...new Set(LIEUX_DEPART.filter((k) => !lieux.includes(k)).concat(lieux))],   // l'ordre compte : le dernier sert de point de départ
      faites: o.faites > 0 ? Math.floor(o.faites) : 0,
      propose: liste(o.propose)
    };
    if (!S.etoiles || typeof S.etoiles !== 'object') S.etoiles = {};
    majEtoiles();
    if (ancien) sauver();
  }

  // Les ouvertures se font une par une, dans l'ordre des « moments ». Moment 0 : le lieu du niveau 1 ; moment 1 : la famille du
  // passage au niveau 2 ; moment 2 : le lieu du niveau 2… Pair : un lieu ; impair : une famille. S'il n'y en a plus, l'autre.
  function moitieNiveau(n) { return Math.ceil((animauxPour(n + 1) - animauxPour(n)) * MOITIE_LIEU); }
  function momentsPour(nb) { const n = niveauPour(nb); return 2 * (n - 1) + (nb - animauxPour(n) >= moitieNiveau(n) ? 1 : 0); }   // moments atteints
  function typeMoment(moment, familles, lieux) { return lieux && (moment % 2 === 0 || !familles) ? 'lieu' : 'famille'; }
  function ouverturesRestantes() { return famillesFermees().length + lieuxFermes().length; }
  function ouverturesAFaire() { return Math.max(0, Math.min(momentsPour(nbTrouves()) - S.ouverts.faites, ouverturesRestantes())); }
  // Ce qu'ouvre un moment à venir : 'lieu', 'famille' ou null (tout est ouvert, ou moment déjà utilisé en avance).
  function ceQuOuvre(moment) {
    let f = famillesFermees().length, l = lieuxFermes().length;
    for (let m = S.ouverts.faites; m <= moment && f + l > 0; m++) {
      const type = typeMoment(m, f, l);
      if (m === moment) return type;
      if (type === 'lieu') l -= 1; else f -= 1;
    }
    return null;
  }
  // Les deux lieux proposés : un proche et un lointain, comptés en pas depuis le dernier lieu ouvert.
  function pasDuDernier() {
    const pas = pasDepuis(S.ouverts.lieux[S.ouverts.lieux.length - 1]);
    return (k) => (k in pas ? pas[k] : 99);           // sans voisin : le plus loin possible
  }
  function lieuxProposes() {
    const fermes = lieuxFermes(), pas = pasDuDernier();
    let candidats = fermes.filter((k) => nouveauxDans(k) >= MIN_ANIMAUX_LIEU);
    if (!candidats.length) candidats = fermes;
    // Un seul lieu assez riche, mais d'autres encore fermés : le plus fourni d'entre eux complète le choix.
    if (candidats.length === 1 && fermes.length > 1) candidats = candidats.concat(fermes.filter((k) => k !== candidats[0]).sort((a, b) => nouveauxDans(b) - nouveauxDans(a))[0]);
    const auHasard = (t) => t[Math.floor(Math.random() * t.length)];
    const proche = (t) => { const min = Math.min(...t.map(pas)); return auHasard(t.filter((k) => pas(k) === min)); };
    const loin = (t) => { const max = Math.max(...t.map(pas)); return auHasard(t.filter((k) => pas(k) >= Math.min(max, PAS_LOIN))); };
    const choix = S.ouverts.propose.filter((k) => candidats.includes(k)).slice(0, 2);
    if (!choix.length) choix.push(proche(candidats));
    const autres = candidats.filter((k) => !choix.includes(k));
    if (choix.length < 2 && autres.length) choix.push(pas(choix[0]) >= PAS_LOIN ? proche(autres) : loin(autres));
    return choix.sort((a, b) => pas(a) - pas(b));     // la carte proche d'abord
  }
  // L'ouverture à faire maintenant : son moment, son type et ce qu'on peut choisir. Ce qui est tiré au hasard est
  // gardé en sauvegarde : recharger la page ne le change pas.
  function ouvertureEnCours() {
    const moment = S.ouverts.faites, possibles = famillesPossibles();
    const type = typeMoment(moment, possibles.length, lieuxFermes().length);
    let choix;
    if (type === 'lieu') choix = lieuxProposes();
    else {
      const gardees = S.ouverts.propose.filter((k) => possibles.includes(k));
      choix = gardees.concat(melanger(possibles.filter((k) => !gardees.includes(k)))).slice(0, NB_FAMILLES_PROPOSEES);
    }
    if (!choix.length) return null;
    if (choix.join() !== S.ouverts.propose.join()) { S.ouverts.propose = choix; sauver(); }
    return { moment: moment, niveau: Math.floor((moment + 1) / 2) + 1, type: type, choix: choix };
  }
  function ouvrir(type, nom) {
    const o = ouvertureEnCours();
    if (!o || o.type !== type || !o.choix.includes(nom)) return false;
    (type === 'lieu' ? S.ouverts.lieux : S.ouverts.familles).push(nom);
    S.ouverts.faites += 1; S.ouverts.propose = [];
    sauver(); return true;
  }

  // Quatre étoiles par famille : au quart, à la moitié, aux trois quarts, au complet. Tous les animaux de la famille comptent,
  // lieux fermés compris. On garde le meilleur nombre atteint : un nouveau lot n'enlève pas d'étoile.
  function majEtoiles() {
    const n = {}, t = {};
    for (const e of ESP) { n[e.fj] = (n[e.fj] || 0) + 1; if (estTrouvee(e)) t[e.fj] = (t[e.fj] || 0) + 1; }
    for (const k in t) S.etoiles[k] = Math.max(S.etoiles[k] || 0, Math.floor(4 * t[k] / n[k]));
  }

  // ================= Règles =================
  // Points (décidé par Aubin le 29/11/2026) : 8 points si l'on trouve au 1er indice, 1 de moins par indice lu,
  // puis toujours 1 point à partir du 8e indice. Tous les indices comptent, faits étonnants et photo compris.
  // Le tout est multiplié par la façon de répondre (choisir ×1, écrire ×2 ; 20/12/2026).
  const POINTS_DEPART = 8;
  function nbIndices(e) { return e.piste.length; }
  function indicesRestants(e, lus) { return nbIndices(e) - lus; }
  function pointsBase(lus) { return Math.max(1, POINTS_DEPART + 1 - lus); }
  function pointsPour(e, lus, mode) { return pointsBase(lus) * MULTI[mode]; }
  // Seconde réponse, après « Presque ! » (25/12/2026) : la moitié, arrondie au-dessus, 1 point au moins.
  function pointsAGagner(e, p, mode) { const pts = pointsPour(e, p.lus, mode); return p.presque ? Math.max(1, Math.ceil(pts / 2)) : pts; }

  // « Où » et « Qui » sur l'accueil : des listes à cocher (23/12/2026, choix d'Aubin). Le code garde le mot « quoi » pour « Qui ».
  // Un choix enregistré : { sauf: vrai ou faux, choix: [clés] }. sauf vrai : tout, sauf ces clés ; sauf faux : seulement ces clés.
  // Une clé est une ligne (un lieu, une famille) ou un titre entier (« c:Afrique », « g:Oiseaux »), qui comprend aussi ce qui s'ouvrira plus tard.
  const MENUS = {
    ou: {
      tout: 'Partout', sauf: 'Partout sauf ', rien: 'Aucun lieu coché', mot: ' lieux',
      nom: (k) => (k.startsWith('c:') ? k.slice(2) : LIEUX[k].nom),
      titreDe: (k) => 'c:' + LIEUX[k].continent, ouvert: (k) => lieuOuvert(k), ligneDe: (e) => e.lieu,
      titres: () => CONTINENTS.concat('Autres lieux').map((c) => ({ cle: 'c:' + c, lignes: Object.keys(LIEUX).filter((k) => LIEUX[k].continent === c) }))
    },
    quoi: {
      tout: 'Tous les animaux', sauf: 'Tous sauf ', rien: 'Aucune famille cochée', mot: ' familles',
      nom: (k) => { if (!k.startsWith('g:')) return FAMILLES[k].nom; const n = GROUPES[k.slice(2)].les.slice(4); return n.charAt(0).toUpperCase() + n.slice(1); },
      titreDe: (k) => 'g:' + FAMILLES[k].groupe, ouvert: (k) => familleOuverte(k), ligneDe: (e) => e.fj,
      titres: () => Object.keys(GROUPES).map((g) => ({ cle: 'g:' + g, lignes: Object.keys(FAMILLES).filter((k) => FAMILLES[k].groupe === g) }))
    }
  };
  // Les titres et leurs lignes, sans ce qui n'a aucun animal dans le jeu.
  function titresDuMenu(m) {
    const la = new Set(ESP.map(MENUS[m].ligneDe));
    return MENUS[m].titres().map((t) => ({ cle: t.cle, lignes: t.lignes.filter((k) => la.has(k)) })).filter((t) => t.lignes.length);
  }
  function estCochee(m, ligne) { const q = S[m]; return (q.choix.includes(ligne) || q.choix.includes(MENUS[m].titreDe(ligne))) !== q.sauf; }
  function lignesOuvertes(m) { return titresDuMenu(m).flatMap((t) => t.lignes).filter(MENUS[m].ouvert); }
  // L'état d'une case, d'après ses lignes ouvertes : 'true', 'false' ou 'mixed' (un trait).
  function etatCase(m, lignes) {
    const o = lignes.filter(MENUS[m].ouvert), n = o.filter((k) => estCochee(m, k)).length;
    return !n ? 'false' : n === o.length ? 'true' : 'mixed';
  }
  // On touche une case : une ligne, un titre, ou '*' (la première ligne). Une case à trait coche tout.
  function toucherCase(m, cle) {
    const M = MENUS[m], titres = titresDuMenu(m), ouvertes = lignesOuvertes(m), avant = S[m];
    const titre = titres.find((t) => t.cle === cle);
    const cibles = cle === '*' ? ouvertes : titre ? titre.lignes.filter(M.ouvert) : ouvertes.filter((k) => k === cle);
    const coches = new Set(ouvertes.filter((k) => estCochee(m, k))), decocher = cibles.every((k) => coches.has(k));
    cibles.forEach((k) => { if (decocher) coches.delete(k); else coches.add(k); });
    const sauf = ouvertes.length - coches.size < coches.size, choix = [];      // on garde la liste la plus courte
    for (const t of titres) {
      const o = t.lignes.filter(M.ouvert), aPart = o.filter((k) => coches.has(k) !== sauf);
      if (!aPart.length) continue;
      // Le titre entier plutôt que ses lignes : s'il en a au moins deux, ou si c'est lui qu'on a touché.
      const entier = aPart.length === o.length && (o.length > 1 || cle === t.cle || (avant.sauf === sauf && avant.choix.includes(t.cle)));
      choix.push(...(entier ? [t.cle] : aPart));
    }
    S[m] = { sauf: sauf, choix: choix };
    sauver();
  }
  // Ce qu'on lit sur l'accueil et en haut du menu : « Partout sauf Europe », « Afrique, Brésil », « 5 lieux ».
  function libelleChoix(m) {
    const M = MENUS[m], q = S[m];
    if (!q.choix.length) return q.sauf ? M.tout : M.rien;
    return (q.sauf ? M.sauf : '') + (q.choix.length < 3 ? q.choix.map(M.nom).join(', ') : lignesOuvertes(m).filter((k) => estCochee(m, k) !== q.sauf).length + M.mot);
  }
  function estTrouvee(e) { return !!S.carnet[e.id] && S.carnet[e.id].etat === 'trouve'; }
  function correspondOu(e) { return estCochee('ou', e.lieu); }
  function correspondQuoi(e) { return estCochee('quoi', e.fj); }
  function dansLeChoix(e) { return correspondOu(e) && correspondQuoi(e); }
  // Une seule famille cochée : l'annonce la nomme et « Choisir » y reste.
  function familleSeule() { const f = lignesOuvertes('quoi').filter((k) => estCochee('quoi', k)); return f.length === 1 ? f[0] : null; }

  // Lit les deux choix enregistrés. Reprend ceux d'avant le 23/12/2026 : 'tout', 'c:…', 'l:<territoire>', 'g:…', 'f:…'.
  // Un choix qui ne correspond plus à rien d'ouvert (lieu retiré…) revient à « Partout » / « Tous les animaux ».
  function lireChoixAccueil() {
    if (S.ou === null) {                              // filtre par lieux des options (02/12/2026) : un seul lieu coché est repris
      const coches = [...new Set(ESP.map((e) => e.territoire))].filter((x) => !S.lieux.includes(x));
      S.ou = coches.length === 1 && S.lieux.length ? 'l:' + coches[0] : 'tout';
    }
    for (const m of ['ou', 'quoi']) {
      let q = S[m];
      if (typeof q === 'string') {
        const cle = q.startsWith('l:') ? LIEU_DE[q.slice(2)] : q.startsWith('f:') ? q.slice(2) : q;
        q = q === 'tout' ? null : { sauf: false, choix: [cle] };
      }
      if (!q || !Array.isArray(q.choix)) q = { sauf: true, choix: [] };
      const connues = new Set(titresDuMenu(m).flatMap((t) => [t.cle].concat(t.lignes)));
      const choix = q.choix.filter((k) => connues.has(k));
      S[m] = { sauf: !!q.sauf, choix: choix };
      if (!q.sauf && q.choix.length && !lignesOuvertes(m).some((k) => estCochee(m, k))) S[m] = { sauf: true, choix: [] };
    }
  }
  // Rien de coché, ou un couple sans aucun animal ouvert (les félins d'Océanie) : l'accueil le dit et ne lance rien.
  function choixVide() { return !ESP.some((e) => estOuverte(e) && dansLeChoix(e)); }

  // La difficulté : ne garde que les animaux permis par le niveau. S'il n'y en a aucun, prend le groupe suivant (connus, puis
  // peu connus) dans la même liste : le choix « Où » / « Qui » du joueur passe avant la difficulté.
  function permisParNiveau(liste) {
    const niveau = niveauJoueur();
    for (let max = niveau >= NIVEAU_PEU_CONNUS ? 3 : niveau >= NIVEAU_CONNUS ? 2 : 1; max < 3; max++) {
      const permis = liste.filter((e) => e.connu <= max);
      if (permis.length) return permis;
    }
    return liste;
  }
  // À partir de NIVEAU_PEU_CONNUS : tire d'abord le groupe selon PARTS_CONNUS (sans les groupes vides), et rend ses animaux.
  function tirerGroupe(liste) {
    const groupes = PARTS_CONNUS.map((part, i) => ({ part: part, liste: liste.filter((e) => e.connu === i + 1) })).filter((g) => g.liste.length);
    let x = Math.random() * groupes.reduce((s, g) => s + g.part, 0);
    for (const g of groupes) { x -= g.part; if (x < 0) return g.liste; }
    return liste;
  }

  function tirer() {
    const ouvertes = ESP.filter((e) => !estTrouvee(e) && estOuverte(e));      // seulement ce qui est ouvert (22/12/2026)
    let pasTrouvees = ouvertes.filter(dansLeChoix);
    // Tout est trouvé dans le choix (règle C d'Aubin du 02/12/2026, gardée) : on tire ailleurs, sans message.
    // Choix de Claude à relire : d'abord les mêmes familles partout, puis n'importe où.
    if (!pasTrouvees.length) pasTrouvees = ouvertes.filter(correspondQuoi);
    if (!pasTrouvees.length) pasTrouvees = ouvertes;
    if (!pasTrouvees.length) return null;
    let choix = pasTrouvees.filter((e) => !(S.attente[e.id] > 0) && e.id !== S.dernier);
    if (!choix.length) choix = pasTrouvees.filter((e) => e.id !== S.dernier);
    if (!choix.length) choix = pasTrouvees;
    choix = permisParNiveau(choix);
    // Rare garantie : après GARANTIE_RARE - 1 mystères sans Rare (ou mieux), on ne tire que parmi les Rares et plus.
    // S'il n'y a pas de Rare permise par le niveau, on continue sans : le compteur sansRare attend la prochaine.
    if (S.sansRare >= GARANTIE_RARE - 1) {
      const rares = choix.filter((e) => e.rarete !== 'commun');
      if (rares.length) choix = rares;
    }
    if (niveauJoueur() >= NIVEAU_PEU_CONNUS) choix = tirerGroupe(choix);
    // Tirage pondéré : une Légendaire pèse 0,07, une Commune 1.
    const total = choix.reduce((s, e) => s + (POIDS_TIRAGE[e.rarete] || 1), 0);
    let x = Math.random() * total, tiree = choix[choix.length - 1];
    for (const e of choix) { x -= POIDS_TIRAGE[e.rarete] || 1; if (x < 0) { tiree = e; break; } }
    return tiree;
  }

  // Ce que dit l'annonce : la famille si le joueur n'a coché qu'elle (choix A du 20/12/2026), sinon le grand groupe.
  function departDe(e, p) {
    if (p && p.quoi && p.quoi.startsWith('f:') && FAMILLES[p.quoi.slice(2)]) return FAMILLES[p.quoi.slice(2)].un;
    return (GROUPES[e.groupe] || {}).depart || 'Un animal';
  }

  // Les mauvais noms de « Choisir ». Famille choisie par le joueur : ils restent dans cette famille tant qu'il y en a assez (choix A).
  function mauvaisChoix(e, combien, memeFamille) {
    const pris = new Set([e.id]), res = [];
    const fam = memeFamille ? ESP.filter((x) => x.fj === e.fj) : null;
    const paliers = (fam ? [
      fam.filter((x) => e.sosies.includes(x.nom)),
      fam.filter((x) => x.famille && x.famille === e.famille),
      fam.filter((x) => x.territoire === e.territoire),
      fam
    ] : []).concat([
      ESP.filter((x) => e.sosies.includes(x.nom)),
      ESP.filter((x) => x.famille && x.famille === e.famille),
      ESP.filter((x) => x.ordre && x.ordre === e.ordre),
      ESP.filter((x) => x.groupe === e.groupe && x.territoire === e.territoire),   // même groupe et même région d'abord
      ESP.filter((x) => x.groupe === e.groupe)   // le groupe est donné au départ : jamais de choix hors groupe
    ]);
    // D'abord des noms du même genre que la réponse (23/12/2026) : sinon « il » ou « elle », dans les indices, élimine les autres.
    // S'il en manque (rare), on complète comme avant ; famille choisie : on reste d'abord dans la famille.
    const memeGenre = paliers.map((p) => p.filter((x) => x.feminin === e.feminin));
    if (fam) memeGenre.splice(4, 0, fam);
    for (const p of memeGenre.concat(paliers)) {
      for (const x of melanger(p)) {
        if (res.length >= combien) return res;
        if (!pris.has(x.id)) { pris.add(x.id); res.push(x.id); }
      }
    }
    return res;
  }

  // ================= Vies =================
  const RECHARGE_MS = RECHARGE_MIN * 60 * 1000;
  function majVies() {
    const v = S.vies, maintenant = Date.now();
    if (v.n >= VIES_MAX) { v.n = VIES_MAX; v.depuis = maintenant; return; }
    const gagnees = Math.floor((maintenant - v.depuis) / RECHARGE_MS);
    if (gagnees > 0) {
      v.n = Math.min(VIES_MAX, v.n + gagnees);
      v.depuis = v.n >= VIES_MAX ? maintenant : v.depuis + gagnees * RECHARGE_MS;
      sauver();
    }
  }
  function prochaineVieMs() { return S.vies.n >= VIES_MAX ? 0 : Math.max(0, S.vies.depuis + RECHARGE_MS - Date.now()); }
  function chrono(ms) { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ' min ' + String(s % 60).padStart(2, '0') + ' s'; }
  // Il faut une vie en réserve pour lancer une rencontre, mais elle n'est prise que si l'on rate ou abandonne.
  function aUneVie() { if (S.illimite) return true; majVies(); return S.vies.n > 0; }
  function perdreVie() {
    if (S.illimite) return;
    majVies();
    if (S.vies.n <= 0) return;
    if (S.vies.n >= VIES_MAX) S.vies.depuis = Date.now();     // la recharge démarre à la première vie perdue
    S.vies.n -= 1; sauver();
  }
  function acheterVie() {
    majVies();
    if (S.points < PRIX_VIE || S.vies.n > 0) return false;     // achat seulement à 0 vie (décidé par Aubin)
    S.points -= PRIX_VIE; S.vies.n += 1;
    if (S.vies.n >= VIES_MAX) S.vies.depuis = Date.now();
    sauver(); majEntete(); return true;
  }
  function htmlVies() {
    let h = '';
    for (let i = 0; i < VIES_MAX; i++) h += '<span class="coeur ' + (i < S.vies.n ? 'plein' : '') + '">' + ico('coeur') + '</span>';
    return h;
  }

  function afficherSansVie() {
    const assez = S.points >= PRIX_VIE;
    $('#ecran').innerHTML = '<div class="sans-vie"><div class="coeurs grands">' + htmlVies() + '</div>' +
      '<h2>Plus de vie pour l’instant</h2><p>Une vie revient toutes les ' + RECHARGE_MIN + ' minutes.</p>' +
      '<p class="compte">' + ico('sablier', 'petit') + 'Prochaine vie dans <b id="compte-a-rebours">' + chrono(prochaineVieMs()) + '</b></p>' +
      '<div class="pile-btn"><button class="btn btn-plein" id="btn-acheter" ' + (assez ? '' : 'disabled') + '>Acheter une vie · ' + PRIX_VIE + ' pts</button>' +
      (assez ? '' : '<p class="petit-texte" style="text-align:center;margin:0">Il vous faut ' + PRIX_VIE + ' points (vous en avez ' + S.points + ').</p>') +
      '<button class="btn btn-doux" id="btn-voir-carnet">En attendant, feuilleter mon carnet</button><button class="btn btn-lien" id="btn-sv-accueil">Accueil</button></div></div>';
    $('#btn-acheter').onclick = () => { if (acheterVie()) nouveauMystere(); };
    $('#btn-voir-carnet').onclick = afficherCarnet;
    $('#btn-sv-accueil').onclick = versAccueil;
    window.scrollTo({ top: 0 });
  }

  function ouvrirVies() {
    const f = $('#vies');
    const dessiner = () => {
      majVies();
      const plein = S.vies.n >= VIES_MAX, assez = S.points >= PRIX_VIE, aZero = S.vies.n === 0;
      f.innerHTML = '<div class="poignee"></div><h2>Vos vies</h2>' +
        '<div class="coeurs grands">' + htmlVies() + '</div>' +
        '<p class="sous">Si vous trouvez l’animal, vous gardez votre vie. Une rencontre ratée ou abandonnée en coûte une, sauf si vous avez choisi un animal presque pareil. Une vie revient toutes les ' + RECHARGE_MIN + ' minutes, jusqu’à ' + VIES_MAX + '.</p>' +
        (plein ? '<p class="compte">Réserve pleine.</p>' : '<p class="compte">' + ico('sablier', 'petit') + 'Prochaine vie dans <b id="compte-a-rebours">' + chrono(prochaineVieMs()) + '</b></p>') +
        '<div class="pile-btn">' + (aZero ? '<button class="btn btn-plein" id="btn-acheter-vie" ' + (assez ? '' : 'disabled') + '>Acheter une vie · ' + PRIX_VIE + ' pts</button>' : '') +
        '<p class="petit-texte" style="text-align:center;margin:0">' + (aZero ? (assez ? 'Vous avez ' + S.points + ' points.' : 'Il vous faut ' + PRIX_VIE + ' points (vous en avez ' + S.points + ').')
          : 'Quand vous n’aurez plus de vie, vous pourrez en acheter une pour ' + PRIX_VIE + ' points.') + '</p>' +
        '<button class="btn btn-doux" id="btn-fermer-vies">Fermer</button></div>';
      if (aZero) $('#btn-acheter-vie').onclick = () => { if (acheterVie()) { dessiner(); if (!S.partie && document.querySelector('.sans-vie')) { fermerFeuille('vies'); nouveauMystere(); } } };
      $('#btn-fermer-vies').onclick = () => { fermerFeuille('vies'); if (document.querySelector('.accueil')) afficherAccueil(); };
      if (S.illimite) $('#vies .sous').textContent = 'Vies illimitées (code de triche). Retouchez 5 fois la version dans les options pour les couper.';
    };
    dessiner();
    $('#voile-vies').onclick = () => fermerFeuille('vies');
    ouvrirFeuille('vies');
  }

  // L'horloge : met à jour le compteur de vies et le compte à rebours chaque seconde.
  function tic() {
    const avant = S.vies.n;
    majVies();
    majEntete();
    const c = document.getElementById('compte-a-rebours');
    if (c) c.textContent = chrono(prochaineVieMs());
    if (S.vies.n !== avant) {
      if (document.querySelector('.sans-vie')) nouveauMystere();
      if (document.querySelector('.accueil')) afficherAccueil(true);     // sans fermer un menu ou un choix ouvert
      if ($('#vies').classList.contains('ouverte')) ouvrirVies();
    }
  }

  // L'explication du premier lancement (22/12/2026) : une seule fois, pour un joueur tout neuf.
  // Elle s'ouvre au premier « Nouvelle rencontre » ; la rencontre commence après « C'est parti ».
  function jouerDepuisAccueil() {
    if (S.aide) return nouveauMystere();
    const f = $('#feuille');
    f.classList.remove('feuille-menu');
    f.innerHTML = '<div class="poignee"></div><h2>Comment jouer</h2>' +
      '<ul class="aide-lignes">' +
      '<li>' + ico('signe') + '<span>Lisez les indices un par un et trouvez l’animal.</span></li>' +
      '<li>' + ico('fait') + '<span>Moins vous en lisez, plus vous gagnez de points.</span></li>' +
      '<li>' + ico('coeur') + '<span>Une erreur coûte une vie. Le jeu est plus indulgent si l’animal est presque pareil.</span></li></ul>' +
      '<div class="pile-btn"><button class="btn btn-plein" id="btn-parti">C’est parti</button></div>';
    $('#btn-parti').onclick = () => { S.aide = true; sauver(); fermerFeuille('feuille'); nouveauMystere(); };
    $('#voile-feuille').onclick = () => fermerFeuille('feuille');     // refermée sans « C'est parti » : rien ne commence, elle reviendra
    ouvrirFeuille('feuille');
  }

  function nouveauMystere() {
    lireChoixAccueil();
    if (choixVide()) { S.partie = null; sauver(); afficherAccueil(); return bulle('Aucun animal ouvert pour ce choix'); }
    const e = tirer();
    if (!e) { S.partie = null; sauver(); return ESP.every(estTrouvee) ? afficherCarnetComplet() : afficherOuvertEpuise(); }
    if (!aUneVie()) { S.partie = null; sauver(); majEntete(); return afficherSansVie(); }
    S.sansRare = e.rarete === 'commun' ? S.sansRare + 1 : 0;
    majEntete();
    S.compteur += 1;
    // commence : faux tant que l'annonce (lieu et groupe, en pleine page) est à l'écran
    // quoi : la seule famille cochée par le joueur, si l'espèce tirée en fait partie (l'annonce la dit, « Choisir » y reste)
    const quoi = familleSeule() === e.fj ? 'f:' + e.fj : null;
    curieuxVenu = false;
    rangCurieux = auSort(CHANCE_TETE) ? 2 + Math.floor(Math.random() * 2) : 0;   // au 2e ou au 3e indice
    S.partie = { id: e.id, lus: 1, vue: 0, numero: S.compteur, mode: null, choix: null, commence: false, quoi: quoi };
    sauver();
    afficherMystere();
  }

  // sosie : vrai quand le joueur a touché un animal presque pareil dans « Choisir » : perdu, mais sans perdre de vie (25/12/2026)
  function finirMystere(gagne, mode, sosie) {
    const p = S.partie, e = PAR_ID[p.id];
    // les espèces en attente se rapprochent de leur retour
    for (const k in S.attente) { S.attente[k] -= 1; if (S.attente[k] <= 0) delete S.attente[k]; }
    S.dernier = e.id;
    const resultat = { id: e.id, lus: p.lus, mode: mode, gagne: gagne, sosie: !gagne && !!sosie, presque: !!p.presque };
    if (gagne) {
      const pts = pointsAGagner(e, p, mode);
      resultat.trouvesAvant = nbTrouves();
      const derniere = e.piste[p.lus - 1];
      S.carnet[e.id] = {
        etat: 'trouve', date: new Date().toISOString(), mode: mode, points: pts,
        indicesLus: p.lus, indicesTotal: nbIndices(e),
        gagnant: derniere ? libelleCarnet(derniere) : ''
      };
      pointsAffiches = S.points;                 // l'en-tête garde l'ancien total jusqu'à l'ouverture de la carte
      S.points += pts; S.nouveau = e.id; resultat.points = pts;
      majEtoiles();
    } else {
      const avant = S.carnet[e.id];
      S.carnet[e.id] = { etat: 'vu', date: new Date().toISOString(), fois: ((avant && avant.fois) || 0) + 1 };
      S.attente[e.id] = ATTENTE_RATEE;
      if (!sosie) perdreVie();                   // seule une rencontre ratée (ou abandonnée) coûte une vie
    }
    S.partie = null;
    sauver();
    majEntete();
    fermerFeuille();
    if (gagne) lancerDecouverte(e, () => afficherTrouve(resultat));
    else afficherRate(resultat);
  }

  // ================= En-tête =================
  // Points affichés : pendant la découverte, l'ancien total reste affiché, puis il monte quand la carte s'ouvre.
  let pointsAffiches = null;
  function compterPoints() {
    if (pointsAffiches === null) return;
    const depart = pointsAffiches, arrivee = S.points, el = $('#points-total'), t0 = performance.now(), duree = 800;
    if (arrivee > depart) {
      const plusN = document.createElement('span'); plusN.className = 'plus-points'; plusN.textContent = '+' + (arrivee - depart);
      el.appendChild(plusN); setTimeout(() => plusN.remove(), 1300);
      el.classList.remove('gagne'); void el.offsetWidth; el.classList.add('gagne');
    }
    const pas = (t) => {
      const k = Math.min(1, (t - t0) / duree);
      pointsAffiches = Math.round(depart + (arrivee - depart) * (1 - Math.pow(1 - k, 3)));
      el.firstChild.textContent = pointsAffiches + ' pts';
      if (k < 1) requestAnimationFrame(pas); else { pointsAffiches = null; majEntete(); }
    };
    requestAnimationFrame(pas);
  }
  function majEntete() {
    const el = $('#points-total');
    if (!el.firstChild || el.firstChild.nodeType !== 3) el.insertBefore(document.createTextNode(''), el.firstChild);
    el.firstChild.textContent = (pointsAffiches === null ? S.points : pointsAffiches) + ' pts';
    $('#btn-vies').innerHTML = ico('coeur', 'petit') + (S.illimite ? '<b>∞</b>' : '<b>' + S.vies.n + '</b>' + (S.vies.n < VIES_MAX ? '<small>' + Math.ceil(prochaineVieMs() / 60000) + ' min</small>' : ''));
  }

  // ================= Écran : le mystère (1B) =================
  function libelleEtape(s) { return s.indice === 'fait' ? 'Fait étonnant' : s.nom; }
  // Dans la piste, l'animal parle (« Ma vie ») ; hors de la piste (carnet, fiche), le jeu parle de lui (« Sa vie ») (24/12/2026).
  const NOMS_CARNET = { ou: 'Où et quand', vie: 'Sa vie', repas: 'Ses repas', taille: 'Sa taille', allure: 'Son allure', trace: 'Sa trace', signe: 'Son signe', sosie: 'Ses sosies', photo: 'Sa photo' };
  function libelleCarnet(s) { return NOMS_CARNET[s.indice] || libelleEtape(s); }

  // L'annonce (02/12/2026, demandée par Aubin) : avant le premier indice, une pleine page dit le groupe et le lieu.
  const ANNONCE_MS = 2800;                            // durée de l'annonce avant le premier indice
  let minuteurAnnonce = 0;
  function afficherAnnonce() {
    const p = S.partie, e = PAR_ID[p.id], g = GROUPES[e.groupe] || {};
    const n = nbIndices(e);
    $('#ecran').innerHTML =
      '<div class="annonce" style="--g:' + (g.couleur || '#56615A') + '">' +
      '<p class="annonce-num">Rencontre n° ' + p.numero + '</p>' +
      '<div class="annonce-rond"><span>?</span></div>' +
      '<h2 class="annonce-groupe">' + esc(departDe(e, p)) + '</h2>' +
      '<p class="annonce-lieu">' + ico('ou') + esc(e.territoire) + '</p>' +
      (window.BESTIO_CONNUS ? '<p class="annonce-connu">' + NOMS_CONNUS[e.connu] + '</p>' : '') +
      '<p class="annonce-aide">' + n + ' indices pour le reconnaître. Moins vous en lisez, plus vous gagnez de points.</p>' +
      '<div class="annonce-attente" aria-hidden="true"><span style="animation-duration:' + ANNONCE_MS + 'ms"></span></div>' +
      '<p class="annonce-passer">Touchez pour passer</p>' +
      '</div>';
    // L'annonce passe toute seule (02/12/2026, Aubin) ; un toucher la passe tout de suite.
    const commencer = () => {
      clearTimeout(minuteurAnnonce);
      if (S.partie !== p || p.commence || !document.querySelector('.annonce')) return;
      p.commence = true; sauver(); afficherMystere();
    };
    clearTimeout(minuteurAnnonce);
    minuteurAnnonce = setTimeout(commencer, ANNONCE_MS);
    document.querySelector('.annonce').onclick = commencer;
    window.scrollTo({ top: 0 });
  }

  function afficherMystere() {
    const p = S.partie; if (!p) return nouveauMystere();
    const e = PAR_ID[p.id]; if (!e) { S.partie = null; return nouveauMystere(); }
    if (!p.commence) return afficherAnnonce();
    const total = e.piste.length, s = e.piste[p.vue];
    const restants = indicesRestants(e, p.lus);
    const derniere = p.lus >= total;
    const libSuivant = derniere ? 'Plus d’indice' : 'Indice suivant';

    let corps;
    if (s.indice === 'photo') {
      const mention = e.photoProvisoire ? 'Photo à venir · silhouette' : e.photoSilhouette ? 'Silhouette' : '';
      corps = '<div class="carte-indice photo" data-cle="' + p.vue + '">' +
        '<div class="tete"><span class="rond">' + ico('photo') + '</span><span class="nom">Ma photo</span><span class="num">' + (p.vue + 1) + '/' + total + '</span></div>' +
        '<div class="cadre-photo"><img src="' + esc(e.photo) + '" alt="Photo de l’animal à trouver" draggable="false">' +
        (mention ? '<span class="mention">' + mention + '</span>' : '') + '</div></div>';
    } else {
      corps = '<div class="carte-indice ' + (s.indice === 'fait' ? 'fait' : '') + '" data-cle="' + p.vue + '">' +
        '<div class="tete"><span class="rond">' + ico(s.indice) + '</span><span class="nom">' + esc(libelleEtape(s)) + '</span><span class="num">' + (p.vue + 1) + '/' + total + '</span></div>' +
        '<p class="texte">' + esc(s.texte) + '</p></div>';
    }

    const points = e.piste.map((x, i) => '<span class="point ' + (x.indice === 'fait' ? 'fait ' : '') + (i < p.lus ? 'lu ' : '') + (i === p.vue && p.lus > 1 ? 'vue' : '') + '"></span>').join('');
    const etiquettes = e.piste.slice(0, p.lus).map((x, i) =>
      '<button class="etiquette ' + (x.indice === 'fait' ? 'fait ' : '') + (i === p.vue ? 'active' : '') + '" data-vue="' + i + '">' + ico(x.indice, 'petit') + esc(libelleEtape(x)) + '</button>').join('');

    $('#ecran').innerHTML =
      '<div class="mystere-haut"><span class="mystere-compte">Indice ' + p.lus + ' sur ' + total + '</span></div>' +
      '<div class="depart" style="--g:' + (GROUPES[e.groupe] || {}).couleur + '"><span class="depart-pastille"></span>' + esc(departDe(e, p) + ' ' + e.territoire) + '</div>' +
      '<div class="progression" aria-hidden="true">' + points + '</div>' +
      '<div class="points-jeu">Rencontre n° ' + p.numero + ' · encore <b>' + restants + '</b> indice' + (restants > 1 ? 's' : '') + ' à lire · jusqu’à <b>' + pointsPour(e, p.lus, 'ecrire') + ' pts</b> en l’écrivant</div>' +
      corps +
      '<div class="etiquettes">' + etiquettes + '</div>' +
      (p.lus > 1 ? '<p class="aide-revoir">Touchez un indice déjà lu pour le revoir.</p>' : '') +
      // Boutons inversés (20/12/2026, demandé par Aubin) : « Je sais ! » à gauche, « Indice suivant » à droite.
      '<div class="rangee-btn"><button class="btn btn-plein" id="btn-sais">Je sais !</button>' +
      '<button class="btn btn-doux" id="btn-suivant" ' + (derniere ? 'disabled' : '') + '>' + libSuivant + '</button></div>';

    $('#btn-suivant').onclick = () => {
      if (p.lus < total) { p.lus += 1; p.vue = p.lus - 1; }
      sauver(); afficherMystere();
    };
    $('#btn-sais').onclick = () => ouvrirReponse();
    document.querySelectorAll('.etiquette').forEach((b) => { b.onclick = () => { p.vue = +b.dataset.vue; sauver(); afficherMystere(); }; });
    window.scrollTo({ top: 0 });
    // une réponse commencée avant un rechargement reprend là où elle était
    if (p.mode) ouvrirReponse();
    else if (rangCurieux && !curieuxVenu && p.lus >= rangCurieux && p.vue === p.lus - 1 && s.indice !== 'photo') prevoirTete('curieux');
  }

  // ================= Répondre (feuille du bas) =================
  function ouvrirFeuille(id) {
    rangerTete();
    $('#voile-' + id).hidden = false;
    const f = $('#' + id); f.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(() => { if (!$('#voile-' + id).hidden) f.classList.add('ouverte'); });   // sauf si elle a déjà été refermée
  }
  function fermerFeuille(id) {
    ['feuille', 'options', 'vies'].forEach((x) => {
      if (id && x !== id) return;
      const f = $('#' + x); f.classList.remove('ouverte'); f.setAttribute('aria-hidden', 'true');
      $('#voile-' + x).hidden = true;
      if (x === 'feuille') allerAuCran(0);
    });
  }

  // ----- Revenir en arrière au moment de répondre (25/12/2026, choix d'Aubin) -----
  // Le bouton (ou le geste) retour du téléphone fait la même chose que le petit « Retour » de l'écran, une étape à la fois.
  // Pour cela, la page ajoute des « crans » à l'historique du navigateur : 0 les indices (et tout le reste du jeu),
  // 1 le choix « Choisir » / « Écrire », 2 la réponse. Au cran 0, le bouton du téléphone garde son effet habituel.
  let cran = 0;                                       // le cran voulu ; le vrai est dans history.state
  let sommet = 0;                                     // le plus haut cran présent dans l'historique
  let enRoute = 0;                                    // un déplacement demandé par le jeu est en cours (minuteur de secours)
  function cranReel() { return (history.state && history.state.bestio) || 0; }
  function bougerDe(n) {
    clearTimeout(enRoute);
    enRoute = setTimeout(() => { enRoute = 0; }, 800);   // si le navigateur ne répond pas, on ne reste pas bloqué
    history.go(n);
  }
  // retour : vrai après un bouton retour. On revient alors sur un cran déjà là, car le téléphone saute les crans ajoutés sans toucher l'écran.
  function ajusterCran(retour) {
    if (enRoute) return;                              // on finira à l'arrivée (popstate)
    try {
      if (cranReel() > cran || (retour && cranReel() < cran && sommet >= cran)) bougerDe(cran - cranReel());
      else for (let i = cranReel() + 1; i <= cran; i++) { history.pushState({ bestio: i }, ''); sommet = i; }
    } catch (er) { /* navigateur sans historique : le petit bouton de l'écran suffit */ }
  }
  function allerAuCran(n) { cran = n; ajusterCran(); }
  // Pas de retour dans « Choisir » (les noms ont été vus) ni après « Presque ! ».
  function retourPossible() { const p = S.partie; return !!p && (!p.mode || (p.mode === 'ecrire' && !p.presque)); }
  function retourEtape() {
    const p = S.partie;
    if (!retourPossible()) return;
    if (p.mode) { p.mode = null; sauver(); ouvrirReponse(); }     // « Écrire » : retour au choix, le texte tapé est effacé
    else fermerFeuille('feuille');                                // le choix : retour aux indices
  }
  window.addEventListener('popstate', () => {
    if (enRoute) { clearTimeout(enRoute); enRoute = 0; return ajusterCran(true); }
    while (cran > cranReel()) {                       // le joueur a reculé
      if (!retourPossible()) return bougerDe(cran - cranReel());   // sans effet : on revient où on était
      const avant = cran;
      retourEtape();
      if (cran >= avant) break;
    }
    ajusterCran(true);
  });
  function boutonRetour(texte) { return '<button type="button" class="retour-etape" id="btn-retour-etape">' + ico('retour', 'petit') + texte + '</button>'; }

  // Ce qu'une erreur coûte, dit avant de répondre. Le texte est le même pour tous les animaux : il ne doit pas trahir que celui-ci a un sosie.
  const RAPPELS = {
    menu: 'Une erreur coûte une vie. Mais si vous donnez un animal presque pareil : avec « Choisir », vous gardez votre vie ; avec « Écrire », vous avez une seconde réponse.',
    choisir: 'Une seule réponse : une erreur coûte une vie, sauf si vous touchez un animal presque pareil.',
    ecrire: 'Une erreur coûte une vie. Si vous donnez un animal presque pareil, vous avez une seconde réponse, pour la moitié des points.',
    presque: 'Dernière réponse. Si vous vous trompez, vous perdez une vie et l’espèce s’en va… mais elle reviendra plus tard.'
  };
  function rappel(quand) { return '<div class="rappel">' + ico('info', 'petit') + '<span>' + RAPPELS[quand] + '</span></div>'; }

  function ouvrirReponse() {
    const p = S.partie, e = PAR_ID[p.id];
    const f = $('#feuille');
    if (p.mode) return montrerChoix();
    f.classList.remove('feuille-menu');
    const encore = p.lus < e.piste.length;
    const restants = indicesRestants(e, p.lus);
    const ligne = (m, desc) => '<button class="mode" data-mode="' + m + '"><span><span class="m-nom">' + NOM_MODE[m] + '</span><br><span class="m-desc">' + desc + '</span></span>' +
      '<span class="m-pts">+' + pointsPour(e, p.lus, m) + ' pts<small>' + pointsBase(p.lus) + ' × ' + MULTI[m] + '</small></span></button>';
    f.innerHTML = '<div class="poignee"></div>' + boutonRetour('Retour aux indices') + '<h2>Qui est-ce ?</h2>' +
      '<p class="sous">Choisissez comment répondre. Les points s’affichent à droite : c’est ce que vous gagnez si vous trouvez.</p>' +
      '<div class="modes">' + '<div>' + ligne('choisir', 'Parmi ' + NB_CHOIX + ' noms') + '<p class="sans-retour">Pas de retour possible</p></div>' + ligne('ecrire', 'Tapez son nom') + '</div>' +
      rappel('menu') +
      (encore ? '<div class="pile-btn"><button class="btn btn-doux" id="btn-encore">Encore un indice d’abord</button></div>' : '');
    f.querySelectorAll('.mode').forEach((b) => {
      b.onclick = () => {
        p.mode = b.dataset.mode;
        if (p.mode === 'choisir') p.choix = melanger([e.id].concat(mauvaisChoix(e, NB_CHOIX - 1, !!p.quoi)));
        sauver(); montrerChoix();
      };
    });
    if (encore) $('#btn-encore').onclick = () => { fermerFeuille('feuille'); $('#btn-suivant').click(); };
    $('#btn-retour-etape').onclick = retourEtape;
    $('#voile-feuille').onclick = () => fermerFeuille('feuille');
    f.scrollTop = 0;
    ouvrirFeuille('feuille');
    allerAuCran(1);
  }

  // Une réponse donnée. x : l'animal répondu (rien si le nom n'est ni le bon ni celui d'un sosie).
  function repondre(x) {
    const p = S.partie, e = PAR_ID[p.id];
    const juste = !!x && x.id === e.id, sosie = !juste && !!x && e.proches.includes(x.nom);
    // « Presque ! » (25/12/2026) : un animal presque pareil donne une seconde et dernière réponse, dans « Écrire » seulement.
    if (sosie && p.mode === 'ecrire' && !p.presque) { p.presque = x.id; sauver(); return montrerChoix(); }
    finirMystere(juste, p.mode, sosie && p.mode === 'choisir');
  }
  // L'animal que désigne le texte tapé : la bonne réponse, un de ses sosies, ou rien.
  function animalTape(e, saisie) {
    return [e].concat(ESP.filter((x) => e.proches.includes(x.nom))).find((x) => bonNom(x, saisie));
  }

  function montrerChoix() {
    const p = S.partie, e = PAR_ID[p.id], f = $('#feuille');
    f.classList.remove('feuille-menu');
    // Une réponse commencée avant le 20/12/2026 : le Duo et le Carré deviennent « Choisir » (4 noms), le Cash « Écrire ».
    if (p.mode === 'duo' || p.mode === 'carre') {
      p.mode = 'choisir';
      if (!p.choix || p.choix.length !== NB_CHOIX) p.choix = melanger([e.id].concat(mauvaisChoix(e, NB_CHOIX - 1, !!p.quoi)));
      sauver();
    } else if (p.mode === 'cash') { p.mode = 'ecrire'; sauver(); }
    // Toucher à côté ne ferme rien. « Écrire » a un petit « Retour » ; « Choisir » n'en a pas (les noms ont été vus).
    $('#voile-feuille').onclick = null;
    const pts = pointsAGagner(e, p, p.mode), presque = p.presque ? PAR_ID[p.presque] : null;
    let html = '<div class="poignee"></div>' + (retourPossible() ? boutonRetour('Retour') : '') + '<div class="a-gagner"><span class="a-gagner-mode">' + NOM_MODE[p.mode] + '</span>' +
      '<span class="a-gagner-texte">Si vous trouvez :</span><span class="a-gagner-pts">+' + pluriel(pts, 'point') + '</span></div><h2>' + (presque ? 'Presque !' : 'Qui est-ce ?') + '</h2>';
    if (p.mode === 'ecrire') {
      const signe = e.piste.find((s) => s.indice === 'signe');
      html += (presque
        ? '<p class="sous">« ' + esc(presque.nom) + ' » est une espèce très proche, mais ce n’est pas moi. Une seconde réponse, pour la moitié des points.</p>' +
          (signe ? '<div class="presque-signe">' + miniIndice(signe, 'signe') + '</div>' : '')
        : '<p class="sous">Tapez son nom. Dès 3 lettres, des noms vous sont proposés : touchez le bon.</p>') +
        '<form id="form-cash" autocomplete="off"><input class="champ" id="champ-cash" type="text" placeholder="Son nom…" autocapitalize="off" autocomplete="off" spellcheck="false" enterkeyhint="done">' +
        '<div class="suggestions" id="suggestions" role="listbox" aria-label="Noms proposés"></div>' +
        '<p class="suggestions-suite" id="suggestions-suite" role="status" hidden>D’autres noms existent : continuez à écrire.</p>' +
        rappel(presque ? 'presque' : 'ecrire') + '<button class="btn btn-plein" style="width:100%" type="submit" id="btn-valider" disabled>Valider</button></form>';
    } else {
      html += '<p class="sous">Touchez la bonne réponse.</p><div class="choix carre">' +
        p.choix.map((id) => '<button data-id="' + id + '">' + esc(PAR_ID[id].nom) + '</button>').join('') + '</div>' + rappel('choisir');
    }
    f.innerHTML = html;
    f.scrollTop = 0;
    if ($('#btn-retour-etape')) $('#btn-retour-etape').onclick = retourEtape;
    if (p.mode === 'ecrire') {
      const champ = $('#champ-cash'), btn = $('#btn-valider'), boite = $('#suggestions');
      // Écrire avec suggestions (choix B d'Aubin du 30/11/2026, mis en place le 20/12/2026) : dès 3 lettres,
      // les noms du même grand groupe qui contiennent ce qui est tapé ; on touche le bon.
      champ.oninput = () => {
        btn.disabled = !normaliser(champ.value);
        const liste = suggestions(e, champ.value, p.presque);
        $('#suggestions-suite').hidden = liste.length <= SUGGESTIONS_MAX;
        boite.innerHTML = liste.slice(0, SUGGESTIONS_MAX).map((x) => '<button type="button" role="option" data-id="' + x.id + '">' + esc(x.nom) + '</button>').join('');
        boite.querySelectorAll('button').forEach((b) => { b.onclick = () => repondre(PAR_ID[b.dataset.id]); });
      };
      $('#form-cash').onsubmit = (ev) => { ev.preventDefault(); if (normaliser(champ.value)) repondre(animalTape(e, champ.value)); };
      setTimeout(() => champ.focus(), 350);
    } else {
      f.querySelectorAll('.choix button').forEach((b) => { b.onclick = () => repondre(PAR_ID[b.dataset.id]); });
    }
    ouvrirFeuille('feuille');
    allerAuCran(2);
  }

  // Tous les noms qui vont avec ce qui est tapé (l'écran en montre SUGGESTIONS_MAX). sauf : l'animal déjà répondu avant « Presque ! ».
  function suggestions(e, saisie, sauf) {
    const t = normaliser(saisie);
    if (t.length < 3) return [];
    const vus = new Set(), res = [];
    for (const x of ESP) {
      if (x.groupe !== e.groupe || x.id === sauf) continue;
      const n = normaliser(x.nom);
      if (vus.has(n)) continue;
      const rang = n.startsWith(t) ? 0 : (' ' + n).includes(' ' + t) ? 1 : n.includes(t) ? 2 : -1;
      if (rang < 0) continue;
      vus.add(n); res.push({ id: x.id, nom: x.nom, rang: rang });
    }
    res.sort((a, b) => a.rang - b.rang || a.nom.localeCompare(b.nom, 'fr'));
    return res;
  }

  function bonNom(e, saisie) {
    const t = normaliser(saisie);
    if (!t) return false;
    const vise = [normaliser(e.nom), normaliser(e.sci)].filter(Boolean);
    if (vise.includes(t)) return true;
    // Si la saisie est exactement le nom d'une autre espèce, c'est une erreur.
    if (ESP.some((x) => x.id !== e.id && normaliser(x.nom) === t)) return false;
    // Une petite faute de frappe est pardonnée sur les noms d'au moins 6 lettres.
    return t.length >= 6 && distance(t, normaliser(e.nom)) <= 1;
  }

  // ================= Écran : raté (règle B) =================
  function indicesNonLus(e, lus) { return e.piste.slice(lus).filter((s) => s.indice !== 'photo'); }
  function miniIndice(s, cls, nom) {
    return '<div class="mini-indice ' + (s.indice === 'fait' ? 'fait ' : '') + (cls || '') + '">' + (nom === '' ? '' : '<div class="t">' + ico(s.indice, 'petit') + esc(nom || libelleEtape(s)) + '</div>') + '<p>' + esc(s.texte) + '</p></div>';
  }

  function blocApprendre(e, lus, dejaMontre) {
    const nonLus = indicesNonLus(e, lus).filter((s) => s.indice !== 'signe' && s.texte !== dejaMontre);
    const signe = e.piste.find((s) => s.indice === 'signe');
    return '<div class="section-titre">' + ico('signe') + 'Son signe</div>' +
      '<div class="liste-indices">' + (signe ? miniIndice(signe, 'signe', '') : '') + '</div>' +
      '<div class="section-titre">' + ico('fait') + 'Ce que vous n’avez pas lu</div>' +
      '<div class="liste-indices">' + (nonLus.length ? nonLus.map((s) => miniIndice(s)).join('') : '<p class="rien">Vous avez tout lu : rien ne vous a échappé.</p>') + '</div>';
  }

  function afficherRate(r) {
    const e = PAR_ID[r.id];
    $('#ecran').innerHTML =
      '<div class="fin-tete"><h2>Pas cette fois</h2><p class="reponse">C’était ' + esc(avecArticle(e)) + '.</p>' +
      '<p>' + (e.feminin ? 'Elle' : 'Il') + ' reviendra dans une prochaine rencontre.</p>' +
      (r.sosie ? '<p class="vie-perdue vie-sauve">' + ico('coeur', 'petit') + 'Presque ! Une espèce très proche : ' + (S.illimite ? 'c’était tout près' : 'vous gardez votre vie') + '</p>'
        : S.illimite ? '' : '<p class="vie-perdue">' + ico('coeur', 'petit') + 'Une vie en moins</p>') + '</div>' +
      '<div class="photo-fin"><img src="' + esc(e.photo) + '" alt="' + esc(e.nom) + '"></div>' +
      '<p class="credit">' + esc(e.nom) + (e.sci ? ' · <i>' + esc(e.sci) + '</i>' : '') + (e.credit ? ' · Photo : ' + esc(e.credit) : '') + '</p>' +
      blocApprendre(e, r.lus) +
      '<div class="actions-fin pile-btn"><button class="btn btn-plein" id="btn-suite">Rencontre suivante</button><button class="btn btn-lien" id="btn-voir-carnet">Voir le carnet</button><button class="btn btn-lien" id="btn-fin-accueil">Accueil</button></div>' + lienSignaler(e);
    $('#btn-suite').onclick = nouveauMystere;
    $('#btn-voir-carnet').onclick = afficherCarnet;
    $('#btn-fin-accueil').onclick = versAccueil;
    brancherFormulaire('#lien-signaler');
    window.scrollTo({ top: 0 });
    flecheSuite();
    if (!curieuxVenu && auSort(CHANCE_REACTION)) prevoirTete('deception');
  }

  // ================= La carte d'espèce =================
  function htmlCarte(e) {
    const g = GROUPES[e.groupe] || { nom: e.groupe, couleur: '#56615A' };
    const rar = RARETES[e.rarete];
    return '<div class="carte-espece ' + e.rarete + '">' +
      (e.rarete !== 'commun' ? '<span class="badge">' + ETOILE + rar.nom + '</span>' : '') +
      '<div class="dedans"><div class="bandeau" style="--g:' + g.couleur + '"><span>' + esc(g.nom) + '</span><span class="numero">' + num3(e.n) + '</span></div>' +
      '<div class="ph"><img src="' + esc(e.photo) + '" alt="' + esc(e.nom) + '" draggable="false"></div>' +
      '<div class="infos"><p class="nom">' + esc(e.nom) + '</p><p class="sci">' + esc(e.sci) + '</p>' +
      '<div class="reperes">' + e.reperes.slice(0, 3).map((r) => '<span>' + esc(r) + '</span>').join('') + '</div></div>' +
      (e.credit ? '<div class="credit-carte">Photo : ' + esc(e.credit) + '</div>' : '') +
      '</div></div>';
  }

  function htmlDosTrace(e) {
    const c = S.carnet[e.id] || {};
    const fait = e.faits[0];
    return '<div class="dos-trace" style="--cadre:' + (e.rarete === 'commun' ? '#FFFFFF' : RARETES[e.rarete].couleur) + '"><div class="dedans">' +
      '<h3>Ma trace</h3>' +
      '<div class="ligne"><span>Trouvée le</span><span>' + esc(dateCourte(c.date)) + '</span></div>' +
      '<div class="ligne"><span>Indices lus</span><span>' + (c.indicesLus || '?') + ' sur ' + (c.indicesTotal || nbIndices(e)) + '</span></div>' +
      '<div class="ligne"><span>Indice gagnant</span><span>' + esc(c.gagnant || '') + '</span></div>' +
      '<div class="ligne"><span>Mode de réponse</span><span>' + esc(NOM_MODE[c.mode] || '') + '</span></div>' +
      '<div class="ligne"><span>Points</span><span>' + (c.points || 0) + '</span></div>' +
      '<div class="ligne"><span>Rareté</span><span>' + RARETES[e.rarete].nom + '</span></div>' +
      (fait ? '<div class="fait-carte"><b>Fait étonnant.</b> ' + esc(fait) + '</div>' : '') +
      '</div></div>';
  }

  // ================= Moment de découverte =================
  function lancerDecouverte(e, apres) {
    rangerTete();
    const d = $('#decouverte'), rar = RARETES[e.rarete];
    const mobile = window.innerWidth < 600;
    d.className = 'decouverte';
    d.innerHTML = '<div class="lueur"></div><div class="bravo"><b>Bravo !</b><span>C’est la bonne réponse.</span></div><div class="scene"><div class="dos"><div class="dedans"><div class="medaillon">?</div><div class="marque">BESTIO</div></div></div>' + htmlCarte(e) + '</div>' +
      '<div class="titre-fete ' + e.rarete + '"></div><button class="btn btn-plein continuer">Continuer</button><div class="flash"></div><div class="aide">Touchez pour passer</div>';
    d.hidden = false;
    document.body.classList.add('en-decouverte');
    const dos = d.querySelector('.dos'), scene = d.querySelector('.scene'), titre = d.querySelector('.titre-fete');
    const lueur = d.querySelector('.lueur'), flash = d.querySelector('.flash'), cont = d.querySelector('.continuer'), aide = d.querySelector('.aide');
    let fini = false, ouvert = false, raf = 0;
    const minuteurs = [];
    const plus = (fn, ms) => minuteurs.push(setTimeout(fn, ms));

    // 0) « Bravo ! » arrive d'abord, la carte se pose ; puis 1) le frisson : de plus en plus fort et rapide,
    //    sans pause, jusqu'à l'ouverture.
    const BRAVO_MS = 650;
    let t0 = 0, phase = 0, avant = 0;
    // La rareté qui monte (décidé par Aubin le 29/11/2026) : la secousse est la même pour toutes les cartes
    // au début ; la lueur et le cadre partent du blanc et montent cran par cran (bleu à 0,5 s, violet à 1 s,
    // doré à 1,6 s) jusqu'à la vraie rareté. On ne sait jamais où ça va s'arrêter.
    const NIVEAUX = ['commun', 'rare', 'epique', 'legendaire'];
    const CRANS = [0, 500, 1000, 1600];                       // moment de chaque cran (ms)
    const CIBLE = NIVEAUX.indexOf(e.rarete);
    const COULEURS = ['#FFFFFF', '#3A7BD5', '#8A4FD6', '#D6A028'];
    const LUEURS = ['rgba(126,214,160,.25)', 'rgba(58,123,213,.38)', 'rgba(138,79,214,.42)', 'rgba(214,160,40,.5)'];
    const AMPLI = [[0, 0.6], [500, 3], [1000, 6], [1600, 10], [2500, 17]];   // force de la secousse selon le temps
    function ampli(ms) {
      for (let i = 1; i < AMPLI.length; i++) if (ms <= AMPLI[i][0]) { const [x0, y0] = AMPLI[i - 1], [x1, y1] = AMPLI[i]; return y0 + (y1 - y0) * (ms - x0) / (x1 - x0); }
      return AMPLI[AMPLI.length - 1][1];
    }
    let niveau = 0;
    function monterDUnCran(n) {
      niveau = n;
      dos.style.background = COULEURS[n];
      onde(COULEURS[n]);
      eclats(4 + 2 * n, [COULEURS[n]]);
      flash.animate([{ opacity: 0.35 }, { opacity: 0 }], { duration: 200, easing: 'ease-out' });
      if (navigator.vibrate) { try { navigator.vibrate(20 + 10 * n); } catch (er) { /* rien */ } }
    }
    function secouer(t) {
      const ms = t - t0, dt = (t - avant) / 1000; avant = t;
      const fin = rar.secousse;
      // nouveau cran ?
      while (niveau < CIBLE && ms >= CRANS[niveau + 1]) monterDUnCran(niveau + 1);
      const k = Math.min(1, ms / 2500);                      // même montée pour toutes les raretés
      phase += dt * (18 + 52 * k * k);
      const a = ampli(ms);
      dos.style.transform = 'translate(' + (a * Math.sin(phase)).toFixed(2) + 'px,' + (a * 0.35 * Math.cos(phase * 1.7)).toFixed(2) + 'px) rotate(' + (a * 0.45 * Math.sin(phase * 1.3)).toFixed(2) + 'deg) scale(' + (1 + 0.06 * k) + ')';
      const lueurNiv = LUEURS[niveau];
      dos.style.boxShadow = '0 10px 30px rgba(0,0,0,.18), 0 0 ' + Math.round(20 + 50 * k) + 'px ' + lueurNiv;
      lueur.style.background = 'radial-gradient(circle, ' + lueurNiv + ' 0%, transparent 65%)';
      lueur.style.opacity = String(Math.min(1, 0.3 + k));
      if (ms < fin) raf = requestAnimationFrame(secouer); else ouvrir();
    }
    plus(() => { if (!ouvert) { t0 = avant = performance.now(); raf = requestAnimationFrame(secouer); } }, BRAVO_MS);

    // 2) « Paf » : la carte s'ouvre d'un coup sec.  3) La fête.
    function ouvrir() {
      if (ouvert) return; ouvert = true;
      cancelAnimationFrame(raf);
      d.classList.add('ouverte');
      compterPoints();
      flash.animate([{ opacity: 0.9 }, { opacity: 0 }], { duration: 260, easing: 'ease-out' });
      if (navigator.vibrate) { try { navigator.vibrate(e.rarete === 'legendaire' ? [40, 30, 80] : 35); } catch (er) { /* rien */ } }
      feter();
    }

    function feter() {
      const r = e.rarete;
      const n = (x) => Math.round(mobile ? x * 0.6 : x);
      if (r === 'commun') { eclats(6, ['#7ED6A0', '#3FA171']); titreFete('+1', 150); plus(finir, 1100); }
      if (r === 'rare') { onde('#3A7BD5'); eclats(8, ['#8FB8F0', '#3A7BD5']); confettis(n(18), ['#3A7BD5', '#8FB8F0', '#2F68BC']); titreFete('Rare !', 150); plus(finir, 1500); }
      if (r === 'epique') {
        trembler(); onde('#8A4FD6'); eclats(10, ['#C9A6F5', '#8A4FD6']); confettis(n(45), ['#8A4FD6', '#B48AEB', '#5E2EA8']); etoiles(n(10), '#8A4FD6');
        titreFete('Épique !', 200); plus(finir, 2000);
      }
      if (r === 'legendaire') {
        const ray = document.createElement('div'); ray.className = 'rayons'; d.insertBefore(ray, scene);
        ray.animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 700, easing: 'ease-out', fill: 'forwards' });
        lueur.style.background = 'radial-gradient(circle, rgba(214,160,40,.45) 0%, transparent 65%)';
        trembler(); plus(trembler, 600); onde('#D6A028'); plus(() => onde('#FFD66B'), 300);
        eclats(12, ['#FFD66B', '#D6A028']);
        confettis(n(110), ['#D6A028', '#F2C14E', '#B8860B', '#E9B949']); plus(() => confettis(n(60), ['#D6A028', '#F2C14E', '#B8860B']), 700);
        etoiles(n(16), '#D6A028'); plus(() => etoiles(n(10), '#F2C14E'), 900);
        titreFete('LÉGENDAIRE !', 250); plus(finir, 2700);
      }
    }
    function titreFete(t, ms) { plus(() => { titre.textContent = t; titre.classList.add('vu'); }, ms); }
    function trembler() { const app = d; app.classList.remove('tremble'); void app.offsetWidth; app.classList.add('tremble'); }
    function particule(html, style) { const p = document.createElement('div'); p.className = 'particule'; p.innerHTML = html || ''; Object.assign(p.style, style); d.appendChild(p); return p; }
    function eclats(nb, couleurs) {
      for (let i = 0; i < nb; i++) {
        const ang = (i / nb) * Math.PI * 2 + Math.random() * 0.3, dist = 150 + Math.random() * 60;
        const p = particule('', { width: '6px', height: '22px', borderRadius: '3px', background: couleurs[i % couleurs.length], marginLeft: '-3px', marginTop: '-11px' });
        const rot = ang * 180 / Math.PI + 90;
        p.animate([
          { transform: 'rotate(' + rot + 'deg) translateY(0) scaleY(.4)', opacity: 1 },
          { transform: 'translate(' + Math.cos(ang) * dist + 'px,' + Math.sin(ang) * dist + 'px) rotate(' + rot + 'deg) scaleY(1)', opacity: 0 }
        ], { duration: 650, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'forwards' });
      }
    }
    function onde(couleur) {
      const p = particule('', { width: '120px', height: '120px', marginLeft: '-60px', marginTop: '-60px', borderRadius: '50%', border: '4px solid ' + couleur });
      p.animate([{ transform: 'scale(.6)', opacity: 0.9 }, { transform: 'scale(5)', opacity: 0 }], { duration: 900, easing: 'ease-out', fill: 'forwards' });
    }
    function confettis(nb, couleurs) {
      const H = window.innerHeight, W = window.innerWidth;
      for (let i = 0; i < nb; i++) {
        const w = 6 + Math.random() * 6, p = particule('', { width: w + 'px', height: (w * 0.55) + 'px', background: couleurs[i % couleurs.length], borderRadius: '1px' });
        const x0 = (Math.random() - 0.5) * 80, y0 = (Math.random() - 0.5) * 60;
        const vx = (Math.random() - 0.5) * W * 0.9, up = -(120 + Math.random() * H * 0.35);
        const dur = 1600 + Math.random() * 1400, rot = (Math.random() - 0.5) * 1440;
        p.animate([
          { transform: 'translate(' + x0 + 'px,' + y0 + 'px) rotate(0)', opacity: 1 },
          { transform: 'translate(' + (x0 + vx * 0.6) + 'px,' + (y0 + up) + 'px) rotate(' + rot * 0.4 + 'deg)', opacity: 1, offset: 0.3 },
          { transform: 'translate(' + (x0 + vx) + 'px,' + (H * 0.6) + 'px) rotate(' + rot + 'deg)', opacity: 0.9 }
        ], { duration: dur, easing: 'cubic-bezier(.2,.6,.5,1)', fill: 'forwards' });
      }
    }
    function etoiles(nb, couleur) {
      for (let i = 0; i < nb; i++) {
        const p = particule('<svg viewBox="0 0 24 24" width="18" height="18"><path fill="' + couleur + '" d="M12 2l2 7.5L22 12l-8 2.5L12 22l-2-7.5L2 12l8-2.5z"/></svg>', { marginLeft: '-9px', marginTop: '-9px' });
        const x = (Math.random() - 0.5) * Math.min(window.innerWidth, 520), y = (Math.random() - 0.5) * Math.min(window.innerHeight, 640);
        p.animate([{ transform: 'translate(' + x + 'px,' + y + 'px) scale(0)', opacity: 0 }, { transform: 'translate(' + x + 'px,' + y + 'px) scale(1.3)', opacity: 1, offset: 0.4 }, { transform: 'translate(' + x + 'px,' + y + 'px) scale(0)', opacity: 0 }],
          { duration: 900 + Math.random() * 700, delay: Math.random() * 600, easing: 'ease-in-out', fill: 'forwards' });
      }
    }

    function finir() {
      if (fini) return; fini = true;
      aide.style.display = 'none';
      if (!titre.textContent) { titre.textContent = { commun: '+1', rare: 'Rare !', epique: 'Épique !', legendaire: 'LÉGENDAIRE !' }[e.rarete]; }
      titre.classList.add('vu'); cont.classList.add('vu');
    }
    function passer() {
      // Toucher pendant l'animation : on va directement à la carte ouverte.
      if (!ouvert) { ouvert = true; cancelAnimationFrame(raf); d.classList.add('ouverte'); compterPoints(); }
      minuteurs.forEach(clearTimeout);
      d.querySelectorAll('.particule').forEach((p) => p.remove());
      d.classList.remove('tremble');
      finir();
    }
    function fermer() {
      minuteurs.forEach(clearTimeout);
      const fin = () => { document.body.classList.remove('en-decouverte'); d.hidden = true; d.innerHTML = ''; d.className = 'decouverte'; apres(); };
      if (e.rarete === 'legendaire') {
        // vol vers le logo (le carnet est dans l'accueil, derrière le logo)
        const carte = d.querySelector('.scene'), cible = $('#btn-accueil').getBoundingClientRect(), dep = carte.getBoundingClientRect();
        const dx = cible.left + cible.width / 2 - (dep.left + dep.width / 2), dy = cible.top + cible.height / 2 - (dep.top + dep.height / 2);
        titre.style.opacity = '0'; cont.style.opacity = '0';
        carte.animate([{ transform: 'none' }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.08) rotate(-20deg)', opacity: 0.3 }], { duration: 650, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' }).onfinish = fin;
      } else fin();
    }
    d.onclick = (ev) => {
      if (ev.target.closest('.continuer')) { if (fini) fermer(); return; }
      if (!fini) passer();
    };
  }

  // ================= Écran : trouvé =================
  function faitManque(e, lus) {
    const nonLu = e.piste.slice(lus).find((s) => s.indice === 'fait');
    if (nonLu) return nonLu.texte;
    // On compare le niveau du fait, pas ses mots : la piste le dit en « je », la fiche de Myriade à la 3e personne (24/12/2026).
    const dejaLus = e.piste.slice(0, lus).filter((s) => s.indice === 'fait').map((s) => s.niveau);
    const reste = ['bronze', 'argent', 'or'].filter((n) => !dejaLus.includes(n) && e.fiche['etonnant_' + n]);
    return reste.length ? e.fiche['etonnant_' + reste[0]] : null;
  }

  // ================= Partager (22/12/2026) =================
  // Le message ne donne jamais le nom de l'animal.
  function messageTrouve(r) {
    const rar = PAR_ID[r.id].rarete;
    return 'J’ai trouvé un animal' + (rar && rar !== 'commun' ? ' ' + RARETES[rar].nom.toLowerCase() : '') + ' en ' + pluriel(r.lus, 'indice') + ' sur Bestio. À vous !';
  }
  // Le partage du téléphone ; s'il n'existe pas ou ne marche pas, le message et le lien sont copiés.
  async function partager(message) {
    if (navigator.share) {
      try { await navigator.share({ text: message, url: LIEN_JEU }); return; }
      catch (er) { if (er && (er.name === 'AbortError' || er.name === 'InvalidStateError')) return; }   // annulé, ou partage déjà ouvert : rien à dire
    }
    bulle(await copier(message + ' ' + LIEN_JEU) ? 'Lien copié' : 'Copie impossible sur cet appareil');
  }
  async function copier(texte) {
    try { await navigator.clipboard.writeText(texte); return true; } catch (er) { /* on essaie l'ancienne méthode */ }
    const z = document.createElement('textarea');
    z.value = texte; z.setAttribute('readonly', ''); z.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(z); z.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (er) { /* rien */ }
    z.remove();
    return ok;
  }

  // ================= Nous écrire et signaler une erreur (25/12/2026) =================
  // Le formulaire s'ouvre dans un autre onglet, ses cases cachées déjà remplies. Rien n'est envoyé tant que le joueur n'envoie pas.
  function lienFormulaire(endroit, cases) {
    const p = new URLSearchParams(Object.assign({ endroit: endroit }, cases, { version: 'Bestio ' + VERSION.split(' ')[0] }));
    return LIEN_AVIS + (LIEN_AVIS.includes('?') ? '&' : '?') + p.toString();
  }
  function lienSignaler(e) {
    return !LIEN_AVIS ? '' : '<p class="signaler"><a id="lien-signaler" href="' + esc(lienFormulaire('fiche', { espece: e.nom, nom_scientifique: e.sci })) + '" target="_blank" rel="noopener">Signaler une erreur</a></p>';
  }
  function brancherFormulaire(sel) {
    const a = $(sel);
    if (a) a.onclick = (ev) => { if (navigator.onLine === false) { ev.preventDefault(); bulle('Il faut une connexion pour nous écrire'); } };
  }

  // La petite flèche en bas de l'écran (23/12/2026, demandée par Aubin) : elle montre qu'il y a une suite plus bas.
  // La toucher descend d'un écran ; elle s'efface dès qu'on est descendu un peu, ou s'il n'y a rien à voir dessous.
  function flecheSuite() {
    const boite = document.createElement('div');
    boite.className = 'fleche-suite cachee';
    boite.innerHTML = '<button aria-label="Voir la suite">' + ico('bas') + '</button>';
    $('#ecran').appendChild(boite);
    const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    boite.firstChild.onclick = () => window.scrollBy({ top: window.innerHeight * 0.7, behavior: calme ? 'auto' : 'smooth' });
    let guet = null;
    const voir = () => {
      if (!boite.isConnected) {                      // on a changé d'écran : la flèche est partie avec lui
        ['scroll', 'resize'].forEach((x) => window.removeEventListener(x, voir));
        if (guet) guet.disconnect();
        return;
      }
      const reste = document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
      const cachee = window.scrollY > 40 || reste < 60;
      boite.classList.toggle('cachee', cachee);
      boite.firstChild.tabIndex = cachee ? -1 : 0;
    };
    ['scroll', 'resize'].forEach((x) => window.addEventListener(x, voir, { passive: true }));
    if (window.ResizeObserver) { guet = new ResizeObserver(voir); guet.observe($('#app')); }   // la page grandit (photo, niveau)
    voir();
  }

  function afficherTrouve(r) {
    const e = PAR_ID[r.id], c = S.carnet[e.id];
    const fait = faitManque(e, r.lus);
    $('#ecran').innerHTML =
      '<div class="fin-tete"><h2>Trouvé !</h2><p class="reponse">C’était bien ' + esc(avecArticle(e)) + '.</p></div>' +
      htmlCarte(e) +
      '<div class="gain"><span class="bulle">+' + r.points + ' pts</span><span class="bulle">' + NOM_MODE[r.mode] + ' · ' + (r.presque ? 'moitié des points' : pointsBase(r.lus) + ' × ' + MULTI[r.mode]) + '</span><span class="bulle">' + c.indicesLus + ' indice' + (c.indicesLus > 1 ? 's' : '') + ' lu' + (c.indicesLus > 1 ? 's' : '') + '</span>' +
      (S.illimite ? '' : '<span class="bulle vie-gardee">' + ico('coeur', 'petit') + 'Vie gardée</span>') + '</div>' +
      '<div id="bloc-niveau"></div>' +
      (fait ? '<div class="section-titre" style="color:var(--dore)">' + ico('fait') + 'Le fait étonnant que vous avez manqué</div><div class="liste-indices"><div class="mini-indice fait"><p>' + esc(fait) + '</p></div></div>' : '') +
      blocApprendre(e, r.lus, fait) +
      '<div class="actions-fin pile-btn"><button class="btn btn-plein" id="btn-suite">Rencontre suivante</button><button class="btn btn-doux" id="btn-voir-fiche">Voir sa fiche complète</button><button class="btn btn-lien" id="btn-partager">' + ico('partager', 'petit') + 'Partager</button><button class="btn btn-lien" id="btn-voir-carnet">Voir le carnet</button><button class="btn btn-lien" id="btn-fin-accueil">Accueil</button></div>' + lienSignaler(e);
    brancherFormulaire('#lien-signaler');
    $('#btn-suite').onclick = nouveauMystere;
    $('#btn-partager').onclick = () => partager(messageTrouve(r));
    $('#btn-voir-carnet').onclick = afficherCarnet;
    $('#btn-fin-accueil').onclick = versAccueil;
    $('#btn-voir-fiche').onclick = () => afficherFiche(e, () => afficherTrouve(r));
    window.scrollTo({ top: 0 });
    // La joie : pas au retour de la fiche complète, ni quand un choix de lieu ou de famille va s'ouvrir juste après.
    const joie = !r.niveauVu && !curieuxVenu && momentsPour(nbTrouves()) === momentsPour(r.trouvesAvant) && auSort(CHANCE_REACTION);
    avancerNiveau(r);
    flecheSuite();
    if (joie) prevoirTete('joie');
  }

  // ================= Le niveau à l'écran et le moment d'ouverture (22/12/2026) =================
  function pluriel(n, mot) { return n + ' ' + mot + (n > 1 ? 's' : ''); }
  // La phrase dit la prochaine ouverture : le lieu à mi-chemin, puis ce qu'ouvre le niveau suivant (23/12/2026).
  function htmlNiveau(nb) {
    const n = niveauPour(nb), bas = animauxPour(n), haut = animauxPour(n + 1);
    const encore = (x) => 'Encore ' + (x > 1 ? x + ' animaux' : 'un animal') + ' avant ';
    const avantMoitie = bas + moitieNiveau(n) - nb, milieu = avantMoitie > 0 ? ceQuOuvre(2 * (n - 1)) : null, type = ceQuOuvre(2 * n - 1);
    return '<div class="niveau-tete"><b>Niveau ' + n + '</b><span>' + (nb - bas) + ' / ' + (haut - bas) + '</span></div>' +
      '<div class="barre"><div style="width:' + (100 * (nb - bas) / (haut - bas)) + '%"></div></div>' +
      '<p>' + (milieu ? encore(avantMoitie) + (milieu === 'lieu' ? 'un nouveau lieu' : 'une nouvelle famille')
        : encore(haut - nb) + 'le niveau ' + (n + 1) + (type ? ', qui ouvre ' + (type === 'lieu' ? 'un lieu' : 'une famille') : '')) + '.</p>';
  }
  // Sur l'accueil : le niveau en une seule ligne, sans phrase (22/12/2026, choix d'Aubin).
  function ligneNiveau(nb) {
    const n = niveauPour(nb), bas = animauxPour(n), haut = animauxPour(n + 1);
    return '<div class="accueil-niveau"><b>Niveau ' + n + '</b><div class="barre"><div style="width:' + (100 * (nb - bas) / (haut - bas)) + '%"></div></div><span>' + (nb - bas) + ' / ' + (haut - bas) + '</span></div>';
  }
  function boutonOuvertures() {
    const n = ouverturesAFaire();
    return n ? '<button class="btn btn-ouvrir" id="btn-ouvrir">' + pluriel(n, 'ouverture') + ' à choisir</button>' : '';
  }
  // Fin d'une rencontre gagnée : la barre avance ; si un niveau est passé, il s'affiche. Puis le choix s'ouvre (niveau ou mi-niveau).
  function avancerNiveau(r) {
    const boite = $('#bloc-niveau'), nb = nbTrouves();
    const finale = (passe) => {
      const n = niveauJoueur();
      boite.innerHTML = '<div class="niveau' + (passe ? ' passe' : '') + '">' + (passe ? '<p class="niveau-passe">Niveau ' + n + '</p>' : '') + htmlNiveau(nb) + boutonOuvertures() + '</div>';
      const b = $('#btn-ouvrir'); if (b) b.onclick = () => ouvrirOuverture(() => finale(false));
    };
    if (r.niveauVu) return finale(false);            // on revient de la fiche complète : pas d'animation deux fois
    r.niveauVu = true;
    const passe = niveauPour(nb) > niveauPour(r.trouvesAvant), ouvre = momentsPour(nb) > momentsPour(r.trouvesAvant);
    boite.innerHTML = '<div class="niveau">' + htmlNiveau(r.trouvesAvant) + '</div>';
    const b = animauxPour(niveauPour(r.trouvesAvant)), h = animauxPour(niveauPour(r.trouvesAvant) + 1);
    const encoreLa = () => boite.isConnected;
    setTimeout(() => { if (encoreLa()) boite.querySelector('.barre div').style.width = (100 * (nb - b) / (h - b)) + '%'; }, 350);
    setTimeout(() => {
      if (!encoreLa()) return;
      finale(passe);
      if (ouvre && ouverturesAFaire()) setTimeout(() => { if (encoreLa() && $('#decouverte').hidden && !document.querySelector('.feuille.ouverte') && $('#btn-ouvrir')) $('#btn-ouvrir').click(); }, 1100);
    }, 1150);
  }

  // Trois silhouettes pour une famille ou un lieu, d'animaux bien différents (genres différents, familles différentes pour un lieu).
  function silhouettesPour(liste, lieu) {
    const vus = new Set(), res = [];
    for (const e of melanger(liste)) {
      const cle = lieu ? e.fj : e.sci.split(' ')[0];
      if (!e.silhouette || vus.has(cle)) continue;
      vus.add(cle); res.push(e.silhouette);
      if (res.length === 3) break;
    }
    return '<span class="ouv-sils">' + res.map((x) => '<img src="' + esc(x) + '" alt="" draggable="false">').join('') + '</span>';
  }

  // Le choix : des cartes à retourner (façon A, choix d'Aubin du 22/12/2026), en pleine page comme la découverte d'un animal.
  // Elles arrivent, frémissent, se retournent une à une ; on touche celle qu'on garde. Toucher ailleurs passe l'animation.
  // apres : ce qu'on redessine à la fin. enAvance : tout l'ouvert est trouvé, on ouvre sans attendre le niveau.
  function ouvrirOuverture(apres, enAvance) {
    rangerTete();
    const d = $('#decouverte'), o = ouvertureEnCours();
    let vivant = true, vite = window.matchMedia('(prefers-reduced-motion: reduce)').matches, pris = false;
    const fermer = () => { vivant = false; document.body.classList.remove('en-ouverture'); d.hidden = true; d.innerHTML = ''; d.className = 'decouverte'; d.onclick = null; apres(); };
    if (!o || !(enAvance || ouverturesAFaire())) return fermer();
    fermerFeuille();
    const lieu = o.type === 'lieu', pas = pasDuDernier(), une = o.choix.length === 1;
    const infos = o.choix.map((k) => {
      const tous = ESP.filter((e) => (lieu ? e.lieu : e.fj) === k), dedans = tous.filter((e) => (lieu ? familleOuverte(e.fj) : lieuOuvert(e.lieu)));
      const n = dedans.filter((e) => !estTrouvee(e)).length;
      return { k: k, nom: (lieu ? LIEUX : FAMILLES)[k].nom, n: n, compte: !n ? 'Aucun animal pour l’instant' : n > 1 ? n + ' nouveaux animaux' : '1 nouvel animal',
        distance: !lieu ? '' : pas(k) === 1 ? 'Tout près' : pas(k) >= PAS_LOIN ? 'Très loin' : '', sils: silhouettesPour(dedans.length ? dedans : tous, lieu) };
    });
    // Moment impair : le passage d'un niveau, on dit lequel. Moment pair : à mi-chemin, on dit ce qui s'ouvre.
    const titre = enAvance ? 'La suite' : o.moment % 2 ? 'Niveau ' + o.niveau : lieu ? 'Un lieu à ouvrir' : 'Une famille à ouvrir';
    const consigne = !enAvance && o.moment % 2 === 0 ? (une ? (lieu ? 'C’est le dernier' : 'C’est la dernière') : 'Touchez la carte de votre choix')
      : (une ? 'Voici ' : 'Choisissez ') + (lieu ? 'un lieu' : 'une famille') + ' à ouvrir';
    d.className = 'decouverte ouverture';
    d.innerHTML = '<div class="ouv"><div class="ouv-tete"><h2>' + titre + '</h2><p>' + consigne + '</p></div>' +
      '<div class="ouv-jeu' + (infos.length > 2 ? ' quatre' : une ? ' seule' : '') + '">' + infos.map((x, i) => '<button class="ouv-carte" data-i="' + i + '" disabled aria-label="' + esc([x.nom, x.distance, x.compte].filter(Boolean).join(', ')) + '"><span class="ouv-tourne">' +
        '<span class="ouv-dos"><span><em>?</em></span></span><span class="ouv-face' + (lieu ? ' lieu' : '') + '">' + x.sils + '<b>' + esc(x.nom) + '</b><small>' + x.compte + '</small>' + (x.distance ? '<em class="ouv-distance">' + x.distance + '</em>' : '') + '</span></span></button>').join('') + '</div>' +
      '<button class="btn btn-lien" id="btn-plus-tard">Plus tard</button></div>';
    d.hidden = false; d.scrollTop = 0;
    document.body.classList.add('en-ouverture');
    const cartes = [...d.querySelectorAll('.ouv-carte')];
    const anime = (el, pas, duree, delai, courbe) => el.animate(pas, { duration: vite ? 1 : duree, delay: vite ? 0 : delai || 0, easing: courbe || 'ease-out', fill: 'both' }).finished.catch(() => {});
    const attendre = (ms) => new Promise((fin) => { const t0 = performance.now(); (function voir() { if (vite || !vivant || performance.now() - t0 >= ms) fin(); else setTimeout(voir, 20); })(); });
    const passer = () => { vite = true; d.getAnimations({ subtree: true }).forEach((x) => { try { x.finish(); } catch (er) { /* animation sans fin */ } }); };
    d.onclick = (ev) => { if (!ev.target.closest('button:not(:disabled)')) passer(); };
    $('#btn-plus-tard').onclick = fermer;

    (async () => {
      await Promise.all(cartes.map((c, i) => anime(c, [{ transform: 'translateY(80vh) rotate(12deg)' }, { transform: 'none' }], 400, i * 70, 'cubic-bezier(.2,.9,.3,1.1)')));
      if (!vivant) return;
      const frisson = Array.from({ length: 15 }, (_, i) => { const s = i % 2 ? 1 : -1; return { transform: i === 14 ? 'none' : 'translateX(' + s * i * 0.6 + 'px) rotate(' + s * i * 0.22 + 'deg)' }; });
      await Promise.all(cartes.map((c) => anime(c, frisson, 600, 0, 'linear')));
      const tours = [];
      for (const c of cartes) {
        if (!vivant) return;
        tours.push(anime(c.firstChild, [{ transform: 'none' }, { transform: 'scale(1.12) rotateY(100deg)' }, { transform: 'rotateY(180deg)' }], 480));
        await attendre(cartes.length > 2 ? 150 : 300);
      }
      await Promise.all(tours);
      if (!vivant) return;
      cartes.forEach((c) => { c.disabled = false; c.onclick = (ev) => { ev.stopPropagation(); choisir(c); }; });
    })();

    async function choisir(c) {
      if (pris) return;
      const x = infos[+c.dataset.i];
      if (!ouvrir(o.type, x.k)) return ouvrirOuverture(apres, enAvance);
      pris = true;                                 // déjà enregistré : fermer la page pendant l'animation ne perd rien
      $('#btn-plus-tard').style.visibility = 'hidden';
      cartes.forEach((y, i) => { y.disabled = true; if (y !== c) anime(y, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(80vh) rotate(' + (i % 2 ? 25 : -25) + 'deg)', opacity: 0.2 }], 520, 0, 'ease-in'); });
      if (navigator.vibrate) { try { navigator.vibrate(35); } catch (er) { /* rien */ } }
      await anime(c, [{ transform: 'none' }, { transform: 'scale(1.12)' }, { transform: 'scale(1.06)' }], 620);
      if (vivant) montrerOuvert(x);
    }

    function montrerOuvert(x) {
      const reste = ouverturesAFaire();
      d.innerHTML = '<div class="ouv ouv-fin"><p>' + (lieu ? 'Nouveau lieu' : 'Nouvelle famille') + '</p>' + x.sils + '<h2>' + esc(x.nom) + '</h2>' +
        '<p>' + (!estCochee(lieu ? 'ou' : 'quoi', x.k) ? x.compte + '. Pour ' + (x.n > 1 ? 'les' : 'le') + ' rencontrer, cochez ' + (lieu ? 'ce lieu dans « Où »' : 'cette famille dans « Qui »') + '.'
          : (x.n > 1 ? x.n + ' nouveaux animaux peuvent' : x.n ? '1 nouvel animal peut' : 'Ses animaux pourront') + ' arriver dans vos rencontres.') + '</p>' +
        '<div class="pile-btn">' + (reste ? '<button class="btn btn-plein" id="btn-ouverture-suite">Ouverture suivante (' + reste + ')</button><button class="btn btn-lien" id="btn-ouvert-ok">Plus tard</button>'
          : '<button class="btn btn-plein" id="btn-ouvert-ok">Continuer</button>') + '</div></div>';
      d.scrollTop = 0;
      if (reste) $('#btn-ouverture-suite').onclick = () => { vivant = false; ouvrirOuverture(apres); };
      $('#btn-ouvert-ok').onclick = fermer;
      if (vite) return;
      const rebond = 'cubic-bezier(.2,1.6,.4,1)';
      anime(d.querySelector('h2'), [{ transform: 'scale(.5)', opacity: 0 }, { transform: 'none', opacity: 1 }], 450, 0, rebond);
      d.querySelectorAll('.ouv-sils img').forEach((im, i) => anime(im, [{ transform: 'translateY(60px) scale(.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], 500, 200 + i * 160, rebond));
      const jeter = (style, pas, duree) => { const p = document.createElement('div'); p.className = 'particule'; Object.assign(p.style, style); d.appendChild(p); p.animate(pas, { duration: duree, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'forwards' }).onfinish = () => p.remove(); };
      jeter({ width: '120px', height: '120px', margin: '-60px', borderRadius: '50%', border: '4px solid #D6A028' }, [{ transform: 'scale(.4)', opacity: 0.9 }, { transform: 'scale(4.5)', opacity: 0 }], 800);
      for (let i = 0; i < 26; i++) {
        const ang = i / 26 * Math.PI * 2, dist = 120 + Math.random() * 110;
        jeter({ width: '8px', height: (i % 2 ? 8 : 16) + 'px', borderRadius: '3px', background: ['#1F6B45', '#D6A028', '#7ED6A0'][i % 3] },
          [{ transform: 'none', opacity: 1 }, { transform: 'translate(' + Math.cos(ang) * dist + 'px,' + Math.sin(ang) * dist + 'px) rotate(' + Math.random() * 500 + 'deg)', opacity: 0 }], 900 + Math.random() * 400);
      }
    }
  }

  // Tout ce qui est ouvert est trouvé, mais pas tout le jeu : on le dit et on propose d'ouvrir la suite, même avant le niveau.
  function afficherOuvertEpuise() {
    $('#ecran').innerHTML = '<div class="vide-total"><h2>Tout est trouvé ici !</h2><p>Vous avez trouvé tous les animaux ouverts. Ouvrez la suite pour continuer.</p>' +
      '<div class="pile-btn"><button class="btn btn-plein" id="btn-suite-ouvrir">Ouvrir la suite</button><button class="btn btn-lien" id="btn-epuise-accueil">Accueil</button></div></div>';
    $('#btn-suite-ouvrir').onclick = () => ouvrirOuverture(versAccueil, true);
    $('#btn-epuise-accueil').onclick = versAccueil;
    window.scrollTo({ top: 0 });
  }

  // ================= Abandon (29/11/2026, règle d'Aubin) =================
  // Pas de reprise : une rencontre pas finie est abandonnée (retour à l'accueil, page fermée ou rechargée).
  // Abandonner coûte une vie (comme une rencontre ratée). L'espèce attend comme une ratée
  // avant de revenir (sinon on pourrait lire ses indices, abandonner et la retrouver aussitôt).
  // Depuis le 22/12/2026, elle est aussi notée « vue » dans le carnet si un indice a été lu.
  // Quitter pendant l'annonce, avant le premier indice, ne coûte rien.
  function abandonner() {
    const p = S.partie; if (!p) return;
    for (const k in S.attente) { S.attente[k] -= 1; if (S.attente[k] <= 0) delete S.attente[k]; }
    if (PAR_ID[p.id]) { S.attente[p.id] = ATTENTE_RATEE; S.dernier = p.id; }
    if (p.commence && PAR_ID[p.id] && !estTrouvee(PAR_ID[p.id])) {
      const avant = S.carnet[p.id];
      S.carnet[p.id] = { etat: 'vu', date: new Date().toISOString(), fois: ((avant && avant.fois) || 0) + 1 };
    }
    if (p.commence) perdreVie();
    S.partie = null;
    sauver(); majEntete();
  }
  let abandonArme = 0;
  function versAccueil() {
    if (S.partie && document.querySelector('.carte-indice')) {
      // deux touchers pour abandonner, pour ne pas perdre une vie par mégarde
      if (Date.now() - abandonArme > 3000) { abandonArme = Date.now(); return bulle('Touchez encore le logo pour abandonner (une vie perdue)'); }
      abandonArme = 0;
    }
    abandonner();
    afficherAccueil();
  }

  // ================= Écran d'accueil (le menu, 29/11/2026, choix d'Aubin) =================
  // À l'ouverture et en touchant le logo : jouer, le carnet, les vies, les options.
  function afficherAccueil(garderFeuille) {
    if (garderFeuille !== true) fermerFeuille();
    majVies();
    const nT = ESP.filter((e) => S.carnet[e.id] && S.carnet[e.id].etat === 'trouve').length;
    const plein = S.vies.n >= VIES_MAX;
    lireChoixAccueil();
    const ouQuoi = '<div class="ou-quoi">' +
      '<button class="oq" id="acc-ou"><span class="oq-t">Où</span><span class="oq-v">' + esc(libelleChoix('ou')) + '</span><span class="oq-fl" aria-hidden="true">›</span></button>' +
      '<button class="oq" id="acc-quoi"><span class="oq-t">Qui</span><span class="oq-v">' + esc(libelleChoix('quoi')) + '</span><span class="oq-fl" aria-hidden="true">›</span></button></div>';
    const vide = choixVide();
    // Accueil épuré (22/12/2026, choix d'Aubin) : « Nouvelle rencontre » juste sous les vies, sans petite ligne dessous.
    const jouer = '<button class="btn btn-plein accueil-jouer" id="acc-jouer"' + (vide ? ' disabled' : '') + '>Nouvelle rencontre</button>' +
      (vide ? '<p class="choix-vide">Aucun animal ouvert pour ce choix. Changez « Où » ou « Qui ».</p>' : '');
    $('#ecran').innerHTML =
      '<div class="accueil">' +
      '<h1 class="accueil-nom" aria-label="Bestio">Besti<svg class="logo-o accueil-o" viewBox="0 0 80 100" aria-hidden="true"><circle cx="21" cy="31" r="8"/><circle cx="59" cy="31" r="8"/><circle class="anneau" cx="40" cy="64.7" r="27.3"/><path class="yeux" d="M26.5 63 Q32 56.95 37.5 63 Q32 67.235 26.5 63Z M42.5 63 Q48 56.95 53.5 63 Q48 67.235 42.5 63Z"/></svg></h1>' +
      ligneNiveau(nbTrouves()) + boutonOuvertures() +
      '<button class="accueil-vies" id="acc-vies"><span class="coeurs">' + htmlVies() + '</span>' +
      '<span class="accueil-recharge" id="acc-recharge">' + (S.illimite ? 'Vies illimitées' : plein ? 'Réserve pleine' : 'Prochaine vie dans <b id="compte-a-rebours">' + chrono(prochaineVieMs()) + '</b>') + '</span></button>' +
      '<div class="pile-btn accueil-menu">' + jouer + ouQuoi +
      '<button class="btn btn-doux accueil-carnet" id="acc-carnet">' + ico('carnet') + '<span class="accueil-carnet-txt">Mon carnet<span class="barre"><span style="width:' + (100 * nT / ESP.length) + '%"></span></span></span><b>' + nT + ' / ' + ESP.length + '</b></button>' +
      '<div class="accueil-bas"><button class="btn btn-lien" id="acc-options">' + ico('options', 'petit') + 'Options</button></div></div>' +
      '</div>';
    $('#acc-jouer').onclick = jouerDepuisAccueil;
    if ($('#btn-ouvrir')) $('#btn-ouvrir').onclick = () => ouvrirOuverture(afficherAccueil);
    $('#acc-ou').onclick = () => ouvrirMenu('ou');
    $('#acc-quoi').onclick = () => ouvrirMenu('quoi');
    $('#acc-carnet').onclick = afficherCarnet;
    $('#acc-options').onclick = ouvrirOptions;
    $('#acc-vies').onclick = ouvrirVies;
    if (garderFeuille !== true) {
      window.scrollTo({ top: 0 });
      dernierToucher = Date.now(); dort = false;
      if (auSort(CHANCE_TETE)) prevoirTete('coucou');
    }
    if (dort) endormir(true);                       // redessiné par l'horloge pendant le sommeil : il dort toujours
    else armerSommeil();
  }

  // ================= Les menus « Où » et « Qui » : des listes à cocher (23/12/2026, choix d'Aubin) =================
  // Une ligne. liste : les animaux comptés. o : { ferme: avec un cadenas, vide: aucun animal ouvert avec l'autre choix, etoiles: 0 à 4, nbSous, deplie }
  function ligneChoix(cle, nom, aide, liste, o) {
    const n = liste.length, nT = liste.filter(estTrouvee).length;
    const compte = n ? (nT >= n ? 'Complet · ' : '') + nT + ' sur ' + n : '';
    const etoiles = o.etoiles === undefined || o.ferme ? '' : '<span class="etoiles" role="img" aria-label="' + pluriel(o.etoiles, 'étoile') + ' sur 4">' + [1, 2, 3, 4].map((i) => ETOILE.replace('class="ico"', 'class="ico' + (i <= o.etoiles ? ' pleine' : '') + '"')).join('') + '</span>';
    return '<div class="rang-choix"><button role="checkbox" aria-checked="false" class="' + (o.ferme ? 'ferme' : o.vide ? 'vide' : '') + '" data-cle="' + esc(cle) + '"' + (o.ferme ? ' disabled' : '') + '>' +
      (o.ferme ? ico('cadenas') : '<span class="coche" aria-hidden="true"></span>') + '<span class="lieu-nom">' + esc(nom) + (aide ? '<small class="aide">' + esc(aide) + '</small>' : '') + '</span>' +
      '<small class="compte-choix">' + etoiles + (o.ferme ? 'Fermé' + (nT ? '<br>' + nT + ' au carnet' : '') : o.vide ? 'aucun ici' : compte) + '</small></button>' +
      (o.nbSous > 1 ? '<button class="deplier" aria-expanded="' + !!o.deplie + '" aria-label="' + esc(nom) + ' : voir le détail">' + (o.deplie ? '▴' : '▾') + '</button>' : '') + '</div>';
  }
  // m : 'ou' ou 'quoi'. Le menu reste ouvert pendant qu'on coche ; chaque toucher est enregistré.
  function ouvrirMenu(m) {
    const M = MENUS[m], autre = m === 'ou' ? 'quoi' : 'ou', titres = titresDuMenu(m), f = $('#feuille');
    const ligne = (cle, nom, aide, lignes, plus) => {
      const ici = ESP.filter((e) => lignes.includes(M.ligneDe(e)));
      // « Où » compte les animaux du choix « Qui » ; « Qui » compte toute la famille, partout (22/12/2026), comme les étoiles.
      return ligneChoix(cle, nom, aide, m === 'ou' ? ici.filter(correspondQuoi) : ici, Object.assign({
        ferme: !lignes.some(M.ouvert), vide: !ici.some((e) => estOuverte(e) && estCochee(autre, MENUS[autre].ligneDe(e)))
      }, plus));
    };
    const detail = (k) => ligne(k, M.nom(k), m === 'ou' ? '' : FAMILLES[k].aide, [k], m === 'ou' ? {} : { etoiles: S.etoiles[k] || 0 });
    let corps = ligne('*', M.tout, '', titres.flatMap((t) => t.lignes), {});
    for (const t of titres) {
      const deplie = t.lignes.some((k) => S[m].choix.includes(k));
      const nb = t.lignes.length, nbO = t.lignes.filter(M.ouvert).length;
      const aideTitre = m !== 'ou' ? '' : nbO === nb ? (nb > 1 ? nb + ' lieux ouverts' : '') : nbO ? nbO + (nbO > 1 ? ' lieux ouverts' : ' lieu ouvert') + ' sur ' + nb : nb + (nb > 1 ? ' lieux' : ' lieu');
      corps += ligne(t.cle, M.nom(t.cle), aideTitre, t.lignes, { nbSous: t.lignes.length, deplie: deplie });
      if (t.lignes.length > 1) corps += '<div class="sous-choix"' + (deplie ? '' : ' hidden') + '>' + t.lignes.map(detail).join('') + '</div>';
    }
    const aide = m === 'ou'
      ? (S.quoi.sauf && !S.quoi.choix.length ? '' : 'Les comptes suivent « Qui » : ' + libelleChoix('quoi') + '. ') + 'Le carnet garde tous les lieux.' + (lieuxFermes().length ? ' Les lieux fermés s’ouvrent en jouant.' : '')
      : 'Les étoiles comptent toute la famille, dans le monde entier.' + (famillesFermees().length ? ' Les familles fermées s’ouvrent avec les niveaux.' : '');
    f.classList.add('feuille-menu');
    f.innerHTML = '<div class="poignee"></div><h2>' + (m === 'ou' ? 'Où ?' : 'Qui ?') + '</h2><p class="menu-texte" role="status"></p>' +
      '<p class="sous">Décochez ce que vous ne voulez pas. ' + esc(aide) + '</p><div class="menu-choix">' + corps + '</div>' +
      '<div class="pile-btn"><button class="btn btn-doux" id="btn-fermer-menu">Fermer</button></div>';
    const maj = () => {                              // met à jour les cases sur place : la liste ne bouge pas
      f.querySelector('.menu-texte').textContent = libelleChoix(m);
      f.querySelectorAll('[data-cle]').forEach((b) => {
        const cle = b.dataset.cle, t = titres.find((x) => x.cle === cle);
        b.setAttribute('aria-checked', etatCase(m, cle === '*' ? lignesOuvertes(m) : t ? t.lignes : [cle]));
      });
    };
    f.querySelectorAll('[data-cle]').forEach((b) => { b.onclick = () => { toucherCase(m, b.dataset.cle); maj(); }; });
    f.querySelectorAll('.deplier').forEach((b) => {
      b.onclick = () => { const s = b.parentNode.nextElementSibling, o = s.hidden; s.hidden = !o; b.setAttribute('aria-expanded', o); b.textContent = o ? '▴' : '▾'; };
    });
    const fermer = () => { fermerFeuille('feuille'); afficherAccueil(); };
    $('#btn-fermer-menu').onclick = fermer;
    $('#voile-feuille').onclick = fermer;
    maj();
    f.scrollTop = 0;
    ouvrirFeuille('feuille');
  }

  // ================= Écran : le carnet =================
  // Les filtres (23/12/2026, demandés par Aubin ; pastilles de la maquette C1 du 30/11/2026) : l'état, puis le grand groupe,
  // sa famille et la rareté. On arrive sur « Rencontrés » ; le dernier choix est gardé.
  const ETATS_CARNET = { vus: 'Rencontrés', manque: 'À trouver', tous: 'Tous' };
  function filtreCarnet() {
    const f = S.filtre;
    if (!ETATS_CARNET[f.etat]) f.etat = 'vus';
    if (!GROUPES[f.groupe]) f.groupe = '';
    if (!FAMILLES[f.famille] || FAMILLES[f.famille].groupe !== f.groupe) f.famille = '';
    if (!RARETES[f.rarete]) f.rarete = '';
    return f;
  }
  // sauf : le filtre à oublier, pour compter ce que donnerait chacune de ses pastilles
  function animauxDuCarnet(sauf) {
    const f = Object.assign({}, filtreCarnet()); [].concat(sauf || []).forEach((k) => { f[k] = k === 'etat' ? 'tous' : ''; });
    return ESP.filter((e) => (f.etat === 'tous' || (f.etat === 'vus' ? !!S.carnet[e.id] : !estTrouvee(e))) &&
      (!f.groupe || e.groupe === f.groupe) && (!f.famille || e.fj === f.famille) && (!f.rarete || e.rarete === f.rarete));
  }
  function htmlCase(e) {
    const c = S.carnet[e.id];
    if (c && c.etat === 'trouve') {
      return '<button class="case trouvee ' + e.rarete + '" data-id="' + e.id + '"><span class="num">' + String(e.n).padStart(3, '0') + '</span>' +
        (S.nouveau === e.id ? '<span class="nouveau">Nouveau</span>' : '') +
        '<span class="ph"><img src="' + esc(e.mini) + '" alt="" loading="lazy" onerror="this.onerror=null;this.src=\'' + esc(e.photo) + '\'"></span><span class="nm">' + esc(e.nom) + '</span></button>';
    }
    return '<button class="case ' + (c ? 'vue' : '') + '" data-id="' + e.id + '"><span class="num">' + String(e.n).padStart(3, '0') + '</span>' +
      '<span class="sil">' + (e.silhouette ? '<img src="' + esc(e.silhouette) + '" alt="" loading="lazy">' : '') + '</span>' +
      (c ? '<span class="oeil">' + ico('oeil', 'petit') + 'vue</span>' : '') + '</button>';
  }
  function afficherCarnet() {
    fermerFeuille();
    const nT = nbTrouvesDuJeu();
    $('#ecran').innerHTML =
      '<div class="carnet-tete"><h2>Mon carnet</h2><span class="carnet-compte">' + nT + ' / ' + ESP.length + '</span></div>' +
      '<div class="barre"><div style="width:' + (100 * nT / ESP.length) + '%"></div></div>' +
      '<div class="carnet-filtres"></div><div class="carnet-liste"></div>' +
      '<div class="actions-fin pile-btn"><button class="btn btn-plein" id="btn-jouer">' + 'Nouvelle rencontre' + '</button><button class="btn btn-lien" id="btn-carnet-accueil">Accueil</button></div>';
    $('#btn-jouer').onclick = nouveauMystere;
    $('#btn-carnet-accueil').onclick = versAccueil;
    dessinerCarnet();
    window.scrollTo({ top: 0 });
  }
  function nbTrouvesDuJeu() { return ESP.filter(estTrouvee).length; }
  function dessinerCarnet() {
    const f = filtreCarnet(), boite = $('.carnet-filtres'), glisse = [...boite.querySelectorAll('.pastilles')].map((x) => x.scrollLeft);
    const bouton = (cle, val, nom, n, cls) => '<button data-f="' + cle + '" data-v="' + val + '" class="' + (cls || '') + '" aria-pressed="' + (f[cle] === val) + '">' + nom + (n === null ? '' : ' <b>' + n + '</b>') + '</button>';
    const sansFam = animauxDuCarnet(['groupe', 'famille']), duGroupe = animauxDuCarnet('famille'), sansRar = animauxDuCarnet('rarete');
    const fams = f.groupe ? Object.keys(FAMILLES).filter((k) => FAMILLES[k].groupe === f.groupe && (k === f.famille || duGroupe.some((e) => e.fj === k))) : [];
    boite.innerHTML =
      '<div class="segment trois" role="group" aria-label="Quels animaux">' + Object.keys(ETATS_CARNET).map((k) => bouton('etat', k, ETATS_CARNET[k], null, f.etat === k ? 'actif' : '')).join('') + '</div>' +
      '<div class="pastilles" role="group" aria-label="Grand groupe">' + bouton('groupe', '', 'Tous les groupes', sansFam.length) +
        Object.keys(GROUPES).filter((g) => ESP.some((e) => e.groupe === g)).map((g) => bouton('groupe', g, GROUPES[g].nom + 's', sansFam.filter((e) => e.groupe === g).length)).join('') + '</div>' +
      (fams.length ? '<div class="pastilles petites" role="group" aria-label="Famille">' + bouton('famille', '', 'Toutes', duGroupe.length) + fams.map((k) => bouton('famille', k, esc(FAMILLES[k].nom), duGroupe.filter((e) => e.fj === k).length)).join('') + '</div>' : '') +
      '<div class="pastilles petites" role="group" aria-label="Rareté">' + [['commun', 'Communs'], ['rare', 'Rares'], ['epique', 'Épiques'], ['legendaire', 'Légendaires']]
        .map((x) => bouton('rarete', x[0], '<i class="' + x[0] + '"></i>' + x[1], sansRar.filter((e) => e.rarete === x[0]).length)).join('') + '</div>';
    boite.querySelectorAll('.pastilles').forEach((x, i) => { x.scrollLeft = glisse[i] || 0; });
    boite.querySelectorAll('[data-f]').forEach((b) => {
      b.onclick = () => {
        const cle = b.dataset.f, v = b.dataset.v;
        f[cle] = f[cle] === v && cle !== 'etat' ? '' : v;      // toucher une pastille allumée l'éteint
        if (cle === 'groupe') f.famille = '';
        sauver(); dessinerCarnet();
        const ici = document.querySelector('.carnet-filtres [data-f="' + cle + '"][data-v="' + v + '"]');
        if (ici) { ici.focus({ preventScroll: true }); const p = ici.closest('.pastilles'); if (p) p.scrollLeft = Math.max(0, ici.offsetLeft - p.offsetLeft - 40); }
      };
    });
    const liste = animauxDuCarnet();
    // « Rencontrés » : le dernier rencontré d'abord ; sinon, l'ordre des numéros
    if (f.etat === 'vus') liste.sort((a, b) => String(S.carnet[b.id].date || '').localeCompare(String(S.carnet[a.id].date || '')) || a.n - b.n);
    const precis = f.groupe || f.rarete;
    $('.carnet-liste').innerHTML = liste.length ? '<div class="grille">' + liste.map(htmlCase).join('') + '</div>'
      : '<div class="carnet-vide"><p>' + (f.etat === 'vus' ? (precis ? 'Aucun animal rencontré avec ces filtres.' : 'Aucun animal rencontré pour l’instant.') : precis ? 'Aucun animal avec ces filtres.' : 'Tout est trouvé !') + '</p>' +
        (precis ? '<button class="btn btn-lien" id="btn-sans-filtre">Enlever les filtres</button>' : '') + '</div>';
    if ($('#btn-sans-filtre')) $('#btn-sans-filtre').onclick = () => { f.groupe = f.famille = f.rarete = ''; sauver(); dessinerCarnet(); };
    document.querySelectorAll('.case').forEach((b) => { b.onclick = () => ouvrirCase(PAR_ID[b.dataset.id]); });
  }

  function ouvrirCase(e) {
    const c = S.carnet[e.id], f = $('#fenetre');
    if (c && c.etat === 'trouve') {
      f.innerHTML = '<div class="fenetre-dedans"><div class="retournable"><div class="faces"><div class="face-avant">' + htmlCarte(e) + '</div><div class="face-arriere">' + htmlDosTrace(e) + '</div></div></div>' +
        '<button class="btn btn-plein" id="btn-fiche">' + ico('carnet') + 'Fiche complète</button>' +
        '<button class="btn btn-doux" id="btn-retourner">' + ico('tourner') + 'Voir ma trace</button><button class="btn btn-lien" id="btn-fermer">Fermer</button></div>';
      const ret = f.querySelector('.retournable');
      $('#btn-retourner').onclick = (ev) => { ev.stopPropagation(); ret.classList.toggle('retournee'); $('#btn-retourner').innerHTML = ico('tourner') + (ret.classList.contains('retournee') ? 'Voir la carte' : 'Voir ma trace'); };
      ret.onclick = (ev) => { ev.stopPropagation(); $('#btn-retourner').click(); };
      $('#btn-fiche').onclick = (ev) => { ev.stopPropagation(); f.hidden = true; f.innerHTML = ''; afficherFiche(e, afficherCarnet); };
    } else {
      const fe = e.feminin ? 'e' : ''; const texte = c ? 'Vu' + fe + ' le ' + esc(dateCourte(c.date)) + ', pas encore reconnu' + (e.feminin ? 'e' : '') + '. ' + (e.feminin ? 'Elle' : 'Il') + ' reviendra dans une prochaine rencontre.' : 'Pas encore rencontré' + fe + '.';
      f.innerHTML = '<div class="fenetre-dedans"><div class="note-vue"><div class="petit-texte" style="margin-bottom:10px">' + num3(e.n) + '</div>' +
        (e.silhouette ? '<img src="' + esc(e.silhouette) + '" alt="">' : '') + '<p style="margin:0">' + texte + '</p></div><button class="btn btn-lien" id="btn-fermer">Fermer</button></div>';
    }
    f.hidden = false;
    f.onclick = (ev) => { if (ev.target === f || ev.target.id === 'btn-fermer') { f.hidden = true; f.innerHTML = ''; } };
  }

  // ================= Fiche complète (espèce découverte) =================
  const ORDRE_FICHE = ['ou', 'vie', 'repas', 'taille', 'allure', 'trace', 'signe'];
  function vrai(v) { return v !== null && v !== undefined && v !== '' && v !== 'NA'; }
  function nombre(n) { return typeof n === 'number' ? n.toLocaleString('fr-FR') : String(n).replace('.', ','); }
  function fourchette(a, b, unite) {
    if (!vrai(a) && !vrai(b)) return '';
    if (vrai(a) && vrai(b) && a !== b) return nombre(a) + ' à ' + nombre(b) + ' ' + unite;
    return (vrai(b) ? (vrai(a) ? '' : 'jusqu’à ') + nombre(b) : 'dès ' + nombre(a)) + ' ' + unite;
  }
  // Poids arrondi (03/12/2026, choix d'Aubin) : grammes entiers ; moins de 10 kg, un chiffre après la virgule ; sinon kilos entiers.
  function arrondiKg(x) {
    if (typeof x !== 'number') return x;
    return x < 10 ? Math.round(x * 10) / 10 : Math.round(x);
  }
  function poids(a, b) {
    if (!vrai(a) && !vrai(b)) return '';
    const max = vrai(b) ? b : a;
    if (max < 1) return fourchette(vrai(a) ? Math.round(a * 1000) : a, vrai(b) ? Math.round(b * 1000) : b, 'g');
    return fourchette(vrai(a) ? arrondiKg(a) : a, vrai(b) ? arrondiKg(b) : b, 'kg');
  }
  function ligneFiche(nom, valeur) {
    if (!vrai(valeur)) return '';
    const v = String(valeur); return '<div class="f-ligne"><span>' + nom + '</span><span>' + esc(v.charAt(0).toUpperCase() + v.slice(1)) + '</span></div>';
  }

  function afficherFiche(e, retour) {
    const f = e.fiche || {}, c = S.carnet[e.id] || {};
    const g = GROUPES[e.groupe] || { nom: e.groupe, couleur: '#56615A' };
    const parIndice = {}; e.piste.forEach((s) => { if (s.texte && s.indice !== 'fait') parIndice[s.indice] = s; });
    const taille = fourchette(f.taille_min_cm, f.taille_max_cm, 'cm') + (vrai(f.taille_mesure) && vrai(f.taille_max_cm) ? ' (' + f.taille_mesure + ')' : '');
    const proies = vrai(f.proies_items) ? f.proies_items.split(';').map((x) => x.trim()).filter(Boolean).join(', ') : '';
    const reperes = [f.repere_1, f.repere_2, f.repere_3].filter(vrai);
    const sosies = (e.sosies || []).join(', ');
    $('#ecran').innerHTML =
      '<button class="btn btn-lien retour-fiche" id="btn-retour-fiche">' + ico('retour', 'petit') + 'Retour</button>' +
      '<div class="fiche-tete"><div class="fiche-photo"><img src="' + esc(e.photo) + '" alt="' + esc(e.nom) + '"></div>' +
      '<div class="fiche-bandeau" style="--g:' + g.couleur + '"><span>' + esc(g.nom) + '</span><span>' + num3(e.n) + '</span></div>' +
      '<h2 class="fiche-nom">' + esc(e.nom) + '</h2><p class="fiche-sci">' + esc(e.sci) + (vrai(f.ordre) ? ' · ' + esc(f.ordre) : '') + '</p>' +
      '<div class="fiche-pastilles"><span class="pastille-rarete ' + e.rarete + '">' + RARETES[e.rarete].nom + '</span>' +
      (vrai(f.statut_france) ? '<span>' + esc(f.statut_france) + ' en France</span>' : '') + (f.origine === 'Introduite' ? '<span>Introduite</span>' : '') + '</div></div>' +

      '<div class="section-titre">' + ico('allure') + 'Le reconnaître</div><div class="fiche-bloc">' +
      (reperes.length ? '<div class="reperes-fiche">' + reperes.map((r) => '<span>' + esc(r) + '</span>').join('') + '</div>' : '') +
      ligneFiche('Couleurs', f.couleur) + ligneFiche('Taille', taille) + ligneFiche('Envergure', fourchette(f.envergure_min_cm, f.envergure_max_cm, 'cm')) +
      ligneFiche('Poids', poids(f.poids_min_kg, f.poids_max_kg)) + ligneFiche('Revêtement', f.type_revetement) + '</div>' +

      '<div class="section-titre">' + ico('ou') + 'Sa vie</div><div class="fiche-bloc">' +
      ligneFiche('Milieu', f.milieu_principal) + ligneFiche('Aussi', f.milieux_secondaires) +
      ligneFiche('Altitude', fourchette(f.altitude_min_m, f.altitude_max_m, 'm')) + ligneFiche('Quand le voir', f.saison_observation) +
      ligneFiche('Moments forts', f.moments_forts) + ligneFiche('Activité', f.activite) + ligneFiche('Vie sociale', f.comportement_social) +
      ligneFiche('Déplacement', f.mode_deplacement) + ligneFiche('En hiver', f.hiver) + ligneFiche('Migration', f.migrateur_resident) +
      ligneFiche('Son abri', f.nom_logis) + ligneFiche('Régime', f.regime_alimentaire_type) + ligneFiche('Ses repas', proies) +
      ligneFiche('Ses traces', f.nom_trace_indice) + ligneFiche('Son empreinte', f.empreinte) + ligneFiche('Sa voix', vrai(f.cri_son) ? f.cri_son : f.verbe_cri) + '</div>' +

      (sosies ? '<div class="section-titre">' + ico('signe') + 'À ne pas confondre</div><div class="fiche-bloc"><p class="fiche-texte">Avec : <b>' + esc(sosies) + '</b>.</p>' +
        (vrai(f.critere_sosies) ? '<p class="fiche-texte">' + esc(f.critere_sosies.charAt(0).toUpperCase() + f.critere_sosies.slice(1)) + '.</p>' : '') + '</div>' : '') +

      (e.faits.length ? '<div class="section-titre" style="color:var(--dore)">' + ico('fait') + 'Faits étonnants</div><div class="liste-indices">' +
        e.faits.map((x) => '<div class="mini-indice fait"><p>' + esc(x) + '</p></div>').join('') + '</div>' : '') +

      '<div class="section-titre">' + ico('carnet') + 'Sa piste d’indices</div><div class="liste-indices">' +
      ORDRE_FICHE.filter((k) => parIndice[k]).map((k) => miniIndice(parIndice[k], k === 'signe' ? 'signe' : '', libelleCarnet(parIndice[k]))).join('') + '</div>' +

      '<div class="section-titre">' + ico('tourner') + 'Ma trace</div><div class="fiche-bloc">' +
      ligneFiche('Trouvée le', dateCourte(c.date)) + ligneFiche('Indices lus', c.indicesLus ? c.indicesLus + ' sur ' + (c.indicesTotal || nbIndices(e)) : '') +
      ligneFiche('Indice gagnant', c.gagnant) + ligneFiche('Mode de réponse', NOM_MODE[c.mode]) + ligneFiche('Points', c.points != null ? String(c.points) : '') + '</div>' +

      '<p class="credit">' + (e.photoProvisoire ? 'Photo à venir.' : e.photoSilhouette ? 'Pas de photo libre : silhouette à la place.' : 'Photo : ' + esc(e.credit) + (vrai(f.photo_source) ? ' · <a href="' + esc(f.photo_source) + '" target="_blank" rel="noopener">source</a>' : '') + '.') +
        (f.region_monde ? ' Données : ' + esc(f.sources_donnees || 'AVONET, EltonTraits, Wikipédia') + '.' : ' Données : Myriade.') + '</p>' +
      '<div class="actions-fin pile-btn"><button class="btn btn-doux" id="btn-retour-fiche-bas">Retour</button></div>' + lienSignaler(e);
    brancherFormulaire('#lien-signaler');
    $('#btn-retour-fiche').onclick = retour; $('#btn-retour-fiche-bas').onclick = retour;
    window.scrollTo({ top: 0 });
  }

  function afficherCarnetComplet() {
    $('#ecran').innerHTML = '<div class="vide-total"><h2>Carnet complet !</h2><p>Vous avez trouvé les ' + ESP.length + ' espèces du jeu. D’autres lieux arrivent bientôt.</p>' +
      '<div class="pile-btn"><button class="btn btn-plein" id="btn-voir-carnet">Voir le carnet</button></div></div>';
    $('#btn-voir-carnet').onclick = afficherCarnet;
  }

  // ================= Options =================
  function appliquerTheme() {
    document.documentElement.dataset.theme = S.theme === 'fonce' ? 'fonce' : 'clair';
    // la barre du téléphone prend la couleur du fond du thème choisi
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = S.theme === 'fonce' ? '#12181A' : '#EEF0EA';
  }
  let touchers = [];
  function bulle(texte) {
    const b = document.createElement('div'); b.className = 'bulle-info'; b.textContent = texte; document.body.appendChild(b);
    setTimeout(() => b.remove(), 2200);
  }
  function ouvrirOptions() {
    const f = $('#options');
    let arme = false;
    const dessiner = () => {
      // Le choix des lieux est passé sur l'accueil (« Où », 20/12/2026).
      const blocLieux = '';
      f.innerHTML = '<div class="poignee"></div><h2>Options</h2><p class="sous">Réglages enregistrés sur cet appareil.</p>' +
        '<div class="option"><div class="option-nom">Thème</div><div class="segment"><button data-theme="clair" class="' + (S.theme !== 'fonce' ? 'actif' : '') + '">Clair</button><button data-theme="fonce" class="' + (S.theme === 'fonce' ? 'actif' : '') + '">Foncé</button></div></div>' + blocLieux +
        '<div class="option"><div class="option-nom">Petites apparitions</div><div class="segment"><button data-apparitions="oui" class="' + (S.apparitions ? 'actif' : '') + '">Oui</button><button data-apparitions="non" class="' + (S.apparitions ? '' : 'actif') + '">Non</button></div></div>' +
        '<div class="option option-liens"><button class="oq" id="opt-partager"><span class="oq-v">Partager Bestio</span>' + ico('partager') + '</button>' +
        (LIEN_AVIS ? '<a class="oq" id="opt-avis" href="' + esc(lienFormulaire('jeu')) + '" target="_blank" rel="noopener"><span class="oq-v">Nous écrire</span><span class="oq-fl" aria-hidden="true">›</span></a>' : '') + '</div>' +
        '<div class="option"><div class="option-nom">Ma partie</div><p class="petit-texte" style="margin:0 0 8px">' + Object.values(S.carnet).filter((c) => c.etat === 'trouve').length + ' carte(s) · ' + S.points + ' points · ' + S.compteur + ' rencontre(s) jouée(s)</p>' +
        '<button class="btn btn-danger ' + (arme ? 'armee' : '') + '" id="btn-effacer">' + (arme ? 'Toucher encore pour tout effacer' : 'Recommencer à zéro') + '</button></div>' +
        '<p class="petit-texte">Données : ' + esc(SOURCE) + '</p>' +
        (EN_LIGNE ? '<p class="petit-texte"><a href="credits.html">Crédits des photos et des silhouettes</a></p>' : '') +
        '<p class="petit-texte version" id="version">Bestio · version ' + VERSION + (S.illimite ? ' · vies illimitées' : '') + '</p>' +
        '<div class="pile-btn"><button class="btn btn-doux" id="btn-fermer-options">Fermer</button></div>';
      f.querySelectorAll('.segment [data-theme]').forEach((b) => { b.onclick = () => { S.theme = b.dataset.theme; appliquerTheme(); sauver(); dessiner(); }; });
      f.querySelectorAll('.segment [data-apparitions]').forEach((b) => { b.onclick = () => { S.apparitions = b.dataset.apparitions === 'oui'; sauver(); rangerTete(); armerSommeil(); dessiner(); }; });
      brancherFormulaire('#opt-avis');
      $('#opt-partager').onclick = () => partager('Bestio : devinez l’animal en quelques indices.');
      $('#btn-effacer').onclick = () => {
        if (!arme) { arme = true; return dessiner(); }
        S.carnet = {}; S.points = 0; S.partie = null; S.attente = {}; S.compteur = 0; S.nouveau = null; S.dernier = null; S.sansRare = 0;
        S.ouverts = null; S.etoiles = {}; lireProgression();             // carnet et compteur déjà vides : le vrai départ, pas la reprise d'un ancien joueur
        S.filtre = {}; S.lieux = []; S.ou = { sauf: true, choix: [] }; S.quoi = { sauf: true, choix: [] };
        S.aide = true;                                                // l'explication du premier lancement ne revient pas
        S.vies = { n: VIES_MAX, depuis: Date.now() };
        sauver(); majEntete(); fermerFeuille('options'); afficherAccueil();
      };
      $('#btn-fermer-options').onclick = fermerOptions;
      // Code de triche : 5 touchers rapides sur la version activent ou coupent les vies illimitées.
      $('#version').onclick = () => {
        const t = Date.now();
        touchers = touchers.filter((x) => t - x < 2500); touchers.push(t);
        if (touchers.length >= 5) {
          touchers = [];
          S.illimite = !S.illimite; sauver(); majEntete(); dessiner();
          bulle(S.illimite ? 'Vies illimitées activées' : 'Vies illimitées coupées');
        }
      };
    };
    const fermerOptions = () => {
      fermerFeuille('options');
      if (S.illimite && document.querySelector('.sans-vie')) nouveauMystere();
      else if (document.querySelector('.accueil')) afficherAccueil();
    };
    dessiner();
    $('#voile-options').onclick = fermerOptions;
    ouvrirFeuille('options');
  }

  // ================= Les petites apparitions (24/12/2026, choix d'Aubin) =================
  // Maquette validée : Données/Maquettes/petites_apparitions_v2.html (mêmes dessins, mêmes mouvements).
  // Rien ne bloque : la tête est posée par-dessus, elle ne pousse rien ; la toucher la fait se cacher ; changer d'écran l'enlève.
  const oeil=(x,y,r,c="#17201B")=>`<g class="yx"><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle class="re" cx="${x+r*.3}" cy="${y-r*.35}" r="${r*.32}" fill="#fff"/></g>`;
  const miroir=s=>`<g transform="matrix(-1 0 0 1 120 0)">${s}</g>`,paire=s=>`<g class="og">${s}</g>`+miroir(`<g class="og">${s}</g>`);
  const TETES={
  mystere:["#1F6B45",paire('<circle cx="33" cy="22" r="12" fill="#1F6B45"/>')+'<circle cx="60" cy="62" r="45" fill="#1F6B45"/><ellipse cx="60" cy="65" rx="30" ry="27" fill="#F6F7F3"/><g class="yx"><path d="M36 64Q46 52 56 64Q46 73 36 64ZM64 64Q74 52 84 64Q74 73 64 64Z" fill="#D6A028"/></g>'],
  renard:["#5b3322",paire('<path d="M14 58Q12 22 21 7Q24 3 28 7L56 34Z" fill="#D8702F"/><path d="M22 44Q20 26 24 17L42 35Z" fill="#5b3322"/>')+'<path d="M12 60Q16 26 60 26Q104 26 108 60Q104 84 60 100Q16 84 12 60Z" fill="#D8702F"/><path d="M12 61Q34 58 47 72Q55 80 60 80Q65 80 73 72Q86 58 108 61Q102 86 60 100Q18 86 12 61Z" fill="#FFF6EA"/><ellipse cx="60" cy="80" rx="7" ry="5" fill="#2b201b"/>'+oeil(40,57,6)+oeil(80,57,6)],
  chouette:["#D6A028",'<path d="M12 100V54Q12 18 60 18Q108 18 108 54V100Z" fill="#8a6748"/>'+paire('<path d="M16 40Q12 20 18 6Q32 12 48 24Z" fill="#8a6748"/>')+'<path d="M60 26Q38 22 22 38Q14 70 38 80Q54 80 60 68Q66 80 82 80Q106 70 98 38Q82 22 60 26Z" fill="#F3E3C8"/>'+oeil(40,54,12)+oeil(80,54,12)+'<path d="M54 64H66L60 78Z" fill="#D6A028"/>'],
  lapin:["#cdb79f",paire('<ellipse cx="38" cy="26" rx="11" ry="27" transform="rotate(-9 38 26)" fill="#B79C80"/><ellipse cx="38" cy="29" rx="5" ry="19" transform="rotate(-9 38 29)" fill="#EBC3B5"/>')+'<ellipse cx="60" cy="74" rx="42" ry="32" fill="#B79C80"/><ellipse cx="60" cy="86" rx="20" ry="14" fill="#F4EADF"/>'+oeil(36,68,6.5)+oeil(84,68,6.5)+'<path d="M54 77H66L60 84Z" fill="#c97d74"/><path d="M60 84V90" stroke="#7d6552" stroke-width="2"/>'],
  herisson:["#8a6a50",'<path d="M4 100L10 84L2 76L13 66L8 54L21 50L20 37L33 37L36 23L48 28L60 15L72 28L84 23L87 37L100 37L99 50L112 54L107 66L118 76L110 84L116 100Z" fill="#6b4f3b"/>'+paire('<circle cx="28" cy="56" r="9" fill="#C79C77"/>')+'<path d="M20 100Q18 50 60 46Q102 50 100 100Z" fill="#EBCFAE"/>'+oeil(42,72,6)+oeil(78,72,6)+'<ellipse cx="60" cy="86" rx="8" ry="6.5" fill="#2b201b"/>'],
  grenouille:["#5d9e45",'<circle cx="32" cy="38" r="19" fill="#6FB352"/><circle cx="88" cy="38" r="19" fill="#6FB352"/><ellipse cx="60" cy="76" rx="54" ry="38" fill="#6FB352"/><ellipse cx="60" cy="96" rx="40" ry="18" fill="#D6E8B8"/><circle cx="32" cy="37" r="13" fill="#FBF3DC"/><circle cx="88" cy="37" r="13" fill="#FBF3DC"/>'+oeil(32,38,8)+oeil(88,38,8)+'<path d="M28 74Q60 92 92 74" fill="none" stroke="#33592a" stroke-width="3" stroke-linecap="round"/>']};
  const ANIMAUX_TETE = Object.keys(TETES).filter((k) => k !== 'mystere');
  // haut : part de la tête qui reste cachée (%) ; attente : avant de sortir ; duree : temps passé dehors (ms).
  // Pendant une rencontre et quand on rate : la tête du logo (« mystere »), sinon on croirait à un indice.
  // endroits : la tête ne sort pas toujours au même endroit (24/12/2026, demandé par Aubin). cote : largeur de la tête (px).
  //   sur 'ancre' : derrière le bord du haut de l'ancre, à `droite` ou `gauche` px de son coin ; 'devant' : devant le bas de la carte (x : % de sa largeur) ;
  //   'gauche', 'droite', 'bas' : bords de l'écran visible (x : % de la longueur du bord) ; 'haut' : en haut, tête en bas, entre le logo et les vies.
  const MOMENTS_TETE = {
    coucou: { ancre: '#acc-jouer', haut: 12, attente: 1200, duree: 2900, endroits: {
      'bouton-droite': { sur: 'ancre', cote: 72, droite: 3 }, 'bouton-gauche': { sur: 'ancre', cote: 72, gauche: 3 },
      gauche: { sur: 'gauche', cote: 104, x: 62 }, droite: { sur: 'droite', cote: 104, x: 68 }, haut: { sur: 'haut', cote: 84 }, bas: { sur: 'bas', cote: 112, x: 12 } } },
    curieux: { ancre: '#ecran .carte-indice', logo: true, haut: 24, attente: 1500, duree: 2700, endroits: {
      carte: { sur: 'ancre', cote: 80, droite: 22 }, 'devant-milieu': { sur: 'devant', cote: 112, x: 32 }, 'devant-gauche': { sur: 'devant', cote: 112, x: 4 },
      gauche: { sur: 'gauche', cote: 104, x: 47 }, droite: { sur: 'droite', cote: 104, x: 42 }, haut: { sur: 'haut', cote: 84 } } },
    joie: { ancre: '#ecran .carte-espece', haut: 4, attente: 900, duree: 2600, endroits: {
      carte: { sur: 'ancre', cote: 72, droite: 14 }, bas: { sur: 'bas', cote: 112, x: 4 },
      gauche: { sur: 'gauche', cote: 104, x: 38 }, droite: { sur: 'droite', cote: 104, x: 55 }, haut: { sur: 'haut', cote: 84 } } },
    deception: { ancre: '#ecran .photo-fin', logo: true, haut: 30, attente: 900, duree: 2900, endroits: {
      'photo-droite': { sur: 'ancre', cote: 80, droite: 12 }, 'photo-gauche': { sur: 'ancre', cote: 80, gauche: 12 },
      droite: { sur: 'droite', cote: 104, x: 40 }, bas: { sur: 'bas', cote: 112, x: 4 } } }
  };
  // La tête ne couvre jamais ces boutons : le toucher tomberait sur elle.
  const BOUTONS_LIBRES = '#acc-jouer, #btn-ouvrir, #btn-sais, #btn-suivant, #btn-suite, .choix button, #btn-accueil, #btn-vies, .fleche-suite:not(.cachee) button';
  const DEVANT_MS = 2300;                             // devant le texte : 2,7 s au plus, montée et descente comprises
  let tete = null;                                    // l'apparition prévue ou en cours : { moment, ancre, force, minuteurs, noeuds, puis lieu, coin, partir }
  let dernierAnimal = '';                             // jamais deux fois de suite le même
  let derniersEndroits = lire('bestio-endroits', {}) || {};   // moment -> endroit de la dernière fois : jamais deux fois de suite le même
  let rangCurieux = 0;                                // indice où le curieux viendra dans cette rencontre (0 : il ne vient pas)
  let curieuxVenu = false;                            // une seule apparition par rencontre
  function auSort(chance) { return Math.random() < chance; }
  function apparitionsPermises() { return S.apparitions && !window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function pageOccupee() { return !$('#decouverte').hidden || !$('#fenetre').hidden || ['feuille', 'options', 'vies'].some((x) => !$('#voile-' + x).hidden); }

  function rangerTete() {
    if (!tete) return;
    tete.minuteurs.forEach(clearTimeout);
    tete.noeuds.forEach((n) => n.remove());
    tete = null;
  }
  function prevoirTete(moment, attente, endroit) {
    rangerTete();
    const ancre = document.querySelector(MOMENTS_TETE[moment].ancre);
    if (!ancre || !apparitionsPermises()) return false;
    const t = tete = { moment: moment, ancre: ancre, force: endroit, minuteurs: [], noeuds: [] };
    t.minuteurs.push(setTimeout(() => { if (!ancre.isConnected || pageOccupee()) rangerTete(); else sortirTete(t); }, attente === undefined ? MOMENTS_TETE[moment].attente : attente));
    return true;
  }
  // La place prise par la tête à cet endroit, dans la partie visible de l'écran. f : le cadre (la colonne du jeu, sans les encoches).
  function zoneTete(ancre, l, f) {
    const c = l.cote, h = c * 0.857, a = ancre.getBoundingClientRect();
    const zone = (x, y, larg, haut) => ({ left: x, top: y, right: x + larg, bottom: y + haut });
    if (l.sur === 'ancre') return zone(l.gauche === undefined ? a.right - l.droite - c : a.left + l.gauche, a.top - h, c, h);
    if (l.sur === 'devant') return zone(a.left + a.width * l.x / 100, a.bottom - h, c, h * 1.12);
    if (l.sur === 'gauche') return zone(f.left, f.top + f.height * l.x / 100 - c / 2, h, c);
    if (l.sur === 'droite') return zone(f.right - h, f.top + f.height * l.x / 100 - c / 2, h, c);
    if (l.sur === 'bas') return zone(f.left + f.width * l.x / 100, f.bottom - h, c, h);
    const logo = $('#btn-accueil').getBoundingClientRect(), vies = $('#btn-vies').getBoundingClientRect();
    return zone((logo.right + vies.left - c) / 2, f.top, c, h);
  }
  function gene(z) {                                  // couvre-t-elle un bouton important ?
    return [...document.querySelectorAll(BOUTONS_LIBRES)].some((b) => {
      const r = b.getBoundingClientRect();
      return r.width > 0 && z.left < r.right && z.right > r.left && z.top < r.bottom + 4 && z.bottom > r.top + 1;
    });
  }
  function choisirEndroit(t, f) {
    const tous = MOMENTS_TETE[t.moment].endroits, dernier = derniersEndroits[t.moment];
    const noms = t.force ? [t.force] : melanger(Object.keys(tous).filter((n) => n !== dernier));
    return noms.find((n) => { const z = zoneTete(t.ancre, tous[n], f); return z.top >= f.top - 1 && z.bottom <= f.bottom + 1 && !gene(z); });
  }
  function placerTete() {
    if (!tete || !tete.coin) return;
    const t = tete, l = t.lieu, c = l.cote, st = t.coin.style, z = zoneTete(t.ancre, l, t.cadre.getBoundingClientRect());
    if (l.sur === 'ancre' || l.sur === 'devant') {    // posée dans la page : elle suit le défilement
      const e = $('#ecran').getBoundingClientRect();
      st.left = (z.left - e.left) + 'px';
      st.top = (t.ancre.getBoundingClientRect()[l.sur === 'devant' ? 'bottom' : 'top'] - e.top) + 'px';
    } else {                                          // posée sur un bord de l'écran
      const f = t.cadre.getBoundingClientRect(), cote = l.sur === 'gauche' || l.sur === 'droite';
      st.left = (cote ? (l.sur === 'gauche' ? 0 : f.width) - c / 2 : z.left - f.left) + 'px';
      st.top = (cote ? f.height * l.x / 100 : l.sur === 'bas' ? f.height : 0) + 'px';
      st.transform = { gauche: 'rotate(90deg)', droite: 'rotate(-90deg)', haut: 'rotate(180deg)', bas: 'none' }[l.sur];
      if (gene(z)) t.partir(130);                     // la page a défilé : un bouton arrive dessous, elle s'en va
    }
  }
  function sortirTete(t) {
    const m = MOMENTS_TETE[t.moment], cadre = document.createElement('div');
    cadre.className = 'tete-cadre'; cadre.setAttribute('aria-hidden', 'true');
    t.cadre = cadre; t.noeuds.push(cadre);
    $('#ecran').appendChild(cadre);
    const nom = choisirEndroit(t, cadre.getBoundingClientRect());
    if (!nom) return rangerTete();                    // aucune place libre : pas cette fois
    const l = t.lieu = m.endroits[nom], surPage = l.sur === 'ancre' || l.sur === 'devant';
    t.endroit = nom;
    derniersEndroits[t.moment] = nom; ecrire('bestio-endroits', derniersEndroits);
    let k = 'mystere';
    if (!m.logo) { k = melanger(ANIMAUX_TETE.filter((a) => a !== dernierAnimal))[0]; dernierAnimal = k; }
    if (t.moment === 'curieux') curieuxVenu = true;
    const coin = document.createElement('div'), boite = document.createElement('div'), pattes = document.createElement('div');
    coin.className = 'tete-coin'; boite.className = 'tete-boite'; pattes.className = 'tete-pattes';
    coin.setAttribute('aria-hidden', 'true'); coin.style.setProperty('--cote', l.cote + 'px');
    boite.innerHTML = '<svg viewBox="0 0 120 100" focusable="false">' + TETES[k][1] + '</svg>';
    pattes.innerHTML = '<i></i><i></i>'; pattes.style.setProperty('--p', TETES[k][0]);
    coin.append(boite, pattes);
    t.coin = coin; t.noeuds.push(coin);
    (surPage ? $('#ecran') : cadre).appendChild(coin);

    const cachee = l.sur === 'devant' ? 6 : m.haut;
    const s = boite.firstChild, HAUT = 'translateY(' + cachee + '%)', BAS = 'translateY(102%)';
    const plus = (f, ms) => t.minuteurs.push(setTimeout(f, ms));
    const anime = (el, pas, o) => el.animate(pas, Object.assign({ fill: 'both', easing: 'ease-in-out' }, o));
    const cligne = (...ms) => s.querySelectorAll('.yx').forEach((y) => ms.forEach((d) => y.animate([{ transform: 'none' }, { transform: 'scaleY(.08)' }, { transform: 'none' }], { duration: 190, delay: d })));
    let part = false;
    const partir = (ms) => {
      if (part) return; part = true;
      anime(s, [{ transform: BAS }], { duration: ms });
      anime(pattes, [{ opacity: 0, transform: 'translateY(8px)' }], { duration: 160, delay: ms * 0.7 });
      plus(() => { if (tete === t) rangerTete(); }, ms + 200);
    };
    anime(pattes, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 200 });
    anime(s, [{ transform: BAS }, { transform: HAUT }], { duration: 480, delay: 260, easing: cachee < 10 ? 'cubic-bezier(.3,1.2,.5,1)' : 'cubic-bezier(.3,1.5,.5,1)' });   // rebond plus petit quand la tête sort en entier
    s.onclick = () => partir(130);
    t.partir = partir;
    placerTete();
    plus(() => partir(320), l.sur === 'devant' ? DEVANT_MS : m.duree);

    if (t.moment === 'coucou') {                      // il cligne, regarde de côté, remue une oreille
      cligne(1000, 2300);
      s.querySelectorAll('.re').forEach((r) => r.animate([{ transform: 'none' }, { transform: 'translateX(-5px)', offset: 0.3 }, { transform: 'translateX(-5px)', offset: 0.7 }, { transform: 'none' }], { duration: 900, delay: 1200 }));
      const o = s.querySelector('.og');
      if (o) o.animate([{ transform: 'none' }, { transform: 'rotate(-14deg)' }, { transform: 'none' }, { transform: 'rotate(-9deg)' }, { transform: 'none' }], { duration: 420, delay: 1700 });
    }
    if (t.moment === 'curieux') cligne(1100, 1900);
    if (t.moment === 'joie') {                        // deux sauts
      plus(() => { if (!part) anime(s, [4, 34, 0, 34, 0, 4].map((v) => ({ transform: 'translateY(' + v + '%)' })), { duration: 950 }); }, 850);
      cligne(2100);
    }
    if (t.moment === 'deception') {                   // seulement les yeux, puis il redescend un peu
      cligne(1200, 1500);
      plus(() => { if (!part) anime(s, [{ transform: 'translateY(30%)' }, { transform: 'translateY(42%)' }], { duration: 900 }); }, 1300);
    }
  }

  // Le logo de l'accueil s'endort après 20 secondes sans toucher, et se réveille au premier toucher.
  let minuteurSommeil = 0, dort = false, dernierToucher = Date.now();
  function endormir(dejaEndormi) {
    const logo = document.querySelector('.accueil-o');
    if (!logo || !apparitionsPermises() || pageOccupee()) return false;
    const y = logo.querySelector('.yeux'), titre = logo.parentNode;
    dort = true;
    logo.classList.add('dort');                       // suspend le petit frisson et ferme les yeux
    if (dejaEndormi) return true;                     // l'accueil a été redessiné pendant le sommeil : pas d'animation deux fois
    y.animate([{ transform: 'none' }, { transform: 'scaleY(.3)', offset: 0.4 }, { transform: 'scaleY(.6)', offset: 0.6 }, { transform: 'scaleY(.14)' }], { duration: 1400, easing: 'ease-in-out' });
    const bord = logo.getBoundingClientRect().right - titre.getBoundingClientRect().left;
    [[8, -6, 24], [22, -24, 32]].forEach(([dx, haut, corps], i) => {
      const z = document.createElement('span'); z.className = 'logo-z'; z.textContent = 'z'; z.setAttribute('aria-hidden', 'true');
      z.style.cssText = 'left:' + (bord + dx) + 'px;top:' + haut + 'px;font-size:' + corps + 'px';
      titre.appendChild(z);
      z.animate([{ opacity: 0, transform: 'translate(-8px,14px)' }, { opacity: 1, offset: 0.4 }, { opacity: 0, transform: 'translate(6px,-14px)' }], { duration: 1700, delay: 1200 + i * 500, iterations: 2, easing: 'ease-in-out' }).onfinish = () => z.remove();
    });
    return true;
  }
  function reveiller() {
    if (!dort) return;
    dort = false;
    const logo = document.querySelector('.accueil-o'); if (!logo) return;
    document.querySelectorAll('.logo-z').forEach((z) => z.remove());
    logo.classList.remove('dort');
    const y = logo.querySelector('.yeux');
    y.getAnimations().forEach((a) => a.cancel());
    y.animate([{ transform: 'scaleY(.14)' }, { transform: 'scaleY(1.35)', offset: 0.4 }, { transform: 'none' }], { duration: 450, easing: 'ease-in-out' });
  }
  function armerSommeil() {
    clearTimeout(minuteurSommeil);
    if (!document.querySelector('.accueil-o') || !apparitionsPermises()) return;
    minuteurSommeil = setTimeout(() => endormir(), Math.max(0, SOMMEIL_MS - (Date.now() - dernierToucher)));
  }
  function surveillerApparitions() {
    // Tout changement d'écran passe par #ecran : ce qui était prévu pour l'ancien écran s'arrête aussitôt.
    new MutationObserver(() => {
      if (tete && !tete.ancre.isConnected) rangerTete();
      if (!document.querySelector('.accueil-o')) { clearTimeout(minuteurSommeil); dort = false; }
    }).observe($('#ecran'), { childList: true });
    ['pointerdown', 'keydown', 'wheel'].forEach((x) => document.addEventListener(x, () => { dernierToucher = Date.now(); reveiller(); armerSommeil(); if (tete && tete.coin && tete.lieu.sur === 'devant') tete.partir(130); }, { passive: true, capture: true }));
    ['resize', 'scroll'].forEach((x) => window.addEventListener(x, placerTete, { passive: true }));
  }
  // Pour les essais, dans la console : Bestio.apparition('coucou'), 'curieux', 'joie', 'deception' ou 'sommeil', sur l'écran qui va avec.
  // Pour choisir l'endroit : Bestio.apparition('curieux', 'devant-milieu') ; un nom inconnu donne la liste. Il ne se passe rien si un bouton gêne.
  // Sans rien entre les parenthèses : dit ce qui est prévu ou en cours.
  function forcerApparition(moment, endroit) {
    if (moment === undefined) return tete ? tete.moment + (tete.endroit ? ' · ' + tete.endroit : '') : dort ? 'sommeil' : null;
    if (moment === 'sommeil') return endormir() ? moment : 'Impossible ici (accueil, sans feuille ouverte, réglage sur Oui)';
    if (!MOMENTS_TETE[moment]) return 'Moments : ' + Object.keys(MOMENTS_TETE).join(', ') + ', sommeil';
    if (endroit && !MOMENTS_TETE[moment].endroits[endroit]) return 'Endroits : ' + Object.keys(MOMENTS_TETE[moment].endroits).join(', ');
    return prevoirTete(moment, 0, endroit) ? moment : 'Impossible ici (mauvais écran, réglage sur Non ou téléphone qui demande moins d’animations)';
  }

  // ================= Démarrage =================
  let SOURCE = '';
  async function demarrer() {
    appliquerTheme();
    // le carnet et les options sont dans l'accueil (le menu) : plus d'icônes en haut à droite (29/11/2026)
    $('#btn-vies').onclick = ouvrirVies;
    $('#btn-accueil').onclick = versAccueil;
    surveillerApparitions();
    try {
      const mode = await chargerDonnees();
      SOURCE = mode === 'json' ? 'fichiers du dossier Données (à jour)' : EN_LIGNE ? 'version en ligne du ' + (window.BESTIO_DATE || '?') : 'copie du ' + (window.BESTIO_DATE || '?') + ' (Jeu/donnees.js)';
    } catch (err) {
      $('#ecran').innerHTML = '<div class="vide-total"><h2>Données introuvables</h2><p>Le fichier <b>Jeu/donnees.js</b> manque. Dans le dossier Bestio, lancez :<br><code>python Outils\\preparer_jeu.py</code></p></div>';
      return;
    }
    // un joueur qui a déjà joué ne voit jamais l'explication du premier lancement
    allerAuCran(0);                             // page rechargée au moment de répondre : l'historique repart des indices
    if (S.compteur > 0 || Object.keys(S.carnet).length) S.aide = true;
    // nettoie une sauvegarde qui viserait une espèce disparue du lot
    if (S.partie && !PAR_ID[S.partie.id]) S.partie = null;
    // « Revoir mes ratés » est retiré (22/12/2026) : une révision laissée en cours dans une ancienne sauvegarde s'efface, sans coûter de vie
    if (S.partie && S.partie.revision) S.partie = null;
    lireProgression();
    abandonner();                               // pas de reprise : une rencontre laissée en cours est abandonnée
    majVies();
    majEntete();
    afficherAccueil();                          // on arrive toujours sur l'accueil (le menu)
    setInterval(tic, 1000);
  }

  // Accès pour les essais (console du navigateur) : Bestio.etat()
  window.Bestio = { apparition: forcerApparition, etat: () => JSON.parse(JSON.stringify(S)), especes: () => ESP, reglages: { VIES_MAX, RECHARGE_MIN, PRIX_VIE },
    progression: { tirer, estOuverte, niveau: niveauJoueur, animauxPour, aFaire: ouverturesAFaire, enCours: ouvertureEnCours, restantes: ouverturesRestantes, ceQuOuvre, continentDe, moments: momentsPour } };
  demarrer();
})();
