export type StoryObjectiveKind =
  | 'sapin'
  | 'workshop'
  | 'program'
  | 'run_program'
  | 'cocoa'
  | 'merchant'
  | 'forge'
  | 'carousel'
  | 'ferris-wheel'
  | 'directory'
  | 'mine'
  | 'legend'
  | 'chat'
  | 'combat'
  | 'like'
  | 'account';

export interface StoryLevel {
  id: string;
  chapter: 1 | 2 | 3 | 4;
  levelInChapter: number;
  title: string;
  description: string;
  lore: string;
  targetKind: StoryObjectiveKind;
  targetPos: { x: number; y: number };
  targetCount: number;
  rewardGold: number;
  rewardXp: number;
}

export interface StoryChapter {
  id: number;
  title: string;
  subtitle: string;
  description: string;
  bgGradient: string;
}

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 1,
    title: "Chapitre 1 : L'Éveil de l'Atelier",
    subtitle: "Les Fondations du Code et du Parc",
    description: "Partez en mission réelle dans le parc : allumez le Grand Sapin, visitez les attractions, dégustez un chocolat chaud et découvrez le bac à sable.",
    bgGradient: "from-amber-600 to-emerald-800",
  },
  {
    id: 2,
    title: "Chapitre 2 : Les Légendes du Grand Sapin",
    subtitle: "Récits Ancestraux et Attractions Web",
    description: "Explorez les allées du parc, ouvrez le grimoire de Noël, envoyez un message dans le chat et soutenez les créateurs de la communauté.",
    bgGradient: "from-emerald-700 to-sky-800",
  },
  {
    id: 3,
    title: "Chapitre 3 : Le Grand Rallye des Attractions",
    subtitle: "Visite Guidée des Stands et du Web",
    description: "Explorez les stands d'attractions, testez des applications web et console créées par la communauté, et dupliquez un script.",
    bgGradient: "from-sky-700 to-indigo-900",
  },
  {
    id: 4,
    title: "Chapitre 4 : L'Épreuve du Blizzard Boréal",
    subtitle: "Combat des Neiges et Liberté Totale",
    description: "Affrontez les créatures de givre dans l'arène sauvage, forgez votre équipement boréal et brisez le sceau pour débloquer le Mode Libre !",
    bgGradient: "from-red-700 to-amber-800",
  },
];

