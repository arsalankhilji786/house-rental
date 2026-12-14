# Google sign-in setup

Google sign-in is optional. Email/password registration and login remain available if the client ID is not configured.

1. In Google Cloud Console, configure the OAuth consent screen and create an OAuth client ID for a **Web application**.
2. Add these authorized JavaScript origins:
   - `http://localhost:3000` for local development
   - `http://127.0.0.1:3000` when opening the local app by IP address
   - `https://house-rental-puce.vercel.app` for production
3. Set `NEXT_PUBLIC_GOOGLE_CLIENT_ID` to the client ID in the local environment and in the Vercel Preview and Production environments.
4. Apply the database migration with `npm run db:migrate`, then redeploy the app.

Only the public client ID is required. The server verifies each Google ID token against that client ID and only accepts tokens with a verified email. New users then choose a role and provide their name and phone number. An existing account with the same verified email is linked to Google; its existing role and profile are kept.
