// Shared by browser and server. Keep free of server-only imports.

export type UserRole = "tenant" | "home_owner" | "agent" | "admin";
export type ListerRole = "home_owner" | "agent";
export type VerificationStatus = "unverified" | "pending" | "verified" | "rejected";
export type DocumentStatus = "pending" | "approved" | "rejected" | "reupload_requested";
export type AvailabilityStatus = "available" | "rented" | "hidden";

export const CITIES = [
  "Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad",
  "Multan", "Peshawar", "Quetta", "Hyderabad", "Sialkot", "Gujranwala",
] as const;

export const PROPERTY_TYPES = {
  house: "House",
  apartment: "Apartment",
  portion: "Portion",
  upper_portion: "Upper Portion",
  lower_portion: "Lower Portion",
  villa: "Villa",
  farm_house: "Farm House",
  penthouse: "Penthouse",
  room: "Room",
  residential_plot: "Residential Plot",
  commercial_plot: "Commercial Plot",
  agricultural_land: "Agricultural Land",
  industrial_plot: "Industrial Plot",
  office: "Office",
  shop: "Shop",
  warehouse: "Warehouse",
  factory: "Factory",
  building: "Building",
  other_commercial: "Other Commercial",
} as const;

export type PropertyType = keyof typeof PROPERTY_TYPES;

export const PROPERTY_TYPES_WITHOUT_ROOMS = [
  "residential_plot",
  "commercial_plot",
  "agricultural_land",
  "industrial_plot",
  "office",
  "shop",
  "warehouse",
  "factory",
  "building",
  "other_commercial",
] as const satisfies readonly PropertyType[];

export const isPropertyType = (value: string): value is PropertyType =>
  Object.prototype.hasOwnProperty.call(PROPERTY_TYPES, value);

export const usesRoomCounts = (propertyType: PropertyType) =>
  !PROPERTY_TYPES_WITHOUT_ROOMS.some((type) => type === propertyType);

export const AMENITIES = {
  parking: "Parking",
  gas: "Sui gas",
  electricity_backup: "Backup power",
  solar: "Solar panels",
  water_boring: "Water boring",
  security: "Security guard",
  lift: "Lift",
  furnished: "Furnished",
  servant_quarter: "Servant quarter",
  lawn: "Lawn",
  rooftop: "Rooftop access",
  internet: "Fibre internet",
} as const;

export const ROLE_LABELS: Record<UserRole, string> = {
  tenant: "Tenant",
  home_owner: "Home owner",
  agent: "Real estate agent",
  admin: "Admin",
};

export const DOCUMENT_LABELS = {
  cnic: "CNIC / National ID",
  property_deed: "Sale deed or property registry",
  fard: "Fard",
  allotment_letter: "Allotment letter",
  utility_bill: "Electricity or gas bill",
  agency_registration: "Agency registration certificate",
  ntn_certificate: "NTN / business tax certificate",
  visiting_card: "Visiting card or letterhead",
} as const;

export type DocumentType = keyof typeof DOCUMENT_LABELS;

export const PROPERTY_LOCATION_DOCUMENT_TYPES: DocumentType[] = [
  "property_deed",
  "fard",
  "allotment_letter",
  "utility_bill",
];

export const FLAG_REASONS = {
  fake_listing: "The listing looks fake",
  wrong_lister_type: "Lister is a broker posing as the owner",
  already_rented: "Already rented out",
  scam_or_fraud: "Asked for money in a suspicious way",
  abusive: "Abusive or offensive",
  other: "Something else",
} as const;

export interface Requirement {
  title: string;
  hint: string;
  anyOf: DocumentType[];
}

/**
 * What each role needs approved before it counts as verified.
 * The database enforces the same rule in has_required_documents(); change both together.
 */
export const REQUIREMENTS: Record<ListerRole, Requirement[]> = {
  home_owner: [
    {
      title: "Your identity",
      hint: "A clear photo or scan of your CNIC.",
      anyOf: ["cnic"],
    },
    {
      title: "Proof that you own the property",
      hint: "Any one of these. The name must match your CNIC and the address must match your property.",
      anyOf: ["property_deed", "fard", "allotment_letter", "utility_bill"],
    },
  ],
  agent: [
    {
      title: "Your identity",
      hint: "A clear photo or scan of your CNIC.",
      anyOf: ["cnic"],
    },
    {
      title: "Proof of your business",
      hint: "Your agency registration certificate or your NTN certificate.",
      anyOf: ["agency_registration", "ntn_certificate"],
    },
  ],
};

