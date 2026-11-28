import { Courier, DeliveryZone, HeroMannequinLook, Order, Product } from '../types/lign';

export const HERO_IMAGE = '/src/assets/images/hero_mannequin_male_studio_1795834111461.jpg';
export const HERO_FEMALE_IMAGE = '/src/assets/images/hero_mannequin_female_feminin_1795834934427.jpg';

export const INITIAL_HERO_MANNEQUIN: HeroMannequinLook = {
  image: HERO_IMAGE,
  topProductId: 'surchemise-coton-lourd',
  bottomProductId: 'pantalon-tailleur-plisse',
  watchProductId: 'chronographe-acier-38',
  shoeProductId: 'derby-architecture',
  female: {
    image: HERO_FEMALE_IMAGE,
    topProductId: 'blazer-cropped-ecru',
    bottomProductId: 'jupe-midi-architecture',
    accessoryProductId: 'mini-sac-architecture',
    shoeProductId: 'escarpin-slingback-mat',
  },
};

export const STUDIO_IMAGE_PRESETS: { label: string; src: string }[] = [
  { label: 'Derby Cuir', src: '/src/assets/images/shoe_derby_carbon_1795379635166.jpg' },
  { label: 'Runner Suède', src: '/src/assets/images/shoe_runner_monolith_1795379635626.jpg' },
  { label: 'Escarpin Slingback', src: '/src/assets/images/studio_slingback_femme_1795834933856.jpg' },
  { label: 'Surchemise Coton', src: '/src/assets/images/apparel_overshirt_heavy_1795379634769.jpg' },
  { label: 'Pantalon Tailleur', src: '/src/assets/images/apparel_trouser_pleated_1795379634271.jpg' },
  { label: 'Blazer Cropped Écru', src: '/src/assets/images/studio_blazer_cropped_femme_1795834929418.jpg' },
  { label: 'Jupe Midi Plissée', src: '/src/assets/images/studio_jupe_midi_femme_1795834930108.jpg' },
  { label: 'Sac Messager', src: '/src/assets/images/accessory_messenger_leather_1795379634669.jpg' },
  { label: 'Mini Sac Cuir Mat', src: '/src/assets/images/studio_mini_sac_femme_1795834932072.jpg' },
  { label: 'Chronographe Acier', src: '/src/assets/images/accessory_watch_steel_1795379635125.jpg' },
];