export const STORY_LEVELS: StoryLevel[] = [
  // ==========================================
  // CHAPITRE 1 : L'ÉVEIL DE L'ATELIER (1 - 10)
  // ==========================================
  {
    id: "ch1_l1",
    chapter: 1,
    levelInChapter: 1,
    title: "1.1 Le Premier Souffle",
    description: "Marchez jusqu'au Grand Sapin au centre du parc (1300, 1090) et interagissez avec lui (touche E ou clic).",
    lore: "Le Grand Sapin pulse au rythme des compilations du monde entier. Son aura réchauffe tout le parc de Noël.",
    targetKind: "sapin",
    targetPos: { x: 1300, y: 1090 },
    targetCount: 1,
    rewardGold: 30,
    rewardXp: 60,
  },
  {
    id: "ch1_l2",
    chapter: 1,
    levelInChapter: 2,
    title: "1.2 Premier Stand de Code",
    description: "Rapprochez-vous d'un stand de programme dans le parc et appuyez sur E pour inspecter son attraction.",
    lore: "Chaque chalet en bois du parc héberge un programme autonome accessible à tous les visiteurs.",
    targetKind: "program",
    targetPos: { x: 840, y: 540 },
    targetCount: 1,
    rewardGold: 35,
    rewardXp: 70,
  },
  {
    id: "ch1_l3",
    chapter: 1,
    levelInChapter: 3,
    title: "1.3 Exécution dans le Bac à Sable",
    description: "Ouvrez une attraction et cliquez sur « Lancer » pour exécuter le code dans la sandbox sécurisée.",
    lore: "La sandbox isole le code et lui donne vie sous vos yeux avec un rendu fluide et immédiat.",
    targetKind: "run_program",
    targetPos: { x: 1060, y: 540 },
    targetCount: 1,
    rewardGold: 40,
    rewardXp: 80,
  },
  {
    id: "ch1_l4",
    chapter: 1,
    levelInChapter: 4,
    title: "1.4 Chocolat Chaud Réconfortant",
    description: "Rejoignez le stand de Chocolat Chaud (1300, 930) et buvez un chocolat pour restaurer vos PV et PM.",
    lore: "Un bon chocolat chaud à la cannelle redonne 100 % de concentration aux codeurs d'hiver.",
    targetKind: "cocoa",
    targetPos: { x: 1300, y: 930 },
    targetCount: 1,
    rewardGold: 45,
    rewardXp: 90,
  },
  {
    id: "ch1_l5",
    chapter: 1,
    levelInChapter: 5,
    title: "1.5 La Forge du Forgeron",
    description: "Visitez le chalet du Forgeron RPG (1620, 1110) et ouvrez la Forge d'équipement.",
    lore: "Le forgeron nain prépare les armes et armures les plus résistantes contre le gel boréal.",
    targetKind: "merchant",
    targetPos: { x: 1620, y: 1110 },
    targetCount: 1,
    rewardGold: 50,
    rewardXp: 100,
  },
  {
    id: "ch1_l6",
    chapter: 1,
    levelInChapter: 6,
    title: "1.6 Le Carrousel Magique",
    description: "Dirigez-vous vers le Carrousel Enchanté à l'ouest (640, 920) et faites un tour de manège.",
    lore: "Chaque rotation du carrousel accélère le flux d'instructions et égaie le cœur des enfants.",
    targetKind: "carousel",
    targetPos: { x: 640, y: 920 },
    targetCount: 1,
    rewardGold: 55,
    rewardXp: 110,
  },
  {
    id: "ch1_l7",
    chapter: 1,
    levelInChapter: 7,
    title: "1.7 La Grande Roue Polaire",
    description: "Grimpez à bord de la Grande Roue Polaire à l'est (1960, 920) pour admirer le parc en hauteur.",
    lore: "Du sommet de la Grande Roue, la vue sur les sapins illuminés et les stands est féerique.",
    targetKind: "ferris-wheel",
    targetPos: { x: 1960, y: 920 },
    targetCount: 1,
    rewardGold: 60,
    rewardXp: 120,
  },
  {
    id: "ch1_l8",
    chapter: 1,
    levelInChapter: 8,
    title: "1.8 L'Atelier de Publication",
    description: "Visitez l'Atelier des Créateurs (980, 840) pour découvrir le studio où concevoir vos propres stands.",
    lore: "Ici naissent les idées les plus brillantes. Chacun peut concevoir son jeu ou outil interactif.",
    targetKind: "workshop",
    targetPos: { x: 980, y: 840 },
    targetCount: 1,
    rewardGold: 70,
    rewardXp: 140,
  },
  {
    id: "ch1_l9",
    chapter: 1,
    levelInChapter: 9,
    title: "1.9 Le Répertoire du Parc",
    description: "Consultez le Plan du Parc & Répertoire (980, 1110) pour voir la liste complète des attractions.",
    lore: "Le répertoire référence tous les programmes publics classés par catégories et popularité.",
    targetKind: "directory",
    targetPos: { x: 980, y: 1110 },
    targetCount: 1,
    rewardGold: 80,
    rewardXp: 160,
  },
  {
    id: "ch1_l10",
    chapter: 1,
    levelInChapter: 10,
    title: "1.10 Forger son Premier Équipement",
    description: "Ouvrez la Forge (chez le marchand ou touche C) et améliorez votre Arme ou Armure au palier suivant.",
    lore: "Votre équipement scintille d'une lueur magique. Vous êtes prêt pour les secrets du Grand Sapin !",
    targetKind: "forge",
    targetPos: { x: 1620, y: 1110 },
    targetCount: 1,
    rewardGold: 100,
    rewardXp: 200,
  },

  // ==========================================
  // CHAPITRE 2 : LES LÉGENDES DU GRAND SAPIN (11 - 20)
  // ==========================================
  {
    id: "ch2_l1",
    chapter: 2,
    levelInChapter: 1,
    title: "2.1 L'Étoile Boréale",
    description: "Ouvrez le grimoire de la Légende de Noël (icône de livre dans le HUD) pour lire le récit de l'Étoile Source.",
    lore: "L'Étoile Source veille sur les enfants sages et alimente la magie des algorithmes de Noël.",
    targetKind: "legend",
    targetPos: { x: 1300, y: 1090 },
    targetCount: 1,
    rewardGold: 90,
    rewardXp: 180,
  },
  {
    id: "ch2_l2",
    chapter: 2,
    levelInChapter: 2,
    title: "2.2 Lancement d'Attraction Web",
    description: "Trouvez un stand de programme et exécutez son application dans la sandbox.",
    lore: "L'interactivité web apporte vie et couleur aux créations de la communauté.",
    targetKind: "run_program",
    targetPos: { x: 1540, y: 540 },
    targetCount: 1,
    rewardGold: 95,
    rewardXp: 190,
  },
  {
    id: "ch2_l3",
    chapter: 2,
    levelInChapter: 3,
    title: "2.3 Avenue Nord des Stands",
    description: "Rejoignez l'allée Nord du parc (1060, 540) pour explorer les chalets de programmation.",
    lore: "Cette allée borde les sapins géants où se réunissent les développeurs en herbe.",
    targetKind: "program",
    targetPos: { x: 1060, y: 540 },
    targetCount: 1,
    rewardGold: 100,
    rewardXp: 200,
  },
  {
    id: "ch2_l4",
    chapter: 2,
    levelInChapter: 4,
    title: "2.4 Message dans le Chat Mondial",
    description: "Appuyez sur T pour ouvrir le chat multijoueur et envoyez un message festif aux autres visiteurs.",
    lore: "La communication instantanée relie les codeurs du monde entier au cœur du parc.",
    targetKind: "chat",
    targetPos: { x: 1300, y: 1090 },
    targetCount: 1,
    rewardGold: 105,
    rewardXp: 210,
  },
  {
    id: "ch2_l5",
    chapter: 2,
    levelInChapter: 5,
    title: "2.5 Le Geste du Cœur (Like)",
    description: "Ouvrez un stand de programme et cliquez sur le cœur pour laisser un « J'aime » à l'auteur.",
    lore: "Chaque mention J'aime récompense le travail passionné d'un créateur indépendant.",
    targetKind: "like",
    targetPos: { x: 840, y: 540 },
    targetCount: 1,
    rewardGold: 110,
    rewardXp: 220,
  },
  {
    id: "ch2_l6",
    chapter: 2,
    levelInChapter: 6,
    title: "2.6 Guichet Mes Attractions",
    description: "Rendez-vous au Guichet Mes Attractions (1620, 840) pour inspecter vos stands sauvegardés.",
    lore: "Vos créations personnelles sont répertoriées ici, prêtes à être partagées ou modifiées.",
    targetKind: "mine",
    targetPos: { x: 1620, y: 840 },
    targetCount: 1,
    rewardGold: 115,
    rewardXp: 230,
  },
  {
    id: "ch2_l7",
    chapter: 2,
    levelInChapter: 7,
    title: "2.7 Pause Douceur au Chocolat",
    description: "Retournez au stand de Chocolat Chaud (1300, 930) pour déguster une nouvelle tasse fumante.",
    lore: "La vapeur chocolatée sent bon la vanille et la guimauve fondue.",
    targetKind: "cocoa",
    targetPos: { x: 1300, y: 930 },
    targetCount: 1,
    rewardGold: 120,
    rewardXp: 240,
  },
  {
    id: "ch2_l8",
    chapter: 2,
    levelInChapter: 8,
    title: "2.8 Profil et Sauvegarde",
    description: "Ouvrez le menu Mon Compte (icône de profil) pour vérifier votre identifiant de héros.",
    lore: "Votre compte sauvegarde tous vos records, vos niveaux et vos pièces d'or accumulées.",
    targetKind: "account",
    targetPos: { x: 1300, y: 1090 },
    targetCount: 1,
    rewardGold: 125,
    rewardXp: 250,
  },
  {
    id: "ch2_l9",
    chapter: 2,
    levelInChapter: 9,
    title: "2.9 Tour d'Honneur en Manège",
    description: "Faites un second tour sur le Carrousel ou la Grande Roue.",
    lore: "La musique entraînante des fêtes résonne dans tout le parc.",
    targetKind: "carousel",
    targetPos: { x: 640, y: 920 },
    targetCount: 1,
    rewardGold: 130,
    rewardXp: 260,
  },
  {
    id: "ch2_l10",
    chapter: 2,
    levelInChapter: 10,
    title: "2.10 Gardien des Légendes",
    description: "Revisitez le Grand Sapin au centre (1300, 1090) pour clore le Chapitre 2 en beauté.",
    lore: "Le Grand Sapin s'illumine de mille feux d'artifice dorés. Le rallye des attractions vous appelle !",
    targetKind: "sapin",
    targetPos: { x: 1300, y: 1090 },
    targetCount: 1,
    rewardGold: 160,
    rewardXp: 320,
  },

  // ==========================================
  // CHAPITRE 3 : LE GRAND RALLYE DES ATTRACTIONS (21 - 30)
  // ==========================================
  {
    id: "ch3_l1",
    chapter: 3,
    levelInChapter: 1,
    title: "3.1 L'Avenue Est du Parc",
    description: "Courez jusqu'à l'Avenue Est des stands (1740, 1140) pour découvrir les attractions du secteur.",
    lore: "L'allée Est est réputée pour ses jeux d'arcade féeriques et ses puzzles logiques.",
    targetKind: "program",
    targetPos: { x: 1740, y: 1140 },
    targetCount: 1,
    rewardGold: 140,
    rewardXp: 280,
  },
  {
    id: "ch3_l2",
    chapter: 3,
    levelInChapter: 2,
    title: "3.2 L'Avenue Ouest du Parc",
    description: "Explorez l'Avenue Ouest des stands (580, 1140) à proximité du grand lac gelé.",
    lore: "Les flocons étincellent au sol comme des diamants sous les lanternes dorées.",
    targetKind: "program",
    targetPos: { x: 580, y: 1140 },
    targetCount: 1,
    rewardGold: 150,
    rewardXp: 300,
  },
  {
    id: "ch3_l3",
    chapter: 3,
    levelInChapter: 3,
    title: "3.3 Visite de Nouveaux Stands",
    description: "Ouvrez 2 stands de programmes différents dans le parc pour explorer leurs algorithmes.",
    lore: "Chaque programme apporte une solution élégante ou un mini-jeu amusant.",
    targetKind: "program",
    targetPos: { x: 840, y: 540 },
    targetCount: 2,
    rewardGold: 160,
    rewardXp: 320,
  },
  {
    id: "ch3_l4",
    chapter: 3,
    levelInChapter: 4,
    title: "3.4 Exécution en Bac à Sable",
    description: "Lancez à nouveau l'exécution d'une attraction pour tester ses performances.",
    lore: "Observer un script s'exécuter en direct est la plus grande joie du développeur.",
    targetKind: "run_program",
    targetPos: { x: 1060, y: 540 },
    targetCount: 1,
    rewardGold: 170,
    rewardXp: 340,
  },
  {
    id: "ch3_l5",
    chapter: 3,
    levelInChapter: 5,
    title: "3.5 Téléportation Rapide",
    description: "Ouvrez le Répertoire du Parc (980, 1110) et utilisez la téléportation vers une attraction.",
    lore: "Les mages du code plient l'espace pour se déplacer instantanément vers les meilleurs stands.",
    targetKind: "directory",
    targetPos: { x: 980, y: 1110 },
    targetCount: 1,
    rewardGold: 180,
    rewardXp: 360,
  },
  {
    id: "ch3_l6",
    chapter: 3,
    levelInChapter: 6,
    title: "3.6 Nouvelle Amélioration d'Équipement",
    description: "Rendez-vous à la Forge du Marchand (1620, 1110) et améliorez votre équipement au palier 2.",
    lore: "Votre armure et votre arme absorbent les essences des runes boréales.",
    targetKind: "forge",
    targetPos: { x: 1620, y: 1110 },
    targetCount: 1,
    rewardGold: 190,
    rewardXp: 380,
  },
  {
    id: "ch3_l7",
    chapter: 3,
    levelInChapter: 7,
    title: "3.7 Découverte du Studio Créatif",
    description: "Ouvrez l'Atelier des Créateurs (980, 840) et préparez un brouillon d'attraction.",
    lore: "Partager une idée avec la communauté enrichit l'expérience de tous les visiteurs du parc.",
    targetKind: "workshop",
    targetPos: { x: 980, y: 840 },
    targetCount: 1,
    rewardGold: 200,
    rewardXp: 400,
  },
  {
    id: "ch3_l8",
    chapter: 3,
    levelInChapter: 8,
    title: "3.8 Dialogue Mondial",
    description: "Envoyez un second message dans le chat du parc pour échanger avec les joueurs connectés.",
    lore: "Les amitiés nouées au pied du sapin de Noël durent souvent toute une vie.",
    targetKind: "chat",
    targetPos: { x: 1300, y: 1090 },
    targetCount: 1,
    rewardGold: 210,
    rewardXp: 420,
  },
  {
    id: "ch3_l9",
    chapter: 3,
    levelInChapter: 9,
    title: "3.9 La Vue du Haut de la Roue",
    description: "Reprenez place dans la Grande Roue Polaire (1960, 920) pour contempler l'horizon enneigé.",
    lore: "Au loin, on aperçoit les ombres mouvantes des créatures du blizzard extérieur...",
    targetKind: "ferris-wheel",
    targetPos: { x: 1960, y: 920 },
    targetCount: 1,
    rewardGold: 220,
    rewardXp: 440,
  },
  {
    id: "ch3_l10",
    chapter: 3,
    levelInChapter: 10,
    title: "3.10 Maître du Rallye",
    description: "Rendez-vous au Grand Sapin (1300, 1090) pour valider votre triomphe sur le Chapitre 3 !",
    lore: "Vous connaissez tous les stands et toutes les attractions du parc ! L'heure de l'épreuve finale a sonné.",
    targetKind: "sapin",
    targetPos: { x: 1300, y: 1090 },
    targetCount: 1,
    rewardGold: 250,
    rewardXp: 500,
  },

  // ==========================================
  // CHAPITRE 4 : L'ÉPREUVE DU BLIZZARD BORÉAL (31 - 40)
  // ==========================================
  {
    id: "ch4_l1",
    chapter: 4,
    levelInChapter: 1,
    title: "4.1 Aux Portes du Blizzard",
    description: "Quittez la zone sûre centrale et marchez vers l'arène enneigée (2150, 1350) où rôdent les créatures.",
    lore: "Le blizzard siffle et le gel devient mordant. Les monstres protègent les secrets du parc.",
    targetKind: "combat",
    targetPos: { x: 2150, y: 1350 },
    targetCount: 1,
    rewardGold: 260,
    rewardXp: 520,
  },
  {
    id: "ch4_l2",
    chapter: 4,
    levelInChapter: 2,
    title: "4.2 Première Frappe de Combat",
    description: "Utilisez votre compétence d'attaque (touche 1 ou clic de souris) pour frapper un monstre de givre.",
    lore: "L'acier magique étincelle dans la neige polaire et disperse les brumes glaciales.",
    targetKind: "combat",
    targetPos: { x: 2150, y: 1350 },
    targetCount: 1,
    rewardGold: 280,
    rewardXp: 560,
  },
  {
    id: "ch4_l3",
    chapter: 4,
    levelInChapter: 3,
    title: "4.3 Chasse au Lutin Givré",
    description: "Attaquez et vainquez un monstre de givre dans l'arène extérieure.",
    lore: "Le lutin givré retourne à l'état de neige poudreuse en laissant un généreux butin d'or.",
    targetKind: "combat",
    targetPos: { x: 2150, y: 1350 },
    targetCount: 1,
    rewardGold: 300,
    rewardXp: 600,
  },
  {
    id: "ch4_l4",
    chapter: 4,
    levelInChapter: 4,
    title: "4.4 Sort Magique Nova",
    description: "Déclenchez votre sort magique Nova (touche 2) pour infliger de lourds dégâts de zone.",
    lore: "Une onde de choc boréale explose et fige les ennemis environnants.",
    targetKind: "combat",
    targetPos: { x: 2150, y: 1350 },
    targetCount: 1,
    rewardGold: 320,
    rewardXp: 640,
  },
  {
    id: "ch4_l5",
    chapter: 4,
    levelInChapter: 5,
    title: "4.5 Soin en Plein Combat",
    description: "Lancez votre compétence de soin (touche 3) pour récupérer des PV et résister au froid.",
    lore: "La chaleur des fêtes régénère votre corps et renforce votre détermination héroïque.",
    targetKind: "combat",
    targetPos: { x: 2150, y: 1350 },
    targetCount: 1,
    rewardGold: 340,
    rewardXp: 680,
  },
  {
    id: "ch4_l6",
    chapter: 4,
    levelInChapter: 6,
    title: "4.6 Renforcement à la Forge",
    description: "Revenez chez le Forgeron (1620, 1110) et montez votre équipement à son plein potentiel.",
    lore: "L'équipement forgé aux feux de Noël confère une résistance légendaire aux tempêtes.",
    targetKind: "forge",
    targetPos: { x: 1620, y: 1110 },
    targetCount: 1,
    rewardGold: 380,
    rewardXp: 760,
  },
  {
    id: "ch4_l7",
    chapter: 4,
    levelInChapter: 7,
    title: "4.7 Régénération Suprême au Cacao",
    description: "Buvez un chocolat chaud réparateur au chalet de cacao (1300, 930) avant l'épreuve finale.",
    lore: "Un breuvage divin préparé selon la recette secrète de la Mère Noël.",
    targetKind: "cocoa",
    targetPos: { x: 1300, y: 930 },
    targetCount: 1,
    rewardGold: 400,
    rewardXp: 800,
  },
  {
    id: "ch4_l8",
    chapter: 4,
    levelInChapter: 8,
    title: "4.8 La Chasse aux Créatures du Blizzard",
    description: "Retournez dans l'arène des monstres (2150, 1350) et éliminez les créatures de givre restantes.",
    lore: "Les créatures s'inclinent devant votre maîtrise exemplaire du combat et du code.",
    targetKind: "combat",
    targetPos: { x: 2150, y: 1350 },
    targetCount: 1,
    rewardGold: 450,
    rewardXp: 900,
  },
  {
    id: "ch4_l9",
    chapter: 4,
    levelInChapter: 9,
    title: "4.9 L'Ultime Étoile de Noël",
    description: "Consultez une dernière fois le Grimoire des Légendes pour percer le mystère du Grand Sapin.",
    lore: "Les prophéties anciennes annonçaient qu'un héros libérerait le parc de toute contrainte.",
    targetKind: "legend",
    targetPos: { x: 1300, y: 1090 },
    targetCount: 1,
    rewardGold: 500,
    rewardXp: 1000,
  },
  {
    id: "ch4_l10",
    chapter: 4,
    levelInChapter: 10,
    title: "4.10 Libération Totale & Déblocage du Mode Libre",
    description: "Rejoignez triomphalement le Grand Sapin au centre (1300, 1090) pour briser le sceau et déverrouiller le Mode Libre pour toujours !",
    lore: "Le sceau du mode histoire éclate dans un ciel étoilé d'or et d'émeraude ! Le parc tout entier s'offre désormais à vous en LIBERTÉ ABSOLUE !",
    targetKind: "sapin",
    targetPos: { x: 1300, y: 1090 },
    targetCount: 1,
    rewardGold: 1000,
    rewardXp: 2000,
  },
];