/** Optional extras an admin can look at but which do not verify anyone alone. */
export const SUPPORTING_DOCUMENTS: Record<ListerRole, DocumentType[]> = {
  home_owner: [],
  agent: ["visiting_card"],
};

export const allowedDocuments = (role: ListerRole): DocumentType[] => [
  ...REQUIREMENTS[role].flatMap((r) => r.anyOf),
  ...SUPPORTING_DOCUMENTS[role],
];

export const isListerRole = (role: UserRole): role is ListerRole =>
  role === "home_owner" || role === "agent";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const MAX_IMAGES_PER_PROPERTY = 12;

// ──────────────────── Subscription Plans ─────────────────────────

export const SUBSCRIPTION_PLANS = {
  free: {
    name: "free",
    displayName: "Free",
    monthlyPricePkr: 0,
    maxListings: 1,
    featuredListingsPerMonth: 0,
    analyticsAccess: false,
    prioritySupport: false,
    bulkUpload: false,
    agentBranding: false,
  },
  silver: {
    name: "silver",
    displayName: "Silver",
    monthlyPricePkr: 1500,
    maxListings: 5,
    featuredListingsPerMonth: 1,
    analyticsAccess: false,
    prioritySupport: true,
    bulkUpload: false,
    agentBranding: false,
  },
  gold: {
    name: "gold",
    displayName: "Gold",
    monthlyPricePkr: 3500,
    maxListings: 999,
    featuredListingsPerMonth: 3,
    analyticsAccess: true,
    prioritySupport: true,
    bulkUpload: false,
    agentBranding: false,
  },
  agent_pro: {
    name: "agent_pro",
    displayName: "Agent Pro",
    monthlyPricePkr: 5000,
    maxListings: 999,
    featuredListingsPerMonth: 5,
    analyticsAccess: true,
    prioritySupport: true,
    bulkUpload: true,
    agentBranding: true,
  },
} as const;

export type SubscriptionPlanName = keyof typeof SUBSCRIPTION_PLANS;

// ──────────────────── Promotion Packages ─────────────────────────

export const PROMOTION_PACKAGES = {
  basic_7d: { label: "Basic", days: 7, pricePkr: 500 },
  standard_15d: { label: "Standard", days: 15, pricePkr: 900 },
  premium_30d: { label: "Premium", days: 30, pricePkr: 1500 },
} as const;

export type PromotionPackageName = keyof typeof PROMOTION_PACKAGES;

// ──────────────────── Contact Plans ──────────────────────────────

export const CONTACT_PLANS = {
  per_view: { label: "Per View", pricePkr: 50, views: 1 },
  monthly_unlimited: { label: "Monthly Unlimited", pricePkr: 300, views: null },
} as const;

export const FREE_DAILY_CONTACTS = 3;

// ──────────────────── Verification Badge ─────────────────────────

export const VERIFICATION_BADGE_PRICE_PKR = 500;

// ──────────────────── Payment Info ───────────────────────────────

export const PAYMENT_METHODS = {
  jazzcash: { label: "JazzCash", accountTitle: "Arsalan Khilji", accountNumber: "0305-2370701" },
  easypaisa: { label: "Easypaisa", accountTitle: "Arsalan Khilji", accountNumber: "0305-2370701" },
  bank_transfer: { label: "Bank Transfer", bankName: "Meezan Bank", accountTitle: "Arsalan Khilji", accountNumber: "1022-0106280072" },
} as const;

// ──────────────────── Service Categories ─────────────────────────

export const SERVICE_CATEGORIES = {
  moving: { displayName: "Movers & Packers", icon: "truck" },
  cleaning: { displayName: "Cleaning Services", icon: "sparkles" },
  painting: { displayName: "Painting", icon: "paint" },
  pest_control: { displayName: "Pest Control", icon: "bug" },
  security: { displayName: "Security Systems", icon: "shield" },
  plumbing: { displayName: "Plumbing", icon: "wrench" },
  electrical: { displayName: "Electrical Work", icon: "bolt" },
  furniture: { displayName: "Furniture", icon: "sofa" },
} as const;