export const PRODUCTS: Product[] = [
  {
    id: 'derby-architecture',
    sku: 'LIGN-CH-014',
    name: 'Derby Architecture Cuir Grainé',
    category: 'Chaussures',
    priceFcfa: 58000,
    composition: 'Cuir de veau pleine fleur grainé · Semelle gomme crantée haute densité · Doublure cuir naturel',
    fitNote: 'Coupe structurée fidèle à la pointure EU. Pointure de secours gratuite embarquée en option Essai 30/70.',
    studioNote: 'Capturé en studio Abidjan · Fond Gris Pierre #F3F3F4 · Optique 85 mm · 5600K',
    image: '/src/assets/images/shoe_derby_carbon_1795379635166.jpg',
    sizes: ['40', '41', '42', '43', '44', '45'],
    stockBySize: { '40': 3, '41': 4, '42': 6, '43': 5, '44': 3, '45': 2 },
    eligibleTryOn3070: true,
    has360View: true,
    dropLabel: 'Drop Vendredi 18h',
    angles: [
      { index: '01', label: 'Vue ¾ Avant', spec: 'LIGN-CH-014_02_troisquart.webp · 5600K', zoomClass: 'scale-100 object-center' },
      { index: '02', label: 'Profil Externe', spec: 'LIGN-CH-014_01_profil.webp · Axe horizontal', zoomClass: 'scale-110 object-[55%_52%]' },
      { index: '03', label: 'Vue Toe-Box', spec: 'LIGN-CH-014_03_dessus.webp · Proportions 85mm', zoomClass: 'scale-125 object-[28%_60%]' },
      { index: '04', label: 'Macro Grain & Semelle', spec: 'LIGN-CH-014_04_macro.webp · Cuir grainé', zoomClass: 'scale-150 object-[48%_56%]' },
      { index: '05', label: 'Plateau 360°', spec: 'LIGN-CH-014_360.mp4 · Rotation continue', zoomClass: 'scale-100 object-center' },
    ],
  },
  {
    id: 'runner-monolith',
    sku: 'LIGN-CH-021',
    name: 'Runner Monolith Suède & Mesh',
    category: 'Chaussures',
    priceFcfa: 45000,
    composition: 'Suède anthracite brossé · Mesh technique respirant · Semelle intermédiaire sculptée bi-densité',
    fitNote: 'Amorti urbain calibré pour les déplacements quotidiens à Abidjan. Option Essai 30/70 active.',
    studioNote: 'Capturé en studio Abidjan · Fond Gris Pierre #F3F3F4 · Optique 85 mm · 5600K',
    image: '/src/assets/images/shoe_runner_monolith_1795379635626.jpg',
    sizes: ['39', '40', '41', '42', '43', '44', '45'],
    stockBySize: { '39': 2, '40': 4, '41': 5, '42': 7, '43': 6, '44': 4, '45': 2 },
    eligibleTryOn3070: true,
    has360View: true,
    dropLabel: 'Drop Vendredi 18h',
    angles: [
      { index: '01', label: 'Vue ¾ Avant', spec: 'LIGN-CH-021_02_troisquart.webp · 5600K', zoomClass: 'scale-100 object-center' },
      { index: '02', label: 'Profil Externe', spec: 'LIGN-CH-021_01_profil.webp · Semelle sculptée', zoomClass: 'scale-110 object-[45%_55%]' },
      { index: '03', label: 'Vue Toe-Box', spec: 'LIGN-CH-021_03_dessus.webp · Suède & mesh', zoomClass: 'scale-125 object-[35%_58%]' },
      { index: '04', label: 'Macro Matière', spec: 'LIGN-CH-021_04_macro.webp · Coutures ton/ton', zoomClass: 'scale-150 object-[58%_50%]' },
      { index: '05', label: 'Plateau 360°', spec: 'LIGN-CH-021_360.mp4 · Rotation continue', zoomClass: 'scale-100 object-center' },
    ],
  },
  {
    id: 'surchemise-coton-lourd',
    sku: 'LIGN-VT-108',
    name: 'Surchemise Coton Lourd 340 GSM',
    category: 'Vêtements',
    priceFcfa: 34000,
    composition: '100 % coton sergé lourd 340 g/m² · Patte de boutonnage dissimulée · Deux poches poitrine carrées',
    fitNote: 'Coupe droite architecturale. Le mannequin sur la couverture mesure 184 cm et porte une taille L.',
    studioNote: 'Packshot mannequin invisible · Fond Gris Pierre #F3F3F4 · Étalonné ColorChecker',
    image: '/src/assets/images/apparel_overshirt_heavy_1795379634769.jpg',
    sizes: ['S', 'M', 'L', 'XL'],
    stockBySize: { S: 4, M: 8, L: 6, XL: 3 },
    eligibleTryOn3070: false,
    has360View: false,
    dropLabel: 'Stock Dépôt Abidjan',
    angles: [
      { index: '01', label: 'Packshot Face', spec: 'LIGN-VT-108_01_face.webp · Mannequin invisible', zoomClass: 'scale-100 object-center' },
      { index: '02', label: 'Col & Patte Cachée', spec: 'LIGN-VT-108_02_col.webp · Détail construction', zoomClass: 'scale-135 object-[50%_24%]' },
      { index: '03', label: 'Macro Twill 340 GSM', spec: 'LIGN-VT-108_03_macro.webp · Trame coton', zoomClass: 'scale-150 object-[38%_45%]' },
      { index: '04', label: 'Poignets & Finitions', spec: 'LIGN-VT-108_04_finitions.webp · Surpiqûres', zoomClass: 'scale-135 object-[78%_76%]' },
    ],
  },
  {
    id: 'pantalon-tailleur-plisse',
    sku: 'LIGN-VT-115',
    name: 'Pantalon Tailleur Double Pli',
    category: 'Vêtements',
    priceFcfa: 32000,
    composition: 'Laine froide tropicale 65 % / Viscose respirante 35 % · Pli permanent avant · Coupe droite fluide',
    fitNote: 'Tissu respirant adapté au climat d’Abidjan. Tombé net sur derby ou sneakers.',
    studioNote: 'Packshot studio 5600K · Fond Gris Pierre #F3F3F4 · Zéro retouche couleur',
    image: '/src/assets/images/apparel_trouser_pleated_1795379634271.jpg',
    sizes: ['S', 'M', 'L', 'XL'],
    stockBySize: { S: 5, M: 7, L: 5, XL: 4 },
    eligibleTryOn3070: false,
    has360View: false,
    dropLabel: 'Stock Dépôt Abidjan',
    angles: [
      { index: '01', label: 'Packshot Face', spec: 'LIGN-VT-115_01_face.webp · Tombé vertical', zoomClass: 'scale-100 object-center' },
      { index: '02', label: 'Double Pli Taille', spec: 'LIGN-VT-115_02_taille.webp · Ceinture structurée', zoomClass: 'scale-140 object-[50%_22%]' },
      { index: '03', label: 'Macro Laine Froide', spec: 'LIGN-VT-115_03_macro.webp · Grain mat', zoomClass: 'scale-150 object-[45%_48%]' },
      { index: '04', label: 'Ourlet & Bas de Jambe', spec: 'LIGN-VT-115_04_bas.webp · Finition nette', zoomClass: 'scale-135 object-[50%_82%]' },
    ],
  },
  {
    id: 'messager-cuir-mat',
    sku: 'LIGN-AC-302',
    name: 'Sac Messager Cuir Mat Structuré',
    category: 'Accessoires',
    priceFcfa: 42000,
    composition: 'Cuir de veau pleine fleur finition mate · Boucle métal gunmetal brossé · Bandoulière réglable',
    fitNote: 'Contenance optimisée : tablette 11", smartphone, portefeuille et effets quotidiens.',
    studioNote: 'Packshot centré 85 mm · Fond Gris Pierre #F3F3F4 · 3 plans obligatoires',
    image: '/src/assets/images/accessory_messenger_leather_1795379634669.jpg',
    sizes: ['Unique'],
    stockBySize: { Unique: 6 },
    eligibleTryOn3070: false,
    has360View: false,
    dropLabel: 'Série Limitée',
    angles: [
      { index: '01', label: 'Packshot Studio', spec: 'LIGN-AC-302_01_face.webp · Axe centré', zoomClass: 'scale-100 object-center' },
      { index: '02', label: 'Macro Boucle Gunmetal', spec: 'LIGN-AC-302_02_macro.webp · Fermoir métal', zoomClass: 'scale-165 object-[50%_72%]' },
      { index: '03', label: 'Coutures & Tranches', spec: 'LIGN-AC-302_03_tranches.webp · Cuir mat', zoomClass: 'scale-140 object-[35%_68%]' },
    ],
  },
  {
    id: 'chronographe-acier-38',
    sku: 'LIGN-AC-309',
    name: 'Chronographe Acier Brossé 38 mm',
    category: 'Accessoires',
    priceFcfa: 65000,
    composition: 'Boîtier acier inoxydable 316L brossé 38 mm · Cadran Noir Carbone mat · Verre saphir · Bracelet cuir',
    fitNote: 'Étanche 5 ATM. Livré dans son coffret scellé LIGN — ABJ avec carte de garantie A6.',
    studioNote: 'Macro horlogerie 5600K · Fond Gris Pierre #F3F3F4 · 3 plans obligatoires',
    image: '/src/assets/images/accessory_watch_steel_1795379635125.jpg',
    sizes: ['38 mm'],
    stockBySize: { '38 mm': 4 },
    eligibleTryOn3070: false,
    has360View: false,
    dropLabel: 'Série Limitée',
    angles: [
      { index: '01', label: 'Packshot Cadran', spec: 'LIGN-AC-309_01_face.webp · 38 mm', zoomClass: 'scale-100 object-center' },
      { index: '02', label: 'Macro Index & Aiguilles', spec: 'LIGN-AC-309_02_macro.webp · Verre saphir', zoomClass: 'scale-150 object-[50%_46%]' },
      { index: '03', label: 'Couronne & Bracelet', spec: 'LIGN-AC-309_03_detail.webp · Acier 316L', zoomClass: 'scale-145 object-[68%_50%]' },
    ],
  },
  {
    id: 'blazer-cropped-ecru',
    sku: 'LIGN-VT-204',
    name: 'Blazer Cropped Structuré Écru',
    category: 'Vêtements',
    priceFcfa: 42000,
    composition: 'Crêpe tailleur structuré 290 g/m² · Doublure viscose respirante · Bouton unique corne noire mate',
    fitNote: 'Coupe cintrée courte aux épaules architecturales. Porté en taille S par le mannequin studio.',
    studioNote: 'Packshot mannequin invisible · Fond Gris Pierre #F3F3F4 · Étalonné 5600K',
    image: '/src/assets/images/studio_blazer_cropped_femme_1795834929418.jpg',
    sizes: ['XS', 'S', 'M', 'L'],
    stockBySize: { XS: 4, S: 7, M: 6, L: 3 },
    eligibleTryOn3070: false,
    has360View: false,
    dropLabel: 'Collection Femme · Abidjan',
    angles: [
      { index: '01', label: 'Packshot Face', spec: 'LIGN-VT-204_01_face.webp · Coupe cropped', zoomClass: 'scale-100 object-center' },
      { index: '02', label: 'Revers & Bouton', spec: 'LIGN-VT-204_02_revers.webp · Crêpe écru', zoomClass: 'scale-140 object-[50%_38%]' },
      { index: '03', label: 'Macro Crêpe 290g', spec: 'LIGN-VT-204_03_macro.webp · Trame mate', zoomClass: 'scale-155 object-[44%_48%]' },
      { index: '04', label: 'Épaules & Poignets', spec: 'LIGN-VT-204_04_finitions.webp · Tailleur', zoomClass: 'scale-135 object-[72%_28%]' },
    ],
  },
  {
    id: 'jupe-midi-architecture',
    sku: 'LIGN-VT-212',
    name: 'Jupe Midi Tailleur Plissée',
    category: 'Vêtements',
    priceFcfa: 34000,
    composition: 'Laine froide tropicale 65 % / Viscose fluide 35 % · Taille haute structurée · Pli creux architectural avant',
    fitNote: 'Longueur midi mi-mollet au tombé fluide et respirant, adaptée au climat abidjanais.',
    studioNote: 'Packshot studio 5600K · Fond Gris Pierre #F3F3F4 · Zéro retouche couleur',
    image: '/src/assets/images/studio_jupe_midi_femme_1795834930108.jpg',
    sizes: ['XS', 'S', 'M', 'L'],
    stockBySize: { XS: 4, S: 6, M: 6, L: 4 },
    eligibleTryOn3070: false,
    has360View: false,
    dropLabel: 'Collection Femme · Abidjan',
    angles: [
      { index: '01', label: 'Packshot Face', spec: 'LIGN-VT-212_01_face.webp · Coupe midi', zoomClass: 'scale-100 object-center' },
      { index: '02', label: 'Ceinture & Pli', spec: 'LIGN-VT-212_02_taille.webp · Taille haute', zoomClass: 'scale-140 object-[52%_24%]' },
      { index: '03', label: 'Macro Laine Froide', spec: 'LIGN-VT-212_03_macro.webp · Noir carbone', zoomClass: 'scale-150 object-[48%_52%]' },
      { index: '04', label: 'Ourlet & Tombé', spec: 'LIGN-VT-212_04_bas.webp · Finition invisible', zoomClass: 'scale-135 object-[50%_82%]' },
    ],
  },
  {
    id: 'mini-sac-architecture',
    sku: 'LIGN-AC-315',
    name: 'Mini Sac Architecture Cuir Mat',
    category: 'Accessoires',
    priceFcfa: 46000,
    composition: 'Cuir de veau lisse pleine fleur mat · Poignée rigide arquée · Fermoir barre horizontale acier brossé',
    fitNote: 'Format trapèze structuré : smartphone, porte-cartes, clés et essentiels. Zéro logo extérieur.',
    studioNote: 'Packshot centré 85 mm · Fond Gris Pierre #F3F3F4 · 3 plans obligatoires',
    image: '/src/assets/images/studio_mini_sac_femme_1795834932072.jpg',
    sizes: ['Unique'],
    stockBySize: { Unique: 5 },
    eligibleTryOn3070: false,
    has360View: false,
    dropLabel: 'Série Limitée Femme',
    angles: [
      { index: '01', label: 'Packshot Studio', spec: 'LIGN-AC-315_01_face.webp · Trapèze', zoomClass: 'scale-100 object-center' },
      { index: '02', label: 'Macro Fermoir Acier', spec: 'LIGN-AC-315_02_fermoir.webp · Barre brossée', zoomClass: 'scale-165 object-[55%_62%]' },
      { index: '03', label: 'Poignée & Tranches', spec: 'LIGN-AC-315_03_detail.webp · Cuir pleine fleur', zoomClass: 'scale-140 object-[46%_34%]' },
    ],
  },
  {
    id: 'escarpin-slingback-mat',
    sku: 'LIGN-CH-032',
    name: 'Escarpin Slingback Cuir Mat',
    category: 'Chaussures',
    priceFcfa: 48000,
    composition: 'Cuir de veau lisse noir mat · Talon kitten sculpté 4,5 cm · Bride arrière à boucle acier brossé',
    fitNote: 'Bout pointu architectural et talon stable 4,5 cm. Option Essai 30/70 avec pointure de secours gratuite.',
    studioNote: 'Capturé en studio Abidjan · Fond Gris Pierre #F3F3F4 · Optique 85 mm · 5600K',
    image: '/src/assets/images/studio_slingback_femme_1795834933856.jpg',
    sizes: ['36', '37', '38', '39', '40', '41'],
    stockBySize: { '36': 2, '37': 4, '38': 6, '39': 5, '40': 4, '41': 2 },
    eligibleTryOn3070: true,
    has360View: true,
    dropLabel: 'Collection Femme · Abidjan',
    angles: [
      { index: '01', label: 'Vue ¾ Avant', spec: 'LIGN-CH-032_01_troisquart.webp · 5600K', zoomClass: 'scale-100 object-center' },
      { index: '02', label: 'Profil Talon 4,5 cm', spec: 'LIGN-CH-032_02_profil.webp · Talon sculpté', zoomClass: 'scale-120 object-[72%_56%]' },
      { index: '03', label: 'Décolleté V & Pointe', spec: 'LIGN-CH-032_03_pointe.webp · Cuir lisse', zoomClass: 'scale-130 object-[38%_66%]' },
      { index: '04', label: 'Macro Bride & Boucle', spec: 'LIGN-CH-032_04_macro.webp · Acier brossé', zoomClass: 'scale-155 object-[78%_46%]' },
      { index: '05', label: 'Plateau 360°', spec: 'LIGN-CH-032_360.mp4 · Rotation continue', zoomClass: 'scale-100 object-center' },
    ],
  },
];

