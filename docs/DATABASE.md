# Database design

## 1. Why PostgreSQL with Prisma

The data is relational: users own documents and properties, properties receive inquiries, admins review documents. The important promises ("an unverified owner cannot have a live listing") span several tables.

| Need | PostgreSQL | MongoDB |
| --- | --- | --- |
| Foreign keys and cascades | Built in | Left to application code |
| Cross-table rules | Triggers and CHECK constraints | Mostly application code |
| Atomic multi-row changes | Standard transactions | Supported, but not the usual style |
| Search and filtering | B-tree, partial, GIN and trigram indexes | Good, with fewer constraint tools |

Prisma provides typed queries and versioned migrations. Anything its schema language cannot express (triggers, CHECK constraints, partial indexes) is written in SQL in the second migration. Drizzle would also work.

## 2. Files

| File | Contents |
| --- | --- |
| `prisma/schema.prisma` | Models, enums, relations, indexes |
| `prisma/migrations/20261201000000_init/` | Tables, foreign keys, indexes |
| `prisma/migrations/20261201000100_business_rules/` | CHECK constraints, triggers, partial indexes |
| `prisma/migrations/20261203143500_location_verification/` | Property proofs and audited location verification |
| `prisma/seed.ts` | Demo users, documents and listings |
| `prisma.config.ts` | Connection and migration settings |

## 3. Relationships

```mermaid
erDiagram
    users ||--o{ sessions : "signs in with"
    users ||--o{ verification_documents : submits
    users |o--o{ verification_documents : "reviews (admin)"
    properties |o--o{ verification_documents : "location proofs"
    users |o--o{ properties : "verifies location (admin)"
    users ||--o{ properties : lists
    properties ||--o{ inquiries : receives
    users ||--o{ inquiries : "sends or receives"
    inquiries ||--o{ inquiry_replies : has
    properties ||--o{ listing_flags : "is reported in"
    properties ||--o{ contact_views : "contact revealed in"
    verification_documents ||--o{ document_access_logs : "opened in"
```

| Relationship | Type | On delete |
| --- | --- | --- |
| user → documents, properties, sessions | one to many | cascade |
| property → location proof documents | one to many | cascade |
| property → inquiries, flags, contact views | one to many | cascade |
| inquiry → replies | one to many | cascade |
| admin → reviewed documents, verified locations and resolved flags | one to many | restrict (keeps the audit trail) |

Deleting rows does not delete files. Any future "delete account" feature must remove the user's stored files too.

## 4. Tables

All ids are UUIDs (log tables use `bigserial`). Timestamps are `timestamptz`. Money is whole rupees.

### users

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | primary key |
| full_name | varchar(120) | locked once verified |
| email | varchar(254) | unique, lower case |
| phone | varchar(16) | unique, E.164 |
| password_hash | text | bcrypt, cost 12 |
| role | user_role | tenant, home_owner, agent, admin; cannot change |
| verification_status | verification_status | unverified, pending, verified, rejected; set by triggers |
| account_status | account_status | active, suspended |
| agency_name | varchar(160), null | agents only; empty means independent broker |
| created_at, updated_at | timestamptz | |

### verification_documents

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | primary key |
| user_id | uuid | → users |
| property_id | uuid, null | → properties; present only for per-listing location proof |
| location_fingerprint | char(64), null | hash of the listing location at upload; used to detect stale proof |
| role_at_submission | submitter_role | home_owner or agent; must match the user |
| document_type | document_type | see the table in section 5 |
| document_number_enc | text, null | AES-256-GCM encrypted |
| file_url | text | private storage key, unique, never sent to browsers |
| mime_type, size_bytes, sha256 | | file checks; the hash reveals reused files |
| status | document_status | pending, approved, rejected, reupload_requested |
| rejection_reason | varchar(500), null | required unless pending or approved |
| reviewed_by, reviewed_at | uuid, timestamptz, null | reviewer must be an active admin |
| created_at | timestamptz | |

### properties

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | primary key |
| lister_id | uuid | → users; cannot change |
| lister_type | lister_type | copied from the user's role by trigger |
| title, description | varchar | |
| property_type | property_type | house, apartment, portions, villa, farm_house, penthouse, room, plot types, office, shop, warehouse, factory, building, other_commercial |
| city, area, address | varchar | exact address and coordinates are visible only to the listing owner and admins |
| latitude, longitude | decimal(9,6), null | both or neither |
| monthly_rent, security_deposit, advance_amount | int | rupees |
| advance_terms | varchar(300), null | |
| bedrooms, bathrooms, area_sq_ft | int | range checked; plots and commercial listings use zero for bedroom and bathroom counts |
| amenities | text[] | |
| images | text[] | public media keys, at most 12 |
| availability_status | availability_status | available, rented, hidden (default, used for drafts) |
| is_verified_lister | boolean | copied from the user by trigger |
| location_verified | boolean | approved by an active admin after current-location proof |
| location_verified_at, location_verified_by | timestamptz, uuid, null | audit fields; verifier references an admin |
| blocked_reason | varchar(500), null | admin takedown |
| created_at, updated_at | timestamptz | |

### inquiries and the supporting tables

| Table | Columns |
| --- | --- |
| inquiries | id, property_id, sender_id, receiver_id, message, contact_shared, status (unread, read, replied), created_at |
| inquiry_replies | id, inquiry_id, author_id, message, created_at |
| listing_flags | id, property_id, reporter_id, reason, details, status, resolved_by, resolved_at, created_at; one per reporter per property |
| sessions | token_hash, user_id, expires_at, created_at |
| document_access_logs | id, document_id, viewer_id, viewed_at |
| contact_views | id, property_id, viewer_id, viewed_at |

