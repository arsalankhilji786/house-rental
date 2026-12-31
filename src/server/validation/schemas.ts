import { z } from "zod";
import {
  AMENITIES, CITIES, DOCUMENT_LABELS, FLAG_REASONS, PROPERTY_TYPES,
  type DocumentType, usesRoomCounts,
} from "../../lib/constants.ts";
import { normalizePhone } from "../phone.ts";

const keys = <T extends object>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];

const text = (min: number, max: number, label: string) =>
  z.string({ error: `${label} is required.` })
    .trim()
    .min(min, `${label} needs at least ${min} characters.`)
    .max(max, `${label} can be at most ${max} characters.`);

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().transform((v) => v || null);

const wholeNumber = (min: number, max: number, label: string) =>
  z.coerce.number({ error: `${label} must be a number.` })
    .int(`${label} must be a whole number.`)
    .min(min, `${label} must be at least ${min}.`)
    .max(max, `${label} is too large.`);

const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address."));

const password = z.string()
  .min(10, "Use at least 10 characters.")
  .refine((p) => Buffer.byteLength(p) <= 72, "That password is too long.");

const phone = z.string().transform((value, ctx) => {
  const normalized = normalizePhone(value);
  if (normalized) return normalized;
  ctx.addIssue({ code: "custom", message: "Enter a valid phone number, such as 0300 1234567." });
  return z.NEVER;
});

export const registerSchema = z
  .object({
    // "admin" is deliberately missing: admins are never created through sign-up.
    role: z.enum(["tenant", "home_owner", "agent"], { error: "Choose an account type." }),
    fullName: text(2, 120, "Full name"),
    email,
    phone,
    password,
    agencyName: optionalText(160),
  })
  .refine((v) => v.role === "agent" || !v.agencyName, {
    path: ["agencyName"],
    message: "Only agents can set an agency name.",
  });

export const googleSignupSchema = z
  .object({
    role: z.enum(["tenant", "home_owner", "agent"], { error: "Choose an account type." }),
    fullName: text(2, 120, "Full name"),
    phone,
    agencyName: optionalText(160),
  })
  .refine((v) => v.role === "agent" || !v.agencyName, {
    path: ["agencyName"],
    message: "Only agents can set an agency name.",
  });

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password.").max(200),
});

export const forcedPasswordChangeSchema = z
  .object({
    password,
    confirmPassword: z.string().min(1, "Confirm your new password.").max(200),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

const pushEndpoint = z.string()
  .url()
  .max(2048)
  .refine((value) => {
    const host = new URL(value).hostname.toLowerCase();
    return value.startsWith("https://") && (
      host === "fcm.googleapis.com" ||
      host === "updates.push.services.mozilla.com" ||
      host === "push.services.mozilla.com" ||
      host === "notify.windows.com" ||
      host.endsWith(".notify.windows.com") ||
      host === "push.apple.com" ||
      host.endsWith(".push.apple.com")
    );
  }, "This browser push service is not supported.");

export const pushSubscriptionSchema = z.object({
  endpoint: pushEndpoint,
  expirationTime: z.number().nullable().optional(),
  keys: z.object({
    p256dh: z.string().regex(/^[A-Za-z0-9_-]{16,256}$/, "Invalid push subscription key."),
    auth: z.string().regex(/^[A-Za-z0-9_-]{16,128}$/, "Invalid push subscription key."),
  }),
});

export const removePushSubscriptionSchema = z.object({ endpoint: pushEndpoint });

export const documentSchema = z.object({
  documentType: z.enum(keys(DOCUMENT_LABELS) as [DocumentType, ...DocumentType[]], {
    error: "Choose a document type.",
  }),
  documentNumber: optionalText(60),
  propertyId: z.uuid().optional(),
});

export const reviewSchema = z
  .object({
    decision: z.enum(["approved", "rejected", "reupload_requested"]),
    reason: optionalText(500),
  })
  .refine((v) => v.decision === "approved" || (v.reason?.length ?? 0) >= 5, {
    path: ["reason"],
    message: "Tell the person why, in at least 5 characters.",
  });

export const propertySchema = z.object({
  title: text(10, 140, "Title"),
  description: text(30, 5000, "Description"),
  propertyType: z.enum(keys(PROPERTY_TYPES), { error: "Choose a property type." }),
  city: z.enum(CITIES, { error: "Choose a city." }),
  area: text(2, 120, "Area"),
  address: text(5, 300, "Address"),
  latitude: z.number().min(-90).max(90).nullable().default(null),
  longitude: z.number().min(-180).max(180).nullable().default(null),
  monthlyRent: wholeNumber(1000, 100_000_000, "Monthly rent"),
  securityDeposit: wholeNumber(0, 1_000_000_000, "Security deposit"),
  advanceAmount: wholeNumber(0, 1_000_000_000, "Advance"),
  advanceTerms: optionalText(300),
  bedrooms: wholeNumber(0, 30, "Bedrooms"),
  bathrooms: wholeNumber(0, 30, "Bathrooms"),
  areaSqFt: wholeNumber(50, 1_000_000, "Covered area"),
  amenities: z.array(z.enum(keys(AMENITIES))).max(20).default([])
    .transform((list) => [...new Set(list)]),
})
  .refine((v) => (v.latitude === null) === (v.longitude === null), {
    path: ["longitude"],
    message: "Give both latitude and longitude, or neither.",
  })
  .refine((v) => usesRoomCounts(v.propertyType) || (v.bedrooms === 0 && v.bathrooms === 0), {
    path: ["bedrooms"],
    message: "This property type does not use bedroom or bathroom counts.",
  });

export type PropertyInput = z.infer<typeof propertySchema>;

export const availabilitySchema = z.object({
  availabilityStatus: z.enum(["available", "rented", "hidden"]),
});

// Search filters come from the URL, so bad values are ignored instead of rejected.
const optionalFilter = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === "" ? undefined : v), schema.optional()).catch(undefined);