export const DELIVERY_ZONES: DeliveryZone[] = [
  { id: 'ZONE_1', label: 'Zone 1 — Centre & Nord', communes: ['Cocody', 'Plateau', 'Adjamé'] },
  { id: 'ZONE_2', label: 'Zone 2 — Sud & Lagune', communes: ['Marcory', 'Koumassi', 'Treichville', 'Port-Bouët'] },
  { id: 'ZONE_3', label: 'Zone 3 — Ouest', communes: ['Yopougon', 'Attécoubé'] },
  { id: 'ZONE_4', label: 'Zone 4 — Nord-Est', communes: ['Abobo', 'Anyama'] },
];

export const INITIAL_COURIERS: Courier[] = [
  {
    id: 'cour-04',
    code: 'Flotte LIGN #04',
    fullName: 'Diallo Souleymane',
    phone: '+225 07 58 31 09 42',
    vehicle: 'Moto Électrique',
    zone: 'ZONE_1',
    wave: 'VAGUE_11H00',
    status: 'EN_TOURNÉE',
    charterSigned: true,
    deliveriesCompleted: 148,
  },
  {
    id: 'cour-07',
    code: 'Flotte LIGN #07',
    fullName: 'Koné Moussa',
    phone: '+225 05 74 18 62 19',
    vehicle: 'Moto Électrique',
    zone: 'ZONE_2',
    wave: 'VAGUE_11H00',
    status: 'ACTIF',
    charterSigned: true,
    deliveriesCompleted: 96,
  },
  {
    id: 'cour-09',
    code: 'Flotte LIGN #09',
    fullName: 'Traoré Ibrahim',
    phone: '+225 01 42 87 55 10',
    vehicle: 'Scooter Urbain 125',
    zone: 'ZONE_3',
    wave: 'VAGUE_15H30',
    status: 'ACTIF',
    charterSigned: true,
    deliveriesCompleted: 64,
  },
];