### Additions to the original field list

| Addition | Reason |
| --- | --- |
| `visiting_card` document type | Visiting card or letterhead was listed as agent evidence |
| `reupload_requested` document status | Admins can ask for a re-upload, distinct from rejecting |
| `account_status`, `blocked_reason`, `listing_flags` | Managing flagged listings and users |
| `inquiry_replies` | Two-way conversation |
| `sessions`, access logs | Revocable sign-in and an audit trail |

## 5. Verification rules

| Role | Required (approved) | Optional |
| --- | --- | --- |
| Home owner | CNIC **and** one of: property deed, fard, allotment letter, utility bill | |
| Agent | CNIC **and** one of: agency registration, NTN certificate | visiting card |

CNIC is required for owners because ownership proof has to be matched against the name on it. A visiting card alone is easy to print, so it verifies nobody.

These account requirements use only documents where `property_id IS NULL`. A lister can separately submit a deed, fard, allotment letter or utility bill for an individual listing. The property document must be uploaded by that listing's lister and is reviewed in Admin → Listings. Only an approved document whose location fingerprint matches the current address can support the public location badge. Changing the city, area, address or coordinates clears the badge; withdrawing the last approved property proof also clears it. Location proof is not a prerequisite for publishing a listing.

The status is recalculated after every document change:

```mermaid
stateDiagram-v2
    [*] --> unverified
    unverified --> pending: all required items uploaded
    pending --> verified: admin approves all required items
    pending --> rejected: admin rejects or asks for re-upload
    rejected --> pending: replacement uploaded
    verified --> rejected: admin withdraws an approval
```

The rule lives in two places: `has_required_documents()` with `refresh_user_verification()` in SQL (enforcement), and `REQUIREMENTS` in `src/lib/constants.ts` (screens). Change both together.

## 6. Rules enforced by the database

| Rule | Mechanism |
| --- | --- |
| Unique email and phone | unique indexes |
| Valid roles and statuses | enum types |
| Lower-case email, E.164 phone, positive rent, sane room counts | CHECK |
| Owner and agent document types never mix | CHECK `documents_type_matches_role` |
| Document role equals account role | trigger `guard_document` |
| Submitted evidence cannot be edited | trigger `guard_document` |
| Only active admins review | trigger `guard_document` |
| One pending document per type | partial unique index |
| One pending property document per type and listing | partial unique index |
| Property proof belongs to its lister | trigger `guard_document` |
| Location verification requires an approved property proof and active admin | trigger `guard_property_location_verification` |
| Location edits invalidate verification; proof withdrawal clears it | property and document triggers |
| "Verified" only with required approvals | trigger `guard_user` |
| Role never changes; name locked after verification | trigger `guard_user` |
| Live listing needs a verified, active lister and no takedown | trigger `guard_property` |
| `lister_type`, `is_verified_lister` cannot be faked | trigger `guard_property` |
| Losing verification or suspension hides listings | trigger `sync_lister_properties` |
| Inquiries: tenant to the real lister of a live property | trigger `guard_inquiry` |
| Replies only by the two participants | trigger `guard_reply` |

Row locks (`FOR UPDATE`, `FOR SHARE`) stop a review and a publish from racing each other.

## 7. Indexes

| Index | Serves |
| --- | --- |
| `properties (availability_status, city, monthly_rent)` | city and price filters |
| `properties (availability_status, lister_type, created_at)` | Direct Owners Only |
| `properties (availability_status, bedrooms)` | bedroom filter |
| `properties` GIN trigram on `area` | partial, case-insensitive area search |
| `properties` GIN on `amenities` | "has all of these" |
| partial: newest live listings, newest live owner listings | home page |
| `properties (lister_id, created_at)` | My listings |
| `verification_documents (user_id, document_type, created_at)` | status tracker |
| `verification_documents (status, created_at)` | admin queue |
| `verification_documents (property_id, status, created_at)` | admin listing proof review |
| `inquiries (receiver_id, status, created_at)`, `(sender_id, created_at)` | inboxes |
| `sessions (user_id)`, `users (role, verification_status)` | sign-in and admin lists |

PostgreSQL chooses whether to use an index. Check real queries with `EXPLAIN ANALYZE` as data grows. For very deep result pages, switch from offset to cursor pagination.

## 8. Securing documents

| Layer | Local driver | S3 driver |
| --- | --- | --- |
| Not public | `storage/private`, outside the web root | bucket with all public access blocked |
| Encrypted at rest | AES-256-GCM | server-side encryption (AES256) |
| Access | signed link, 60 seconds, **and** the same signed-in user | presigned URL, 60 seconds |
| Who gets a link | the document's owner or an admin | same |
| Audit | every link request is written to `document_access_logs` | same |

- A presigned S3 URL works for anyone who has it until it expires. The local driver also checks the session.
- Files are identified by their first bytes, limited to PDF, JPG, PNG and WebP up to 5 MB, and stored under random names. This is not a malware scan.
- CNIC numbers are encrypted. Only admins receive them in decrypted form.
- Listing photos are re-encoded, which removes GPS and camera metadata.
- Never log document contents, and never commit `storage/` or `.env`.
- Decide how long you keep identity documents, and tell users. Check the data protection obligations that apply to you before collecting real CNICs.

For S3, give the app only `s3:PutObject`, `s3:GetObject` and `s3:DeleteObject` on that one bucket.
