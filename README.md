# House Rental Service

Connects renters with verified home owners and real estate agents across residential, plot, and commercial property categories.

**Stack:** Next.js 16 (App Router and API routes), React 19, TypeScript, PostgreSQL 16, Prisma 7, private file storage (encrypted local disk or any S3-compatible bucket).

| Document | What is inside |
| --- | --- |
| [docs/DATABASE.md](docs/DATABASE.md) | Database choice, schema, relationships, rules, indexes, document security |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System design, folder structure, user flows, API reference |

## Setup

You need Node.js 22.12 or newer, plus Docker or your own PostgreSQL 14+.

```bash
cp .env.example .env
# Run twice; paste one result into FILE_SIGNING_SECRET and one into DATA_ENCRYPTION_KEY
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"

docker compose up -d      # starts PostgreSQL
npm install
npm run db:migrate        # creates tables, rules and indexes, then the Prisma client
npm run db:seed           # demo data
npm run dev               # http://localhost:3000
```

Windows PowerShell: use `Copy-Item .env.example .env`; the other commands are the same.

Using your own PostgreSQL instead of Docker (run as a superuser in `psql`, then match `DATABASE_URL`):

```sql
CREATE ROLE rental LOGIN PASSWORD 'choose-a-password' CREATEDB;
CREATE DATABASE house_rental OWNER rental;
```

`CREATEDB` is only needed in development, for `prisma migrate dev`.

### Demo accounts

Password for all of them: `Password123!`

| Email | Role | State |
| --- | --- | --- |
| admin@example.com | Admin | Reviews documents and reports |
| tenant@example.com | Tenant | Can contact listers |
| owner@example.com | Home owner | Verified, 3 live listings including a shop |
| agent@example.com | Agent | Verified, 3 live listings |
| pending@example.com | Home owner | Waiting in the review queue |

The seed refuses to run when `NODE_ENV=production`.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` then `npm start` | Production build and server |
| `npm run typecheck` | TypeScript check |
| `npm run db:migrate` | Apply migrations (development and production) |
| `npm run db:seed` | Add demo data to an empty database |
| `npm run db:reset` | **Deletes all data**, re-applies migrations and seeds |
| `npm run test:env` | Production environment validation tests |
| `npm run test:property` | Listing and search validation tests, including shop rentals |
| `npm run test:rules` | Database rules, tested with plain SQL (needs a migrated database) |
| `npm run test:api` | Local end-to-end API tests (needs a seeded database and running app; refuses non-local targets and removes test users and uploaded files afterward) |

### Changing the schema

```bash
# 1. Edit prisma/schema.prisma
npx prisma migrate dev --create-only --name describe_change
# 2. Read the generated SQL. Add triggers or CHECK constraints by hand if needed.
npm run db:migrate
```

Check each generated migration for unexpected `DROP` statements before applying it.

## Admin accounts

There is no public admin sign-up. Bootstrap the first admin by registering a **tenant** account and promoting it directly in the database. Roles are locked by a trigger, so it has to be switched off for this one statement (run as the table owner):

```sql
BEGIN;
ALTER TABLE users DISABLE TRIGGER users_guard;
UPDATE users SET role = 'admin' WHERE email = 'you@yourdomain.com' AND role = 'tenant';
ALTER TABLE users ENABLE TRIGGER users_guard;
COMMIT;
```

After bootstrap, active admins can create other admins from **Admin → Users** after confirming their current password. Provide the initial password securely outside the app; no invitation email is sent. Admins can update their own name, email and phone under **My account**, and change their password after confirming the current one. Other sessions are signed out after a password change. Admins can enable or disable other accounts, but cannot disable themselves or the last active admin.

## Before going live

- Serve over HTTPS and set `APP_URL` to the exact public HTTPS address. Production startup rejects a missing or non-HTTPS `APP_URL`; form submissions from any other origin are rejected, and cookies are marked `Secure`.
- Behind Nginx or a load balancer, set `TRUST_PROXY="true"` and make the proxy set `X-Forwarded-For`. Limit request bodies to about 6 MB there too.
- Keep `DATA_ENCRYPTION_KEY` in a secrets manager and back it up separately from the database. Losing it makes stored documents and CNIC numbers unreadable.
- Give the app its own database user that does **not** own the tables, so it cannot disable triggers. Run migrations with a separate owner account.
- Use `STORAGE_DRIVER="s3"` if you run more than one server. Turn on "Block all public access" for the bucket.
- Replace the in-memory rate limiter with Redis if you run more than one instance.
- Schedule backups of the database and the file storage, and test restoring them.
- Delete expired sessions regularly: `DELETE FROM sessions WHERE expires_at < now();`

## Not built yet

- Email and phone (OTP) verification, and forgotten-password recovery.
- Real-time chat (messages appear on page load) and email or SMS notifications.
- Malware scanning of uploads, and a retention policy that deletes documents no longer needed.
- Map search.

## Property location verification

Listers can upload proof documents for each listing from its edit page. Admins review those files in **Admin → Listings** and can verify a location only after approving proof for the listing's current address. That approval is separate from account verification and does not gate publishing. Verified live listings show a public **Location verified by House Rentals** badge; the badge is cleared if the listing location changes or its last approved proof is withdrawn. Exact street addresses and map coordinates are visible only to the listing owner and admins; tenants see the area and city and can contact the lister to arrange a viewing.