export const INITIAL_ORDERS: Order[] = [
  {
    id: 'LG-8942',
    magicCode: '8942',
    createdAt: 'Aujourd’hui · 09:42 GMT',
    customerName: 'Kouamé Yannick',
    whatsapp: '+225 07 48 92 11 04',
    zone: 'ZONE_1',
    commune: 'Cocody Riviera 3',
    landmark: 'Près de la Pharmacie Saint-Jean, portail gris n°14',
    wave: 'VAGUE_11H00',
    paymentProvider: 'Wave',
    providerTxId: 'WV-ABJ-994182',
    items: [
      {
        cartKey: 'runner-monolith__42__tryon__43',
        product: PRODUCTS[1],
        size: '42',
        quantity: 1,
        isTryOn3070: true,
        backupSize: '43',
      },
    ],
    totalFcfa: 45000,
    creditAppliedFcfa: 0,
    amountPaidFcfa: 13500,
    amountDueFcfa: 31500,
    isTryOn3070: true,
    status: 'OUT_FOR_DELIVERY',
    otpCode: '4829',
    sealVerified: true,
    courierId: 'cour-04',
    courierName: 'Diallo Souleymane',
    courierVehicle: 'Flotte LIGN #04 · Moto Électrique',
    chatMessages: [
      {
        id: 'm1',
        sender: 'SYSTEM',
        text: 'Acompte 30 % (13 500 FCFA) validé via Wave. Paire principale (42) + paire de secours gratuite (43) embarquées sous scellé LIGN — ABJ.',
        timestamp: '09:42',
      },
      {
        id: 'm2',
        sender: 'LIVREUR',
        text: 'Bonjour M. Kouamé, je suis en route sur la Vague 11h00 avec vos pointures 42 et 43. Arrivée estimée dans 8 minutes devant la Pharmacie Saint-Jean.',
        timestamp: '11:18',
      },
    ],
  },
  {
    id: 'LG-8937',
    magicCode: '8937',
    createdAt: 'Aujourd’hui · 09:15 GMT',
    customerName: 'Aïcha Bamba',
    whatsapp: '+225 05 64 21 88 30',
    zone: 'ZONE_2',
    commune: 'Marcory Zone 4',
    landmark: 'Rue Paul Langevin, Résidence Les Palmiers, accueil',
    wave: 'VAGUE_11H00',
    paymentProvider: 'Orange Money',
    providerTxId: 'OM-CI-772901',
    items: [
      {
        cartKey: 'surchemise-coton-lourd__M__full',
        product: PRODUCTS[2],
        size: 'M',
        quantity: 1,
        isTryOn3070: false,
      },
    ],
    totalFcfa: 34000,
    creditAppliedFcfa: 0,
    amountPaidFcfa: 34000,
    amountDueFcfa: 0,
    isTryOn3070: false,
    status: 'OUT_FOR_DELIVERY',
    otpCode: '7391',
    sealVerified: true,
    courierId: 'cour-04',
    courierName: 'Diallo Souleymane',
    courierVehicle: 'Flotte LIGN #04 · Moto Électrique',
    chatMessages: [
      {
        id: 'm3',
        sender: 'SYSTEM',
        text: 'Règlement intégral 34 000 FCFA TTC confirmé via Orange Money. Solde dû : 0 FCFA. Votre code OTP à 4 chiffres est actif.',
        timestamp: '09:15',
      },
    ],
  },
];

