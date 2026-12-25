import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  EyeOff,
  KeyRound,
  Layers,
  Lock,
  LogOut,
  Minus,
  Package,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Shirt,
  Sparkles,
  Star,
  Trash2,
  TrendingUp,
  Upload,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  DELIVERY_ZONES,
  HERO_FEMALE_IMAGE,
  HERO_IMAGE,
  STUDIO_IMAGE_PRESETS,
} from '../data/catalog';
import { SwipeableSheet } from './SwipeableSheet';
import {
  Courier,
  CourierApprovalStatus,
  CourierStatus,
  DeliveryWave,
  DeliveryZoneId,
  HeroBannerConfig,
  HeroMannequinLook,
  Order,
  OutOfStockBehavior,
  Product,
  ProductCategory,
  SavConversation,
} from '../types/lign';
import {
  adminFetchAccounts,
  adminFetchResetRequests,
  adminIssueResetCode,
  adminProvisionAccount,
  AuthAccountSummary,
  AuthSession,
  changeOwnPassword,
  PendingResetRequestSummary,
} from '../utils/authClient';
import { exportLignOperationsExcel } from '../utils/excelExport';
import { formatFCFA } from '../utils/sonicBranding';
import { AdminBannersPanel } from './AdminBannersPanel';
import { HeroMannequinStage } from './HeroMannequinStage';

interface AdminPortalViewProps {
  adminSession: AuthSession;
  initialRecoveryKey?: string | null;
  onDismissRecoveryKey?: () => void;
  onLogoutAdmin: () => void;
  orders: Order[];
  products: Product[];
  couriers: Courier[];
  heroMannequin: HeroMannequinLook;
  heroBanners: HeroBannerConfig;
  savConversations: Record<string, SavConversation>;
  onSaveProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
  onAdjustProductStock: (productId: string, size: string, delta: number) => void;
  onSaveCourier: (courier: Courier) => void;
  onDeleteCourier: (courierId: string) => void;
  onAssignOrderCourier: (orderId: string, courierId: string) => void;
  onUpdateHeroMannequin: (next: HeroMannequinLook) => void;
  onUpdateHeroBanners: (next: HeroBannerConfig, toastText?: string) => void;
  onAdminReplySav: (orderId: string, text: string) => void;
  onAdminResolveSav: (orderId: string) => void;
  onAdminApproveCreditPlus10: (orderId: string) => void;
}

type AdminTab = 'articles' | 'mannequin' | 'banners' | 'livreurs' | 'orders' | 'sav' | 'security';

const PRODUCT_CATEGORIES: ProductCategory[] = ['Chaussures', 'Vêtements', 'Accessoires'];
const COURIER_STATUSES: CourierStatus[] = ['ACTIF', 'EN_TOURNÉE', 'PAUSE', 'SUSPENDU'];

function buildDefaultAngles(sku: string, category: ProductCategory) {
  if (category === 'Chaussures') {
    return [
      { index: '01', label: 'Vue ¾ Avant', spec: `${sku}_01_troisquart.webp · 5600K`, zoomClass: 'scale-100 object-center' },
      { index: '02', label: 'Profil Externe', spec: `${sku}_02_profil.webp · Axe horizontal`, zoomClass: 'scale-110 object-[55%_52%]' },
      { index: '03', label: 'Vue Toe-Box', spec: `${sku}_03_dessus.webp · 85mm`, zoomClass: 'scale-125 object-[28%_60%]' },
      { index: '04', label: 'Macro Matière', spec: `${sku}_04_macro.webp · Détail`, zoomClass: 'scale-150 object-[48%_56%]' },
      { index: '05', label: 'Plateau 360°', spec: `${sku}_360.mp4 · Rotation continue`, zoomClass: 'scale-100 object-center' },
    ];
  }
  return [
    { index: '01', label: 'Packshot Face', spec: `${sku}_01_face.webp · Studio 5600K`, zoomClass: 'scale-100 object-center' },
    { index: '02', label: 'Détail Coupe', spec: `${sku}_02_detail.webp · Construction`, zoomClass: 'scale-135 object-[50%_28%]' },
    { index: '03', label: 'Macro Matière', spec: `${sku}_03_macro.webp · Grain`, zoomClass: 'scale-150 object-[44%_48%]' },
    { index: '04', label: 'Finitions', spec: `${sku}_04_finitions.webp · Surpiqûres`, zoomClass: 'scale-135 object-[68%_72%]' },
  ];
}

function getDefaultSizesForCategory(category: ProductCategory): Record<string, number> {
  if (category === 'Chaussures') {
    return { '40': 2, '41': 3, '42': 4, '43': 4, '44': 2 };
  }
  if (category === 'Vêtements') {
    return { S: 3, M: 5, L: 5, XL: 2 };
  }
  return { Unique: 5 };
}

