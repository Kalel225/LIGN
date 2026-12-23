import {
  Courier,
  DeliveryZone,
  HeroBannerConfig,
  HeroMannequinLook,
  Order,
  Product,
} from '../types/lign';

export const HERO_IMAGE = '/src/assets/images/hero_mannequin_male_matched_bg_1798011699532.jpg';
export const HERO_FEMALE_IMAGE = '/src/assets/images/hero_mannequin_female_feminin_1795834934427.jpg';

export const INITIAL_HERO_BANNERS: HeroBannerConfig = {
  intervalMs: 5000,
  items: [
    {
      id: 'banner-nouvelles-collections',
      stamp: 'NOUVEAU',
      title: 'NOUVELLES COLLECTIONS',
      subtitle: 'Drops streetwear & urbains en stock à Abidjan',
      theme: 'NAVY_CREAM',
      actionCategory: 'Nouveautés',
      active: true,
      popupTitle: 'Nouvelles Collections LIGN — Abidjan',
      popupDescription:
        'Découvrez nos dernières arrivées streetwear et urbaines fraîchement photographiées dans notre studio de Cocody. Chaque pièce est disponible immédiatement en stock physique à Abidjan, sans délai d’importation.',
      popupPoints: [
        'Séries limitées curatées pour le climat et le rythme abidjanais',
        'Photos studio réelles à 5600K sans retouche couleur trompeuse',
        'Expédition le jour même sur nos Vagues 11h00 et 15h30 GMT',
      ],
      popupCtaLabel: 'Découvrir les nouveautés',
    },
    {
      id: 'banner-best-sellers',
      stamp: 'TOP VENTES',
      title: 'ARTICLES LES PLUS VENDUS',
      subtitle: 'Les pièces préférées du vestiaire LIGN',
      theme: 'NAVY_EMERALD',
      actionCategory: 'Best-sellers',
      active: true,
      popupTitle: 'Articles les Plus Vendus',
      popupDescription:
        'Retrouvez les pièces les plus plébiscitées par nos clients sur le Grand Abidjan : coupes boxy 450 GSM, sneakers sculpturales Apex V1, cargos ripstop et indispensables du vestiaire quotidien.',
      popupPoints: [
        'Sélection basée sur les pièces les plus commandées et les mieux notées',
        'Réassorts prioritaires suivis en direct depuis notre dépôt Cocody',
        'Livraison offerte et remise sécurisée par double preuve PIN + QR',
      ],
      popupCtaLabel: 'Voir les best-sellers',
    },
    {
      id: 'banner-livraison-offerte',
      stamp: '0 FCFA',
      title: 'LIVRAISON OFFERTE',
      subtitle: 'Grand Abidjan · 0 FCFA',
      theme: 'NAVY_EMERALD',
      actionCategory: 'Tout',
      active: true,
      popupTitle: 'Livraison Offerte sur le Grand Abidjan',
      popupDescription:
        'Chez LIGN, le prix affiché est le prix net TTC final : aucun frais de livraison n’est ajouté au panier, quel que soit votre quartier dans les 4 zones du Grand Abidjan.',
      popupPoints: [
        'Zones 1 à 4 couvertes : Cocody, Plateau, Marcory, Yopougon, Abobo et alentours',
        'Deux vagues quotidiennes ponctuelles : 11h00 GMT et 15h30 GMT',
        'Remise Zero-Touch 100 % électronique validée par Code PIN et QR Code',
      ],
      popupCtaLabel: 'Explorer la boutique',
    },
    {
      id: 'banner-essai-30-70',
      stamp: '30 / 70 %',
      title: 'ESSAI CHAUSSURES 15 MIN',
      subtitle: '2 pointures livrées · Solde après essai',
      theme: 'BEIGE_NAVY',
      actionCategory: 'Chaussures',
      active: true,
      popupTitle: 'Protocole Essai Chaussures 30/70 Zero-Touch',
      popupDescription:
        'Commandez vos chaussures sans risque de taille : réglez 30 % d’acompte électronique à la commande et recevez gratuitement une pointure de secours consécutive pour essayer 15 minutes à la livraison.',
      popupPoints: [
        'Deux pointures livrées ensemble sous scellé de sécurité LIGN',
        'Si la paire convient, vous soldez les 70 % restants via Wave ou Mobile Money',
        'En cas de refus, le solde de 70 % est annulé et l’acompte reste convertible en avoir',
      ],
      popupCtaLabel: 'Voir les chaussures',
    },
    {
      id: 'banner-avoir-plus-10',
      stamp: '+10 %',
      title: 'AVOIR BOUTIQUE BONUS',
      subtitle: 'Échange 48h gratuit ou crédit +10 %',
      theme: 'EMERALD_NAVY',
      actionCategory: 'Vêtements',
      active: true,
      popupTitle: 'Échange 48h Gratuit ou Avoir Bonifié +10 %',
      popupDescription:
        'Un doute sur la coupe ou la taille après réception ? Vous disposez de 48 heures ouvrables pour demander un échange gratuit ou convertir votre article neuf en Avoir Boutique majoré de +10 %.',
      popupPoints: [
        'Échange de taille pris en charge gratuitement sur le Grand Abidjan',
        'Option Avoir Boutique bonifié de +10 %, valable 6 mois sur toute la boutique',
        'Demande traitée directement depuis votre espace Suivi & SAV',
      ],
      popupCtaLabel: 'Voir les vêtements',
    },
  ],
};