export const W3C_DESIGN_TOKENS = {
  color: {
    brand: {
      black: {
        $value: '#0F0F10',
        $type: 'color',
        $description: 'Noir Carbone principal pour textes, boutons et fonds sombres.',
      },
      white: {
        $value: '#FAFAFA',
        $type: 'color',
        $description: 'Blanc Studio pour le fond principal en mode clair.',
      },
    },
    neutral: {
      stone: {
        $value: '#F3F3F4',
        $type: 'color',
        $description: 'Gris Pierre pour les fonds de cartes et conteneurs.',
      },
      secondary: {
        $value: '#52525B',
        $type: 'color',
        $description: 'Gris Secondaire pour les métadonnées et sous-titres.',
      },
    },
    semantic: {
      validation: {
        light: {
          $value: '#15803D',
          $type: 'color',
          $description: 'Vert Validation pour le mode clair (Paiement OK, OTP).',
        },
        dark: {
          $value: '#22C55E',
          $type: 'color',
          $description: 'Vert Validation pour le mode sombre.',
        },
      },
      security: {
        light: {
          $value: '#B45309',
          $type: 'color',
          $description: 'Ambre Sécurité pour alertes et statut Essai 30/70 en mode clair.',
        },
        dark: {
          $value: '#F59E0B',
          $type: 'color',
          $description: 'Ambre Sécurité pour alertes et statut Essai 30/70 en mode sombre.',
        },
      },
    },
  },
  typography: {
    fontFamily: {
      display: { $value: 'Plus Jakarta Sans, Inter, sans-serif', $type: 'fontFamily' },
      mono: { $value: 'JetBrains Mono, monospace', $type: 'fontFamily' },
    },
    fontSize: {
      hero: { $value: 'clamp(2.00rem, 1.4rem + 2.5vw, 3.00rem)', $type: 'dimension' },
      h1: { $value: 'clamp(1.38rem, 1.08rem + 1.25vw, 1.88rem)', $type: 'dimension' },
      h2: { $value: 'clamp(1.13rem, 0.98rem + 0.63vw, 1.38rem)', $type: 'dimension' },
      body: { $value: 'clamp(0.88rem, 0.84rem + 0.16vw, 0.94rem)', $type: 'dimension' },
      caption: { $value: 'clamp(0.69rem, 0.65rem + 0.16vw, 0.75rem)', $type: 'dimension' },
      price: { $value: 'clamp(1.00rem, 0.85rem + 0.63vw, 1.25rem)', $type: 'dimension' },
      otp: { $value: 'clamp(2.25rem, 1.95rem + 1.25vw, 2.75rem)', $type: 'dimension' },
    },
    fontWeight: {
      regular: { $value: 400, $type: 'fontWeight' },
      medium: { $value: 500, $type: 'fontWeight' },
      semibold: { $value: 600, $type: 'fontWeight' },
      bold: { $value: 700, $type: 'fontWeight' },
      extrabold: { $value: 800, $type: 'fontWeight' },
    },
  },
  spacing: {
    xs: { $value: '4px', $type: 'dimension' },
    sm: { $value: '8px', $type: 'dimension' },
    md: { $value: '16px', $type: 'dimension' },
    lg: { $value: '24px', $type: 'dimension' },
    xl: { $value: '32px', $type: 'dimension' },
  },
  border: {
    radius: {
      none: { $value: '0px', $type: 'dimension' },
      default: { $value: '2px', $type: 'dimension' },
      max: { $value: '4px', $type: 'dimension' },
    },
  },
  motion: {
    easing: {
      standard: { $value: 'cubic-bezier(0.2, 0.0, 0.0, 1.0)', $type: 'cubicBezier' },
      accelerate: { $value: 'cubic-bezier(0.3, 0.0, 1.0, 1.0)', $type: 'cubicBezier' },
      decelerate: { $value: 'cubic-bezier(0.0, 0.0, 0.2, 1.0)', $type: 'cubicBezier' },
    },
    duration: {
      fast: { $value: '150ms', $type: 'duration' },
      normal: { $value: '250ms', $type: 'duration' },
    },
  },
};

export const COLOR_SPECS = [
  {
    name: 'Noir Carbone',
    role: 'Textes principaux, boutons primaires, identité',
    hex: '#0F0F10',
    rgb: '15, 15, 16',
    oklch: 'oklch(0.168 0.003 285.8)',
    cmyk: '75-68-65-90',
    pantone: 'Pantone Black 6 C',
    wcagLight: '18,3:1 (AAA)',
    wcagDark: 'Fond Réf.',
  },
  {
    name: 'Blanc Studio',
    role: 'Fond d’écran principal (Light Mode), conteneurs',
    hex: '#FAFAFA',
    rgb: '250, 250, 250',
    oklch: 'oklch(0.985 0 0)',
    cmyk: '0-0-0-2',
    pantone: 'Papier Couché Mat',
    wcagLight: 'Fond Réf.',
    wcagDark: '18,3:1 (AAA)',
  },
  {
    name: 'Gris Pierre',
    role: 'Fonds de cartes produits, cyclorama studio',
    hex: '#F3F3F4',
    rgb: '243, 243, 244',
    oklch: 'oklch(0.963 0.002 286.3)',
    cmyk: '3-2-2-3',
    pantone: 'Pantone Cool Gray 1 C',
    wcagLight: '17,2:1 (AAA)',
    wcagDark: '16,8:1 (AAA)',
  },
  {
    name: 'Gris Secondaire',
    role: 'Métadonnées, sous-titres, bordures',
    hex: '#52525B',
    rgb: '82, 82, 91',
    oklch: 'oklch(0.442 0.017 285.7)',
    cmyk: '62-53-48-25',
    pantone: 'Pantone Cool Gray 10 C',
    wcagLight: '7,41:1 (AAA)',
    wcagDark: '2,47:1 (Fail)',
  },
  {
    name: 'Vert Validation Light',
    role: 'Paiement validé, OTP, Livraison Offerte',
    hex: '#15803D',
    rgb: '21, 128, 61',
    oklch: 'oklch(0.527 0.154 150.0)',
    cmyk: '84-18-88-12',
    pantone: 'Pantone 348 C',
    wcagLight: '4,80:1 (AA)',
    wcagDark: '3,81:1 (Fail)',
  },
  {
    name: 'Vert Validation Dark',
    role: 'Accents et validations en Dark Mode',
    hex: '#22C55E',
    rgb: '34, 197, 94',
    oklch: 'oklch(0.723 0.191 149.6)',
    cmyk: 'Digital',
    pantone: 'Digital',
    wcagLight: '2,00:1 (Fail)',
    wcagDark: '9,16:1 (AAA)',
  },
  {
    name: 'Ambre Sécurité Light',
    role: 'Alertes anti-espèces, statut Essai 30/70',
    hex: '#B45309',
    rgb: '180, 83, 9',
    oklch: 'oklch(0.555 0.163 48.9)',
    cmyk: '12-68-100-14',
    pantone: 'Pantone 1595 C',
    wcagLight: '4,81:1 (AA)',
    wcagDark: '3,80:1 (Fail)',
  },
  {
    name: 'Ambre Sécurité Dark',
    role: 'Alertes et statut Essai 30/70 en Dark Mode',
    hex: '#F59E0B',
    rgb: '245, 158, 11',
    oklch: 'oklch(0.769 0.188 70.1)',
    cmyk: 'Digital',
    pantone: 'Digital',
    wcagLight: '1,85:1 (Fail)',
    wcagDark: '8,83:1 (AAA)',
  },
];

