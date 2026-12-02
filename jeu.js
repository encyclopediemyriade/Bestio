/* Bestio · page jouable (étape 3)
   Accueil (le menu), mystère (un indice à la fois), réponse duo / carré / cash, raté (règle B),
   trouvé (secousse, « paf », fête selon la rareté), carnet, thème clair ou foncé. */
(function () {
  'use strict';

  // ================= Réglages =================
  // Photos et silhouettes : sur le PC, lues dans FFS\Code (lecture seule) ; en ligne, dans le dossier medias/ du site
  // (window.BESTIO_MEDIAS est posé par Outils/preparer_publication.py dans Site/donnees.js).
  const EN_LIGNE = !!window.BESTIO_EN_LIGNE;
  const CHEMIN_FFS = window.BESTIO_MEDIAS || '../../FFS/Code/';
  const MULTI = { duo: 1, carre: 2, cash: 3 };
  const NOM_MODE = { duo: 'Duo', carre: 'Carré', cash: 'Cash' };
  const ATTENTE_RATEE = 3;                            // une espèce ratée revient après 3 autres mystères
  // Vies (29/11/2026, revu le 02/12/2026) : une rencontre ratée ou abandonnée coûte une vie ; trouver l'animal n'en coûte pas.
  // Une vie revient tous les quarts d'heure. Il faut au moins une vie pour lancer une rencontre.
  const VIES_MAX = 3;                                 // réserve maximale (5 jusqu'au 02/12/2026 : trouver ne coûte plus de vie)
  const RECHARGE_MIN = 15;                            // minutes pour regagner une vie
  const PRIX_VIE = 30;                                // points pour acheter une vie (jamais d'argent réel)
  // Tirage selon la rareté (29/11/2026) : une rare sort rarement. Poids d'une espèce dans le tirage :
  const POIDS_TIRAGE = { commun: 1, rare: 0.45, epique: 0.2, legendaire: 0.07 };
  const GARANTIE_RARE = 8;                            // au plus 8 mystères de suite sans Rare (ou mieux) : le 8e en sera une
  const VERSION = '0.5 · 02/12/2026';                 // affichée dans les options ; 5 touchers rapides = vies illimitées (code de triche pour les essais)
                                                      // à changer avec : python Outils\changer_version.py 0.4
  const TERRITOIRE = 'des Alpes';                    // le lot 1 ; le mystère du jour par territoire viendra à l'étape 4
  const GROUPES = {
    Mammiferes: { nom: 'Mammifère', depart: 'Un mammifère', couleur: '#A4532E' },
    Oiseaux: { nom: 'Oiseau', depart: 'Un oiseau', couleur: '#4E7A35' },
    Amphibiens: { nom: 'Amphibien', depart: 'Un amphibien', couleur: '#2C7A6E' },
    Reptiles: { nom: 'Reptile', depart: 'Un reptile', couleur: '#7D6A2A' }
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
  const H_ASPIRE = ['herisson', 'hibou', 'heron', 'hulotte'];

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
    options: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    oeil: '<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>',
    retour: '<path d="M9 5L3 11l6 6"/><path d="M3 11h11a6 6 0 0 1 0 12h-2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    tourner: '<path d="M4 12a8 8 0 0 1 14-5.3L20 9"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5.3L4 15"/><path d="M4 20v-5h5"/>'
  };
  const ETOILE = '<svg class="ico" viewBox="0 0 24 24"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"/></svg>';
  function ico(nom, cls) { return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONES[nom] || ICONES.fait) + '</svg>'; }

  // ================= Sauvegarde (clés propres à Bestio) =================
  const CLES = { carnet: 'bestio-carnet', points: 'bestio-points', theme: 'bestio-theme', partie: 'bestio-partie', attente: 'bestio-attente', compteur: 'bestio-compteur', nouveau: 'bestio-nouveau', dernier: 'bestio-dernier', vies: 'bestio-vies', illimite: 'bestio-illimite', sansRare: 'bestio-sans-rare', lieux: 'bestio-lieux' };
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
    lieux: lire(CLES.lieux, [])           // filtre par lieux (options) : les lieux décochés ; vide = tous les lieux
  };
  if (!Array.isArray(S.lieux)) S.lieux = [];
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

  // ================= Les espèces =================
  let ESP = [];          // dans l'ordre du carnet
  let PAR_ID = {};

  function construire(pistes, fiches) {
    const fid = {}; fiches.forEach((f) => { fid[f.id] = f; });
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
        rarete: rarete, statut: f.statut_france || '',
        piste: p.piste,
        sosies: (f.sosies || '').split(';').map((s) => s.trim()).filter(Boolean),
        reperes: [f.repere_1, f.repere_2, f.repere_3].filter(Boolean),
        territoire: p.territoire || TERRITOIRE,
        photo: base + photo,
        mini: base + (f.mini || photo.replace(/^Images\//, 'Images/mini/')),   // miniature de 360 px (carnet)
        photoProvisoire: !!f.photo_provisoire,           // photo pas encore validée : la silhouette en tient lieu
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

  // ================= Règles =================
  // Points (décidé par Aubin le 29/11/2026) : 8 points si l'on trouve au 1er indice, 1 de moins par indice lu,
  // puis toujours 1 point à partir du 8e indice. Tous les indices comptent, faits étonnants et photo compris.
  // La photo nette ne coûte rien. Le tout est multiplié par le mode (duo ×1, carré ×2, cash ×3).
  const POINTS_DEPART = 8;
  function nbIndices(e) { return e.piste.length; }
  function indicesRestants(e, lus) { return nbIndices(e) - lus; }
  function pointsBase(lus) { return Math.max(1, POINTS_DEPART + 1 - lus); }
  function pointsPour(e, lus, mode) { return pointsBase(lus) * MULTI[mode]; }

  // Filtre par lieux (02/12/2026, demandé par Aubin) : les rencontres sont tirées dans les lieux cochés dans les options.
  // On retient les lieux décochés : un lieu ajouté plus tard est donc coché d'office.
  function tousLesLieux() { return [...new Set(ESP.map((e) => e.territoire))]; }
  function lieuxActifs() { const t = tousLesLieux().filter((x) => !S.lieux.includes(x)); return t.length ? t : tousLesLieux(); }
  function nomLieu(t) { const n = t.replace(/^(des |du |de la |de l’|de l'|d’|d'|de )/, ''); return n.charAt(0).toUpperCase() + n.slice(1); }
  function estTrouvee(e) { return !!S.carnet[e.id] && S.carnet[e.id].etat === 'trouve'; }

  function tirer() {
    const actifs = lieuxActifs();
    let pasTrouvees = ESP.filter((e) => !estTrouvee(e) && actifs.includes(e.territoire));
    // Tout est trouvé dans les lieux cochés (choix C d'Aubin, 02/12/2026) : on tire ailleurs, sans message ;
    // le lieu fini porte « Complet » dans les options.
    if (!pasTrouvees.length) pasTrouvees = ESP.filter((e) => !estTrouvee(e));
    if (!pasTrouvees.length) return null;
    let choix = pasTrouvees.filter((e) => !(S.attente[e.id] > 0) && e.id !== S.dernier);
    if (!choix.length) choix = pasTrouvees.filter((e) => e.id !== S.dernier);
    if (!choix.length) choix = pasTrouvees;
    // Rare garantie : après GARANTIE_RARE - 1 mystères sans Rare (ou mieux), on ne tire que parmi les Rares et plus.
    if (S.sansRare >= GARANTIE_RARE - 1) {
      const rares = choix.filter((e) => e.rarete !== 'commun');
      if (rares.length) choix = rares;
    }
    // Tirage pondéré : une Légendaire pèse 0,07, une Commune 1.
    const total = choix.reduce((s, e) => s + (POIDS_TIRAGE[e.rarete] || 1), 0);
    let x = Math.random() * total, tiree = choix[choix.length - 1];
    for (const e of choix) { x -= POIDS_TIRAGE[e.rarete] || 1; if (x < 0) { tiree = e; break; } }
    return tiree;
  }

  // « des Alpes et d’Afrique de l’Est » : les régions du carnet, dans l'ordre où elles arrivent
  function territoiresDuCarnet(liste) {
    const t = liste || tousLesLieux();
    return t.length > 1 ? t.slice(0, -1).join(', ') + ' et ' + t[t.length - 1] : (t[0] || TERRITOIRE);
  }

  function mauvaisChoix(e, combien) {
    const pris = new Set([e.id]), res = [];
    const paliers = [
      ESP.filter((x) => e.sosies.includes(x.nom)),
      ESP.filter((x) => x.famille && x.famille === e.famille),
      ESP.filter((x) => x.ordre && x.ordre === e.ordre),
      ESP.filter((x) => x.groupe === e.groupe && x.territoire === e.territoire),   // même groupe et même région d'abord
      ESP.filter((x) => x.groupe === e.groupe)   // le groupe est donné au départ : jamais de choix hors groupe
    ];
    for (const p of paliers) {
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
      '<h2>Plus de vie pour l’instant</h2><p>Une vie revient tous les quarts d’heure.</p>' +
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
        '<p class="sous">Si vous trouvez l’animal, vous gardez votre vie. Une rencontre ratée ou abandonnée en coûte une. Une vie revient tous les quarts d’heure, jusqu’à ' + VIES_MAX + '.</p>' +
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
      if (document.querySelector('.accueil')) afficherAccueil();
      if ($('#vies').classList.contains('ouverte')) ouvrirVies();
    }
  }

  function nouveauMystere() {
    const e = tirer();
    if (!e) { S.partie = null; sauver(); return afficherCarnetComplet(); }
    if (!aUneVie()) { S.partie = null; sauver(); majEntete(); return afficherSansVie(); }
    S.sansRare = e.rarete === 'commun' ? S.sansRare + 1 : 0;
    majEntete();
    S.compteur += 1;
    // commence : faux tant que l'annonce (lieu et groupe, en pleine page) est à l'écran
    S.partie = { id: e.id, lus: 1, vue: 0, nette: false, numero: S.compteur, mode: null, choix: null, commence: false };
    sauver();
    afficherMystere();
  }

  function finirMystere(gagne, mode) {
    const p = S.partie, e = PAR_ID[p.id];
    // les espèces en attente se rapprochent de leur retour
    for (const k in S.attente) { S.attente[k] -= 1; if (S.attente[k] <= 0) delete S.attente[k]; }
    S.dernier = e.id;
    const resultat = { id: e.id, lus: p.lus, nette: p.nette, mode: mode, gagne: gagne };
    if (gagne) {
      const pts = pointsPour(e, p.lus, mode);
      const derniere = e.piste[p.lus - 1];
      S.carnet[e.id] = {
        etat: 'trouve', date: new Date().toISOString(), mode: mode, points: pts,
        indicesLus: p.lus, indicesTotal: nbIndices(e),
        gagnant: derniere ? derniere.nom : ''
      };
      pointsAffiches = S.points;                 // l'en-tête garde l'ancien total jusqu'à l'ouverture de la carte
      S.points += pts; S.nouveau = e.id; resultat.points = pts;
    } else {
      const avant = S.carnet[e.id];
      S.carnet[e.id] = { etat: 'vu', date: new Date().toISOString(), fois: ((avant && avant.fois) || 0) + 1 };
      S.attente[e.id] = ATTENTE_RATEE;
      perdreVie();                               // seule une rencontre ratée (ou abandonnée) coûte une vie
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
      '<h2 class="annonce-groupe">' + esc(g.depart || 'Un animal') + '</h2>' +
      '<p class="annonce-lieu">' + ico('ou') + esc(e.territoire) + '</p>' +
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
    const surPhoto = e.piste[p.lus - 1].indice === 'photo';
    let libSuivant = 'Indice suivant', suivantPossible = !derniere;
    if (derniere && surPhoto && !p.nette) { libSuivant = 'Photo nette'; suivantPossible = true; }
    else if (derniere) libSuivant = 'Plus d’indice';

    let corps;
    if (s.indice === 'photo') {
      const floue = !p.nette;
      corps = '<div class="carte-indice photo" data-cle="' + p.vue + '-' + floue + '">' +
        '<div class="tete"><span class="rond">' + ico('photo') + '</span><span class="nom">Sa photo</span><span class="num">' + (p.vue + 1) + '/' + total + '</span></div>' +
        '<div class="cadre-photo"><img src="' + esc(e.photo) + '" alt="Photo de l’animal à trouver" class="' + (floue ? 'floue' : '') + '" draggable="false">' +
        '<span class="mention">' + (e.photoProvisoire ? 'Photo à venir · silhouette' : floue ? 'Floue' : 'Nette') + '</span></div></div>';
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
      '<div class="depart" style="--g:' + (GROUPES[e.groupe] || {}).couleur + '"><span class="depart-pastille"></span>' + esc(((GROUPES[e.groupe] || {}).depart || 'Un animal') + ' ' + e.territoire) + '</div>' +
      '<div class="progression" aria-hidden="true">' + points + '</div>' +
      '<div class="points-jeu">Rencontre n° ' + p.numero + ' · encore <b>' + restants + '</b> indice' + (restants > 1 ? 's' : '') + ' à lire · jusqu’à <b>' + pointsPour(e, p.lus, 'cash') + ' pts</b> en cash</div>' +
      corps +
      '<div class="etiquettes">' + etiquettes + '</div>' +
      (p.lus > 1 ? '<p class="aide-revoir">Touchez un indice déjà lu pour le revoir.</p>' : '') +
      '<div class="rangee-btn"><button class="btn btn-doux" id="btn-suivant" ' + (suivantPossible ? '' : 'disabled') + '>' + libSuivant + '</button>' +
      '<button class="btn btn-plein" id="btn-sais">Je sais !</button></div>';

    $('#btn-suivant').onclick = () => {
      if (p.lus < total) { p.lus += 1; p.vue = p.lus - 1; }
      else if (surPhoto && !p.nette) { p.nette = true; p.vue = p.lus - 1; }
      sauver(); afficherMystere();
    };
    $('#btn-sais').onclick = () => ouvrirReponse();
    document.querySelectorAll('.etiquette').forEach((b) => { b.onclick = () => { p.vue = +b.dataset.vue; sauver(); afficherMystere(); }; });
    window.scrollTo({ top: 0 });
    // une réponse commencée avant un rechargement reprend là où elle était
    if (p.mode) ouvrirReponse();
  }

  // ================= Répondre (feuille du bas) =================
  function ouvrirFeuille(id) {
    $('#voile-' + id).hidden = false;
    const f = $('#' + id); f.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(() => f.classList.add('ouverte'));
  }
  function fermerFeuille(id) {
    ['feuille', 'options', 'vies'].forEach((x) => {
      if (id && x !== id) return;
      const f = $('#' + x); f.classList.remove('ouverte'); f.setAttribute('aria-hidden', 'true');
      $('#voile-' + x).hidden = true;
    });
  }

  const RAPPEL = '<div class="rappel">' + ico('info', 'petit') + '<span>Un seul essai. Si vous vous trompez, vous perdez une vie et l’espèce s’en va… mais elle reviendra plus tard.</span></div>';

  function ouvrirReponse() {
    const p = S.partie, e = PAR_ID[p.id];
    const f = $('#feuille');
    if (p.mode) return montrerChoix();
    const encore = p.lus < e.piste.length || (e.piste[p.lus - 1].indice === 'photo' && !p.nette);
    const restants = indicesRestants(e, p.lus);
    const ligne = (m, desc) => '<button class="mode" data-mode="' + m + '"><span><span class="m-nom">' + NOM_MODE[m] + '</span><br><span class="m-desc">' + desc + '</span></span>' +
      '<span class="m-pts">+' + pointsPour(e, p.lus, m) + ' pts<small>' + pointsBase(p.lus) + ' × ' + MULTI[m] + '</small></span></button>';
    f.innerHTML = '<div class="poignee"></div><h2>Qui est-ce ?</h2>' +
      '<p class="sous">Choisissez comment répondre. Les points s’affichent à droite : c’est ce que vous gagnez si vous trouvez.</p>' +
      '<div class="modes">' + ligne('duo', '2 choix') + ligne('carre', '4 choix') + ligne('cash', 'Tapez son nom') + '</div>' +
      RAPPEL +
      '<div class="pile-btn">' + (encore ? '<button class="btn btn-doux" id="btn-encore">Encore un indice d’abord</button>' : '<button class="btn btn-doux" id="btn-encore">Revenir aux indices</button>') + '</div>';
    f.querySelectorAll('.mode').forEach((b) => {
      b.onclick = () => {
        p.mode = b.dataset.mode;
        if (p.mode !== 'cash') p.choix = melanger([e.id].concat(mauvaisChoix(e, p.mode === 'duo' ? 1 : 3)));
        sauver(); montrerChoix();
      };
    });
    $('#btn-encore').onclick = () => {
      fermerFeuille('feuille');
      if (encore) $('#btn-suivant').click();
    };
    $('#voile-feuille').onclick = () => fermerFeuille('feuille');
    ouvrirFeuille('feuille');
  }

  function montrerChoix() {
    const p = S.partie, e = PAR_ID[p.id], f = $('#feuille');
    // Une fois le mode choisi, on ne peut plus revenir en arrière (les choix ont été vus).
    $('#voile-feuille').onclick = null;
    const pts = pointsPour(e, p.lus, p.mode);
    let html = '<div class="poignee"></div><div class="a-gagner"><span class="a-gagner-mode">' + NOM_MODE[p.mode] + '</span>' +
      '<span class="a-gagner-texte">Si vous trouvez :</span><span class="a-gagner-pts">+' + pts + ' points</span></div><h2>Qui est-ce ?</h2>';
    if (p.mode === 'cash') {
      html += '<p class="sous">Tapez son nom. Les accents et les majuscules ne comptent pas.</p>' +
        '<form id="form-cash" autocomplete="off"><input class="champ" id="champ-cash" type="text" placeholder="Son nom…" autocapitalize="off" spellcheck="false" enterkeyhint="done">' +
        RAPPEL + '<button class="btn btn-plein" style="width:100%" type="submit" id="btn-valider" disabled>Valider</button></form>';
    } else {
      html += '<p class="sous">Touchez la bonne réponse.</p><div class="choix ' + (p.mode === 'carre' ? 'carre' : '') + '">' +
        p.choix.map((id) => '<button data-id="' + id + '">' + esc(PAR_ID[id].nom) + '</button>').join('') + '</div>' + RAPPEL;
    }
    f.innerHTML = html;
    if (p.mode === 'cash') {
      const champ = $('#champ-cash'), btn = $('#btn-valider');
      champ.oninput = () => { btn.disabled = !normaliser(champ.value); };
      $('#form-cash').onsubmit = (ev) => { ev.preventDefault(); if (normaliser(champ.value)) finirMystere(bonNom(e, champ.value), 'cash'); };
      setTimeout(() => champ.focus(), 350);
    } else {
      f.querySelectorAll('.choix button').forEach((b) => { b.onclick = () => finirMystere(b.dataset.id === e.id, p.mode); });
    }
    ouvrirFeuille('feuille');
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
  function miniIndice(s, cls) {
    return '<div class="mini-indice ' + (s.indice === 'fait' ? 'fait ' : '') + (cls || '') + '"><div class="t">' + ico(s.indice, 'petit') + esc(libelleEtape(s)) + '</div><p>' + esc(s.texte) + '</p></div>';
  }

  function blocApprendre(e, lus, dejaMontre) {
    const nonLus = indicesNonLus(e, lus).filter((s) => s.indice !== 'signe' && s.texte !== dejaMontre);
    const signe = e.piste.find((s) => s.indice === 'signe');
    return '<div class="section-titre">' + ico('signe') + 'Son signe</div>' +
      '<div class="liste-indices">' + (signe ? miniIndice(signe, 'signe') : '') + '</div>' +
      '<div class="section-titre">' + ico('fait') + 'Ce que vous n’avez pas lu</div>' +
      '<div class="liste-indices">' + (nonLus.length ? nonLus.map((s) => miniIndice(s)).join('') : '<p class="rien">Vous avez tout lu : rien ne vous a échappé.</p>') + '</div>';
  }

  function afficherRate(r) {
    const e = PAR_ID[r.id];
    $('#ecran').innerHTML =
      '<div class="fin-tete"><h2>Pas cette fois</h2><p class="reponse">C’était ' + esc(avecArticle(e)) + '.</p>' +
      '<p>' + (e.feminin ? 'Elle' : 'Il') + ' reviendra dans une prochaine rencontre.</p>' +
      (S.illimite ? '' : '<p class="vie-perdue">' + ico('coeur', 'petit') + 'Une vie en moins</p>') + '</div>' +
      '<div class="photo-fin"><img src="' + esc(e.photo) + '" alt="' + esc(e.nom) + '"></div>' +
      '<p class="credit">' + esc(e.nom) + (e.sci ? ' · <i>' + esc(e.sci) + '</i>' : '') + (e.credit ? ' · Photo : ' + esc(e.credit) : '') + '</p>' +
      blocApprendre(e, r.lus) +
      '<div class="actions-fin pile-btn"><button class="btn btn-plein" id="btn-suite">Rencontre suivante</button><button class="btn btn-lien" id="btn-voir-carnet">Voir le carnet</button><button class="btn btn-lien" id="btn-fin-accueil">Accueil</button></div>';
    $('#btn-suite').onclick = nouveauMystere;
    $('#btn-voir-carnet').onclick = afficherCarnet;
    $('#btn-fin-accueil').onclick = versAccueil;
    window.scrollTo({ top: 0 });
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
    const lusTextes = e.piste.slice(0, lus).map((s) => s.texte);
    return e.faits.find((f) => !lusTextes.includes(f)) || null;
  }

  function afficherTrouve(r) {
    const e = PAR_ID[r.id], c = S.carnet[e.id];
    const fait = faitManque(e, r.lus);
    $('#ecran').innerHTML =
      '<div class="fin-tete"><h2>Trouvé !</h2><p class="reponse">C’était bien ' + esc(avecArticle(e)) + '.</p></div>' +
      htmlCarte(e) +
      '<div class="gain"><span class="bulle">+' + r.points + ' pts</span><span class="bulle">' + NOM_MODE[r.mode] + ' · ' + pointsBase(r.lus) + ' × ' + MULTI[r.mode] + '</span><span class="bulle">' + c.indicesLus + ' indice' + (c.indicesLus > 1 ? 's' : '') + ' lu' + (c.indicesLus > 1 ? 's' : '') + '</span>' +
      (S.illimite ? '' : '<span class="bulle vie-gardee">' + ico('coeur', 'petit') + 'Vie gardée</span>') + '</div>' +
      (fait ? '<div class="section-titre" style="color:var(--dore)">' + ico('fait') + 'Le fait étonnant que vous avez manqué</div><div class="liste-indices"><div class="mini-indice fait"><p>' + esc(fait) + '</p></div></div>' : '') +
      blocApprendre(e, r.lus, fait) +
      '<div class="actions-fin pile-btn"><button class="btn btn-plein" id="btn-suite">Rencontre suivante</button><button class="btn btn-doux" id="btn-voir-fiche">Voir sa fiche complète</button><button class="btn btn-lien" id="btn-voir-carnet">Voir le carnet</button><button class="btn btn-lien" id="btn-fin-accueil">Accueil</button></div>';
    $('#btn-suite').onclick = nouveauMystere;
    $('#btn-voir-carnet').onclick = afficherCarnet;
    $('#btn-fin-accueil').onclick = versAccueil;
    $('#btn-voir-fiche').onclick = () => afficherFiche(e, () => afficherTrouve(r));
    window.scrollTo({ top: 0 });
  }

  // ================= Abandon (29/11/2026, règle d'Aubin) =================
  // Pas de reprise : une rencontre pas finie est abandonnée (retour à l'accueil, page fermée ou rechargée).
  // Abandonner coûte une vie (comme une rencontre ratée) ; l'espèce n'est pas notée « vue » mais attend comme
  // une ratée avant de revenir (sinon on pourrait lire ses indices, abandonner et la retrouver aussitôt).
  // Quitter pendant l'annonce, avant le premier indice, ne coûte rien.
  function abandonner() {
    const p = S.partie; if (!p) return;
    for (const k in S.attente) { S.attente[k] -= 1; if (S.attente[k] <= 0) delete S.attente[k]; }
    if (PAR_ID[p.id]) { S.attente[p.id] = ATTENTE_RATEE; S.dernier = p.id; }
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
  function afficherAccueil() {
    fermerFeuille();
    majVies();
    const nT = ESP.filter((e) => S.carnet[e.id] && S.carnet[e.id].etat === 'trouve').length;
    const plein = S.vies.n >= VIES_MAX;
    const jouer = '<button class="btn btn-plein accueil-jouer" id="acc-jouer">Nouvelle rencontre<small>' + (S.illimite ? 'Vies illimitées' : S.vies.n ? 'Trouvez l’animal pour garder votre vie' : 'Plus de vie pour l’instant') + '</small></button>';
    $('#ecran').innerHTML =
      '<div class="accueil">' +
      '<h1 class="accueil-nom" aria-label="Bestio">Besti<svg class="logo-o accueil-o" viewBox="0 0 80 100" aria-hidden="true"><circle cx="21" cy="31" r="8"/><circle cx="59" cy="31" r="8"/><circle class="anneau" cx="40" cy="64.7" r="27.3"/><path class="yeux" d="M26.5 63 Q32 56.95 37.5 63 Q32 67.235 26.5 63Z M42.5 63 Q48 56.95 53.5 63 Q48 67.235 42.5 63Z"/></svg></h1><p class="accueil-sous">Les animaux ' + esc(territoiresDuCarnet(lieuxActifs())) + '</p>' +
      '<button class="accueil-vies" id="acc-vies"><span class="coeurs">' + htmlVies() + '</span>' +
      '<span class="accueil-recharge" id="acc-recharge">' + (S.illimite ? 'Vies illimitées' : plein ? 'Réserve pleine' : 'Prochaine vie dans <b id="compte-a-rebours">' + chrono(prochaineVieMs()) + '</b>') + '</span></button>' +
      '<div class="pile-btn accueil-menu">' + jouer +
      '<button class="btn btn-doux accueil-carnet" id="acc-carnet">' + ico('carnet') + '<span class="accueil-carnet-txt">Mon carnet<span class="barre"><span style="width:' + (100 * nT / ESP.length) + '%"></span></span></span><b>' + nT + ' / ' + ESP.length + '</b></button>' +
      '<button class="btn btn-lien" id="acc-options">' + ico('options', 'petit') + 'Options</button></div>' +
      '</div>';
    $('#acc-jouer').onclick = nouveauMystere;
    $('#acc-carnet').onclick = afficherCarnet;
    $('#acc-options').onclick = ouvrirOptions;
    $('#acc-vies').onclick = ouvrirVies;
    window.scrollTo({ top: 0 });
  }

  // ================= Écran : le carnet =================
  function afficherCarnet() {
    fermerFeuille();
    const trouvees = ESP.filter((e) => S.carnet[e.id] && S.carnet[e.id].etat === 'trouve');
    const parRar = (r) => trouvees.filter((e) => e.rarete === r).length + '/' + ESP.filter((e) => e.rarete === r).length;
    const cases = ESP.map((e) => {
      const c = S.carnet[e.id];
      if (c && c.etat === 'trouve') {
        return '<button class="case trouvee ' + e.rarete + '" data-id="' + e.id + '"><span class="num">' + String(e.n).padStart(3, '0') + '</span>' +
          (S.nouveau === e.id ? '<span class="nouveau">Nouveau</span>' : '') +
          '<span class="ph"><img src="' + esc(e.mini) + '" alt="" loading="lazy" onerror="this.onerror=null;this.src=\'' + esc(e.photo) + '\'"></span><span class="nm">' + esc(e.nom) + '</span></button>';
      }
      return '<button class="case ' + (c ? 'vue' : '') + '" data-id="' + e.id + '"><span class="num">' + String(e.n).padStart(3, '0') + '</span>' +
        '<span class="sil">' + (e.silhouette ? '<img src="' + esc(e.silhouette) + '" alt="" loading="lazy">' : '') + '</span>' +
        (c ? '<span class="oeil">' + ico('oeil', 'petit') + 'vue</span>' : '') + '</button>';
    }).join('');
    $('#ecran').innerHTML =
      '<div class="carnet-tete"><h2>Mon carnet</h2><span class="carnet-compte">' + trouvees.length + ' / ' + ESP.length + '</span></div>' +
      '<div class="carnet-raretes"><span><i style="background:#fff;border:1px solid var(--trait)"></i>Communes ' + parRar('commun') + '</span>' +
      '<span><i style="background:var(--rare)"></i>Rares ' + parRar('rare') + '</span><span><i style="background:var(--epique)"></i>Épiques ' + parRar('epique') + '</span>' +
      '<span><i style="background:var(--legendaire)"></i>Légendaires ' + parRar('legendaire') + '</span></div>' +
      '<div class="barre"><div style="width:' + (100 * trouvees.length / ESP.length) + '%"></div></div>' +
      '<div class="grille">' + cases + '</div>' +
      '<div class="actions-fin pile-btn"><button class="btn btn-plein" id="btn-jouer">' + 'Nouvelle rencontre' + '</button><button class="btn btn-lien" id="btn-carnet-accueil">Accueil</button></div>';
    document.querySelectorAll('.case').forEach((b) => { b.onclick = () => ouvrirCase(PAR_ID[b.dataset.id]); });
    $('#btn-jouer').onclick = nouveauMystere;
    $('#btn-carnet-accueil').onclick = versAccueil;
    window.scrollTo({ top: 0 });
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
  function poids(a, b) {
    if (!vrai(a) && !vrai(b)) return '';
    const max = vrai(b) ? b : a;
    if (max < 1) return fourchette(vrai(a) ? Math.round(a * 1000) : a, vrai(b) ? Math.round(b * 1000) : b, 'g');
    return fourchette(a, b, 'kg');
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
      ORDRE_FICHE.filter((k) => parIndice[k]).map((k) => miniIndice(parIndice[k], k === 'signe' ? 'signe' : '')).join('') + '</div>' +

      '<div class="section-titre">' + ico('tourner') + 'Ma trace</div><div class="fiche-bloc">' +
      ligneFiche('Trouvée le', dateCourte(c.date)) + ligneFiche('Indices lus', c.indicesLus ? c.indicesLus + ' sur ' + (c.indicesTotal || nbIndices(e)) : '') +
      ligneFiche('Indice gagnant', c.gagnant) + ligneFiche('Mode de réponse', NOM_MODE[c.mode]) + ligneFiche('Points', c.points != null ? String(c.points) : '') + '</div>' +

      '<p class="credit">' + (e.photoProvisoire ? 'Photo à venir.' : 'Photo : ' + esc(e.credit) + (vrai(f.photo_source) ? ' · <a href="' + esc(f.photo_source) + '" target="_blank" rel="noopener">source</a>' : '') + '.') +
        (f.region_monde ? ' Données : AVONET, EltonTraits, Wikipédia.' : ' Données : Myriade.') + '</p>' +
      '<div class="actions-fin pile-btn"><button class="btn btn-doux" id="btn-retour-fiche-bas">Retour</button></div>';
    $('#btn-retour-fiche').onclick = retour; $('#btn-retour-fiche-bas').onclick = retour;
    window.scrollTo({ top: 0 });
  }

  function afficherCarnetComplet() {
    $('#ecran').innerHTML = '<div class="vide-total"><h2>Carnet complet !</h2><p>Vous avez trouvé les ' + ESP.length + ' espèces ' + esc(territoiresDuCarnet()) + '. D’autres territoires arrivent bientôt.</p>' +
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
      const lieux = tousLesLieux(), actifs = lieuxActifs();
      const blocLieux = lieux.length < 2 ? '' : '<div class="option"><div class="option-nom">Lieux des rencontres</div>' +
        '<div class="lieux">' + lieux.map((t, i) => { const esp = ESP.filter((e) => e.territoire === t), nT = esp.filter(estTrouvee).length, complet = nT >= esp.length;
          return '<button data-lieu="' + i + '" class="' + (actifs.includes(t) ? 'actif' : '') + (complet ? ' complet' : '') + '" aria-pressed="' + actifs.includes(t) + '"><span class="coche"></span><span class="lieu-nom">' + esc(nomLieu(t)) + '</span><small>' + (complet ? 'Complet · ' : '') + nT + ' / ' + esp.length + '</small></button>'; }).join('') + '</div>' +
        '<p class="petit-texte" style="margin:8px 0 0">Les rencontres sont tirées dans les lieux cochés' + (S.partie ? ', à partir de la prochaine' : '') + '. Le carnet garde tous les lieux.</p></div>';
      f.innerHTML = '<div class="poignee"></div><h2>Options</h2><p class="sous">Réglages enregistrés sur cet appareil.</p>' +
        '<div class="option"><div class="option-nom">Thème</div><div class="segment"><button data-theme="clair" class="' + (S.theme !== 'fonce' ? 'actif' : '') + '">Clair</button><button data-theme="fonce" class="' + (S.theme === 'fonce' ? 'actif' : '') + '">Foncé</button></div></div>' + blocLieux +
        '<div class="option"><div class="option-nom">Ma partie</div><p class="petit-texte" style="margin:0 0 8px">' + Object.values(S.carnet).filter((c) => c.etat === 'trouve').length + ' carte(s) · ' + S.points + ' points · ' + S.compteur + ' rencontre(s) jouée(s)</p>' +
        '<button class="btn btn-danger ' + (arme ? 'armee' : '') + '" id="btn-effacer">' + (arme ? 'Toucher encore pour tout effacer' : 'Recommencer à zéro') + '</button></div>' +
        '<p class="petit-texte">Données : ' + esc(SOURCE) + '</p>' +
        (EN_LIGNE ? '<p class="petit-texte"><a href="credits.html">Crédits des photos et des silhouettes</a></p>' : '') +
        '<p class="petit-texte version" id="version">Bestio · version ' + VERSION + (S.illimite ? ' · vies illimitées' : '') + '</p>' +
        '<div class="pile-btn"><button class="btn btn-doux" id="btn-fermer-options">Fermer</button></div>';
      f.querySelectorAll('.segment button').forEach((b) => { b.onclick = () => { S.theme = b.dataset.theme; appliquerTheme(); sauver(); dessiner(); }; });
      f.querySelectorAll('.lieux button').forEach((b) => {
        b.onclick = () => {
          const t = lieux[+b.dataset.lieu];
          if (actifs.includes(t)) {
            if (actifs.length < 2) return bulle('Gardez au moins un lieu');
            S.lieux = S.lieux.concat([t]);
          } else S.lieux = S.lieux.filter((x) => x !== t);
          sauver(); dessiner();
        };
      });
      $('#btn-effacer').onclick = () => {
        if (!arme) { arme = true; return dessiner(); }
        S.carnet = {}; S.points = 0; S.partie = null; S.attente = {}; S.compteur = 0; S.nouveau = null; S.dernier = null; S.sansRare = 0;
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

  // ================= Démarrage =================
  let SOURCE = '';
  async function demarrer() {
    appliquerTheme();
    // le carnet et les options sont dans l'accueil (le menu) : plus d'icônes en haut à droite (29/11/2026)
    $('#btn-vies').onclick = ouvrirVies;
    $('#btn-accueil').onclick = versAccueil;
    try {
      const mode = await chargerDonnees();
      SOURCE = mode === 'json' ? 'fichiers du dossier Données (à jour)' : EN_LIGNE ? 'version en ligne du ' + (window.BESTIO_DATE || '?') : 'copie du ' + (window.BESTIO_DATE || '?') + ' (Jeu/donnees.js)';
    } catch (err) {
      $('#ecran').innerHTML = '<div class="vide-total"><h2>Données introuvables</h2><p>Le fichier <b>Jeu/donnees.js</b> manque. Dans le dossier Bestio, lancez :<br><code>python Outils\\preparer_jeu.py</code></p></div>';
      return;
    }
    // nettoie une sauvegarde qui viserait une espèce disparue du lot
    if (S.partie && !PAR_ID[S.partie.id]) S.partie = null;
    abandonner();                               // pas de reprise : une rencontre laissée en cours est abandonnée
    majVies();
    majEntete();
    afficherAccueil();                          // on arrive toujours sur l'accueil (le menu)
    setInterval(tic, 1000);
  }

  // Accès pour les essais (console du navigateur) : Bestio.etat()
  window.Bestio = { etat: () => JSON.parse(JSON.stringify(S)), especes: () => ESP, reglages: { VIES_MAX, RECHARGE_MIN, PRIX_VIE } };
  demarrer();
})();
