# Architecture

## 1. System

```mermaid
flowchart LR
    B[Browser] -->|HTTPS| N
    subgraph N[Next.js server]
        P[Pages<br/>server components]
        A[API routes]
        S[Services<br/>business logic]
        P --> S
        A --> S
    end
    S --> DB[(PostgreSQL<br/>constraints and triggers)]
    S --> F[(File storage<br/>private and public)]
    B -.->|opens| W[WhatsApp]
```

Each layer has one job:

| Layer | Job | Must not |
| --- | --- | --- |
| Pages and components | Show data, collect input | Query the database for writes |
| API routes | Check who is calling, validate input | Hold business logic |
| Services | Business rules and queries | Know about HTTP |
| Database | Final guarantee of the rules | Trust the application |

Pages read through services directly. Every change goes through an API route.

## 2. Folder structure

```text
house-rental/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/            SQL, applied in order
│   └── seed.ts
├── src/
│   ├── app/
│   │   ├── page.tsx           search and filters
│   │   ├── properties/[id]/   listing detail
│   │   ├── login/  register/
│   │   ├── dashboard/         status tracker, verification, listings, messages
│   │   ├── admin/             review queue, reports, users
│   │   └── api/               auth, verification, files, media,
│   │                          properties, inquiries, admin
│   ├── components/            grouped by feature
│   ├── lib/                   safe for browser and server
│   ├── server/                server only
│   │   ├── auth/              passwords, sessions, role guards
│   │   ├── services/          auth, verification, property, inquiry, moderation
│   │   ├── storage/           local and S3 drivers, file checks
│   │   ├── validation/        Zod schemas
│   │   └── http.ts  crypto.ts  errors.ts  rate-limit.ts  db.ts  env.ts
│   └── generated/             Prisma client (created by `prisma generate`)
├── tests/                     database rules and API
├── storage/                   uploaded files (created at run time, git-ignored)
├── docker-compose.yml
└── .env.example
```

### Shared API limits and listing search cache

The website and Android client use the same Next.js API. When Upstash is configured, rate limits are shared across function instances and both clients, and public property searches use a 30-second Redis cache. Without Upstash credentials, rate limiting continues through PostgreSQL and Redis search caching is bypassed, so Redis can be enabled when traffic justifies it. Redis credentials stay server-side.

Listing edits, availability changes, moderation, verification, photo changes, and promotions advance the cache version. The public search API also uses a short Vercel CDN cache. PostgreSQL remains the source of truth for listings, inquiries, and viewing requests.

## 3. User flows

### Sign-up and verification

```mermaid
sequenceDiagram
    actor L as Owner or agent
    participant App
    participant DB as Database
    actor Ad as Admin
    L->>App: Register and choose a role
    App->>DB: Create user (unverified)
    L->>App: Upload CNIC and proof
    App->>DB: Save documents (pending)
    DB-->>DB: Status becomes pending
    Ad->>App: Open the queue and view files
    alt Approve
        Ad->>App: Approve each document
        DB-->>DB: Status becomes verified
        L->>App: Publish listing
    else Reject or ask for re-upload
        Ad->>App: Decision with a reason
        DB-->>DB: Status becomes rejected
        L->>App: Read the reason and upload again
    end
```

### Listing life cycle

```mermaid
stateDiagram-v2
    [*] --> hidden: saved as draft
    hidden --> available: publish (verified, has a photo)
    available --> rented: mark rented
    available --> hidden: hide, takedown, suspension or lost verification
    rented --> available: publish again
```

### Tenant

```mermaid
flowchart TD
    A[Search: city, area, rent, bedrooms, type, amenities] --> B{Direct Owners Only?}
    B --> C[Open a listing and see the badge]
    C --> D{Signed in?}
    D -- No --> E[Sign in or register] --> C
    D -- Tenant --> F[Show contact details]
    F --> G[WhatsApp or call]
    D -- Tenant --> H[Send inquiry] --> I[Conversation in Messages]
    C --> J[Report a suspicious listing]
```

### Moderation

An admin opens **Reported listings** and chooses to dismiss, take down the listing (with a reason the lister sees), or suspend the lister. Takedowns can be lifted and users reactivated from **Users**. Listings stay hidden until the lister publishes them again.

## 4. Authentication and permissions

- Passwords: bcrypt, minimum 10 characters.
- Sessions: a random token in an `HttpOnly`, `SameSite=Lax` cookie. The database stores only its hash. Sessions last 7 days.
- The user is loaded on every request, so suspension and verification changes apply at once.
- CSRF: cross-site write requests are rejected by origin.
- Rate limits cover sign-in, sign-up, uploads and replies. Inquiries and contact reveals have daily limits per account.

| Action | Visitor | Tenant | Owner or agent | Admin |
| --- | :-: | :-: | :-: | :-: |
| Search and view live homes and shops | ✓ | ✓ | ✓ | ✓ |
| See the exact address | | | Own listings only | ✓ |
| Reveal phone and email | | ✓ | | ✓ |
| Send an inquiry | | ✓ | | |
| Report a listing | | ✓ | ✓ | ✓ |
| Upload verification documents | | | ✓ | |
| Open a document | | | own only | ✓ |
| Create and edit listings | | | own only | |
| Delete listings | | | own only | ✓ |
| Publish | | | verified only | |
| Review, take down, suspend | | | | ✓ |

## 5. API reference

Errors are returned as `{ "error": "...", "fields": { } }`.

| Method and path | Who | Purpose |
| --- | --- | --- |
| POST `/api/auth/register` | anyone | Create a tenant, owner or agent account |
| POST `/api/auth/login`, `/logout` | anyone | Sign in and out |
| GET `/api/auth/me` | anyone | Current user |
| GET, POST `/api/verification/documents` | owner, agent | Status tracker; upload (multipart: `documentType`, `documentNumber`, `file`) |
| POST `/api/verification/documents/:id/link` | owner of file, admin | Short-lived link |
| GET `/api/files/documents/:id` | link holder | Serve a locally stored document |
| GET `/api/media/properties/...` | anyone | Listing photos |
| GET `/api/properties` | anyone | Search: `city, area, minRent, maxRent, bedrooms, type, lister=owner, amenities, sort, page` |
| POST `/api/properties` | owner, agent | Create a draft |
| GET `/api/properties/mine` | owner, agent | Own listings |
| GET, PATCH, DELETE `/api/properties/:id` | see above | Read, edit, delete |
| PATCH `/api/properties/:id/availability` | lister | `available`, `rented`, `hidden` |
| POST, DELETE `/api/properties/:id/photos` | lister | Add or remove a photo |
| POST `/api/properties/:id/contact` | tenant, admin | Contact details and WhatsApp link |
| POST `/api/properties/:id/report` | signed in | Report |
| GET, POST `/api/inquiries` | signed in; POST tenant | Inbox; send |
| PATCH `/api/inquiries/:id/read` | receiver | Mark read |
| POST `/api/inquiries/:id/replies` | participant | Reply |
| GET `/api/admin/verifications` | admin | Review queue |
| PATCH `/api/admin/documents/:id` | admin | `approved`, `rejected`, `reupload_requested` with `reason` |
| PATCH `/api/admin/flags/:id` | admin | `dismiss`, `block_listing`, `suspend_user` |
| PATCH `/api/admin/users/:id` | admin | Suspend or reactivate |
| PATCH `/api/admin/properties/:id` | admin | Take down or lift (`blockedReason`) |