export const BAT_CHECKLIST_ITEMS = [
  { id: '01', point: 'Conformité des Dimensions', criteria: 'Pochettes 32×42 cm, Cartes A6 (105×148 mm), Stickers 60×140 mm.' },
  { id: '02', point: 'Rendu du Noir Profond', criteria: 'C40 M30 Y30 K100 sans virage gris ou marron sur pochettes et stickers.' },
  { id: '03', point: 'Netteté de la Typographie', criteria: 'Mentions JetBrains Mono en Noir pur K100 direct sans bavure d’encre.' },
  { id: '04', point: 'Adhérence de l’Adhésif', criteria: 'Tenue du sticker scellé haute tack validée sous humidité et chaleur 30°C+.' },
  { id: '05', point: 'Lisibilité du QR Code', criteria: 'Scan de la carte A6 validé sur 3 modèles de smartphones différents.' },
  { id: '06', point: 'Qualité du Pelliculage', criteria: 'Finition mate 350 g/m² sans bulles ni micro-rayures.' },
  { id: '07', point: 'Respect des Fonds Perdus', criteria: 'Fonds perdus 3 mm respectés, coupe nette sans liseré blanc.' },
  { id: '08', point: 'Solidité des Soudures Poly', criteria: 'Résistance à la traction manuelle sur les tranches du poly-mailer.' },
  { id: '09', point: 'Encre Sérigraphique', criteria: 'Absence d’écaillement du wordmark blanc après test de frottement.' },
  { id: '10', point: 'Centrage des Logos', criteria: 'Repérage conforme aux maquettes vectorielles PDF/X-4 (tolérance < 1 mm).' },
];

export const GUILD_BRIEFS = [
  {
    id: 'photo',
    title: 'Brief 01 — Photographe & Vidéaste Produit (Studio Abidjan)',
    content: `OBJECTIF DU BRIEF : Production des visuels e-commerce et vidéos 360° pour le catalogue LIGN.
1. CAHIER DES CHARGES TECHNIQUE :
- Fond : Papier Seamless Gris Pierre (#F3F3F4) exclusivement.
- Éclairage : Flash/LED 5600K avec softbox octogonale 45° + Fill light débouché.
- Optique : Focale fixe 50mm ou 85mm. Format RAW 14-bit + ColorChecker.
- Plans : Chaussures (5 plans + Vidéo 360° 5s) · Vêtements (4 plans) · Accessoires (3 plans + Vidéo 5s).

2. NOMENCLATURE OBLIGATOIRE : [SKU]_[INDEX]_[ANGLE].[EXT]
Exemples : LIGN-CH-014_01_profil.webp · LIGN-CH-014_360.mp4

3. LIVRABLES & DROITS :
- RAW retouchés + Exports WebP (< 180 Ko, 4:5 1200×1500 & 1:1 1080×1080) sous 48h ouvrées.
- Cession totale et exclusive des droits d'exploitation commerciale à LIGN COMMERCE CI SARL.`,
  },
  {
    id: 'print',
    title: 'Brief 02 — Imprimeur & Packaging Local (Abidjan)',
    content: `OBJECTIF DU BRIEF : Fabrication des supports d'emballage LIGN (Coût cible 600–900 FCFA / commande).
BON À TIRER (BAT) : Validation physique obligatoire sur Chromalin/Prototype avant tirage série.

1. VOLUMÉTRIE LANCEMENT (MOQ) :
- Pochette Poly-mailer Noir Mat 32×42 cm (sérigraphie 1 couleur Blanc Pur) : 500 unités.
- Boîte Carton Cannelure E Kraft Brut (sans impression directe) : 300 unités.
- Sticker Scellé Adhésif 60×140 mm haute tack : 1 000 unités.
- Carte d'Unboxing A6 350 g/m² Couché Mat : 1 000 unités.

2. PRÉPRESSE :
- PDF/X-4 vectorisés 300 DPI, fonds perdus 3 mm, marge tranquille 5 mm.
- Colorimétrie ISO Coated v2 (FOGRA39) · Aplats C40 M30 Y30 K100 · Textes <12pt K100 pur.
- Délai de réassort contractuel : 5 jours ouvrés.`,
  },
  {
    id: 'ugc',
    title: 'Brief 03 — Créateurs UGC & Mannequins Locaux (@lign.ci)',
    content: `OBJECTIF DU BRIEF : Vidéos verticales 9:16 (1080×1920, 30/60fps) et essayages réels à Abidjan.
MARQUE : LIGN (Prononciation obligatoire : « LIGNE », ne jamais épeler L-I-G-N).

1. DIRECTIVES VISUELLES & SAFE ZONES :
- Cadre 16 px Noir Carbone sur les visuels Drop Vendredi 18h00 GMT.
- Marge basse 120 px libre sur TikTok / Reels.
- Interdictions : aucun logo concurrent visible, aucun fond dégradé, aucune manipulation d'espèces.
- À valoriser : Livraison Offerte sur le Grand Abidjan, paiement Wave/OM sans contact, Essai 30/70 et Code OTP.

2. CADRE JURIDIQUE :
- Signature préalable obligatoire du Contrat de Cession de Droits à l'Image LIGN (24 ou 36 mois).`,
  },
];

