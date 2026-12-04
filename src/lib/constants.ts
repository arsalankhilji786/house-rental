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
