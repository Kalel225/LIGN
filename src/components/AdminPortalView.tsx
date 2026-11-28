import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  Minus,
  Package,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Shirt,
  Trash2,
  TrendingUp,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  DELIVERY_ZONES,
  HERO_FEMALE_IMAGE,
  HERO_IMAGE,
  STUDIO_IMAGE_PRESETS,
} from '../data/catalog';
import {
  Courier,
  CourierStatus,
  DeliveryWave,
  DeliveryZoneId,
  HeroMannequinLook,
  Order,
  Product,
  ProductCategory,
} from '../types/lign';
import { formatFCFA } from '../utils/sonicBranding';
import { HeroMannequinStage } from './HeroMannequinStage';
import { PWAInstallButton } from './PWAInstallButton';

interface AdminPortalViewProps {
  orders: Order[];
  products: Product[];
  couriers: Courier[];
  heroMannequin: HeroMannequinLook;
  onSaveProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
  onAdjustProductStock: (productId: string, size: string, delta: number) => void;
  onSaveCourier: (courier: Courier) => void;
  onDeleteCourier: (courierId: string) => void;
  onAssignOrderCourier: (orderId: string, courierId: string) => void;
  onUpdateHeroMannequin: (next: HeroMannequinLook) => void;
}

type AdminTab = 'articles' | 'mannequin' | 'livreurs' | 'orders';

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
  orders,
  products,
  couriers,
  heroMannequin,
  onSaveProduct,
  onDeleteProduct,
  onAdjustProductStock,
  onSaveCourier,
  onDeleteCourier,
  onAssignOrderCourier,
  onUpdateHeroMannequin,
}) => {
  const [adminTab, setAdminTab] = useState<AdminTab>('articles');
  const [mannequinDraft, setMannequinDraft] = useState<HeroMannequinLook>(heroMannequin);
  const [editingMannequinIdx, setEditingMannequinIdx] = useState<0 | 1>(0);

  useEffect(() => {
    setMannequinDraft(heroMannequin);
  }, [heroMannequin]);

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
  const [pDropLabel, setPDropLabel] = useState('Stock Dépôt Abidjan');
  const [pComposition, setPComposition] = useState('');
  const [pFitNote, setPFitNote] = useState('');
  const [pImage, setPImage] = useState(STUDIO_IMAGE_PRESETS[0].src);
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

  // --- PRODUCT MODAL HANDLERS ---
  const openCreateProduct = () => {
    const nextNum = String(products.length + 101).padStart(3, '0');
    setEditingProductId(null);
    setPSku(`LIGN-CH-${nextNum}`);
    setPName('');
    setPCategory('Chaussures');
    setPPrice('48000');
    setPDropLabel('Stock Dépôt Abidjan');
    setPComposition('Matière sélectionnée et vérifiée au studio Abidjan.');
    setPFitNote('Coupe fidèle à la taille standard.');
    setPImage(STUDIO_IMAGE_PRESETS[0].src);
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
      const prefix = cat === 'Chaussures' ? 'CH' : cat === 'Vêtements' ? 'VT' : 'AC';
      const nextNum = String(products.length + 101).padStart(3, '0');
      setPSku(`LIGN-${prefix}-${nextNum}`);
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
        setPImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = pName.trim();
    const cleanSku = pSku.trim().toUpperCase();
    const parsedPrice = Number.parseInt(pPrice.replace(/\s+/g, ''), 10);

    if (!cleanName || !cleanSku) {
      setProductFormError('Renseignez le nom de l’article et son code SKU.');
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

    const existing = editingProductId
      ? products.find((p) => p.id === editingProductId)
      : undefined;

    const sizes = pStockRows.map((r) => r.size);
    const stockBySize: Record<string, number> = {};
    for (const row of pStockRows) {
      stockBySize[row.size] = Math.max(0, row.qty);
    }

    const saved: Product = {
      id: existing?.id || `art-${Date.now()}`,
      sku: cleanSku,
      name: cleanName,
      category: pCategory,
      priceFcfa: parsedPrice,
      composition: pComposition.trim() || 'Matière vérifiée Studio LIGN Abidjan.',
      fitNote: pFitNote.trim() || 'Coupe fidèle aux standards LIGN.',
      studioNote: existing?.studioNote || 'Capturé en studio Abidjan · 5600K · Stock physique vérifié',
      image: pImage.trim() || STUDIO_IMAGE_PRESETS[0].src,
      sizes,
      stockBySize,
      eligibleTryOn3070: pEligible3070,
      has360View: pHas360,
      dropLabel: pDropLabel.trim() || 'Stock Dépôt Abidjan',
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
      charterSigned: cCharterSigned,
      deliveriesCompleted: existing?.deliveriesCompleted ?? 0,
    };

    onSaveCourier(saved);
    setCourierModalOpen(false);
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
        {/* Header — Renamed simply to "Admin" + PWA install */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#BEB099]">
          <div className="flex flex-wrap items-end justify-between gap-3 md:block">
            <div>
              <p className="font-mono-tabular text-[11px] font-bold uppercase text-[#3A4966]">
                LIGN COMMERCE CI SARL · Gestion Centrale Abidjan
              </p>
              <div className="flex flex-wrap items-center gap-3 mt-1">
                <h1 className="lign-text-h1 font-extrabold text-[#14213D]">Admin</h1>
                <PWAInstallButton appLabel="LIGN Admin" startPath="/?app=admin" />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 papier-mache-card overflow-x-auto no-scrollbar max-w-full">
            <button
              type="button"
              onClick={() => setAdminTab('articles')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-none lign-transition whitespace-nowrap shrink-0 ${
                adminTab === 'articles'
                  ? 'bg-[#14213D] text-[#F5F1E8]'
                  : 'text-[#3A4966] hover:text-[#14213D]'
              }`}
            >
              <Package className="w-3.5 h-3.5" strokeWidth={1.5} />
              Articles ({products.length})
            </button>
            <button
              type="button"
              onClick={() => setAdminTab('mannequin')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-none lign-transition whitespace-nowrap shrink-0 ${
                adminTab === 'mannequin'
                  ? 'bg-[#14213D] text-[#F5F1E8]'
                  : 'text-[#3A4966] hover:text-[#14213D]'
              }`}
            >
              <Shirt className="w-3.5 h-3.5" strokeWidth={1.5} />
              Mannequin
            </button>
            <button
              type="button"
              onClick={() => setAdminTab('livreurs')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-none lign-transition whitespace-nowrap shrink-0 ${
                adminTab === 'livreurs'
                  ? 'bg-[#14213D] text-[#F5F1E8]'
                  : 'text-[#3A4966] hover:text-[#14213D]'
              }`}
            >
              <Users className="w-3.5 h-3.5" strokeWidth={1.5} />
              Livreurs ({couriers.length})
            </button>
            <button
              type="button"
              onClick={() => setAdminTab('orders')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-none lign-transition whitespace-nowrap shrink-0 ${
                adminTab === 'orders'
                  ? 'bg-[#14213D] text-[#F5F1E8]'
                  : 'text-[#3A4966] hover:text-[#14213D]'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" strokeWidth={1.5} />
              Commandes ({orders.length})
            </button>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          <div className="border border-[#BEB099] papier-mache-surface p-4 sm:p-5">
            <p className="text-[11px] text-[#3A4966]">Encaissé Électronique</p>
            <p className="font-mono-tabular text-base sm:text-lg font-bold text-[#15803D] mt-1">
              {formatFCFA(kpis.totalPaid)}
            </p>
          </div>
          <div className="border border-[#BEB099] papier-mache-surface p-4 sm:p-5">
            <p className="text-[11px] text-[#3A4966]">Soldes 30/70 en attente</p>
            <p className="font-mono-tabular text-base sm:text-lg font-bold text-[#B45309] mt-1">
              {formatFCFA(kpis.totalPending)}
            </p>
          </div>
          <div className="border border-[#BEB099] papier-mache-surface p-4 sm:p-5">
            <p className="text-[11px] text-[#3A4966]">Catalogue & Stock Dépôt</p>
            <p className="font-mono-tabular text-base sm:text-lg font-bold text-[#14213D] mt-1">
              {products.length} réf. · {kpis.totalStockUnits} u.
            </p>
          </div>
          <div className="border border-[#BEB099] papier-mache-surface p-4 sm:p-5">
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
                    className="w-4 h-4 text-[#3A4966] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    strokeWidth={1.5}
                  />
                  <input
                    type="text"
                    value={articleQuery}
                    onChange={(e) => setArticleQuery(e.target.value)}
                    placeholder="Rechercher par nom, SKU, catégorie…"
                    className="w-full pl-9 pr-3 py-2.5 border border-[#B4A68E] papier-mache-surface text-xs rounded-none focus:outline-none focus:border-[#14213D]"
                  />
                </div>

                <div className="flex items-center gap-1 p-1 papier-mache-card overflow-x-auto no-scrollbar">
                  {(['Tout', ...PRODUCT_CATEGORIES] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setArticleCategoryFilter(cat)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-none whitespace-nowrap shrink-0 lign-transition ${
                        articleCategoryFilter === cat
                          ? 'bg-[#14213D] text-[#F5F1E8]'
                          : 'text-[#3A4966] hover:text-[#14213D]'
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
                className="inline-flex items-center justify-center gap-2 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] px-4 py-2.5 text-xs font-semibold rounded-none lign-transition whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" strokeWidth={1.75} />
                Nouvel article
              </button>
            </div>

            {/* Product Management Grid */}
            {filteredProducts.length === 0 ? (
              <div className="border border-[#BEB099] papier-mache-surface p-8 text-center text-xs text-[#3A4966]">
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
                      className="border border-[#BEB099] papier-mache-surface flex flex-col justify-between"
                    >
                      <div className="p-4 sm:p-5 space-y-4">
                        {/* Top Info + Thumbnail */}
                        <div className="flex items-start gap-3.5">
                          <img
                            src={product.image}
                            alt={product.name}
                            referrerPolicy="no-referrer"
                            className="w-16 h-20 object-cover papier-mache-card border border-[#BEB099] shrink-0"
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
                            </div>
                            <p className="font-mono-tabular text-sm font-bold text-[#14213D] mt-1.5">
                              {formatFCFA(product.priceFcfa)}
                            </p>
                          </div>
                        </div>

                        {/* Interactive Stock Controls per Size */}
                        <div className="pt-3 border-t border-[#BEB099] space-y-2">
                          <p className="text-[11px] font-semibold text-[#3A4966]">
                            Stock rapide par taille (dépôt Cocody)
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {product.sizes.map((sz) => {
                              const qty = product.stockBySize[sz] ?? 0;
                              return (
                                <div
                                  key={sz}
                                  className="inline-flex items-center border border-[#B4A68E] papier-mache-card text-[11px] font-mono-tabular"
                                >
                                  <button
                                    type="button"
                                    aria-label={`Retirer 1 stock taille ${sz}`}
                                    onClick={() => onAdjustProductStock(product.id, sz, -1)}
                                    disabled={qty <= 0}
                                    className="px-1.5 py-1 hover:bg-[#14213D] hover:text-[#F5F1E8] disabled:opacity-35 rounded-none"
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
                                    className="px-1.5 py-1 hover:bg-[#14213D] hover:text-[#F5F1E8] rounded-none"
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
                      <div className="px-4 sm:px-5 py-3 border-t border-[#BEB099] papier-mache-card/60 flex items-center justify-between gap-2">
                        {isDeleting ? (
                          <div className="flex items-center justify-between gap-2 w-full text-xs">
                            <span className="font-semibold text-[#DC2626]">Supprimer ?</span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteProductId(null)}
                                className="px-2.5 py-1.5 border border-[#B4A68E] papier-mache-surface text-[#14213D] font-semibold rounded-none"
                              >
                                Annuler
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteProduct(product.id);
                                  setConfirmDeleteProductId(null);
                                }}
                                className="px-2.5 py-1.5 bg-[#DC2626] text-white font-semibold rounded-none"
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
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#14213D] text-[#14213D] hover:bg-[#14213D] hover:text-[#F5F1E8] text-xs font-semibold rounded-none lign-transition"
                            >
                              <Edit3 className="w-3.5 h-3.5" strokeWidth={1.5} />
                              Modifier
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteProductId(product.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#3A4966] hover:text-[#DC2626] rounded-none lign-transition"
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
                    className="w-4 h-4 text-[#3A4966] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    strokeWidth={1.5}
                  />
                  <input
                    type="text"
                    value={courierQuery}
                    onChange={(e) => setCourierQuery(e.target.value)}
                    placeholder="Rechercher par nom, matricule, téléphone…"
                    className="w-full pl-9 pr-3 py-2.5 border border-[#B4A68E] papier-mache-surface text-xs rounded-none focus:outline-none focus:border-[#14213D]"
                  />
                </div>

                <div className="flex items-center gap-1 p-1 papier-mache-card overflow-x-auto no-scrollbar">
                  {(['TOUS', ...COURIER_STATUSES] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setCourierStatusFilter(st)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-none whitespace-nowrap shrink-0 lign-transition ${
                        courierStatusFilter === st
                          ? 'bg-[#14213D] text-[#F5F1E8]'
                          : 'text-[#3A4966] hover:text-[#14213D]'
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
                className="inline-flex items-center justify-center gap-2 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] px-4 py-2.5 text-xs font-semibold rounded-none lign-transition whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" strokeWidth={1.75} />
                Nouveau livreur
              </button>
            </div>

            {/* Drivers Grid */}
            {filteredCouriers.length === 0 ? (
              <div className="border border-[#BEB099] papier-mache-surface p-8 text-center text-xs text-[#3A4966]">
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
                      className="border border-[#BEB099] papier-mache-surface flex flex-col justify-between"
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
                            className={`px-2 py-1 text-[11px] font-mono-tabular font-bold border papier-mache-bg rounded-none ${statusTone(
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

                        <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-[#BEB099] text-xs">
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

                        <div className="pt-3 border-t border-[#BEB099] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <span className="font-mono-tabular text-[#3A4966]">
                            Courses actives : <strong className="text-[#14213D]">{assignedOrdersCount}</strong> ·
                            Total OTP : <strong className="text-[#14213D]">{courier.deliveriesCompleted}</strong>
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              onSaveCourier({ ...courier, charterSigned: !courier.charterSigned })
                            }
                            className={`inline-flex items-center gap-1 font-semibold rounded-none ${
                              courier.charterSigned ? 'text-[#15803D]' : 'text-[#B45309]'
                            }`}
                          >
                            <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.5} />
                            {courier.charterSigned ? 'Charte signée' : 'Charte en attente'}
                          </button>
                        </div>
                      </div>

                      {/* Card Footer Actions */}
                      <div className="px-4 sm:px-5 py-3 border-t border-[#BEB099] papier-mache-card/60 flex items-center justify-between gap-2">
                        {isDeleting ? (
                          <div className="flex items-center justify-between gap-2 w-full text-xs">
                            <span className="font-semibold text-[#DC2626]">Retirer ce livreur ?</span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteCourierId(null)}
                                className="px-2.5 py-1.5 border border-[#B4A68E] papier-mache-surface text-[#14213D] font-semibold rounded-none"
                              >
                                Annuler
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteCourier(courier.id);
                                  setConfirmDeleteCourierId(null);
                                }}
                                className="px-2.5 py-1.5 bg-[#DC2626] text-white font-semibold rounded-none"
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
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#14213D] text-[#14213D] hover:bg-[#14213D] hover:text-[#F5F1E8] text-xs font-semibold rounded-none lign-transition"
                            >
                              <Edit3 className="w-3.5 h-3.5" strokeWidth={1.5} />
                              Modifier
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCourierId(courier.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#3A4966] hover:text-[#DC2626] rounded-none lign-transition"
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
          <div className="border border-[#BEB099] papier-mache-surface overflow-hidden">
            <div className="px-4 sm:px-6 py-4 border-b border-[#BEB099]">
              <h2 className="lign-text-h2 font-bold text-[#14213D]">
                Registre Central des Commandes & Dispatch
              </h2>
              <p className="text-xs text-[#3A4966] mt-0.5">
                Affectez chaque commande à un livreur de la flotte et suivez les encaissements Wave
                / Mobile Money.
              </p>
            </div>

            {/* Mobile Stacked Cards */}
            <div className="md:hidden divide-y divide-[#BEB099]">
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
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#BEB099]/60">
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
                  <div className="pt-2 border-t border-[#BEB099]/60">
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
                      className="w-full px-2.5 py-2 border border-[#B4A68E] papier-mache-bg text-xs font-medium rounded-none"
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
                  <tr className="papier-mache-card border-b border-[#BEB099] text-[#3A4966]">
                    <th className="py-3 px-4 font-semibold">Commande</th>
                    <th className="py-3 px-4 font-semibold">Client & WhatsApp</th>
                    <th className="py-3 px-4 font-semibold">Zone / Vague</th>
                    <th className="py-3 px-4 font-semibold">Livreur affecté</th>
                    <th className="py-3 px-4 font-semibold">Encaissé</th>
                    <th className="py-3 px-4 font-semibold">Solde Dû</th>
                    <th className="py-3 px-4 font-semibold">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#BEB099]">
                  {orders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#D2C5AF]/40">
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
                          className="px-2.5 py-1.5 border border-[#B4A68E] papier-mache-bg text-xs font-medium rounded-none max-w-[220px]"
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
        )}

        {/* ============================================================
            TAB 4: MANNEQUINS PAGE PRINCIPALE (HOMME & FEMME)
            ============================================================ */}
        {adminTab === 'mannequin' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* LEFT 6 COLS: CONFIGURATION FORM */}
            <div className="lg:col-span-6 border border-[#BEB099] papier-mache-surface p-5 sm:p-6 space-y-5 text-xs">
              <div className="pb-4 border-b border-[#BEB099] space-y-3">
                <div>
                  <h2 className="lign-text-h2 font-bold text-[#14213D]">
                    Mannequins Exposés — Page Principale
                  </h2>
                  <p className="text-xs text-[#3A4966] mt-1">
                    Configurez les tenues Studio exactes du mannequin homme (01) et du mannequin
                    femme (02).
                  </p>
                </div>
                <div className="inline-flex items-center gap-1 p-1 papier-mache-card">
                  <button
                    type="button"
                    onClick={() => setEditingMannequinIdx(0)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-none lign-transition ${
                      editingMannequinIdx === 0
                        ? 'bg-[#14213D] text-[#F5F1E8]'
                        : 'text-[#3A4966] hover:text-[#14213D]'
                    }`}
                  >
                    01 · Mannequin Homme
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingMannequinIdx(1)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-none lign-transition ${
                      editingMannequinIdx === 1
                        ? 'bg-[#14213D] text-[#F5F1E8]'
                        : 'text-[#3A4966] hover:text-[#14213D]'
                    }`}
                  >
                    02 · Mannequin Femme
                  </button>
                </div>
              </div>

              {/* Photo du mannequin actif */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-semibold text-[#14213D]">
                    Photo du mannequin ({editingMannequinIdx === 0 ? 'Homme' : 'Femme'})
                  </label>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#14213D] text-[#F5F1E8] font-semibold cursor-pointer rounded-none">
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
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#B4A68E] text-[#14213D] hover:bg-[#DDD3C2] font-semibold rounded-none"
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
                  className="w-full px-3 py-2 border border-[#B4A68E] papier-mache-bg font-mono-tabular text-[11px] rounded-none"
                />
              </div>

              {/* Vêtement Haut */}
              <div className="space-y-1.5">
                <label className="block font-semibold text-[#14213D]">
                  01 · Vêtement Haut exposé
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
                  className="w-full px-3 py-2.5 border border-[#B4A68E] papier-mache-bg rounded-none focus:outline-none focus:border-[#14213D]"
                >
                  <option value="">Aucun vêtement haut</option>
                  {apparelProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.sku} — {p.name} ({formatFCFA(p.priceFcfa)})
                    </option>
                  ))}
                </select>
              </div>

              {/* Accessoire : Montre (Homme) ou Sac (Femme) */}
              <div className="space-y-1.5">
                <label className="block font-semibold text-[#14213D]">
                  {editingMannequinIdx === 0 ? '02 · Montre exposée' : '02 · Sac / Accessoire exposé'}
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
                  className="w-full px-3 py-2.5 border border-[#B4A68E] papier-mache-bg rounded-none focus:outline-none focus:border-[#14213D]"
                >
                  <option value="">Aucun accessoire</option>
                  {accessoryProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.sku} — {p.name} ({formatFCFA(p.priceFcfa)})
                    </option>
                  ))}
                </select>
              </div>

              {/* Vêtement Bas */}
              <div className="space-y-1.5">
                <label className="block font-semibold text-[#14213D]">
                  03 · Vêtement Bas exposé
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
                  className="w-full px-3 py-2.5 border border-[#B4A68E] papier-mache-bg rounded-none focus:outline-none focus:border-[#14213D]"
                >
                  <option value="">Aucun vêtement bas</option>
                  {apparelProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.sku} — {p.name} ({formatFCFA(p.priceFcfa)})
                    </option>
                  ))}
                </select>
              </div>

              {/* Chaussures */}
              <div className="space-y-1.5">
                <label className="block font-semibold text-[#14213D]">
                  04 · Chaussures exposées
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
                  className="w-full px-3 py-2.5 border border-[#B4A68E] papier-mache-bg rounded-none focus:outline-none focus:border-[#14213D]"
                >
                  <option value="">Aucune chaussure</option>
                  {shoeProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.sku} — {p.name} ({formatFCFA(p.priceFcfa)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-3 border-t border-[#BEB099] flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setMannequinDraft(heroMannequin)}
                  className="px-4 py-2.5 border border-[#B4A68E] text-[#14213D] font-semibold rounded-none"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateHeroMannequin(mannequinDraft)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] font-semibold rounded-none lign-transition"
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
      </div>

      {/* ============================================================
          MODAL CRÉER / MODIFIER UN ARTICLE
          ============================================================ */}
      {productModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#14213D]/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onClick={() => setProductModalOpen(false)}
        >
          <div
            className="papier-mache-surface w-full max-w-2xl h-[94dvh] sm:h-auto sm:max-h-[90dvh] border-t sm:border border-[#BEB099] flex flex-col overflow-hidden text-[#14213D]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 sm:px-6 py-4 border-b border-[#BEB099] flex items-center justify-between gap-3 shrink-0">
              <div>
                <h2 className="lign-text-h2 font-bold text-[#14213D]">
                  {editingProductId ? 'Modifier l’article' : 'Nouvel article'}
                </h2>
                <p className="text-xs text-[#3A4966] mt-0.5">
                  Synchronisé instantanément avec le Studio et le dépôt Abidjan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                aria-label="Fermer"
                className="p-2 text-[#14213D] hover:bg-[#D2C5AF] rounded-none"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>

            <form
              onSubmit={handleSubmitProduct}
              className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1.5">Nom de l’article *</label>
                  <input
                    type="text"
                    value={pName}
                    onChange={(e) => setPName(e.target.value)}
                    placeholder="Ex: Mocassin Architecture Cuir Noir"
                    className="w-full px-3 py-2.5 border border-[#B4A68E] papier-mache-bg rounded-none focus:outline-none focus:border-[#14213D]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1.5">Code SKU *</label>
                  <input
                    type="text"
                    value={pSku}
                    onChange={(e) => setPSku(e.target.value)}
                    placeholder="LIGN-CH-104"
                    className="w-full px-3 py-2.5 border border-[#B4A68E] papier-mache-bg font-mono-tabular rounded-none focus:outline-none focus:border-[#14213D]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold mb-1.5">Catégorie</label>
                  <select
                    value={pCategory}
                    onChange={(e) => handleCategoryChangeInForm(e.target.value as ProductCategory)}
                    className="w-full px-3 py-2.5 border border-[#B4A68E] papier-mache-bg rounded-none focus:outline-none focus:border-[#14213D]"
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
                    className="w-full px-3 py-2.5 border border-[#B4A68E] papier-mache-bg font-mono-tabular rounded-none focus:outline-none focus:border-[#14213D]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1.5">Étiquette Drop</label>
                  <input
                    type="text"
                    value={pDropLabel}
                    onChange={(e) => setPDropLabel(e.target.value)}
                    className="w-full px-3 py-2.5 border border-[#B4A68E] papier-mache-bg rounded-none focus:outline-none focus:border-[#14213D]"
                  />
                </div>
              </div>

              {/* Image Selection: Studio Presets + URL + File Upload */}
              <div className="space-y-2.5 border border-[#BEB099] papier-mache-card p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold">Visuel Studio de l’article</span>
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#14213D] text-[#F5F1E8] font-semibold cursor-pointer rounded-none">
                    <Upload className="w-3.5 h-3.5" strokeWidth={1.5} />
                    Importer une photo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {STUDIO_IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset.src}
                      type="button"
                      onClick={() => setPImage(preset.src)}
                      className={`p-1 border rounded-none text-left ${
                        pImage === preset.src
                          ? 'border-[#14213D] bg-[#14213D] text-[#F5F1E8]'
                          : 'border-[#B4A68E] papier-mache-surface text-[#14213D]'
                      }`}
                    >
                      <img
                        src={preset.src}
                        alt={preset.label}
                        className="w-full aspect-square object-cover"
                      />
                      <span className="block text-[10px] truncate mt-1 px-0.5">{preset.label}</span>
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  value={pImage}
                  onChange={(e) => setPImage(e.target.value)}
                  placeholder="Ou coller une URL d’image…"
                  className="w-full px-3 py-2 border border-[#B4A68E] papier-mache-surface font-mono-tabular text-[11px] rounded-none"
                />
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
              <div className="space-y-3 border border-[#BEB099] papier-mache-card p-3.5">
                <p className="font-semibold">Tailles / Pointures & Stock Dépôt</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {pStockRows.map((row, idx) => (
                    <div
                      key={row.size}
                      className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 border border-[#B4A68E] papier-mache-surface"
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
                          className="w-12 px-1.5 py-0.5 border border-[#B4A68E] papier-mache-bg font-mono-tabular text-center rounded-none"
                        />
                        <button
                          type="button"
                          aria-label={`Supprimer taille ${row.size}`}
                          onClick={() =>
                            setPStockRows((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="p-1 text-[#3A4966] hover:text-[#DC2626] rounded-none"
                        >
                          <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#BEB099]">
                  <input
                    type="text"
                    value={newSizeLabel}
                    onChange={(e) => setNewSizeLabel(e.target.value)}
                    placeholder="Taille (ex: 46, XXL)"
                    className="flex-1 min-w-[120px] px-2.5 py-1.5 border border-[#B4A68E] papier-mache-surface rounded-none"
                  />
                  <input
                    type="number"
                    min={0}
                    value={newSizeQty}
                    onChange={(e) => setNewSizeQty(e.target.value)}
                    placeholder="Qté"
                    className="w-20 px-2.5 py-1.5 border border-[#B4A68E] papier-mache-surface font-mono-tabular rounded-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddSizeRow}
                    className="px-3 py-1.5 bg-[#14213D] text-[#F5F1E8] font-semibold rounded-none"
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
                    className="w-full px-3 py-2 border border-[#B4A68E] papier-mache-bg rounded-none focus:outline-none focus:border-[#14213D]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1.5">Coupe & Conseil</label>
                  <textarea
                    rows={2}
                    value={pFitNote}
                    onChange={(e) => setPFitNote(e.target.value)}
                    className="w-full px-3 py-2 border border-[#B4A68E] papier-mache-bg rounded-none focus:outline-none focus:border-[#14213D]"
                  />
                </div>
              </div>

              {productFormError && (
                <p className="text-xs font-semibold text-[#DC2626]">{productFormError}</p>
              )}

              <div className="pt-3 border-t border-[#BEB099] flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="px-4 py-2.5 border border-[#B4A68E] text-[#14213D] font-semibold rounded-none"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] font-semibold rounded-none"
                >
                  <Check className="w-4 h-4" strokeWidth={1.75} />
                  {editingProductId ? 'Enregistrer les modifications' : 'Publier dans le Studio'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================
          MODAL CRÉER / MODIFIER UN LIVREUR
          ============================================================ */}
      {courierModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#14213D]/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onClick={() => setCourierModalOpen(false)}
        >
          <div
            className="papier-mache-surface w-full max-w-xl h-[92dvh] sm:h-auto sm:max-h-[90dvh] border-t sm:border border-[#BEB099] flex flex-col overflow-hidden text-[#14213D]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 sm:px-6 py-4 border-b border-[#BEB099] flex items-center justify-between gap-3 shrink-0">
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
                className="p-2 text-[#14213D] hover:bg-[#D2C5AF] rounded-none"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>

            <form
              onSubmit={handleSubmitCourier}
              className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1.5">Nom complet *</label>
                  <input
                    type="text"
                    value={cFullName}
                    onChange={(e) => setCFullName(e.target.value)}
                    placeholder="Ex: Ouattara Aboubacar"
                    className="w-full px-3 py-2.5 border border-[#B4A68E] papier-mache-bg rounded-none focus:outline-none focus:border-[#14213D]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1.5">Matricule Flotte *</label>
                  <input
                    type="text"
                    value={cCode}
                    onChange={(e) => setCCode(e.target.value)}
                    placeholder="Flotte LIGN #12"
                    className="w-full px-3 py-2.5 border border-[#B4A68E] papier-mache-bg font-mono-tabular rounded-none focus:outline-none focus:border-[#14213D]"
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
                    className="w-full px-3 py-2.5 border border-[#B4A68E] papier-mache-bg font-mono-tabular rounded-none focus:outline-none focus:border-[#14213D]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1.5">Véhicule</label>
                  <input
                    type="text"
                    value={cVehicle}
                    onChange={(e) => setCVehicle(e.target.value)}
                    placeholder="Moto Électrique"
                    className="w-full px-3 py-2.5 border border-[#B4A68E] papier-mache-bg rounded-none focus:outline-none focus:border-[#14213D]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold mb-1.5">Zone principale</label>
                  <select
                    value={cZone}
                    onChange={(e) => setCZone(e.target.value as DeliveryZoneId)}
                    className="w-full px-3 py-2.5 border border-[#B4A68E] papier-mache-bg rounded-none focus:outline-none focus:border-[#14213D]"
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
                    className="w-full px-3 py-2.5 border border-[#B4A68E] papier-mache-bg rounded-none focus:outline-none focus:border-[#14213D]"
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
                    className="w-full px-3 py-2.5 border border-[#B4A68E] papier-mache-bg rounded-none focus:outline-none focus:border-[#14213D]"
                  >
                    {COURIER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2.5 p-3 border border-[#BEB099] papier-mache-card cursor-pointer">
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

              <div className="pt-3 border-t border-[#BEB099] flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setCourierModalOpen(false)}
                  className="px-4 py-2.5 border border-[#B4A68E] text-[#14213D] font-semibold rounded-none"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] font-semibold rounded-none"
                >
                  <Check className="w-4 h-4" strokeWidth={1.75} />
                  {editingCourierId ? 'Enregistrer les modifications' : 'Ajouter à la flotte'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
