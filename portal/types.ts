
export type FittingPreference = 'Tight' | 'Regular' | 'Loose' | 'Relax Fit';

// New Design Types
export type NeckStyle = 'Round' | 'V-Neck' | 'Ban/Collar' | 'Boat' | 'Square' | 'Sweetheart' | 'Halter' | 'Keyhole' | 'High Neck';
export type SleeveStyle = 'Straight' | 'Bell' | 'Cuff' | 'Half' | 'Slit' | 'Button' | 'Cape' | 'Frilled/Ruffle';
export type DamanStyle = 'Straight' | 'Round';
export type TrouserStyle = 'Straight Cut' | 'Churidar' | 'Patiala' | 'Trouser/Pant' | 'Palazzo' | 'Bootcut' | 'Bell Bottom' | 'Cigarette' | 'Tapered' | 'Dhoti' | 'Sharara' | 'Gharara' | 'Shalwar' | 'Simple';

// --- ORDER MANAGEMENT TYPES ---
export type OrderStatus = 'Pending' | 'In Progress' | 'Ready' | 'Delivered' | 'Cancelled';
export type OrderCategory = 'Stitching' | 'Alteration' | 'Ready Made';
export type PaymentStatus = 'Unpaid' | 'Partial' | 'Paid';
export type PaymentMethod = 'Cash' | 'Card' | 'Bank Transfer';


// New: Dress Types for Inventory - Categorized List
export type DressType =
  // Traditional & Formal
  | 'Shalwar Kameez' | 'Simple Shalwar Kameez' | 'Embroidered Formal Suit' | 'Anarkali Suit/Frock'
  | 'Gharara' | 'Sharara' | 'Patiala Suit' | 'Peshwas' | 'Lehenga/Lehenga Choli' | 'Sharara Lehenga'
  | 'Jacket Lehenga' | 'Farshi Pajama' | 'Churidar Pajama' | 'Kurta (Traditional)'
  // Modern & Fusion
  | 'Kurti/Tunic' | 'Straight Cut Suit' | 'A-Line Kurta' | 'Angrakha' | 'Cape Suit' | 'High-Low Hem'
  | 'Peplum Top' | 'Crop Top & Skirt' | 'Shirt-Style Kurta' | 'Pantsuit' | 'Gown (Bridal/Formal)'
  | 'Dhoti Suit' | 'Jumpsuit' | 'Waistcoat w/ Pants'
  // Dress Categories
  | 'Maxi Dress' | 'Frock (Casual)' | 'Shirt Dress' | 'Wrap Dress'
  // Coord Sets
  | '2-Piece Coord Set' | '3-Piece Coord Set' | 'Skirt & Top Set' | 'Palazzo & Top Set'
  // Regional
  | 'Sindhi Suit' | 'Balochi Dress' | 'Punjabi Phulkari' | 'Pashtun/Afghani' | 'Kashmiri Pheran'
  // General/Legacy
  | 'Normal Dress' | 'Double Dress' | 'Velvet Dress' | 'Kat Dana Dress' | 'Abaya' | 'Other';

export interface DesignSnapshot {
  neckStyle: NeckStyle;
  neckSlit: boolean;
  neckLoopButton: boolean;
  neckOverlap: boolean;
  sleeveStyle: SleeveStyle;
  sleeveFull: boolean;
  damanStyle: DamanStyle;
  damanPlates: boolean;
  damanLace: boolean;
  paymentStatus?: PaymentStatus;     // ✅ ADD
  paymentMethod?: PaymentMethod;     // ✅ ADD
  advanceAmount?: number;
  chakDesign: string;
  trouserPlates: boolean;
  paunchaLace: boolean;

  // Detailed Design Notes
  laceNote: string;   // e.g. "Zigzag 2.5 yards"
  pipingNote: string; // e.g. "Blue Shamoz"
  pintexNote: string; // e.g. "3 lines vertical"
  tasselsNote: string; // New: Tassels/Latkan details

  title?: string;
  imageUrl?: string;
  referenceImage?: string; // New: Specific image for this order
  notes: string;
}

export interface Order {
  id: string;

  customerId: string;
  customerName: string;

  category: OrderCategory;
  dressType?: string;

  status: OrderStatus;
  description: string;
  price: number;
  dueDate: string;

  // ✅ PAYMENT (FIXES ALL ERRORS)
  paymentStatus?: PaymentStatus;          // Unpaid | Partial | Paid
  paymentMethod?: PaymentMethod | null;   // Cash | Card | Bank Transfer
  advanceAmount?: number;
  paidAmount?: number;
  // number

  // Design
  designSnapshot?: DesignSnapshot;

  // Staff
  staffId?: string;
  stitchingCost?: number;

  // User Order Tracking
  createdByUserId?: string;  // FK to users table if created by user
  orderSource?: 'admin' | 'user';  // Track order origin

  // Design & Measurements
  designId?: string;
  measurementId?: string;

  createdAt: number;
  updatedAt: number;
}