export const INITIAL_HERO_MANNEQUIN: HeroMannequinLook = {
  title: 'Ligne Urbaine · Homme',
  image: HERO_IMAGE,
  topProductId: 'surchemise-coton-lourd',
  bottomProductId: 'pantalon-tailleur-plisse',
  watchProductId: 'chronographe-acier-38',
  shoeProductId: 'derby-architecture',
  female: {
    title: 'Ligne Architecture · Femme',
    image: HERO_FEMALE_IMAGE,
    topProductId: 'blazer-cropped-ecru',
    bottomProductId: 'jupe-midi-architecture',
    accessoryProductId: 'mini-sac-architecture',
    shoeProductId: 'escarpin-slingback-mat',
  },
};

export const STUDIO_IMAGE_PRESETS: { label: string; src: string }[] = [
  { label: 'Hoodie Acid 450g', src: '/src/assets/images/streetwear_hoodie_acid_450_1797406295491.jpg' },
  { label: 'Boxy Tee 280g', src: '/src/assets/images/streetwear_boxy_tee_mono_1797406296195.jpg' },
  { label: 'Cargo Tactique', src: '/src/assets/images/streetwear_cargo_tactique_1797406297310.jpg' },
  { label: 'Sneaker Apex V1', src: '/src/assets/images/streetwear_sneaker_apex_v1_1797406299116.jpg' },
  { label: 'Bonnet Côtelé', src: '/src/assets/images/streetwear_bonnet_cotele_1797406298578.jpg' },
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
    id: 'heavy-hoodie-acid-450',
    sku: 'LIGN-SW-001',
    name: 'Heavy Hoodie Acid Wash 450 GSM',
    category: 'Vêtements',
    priceFcfa: 36000,
    composition: '100 % coton bouclé lourd 450 g/m² · Délavage acide artisanal · Broderie monogramme ton-sur-ton',
    fitNote: 'Coupe boxy oversize à épaules tombantes. Tenue structurée adaptée aux soirées abidjanaises.',
    studioNote: 'Capturé en studio Abidjan · Fond Beige Pierre · Optique 85 mm · 5600K',
    image: '/src/assets/images/streetwear_hoodie_acid_450_1797406295491.jpg',
    sizes: ['S', 'M', 'L', 'XL'],
    stockBySize: { S: 3, M: 5, L: 4, XL: 2 },
    outOfStockBehavior: 'SHOW_OUT_OF_STOCK',
    eligibleTryOn3070: false,
    has360View: false,
    dropLabel: 'Drop Streetwear · Abidjan',
    angles: [
      { index: '01', label: 'Packshot Face', spec: 'LIGN-SW-001_01_face.webp · 450 GSM', zoomClass: 'scale-100 object-center' },
      { index: '02', label: 'Capuche & Broderie', spec: 'LIGN-SW-001_02_profil.webp · Relief ton/ton', zoomClass: 'scale-135 object-[50%_28%]' },
      { index: '03', label: 'Macro Molleton Acid', spec: 'LIGN-SW-001_03_macro.webp · Grain 450g', zoomClass: 'scale-155 object-[45%_54%]' },
      { index: '04', label: 'Bords-Côtes Lourds', spec: 'LIGN-SW-001_04_finitions.webp · Poignets', zoomClass: 'scale-135 object-[72%_78%]' },
    ],
  },
  {
    id: 'sneaker-apex-v1',
    sku: 'LIGN-CH-040',
    name: 'Sneaker LIGN Apex V1 Cuir & Suède',
    category: 'Chaussures',
    priceFcfa: 52000,
    composition: 'Cuir de veau craie mat · Empiècements suède sable brossé · Semelle gomme géométrique crantée',
    fitNote: 'Silhouette streetwear sculpturale. Option Essai 30/70 avec pointure de secours gratuite embarquée.',
    studioNote: 'Capturé en studio Abidjan · Optique 85 mm · 5600K · Plateau 360°',
    image: '/src/assets/images/streetwear_sneaker_apex_v1_1797406299116.jpg',
    sizes: ['39', '40', '41', '42', '43', '44', '45'],
    stockBySize: { '39': 2, '40': 4, '41': 5, '42': 6, '43': 4, '44': 3, '45': 2 },
    outOfStockBehavior: 'SHOW_OUT_OF_STOCK',
    eligibleTryOn3070: true,
    has360View: true,
    dropLabel: 'Drop Streetwear · Essai 30/70',
    angles: [
      { index: '01', label: 'Vue ¾ Avant', spec: 'LIGN-CH-040_01_troisquart.webp · 5600K', zoomClass: 'scale-100 object-center' },
      { index: '02', label: 'Profil Semelle', spec: 'LIGN-CH-040_02_profil.webp · Gomme sculptée', zoomClass: 'scale-115 object-[48%_56%]' },
      { index: '03', label: 'Empiècements Suède', spec: 'LIGN-CH-040_03_macro.webp · Suède sable', zoomClass: 'scale-145 object-[62%_60%]' },
      { index: '04', label: 'Laçage & Talon', spec: 'LIGN-CH-040_04_detail.webp · Surpiqûres', zoomClass: 'scale-135 object-[35%_40%]' },
      { index: '05', label: 'Plateau 360°', spec: 'LIGN-CH-040_360.mp4 · Rotation continue', zoomClass: 'scale-100 object-center' },
    ],
  },
  {
    id: 'cargo-tactique-navy',
    sku: 'LIGN-SW-012',
    name: 'Pantalon Cargo Tactique Ripstop',
    category: 'Vêtements',
    priceFcfa: 35000,
    composition: '100 % coton ripstop quadrillé marine profond · Pinces genoux articulées · Poches soufflets plates',
    fitNote: 'Coupe wide-leg streetwear avec cordons de serrage invisibles en bas de jambe.',
    studioNote: 'Packshot studio 5600K · Stock physique Cocody Abidjan',
    image: '/src/assets/images/streetwear_cargo_tactique_1797406297310.jpg',
    sizes: ['S', 'M', 'L', 'XL'],
    stockBySize: { S: 3, M: 6, L: 5, XL: 3 },
    outOfStockBehavior: 'SHOW_OUT_OF_STOCK',
    eligibleTryOn3070: false,
    has360View: false,
    dropLabel: 'Drop Streetwear · Abidjan',
    angles: [
      { index: '01', label: 'Packshot Face', spec: 'LIGN-SW-012_01_face.webp · Wide-leg', zoomClass: 'scale-100 object-center' },
      { index: '02', label: 'Poches Soufflets', spec: 'LIGN-SW-012_02_poches.webp · Boutons mats', zoomClass: 'scale-135 object-[36%_42%]' },
      { index: '03', label: 'Macro Ripstop', spec: 'LIGN-SW-012_03_macro.webp · Trame marine', zoomClass: 'scale-155 object-[54%_48%]' },
      { index: '04', label: 'Serrages Chevilles', spec: 'LIGN-SW-012_04_bas.webp · Stoppeurs', zoomClass: 'scale-135 object-[50%_84%]' },
    ],
  },
  {
    id: 'boxy-tee-monogramme-280',
    sku: 'LIGN-SW-005',
    name: 'Boxy Tee Monogramme 280 GSM',
    category: 'Vêtements',
    priceFcfa: 19000,
    composition: '100 % coton peigné lourd 280 g/m² écru · Col bord-côte épais 3 cm · Emblème brodé marine',
    fitNote: 'Coupe carrée streetwear qui ne colle pas sous la chaleur d’Abidjan.',
    studioNote: 'Packshot mannequin invisible · 5600K · Zéro retouche couleur',
    image: '/src/assets/images/streetwear_boxy_tee_mono_1797406296195.jpg',
    sizes: ['S', 'M', 'L', 'XL'],
    stockBySize: { S: 5, M: 8, L: 7, XL: 4 },
    outOfStockBehavior: 'SHOW_OUT_OF_STOCK',
    eligibleTryOn3070: false,
    has360View: false,
    dropLabel: 'Essentiel Streetwear',
    angles: [
      { index: '01', label: 'Packshot Face', spec: 'LIGN-SW-005_01_face.webp · 280 GSM', zoomClass: 'scale-100 object-center' },
      { index: '02', label: 'Col Épais & Broderie', spec: 'LIGN-SW-005_02_col.webp · Emblème LIGN', zoomClass: 'scale-145 object-[58%_32%]' },
      { index: '03', label: 'Macro Jersey Écru', spec: 'LIGN-SW-005_03_macro.webp · Maille dense', zoomClass: 'scale-160 object-[48%_52%]' },
      { index: '04', label: 'Tombé Boxy', spec: 'LIGN-SW-005_04_ourlet.webp · Double aiguille', zoomClass: 'scale-130 object-[50%_78%]' },
    ],
  },
  {
    id: 'bonnet-cotele-carbone',
    sku: 'LIGN-AC-322',
    name: 'Bonnet Côtelé Noir Carbone',
    category: 'Accessoires',
    priceFcfa: 14000,
    composition: '100 % coton organique tricoté côtes anglaises · Plaquette métal mat tonal cousue main',
    fitNote: 'Coupe fisherman courte streetwear, respirante en coton pur sans laine irritante.',
    studioNote: 'Packshot studio 85 mm · 5600K · Stock Dépôt Cocody',
    image: '/src/assets/images/streetwear_bonnet_cotele_1797406298578.jpg',
    sizes: ['Unique'],
    stockBySize: { Unique: 9 },
    outOfStockBehavior: 'SHOW_OUT_OF_STOCK',
    eligibleTryOn3070: false,
    has360View: false,
    dropLabel: 'Drop Streetwear · Abidjan',
    angles: [
      { index: '01', label: 'Packshot Face', spec: 'LIGN-AC-322_01_face.webp · Fisherman', zoomClass: 'scale-100 object-center' },
      { index: '02', label: 'Plaquette Métal Mat', spec: 'LIGN-AC-322_02_badge.webp · Finition mate', zoomClass: 'scale-155 object-[50%_68%]' },
      { index: '03', label: 'Macro Côtes Coton', spec: 'LIGN-AC-322_03_macro.webp · Maille épaisse', zoomClass: 'scale-165 object-[44%_44%]' },
    ],
  },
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
    outOfStockBehavior: 'SHOW_OUT_OF_STOCK',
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
    outOfStockBehavior: 'SHOW_OUT_OF_STOCK',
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
    outOfStockBehavior: 'SHOW_OUT_OF_STOCK',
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
    outOfStockBehavior: 'SHOW_OUT_OF_STOCK',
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
    outOfStockBehavior: 'SHOW_OUT_OF_STOCK',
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
    outOfStockBehavior: 'SHOW_OUT_OF_STOCK',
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
    outOfStockBehavior: 'SHOW_OUT_OF_STOCK',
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
    outOfStockBehavior: 'SHOW_OUT_OF_STOCK',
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
    outOfStockBehavior: 'SHOW_OUT_OF_STOCK',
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
    outOfStockBehavior: 'SHOW_OUT_OF_STOCK',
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
    approvalStatus: 'APPROVED',
    charterSigned: true,
    deliveriesCompleted: 148,
    ratingAvg: 4.9,
    ratingCount: 62,
    offlineSmsUsageCount: 1,
    dailyEarningsFcfa: 14500,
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
    approvalStatus: 'APPROVED',
    charterSigned: true,
    deliveriesCompleted: 96,
    ratingAvg: 4.7,
    ratingCount: 41,
    offlineSmsUsageCount: 0,
    dailyEarningsFcfa: 9000,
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
    approvalStatus: 'APPROVED',
    charterSigned: true,
    deliveriesCompleted: 64,
    ratingAvg: 4.1,
    ratingCount: 18,
    offlineSmsUsageCount: 3,
    dailyEarningsFcfa: 6500,
  },
  {
    id: 'cour-11',
    code: 'Flotte LIGN #11',
    fullName: 'Ouattara Kassoum',
    phone: '+225 07 91 20 44 18',
    vehicle: 'Moto Électrique',
    zone: 'ZONE_4',
    wave: 'VAGUE_15H30',
    status: 'PAUSE',
    approvalStatus: 'PENDING',
    charterSigned: false,
    deliveriesCompleted: 0,
    ratingAvg: 5.0,
    ratingCount: 0,
    offlineSmsUsageCount: 0,
    dailyEarningsFcfa: 0,
  },
];

