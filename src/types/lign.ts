export type ProductCategory = 'Chaussures' | 'Vêtements' | 'Accessoires';

export type OutOfStockBehavior = 'SHOW_OUT_OF_STOCK' | 'HIDE_FROM_STORE';

export interface ProductAngle {
  index: string;
  label: string;
  spec: string;
  zoomClass: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  priceFcfa: number;
  composition: string;
  fitNote: string;
  studioNote: string;
  image: string;
  gallery?: string[];
  sizes: string[];
  stockBySize: Record<string, number>;
  outOfStockBehavior?: OutOfStockBehavior;
  eligibleTryOn3070: boolean;
  has360View: boolean;
  angles: ProductAngle[];
  dropLabel: string;
}

export interface CartItem {
  cartKey: string;
  product: Product;
  size: string;
  quantity: number;
  isTryOn3070: boolean;
  backupSize?: string;
}

export type DeliveryZoneId = 'ZONE_1' | 'ZONE_2' | 'ZONE_3' | 'ZONE_4';

export interface DeliveryZone {
  id: DeliveryZoneId;
  label: string;
  communes: string[];
}

export type DeliveryWave = 'VAGUE_11H00' | 'VAGUE_15H30';

export type PaymentProvider =
  | 'Wave'
  | 'Orange Money'
  | 'MTN MoMo'
  | 'Moov Money'
  | 'Visa / Mastercard';

export type OrderStatus =
  | 'PREPARING_WAREHOUSE'
  | 'OUT_FOR_DELIVERY'
  | 'TRYON_IN_PROGRESS'
  | 'DELIVERED_OTP'
  | 'REFUSED_AFTER_TRYON'
  | 'REFUSED_DEFECT_AT_DOOR'
  | 'FAILED_ABSENT';

export interface ChatMessage {
  id: string;
  sender: 'CLIENT' | 'LIVREUR' | 'SYSTEM';
  text: string;
  timestamp: string;
}

export interface SavTicket {
  id: string;
  sku: string;
  type: 'EXCHANGE_48H' | 'STORE_CREDIT_PLUS_10' | 'TRYON_DEPOSIT_CREDIT';
  status: 'ENREGISTRÉE' | 'AVOIR_CRÉDITÉ';
  creditAmountFcfa: number;
  createdAt: string;
  note: string;
}

export interface SavMessage {
  id: string;
  sender: 'CLIENT' | 'AI' | 'ADMIN';
  text: string;
  timestamp: string;
  photoUrl?: string;
}

export interface SavConversation {
  orderId: string;
  customerName: string;
  whatsapp: string;
  aiAssisted: boolean;
  needsHumanEscalation: boolean;
  aiSummary: string;
  status: 'OPEN' | 'ESCALATED' | 'RESOLVED';
  updatedAt: string;
  messages: SavMessage[];
}

export interface DeliveryRating {
  score: number;
  criteria: string[];
  comment?: string;
  createdAt: string;
}

export interface ClientProfileMetrics {
  phoneKey: string;
  customerName?: string;
  email?: string;
  newsletterOptIn?: boolean;
  ratingAvg: number;
  ratingCount: number;
  forceFullPrepay: boolean;
}

export interface SharedCart {
  token: string;
  createdAt: number;
  expiresAt: number;
  creatorName: string;
  creatorWhatsapp: string;
  zone: DeliveryZoneId;
  commune: string;
  landmark: string;
  wave: DeliveryWave;
  items: CartItem[];
  status: 'ACTIVE' | 'PAID';
  paidByName?: string;
  paidOrderId?: string;
}

export type CourierStatus = 'ACTIF' | 'EN_TOURNÉE' | 'PAUSE' | 'SUSPENDU';

export type CourierApprovalStatus = 'PENDING' | 'APPROVED' | 'SUSPENDED';

export interface Courier {
  id: string;
  code: string;
  fullName: string;
  phone: string;
  vehicle: string;
  zone: DeliveryZoneId;
  wave: DeliveryWave;
  status: CourierStatus;
  approvalStatus?: CourierApprovalStatus;
  charterSigned: boolean;
  deliveriesCompleted: number;
  ratingAvg?: number;
  ratingCount?: number;
  offlineSmsUsageCount?: number;
  dailyEarningsFcfa?: number;
}

export interface Order {
  id: string;
  magicCode: string;
  createdAt: string;
  customerName: string;
  customerEmail?: string;
  whatsapp: string;
  zone: DeliveryZoneId;
  commune: string;
  landmark: string;
  wave: DeliveryWave;
  paymentProvider: PaymentProvider;
  providerTxId: string;
  items: CartItem[];
  totalFcfa: number;
  creditAppliedFcfa: number;
  amountPaidFcfa: number;
  amountDueFcfa: number;
  isTryOn3070: boolean;
  status: OrderStatus;
  otpCode: string;
  otpValidatedAt?: string;
  deliveryQrToken?: string;
  deliveryShortCode?: string;
  otpStepVerified?: boolean;
  qrVerifiedAt?: string;
  smsOfflineFallbackUsed?: boolean;
  smsOfflineOtpCode?: string;
  smsOfflineTriggeredAt?: string;
  depotPackagesChecked?: boolean;
  chatLockedAt?: string;
  sealVerified: boolean;
  courierId?: string;
  courierName: string;
  courierVehicle: string;
  tryOnStartedAt?: number;
  returnReason?: 'REFUSED_AFTER_TRYON' | 'REFUSED_DEFECT_AT_DOOR';
  returnProofPhotoUrl?: string;
  boxesReturnedIntact?: boolean;
  clientRating?: DeliveryRating;
  courierRating?: DeliveryRating;
  paidByThirdParty?: boolean;
  payerName?: string;
  payerPhone?: string;
  absenceProof?: {
    timestamp: string;
    gps: string;
    landmarkNote: string;
    redeliveryFeePaid: boolean;
  };
  chatMessages: ChatMessage[];
  savTicket?: SavTicket;
}

export interface FemaleMannequinLook {
  title?: string;
  image: string;
  topProductId: string;
  bottomProductId: string;
  accessoryProductId: string;
  shoeProductId: string;
}

export interface HeroMannequinLook {
  title?: string;
  image: string;
  topProductId: string;
  bottomProductId: string;
  watchProductId: string;
  shoeProductId: string;
  female: FemaleMannequinLook;
}

export type HeroBannerTheme = 'NAVY_EMERALD' | 'BEIGE_NAVY' | 'EMERALD_NAVY' | 'NAVY_CREAM';

export type StudioFilter = 'Tout' | 'Nouveautés' | 'Best-sellers' | ProductCategory;

export type HeroBannerAction = 'NONE' | StudioFilter;

export interface HeroBannerItem {
  id: string;
  stamp: string;
  title: string;
  subtitle: string;
  theme: HeroBannerTheme;
  actionCategory: HeroBannerAction;
  active: boolean;
  popupTitle?: string;
  popupDescription?: string;
  popupPoints?: string[];
  popupCtaLabel?: string;
}

export interface HeroBannerConfig {
  intervalMs: number;
  items: HeroBannerItem[];
}

export type AppView = 'storefront' | 'tracking' | 'admin' | 'livreur' | 'hub';

export type LegalDocKey = 'mentions' | 'cgv' | 'artci' | 'image_rights' | 'charter_livreur';