export const searchSchema = z.object({
  city: optionalFilter(z.enum(CITIES)),
  area: optionalFilter(z.string().trim().max(120)),
  minRent: optionalFilter(z.coerce.number().int().min(0).max(100_000_000)),
  maxRent: optionalFilter(z.coerce.number().int().min(0).max(100_000_000)),
  bedrooms: optionalFilter(z.coerce.number().int().min(0).max(30)),
  type: optionalFilter(z.enum(keys(PROPERTY_TYPES))),
  /** "owner" = Direct Owners Only. Missing = All Listings. */
  lister: optionalFilter(z.enum(["owner"])),
  amenities: z
    .preprocess((v) => (v === undefined ? [] : [v].flat()), z.array(z.enum(keys(AMENITIES))))
    .catch([]),
  sort: z.enum(["newest", "price_asc", "price_desc"]).catch("newest"),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});

export type SearchFilters = z.infer<typeof searchSchema>;

export const favoriteSchema = z.object({ propertyId: z.uuid() });
export const savedSearchSchema = z.object({
  query: z.string().trim().min(1, "Choose filters before saving this search.").max(1000),
});

export const androidPushTokenSchema = z.object({
  token: z.string().trim().min(1).max(4096),
});

export const viewingSlotSchema = z.object({
  startAt: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Choose a valid date and time.")
    .transform((value, ctx) => {
      const date = new Date(`${value}:00+05:00`);
      if (Number.isNaN(date.getTime())) {
        ctx.addIssue({ code: "custom", message: "Choose a valid date and time." });
        return z.NEVER;
      }
      return date;
    })
    .refine((date) => date.getTime() > Date.now(), "Viewing times must be in the future.")
    .refine((date) => date.getTime() <= Date.now() + 60 * 24 * 60 * 60 * 1000,
      "Viewing times can be scheduled up to 60 days ahead."),
});

export const viewingRequestSchema = z.object({
  slotId: z.uuid(),
  message: optionalText(500),
});

export const viewingDecisionSchema = z.object({
  decision: z.enum(["confirm", "decline"]),
});

export const inquirySchema = z.object({
  propertyId: z.uuid(),
  message: text(5, 2000, "Message"),
  contactShared: z.boolean().default(false),
});

export const replySchema = z.object({ message: text(1, 2000, "Reply") });

export const flagSchema = z.object({
  reason: z.enum(keys(FLAG_REASONS), { error: "Choose a reason." }),
  details: optionalText(1000),
});

export const flagActionSchema = z.object({
  action: z.enum(["dismiss", "block_listing", "suspend_user"]),
  note: optionalText(500),
});

export const userModerationSchema = z.object({ accountStatus: z.enum(["active", "suspended"]) });

const currentPassword = z.string().min(1, "Enter your current password.").max(200);

export const adminProfileSchema = z.object({
  fullName: text(2, 120, "Full name"),
  email,
  phone,
});

export const adminPasswordChangeSchema = z
  .object({
    currentPassword,
    newPassword: password,
    confirmPassword: z.string().min(1, "Confirm your new password.").max(200),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export const adminAccountCreateSchema = z.object({
  fullName: text(2, 120, "Full name"),
  email,
  phone,
  password,
  currentPassword,
});

export const updateProfileSchema = z.object({
  fullName: text(2, 120, "Full name"),
  phone,
  agencyName: optionalText(160),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password.").max(200),
    newPassword: password,
    confirmPassword: z.string().min(1, "Confirm your new password.").max(200),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export const propertyModerationSchema = z.object({ blockedReason: optionalText(500) });

export const propertyLocationReviewSchema = z.object({ verified: z.boolean() });
