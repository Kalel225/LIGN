export type ProductCategory = 'Chaussures' | 'Vêtements' | 'Accessoires';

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
  sizes: string[];
  stockBySize: Record<string, number>;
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

export type CourierStatus = 'ACTIF' | 'EN_TOURNÉE' | 'PAUSE' | 'SUSPENDU';

export interface Courier {
  id: string;
  code: string;
  fullName: string;
  phone: string;
  vehicle: string;
  zone: DeliveryZoneId;
  wave: DeliveryWave;
  status: CourierStatus;
  charterSigned: boolean;
  deliveriesCompleted: number;
}

export interface Order {
  id: string;
  magicCode: string;
  createdAt: string;
  customerName: string;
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
  chatLockedAt?: string;
  sealVerified: boolean;
  courierId?: string;
  courierName: string;
  courierVehicle: string;
  tryOnStartedAt?: number;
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
  image: string;
  topProductId: string;
  bottomProductId: string;
  accessoryProductId: string;
  shoeProductId: string;
}

export interface HeroMannequinLook {
  image: string;
  topProductId: string;
  bottomProductId: string;
  watchProductId: string;
  shoeProductId: string;
  female: FemaleMannequinLook;
}

export type AppView = 'storefront' | 'tracking' | 'admin' | 'livreur' | 'hub';

export type LegalDocKey = 'mentions' | 'cgv' | 'artci' | 'image_rights' | 'charter_livreur';