export const INITIAL_ORDERS: Order[] = [
  {
    id: 'LG-8942',
    magicCode: '8942',
    createdAt: 'Aujourd’hui · 09:42 GMT',
    customerName: 'Kouamé Yannick',
    customerEmail: 'yannick.kouame@abidjan.ci',
    whatsapp: '+225 07 48 92 11 04',
    zone: 'ZONE_1',
    commune: 'Cocody Riviera 3',
    landmark: 'Près de la Pharmacie Saint-Jean, portail gris n°14',
    wave: 'VAGUE_11H00',
    paymentProvider: 'Wave',
    providerTxId: 'WV-ABJ-994182',
    items: [
      {
        cartKey: 'sneaker-apex-v1__42__tryon__43',
        product: PRODUCTS[1],
        size: '42',
        quantity: 1,
        isTryOn3070: true,
        backupSize: '43',
      },
    ],
    totalFcfa: 52000,
    creditAppliedFcfa: 0,
    amountPaidFcfa: 15600,
    amountDueFcfa: 36400,
    isTryOn3070: true,
    status: 'OUT_FOR_DELIVERY',
    otpCode: '4829',
    deliveryQrToken: 'LIGN-QR-8942-7K9P',
    deliveryShortCode: '7K9P',
    otpStepVerified: false,
    smsOfflineFallbackUsed: false,
    depotPackagesChecked: true,
    sealVerified: true,
    courierId: 'cour-04',
    courierName: 'Diallo Souleymane',
    courierVehicle: 'Flotte LIGN #04 · Moto Électrique',
    chatMessages: [
      {
        id: 'm1',
        sender: 'SYSTEM',
        text: 'Acompte 30 % (15 600 FCFA) validé via Wave. Paire principale (42) + paire de secours gratuite (43) embarquées sous scellé LIGN — ABJ.',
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
        cartKey: 'heavy-hoodie-acid-450__M__full',
        product: PRODUCTS[0],
        size: 'M',
        quantity: 1,
        isTryOn3070: false,
      },
    ],
    totalFcfa: 36000,
    creditAppliedFcfa: 0,
    amountPaidFcfa: 36000,
    amountDueFcfa: 0,
    isTryOn3070: false,
    status: 'OUT_FOR_DELIVERY',
    otpCode: '7391',
    deliveryQrToken: 'LIGN-QR-8937-M4X2',
    deliveryShortCode: 'M4X2',
    otpStepVerified: false,
    smsOfflineFallbackUsed: false,
    depotPackagesChecked: true,
    sealVerified: true,
    courierId: 'cour-04',
    courierName: 'Diallo Souleymane',
    courierVehicle: 'Flotte LIGN #04 · Moto Électrique',
    chatMessages: [
      {
        id: 'm3',
        sender: 'SYSTEM',
        text: 'Règlement intégral 36 000 FCFA TTC confirmé via Orange Money. Solde dû : 0 FCFA. Votre Code PIN (7391) et votre QR Code de remise sont actifs.',
        timestamp: '09:15',
      },
    ],
  },
];