export interface ShirtMeasurements {
  shoulder: string;
  chest: string;
  waist: string;
  hip: string;
  lengthFront: string;
  lengthBack: string;
  daman: string; // Daman Width Measurement
  armhole: string;
  sleeveLength: string;
  bicep: string;
  cuffWidth: string;
  neckWidth: string;
  neckDepthFront: string;
  neckDepthBack: string;
  slitLength: string; // Chak Length
  bustPoint: string;
  bustPointToBustPoint: string;
  fabricType: string;

  // Design Fields
  neckStyle: NeckStyle;
  neckSlit: boolean;       // New: Slit in neck
  neckLoopButton: boolean; // New: Loop Button
  neckOverlap: boolean;    // New: Overlap

  sleeveStyle: SleeveStyle;
  sleeveFull: boolean;     // New: Full sleeves toggle

  damanStyle: DamanStyle;
  damanPlates: boolean;    // New: Plates on Daman
  damanLace: boolean;      // New: Lace on Daman

  chakDesign: string;      // New: Simple, Lace, Piping, etc.

  // Detailed Design Notes
  laceNote: string;   // e.g. "Zigzag 2.5 yards"
  pipingNote: string; // e.g. "Blue Shamoz"
  pintexNote: string; // e.g. "3 lines vertical"
  tasselsNote: string; // New: Tassels/Latkan

  notes: string;
}

export interface TrouserMeasurements {
  waist: string;
  hip: string;
  thigh: string;
  knee: string;
  calf: string;
  length: string;
  inseam: string;
  crotchDepth: string;
  ankleOpening: string;
  ghera: string;
  pauncha: string;
  beltWidth: string;

  style: TrouserStyle; // New: Pauncha/Style
  trouserPlates: boolean; // New: Plates on Trouser
  paunchaLace: boolean;   // New: Lace on Pauncha

  notes: string;
}

export interface BodyStats {
  heightFt: string;
  heightIn: string;
  weight: string;
  age: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  fittingPreference: FittingPreference;
  shirt: ShirtMeasurements;
  trouser: TrouserMeasurements;
  bodyStats?: BodyStats;
  referenceImage?: string; // Base64 string for design reference
  notes: string; // General/Admin notes
  instructions?: string; // Specific instructions for tailor (New)
  customerComment?: string; // New: Optional customer comments
  createdAt: number;
  updatedAt: number;
}

export interface DashboardStats {
  totalCustomers: number;
  newThisWeek: number;
}

// --- STAFF TYPES ---

export type StaffRole = 'Master' | 'Tailor' | 'Helper' | 'Manager';

export interface Staff {
  id: string;
  name: string;
  phone: string;
  role: StaffRole;
  salaryType: 'Monthly' | 'PerPiece';
  currentBalance: number; // Positive = Shop owes Staff, Negative = Staff took advance
  joinedAt: number;
}

export type TransactionType = 'Work Credit' | 'Payment' | 'Expense';

export interface StaffTransaction {
  id: string;
  staffId: string;
  type: TransactionType;
  amount: number;
  description: string;
  date: number;
  relatedOrderId?: string;
}

// =====================================================
// USER MODULE TYPES
// =====================================================

// --- USER AUTHENTICATION ---

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  city?: string;
  profileImage?: string;
  createdAt: number;
  updatedAt: number;
}

export interface UserRegistration {
  captchaId: string;
  captchaAnswer: string;
  name: string;
  email: string;
  phone: string;
  password: string;
  city?: string;
}

export interface UserSession {
  userId: string;
  userName: string;
  email: string;
}

// --- SAVED MEASUREMENTS ---

export interface SavedMeasurementSet {
  id: string;
  userId: string;
  label: string; // "Casual", "Eid 2024", "Wedding", etc.
  shirt: ShirtMeasurements;
  trouser: TrouserMeasurements;
  isDefault: boolean;
  createdAt: number;
  updatedAt: number;
}

// --- DESIGN LIBRARY ---

export type DesignCategory =
  | 'Traditional' | 'Modern' | 'Casual' | 'Formal' | 'Bridal' | 'Fusion' | 'Lawn' | 'Abaya'
  | 'Shalwar Kameez' | 'Kurta' | 'Waistcoat' | 'Sherwani' | 'Trouser' | 'Lehenga'
  | 'Party Wear' | 'Fashion' | 'Sharara' | 'Other';
export type DesignVisibility = 'Public' | 'Private';
export type DesignApprovalStatus = 'Pending' | 'Approved' | 'Rejected';

export interface Design {
  id: string;
  userId: string;
  userName: string; // denormalized for display
  title: string;
  description: string;
  category: DesignCategory;
  imageUrl: string; // base64 or file path
  visibility: DesignVisibility;
  approvalStatus: DesignApprovalStatus;
  likesCount: number;
  commentsCount: number;
  usageCount: number;
  usage_count?: number; // DB field name
  tags: string[];
  isLikedByCurrentUser?: boolean;
  isSavedByCurrentUser?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface DesignComment {
  id: string;
  designId: string;
  userId: string;
  userName: string; // denormalized
  comment: string;
  createdAt: number;
}

// --- USER DASHBOARD ---

export interface UserDashboardStats {
  activeOrdersCount: number;
  completedOrdersCount: number;
  savedMeasurementsCount: number;
  uploadedDesignsCount: number;
  savedDesignsCount: number;
  latestOrderStatus?: OrderStatus;
}
