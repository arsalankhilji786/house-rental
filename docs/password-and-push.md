# Temporary passwords and push notifications

## Admin-generated temporary password

An active administrator can generate a temporary password from a user's admin card. The password replaces the user's existing password, expires after 24 hours, and is displayed only once. Share it through a secure channel. On sign-in, the user must choose a new password before accessing the rest of the site. Other sessions are signed out.

## Browser push notifications

The site uses standard browser Web Push. Generate a VAPID key pair with `npx web-push generate-vapid-keys` and add these Production environment variables in Vercel (and local development when testing):

- `NEXT_PUBLIC_VAPID_PUBLIC_KEY`: generated public key.
- `VAPID_PRIVATE_KEY`: generated private key; keep it secret and server-side.
- `VAPID_SUBJECT`: a contact URI such as `mailto:your-email@example.com`.

Use the matching public/private pair. Signed-in users can enable or disable alerts per device from their dashboard. Alerts are sent for rental inquiries, conversation replies, new viewing requests, viewing decisions, and tenant viewing cancellations. Browsers require HTTPS, except on localhost.

Apply the pending database migrations before deploying; they add temporary-password state and push-subscription storage.

This release does not include email verification or email password reset. Users who cannot sign in need an administrator to generate a temporary password.