export const CEPICI_ROADMAP = [
  { id: 's1-1', week: 'Semaine 1 · J+1 à J+3', task: 'Rédaction des statuts SARLU (LIGN COMMERCE CI SARL), signature et dépôt capital 1 000 000 FCFA en banque (DSV).' },
  { id: 's1-2', week: 'Semaine 1 · J+4 à J+5', task: 'Dépôt du Formulaire Unique au Guichet Unique CEPICI (Plateau, Abidjan) avec bail/domiciliation Cocody Deux-Plateaux.' },
  { id: 's2-1', week: 'Semaine 2 · J+6 à J+8', task: 'Retrait officiel RCCM, Identifiant Unique (IDU), DFE / NCC (DGI), CNPS et parution JAL.' },
  { id: 's2-2', week: 'Semaine 2 · J+9 à J+10', task: 'Activation définitive du compte bancaire professionnel dédié LIGN COMMERCE CI SARL (séparation stricte des patrimoines).' },
  { id: 's3-1', week: 'Semaine 3 · J+11 à J+13', task: 'Recherche d’antériorité et dépôt marque LIGN à l’OIPI/OAPI (Formulaire M301, Classes de Nice 25 & 35 prioritaires).' },
  { id: 's3-2', week: 'Semaine 3 · J+14 à J+15', task: 'Verrouillage domaine lign.ci (NIC.CI / ARTCI), lignstore.ci et handles @lign.ci (TikTok, IG, Snapchat, WhatsApp Business API).' },
  { id: 's4-1', week: 'Semaine 4 · J+16 à J+20', task: 'Déclaration traitement données personnelles ARTCI (Loi n° 2013-450) & dossier KYB Wave Business / CinetPay.' },
  { id: 's4-2', week: 'Semaine 4 · J+21 à J+30', task: 'Interconnexion Facture Normalisée Électronique (FNE — DGI) et tests de facturation en production.' },
];

export const BUDGET_FORMALITES = [
  { item: 'Frais de dossier CEPICI & Greffe Tribunal', range: '15 000 — 50 000 FCFA', note: 'Tarifs forfaitaires Guichet Unique' },
  { item: 'Enregistrement Statuts & Bail (DGI / Domaine)', range: '20 000 — 60 000 FCFA', note: 'Variable selon loyer et capital' },
  { item: 'Dépôt de Marque OIPI / OAPI (Classes 25 & 35)', range: '350 000 — 550 000 FCFA', note: 'Protection 17 États membres · 10 ans' },
  { item: 'Nom de Domaine .ci (ARTCI / NIC.CI)', range: '10 000 — 25 000 FCFA', note: 'Redevance annuelle registraire agréé' },
  { item: 'Honoraires Notaire ou Conseil Juridique', range: '150 000 — 400 000 FCFA', note: 'Recommandé pour validation finale' },
  { item: 'Déclaration ARTCI (Données Personnelles)', range: '50 000 — 150 000 FCFA', note: 'Barème officiel d’instruction' },
];

export const LEGAL_DOCUMENTS: Record<
  'mentions' | 'cgv' | 'artci' | 'image_rights' | 'charter_livreur',
  { title: string; subtitle: string; sections: { heading: string; body: string }[] }