export const INITIAL_SAV_CONVERSATIONS = [
  {
    orderId: 'LG-8937',
    customerName: 'Aïcha Bamba',
    whatsapp: '+225 05 64 21 88 30',
    aiAssisted: true,
    needsHumanEscalation: false,
    aiSummary: 'Question échange taille M → L sur Heavy Hoodie Acid Wash 450 GSM (éligible 48h ou Avoir +10 % = 39 600 FCFA).',
    status: 'OPEN' as const,
    updatedAt: '09:30 GMT',
    messages: [
      {
        id: 'sav-init-1',
        sender: 'CLIENT' as const,
        text: 'Bonjour, si le Heavy Hoodie taille M est un peu juste à la réception, comment fonctionne l’échange ou l’avoir ?',
        timestamp: '09:28',
      },
      {
        id: 'sav-init-2',
        sender: 'AI' as const,
        text: 'Bonjour Aïcha ! Tant que le hoodie reste neuf dans son emballage scellé, vous bénéficiez d’un échange de taille gratuit sous 48h ouvrables (M → L, livraison offerte) ou d’un Avoir Boutique bonifié de +10 % soit 39 600 FCFA valable 6 mois sur lign.ci.',
        timestamp: '09:28',
      },
    ],
  },
];

export const W3C_DESIGN_TOKENS = {
  color: {
    brand: {
      navy: {
        $value: '#14213D',
        $type: 'color',
        $description: 'Bleu Marine LIGN principal pour textes, boutons primaires, packshots catégories et footer.',
      },
      navyDeep: {
        $value: '#0D172B',
        $type: 'color',
        $description: 'Bleu Marine Profond pour états actifs, survols et contrastes renforcés.',
      },
      paperCanvas: {
        $value: '#E7DFD1',
        $type: 'color',
        $description: 'Papier Mâché Beige principal pour le fond de page et les bannières art contemporain transparentes.',
      },
      paperSurface: {
        $value: '#F3EDE3',
        $type: 'color',
        $description: 'Surface Papier Écru pour les cartes iOS, modales, tiroirs et boutons de catégories.',
      },
    },
    neutral: {
      cyclorama: {
        $value: '#DDE1E6',
        $type: 'color',
        $description: 'Gris Cyclorama Studio unifié pour la scène Exposition Homme & Femme (transition 10s).',
      },
      secondary: {
        $value: '#3A4966',
        $type: 'color',
        $description: 'Ardoise Marine Secondaire pour les métadonnées, sous-titres et repères horaires.',
      },
      ivoryInk: {
        $value: '#F5F1E8',
        $type: 'color',
        $description: 'Ivoire Mat pour la typographie inversée sur Bleu Marine.',
      },
    },
    semantic: {
      validation: {
        light: {
          $value: '#15803D',
          $type: 'color',
          $description: 'Vert Validation pour paiement confirmé, Livraison Offerte et OTP validé.',
        },
        dark: {
          $value: '#22C55E',
          $type: 'color',
          $description: 'Vert Validation sur surfaces sombres.',
        },
      },
      security: {
        light: {
          $value: '#B45309',
          $type: 'color',
          $description: 'Ambre Sécurité pour alertes Zéro Espèces et option Essai 30/70.',
        },
        dark: {
          $value: '#F59E0B',
          $type: 'color',
          $description: 'Ambre Sécurité sur surfaces sombres.',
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
      control: { $value: '12px', $type: 'dimension' },
      card: { $value: '18px', $type: 'dimension' },
      sheet: { $value: '28px', $type: 'dimension' },
    },
  },
  motion: {
    easing: {
      standard: { $value: 'cubic-bezier(0.22, 1, 0.36, 1)', $type: 'cubicBezier' },
      accelerate: { $value: 'cubic-bezier(0.3, 0.0, 1.0, 1.0)', $type: 'cubicBezier' },
      decelerate: { $value: 'cubic-bezier(0.0, 0.0, 0.2, 1.0)', $type: 'cubicBezier' },
    },
    duration: {
      fast: { $value: '115ms', $type: 'duration' },
      normal: { $value: '175ms', $type: 'duration' },
      heroBannerCadence: { $value: '5000ms', $type: 'duration' },
      expositionCadence: { $value: '10000ms', $type: 'duration' },
    },
  },
  visualDirection: {
    heroBanner: {
      $value: 'Art contemporain minimaliste sur fond transparent (cadence 5s, sans barre ni numérotation)',
      $type: 'string',
    },
    categoryIcons: {
      $value: 'Packshots réels bleu marine (#14213D) détourés optiquement (mix-blend-multiply) sans fond',
      $type: 'string',
    },
    expositionStage: {
      $value: 'Double mannequin Homme & Femme unifié sur cyclorama #DDE1E6, transition ping-pong 10s, compatibilité totale catalogue et achat outfit complet en 1 clic',
      $type: 'string',
    },
    uiLanguage: {
      $value: 'Native iOS Glass & Paper Surface (verre dépoli, feuilles arrondies 28px, menu burger avec À propos)',
      $type: 'string',
    },
  },
};

export const COLOR_SPECS = [
  {
    name: 'Bleu Marine LIGN',
    role: 'Textes principaux, boutons primaires, packshots catégories & footer',
    hex: '#14213D',
    rgb: '20, 33, 61',
    oklch: 'oklch(0.258 0.055 260.4)',
    cmyk: '96-80-42-50',
    pantone: 'Pantone 2767 C',
    wcagLight: '13,2:1 (AAA)',
    wcagDark: 'Fond Réf.',
  },
  {
    name: 'Papier Mâché Beige',
    role: 'Fond de page principal & bannières art contemporain transparentes',
    hex: '#E7DFD1',
    rgb: '231, 223, 209',
    oklch: 'oklch(0.905 0.020 82.4)',
    cmyk: '8-10-17-0',
    pantone: 'Papier Coton Naturel',
    wcagLight: 'Fond Réf.',
    wcagDark: '12,6:1 (AAA)',
  },
  {
    name: 'Surface Papier Écru',
    role: 'Cartes iOS, feuilles modales & boutons raccourcis catégories',
    hex: '#F3EDE3',
    rgb: '243, 237, 227',
    oklch: 'oklch(0.946 0.014 81.2)',
    cmyk: '4-5-10-0',
    pantone: 'Pantone Warm Gray 1 C',
    wcagLight: '14,1:1 (AAA)',
    wcagDark: '14,1:1 (AAA)',
  },
  {
    name: 'Cyclorama Studio Exposition',
    role: 'Fond studio unifié des mannequins Homme & Femme (transition 10s)',
    hex: '#DDE1E6',
    rgb: '221, 225, 230',
    oklch: 'oklch(0.906 0.008 248.0)',
    cmyk: '12-8-6-0',
    pantone: 'Pantone Cool Gray 2 C',
    wcagLight: '12,4:1 (AAA)',
    wcagDark: '12,4:1 (AAA)',
  },
  {
    name: 'Ardoise Marine Secondaire',
    role: 'Métadonnées, repères horaires GMT & sous-titres éditoriaux',
    hex: '#3A4966',
    rgb: '58, 73, 102',
    oklch: 'oklch(0.415 0.052 260.1)',
    cmyk: '78-62-35-22',
    pantone: 'Pantone 7545 C',
    wcagLight: '7,65:1 (AAA)',
    wcagDark: '2,61:1 (Fail)',
  },
  {
    name: 'Vert Validation',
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
    name: 'Ambre Sécurité',
    role: 'Alertes Zéro Espèces, statut Essai 30/70',
    hex: '#B45309',
    rgb: '180, 83, 9',
    oklch: 'oklch(0.555 0.163 48.9)',
    cmyk: '12-68-100-14',
    pantone: 'Pantone 1595 C',
    wcagLight: '4,81:1 (AA)',
    wcagDark: '3,80:1 (Fail)',
  },
];

export const BAT_CHECKLIST_ITEMS = [
  { id: '01', point: 'Conformité des Dimensions', criteria: 'Pochettes 32×42 cm, Cartes A6 (105×148 mm), Stickers 60×140 mm.' },
  { id: '02', point: 'Rendu Bleu Marine LIGN', criteria: 'Bleu Marine #14213D (C96 M80 Y42 K50 / Pantone 2767 C) dense et homogène sur supports mats.' },
  { id: '03', point: 'Netteté Typographie & Filets', criteria: 'Mentions JetBrains Mono et filets minimalistes art contemporain sans bavure d’encre.' },
  { id: '04', point: 'Adhérence de l’Adhésif', criteria: 'Tenue du sticker scellé haute tack validée sous humidité et chaleur 30°C+.' },
  { id: '05', point: 'Lisibilité du QR Code', criteria: 'Scan de la carte A6 validé sur 3 modèles de smartphones différents.' },
  { id: '06', point: 'Qualité Papier Coton & Mat', criteria: 'Finition papier texturé écru / mat 350 g/m² sans bulles ni micro-rayures.' },
  { id: '07', point: 'Respect des Fonds Perdus', criteria: 'Fonds perdus 3 mm respectés, coupe nette sans liseré blanc.' },
  { id: '08', point: 'Solidité des Soudures Poly', criteria: 'Résistance à la traction manuelle sur les tranches du poly-mailer Bleu Marine mat.' },
  { id: '09', point: 'Encre Sérigraphique Ivoire', criteria: 'Absence d’écaillement du wordmark ivoire (#F5F1E8) après test de frottement.' },
  { id: '10', point: 'Centrage des Logos & Crédits', criteria: 'Repérage PDF/X-4 (< 1 mm) incluant les mentions LIGN COMMERCE CI SARL & Ouest Dynamics.' },
];

export const GUILD_BRIEFS = [
  {
    id: 'photo',
    title: 'Brief 01 — Photographe & Vidéaste Produit (Studio Abidjan)',
    content: `OBJECTIF DU BRIEF : Production des visuels catalogue, packshots catégories bleu marine et looks Exposition Homme/Femme.
1. CAHIER DES CHARGES TECHNIQUE :
- Fond Exposition Mannequins : Cyclorama Studio Gris Clair unifié (#DDE1E6) identique pour Homme et Femme (transition fluide 10s).
- Fond Packshots Catégories : Détourage pur blanc (#FFFFFF) sur pièces Bleu Marine (#14213D) pour fusion optique transparente sur Papier Mâché.
- Éclairage : Flash/LED 5600K softbox octogonale 45° + Fill light débouché. Optique fixe 50mm/85mm, RAW 14-bit.
- Plans : Chaussures (5 plans + Vidéo 360° 5s) · Vêtements (4 plans) · Accessoires (3 plans + Vidéo 5s).

2. COMPATIBILITÉ EXPOSITION :
- Tout nouvel article ajouté au catalogue (Vêtements, Chaussures, Accessoires) doit être photographié plein cadre afin de rester 100 % compatible avec les slots mannequins et l'achat Outfit Complet.

3. LIVRABLES & DROITS :
- RAW retouchés + Exports WebP (< 180 Ko, 4:5 1200×1500 & 1:1 1080×1080) sous 48h ouvrées.
- Cession totale et exclusive des droits d'exploitation commerciale à LIGN COMMERCE CI SARL.`,
  },
  {
    id: 'print',
    title: 'Brief 02 — Imprimeur & Packaging Local (Abidjan)',
    content: `OBJECTIF DU BRIEF : Fabrication des supports d'emballage LIGN aux nouveaux codes Papier Mâché & Bleu Marine (600–900 FCFA / commande).
BON À TIRER (BAT) : Validation physique obligatoire sur Chromalin/Prototype avant tirage série.

1. VOLUMÉTRIE LANCEMENT (MOQ) :
- Pochette Poly-mailer Bleu Marine Mat (#14213D) 32×42 cm (sérigraphie 1 couleur Ivoire #F5F1E8) : 500 unités.
- Boîte Carton Cannelure E Kraft / Papier Coton Brut (sans impression directe) : 300 unités.
- Sticker Scellé Adhésif 60×140 mm haute tack : 1 000 unités.
- Carte d'Unboxing A6 350 g/m² Papier Texturé Mat : 1 000 unités.

2. PRÉPRESSE :
- PDF/X-4 vectorisés 300 DPI, fonds perdus 3 mm, marge tranquille 5 mm.
- Colorimétrie ISO Coated v2 (FOGRA39) · Aplats Bleu Marine C96 M80 Y42 K50 (Pantone 2767 C).
- Délai de réassort contractuel : 5 jours ouvrés.`,
  },
  {
    id: 'ugc',
    title: 'Brief 03 — Créateurs UGC, Direction Art Contemporain & Mannequins (@lign.ci)',
    content: `OBJECTIF DU BRIEF : Silhouettes Exposition, capsules verticales 9:16 (1080×1920) et essayages réels à Abidjan.
MARQUE : LIGN (Prononciation obligatoire : « LIGNE », slogan : « La ligne du vestiaire abidjanais. »).

1. DIRECTIVES VISUELLES & ART CONTEMPORAIN :
- Esthétique galerie contemporaine : fonds épurés (Papier Mâché #E7DFD1 / Cyclorama #DDE1E6), zéro surcharge graphique, filets fins Bleu Marine #14213D.
- Mise en scène Outfit Complet : présenter la silhouette entière (Haut + Accessoire + Bas + Chaussures) commandable en un geste depuis l'Exposition.
- Marge basse 120 px libre sur TikTok / Reels. Aucun logo concurrent, aucune manipulation d'espèces.
- À valoriser : Livraison Offerte sur le Grand Abidjan, paiement Wave/OM sans contact, Essai 30/70 et remise PIN + QR.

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
        heading: 'Conception Produit & Droits',
        body: 'Conception numérique, design system natif iOS et direction artistique réalisés en collaboration avec Ouest Dynamics. Tous droits réservés © LIGN COMMERCE CI SARL (OAPI) & © Ouest Dynamics.',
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