export interface StoryProgress {
  completedLevelIndex: number; // 0 to 40 (0 = none completed, 40 = all completed / Free Roam unlocked)
  unlockedFreeRoam: boolean;
}

export function loadSavedStoryProgress(): StoryProgress {
  try {
    if (typeof localStorage === 'undefined') return { completedLevelIndex: 0, unlockedFreeRoam: false };
    const raw = localStorage.getItem('codexlibre_story_progress');
    if (!raw) return { completedLevelIndex: 0, unlockedFreeRoam: false };
    const p = JSON.parse(raw) as Partial<StoryProgress>;
    const completedLevelIndex = Math.max(0, Math.min(40, Number(p.completedLevelIndex) || 0));
    const unlockedFreeRoam = Boolean(p.unlockedFreeRoam) || completedLevelIndex >= 40;
    return { completedLevelIndex, unlockedFreeRoam };
  } catch {
    return { completedLevelIndex: 0, unlockedFreeRoam: false };
  }
}

export function saveStoryProgress(progress: StoryProgress) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem('codexlibre_story_progress', JSON.stringify(progress));
  } catch {}
}

export function getNextStoryLevel(currentLevelId: string): StoryLevel | null {
  const idx = STORY_LEVELS.findIndex((l) => l.id === currentLevelId);
  if (idx >= 0 && idx < STORY_LEVELS.length - 1) {
    return STORY_LEVELS[idx + 1];
  }
  return null;
}

export function getCurrentActiveLevel(completedLevelIndex: number): StoryLevel {
  const safeIdx = Math.max(0, Math.min(STORY_LEVELS.length - 1, completedLevelIndex));
  return STORY_LEVELS[safeIdx];
}