export const AdminPortalView: React.FC<AdminPortalViewProps> = ({
  adminSession,
  initialRecoveryKey,
  onDismissRecoveryKey,
  onLogoutAdmin,
  orders,
  products,
  couriers,
  heroMannequin,
  heroBanners,
  savConversations,
  onSaveProduct,
  onDeleteProduct,
  onAdjustProductStock,
  onSaveCourier,
  onDeleteCourier,
  onAssignOrderCourier,
  onUpdateHeroMannequin,
  onUpdateHeroBanners,
  onAdminReplySav,
  onAdminResolveSav,
  onAdminApproveCreditPlus10,
}) => {
  const [adminTab, setAdminTab] = useState<AdminTab>('articles');
  const [mannequinDraft, setMannequinDraft] = useState<HeroMannequinLook>(heroMannequin);
  const [editingMannequinIdx, setEditingMannequinIdx] = useState<0 | 1>(0);
  const [mannequinTitleError, setMannequinTitleError] = useState<string>('');
  const [excelExportNotice, setExcelExportNotice] = useState<string | null>(null);
  const [selectedSavOrderId, setSelectedSavOrderId] = useState<string>('');
  const [adminSavReplyInput, setAdminSavReplyInput] = useState('');

  // --- SECURITY & PASSWORD RESET STATE ---
  const [copiedInitKey, setCopiedInitKey] = useState(false);
  const [pendingResets, setPendingResets] = useState<PendingResetRequestSummary[]>([]);
  const [registeredAccounts, setRegisteredAccounts] = useState<AuthAccountSummary[]>([]);
  const [loadingResets, setLoadingResets] = useState(false);
  const [issuedCodesByTarget, setIssuedCodesByTarget] = useState<
    Record<string, { code: string; expiresInMinutes: number; label: string }>
  >({});
  const [provisionedResult, setProvisionedResult] = useState<{
    role: 'livreur' | 'client';
    displayName: string;
    subject: string;
    temporaryPassword: string;
    recoveryKey: string;
    created: boolean;
  } | null>(null);
  const [provisioning, setProvisioning] = useState(false);
  const [copiedProvisioned, setCopiedProvisioned] = useState(false);
  const [securityError, setSecurityError] = useState('');
  const [resetTargetRole, setResetTargetRole] = useState<'livreur' | 'client'>('livreur');
  const [resetCourierId, setResetCourierId] = useState(couriers[0]?.id || '');
  const [resetClientPhone, setResetClientPhone] = useState('');
  const [currentPwdInput, setCurrentPwdInput] = useState('');
  const [newPwdInput, setNewPwdInput] = useState('');
  const [confirmPwdInput, setConfirmPwdInput] = useState('');
  const [pwdChangeMsg, setPwdChangeMsg] = useState('');
  const [pwdChangeNewKey, setPwdChangeNewKey] = useState('');
  const [pwdChangeErr, setPwdChangeErr] = useState('');
  const [pwdChanging, setPwdChanging] = useState(false);

  useEffect(() => {
    setMannequinDraft(heroMannequin);
    setMannequinTitleError('');
  }, [heroMannequin]);

  const maleOutfitChanged =
    mannequinDraft.image !== heroMannequin.image ||
    mannequinDraft.topProductId !== heroMannequin.topProductId ||
    mannequinDraft.watchProductId !== heroMannequin.watchProductId ||
    mannequinDraft.bottomProductId !== heroMannequin.bottomProductId ||
    mannequinDraft.shoeProductId !== heroMannequin.shoeProductId;

  const femaleOutfitChanged =
    mannequinDraft.female.image !== heroMannequin.female.image ||
    mannequinDraft.female.topProductId !== heroMannequin.female.topProductId ||
    mannequinDraft.female.accessoryProductId !== heroMannequin.female.accessoryProductId ||
    mannequinDraft.female.bottomProductId !== heroMannequin.female.bottomProductId ||
    mannequinDraft.female.shoeProductId !== heroMannequin.female.shoeProductId;

  const savedMaleTitle = (heroMannequin.title || '').trim();
  const savedFemaleTitle = (heroMannequin.female.title || '').trim();
  const draftMaleTitle = (mannequinDraft.title || '').trim();
  const draftFemaleTitle = (mannequinDraft.female.title || '').trim();

  const maleNeedsNewTitle =
    maleOutfitChanged && (!draftMaleTitle || draftMaleTitle === savedMaleTitle);
  const femaleNeedsNewTitle =
    femaleOutfitChanged && (!draftFemaleTitle || draftFemaleTitle === savedFemaleTitle);

  const handleSaveMannequinDraft = () => {
    if (!draftMaleTitle) {
      setEditingMannequinIdx(0);
      setMannequinTitleError('Veuillez saisir un titre pour l’outfit du Mannequin Homme.');
      return;
    }
    if (maleNeedsNewTitle) {
      setEditingMannequinIdx(0);
      setMannequinTitleError(
        'Vous avez modifié l’outfit du Mannequin Homme : ajoutez un nouveau titre pour cet outfit avant d’enregistrer.'
      );
      return;
    }
    if (!draftFemaleTitle) {
      setEditingMannequinIdx(1);
      setMannequinTitleError('Veuillez saisir un titre pour l’outfit du Mannequin Femme.');
      return;
    }
    if (femaleNeedsNewTitle) {
      setEditingMannequinIdx(1);
      setMannequinTitleError(
        'Vous avez modifié l’outfit du Mannequin Femme : ajoutez un nouveau titre pour cet outfit avant d’enregistrer.'
      );
      return;
    }
    setMannequinTitleError('');
    onUpdateHeroMannequin({
      ...mannequinDraft,
      title: draftMaleTitle,
      female: {
        ...mannequinDraft.female,
        title: draftFemaleTitle,
      },
    });
  };

  const apparelProducts = useMemo(
    () => products.filter((p) => p.category === 'Vêtements'),
    [products]
  );
  const accessoryProducts = useMemo(
    () => products.filter((p) => p.category === 'Accessoires'),
    [products]
  );
  const shoeProducts = useMemo(
    () => products.filter((p) => p.category === 'Chaussures'),
    [products]
  );

  const handleMannequinImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const dataUrl = reader.result;
        if (editingMannequinIdx === 0) {
          setMannequinDraft((prev) => ({ ...prev, image: dataUrl }));
        } else {
          setMannequinDraft((prev) => ({
            ...prev,
            female: { ...prev.female, image: dataUrl },
          }));
        }
      }
    };
    reader.readAsDataURL(file);
  };

  // --- ARTICLES FILTER & FORM STATE ---
  const [articleQuery, setArticleQuery] = useState('');
  const [articleCategoryFilter, setArticleCategoryFilter] = useState<'Tout' | ProductCategory>('Tout');
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [confirmDeleteProductId, setConfirmDeleteProductId] = useState<string | null>(null);

  const [pSku, setPSku] = useState('');
  const [pName, setPName] = useState('');
  const [pCategory, setPCategory] = useState<ProductCategory>('Chaussures');
  const [pPrice, setPPrice] = useState<string>('45000');
  const [pDropLabel, setPDropLabel] = useState('Collection LIGN');
  const [pComposition, setPComposition] = useState('');
  const [pFitNote, setPFitNote] = useState('');
  const [pImage, setPImage] = useState(STUDIO_IMAGE_PRESETS[0].src);
  const [pGallery, setPGallery] = useState<string[]>([STUDIO_IMAGE_PRESETS[0].src]);
  const [pGalleryUrlInput, setPGalleryUrlInput] = useState('');
  const [pOutOfStockBehavior, setPOutOfStockBehavior] =
    useState<OutOfStockBehavior>('SHOW_OUT_OF_STOCK');
  const [pEligible3070, setPEligible3070] = useState(true);
  const [pHas360, setPHas360] = useState(true);
  const [pStockRows, setPStockRows] = useState<{ size: string; qty: number }[]>([]);
  const [newSizeLabel, setNewSizeLabel] = useState('');
  const [newSizeQty, setNewSizeQty] = useState('3');
  const [productFormError, setProductFormError] = useState('');

  // --- LIVREURS FILTER & FORM STATE ---
  const [courierQuery, setCourierQuery] = useState('');
  const [courierStatusFilter, setCourierStatusFilter] = useState<'TOUS' | CourierStatus>('TOUS');
  const [courierModalOpen, setCourierModalOpen] = useState(false);
  const [editingCourierId, setEditingCourierId] = useState<string | null>(null);
  const [confirmDeleteCourierId, setConfirmDeleteCourierId] = useState<string | null>(null);

  const [cCode, setCCode] = useState('');
  const [cFullName, setCFullName] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cVehicle, setCVehicle] = useState('Moto Électrique');
  const [cZone, setCZone] = useState<DeliveryZoneId>('ZONE_1');
  const [cWave, setCWave] = useState<DeliveryWave>('VAGUE_11H00');
  const [cStatus, setCStatus] = useState<CourierStatus>('ACTIF');
  const [cCharterSigned, setCCharterSigned] = useState(true);
  const [courierFormError, setCourierFormError] = useState('');

  // --- KPIS ---
  const kpis = useMemo(() => {
    const totalPaid = orders.reduce((sum, o) => sum + o.amountPaidFcfa, 0);
    const totalPending = orders.reduce((sum, o) => sum + o.amountDueFcfa, 0);
    const totalStockUnits = products.reduce(
      (sum, p) => sum + Object.values(p.stockBySize).reduce((a, b) => a + b, 0),
      0
    );
    const activeCouriers = couriers.filter(
      (c) => c.status === 'ACTIF' || c.status === 'EN_TOURNÉE'
    ).length;
    return { totalPaid, totalPending, totalStockUnits, activeCouriers };
  }, [orders, products, couriers]);

  const filteredProducts = useMemo(() => {
    const q = articleQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (articleCategoryFilter !== 'Tout' && p.category !== articleCategoryFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, articleQuery, articleCategoryFilter]);

  const filteredCouriers = useMemo(() => {
    const q = courierQuery.trim().toLowerCase();
    return couriers.filter((c) => {
      if (courierStatusFilter !== 'TOUS' && c.status !== courierStatusFilter) return false;
      if (!q) return true;
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.vehicle.toLowerCase().includes(q)
      );
    });
  }, [couriers, courierQuery, courierStatusFilter]);

  // --- SAV LIST & ESCALATION METRICS ---
  const savList = useMemo(() => {
    const list = Object.values(savConversations);
    const priority = (c: SavConversation) => {
      if (c.needsHumanEscalation && c.status !== 'RESOLVED') return 0;
      if (c.status === 'OPEN') return 1;
      return 2;
    };
    return [...list].sort((a, b) => {
      const diff = priority(a) - priority(b);
      if (diff !== 0) return diff;
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [savConversations]);

  const escalatedSavCount = useMemo(
    () => savList.filter((c) => c.needsHumanEscalation && c.status !== 'RESOLVED').length,
    [savList]
  );

  const activeSavConv = useMemo(() => {
    if (selectedSavOrderId && savConversations[selectedSavOrderId]) {
      return savConversations[selectedSavOrderId];
    }
    return savList[0] ?? null;
  }, [selectedSavOrderId, savConversations, savList]);

  const waveZoneMatrix = useMemo(() => {
    const waves: DeliveryWave[] = ['VAGUE_11H00', 'VAGUE_15H30'];
    return waves.map((wave) => {
      const byZone: Record<DeliveryZoneId, number> = {
        ZONE_1: 0,
        ZONE_2: 0,
        ZONE_3: 0,
        ZONE_4: 0,
      };
      let total = 0;
      for (const o of orders) {
        if (
          o.wave === wave &&
          o.status !== 'DELIVERED_OTP' &&
          o.status !== 'REFUSED_AFTER_TRYON' &&
          o.status !== 'REFUSED_DEFECT_AT_DOOR' &&
          o.status !== 'FAILED_ABSENT'
        ) {
          byZone[o.zone] = (byZone[o.zone] ?? 0) + 1;
          total += 1;
        }
      }
      return { wave, byZone, total };
    });
  }, [orders]);

  // --- AUTO SKU GENERATOR ---
  const generateUniqueSku = (cat: ProductCategory): string => {
    const prefix = cat === 'Chaussures' ? 'CH' : cat === 'Vêtements' ? 'VT' : 'AC';
    const existingSkus = new Set(products.map((p) => p.sku.toUpperCase()));
    let seq = products.length + 101;
    let candidate = `LIGN-${prefix}-${String(seq).padStart(3, '0')}`;
    while (existingSkus.has(candidate)) {
      seq += 1;
      candidate = `LIGN-${prefix}-${String(seq).padStart(3, '0')}`;
    }
    return candidate;
  };

  // --- PRODUCT MODAL HANDLERS ---
  const openCreateProduct = () => {
    setEditingProductId(null);
    setPSku(generateUniqueSku('Chaussures'));
    setPName('');
    setPCategory('Chaussures');
    setPPrice('48000');
    setPDropLabel('Collection LIGN');
    setPComposition('Matière sélectionnée et vérifiée LIGN.');
    setPFitNote('Coupe fidèle à la taille standard.');
    setPImage(STUDIO_IMAGE_PRESETS[0].src);
    setPGallery([STUDIO_IMAGE_PRESETS[0].src]);
    setPGalleryUrlInput('');
    setPOutOfStockBehavior('SHOW_OUT_OF_STOCK');
    setPEligible3070(true);
    setPHas360(true);
    const defaults = getDefaultSizesForCategory('Chaussures');
    setPStockRows(Object.entries(defaults).map(([size, qty]) => ({ size, qty })));
    setNewSizeLabel('');
    setNewSizeQty('3');
    setProductFormError('');
    setProductModalOpen(true);
  };

  const openEditProduct = (product: Product) => {
    setEditingProductId(product.id);
    setPSku(product.sku);
    setPName(product.name);
    setPCategory(product.category);
    setPPrice(String(product.priceFcfa));
    setPDropLabel(product.dropLabel);
    setPComposition(product.composition);
    setPFitNote(product.fitNote);
    setPImage(product.image);
    setPGallery(
      product.gallery && product.gallery.length > 0 ? [...product.gallery] : [product.image]
    );
    setPGalleryUrlInput('');
    setPOutOfStockBehavior(product.outOfStockBehavior ?? 'SHOW_OUT_OF_STOCK');
    setPEligible3070(product.eligibleTryOn3070);
    setPHas360(product.has360View);
    setPStockRows(
      product.sizes.map((size) => ({
        size,
        qty: product.stockBySize[size] ?? 0,
      }))
    );
    setNewSizeLabel('');
    setNewSizeQty('3');
    setProductFormError('');
    setProductModalOpen(true);
  };

  const handleCategoryChangeInForm = (cat: ProductCategory) => {
    setPCategory(cat);
    if (!editingProductId) {
      setPSku(generateUniqueSku(cat));
      setPEligible3070(cat === 'Chaussures');
      setPHas360(cat === 'Chaussures');
      const defaults = getDefaultSizesForCategory(cat);
      setPStockRows(Object.entries(defaults).map(([size, qty]) => ({ size, qty })));
    }
  };

  const handleAddSizeRow = () => {
    const clean = newSizeLabel.trim();
    if (!clean) return;
    if (pStockRows.some((r) => r.size.toLowerCase() === clean.toLowerCase())) {
      setProductFormError(`La taille « ${clean} » existe déjà.`);
      return;
    }
    const qty = Math.max(0, Number.parseInt(newSizeQty, 10) || 0);
    setPStockRows((prev) => [...prev, { size: clean, qty }]);
    setNewSizeLabel('');
    setNewSizeQty('3');
    setProductFormError('');
  };

  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const dataUrl = reader.result;
        setPImage(dataUrl);
        setPGallery((prev) => (prev.includes(dataUrl) ? prev : [dataUrl, ...prev]));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGalleryFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const dataUrl = reader.result;
        setPGallery((prev) => {
          const next = [...prev, dataUrl];
          if (next.length === 1) setPImage(dataUrl);
          return next;
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddGalleryImage = (src: string) => {
    const clean = src.trim();
    if (!clean) return;
    setPGallery((prev) => {
      const next = [...prev, clean];
      if (next.length === 1) setPImage(clean);
      return next;
    });
  };

  const handleMoveGalleryImage = (index: number, direction: -1 | 1) => {
    setPGallery((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      setPImage(copy[0]);
      return copy;
    });
  };

  const handleRemoveGalleryImage = (index: number) => {
    setPGallery((prev) => {
      const next = prev.filter((_, i) => i !== index);
      if (next.length > 0) {
        setPImage(next[0]);
      }
      return next;
    });
  };

  const handleSubmitProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = pName.trim();
    const existing = editingProductId
      ? products.find((p) => p.id === editingProductId)
      : undefined;
    const cleanSku = (
      existing?.sku ||
      pSku.trim() ||
      generateUniqueSku(pCategory)
    ).toUpperCase();
    const parsedPrice = Number.parseInt(pPrice.replace(/\s+/g, ''), 10);

    if (!cleanName) {
      setProductFormError('Renseignez le nom de l’article.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setProductFormError('Saisissez un prix net TTC valide en FCFA.');
      return;
    }
    if (pStockRows.length === 0) {
      setProductFormError('Ajoutez au moins une taille ou pointure.');
      return;
    }

    const sizes = pStockRows.map((r) => r.size);
    const stockBySize: Record<string, number> = {};
    for (const row of pStockRows) {
      stockBySize[row.size] = Math.max(0, row.qty);
    }

    const normalizedGallery = pGallery.filter((src) => src.trim().length > 0);
    const primaryImage =
      normalizedGallery[0] || pImage.trim() || STUDIO_IMAGE_PRESETS[0].src;
    const finalGallery =
      normalizedGallery.length > 0 ? normalizedGallery : [primaryImage];

    const saved: Product = {
      id: existing?.id || `art-${Date.now()}`,
      sku: cleanSku,
      name: cleanName,
      category: pCategory,
      priceFcfa: parsedPrice,
      composition: pComposition.trim() || 'Matière vérifiée LIGN.',
      fitNote: pFitNote.trim() || 'Coupe fidèle aux standards LIGN.',
      studioNote: existing?.studioNote || 'Capturé en studio · 5600K · Stock vérifié',
      image: primaryImage,
      gallery: finalGallery,
      sizes,
      stockBySize,
      outOfStockBehavior: pOutOfStockBehavior,
      eligibleTryOn3070: pEligible3070,
      has360View: pHas360,
      dropLabel: pDropLabel.trim() || 'Collection LIGN',
      angles: existing?.angles || buildDefaultAngles(cleanSku, pCategory),
    };

    onSaveProduct(saved);
    setProductModalOpen(false);
  };

  // --- COURIER MODAL HANDLERS ---
  const openCreateCourier = () => {
    const nextCodeNum = String(couriers.length + 10).padStart(2, '0');
    setEditingCourierId(null);
    setCCode(`Flotte LIGN #${nextCodeNum}`);
    setCFullName('');
    setCPhone('+225 07 ');
    setCVehicle('Moto Électrique');
    setCZone('ZONE_1');
    setCWave('VAGUE_11H00');
    setCStatus('ACTIF');
    setCCharterSigned(true);
    setCourierFormError('');
    setCourierModalOpen(true);
  };

  const openEditCourier = (courier: Courier) => {
    setEditingCourierId(courier.id);
    setCCode(courier.code);
    setCFullName(courier.fullName);
    setCPhone(courier.phone);
    setCVehicle(courier.vehicle);
    setCZone(courier.zone);
    setCWave(courier.wave);
    setCStatus(courier.status);
    setCCharterSigned(courier.charterSigned);
    setCourierFormError('');
    setCourierModalOpen(true);
  };

  const handleSubmitCourier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cFullName.trim() || !cCode.trim() || !cPhone.trim()) {
      setCourierFormError('Renseignez le nom complet, le matricule flotte et le téléphone.');
      return;
    }
    const existing = editingCourierId
      ? couriers.find((c) => c.id === editingCourierId)
      : undefined;

    const saved: Courier = {
      id: existing?.id || `cour-${Date.now()}`,
      code: cCode.trim(),
      fullName: cFullName.trim(),
      phone: cPhone.trim(),
      vehicle: cVehicle.trim() || 'Moto Électrique',
      zone: cZone,
      wave: cWave,
      status: cStatus,
      approvalStatus: existing?.approvalStatus ?? 'APPROVED',
      charterSigned: cCharterSigned,
      deliveriesCompleted: existing?.deliveriesCompleted ?? 0,
      ratingAvg: existing?.ratingAvg ?? 5.0,
      ratingCount: existing?.ratingCount ?? 0,
      offlineSmsUsageCount: existing?.offlineSmsUsageCount ?? 0,
      dailyEarningsFcfa: existing?.dailyEarningsFcfa ?? 0,
    };

    onSaveCourier(saved);
    setCourierModalOpen(false);
  };

  const handleSetCourierApproval = (courier: Courier, approvalStatus: CourierApprovalStatus) => {
    onSaveCourier({
      ...courier,
      approvalStatus,
      status:
        approvalStatus === 'SUSPENDED'
          ? 'SUSPENDU'
          : approvalStatus === 'APPROVED' && courier.status === 'SUSPENDU'
            ? 'ACTIF'
            : courier.status,
    });
  };

  const handleExportExcel = () => {
    const filename = exportLignOperationsExcel(orders, products, couriers);
    setExcelExportNotice(`Fichier téléchargé : ${filename}`);
    window.setTimeout(() => setExcelExportNotice(null), 5000);
  };

  const handleSubmitAdminSavReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSavConv) return;
    const text = adminSavReplyInput.trim();
    if (!text) return;
    onAdminReplySav(activeSavConv.orderId, text);
    setAdminSavReplyInput('');
  };

  const refreshResetRequests = async () => {
    setLoadingResets(true);
    setSecurityError('');
    try {
      const [list, accounts] = await Promise.all([
        adminFetchResetRequests(adminSession.token),
        adminFetchAccounts(adminSession.token),
      ]);
      setPendingResets(list);
      setRegisteredAccounts(accounts);
    } catch (err) {
      setSecurityError(err instanceof Error ? err.message : 'Erreur chargement sécurité.');
    } finally {
      setLoadingResets(false);
    }
  };

  useEffect(() => {
    if (adminTab === 'security') {
      void refreshResetRequests();
    }
  }, [adminTab]);

  const handleProvisionAccountFor = async (
    role: 'livreur' | 'client',
    identifier: string,
    label: string
  ) => {
    setSecurityError('');
    setProvisioning(true);
    setCopiedProvisioned(false);
    try {
      const res = await adminProvisionAccount(adminSession.token, {
        role,
        identifier,
        displayName: label,
      });
      setProvisionedResult(res);
      void refreshResetRequests();
    } catch (err) {
      setSecurityError(err instanceof Error ? err.message : 'Échec de création de l’accès.');
    } finally {
      setProvisioning(false);
    }
  };

  const handleDownloadRecoveryKeyTxt = (recoveryKey: string, label: string) => {
    const content = [
      'LIGN ABIDJAN — FICHE CLÉ DE RÉCUPÉRATION ADMIN',
      '==============================================',
      `Compte : ${label}`,
      `Clé de récupération unique : ${recoveryKey}`,
      '',
      'Conservez ce fichier en lieu sûr.',
      'Cette clé permet de réinitialiser votre mot de passe Admin depuis /admin -> Mot de passe oublié.',
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lign-admin-cle-recuperation.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleIssueResetCodeFor = async (
    role: 'livreur' | 'client',
    identifier: string,
    label: string
  ) => {
    setSecurityError('');
    try {
      const res = await adminIssueResetCode(adminSession.token, {
        role,
        identifier,
        displayName: label,
      });
      setIssuedCodesByTarget((prev) => ({
        ...prev,
        [`${role}:${identifier}`]: {
          code: res.resetCode,
          expiresInMinutes: res.expiresInMinutes,
          label,
        },
      }));
      if (adminTab === 'security') {
        void refreshResetRequests();
      }
    } catch (err) {
      setSecurityError(err instanceof Error ? err.message : 'Échec génération code.');
    }
  };

  const handleAdminChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdChangeErr('');
    setPwdChangeMsg('');
    setPwdChangeNewKey('');
    if (newPwdInput.length < 8) {
      setPwdChangeErr('Le nouveau mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (newPwdInput !== confirmPwdInput) {
      setPwdChangeErr('Les deux mots de passe ne correspondent pas.');
      return;
    }
    setPwdChanging(true);
    try {
      const res = await changeOwnPassword(adminSession.token, {
        currentPassword: currentPwdInput,
        newPassword: newPwdInput,
      });
      setPwdChangeMsg(res.message);
      setPwdChangeNewKey(res.recoveryKey || '');
      setCurrentPwdInput('');
      setNewPwdInput('');
      setConfirmPwdInput('');
    } catch (err) {
      setPwdChangeErr(err instanceof Error ? err.message : 'Impossible de modifier le mot de passe.');
    } finally {
      setPwdChanging(false);
    }
  };

  const getZoneShortLabel = (zoneId: DeliveryZoneId) => {
    const found = DELIVERY_ZONES.find((z) => z.id === zoneId);
    return found ? found.label : zoneId;
  };

  const statusTone = (status: CourierStatus) => {
    switch (status) {
      case 'ACTIF':
        return 'text-[#15803D] border-[#15803D]/40';
      case 'EN_TOURNÉE':
        return 'text-[#14213D] border-[#14213D]';
      case 'PAUSE':
        return 'text-[#B45309] border-[#B45309]/40';
      case 'SUSPENDU':
        return 'text-[#DC2626] border-[#DC2626]/40';
    }
  };

  return (
    <div className="papier-mache-bg min-h-full text-[#14213D]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8">
        {/* One-time Recovery Key Banner shown immediately after initial Admin setup */}
        {initialRecoveryKey && (
          <div className="rounded-[20px] ios-surface-card border border-[#14213D]/25 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="font-mono-tabular text-[11px] font-bold uppercase text-[#14213D] inline-flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5" strokeWidth={1.75} />
                Clé de récupération Admin
              </p>
              <p className="text-xs text-[#3A4966]">
                Conservez cette clé en lieu sûr pour réinitialiser votre mot de passe Admin en cas
                d’oubli :{' '}
                <code className="font-mono-tabular font-extrabold text-[#14213D] px-2 py-0.5 rounded-[8px] papier-mache-card border border-[#14213D]/20">
                  {initialRecoveryKey}
                </code>
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(initialRecoveryKey);
                    setCopiedInitKey(true);
                    window.setTimeout(() => setCopiedInitKey(false), 2500);
                  } catch {
                    // ignore clipboard failure
                  }
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#14213D] text-[#F5F1E8] text-xs font-semibold rounded-[10px]"
              >
                {copiedInitKey ? (
                  <>
                    <Check className="w-3.5 h-3.5" strokeWidth={2} />
                    Copié
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                    Copier
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() =>
                  handleDownloadRecoveryKeyTxt(initialRecoveryKey, adminSession.displayName)
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#14213D]/25 text-[#14213D] hover:bg-[#14213D] hover:text-[#F5F1E8] text-xs font-semibold rounded-[10px] lign-transition"
              >
                <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
                Télécharger (.txt)
              </button>
              <button
                type="button"
                onClick={() => onDismissRecoveryKey?.()}
                className="px-3 py-1.5 border border-[#14213D]/20 text-xs font-semibold text-[#14213D] rounded-[10px]"
              >
                J’ai noté la clé
              </button>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#14213D]/12">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono-tabular text-[11px] font-bold uppercase text-[#3A4966]">
                LIGN · Connecté ({adminSession.displayName})
              </p>
              <h1 className="lign-text-h1 font-extrabold text-[#14213D] mt-1">Admin</h1>
            </div>
            <button
              type="button"
              onClick={onLogoutAdmin}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#14213D]/20 papier-mache-surface text-[#3A4966] hover:border-[#14213D] hover:text-[#14213D] text-xs font-semibold rounded-[11px] lign-transition"
            >
              <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} />
              Déconnexion
            </button>
          </div>

          <div className="ios-segmented-tray flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full">
            <button
              type="button"
              onClick={() => setAdminTab('articles')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold lign-transition whitespace-nowrap shrink-0 ${
                adminTab === 'articles' ? 'ios-segmented-active' : 'ios-segmented-idle'
              }`}
            >
              <Package className="w-3.5 h-3.5" strokeWidth={1.5} />
              Articles ({products.length})
            </button>
            <button
              type="button"
              onClick={() => setAdminTab('mannequin')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold lign-transition whitespace-nowrap shrink-0 ${
                adminTab === 'mannequin' ? 'ios-segmented-active' : 'ios-segmented-idle'
              }`}
            >
              <Shirt className="w-3.5 h-3.5" strokeWidth={1.5} />
              Mannequin
            </button>
            <button
              type="button"
              onClick={() => setAdminTab('banners')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold lign-transition whitespace-nowrap shrink-0 ${
                adminTab === 'banners' ? 'ios-segmented-active' : 'ios-segmented-idle'
              }`}
            >
              <Layers className="w-3.5 h-3.5" strokeWidth={1.5} />
              Bannières ({heroBanners.items.filter((b) => b.active).length})
            </button>
            <button
              type="button"
              onClick={() => setAdminTab('livreurs')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold lign-transition whitespace-nowrap shrink-0 ${
                adminTab === 'livreurs' ? 'ios-segmented-active' : 'ios-segmented-idle'
              }`}
            >
              <Users className="w-3.5 h-3.5" strokeWidth={1.5} />
              Livreurs ({couriers.length})
            </button>
            <button
              type="button"
              onClick={() => setAdminTab('orders')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold lign-transition whitespace-nowrap shrink-0 ${
                adminTab === 'orders' ? 'ios-segmented-active' : 'ios-segmented-idle'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" strokeWidth={1.5} />
              Commandes ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => setAdminTab('sav')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold lign-transition whitespace-nowrap shrink-0 ${
                adminTab === 'sav' ? 'ios-segmented-active' : 'ios-segmented-idle'
              }`}
            >
              <Bot className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>SAV & IA ({savList.length})</span>
              {escalatedSavCount > 0 && (
                <span className="font-mono-tabular text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#DC2626] text-white">
                  {escalatedSavCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setAdminTab('security')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold lign-transition whitespace-nowrap shrink-0 ${
                adminTab === 'security' ? 'ios-segmented-active' : 'ios-segmented-idle'
              }`}
            >
              <Lock className="w-3.5 h-3.5" strokeWidth={1.5} />
              Sécurité
            </button>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          <div className="rounded-[20px] ios-surface-card p-4 sm:p-5">
            <p className="text-[11px] text-[#3A4966]">Encaissé Électronique</p>
            <p className="font-mono-tabular text-base sm:text-lg font-bold text-[#15803D] mt-1">
              {formatFCFA(kpis.totalPaid)}
            </p>
          </div>
          <div className="rounded-[20px] ios-surface-card p-4 sm:p-5">
            <p className="text-[11px] text-[#3A4966]">Soldes 30/70 en attente</p>
            <p className="font-mono-tabular text-base sm:text-lg font-bold text-[#B45309] mt-1">
              {formatFCFA(kpis.totalPending)}
            </p>
          </div>
          <div className="rounded-[20px] ios-surface-card p-4 sm:p-5">
            <p className="text-[11px] text-[#3A4966]">Catalogue &amp; Stock</p>
            <p className="font-mono-tabular text-base sm:text-lg font-bold text-[#14213D] mt-1">
              {products.length} réf. · {kpis.totalStockUnits} u.
            </p>
          </div>
          <div className="rounded-[20px] ios-surface-card p-4 sm:p-5">
            <p className="text-[11px] text-[#3A4966]">Flotte Livreurs Actifs</p>
            <p className="font-mono-tabular text-base sm:text-lg font-bold text-[#14213D] mt-1">
              {kpis.activeCouriers} / {couriers.length}
            </p>
          </div>
        </div>

        {/* ============================================================
            TAB 1: GESTION COMPLÈTE DES ARTICLES & STOCKS
            ============================================================ */}
        {adminTab === 'articles' && (
          <div className="space-y-5">
            {/* Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
                <div className="relative flex-1 max-w-md">
                  <Search
                    className="w-4 h-4 text-[#3A4966] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    strokeWidth={1.5}
                  />
                  <input
                    type="text"
                    value={articleQuery}
                    onChange={(e) => setArticleQuery(e.target.value)}
                    placeholder="Rechercher par nom, SKU, catégorie…"
                    className="w-full pl-9 pr-3 py-2.5 border border-[#14213D]/18 papier-mache-surface text-xs rounded-[13px] focus:outline-none focus:border-[#14213D] focus:ring-2 focus:ring-[#14213D]/10"
                  />
                </div>

                <div className="ios-segmented-tray flex items-center gap-1 overflow-x-auto no-scrollbar">
                  {(['Tout', ...PRODUCT_CATEGORIES] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setArticleCategoryFilter(cat)}
                      className={`px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 lign-transition ${
                        articleCategoryFilter === cat
                          ? 'ios-segmented-active'
                          : 'ios-segmented-idle'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={openCreateProduct}
                className="inline-flex items-center justify-center gap-2 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] px-4 py-2.5 text-xs font-semibold rounded-[12px] shadow-[0_6px_16px_rgba(20,33,61,0.16)] lign-transition whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" strokeWidth={1.75} />
                Nouvel article
              </button>
            </div>

            {/* Product Management Grid */}
            {filteredProducts.length === 0 ? (
              <div className="rounded-[22px] ios-surface-card p-8 text-center text-xs text-[#3A4966]">
                Aucun article trouvé pour ce filtre.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                {filteredProducts.map((product) => {
                  const total = Object.values(product.stockBySize).reduce((a, b) => a + b, 0);
                  const isDeleting = confirmDeleteProductId === product.id;

                  return (
                    <div
                      key={product.id}
                      className="rounded-[22px] ios-surface-card overflow-hidden flex flex-col justify-between"
                    >
                      <div className="p-4 sm:p-5 space-y-4">
                        {/* Top Info + Thumbnail */}
                        <div className="flex items-start gap-3.5">
                          <img
                            src={product.image}
                            alt={product.name}
                            referrerPolicy="no-referrer"
                            className="w-16 h-20 rounded-[13px] object-cover papier-mache-card border border-[#14213D]/10 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono-tabular text-[11px] text-[#3A4966] truncate">
                                {product.sku}
                              </span>
                              <span
                                className={`font-mono-tabular text-[11px] font-bold shrink-0 ${
                                  total > 0 ? 'text-[#15803D]' : 'text-[#DC2626]'
                                }`}
                              >
                                {total} u.
                              </span>
                            </div>
                            <h3 className="text-sm font-bold text-[#14213D] mt-0.5 leading-snug">
                              {product.name}
                            </h3>
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-[11px] text-[#3A4966]">
                              <span>{product.category}</span>
                              {product.eligibleTryOn3070 && (
                                <span className="text-[#B45309] font-semibold">· Essai 30/70</span>
                              )}
                              {(product.gallery?.length ?? 1) > 1 && (
                                <span className="font-mono-tabular text-[#14213D]">
                                  · {product.gallery?.length} photos
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                              <span className="font-mono-tabular text-sm font-bold text-[#14213D]">
                                {formatFCFA(product.priceFcfa)}
                              </span>
                              {product.outOfStockBehavior === 'HIDE_FROM_STORE' ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#3A4966]">
                                  <EyeOff className="w-2.5 h-2.5" strokeWidth={1.5} />
                                  Masqué si rupture
                                </span>
                              ) : (
                                <span className="inline-flex items-center text-[10px] text-[#3A4966]">
                                  · Affiché si rupture
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Interactive Stock Controls per Size */}
                        <div className="pt-3 border-t border-[#14213D]/10 space-y-2">
                          <p className="text-[11px] font-semibold text-[#3A4966]">
                            Stock rapide par taille
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {product.sizes.map((sz) => {
                              const qty = product.stockBySize[sz] ?? 0;
                              return (
                                <div
                                  key={sz}
                                  className="inline-flex items-center rounded-[10px] overflow-hidden border border-[#14213D]/15 papier-mache-card text-[11px] font-mono-tabular"
                                >
                                  <button
                                    type="button"
                                    aria-label={`Retirer 1 stock taille ${sz}`}
                                    onClick={() => onAdjustProductStock(product.id, sz, -1)}
                                    disabled={qty <= 0}
                                    className="px-2 py-1 hover:bg-[#14213D] hover:text-[#F5F1E8] disabled:opacity-35"
                                  >
                                    <Minus className="w-3 h-3" strokeWidth={1.75} />
                                  </button>
                                  <span className="px-2 py-1 text-[#14213D]">
                                    {sz}: <strong>{qty}</strong>
                                  </span>
                                  <button
                                    type="button"
                                    aria-label={`Ajouter 1 stock taille ${sz}`}
                                    onClick={() => onAdjustProductStock(product.id, sz, 1)}
                                    className="px-2 py-1 hover:bg-[#14213D] hover:text-[#F5F1E8]"
                                  >
                                    <Plus className="w-3 h-3" strokeWidth={1.75} />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      {/* Card Footer Actions */}
                      <div className="px-4 sm:px-5 py-3 border-t border-[#14213D]/10 papier-mache-card/60 flex items-center justify-between gap-2">
                        {isDeleting ? (
                          <div className="flex items-center justify-between gap-2 w-full text-xs">
                            <span className="font-semibold text-[#DC2626]">Supprimer ?</span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteProductId(null)}
                                className="px-3 py-1.5 border border-[#14213D]/20 papier-mache-surface text-[#14213D] font-semibold rounded-[10px]"
                              >
                                Annuler
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteProduct(product.id);
                                  setConfirmDeleteProductId(null);
                                }}
                                className="px-3 py-1.5 bg-[#DC2626] text-white font-semibold rounded-[10px]"
                              >
                                Confirmer
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditProduct(product)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 border border-[#14213D]/25 text-[#14213D] hover:bg-[#14213D] hover:text-[#F5F1E8] text-xs font-semibold rounded-[10px] lign-transition"
                            >
                              <Edit3 className="w-3.5 h-3.5" strokeWidth={1.5} />
                              Modifier
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteProductId(product.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#3A4966] hover:text-[#DC2626] rounded-[10px] lign-transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                              Supprimer
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            TAB 2: GESTION COMPLÈTE DES LIVREURS (FLOTTE ZERO-TOUCH)
            ============================================================ */}
        {adminTab === 'livreurs' && (
          <div className="space-y-5">
            {/* Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
                <div className="relative flex-1 max-w-md">
                  <Search
                    className="w-4 h-4 text-[#3A4966] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    strokeWidth={1.5}
                  />
                  <input
                    type="text"
                    value={courierQuery}
                    onChange={(e) => setCourierQuery(e.target.value)}
                    placeholder="Rechercher par nom, matricule, téléphone…"
                    className="w-full pl-9 pr-3 py-2.5 border border-[#14213D]/18 papier-mache-surface text-xs rounded-[13px] focus:outline-none focus:border-[#14213D] focus:ring-2 focus:ring-[#14213D]/10"
                  />
                </div>

                <div className="ios-segmented-tray flex items-center gap-1 overflow-x-auto no-scrollbar">
                  {(['TOUS', ...COURIER_STATUSES] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setCourierStatusFilter(st)}
                      className={`px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 lign-transition ${
                        courierStatusFilter === st ? 'ios-segmented-active' : 'ios-segmented-idle'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={openCreateCourier}
                className="inline-flex items-center justify-center gap-2 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] px-4 py-2.5 text-xs font-semibold rounded-[12px] shadow-[0_6px_16px_rgba(20,33,61,0.16)] lign-transition whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" strokeWidth={1.75} />
                Nouveau livreur
              </button>
            </div>

            {/* Drivers Grid */}
            {filteredCouriers.length === 0 ? (
              <div className="rounded-[22px] ios-surface-card p-8 text-center text-xs text-[#3A4966]">
                Aucun livreur trouvé pour ce filtre.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                {filteredCouriers.map((courier) => {
                  const assignedOrdersCount = orders.filter(
                    (o) =>
                      (o.courierId === courier.id || o.courierName === courier.fullName) &&
                      o.status !== 'DELIVERED_OTP' &&
                      o.status !== 'REFUSED_AFTER_TRYON' &&
                      o.status !== 'FAILED_ABSENT'
                  ).length;
                  const isDeleting = confirmDeleteCourierId === courier.id;

                  return (
                    <div
                      key={courier.id}
                      className="rounded-[22px] ios-surface-card overflow-hidden flex flex-col justify-between"
                    >
                      <div className="p-4 sm:p-5 space-y-3.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-mono-tabular text-[11px] font-bold text-[#3A4966]">
                              {courier.code}
                            </p>
                            <h3 className="text-base font-bold text-[#14213D] mt-0.5">
                              {courier.fullName}
                            </h3>
                            <p className="font-mono-tabular text-xs text-[#3A4966] mt-0.5">
                              {courier.phone}
                            </p>
                          </div>

                          <select
                            value={courier.status}
                            aria-label={`Statut de ${courier.fullName}`}
                            onChange={(e) =>
                              onSaveCourier({
                                ...courier,
                                status: e.target.value as CourierStatus,
                              })
                            }
                            className={`px-2.5 py-1 text-[11px] font-mono-tabular font-bold border papier-mache-bg rounded-[10px] ${statusTone(
                              courier.status
                            )}`}
                          >
                            {COURIER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-[#14213D]/10 text-xs">
                          <div>
                            <span className="block text-[10px] text-[#3A4966]">Véhicule</span>
                            <span className="font-semibold text-[#14213D]">{courier.vehicle}</span>
                          </div>
                          <div>
                            <span className="block text-[10px] text-[#3A4966]">Vague</span>
                            <span className="font-mono-tabular font-semibold text-[#14213D]">
                              {courier.wave === 'VAGUE_11H00' ? '11h00 GMT' : '15h30 GMT'}
                            </span>
                          </div>
                          <div className="col-span-2">
                            <span className="block text-[10px] text-[#3A4966]">Zone assignée</span>
                            <span className="font-medium text-[#14213D]">
                              {getZoneShortLabel(courier.zone)}
                            </span>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-[#14213D]/10 space-y-2.5 text-[11px]">
                          {/* Approval status + 5-star rating + Offline SMS audit */}
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center gap-1 font-mono-tabular text-[10px] font-bold ${
                                (courier.approvalStatus ?? 'APPROVED') === 'APPROVED'
                                  ? 'text-[#15803D]'
                                  : (courier.approvalStatus ?? 'APPROVED') === 'PENDING'
                                    ? 'text-[#B45309]'
                                    : 'text-[#DC2626]'
                              }`}
                            >
                              {(courier.approvalStatus ?? 'APPROVED') === 'APPROVED'
                                ? 'COMPTE APPROUVÉ'
                                : (courier.approvalStatus ?? 'APPROVED') === 'PENDING'
                                  ? 'EN ATTENTE VALIDATION'
                                  : 'COMPTE SUSPENDU'}
                            </span>

                            <div className="flex items-center gap-2 font-mono-tabular">
                              <span
                                className={`inline-flex items-center gap-1 font-bold ${
                                  (courier.ratingAvg ?? 5) < 4.2
                                    ? 'text-[#DC2626]'
                                    : 'text-[#14213D]'
                                }`}
                                title="Note moyenne 5★ attribuée par les clients"
                              >
                                <Star className="w-3 h-3 fill-current" strokeWidth={1.5} />
                                {(courier.ratingAvg ?? 5).toFixed(1)}/5
                                <span className="font-normal text-[#3A4966]">
                                  ({courier.ratingCount ?? 0})
                                </span>
                              </span>
                              {(courier.ratingAvg ?? 5) < 4.2 && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#DC2626] text-white text-[9px] font-bold">
                                  <AlertTriangle className="w-2.5 h-2.5" strokeWidth={2} />
                                  ALERTE &lt;4.2
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Quick Approve / Suspend controls */}
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              {(courier.approvalStatus ?? 'APPROVED') !== 'APPROVED' && (
                                <button
                                  type="button"
                                  onClick={() => handleSetCourierApproval(courier, 'APPROVED')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#15803D] text-white font-semibold rounded-[9px] text-[11px]"
                                >
                                  <UserCheck className="w-3 h-3" strokeWidth={1.75} />
                                  Approuver
                                </button>
                              )}
                              {(courier.approvalStatus ?? 'APPROVED') !== 'SUSPENDED' && (
                                <button
                                  type="button"
                                  onClick={() => handleSetCourierApproval(courier, 'SUSPENDED')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#DC2626]/40 text-[#DC2626] hover:bg-[#DC2626] hover:text-white font-semibold rounded-[9px] text-[11px] lign-transition"
                                >
                                  <XCircle className="w-3 h-3" strokeWidth={1.75} />
                                  Suspendre
                                </button>
                              )}
                            </div>
                            <span
                              className={`font-mono-tabular text-[10px] ${
                                (courier.offlineSmsUsageCount ?? 0) >= 3
                                  ? 'text-[#DC2626] font-bold'
                                  : 'text-[#3A4966]'
                              }`}
                            >
                              SMS hors-ligne : {courier.offlineSmsUsageCount ?? 0}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#14213D]/10">
                            <span className="font-mono-tabular text-[#3A4966]">
                              Courses actives : <strong className="text-[#14213D]">{assignedOrdersCount}</strong> ·
                              Total OTP : <strong className="text-[#14213D]">{courier.deliveriesCompleted}</strong>
                            </span>

                            <button
                              type="button"
                              onClick={() =>
                                onSaveCourier({ ...courier, charterSigned: !courier.charterSigned })
                              }
                              className={`inline-flex items-center gap-1 font-semibold rounded-[8px] ${
                                courier.charterSigned ? 'text-[#15803D]' : 'text-[#B45309]'
                              }`}
                            >
                              <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.5} />
                              {courier.charterSigned ? 'Charte signée' : 'Charte en attente'}
                            </button>
                          </div>

                          {/* One-click Password Reset Code for Courier */}
                          <div className="pt-2 border-t border-[#14213D]/10 flex flex-wrap items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                void handleIssueResetCodeFor(
                                  'livreur',
                                  courier.id,
                                  `${courier.fullName} (${courier.code})`
                                )
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#14213D]/25 text-[#14213D] hover:bg-[#14213D] hover:text-[#F5F1E8] text-[10px] font-semibold rounded-[9px] lign-transition"
                            >
                              <KeyRound className="w-3 h-3" strokeWidth={1.5} />
                              Code réinit. MDP
                            </button>
                            {issuedCodesByTarget[`livreur:${courier.id}`] && (
                              <span className="font-mono-tabular text-[11px] font-extrabold text-[#14213D] px-2.5 py-0.5 rounded-[8px] border border-[#14213D]/25 papier-mache-card">
                                Code : {issuedCodesByTarget[`livreur:${courier.id}`].code} (15m)
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Card Footer Actions */}
                      <div className="px-4 sm:px-5 py-3 border-t border-[#14213D]/10 papier-mache-card/60 flex items-center justify-between gap-2">
                        {isDeleting ? (
                          <div className="flex items-center justify-between gap-2 w-full text-xs">
                            <span className="font-semibold text-[#DC2626]">Retirer ce livreur ?</span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteCourierId(null)}
                                className="px-3 py-1.5 border border-[#14213D]/20 papier-mache-surface text-[#14213D] font-semibold rounded-[10px]"
                              >
                                Annuler
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteCourier(courier.id);
                                  setConfirmDeleteCourierId(null);
                                }}
                                className="px-3 py-1.5 bg-[#DC2626] text-white font-semibold rounded-[10px]"
                              >
                                Confirmer
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditCourier(courier)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 border border-[#14213D]/25 text-[#14213D] hover:bg-[#14213D] hover:text-[#F5F1E8] text-xs font-semibold rounded-[10px] lign-transition"
                            >
                              <Edit3 className="w-3.5 h-3.5" strokeWidth={1.5} />
                              Modifier
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCourierId(courier.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#3A4966] hover:text-[#DC2626] rounded-[10px] lign-transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                              Supprimer
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            TAB 3: REGISTRE DES COMMANDES & AFFECTATION LIVREUR
            ============================================================ */}
        {adminTab === 'orders' && (
          <div className="space-y-5">
            {/* Wave x Zone Logistics Matrix */}
            <div className="rounded-[22px] ios-surface-card p-4 sm:p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="font-mono-tabular text-[11px] font-bold uppercase text-[#3A4966]">
                    Matrice Logistique Abidjan · Colis en cours
                  </p>
                  <p className="text-xs text-[#3A4966]">
                    Charge active par Vague de départ et Zone géographique.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportExcel}
                    className="inline-flex items-center gap-2 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] px-4 py-2 text-xs font-semibold rounded-[12px] shadow-[0_6px_16px_rgba(20,33,61,0.16)] lign-transition"
                  >
                    <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Exporter Excel (.xlsx)
                  </button>
                </div>
              </div>

              {excelExportNotice && (
                <p className="text-xs font-semibold text-[#15803D] font-mono-tabular">
                  ✓ {excelExportNotice}
                </p>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {waveZoneMatrix.map((row) => (
                  <div
                    key={row.wave}
                    className="rounded-[16px] border border-[#14213D]/12 papier-mache-card p-3.5 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-tabular font-bold text-[#14213D]">
                        {row.wave === 'VAGUE_11H00' ? 'VAGUE 11h00 GMT' : 'VAGUE 15h30 GMT'}
                      </span>
                      <span className="font-mono-tabular text-[11px] font-bold text-[#14213D]">
                        {row.total} colis actif(s)
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 font-mono-tabular text-[11px]">
                      {(['ZONE_1', 'ZONE_2', 'ZONE_3', 'ZONE_4'] as DeliveryZoneId[]).map(
                        (z, idx) => (
                          <div
                            key={z}
                            className="rounded-[10px] border border-[#14213D]/10 papier-mache-surface px-2 py-1.5 text-center"
                          >
                            <span className="block text-[9px] text-[#3A4966]">Z{idx + 1}</span>
                            <span className="font-bold text-[#14213D]">{row.byZone[z]}</span>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[22px] ios-surface-card overflow-hidden">
            <div className="px-4 sm:px-6 py-4 border-b border-[#14213D]/10">
              <h2 className="lign-text-h2 font-bold text-[#14213D]">
                Registre Central des Commandes & Dispatch
              </h2>
              <p className="text-xs text-[#3A4966] mt-0.5">
                Affectez chaque commande à un livreur de la flotte et suivez les encaissements Wave
                / Mobile Money.
              </p>
            </div>

            {/* Mobile Stacked Cards */}
            <div className="md:hidden divide-y divide-[#14213D]/10">
              {orders.map((order) => (
                <div key={order.id} className="p-4 space-y-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular font-bold text-[#14213D]">#{order.id}</span>
                    <span className="font-mono-tabular text-[11px] text-[#3A4966]">
                      {order.status}
                    </span>
                  </div>
                  <div>
                    <p className="font-semibold text-[#14213D]">{order.customerName}</p>
                    <p className="font-mono-tabular text-[11px] text-[#3A4966]">
                      {order.whatsapp} · {order.commune}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#14213D]/10">
                    <div>
                      <span className="block text-[10px] text-[#3A4966]">Encaissé</span>
                      <span className="font-mono-tabular font-bold text-[#15803D]">
                        {formatFCFA(order.amountPaidFcfa)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-[#3A4966]">Solde dû</span>
                      <span className="font-mono-tabular font-bold text-[#B45309]">
                        {formatFCFA(order.amountDueFcfa)}
                      </span>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-[#14213D]/10">
                    <label className="block text-[10px] text-[#3A4966] mb-1">
                      Livreur affecté
                    </label>
                    <select
                      value={
                        order.courierId ||
                        couriers.find((c) => c.fullName === order.courierName)?.id ||
                        ''
                      }
                      onChange={(e) => onAssignOrderCourier(order.id, e.target.value)}
                      className="w-full px-3 py-2 border border-[#14213D]/18 papier-mache-bg text-xs font-medium rounded-[10px]"
                    >
                      {couriers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.code} — {c.fullName} ({c.status})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="papier-mache-card border-b border-[#14213D]/10 text-[#3A4966]">
                    <th className="py-3 px-4 font-semibold">Commande</th>
                    <th className="py-3 px-4 font-semibold">Client & WhatsApp</th>
                    <th className="py-3 px-4 font-semibold">Zone / Vague</th>
                    <th className="py-3 px-4 font-semibold">Livreur affecté</th>
                    <th className="py-3 px-4 font-semibold">Encaissé</th>
                    <th className="py-3 px-4 font-semibold">Solde Dû</th>
                    <th className="py-3 px-4 font-semibold">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#14213D]/10">
                  {orders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#D2C5AF]/35 lign-transition">
                      <td className="py-3.5 px-4 font-mono-tabular font-bold">#{order.id}</td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-[#14213D]">{order.customerName}</p>
                        <p className="font-mono-tabular text-[11px] text-[#3A4966]">
                          {order.whatsapp}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p>{order.commune}</p>
                        <p className="font-mono-tabular text-[11px] text-[#3A4966]">
                          {order.wave === 'VAGUE_11H00' ? '11h00 GMT' : '15h30 GMT'}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          value={
                            order.courierId ||
                            couriers.find((c) => c.fullName === order.courierName)?.id ||
                            ''
                          }
                          aria-label={`Affecter un livreur à la commande ${order.id}`}
                          onChange={(e) => onAssignOrderCourier(order.id, e.target.value)}
                          className="px-2.5 py-1.5 border border-[#14213D]/18 papier-mache-bg text-xs font-medium rounded-[10px] max-w-[220px]"
                        >
                          {couriers.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.code} · {c.fullName}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 px-4 font-mono-tabular font-semibold text-[#15803D]">
                        {formatFCFA(order.amountPaidFcfa)}
                      </td>
                      <td className="py-3.5 px-4 font-mono-tabular font-semibold text-[#B45309]">
                        {formatFCFA(order.amountDueFcfa)}
                      </td>
                      <td className="py-3.5 px-4 font-mono-tabular">{order.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </div>
          </div>
        )}

        {/* ============================================================
            TAB 5: CONSOLE SAV & IA SPLIT-SCREEN (REPRISE HUMAINE)
            ============================================================ */}
        {adminTab === 'sav' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* LEFT 4 COLS: CONVERSATIONS QUEUE */}
            <div className="lg:col-span-4 rounded-[22px] ios-surface-card overflow-hidden flex flex-col">
              <div className="px-4 py-3.5 border-b border-[#14213D]/10 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-[#14213D]">
                    File SAV & Escalades IA
                  </h2>
                  <p className="text-[11px] text-[#3A4966]">
                    Synchronisé en direct avec le portail Client & Livreur.
                  </p>
                </div>
                {escalatedSavCount > 0 && (
                  <span className="font-mono-tabular text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#DC2626] text-white">
                    {escalatedSavCount} escalade(s)
                  </span>
                )}
              </div>

              {savList.length === 0 ? (
                <div className="p-6 text-xs text-[#3A4966] text-center">
                  Aucune conversation SAV active pour le moment.
                </div>
              ) : (
                <div className="divide-y divide-[#14213D]/10 max-h-[600px] overflow-y-auto">
                  {savList.map((conv) => {
                    const isSelected = activeSavConv?.orderId === conv.orderId;
                    const isEscalated = conv.needsHumanEscalation && conv.status !== 'RESOLVED';
                    return (
                      <button
                        key={conv.orderId}
                        type="button"
                        onClick={() => setSelectedSavOrderId(conv.orderId)}
                        className={`w-full text-left p-4 space-y-1.5 lign-transition ${
                          isSelected
                            ? 'bg-[#14213D] text-[#F5F1E8]'
                            : 'hover:bg-[#D2C5AF]/45 text-[#14213D]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-tabular text-xs font-bold">
                            #{conv.orderId}
                          </span>
                          <span
                            className={`font-mono-tabular text-[10px] font-bold ${
                              conv.status === 'RESOLVED'
                                ? isSelected
                                  ? 'text-white/90'
                                  : 'text-[#15803D]'
                                : isEscalated
                                  ? 'px-2 py-0.5 rounded-full bg-[#DC2626] text-white'
                                  : isSelected
                                    ? 'text-white/90'
                                    : 'text-[#3A4966]'
                            }`}
                          >
                            {conv.status === 'RESOLVED'
                              ? 'Résolu'
                              : isEscalated
                                ? 'Escalade Humaine'
                                : 'Géré par IA'}
                          </span>
                        </div>
                        <p className="text-xs font-semibold truncate">{conv.customerName}</p>
                        <p
                          className={`text-[11px] line-clamp-2 ${
                            isSelected ? 'text-[#E7DFD1]' : 'text-[#3A4966]'
                          }`}
                        >
                          {conv.aiSummary ||
                            conv.messages[conv.messages.length - 1]?.text ||
                            'Dossier ouvert'}
                        </p>
                        <p
                          className={`font-mono-tabular text-[10px] ${
                            isSelected ? 'text-[#BEB099]' : 'text-[#3A4966]'
                          }`}
                        >
                          {conv.whatsapp} · MAJ {conv.updatedAt}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* RIGHT 8 COLS: ACTIVE THREAD + AI SUMMARY + HUMAN TAKEOVER */}
            <div className="lg:col-span-8 rounded-[22px] ios-surface-card overflow-hidden flex flex-col min-h-[540px]">
              {!activeSavConv ? (
                <div className="flex-1 flex items-center justify-center p-8 text-xs text-[#3A4966]">
                  Sélectionnez une conversation SAV à gauche pour inspecter l’échange IA et
                  reprendre la main.
                </div>
              ) : (
                <>
                  {/* Thread Header */}
                  <div className="p-4 sm:p-5 border-b border-[#14213D]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-[#14213D]">
                          Commande #{activeSavConv.orderId} · {activeSavConv.customerName}
                        </h3>
                        <span className="font-mono-tabular text-[11px] text-[#3A4966]">
                          {activeSavConv.whatsapp}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#3A4966] mt-0.5">
                        {activeSavConv.messages.length} message(s) ·{' '}
                        {activeSavConv.status === 'RESOLVED'
                          ? 'Dossier clôturé'
                          : activeSavConv.needsHumanEscalation
                            ? 'Escalade humaine demandée — réponse Admin prioritaire'
                            : 'Suivi automatique par l’Assistant SAV IA'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onAdminApproveCreditPlus10(activeSavConv.orderId)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 border border-[#14213D]/25 text-[#14213D] hover:bg-[#14213D] hover:text-[#F5F1E8] text-xs font-semibold rounded-[11px] lign-transition"
                      >
                        <Sparkles className="w-3.5 h-3.5" strokeWidth={1.5} />
                        Créditer Avoir +10 %
                      </button>
                      {activeSavConv.status !== 'RESOLVED' && (
                        <button
                          type="button"
                          onClick={() => onAdminResolveSav(activeSavConv.orderId)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#15803D] text-white text-xs font-semibold rounded-[11px]"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                          Marquer Résolu
                        </button>
                      )}
                    </div>
                  </div>

                  {/* AI Executive Summary Box */}
                  <div className="px-4 sm:px-5 py-3 border-b border-[#14213D]/10 papier-mache-card flex items-start gap-2.5 text-xs">
                    <Bot className="w-4 h-4 text-[#14213D] shrink-0 mt-0.5" strokeWidth={1.75} />
                    <div>
                      <p className="font-mono-tabular text-[10px] font-bold uppercase text-[#3A4966]">
                        Synthèse IA en temps réel
                      </p>
                      <p className="text-[#14213D] mt-0.5 leading-relaxed">
                        {activeSavConv.aiSummary ||
                          'En attente d’analyse IA sur le prochain message client.'}
                      </p>
                    </div>
                  </div>

                  {/* Messages Feed (iMessage Bubbles) */}
                  <div className="flex-1 p-4 sm:p-5 space-y-3 overflow-y-auto max-h-[380px]">
                    {activeSavConv.messages.map((msg) => {
                      const isAdmin = msg.sender === 'ADMIN';
                      const isAi = msg.sender === 'AI';
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${
                            isAdmin ? 'items-end' : 'items-start'
                          }`}
                        >
                          <div
                            className={`max-w-[85%] px-4 py-2.5 border text-xs leading-relaxed shadow-[0_2px_8px_rgba(20,33,61,0.06)] ${
                              isAdmin
                                ? 'bg-[#14213D] text-[#F5F1E8] border-[#14213D] rounded-[18px] rounded-br-[6px]'
                                : isAi
                                  ? 'papier-mache-card text-[#14213D] border-[#14213D]/14 rounded-[18px] rounded-bl-[6px]'
                                  : 'papier-mache-bg text-[#14213D] border-[#14213D]/12 rounded-[18px] rounded-bl-[6px]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-3 mb-1">
                              <span
                                className={`font-mono-tabular text-[10px] font-bold uppercase ${
                                  isAdmin
                                    ? 'text-[#E7DFD1]'
                                    : isAi
                                      ? 'text-[#14213D]'
                                      : 'text-[#3A4966]'
                                }`}
                              >
                                {isAdmin
                                  ? 'Admin LIGN (Humain)'
                                  : isAi
                                    ? 'Assistant SAV IA'
                                    : activeSavConv.customerName}
                              </span>
                              <span
                                className={`font-mono-tabular text-[10px] ${
                                  isAdmin ? 'text-[#BEB099]' : 'text-[#3A4966]'
                                }`}
                              >
                                {msg.timestamp}
                              </span>
                            </div>
                            <p className="whitespace-pre-line">{msg.text}</p>
                            {msg.photoUrl && (
                              <div className="mt-2">
                                <img
                                  src={msg.photoUrl}
                                  alt="Pièce jointe SAV"
                                  className="max-h-44 rounded-[14px] border border-[#14213D]/15 object-contain bg-white"
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Admin Human Takeover Reply Bar */}
                  <form
                    onSubmit={handleSubmitAdminSavReply}
                    className="p-4 border-t border-[#14213D]/10 papier-mache-card flex flex-col sm:flex-row gap-2"
                  >
                    <input
                      type="text"
                      value={adminSavReplyInput}
                      onChange={(e) => setAdminSavReplyInput(e.target.value)}
                      placeholder="Répondre directement au client (reprise en main humaine)…"
                      className="flex-1 px-4 py-2.5 border border-[#14213D]/18 papier-mache-surface text-xs rounded-full focus:outline-none focus:border-[#14213D] focus:ring-2 focus:ring-[#14213D]/10"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-xs font-semibold rounded-[13px] lign-transition shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" strokeWidth={1.75} />
                      Envoyer au client
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        )}

        {/* ============================================================
            TAB 6: SÉCURITÉ, MOTS DE PASSE & RÉINITIALISATIONS
            ============================================================ */}
        {adminTab === 'security' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT 5 COLS: ADMIN PASSWORD CHANGE */}
            <div className="lg:col-span-5 rounded-[22px] ios-surface-card p-5 sm:p-6 space-y-4 text-xs">
              <div className="pb-3 border-b border-[#14213D]/10">
                <p className="font-mono-tabular text-[11px] font-bold uppercase text-[#3A4966]">
                  Compte Administrateur
                </p>
                <h2 className="lign-text-h2 font-bold text-[#14213D] mt-0.5">
                  Modifier mon mot de passe
                </h2>
                <p className="text-[11px] text-[#3A4966] mt-1">
                  La modification génère automatiquement une nouvelle clé de récupération sécurisée.
                </p>
              </div>

              <form onSubmit={handleAdminChangePassword} className="space-y-3">
                <div>
                  <label className="block font-semibold mb-1">Mot de passe actuel</label>
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={currentPwdInput}
                    onChange={(e) => setCurrentPwdInput(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 border border-[#14213D]/18 papier-mache-bg rounded-[12px] focus:outline-none focus:border-[#14213D] focus:ring-2 focus:ring-[#14213D]/10"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">
                    Nouveau mot de passe (min. 8 car.)
                  </label>
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={newPwdInput}
                    onChange={(e) => setNewPwdInput(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 border border-[#14213D]/18 papier-mache-bg rounded-[12px] focus:outline-none focus:border-[#14213D] focus:ring-2 focus:ring-[#14213D]/10"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Confirmer le mot de passe</label>
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={confirmPwdInput}
                    onChange={(e) => setConfirmPwdInput(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 border border-[#14213D]/18 papier-mache-bg rounded-[12px] focus:outline-none focus:border-[#14213D] focus:ring-2 focus:ring-[#14213D]/10"
                    required
                  />
                </div>

                {pwdChangeErr && <p className="font-semibold text-[#DC2626]">{pwdChangeErr}</p>}
                {pwdChangeMsg && (
                  <div className="p-3.5 rounded-[14px] border border-[#15803D]/35 papier-mache-card space-y-1.5">
                    <p className="font-semibold text-[#15803D]">{pwdChangeMsg}</p>
                    {pwdChangeNewKey && (
                      <p className="font-mono-tabular font-bold text-[#14213D]">
                        Nouvelle clé : {pwdChangeNewKey}
                      </p>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={pwdChanging}
                  className="w-full py-2.5 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] font-semibold rounded-[12px] shadow-[0_6px_16px_rgba(20,33,61,0.16)] lign-transition disabled:opacity-50"
                >
                  {pwdChanging ? 'Mise à jour…' : 'Enregistrer le nouveau mot de passe'}
                </button>
              </form>
            </div>

            {/* RIGHT 7 COLS: RESET REQUESTS QUEUE & DIRECT CODE GENERATOR */}
            <div className="lg:col-span-7 space-y-5 text-xs">
              {/* Direct 6-digit Reset Code Generator */}
              <div className="rounded-[22px] ios-surface-card p-5 sm:p-6 space-y-4">
                <div className="pb-3 border-b border-[#14213D]/10">
                  <p className="font-mono-tabular text-[11px] font-bold uppercase text-[#3A4966]">
                    Assistance Comptes · Livreur &amp; Client
                  </p>
                  <h2 className="lign-text-h2 font-bold text-[#14213D] mt-0.5">
                    Générer un code de réinitialisation (15 min)
                  </h2>
                  <p className="text-[11px] text-[#3A4966] mt-1">
                    Délivrez un code temporaire à usage unique à 6 chiffres pour permettre à un
                    livreur ou un client de réinitialiser son mot de passe.
                  </p>
                </div>

                <div className="ios-segmented-tray flex items-center gap-1 w-fit">
                  {(['livreur', 'client'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setResetTargetRole(r)}
                      className={`px-3.5 py-1.5 text-xs font-semibold capitalize lign-transition ${
                        resetTargetRole === r ? 'ios-segmented-active' : 'ios-segmented-idle'
                      }`}
                    >
                      {r === 'livreur' ? 'Livreur' : 'Client (Suivi & SAV)'}
                    </button>
                  ))}
                </div>

                {resetTargetRole === 'livreur' ? (
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <select
                      value={resetCourierId}
                      onChange={(e) => setResetCourierId(e.target.value)}
                      className="flex-1 px-3 py-2.5 border border-[#14213D]/18 papier-mache-bg rounded-[12px]"
                    >
                      {couriers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.code} — {c.fullName} ({c.phone})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        const target = couriers.find((c) => c.id === resetCourierId);
                        if (!target) return;
                        void handleIssueResetCodeFor(
                          'livreur',
                          target.id,
                          `${target.fullName} (${target.code})`
                        );
                      }}
                      className="px-4 py-2.5 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] font-semibold rounded-[12px] whitespace-nowrap"
                    >
                      Générer code 6 chiffres
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="tel"
                      value={resetClientPhone}
                      onChange={(e) => setResetClientPhone(e.target.value)}
                      placeholder="+225 07 48 92 11 04"
                      className="flex-1 px-3.5 py-2.5 border border-[#14213D]/18 papier-mache-bg font-mono-tabular rounded-[12px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!resetClientPhone.trim()) return;
                        void handleIssueResetCodeFor(
                          'client',
                          resetClientPhone.trim(),
                          resetClientPhone.trim()
                        );
                      }}
                      className="px-4 py-2.5 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] font-semibold rounded-[12px] whitespace-nowrap"
                    >
                      Générer code 6 chiffres
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={provisioning}
                    onClick={() => {
                      if (resetTargetRole === 'livreur') {
                        const target = couriers.find((c) => c.id === resetCourierId);
                        if (!target) return;
                        void handleProvisionAccountFor(
                          'livreur',
                          target.id,
                          `${target.fullName} (${target.code})`
                        );
                      } else {
                        if (!resetClientPhone.trim()) return;
                        void handleProvisionAccountFor(
                          'client',
                          resetClientPhone.trim(),
                          resetClientPhone.trim()
                        );
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#14213D]/25 text-[#14213D] hover:bg-[#14213D] hover:text-[#F5F1E8] font-semibold rounded-[11px] lign-transition disabled:opacity-50"
                  >
                    <KeyRound className="w-3.5 h-3.5" strokeWidth={1.75} />
                    {provisioning
                      ? 'Génération…'
                      : 'Créer / Générer un mot de passe direct (1 clic)'}
                  </button>
                </div>

                {securityError && <p className="font-semibold text-[#DC2626]">{securityError}</p>}

                {provisionedResult && (
                  <div className="p-4 rounded-[16px] border border-[#14213D]/25 papier-mache-card space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold text-[#14213D]">
                        {provisionedResult.created ? 'Compte créé' : 'Mot de passe réinitialisé'} —{' '}
                        {provisionedResult.displayName}
                      </p>
                      <button
                        type="button"
                        onClick={async () => {
                          const txt = `Accès LIGN (${provisionedResult.role.toUpperCase()})\nCompte : ${provisionedResult.displayName}\nMot de passe : ${provisionedResult.temporaryPassword}\nClé de récupération : ${provisionedResult.recoveryKey}`;
                          try {
                            await navigator.clipboard.writeText(txt);
                            setCopiedProvisioned(true);
                            window.setTimeout(() => setCopiedProvisioned(false), 2500);
                          } catch {
                            // ignore
                          }
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1 bg-[#14213D] text-[#F5F1E8] text-[11px] font-semibold rounded-[9px]"
                      >
                        {copiedProvisioned ? (
                          <>
                            <Check className="w-3 h-3" strokeWidth={2} />
                            Copié
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" strokeWidth={1.5} />
                            Copier l’accès complet
                          </>
                        )}
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono-tabular text-[11px]">
                      <div className="p-3 rounded-[12px] border border-[#14213D]/10 papier-mache-surface">
                        <span className="block text-[10px] uppercase text-[#3A4966]">
                          Mot de passe généré
                        </span>
                        <strong className="text-sm text-[#14213D] select-all">
                          {provisionedResult.temporaryPassword}
                        </strong>
                      </div>
                      <div className="p-3 rounded-[12px] border border-[#14213D]/10 papier-mache-surface">
                        <span className="block text-[10px] uppercase text-[#3A4966]">
                          Clé de récupération
                        </span>
                        <strong className="text-sm text-[#14213D] select-all">
                          {provisionedResult.recoveryKey}
                        </strong>
                      </div>
                    </div>
                  </div>
                )}

                {Object.keys(issuedCodesByTarget).length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-[#14213D]/10">
                    <p className="font-mono-tabular text-[10px] font-bold uppercase text-[#3A4966]">
                      Codes temporaires actifs (usage unique)
                    </p>
                    {Object.entries(issuedCodesByTarget).map(([k, entry]) => (
                      <div
                        key={k}
                        className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-[14px] border border-[#14213D]/20 papier-mache-card"
                      >
                        <div>
                          <p className="font-bold text-[#14213D]">{entry.label}</p>
                          <p className="text-[11px] text-[#3A4966]">
                            Expire dans {entry.expiresInMinutes} min
                          </p>
                        </div>
                        <code className="font-mono-tabular text-base font-extrabold tracking-[0.2em] text-[#14213D] px-3 py-1 rounded-[9px] papier-mache-surface border border-[#14213D]/20">
                          {entry.code}
                        </code>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Active Protected Accounts */}
              <div className="rounded-[22px] ios-surface-card p-5 sm:p-6 space-y-3">
                <div className="pb-3 border-b border-[#14213D]/10">
                  <h3 className="text-sm font-bold text-[#14213D]">
                    Comptes protégés actifs ({registeredAccounts.length})
                  </h3>
                  <p className="text-[11px] text-[#3A4966]">
                    Comptes enregistrés avec mot de passe haché sur le serveur.
                  </p>
                </div>
                {registeredAccounts.length === 0 ? (
                  <p className="text-xs text-[#3A4966] py-2">
                    Aucun compte enregistré pour le moment.
                  </p>
                ) : (
                  <div className="divide-y divide-[#14213D]/10">
                    {registeredAccounts.map((acc) => (
                      <div
                        key={`${acc.role}:${acc.subject}`}
                        className="py-2.5 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-bold text-[#14213D]">
                            <span className="font-mono-tabular text-[10px] uppercase text-[#3A4966] mr-1.5">
                              [{acc.role}]
                            </span>
                            {acc.displayName}
                          </p>
                          <p className="font-mono-tabular text-[11px] text-[#3A4966]">
                            ID : {acc.subject}
                          </p>
                        </div>
                        {acc.role !== 'admin' && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleProvisionAccountFor(
                                acc.role === 'livreur' ? 'livreur' : 'client',
                                acc.subject,
                                acc.displayName
                              )
                            }
                            className="px-3 py-1.5 border border-[#14213D]/25 text-[#14213D] hover:bg-[#14213D] hover:text-[#F5F1E8] text-[11px] font-semibold rounded-[9px] lign-transition"
                          >
                            Nouveau MDP
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Pending Reset Requests Queue */}
              <div className="rounded-[22px] ios-surface-card p-5 sm:p-6 space-y-3">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#14213D]/10">
                  <div>
                    <h3 className="text-sm font-bold text-[#14213D]">
                      Demandes de réinitialisation en attente ({pendingResets.length})
                    </h3>
                    <p className="text-[11px] text-[#3A4966]">
                      Signalées depuis la page Livreur ou Suivi Client.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={loadingResets}
                    onClick={() => void refreshResetRequests()}
                    className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#14213D]/20 text-[#14213D] hover:border-[#14213D] font-semibold rounded-[10px]"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${loadingResets ? 'animate-spin' : ''}`}
                      strokeWidth={1.5}
                    />
                    Actualiser
                  </button>
                </div>

                {pendingResets.length === 0 ? (
                  <p className="text-xs text-[#3A4966] py-3">
                    Aucune demande en attente pour le moment.
                  </p>
                ) : (
                  <div className="divide-y divide-[#14213D]/10">
                    {pendingResets.map((reqItem) => (
                      <div
                        key={reqItem.id}
                        className="py-3 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-bold text-[#14213D]">
                            [{reqItem.role.toUpperCase()}] {reqItem.displayName}
                          </p>
                          <p className="font-mono-tabular text-[11px] text-[#3A4966]">
                            ID : {reqItem.subject} · Canal : {reqItem.channel} · {reqItem.requestedAt}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            void handleIssueResetCodeFor(
                              reqItem.role === 'livreur' ? 'livreur' : 'client',
                              reqItem.subject,
                              reqItem.displayName
                            )
                          }
                          className="px-3.5 py-1.5 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] font-semibold rounded-[10px] text-[11px]"
                        >
                          Délivrer un code
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
            TAB 4: MANNEQUINS PAGE PRINCIPALE (HOMME & FEMME)
            ============================================================ */}
        {adminTab === 'mannequin' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* LEFT 6 COLS: CONFIGURATION FORM */}
            <div className="lg:col-span-6 rounded-[22px] ios-surface-card p-5 sm:p-6 space-y-5 text-xs">
              <div className="pb-4 border-b border-[#14213D]/10 space-y-3">
                <div>
                  <h2 className="lign-text-h2 font-bold text-[#14213D]">
                    Mannequins Exposés — Page Principale
                  </h2>
                  <p className="text-xs text-[#3A4966] mt-1">
                    Configurez les tenues Studio exactes du mannequin homme (01) et du mannequin
                    femme (02).
                  </p>
                </div>
                <div className="ios-segmented-tray inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setEditingMannequinIdx(0)}
                    className={`px-3.5 py-1.5 text-xs font-semibold lign-transition ${
                      editingMannequinIdx === 0 ? 'ios-segmented-active' : 'ios-segmented-idle'
                    }`}
                  >
                    01 · Mannequin Homme
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingMannequinIdx(1)}
                    className={`px-3.5 py-1.5 text-xs font-semibold lign-transition ${
                      editingMannequinIdx === 1 ? 'ios-segmented-active' : 'ios-segmented-idle'
                    }`}
                  >
                    02 · Mannequin Femme
                  </button>
                </div>
              </div>

              {/* Titre obligatoire de l’outfit du mannequin actif */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="font-semibold text-[#14213D]">
                    Titre de l’outfit ({editingMannequinIdx === 0 ? 'Homme' : 'Femme'}) *
                  </label>
                  {((editingMannequinIdx === 0 && maleNeedsNewTitle) ||
                    (editingMannequinIdx === 1 && femaleNeedsNewTitle)) && (
                    <span className="font-mono-tabular text-[10px] font-bold text-[#B45309]">
                      Nouveau titre requis
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  required
                  maxLength={48}
                  value={
                    editingMannequinIdx === 0
                      ? mannequinDraft.title || ''
                      : mannequinDraft.female.title || ''
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    setMannequinTitleError('');
                    if (editingMannequinIdx === 0) {
                      setMannequinDraft((prev) => ({ ...prev, title: val }));
                    } else {
                      setMannequinDraft((prev) => ({
                        ...prev,
                        female: { ...prev.female, title: val },
                      }));
                    }
                  }}
                  placeholder={
                    editingMannequinIdx === 0
                      ? 'Ex: Drop Cocody · Streetwear Homme'
                      : 'Ex: Silhouette Écru · Femme'
                  }
                  className={`w-full px-3.5 py-2.5 border papier-mache-bg font-semibold text-[#14213D] rounded-[12px] focus:outline-none ${
                    (editingMannequinIdx === 0 && maleNeedsNewTitle) ||
                    (editingMannequinIdx === 1 && femaleNeedsNewTitle)
                      ? 'border-[#B45309] ring-1 ring-[#B45309]/40'
                      : 'border-[#14213D]/18 focus:border-[#14213D]'
                  }`}
                />
                <p className="text-[11px] text-[#3A4966]">
                  {(editingMannequinIdx === 0 && maleNeedsNewTitle) ||
                  (editingMannequinIdx === 1 && femaleNeedsNewTitle)
                    ? 'Outfit modifié : saisissez un nouveau titre dédié pour publier cet outfit.'
                    : 'Affiché en haut du mannequin sur la vitrine. Obligatoire à chaque nouvel outfit.'}
                </p>
              </div>

              {/* Photo du mannequin actif */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-semibold text-[#14213D]">
                    Photo du mannequin ({editingMannequinIdx === 0 ? 'Homme' : 'Femme'})
                  </label>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#14213D] text-[#F5F1E8] font-semibold cursor-pointer rounded-[10px]">
                      <Upload className="w-3.5 h-3.5" strokeWidth={1.5} />
                      Importer photo
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleMannequinImageUpload}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        if (editingMannequinIdx === 0) {
                          setMannequinDraft((prev) => ({ ...prev, image: HERO_IMAGE }));
                        } else {
                          setMannequinDraft((prev) => ({
                            ...prev,
                            female: { ...prev.female, image: HERO_FEMALE_IMAGE },
                          }));
                        }
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#14213D]/20 text-[#14213D] hover:bg-[#DDD3C2] font-semibold rounded-[10px]"
                    >
                      <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
                      Défaut
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={
                    editingMannequinIdx === 0
                      ? mannequinDraft.image
                      : mannequinDraft.female.image
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    if (editingMannequinIdx === 0) {
                      setMannequinDraft((prev) => ({ ...prev, image: val }));
                    } else {
                      setMannequinDraft((prev) => ({
                        ...prev,
                        female: { ...prev.female, image: val },
                      }));
                    }
                  }}
                  placeholder="URL de la photo du mannequin…"
                  className="w-full px-3.5 py-2.5 border border-[#14213D]/18 papier-mache-bg font-mono-tabular text-[11px] rounded-[12px] focus:outline-none focus:border-[#14213D]"
                />
              </div>

              {/* Vêtement Haut — Compatible avec tous les articles du site */}
              <div className="space-y-1.5">
                <label className="block font-semibold text-[#14213D]">
                  01 · Pièce Haut exposée (tous les articles compatibles)
                </label>
                <select
                  value={
                    editingMannequinIdx === 0
                      ? mannequinDraft.topProductId
                      : mannequinDraft.female.topProductId
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    if (editingMannequinIdx === 0) {
                      setMannequinDraft((prev) => ({ ...prev, topProductId: val }));
                    } else {
                      setMannequinDraft((prev) => ({
                        ...prev,
                        female: { ...prev.female, topProductId: val },
                      }));
                    }
                  }}
                  className="w-full px-3 py-2.5 border border-[#14213D]/18 papier-mache-bg rounded-[12px] focus:outline-none focus:border-[#14213D]"
                >
                  <option value="">Aucune pièce haut</option>
                  <optgroup label="Vêtements">
                    {apparelProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.sku} — {p.name} ({formatFCFA(p.priceFcfa)})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Autres articles du catalogue">
                    {products
                      .filter((p) => p.category !== 'Vêtements')
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          [{p.category}] {p.sku} — {p.name} ({formatFCFA(p.priceFcfa)})
                        </option>
                      ))}
                  </optgroup>
                </select>
              </div>

              {/* Accessoire — Compatible avec tous les articles du site */}
              <div className="space-y-1.5">
                <label className="block font-semibold text-[#14213D]">
                  02 · Accessoire exposé (tous les articles compatibles)
                </label>
                <select
                  value={
                    editingMannequinIdx === 0
                      ? mannequinDraft.watchProductId
                      : mannequinDraft.female.accessoryProductId
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    if (editingMannequinIdx === 0) {
                      setMannequinDraft((prev) => ({ ...prev, watchProductId: val }));
                    } else {
                      setMannequinDraft((prev) => ({
                        ...prev,
                        female: { ...prev.female, accessoryProductId: val },
                      }));
                    }
                  }}
                  className="w-full px-3 py-2.5 border border-[#14213D]/18 papier-mache-bg rounded-[12px] focus:outline-none focus:border-[#14213D]"
                >
                  <option value="">Aucun accessoire</option>
                  <optgroup label="Accessoires">
                    {accessoryProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.sku} — {p.name} ({formatFCFA(p.priceFcfa)})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Autres articles du catalogue">
                    {products
                      .filter((p) => p.category !== 'Accessoires')
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          [{p.category}] {p.sku} — {p.name} ({formatFCFA(p.priceFcfa)})
                        </option>
                      ))}
                  </optgroup>
                </select>
              </div>

              {/* Vêtement Bas — Compatible avec tous les articles du site */}
              <div className="space-y-1.5">
                <label className="block font-semibold text-[#14213D]">
                  03 · Pièce Bas exposée (tous les articles compatibles)
                </label>
                <select
                  value={
                    editingMannequinIdx === 0
                      ? mannequinDraft.bottomProductId
                      : mannequinDraft.female.bottomProductId
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    if (editingMannequinIdx === 0) {
                      setMannequinDraft((prev) => ({ ...prev, bottomProductId: val }));
                    } else {
                      setMannequinDraft((prev) => ({
                        ...prev,
                        female: { ...prev.female, bottomProductId: val },
                      }));
                    }
                  }}
                  className="w-full px-3 py-2.5 border border-[#14213D]/18 papier-mache-bg rounded-[12px] focus:outline-none focus:border-[#14213D]"
                >
                  <option value="">Aucune pièce bas</option>
                  <optgroup label="Vêtements">
                    {apparelProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.sku} — {p.name} ({formatFCFA(p.priceFcfa)})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Autres articles du catalogue">
                    {products
                      .filter((p) => p.category !== 'Vêtements')
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          [{p.category}] {p.sku} — {p.name} ({formatFCFA(p.priceFcfa)})
                        </option>
                      ))}
                  </optgroup>
                </select>
              </div>

              {/* Chaussures — Compatible avec tous les articles du site */}
              <div className="space-y-1.5">
                <label className="block font-semibold text-[#14213D]">
                  04 · Chaussures exposées (tous les articles compatibles)
                </label>
                <select
                  value={
                    editingMannequinIdx === 0
                      ? mannequinDraft.shoeProductId
                      : mannequinDraft.female.shoeProductId
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    if (editingMannequinIdx === 0) {
                      setMannequinDraft((prev) => ({ ...prev, shoeProductId: val }));
                    } else {
                      setMannequinDraft((prev) => ({
                        ...prev,
                        female: { ...prev.female, shoeProductId: val },
                      }));
                    }
                  }}
                  className="w-full px-3 py-2.5 border border-[#14213D]/18 papier-mache-bg rounded-[12px] focus:outline-none focus:border-[#14213D]"
                >
                  <option value="">Aucune chaussure</option>
                  <optgroup label="Chaussures">
                    {shoeProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.sku} — {p.name} ({formatFCFA(p.priceFcfa)})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Autres articles du catalogue">
                    {products
                      .filter((p) => p.category !== 'Chaussures')
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          [{p.category}] {p.sku} — {p.name} ({formatFCFA(p.priceFcfa)})
                        </option>
                      ))}
                  </optgroup>
                </select>
              </div>

              {mannequinTitleError && (
                <p className="text-xs font-semibold text-[#DC2626] bg-[#DC2626]/10 border border-[#DC2626]/20 px-3.5 py-2.5 rounded-[12px]">
                  {mannequinTitleError}
                </p>
              )}

              <div className="pt-3 border-t border-[#14213D]/10 flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setMannequinDraft(heroMannequin);
                    setMannequinTitleError('');
                  }}
                  className="px-4 py-2.5 border border-[#14213D]/20 text-[#14213D] font-semibold rounded-[12px]"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={handleSaveMannequinDraft}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] font-semibold rounded-[12px] shadow-[0_6px_16px_rgba(20,33,61,0.16)] lign-transition"
                >
                  <Check className="w-4 h-4" strokeWidth={1.75} />
                  Appliquer sur la page principale
                </button>
              </div>
            </div>

            {/* RIGHT 6 COLS: LIVE HERO STAGE PREVIEW */}
            <div className="lg:col-span-6 space-y-2.5">
              <p className="font-mono-tabular text-[11px] font-bold uppercase text-[#3A4966]">
                Aperçu en direct — Transition Caméra & Indicateurs
              </p>
              <div className="max-w-[440px]">
                <HeroMannequinStage
                  products={products}
                  heroMannequin={mannequinDraft}
                  controlledIndex={editingMannequinIdx}
                  onIndexChange={setEditingMannequinIdx}
                  autoPan={false}
                  compactPreview
                />
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
            TAB 7: BANNIÈRES HERO STREETWEAR (ADMIN COMPLET)
            ============================================================ */}
        {adminTab === 'banners' && (
          <AdminBannersPanel
            heroBanners={heroBanners}
            onUpdateHeroBanners={onUpdateHeroBanners}
          />
        )}
      </div>

      {/* ============================================================
          MODAL CRÉER / MODIFIER UN ARTICLE (iOS Sheet)
          ============================================================ */}
      {productModalOpen && (
        <div
          className="fixed inset-0 z-50 ios-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onClick={() => setProductModalOpen(false)}
        >
          <SwipeableSheet
            onClose={() => setProductModalOpen(false)}
            className="papier-mache-surface w-full max-w-2xl h-[94dvh] sm:h-auto sm:max-h-[90dvh] rounded-t-[28px] sm:rounded-[26px] ios-sheet-shadow ios-sheet-enter flex flex-col overflow-hidden text-[#14213D]"
          >
            <div data-swipe-handle="true" className="touch-none cursor-grab active:cursor-grabbing shrink-0">
              <div className="pt-2.5 pb-1 flex justify-center" aria-hidden="true">
                <div className="ios-grabber" />
              </div>
              <div className="ios-glass-bar px-5 sm:px-6 py-3.5 border-b border-[#14213D]/10 flex items-center justify-between gap-3">
                <div>
                  <h2 className="lign-text-h2 font-bold text-[#14213D]">
                    {editingProductId ? 'Modifier l’article' : 'Nouvel article'}
                  </h2>
                  <p className="text-xs text-[#3A4966] mt-0.5">
                    Synchronisé instantanément avec la Boutique LIGN.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  aria-label="Fermer"
                  className="w-9 h-9 rounded-full bg-[#14213D]/8 hover:bg-[#14213D]/15 text-[#14213D] flex items-center justify-center lign-transition"
                >
                  <X className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>
            </div>

            <form
              onSubmit={handleSubmitProduct}
              className="p-5 sm:p-6 pb-safe overflow-y-auto flex-1 space-y-5 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1.5">Nom de l’article *</label>
                  <input
                    type="text"
                    value={pName}
                    onChange={(e) => setPName(e.target.value)}
                    placeholder="Ex: Mocassin Architecture Cuir Noir"
                    className="w-full px-3.5 py-2.5 border border-[#14213D]/18 papier-mache-bg rounded-[12px] focus:outline-none focus:border-[#14213D] focus:ring-2 focus:ring-[#14213D]/10"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1.5">
                    Code SKU <span className="font-normal text-[#3A4966]">(généré automatiquement)</span>
                  </label>
                  <input
                    type="text"
                    value={pSku}
                    readOnly
                    aria-readonly="true"
                    className="w-full px-3.5 py-2.5 border border-[#14213D]/14 bg-[#E7DFD1]/65 text-[#3A4966] font-mono-tabular font-semibold rounded-[12px] cursor-default select-all focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold mb-1.5">Catégorie</label>
                  <select
                    value={pCategory}
                    onChange={(e) => handleCategoryChangeInForm(e.target.value as ProductCategory)}
                    className="w-full px-3 py-2.5 border border-[#14213D]/18 papier-mache-bg rounded-[12px] focus:outline-none focus:border-[#14213D]"
                  >
                    {PRODUCT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1.5">Prix Net TTC (FCFA) *</label>
                  <input
                    type="number"
                    min={1000}
                    step={500}
                    value={pPrice}
                    onChange={(e) => setPPrice(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#14213D]/18 papier-mache-bg font-mono-tabular rounded-[12px] focus:outline-none focus:border-[#14213D]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1.5">Étiquette Drop</label>
                  <input
                    type="text"
                    value={pDropLabel}
                    onChange={(e) => setPDropLabel(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#14213D]/18 papier-mache-bg rounded-[12px] focus:outline-none focus:border-[#14213D]"
                  />
                </div>
              </div>

              {/* Multi-Photo Gallery Manager + Presets + Upload */}
              <div className="space-y-3 rounded-[18px] border border-[#14213D]/12 papier-mache-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold block">
                      Galerie multi-angles ({pGallery.length} photo{pGallery.length > 1 ? 's' : ''})
                    </span>
                    <span className="text-[11px] text-[#3A4966]">
                      La 1re photo sert de couverture Studio ; les suivantes s’affichent dans le
                      carrousel swipeable.
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#14213D] text-[#F5F1E8] font-semibold cursor-pointer rounded-[10px]">
                      <Upload className="w-3.5 h-3.5" strokeWidth={1.5} />
                      Photo principale
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageFileUpload}
                        className="hidden"
                      />
                    </label>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#14213D]/25 text-[#14213D] font-semibold cursor-pointer rounded-[10px]">
                      <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                      Ajouter angle
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleGalleryFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {/* Current Gallery Order */}
                {pGallery.length > 0 && (
                  <div className="space-y-1.5">
                    {pGallery.map((imgSrc, idx) => (
                      <div
                        key={`${imgSrc.slice(0, 48)}-${idx}`}
                        className="flex items-center justify-between gap-2 p-2 rounded-[12px] border border-[#14213D]/12 papier-mache-surface"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <img
                            src={imgSrc}
                            alt={`Angle ${idx + 1}`}
                            className="w-10 h-10 rounded-[9px] object-cover border border-[#14213D]/10 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-mono-tabular text-[10px] font-bold text-[#14213D]">
                              {idx === 0 ? '01 · Couverture principale' : `0${idx + 1} · Angle Studio`}
                            </p>
                            <p className="font-mono-tabular text-[10px] text-[#3A4966] truncate max-w-[240px]">
                              {imgSrc.startsWith('data:') ? 'Photo importée (locale)' : imgSrc}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveGalleryImage(idx, -1)}
                            aria-label="Monter la photo"
                            className="p-1.5 border border-[#14213D]/15 disabled:opacity-30 hover:bg-[#14213D] hover:text-white rounded-[8px]"
                          >
                            <ArrowUp className="w-3 h-3" strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            disabled={idx === pGallery.length - 1}
                            onClick={() => handleMoveGalleryImage(idx, 1)}
                            aria-label="Descendre la photo"
                            className="p-1.5 border border-[#14213D]/15 disabled:opacity-30 hover:bg-[#14213D] hover:text-white rounded-[8px]"
                          >
                            <ArrowDown className="w-3 h-3" strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            disabled={pGallery.length <= 1}
                            onClick={() => handleRemoveGalleryImage(idx)}
                            aria-label="Retirer cette photo"
                            className="p-1.5 text-[#3A4966] hover:text-[#DC2626] disabled:opacity-30 rounded-[8px]"
                          >
                            <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add Studio Preset to Gallery */}
                <div>
                  <p className="text-[11px] font-semibold text-[#3A4966] mb-1.5">
                    Cliquer un visuel Studio pour l’ajouter à la galerie :
                  </p>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {STUDIO_IMAGE_PRESETS.map((preset) => (
                      <button
                        key={preset.src}
                        type="button"
                        onClick={() => handleAddGalleryImage(preset.src)}
                        className={`p-1.5 border rounded-[12px] text-left lign-transition ${
                          pGallery.includes(preset.src)
                            ? 'border-[#14213D] bg-[#14213D] text-[#F5F1E8]'
                            : 'border-[#14213D]/15 papier-mache-surface text-[#14213D]'
                        }`}
                      >
                        <img
                          src={preset.src}
                          alt={preset.label}
                          className="w-full aspect-square rounded-[8px] object-cover"
                        />
                        <span className="block text-[10px] truncate mt-1 px-0.5">
                          {preset.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Add External URL */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={pGalleryUrlInput}
                    onChange={(e) => setPGalleryUrlInput(e.target.value)}
                    placeholder="Coller une URL d’image supplémentaire…"
                    className="flex-1 px-3 py-2 border border-[#14213D]/18 papier-mache-surface font-mono-tabular text-[11px] rounded-[11px]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (pGalleryUrlInput.trim()) {
                        handleAddGalleryImage(pGalleryUrlInput);
                        setPGalleryUrlInput('');
                      }
                    }}
                    className="px-3.5 py-2 bg-[#14213D] text-[#F5F1E8] font-semibold rounded-[11px] whitespace-nowrap"
                  >
                    + Ajouter URL
                  </button>
                </div>
              </div>

              {/* Comportement en cas de rupture de stock */}
              <div className="space-y-2 rounded-[18px] border border-[#14213D]/12 papier-mache-card p-4">
                <p className="font-semibold text-[#14213D]">
                  Visibilité en cas de rupture de stock (0 unité)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label
                    className={`flex items-start gap-2 p-3 rounded-[13px] border cursor-pointer lign-transition ${
                      pOutOfStockBehavior === 'SHOW_OUT_OF_STOCK'
                        ? 'border-[#14213D] papier-mache-surface'
                        : 'border-[#14213D]/12'
                    }`}
                  >
                    <input
                      type="radio"
                      name="oosBehavior"
                      checked={pOutOfStockBehavior === 'SHOW_OUT_OF_STOCK'}
                      onChange={() => setPOutOfStockBehavior('SHOW_OUT_OF_STOCK')}
                      className="mt-0.5 accent-[#14213D]"
                    />
                    <span>
                      <strong className="block text-[#14213D]">Afficher « Rupture de stock »</strong>
                      <span className="text-[11px] text-[#3A4966]">
                        Reste visible au Studio avec badge Rupture (désactive l’ajout panier).
                      </span>
                    </span>
                  </label>
                  <label
                    className={`flex items-start gap-2 p-3 rounded-[13px] border cursor-pointer lign-transition ${
                      pOutOfStockBehavior === 'HIDE_FROM_STORE'
                        ? 'border-[#14213D] papier-mache-surface'
                        : 'border-[#14213D]/12'
                    }`}
                  >
                    <input
                      type="radio"
                      name="oosBehavior"
                      checked={pOutOfStockBehavior === 'HIDE_FROM_STORE'}
                      onChange={() => setPOutOfStockBehavior('HIDE_FROM_STORE')}
                      className="mt-0.5 accent-[#14213D]"
                    />
                    <span>
                      <strong className="block text-[#14213D]">Masquer de la boutique</strong>
                      <span className="text-[11px] text-[#3A4966]">
                        Disparaît automatiquement du Studio dès que le stock atteint 0.
                      </span>
                    </span>
                  </label>
                </div>
              </div>

              {/* Options 30/70 & 360 */}
              <div className="flex flex-wrap items-center gap-5">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pEligible3070}
                    onChange={(e) => setPEligible3070(e.target.checked)}
                    className="accent-[#14213D]"
                  />
                  <span className="font-semibold">Éligible Essai LIGN 30/70 Zero-Touch</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pHas360}
                    onChange={(e) => setPHas360(e.target.checked)}
                    className="accent-[#14213D]"
                  />
                  <span className="font-semibold">Vue Plateau 360° active</span>
                </label>
              </div>

              {/* Tailles & Stock par Taille */}
              <div className="space-y-3 rounded-[18px] border border-[#14213D]/12 papier-mache-card p-4">
                <p className="font-semibold">Tailles / Pointures &amp; Stock</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {pStockRows.map((row, idx) => (
                    <div
                      key={row.size}
                      className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-[11px] border border-[#14213D]/14 papier-mache-surface"
                    >
                      <span className="font-mono-tabular font-bold">{row.size}</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={0}
                          value={row.qty}
                          onChange={(e) => {
                            const val = Math.max(0, Number.parseInt(e.target.value, 10) || 0);
                            setPStockRows((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, qty: val } : item))
                            );
                          }}
                          className="w-12 px-1.5 py-0.5 border border-[#14213D]/18 papier-mache-bg font-mono-tabular text-center rounded-[8px]"
                        />
                        <button
                          type="button"
                          aria-label={`Supprimer taille ${row.size}`}
                          onClick={() =>
                            setPStockRows((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="p-1 text-[#3A4966] hover:text-[#DC2626] rounded-[8px]"
                        >
                          <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#14213D]/10">
                  <input
                    type="text"
                    value={newSizeLabel}
                    onChange={(e) => setNewSizeLabel(e.target.value)}
                    placeholder="Taille (ex: 46, XXL)"
                    className="flex-1 min-w-[120px] px-3 py-2 border border-[#14213D]/18 papier-mache-surface rounded-[11px]"
                  />
                  <input
                    type="number"
                    min={0}
                    value={newSizeQty}
                    onChange={(e) => setNewSizeQty(e.target.value)}
                    placeholder="Qté"
                    className="w-20 px-3 py-2 border border-[#14213D]/18 papier-mache-surface font-mono-tabular rounded-[11px]"
                  />
                  <button
                    type="button"
                    onClick={handleAddSizeRow}
                    className="px-3.5 py-2 bg-[#14213D] text-[#F5F1E8] font-semibold rounded-[11px]"
                  >
                    + Ajouter taille
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1.5">Matières & Composition</label>
                  <textarea
                    rows={2}
                    value={pComposition}
                    onChange={(e) => setPComposition(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#14213D]/18 papier-mache-bg rounded-[12px] focus:outline-none focus:border-[#14213D]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1.5">Coupe & Conseil</label>
                  <textarea
                    rows={2}
                    value={pFitNote}
                    onChange={(e) => setPFitNote(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#14213D]/18 papier-mache-bg rounded-[12px] focus:outline-none focus:border-[#14213D]"
                  />
                </div>
              </div>

              {productFormError && (
                <p className="text-xs font-semibold text-[#DC2626]">{productFormError}</p>
              )}

              <div className="pt-3 border-t border-[#14213D]/10 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="px-4 py-2.5 border border-[#14213D]/20 text-[#14213D] font-semibold rounded-[12px]"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] font-semibold rounded-[12px] shadow-[0_6px_16px_rgba(20,33,61,0.16)]"
                >
                  <Check className="w-4 h-4" strokeWidth={1.75} />
                  {editingProductId ? 'Enregistrer les modifications' : 'Publier dans le Studio'}
                </button>
              </div>
            </form>
          </SwipeableSheet>
        </div>
      )}

      {/* ============================================================
          MODAL CRÉER / MODIFIER UN LIVREUR (iOS Sheet)
          ============================================================ */}
      {courierModalOpen && (
        <div
          className="fixed inset-0 z-50 ios-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onClick={() => setCourierModalOpen(false)}
        >
          <SwipeableSheet
            onClose={() => setCourierModalOpen(false)}
            className="papier-mache-surface w-full max-w-xl h-[92dvh] sm:h-auto sm:max-h-[90dvh] rounded-t-[28px] sm:rounded-[26px] ios-sheet-shadow ios-sheet-enter flex flex-col overflow-hidden text-[#14213D]"
          >
            <div data-swipe-handle="true" className="touch-none cursor-grab active:cursor-grabbing shrink-0">
              <div className="pt-2.5 pb-1 flex justify-center" aria-hidden="true">
                <div className="ios-grabber" />
              </div>
              <div className="ios-glass-bar px-5 sm:px-6 py-3.5 border-b border-[#14213D]/10 flex items-center justify-between gap-3">
                <div>
                  <h2 className="lign-text-h2 font-bold text-[#14213D]">
                    {editingCourierId ? 'Modifier le livreur' : 'Nouveau livreur'}
                  </h2>
                  <p className="text-xs text-[#3A4966] mt-0.5">
                    Flotte interne LIGN Grand Abidjan · Protocole Zero-Touch.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCourierModalOpen(false)}
                  aria-label="Fermer"
                  className="w-9 h-9 rounded-full bg-[#14213D]/8 hover:bg-[#14213D]/15 text-[#14213D] flex items-center justify-center lign-transition"
                >
                  <X className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>
            </div>

            <form
              onSubmit={handleSubmitCourier}
              className="p-5 sm:p-6 pb-safe overflow-y-auto flex-1 space-y-4 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1.5">Nom complet *</label>
                  <input
                    type="text"
                    value={cFullName}
                    onChange={(e) => setCFullName(e.target.value)}
                    placeholder="Ex: Ouattara Aboubacar"
                    className="w-full px-3.5 py-2.5 border border-[#14213D]/18 papier-mache-bg rounded-[12px] focus:outline-none focus:border-[#14213D]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1.5">Matricule Flotte *</label>
                  <input
                    type="text"
                    value={cCode}
                    onChange={(e) => setCCode(e.target.value)}
                    placeholder="Flotte LIGN #12"
                    className="w-full px-3.5 py-2.5 border border-[#14213D]/18 papier-mache-bg font-mono-tabular rounded-[12px] focus:outline-none focus:border-[#14213D]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1.5">Téléphone WhatsApp *</label>
                  <input
                    type="tel"
                    value={cPhone}
                    onChange={(e) => setCPhone(e.target.value)}
                    placeholder="+225 07 00 00 00 00"
                    className="w-full px-3.5 py-2.5 border border-[#14213D]/18 papier-mache-bg font-mono-tabular rounded-[12px] focus:outline-none focus:border-[#14213D]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1.5">Véhicule</label>
                  <input
                    type="text"
                    value={cVehicle}
                    onChange={(e) => setCVehicle(e.target.value)}
                    placeholder="Moto Électrique"
                    className="w-full px-3.5 py-2.5 border border-[#14213D]/18 papier-mache-bg rounded-[12px] focus:outline-none focus:border-[#14213D]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold mb-1.5">Zone principale</label>
                  <select
                    value={cZone}
                    onChange={(e) => setCZone(e.target.value as DeliveryZoneId)}
                    className="w-full px-3 py-2.5 border border-[#14213D]/18 papier-mache-bg rounded-[12px] focus:outline-none focus:border-[#14213D]"
                  >
                    {DELIVERY_ZONES.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1.5">Vague</label>
                  <select
                    value={cWave}
                    onChange={(e) => setCWave(e.target.value as DeliveryWave)}
                    className="w-full px-3 py-2.5 border border-[#14213D]/18 papier-mache-bg rounded-[12px] focus:outline-none focus:border-[#14213D]"
                  >
                    <option value="VAGUE_11H00">Vague 11h00 GMT</option>
                    <option value="VAGUE_15H30">Vague 15h30 GMT</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1.5">Statut</label>
                  <select
                    value={cStatus}
                    onChange={(e) => setCStatus(e.target.value as CourierStatus)}
                    className="w-full px-3 py-2.5 border border-[#14213D]/18 papier-mache-bg rounded-[12px] focus:outline-none focus:border-[#14213D]"
                  >
                    {COURIER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2.5 p-3.5 rounded-[14px] border border-[#14213D]/12 papier-mache-card cursor-pointer">
                <input
                  type="checkbox"
                  checked={cCharterSigned}
                  onChange={(e) => setCCharterSigned(e.target.checked)}
                  className="accent-[#14213D]"
                />
                <span className="font-semibold text-[#14213D]">
                  Charte Livreur Zero-Touch signée (Zéro espèces & protocole OTP)
                </span>
              </label>

              {courierFormError && (
                <p className="text-xs font-semibold text-[#DC2626]">{courierFormError}</p>
              )}

              <div className="pt-3 border-t border-[#14213D]/10 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setCourierModalOpen(false)}
                  className="px-4 py-2.5 border border-[#14213D]/20 text-[#14213D] font-semibold rounded-[12px]"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] font-semibold rounded-[12px] shadow-[0_6px_16px_rgba(20,33,61,0.16)]"
                >
                  <Check className="w-4 h-4" strokeWidth={1.75} />
                  {editingCourierId ? 'Enregistrer les modifications' : 'Ajouter à la flotte'}
                </button>
              </div>
            </form>
          </SwipeableSheet>
        </div>
      )}
    </div>
  );
};