> = {
  mentions: {
    title: 'Mentions Légales — lign.ci',
    subtitle: 'Volet 1 · Éditeur, Infrastructure & Contact SAV (Côte d’Ivoire / OHADA)',
    sections: [
      {
        heading: 'Éditeur de la Plateforme',
        body: 'La plateforme e-commerce lign.ci (application web progressive client & livreur) est éditée par LIGN COMMERCE CI SARL, Société à Responsabilité Limitée Unipersonnelle (SARLU) au capital de 1 000 000 FCFA, siège social sis à Abidjan, Commune de Cocody, Quartier Deux-Plateaux, Rue des Jardins, République de Côte d’Ivoire. Modèle d’achat-revente pur en stock physique propre à Abidjan (non-marketplace).',
      },
      {
        heading: 'Immatriculation & Fiscalité',
        body: 'En cours d’immatriculation au Registre du Commerce et du Crédit Mobilier (RCCM) d’Abidjan via le Guichet Unique CEPICI. Soumis à l’obligation d’émission de Factures Normalisées Électroniques (FNE — DGI) dès attribution du Numéro de Compte Contribuable (NCC).',
      },
      {
        heading: 'Contact SAV & Service Client',
        body: 'Support exclusivement traçable via le Chat SAV lign.ci et WhatsApp Business officiel LIGN (Abidjan, Cocody Deux-Plateaux). Horaires logistiques : Vague Matin 11h00 GMT · Vague Après-midi 15h30 GMT.',
      },
    ],
  },
  cgv: {
    title: 'Conditions Générales de Vente (CGV)',
    subtitle: 'Volet 1 · Droit Ivoirien, Actes Uniformes OHADA & Loi n° 2013-546',
    sections: [
      {
        heading: 'Article 1 — Guest Checkout & Périmètre Grand Abidjan',
        body: 'LIGN opère en achat-revente pur sur stock physique Abidjan. Toute commande s’effectue en mode invité sans création de compte obligatoire, avec acceptation expresse des présentes CGV. Zone desservie : Grand Abidjan (Zones 1 à 4).',
      },
      {
        heading: 'Article 3 — Prix Nets TTC & « Livraison Offerte »',
        body: 'Tous les prix sont exprimés en FCFA TTC et la livraison standard est systématiquement offerte (0 FCFA) dans les 4 zones du Grand Abidjan (Zone 1 : Cocody, Plateau, Adjamé · Zone 2 : Marcory, Koumassi, Treichville, Port-Bouët · Zone 3 : Yopougon, Attécoubé · Zone 4 : Abobo, Anyama). Aucun frais caché au passage en caisse.',
      },
      {
        heading: 'Article 4 — Paiement 100 % Électronique & Règle Zéro Espèces',
        body: 'Règlement exclusif par Wave, Orange Money, MTN MoMo, Moov Money ou Visa/Mastercard. Aucun paiement en espèces n’est accepté. Tout transfert vers le numéro personnel d’un livreur est strictement interdit, non libératoire et ne déclenche pas la génération du Code OTP.',
      },
      {
        heading: 'Article 5 — Clause Spéciale « Essai LIGN 30/70 Zero-Touch » (Chaussures)',
        body: 'Un acompte électronique de 30 % bloque la paire principale et une pointure de secours gratuite consécutive. Essayage encadré de 10 minutes maximum sur surface propre. Si validé : règlement du solde 70 % via QR Code marchand ou Lien Magique puis génération du Code OTP. En cas de refus (REFUSED_AFTER_TRYON), le solde de 70 % n’est pas réclamé ; l’acompte de 30 % couvre la logistique A/R mais reste convertible à 100 % en Avoir Boutique valable 60 jours sur demande SAV.',
      },
      {
        heading: 'Article 6 & 7 — Force Probante OTP & Protocole Absence (FAILED_ABSENT)',
        body: 'Conformément à la Loi n° 2013-546, la saisie du Code OTP à 4 chiffres (généré uniquement à amount_due = 0 FCFA) vaut preuve irréfutable de livraison. En cas d’absence client après 10 minutes d’attente (horodatage GPS + photo repère), la course passe en FAILED_ABSENT et toute re-livraison entraîne un forfait électronique de 1 500 FCFA.',
      },
      {
        heading: 'Article 8 — Échange 48h & Avoir Boutique Majoré +10 %',
        body: 'Réclamation sous 48h via Chat SAV avec photo/vidéo, article strictement neuf dans son emballage scellé. Échange de taille gratuit sous 48h ouvrables ou émission d’un Avoir Boutique bonifié de +10 % valable 6 mois sur lign.ci.',
      },
    ],
  },
  artci: {
    title: 'Politique de Confidentialité (ARTCI)',
    subtitle: 'Volet 2 · Conformité Loi n° 2013-450 relative aux données personnelles',
    sections: [
      {
        heading: 'Responsable de Traitement & Déclaration ARTCI',
        body: 'LIGN COMMERCE CI SARL déclare ses traitements nominatifs auprès de l’ARTCI (Loi n° 2013-450 du 19 juin 2013) et désigne un Correspondant à la Protection des Données (CPD).',
      },
      {
        heading: 'Durées de Conservation Strictes',
        body: 'Identité & WhatsApp : 3 ans après dernière commande · Coordonnées GPS & repères de livraison : suppression/anonymisation 30 jours après clôture · Logs de paiement (provider_tx_id uniquement, zéro code secret ni CB complète) : 5 ans (OHADA) · Chat Livreur : lecture seule à OTP + 15 min, suppression définitive sous 60 jours · Chat SAV : 12 mois.',
      },
      {
        heading: 'Sécurité & Droits des Clients (Art. 28+)',
        body: 'Chiffrement HTTPS/TLS, hachage cryptographique des codes OTP, Liens Magiques signés à durée limitée. Droit d’accès, rectification, opposition et suppression exerçable auprès du DPO LIGN ou par recours auprès de l’ARTCI (www.artci.ci).',
      },
    ],
  },
  image_rights: {
    title: 'Contrat de Cession Droits à l’Image & PI',
    subtitle: 'Volet 3 · Modèles, Photographes & Créateurs UGC (Gouvernance Pôle 1)',
    sections: [
      {
        heading: 'Cession Exclusive & Supports Autorisés',
        body: 'Le Cédant cède à LIGN COMMERCE CI SARL le droit à l’image (silhouette, voix, pseudonyme) et les droits patrimoniaux d’auteur sur les visuels studio et capsules vidéo (lign.ci, TikTok, Instagram, Snapchat, Meta Ads, packaging) pour la Côte d’Ivoire et le monde entier (24 ou 36 mois).',
      },
      {
        heading: 'Contrepartie & Clause IA Générative',
        body: 'Rémunération forfaitaire libératoire (virement / Mobile Money ou dotation produits). LIGN s’interdit formellement d’utiliser l’image du Cédant pour générer des avatars IA ou des altérations synthétiques trompeuses sans accord écrit de la Direction Artistique.',
      },
    ],
  },
  charter_livreur: {
    title: 'Charte & Annexe Contractuelle Livreur Zero-Touch',
    subtitle: 'Volet 4 · Étanchéité Financière Absolue & Responsabilité Stock',
    sections: [
      {
        heading: '1. Tolérance Zéro Espèces & Transferts Personnels',
        body: 'Interdiction absolue d’encaisser du liquide ou de communiquer un numéro Mobile Money personnel. Tout manquement constitue une faute lourde entraînant résiliation immédiate sans indemnité et poursuites pénales pour abus de confiance.',
      },
      {
        heading: '2. Vagues, Scellés & Protocole OTP',
        body: 'Départs stricts à 11h00 et 15h30 GMT. Vérification du scellé « LIGN — ABJ » et des paires de secours 30/70. Retour dépôt obligatoire avant 18h30. Interdiction de demander l’OTP par téléphone : saisie physique contradictoire uniquement après amount_due = 0 FCFA.',
      },
      {
        heading: '3. Responsabilité Matérielle sur le Stock Confié',
        body: 'Chaque colis sorti du dépôt demeure sous la responsabilité financière du livreur sauf justification exclusive par : (1) OTP valide serveur, (2) FAILED_ABSENT avec timer 10 min + GPS + photo, ou (3) REFUSED_AFTER_TRYON restitué scellé le soir même.',
      },
    ],
  },
};
