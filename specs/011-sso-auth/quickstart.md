# Quickstart: SSO Authentication (011-sso-auth)

This guide covers everything needed to develop and test the SSO feature locally.

---

## Prerequisites

- Node.js 20+, npm
- Docker (for the backend PostgreSQL instance)
- Expo CLI (`npx expo`)
- Xcode (for Apple Sign In testing on iOS Simulator / device)
- Google Cloud Console account with an OAuth 2.0 project
- Meta Developer Console account with a Facebook App
- Apple Developer account with the app's bundle ID configured

---

## 1. Backend Setup

### Install new dependencies

```bash
cd backend
npm install google-auth-library apple-signin-auth
```

### Environment variables

Add these to `backend/.env` (see `.env.example` for the full template):

```bash
# SSO Provider credentials
GOOGLE_CLIENT_ID=<your-ios-or-android-client-id-from-google-cloud-console>
FACEBOOK_APP_ID=<your-meta-app-id>
FACEBOOK_APP_SECRET=<your-meta-app-secret>
APPLE_BUNDLE_ID=<your-ios-bundle-id>   # e.g. com.yourname.tdahouse

# Session duration (increase from 7d to 30d)
JWT_EXPIRY=30d
```

### Run the migration

After updating the `User` entity, generate and run the new migration:

```bash
cd backend
npm run migration:generate -- -n AddSsoAuth
npm run migration:run
```

### Start the backend

```bash
docker compose up -d   # starts PostgreSQL
npm run start:dev      # NestJS in watch mode
```

---

## 2. Mobile Setup

### Install new dependencies

```bash
cd mobile
npx expo install expo-apple-authentication
```

### app.json additions

```json
{
  "expo": {
    "scheme": "tdahouse",
    "ios": {
      "usesAppleSignIn": true,
      "googleServicesFile": "./GoogleService-Info.plist"
    },
    "android": {
      "googleServicesFile": "./google-services.json"
    },
    "plugins": [
      "expo-apple-authentication"
    ]
  }
}
```

### Environment variables

Create or update `mobile/.env.local`:

```bash
EXPO_PUBLIC_API_BASE_URL=http://localhost:3000/api/v1
EXPO_PUBLIC_GOOGLE_CLIENT_ID=<ios-client-id-from-google-cloud-console>
EXPO_PUBLIC_FACEBOOK_APP_ID=<meta-app-id>
```

### Start the mobile app

```bash
cd mobile
npx expo start
```

- Press `i` for iOS Simulator, `a` for Android Emulator.
- Apple Sign In requires a **real device** or a Simulator with a signed-in Apple ID.

---

## 3. Google OAuth Configuration

1. Go to [Google Cloud Console](https://console.cloud.google.com/) → APIs & Services → Credentials.
2. Create an OAuth 2.0 Client ID:
   - **Application type**: iOS — enter the bundle ID from `app.json`
   - **Application type**: Android — enter the package name and SHA-1 fingerprint
3. Download `GoogleService-Info.plist` (iOS) and `google-services.json` (Android) and place in `mobile/`.
4. Copy the **iOS Client ID** into `EXPO_PUBLIC_GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_ID`.

---

## 4. Facebook OAuth Configuration

1. Go to [Meta for Developers](https://developers.facebook.com/) → Your App → Settings → Basic.
2. Note the **App ID** (`FACEBOOK_APP_ID`) and **App Secret** (`FACEBOOK_APP_SECRET`).
3. Under **Facebook Login** → Settings, add the Expo redirect URI:
   ```
   https://auth.expo.io/@<your-expo-username>/tdahouse
   ```

---

## 5. Apple Sign In Configuration

1. Go to [Apple Developer Portal](https://developer.apple.com/) → Certificates, Identifiers & Profiles → Identifiers.
2. Select your App ID → enable **Sign In with Apple**.
3. Set `APPLE_BUNDLE_ID` to match your App ID (e.g., `com.yourname.tdahouse`).
4. Build with `eas build` or open the project in Xcode to enable the capability in the Signing & Capabilities tab.

---

## 6. Testing Locally

### Sign up with Google
1. Launch the app → tap **Continue with Google** → complete Google OAuth → verify you reach the home screen.
2. Check the backend: `GET /api/v1/users/me` with the returned JWT → should return the new user profile.

### Sign up with Apple (device/Simulator only)
1. Sign in with Apple ID in Simulator settings first.
2. Launch the app → tap **Continue with Apple** → confirm on the system sheet → verify home screen.

### Sign up with Facebook
1. Launch the app → tap **Continue with Facebook** → complete OAuth in the browser → verify home screen.

### Cross-provider conflict
1. Register with Google using email `test@example.com`.
2. Attempt to sign up with Facebook using the same email.
3. Verify the app shows the "account already registered via Google" message.

### Session persistence
1. Log in via any provider, force-close the app, reopen it.
2. Verify the home screen is shown immediately.
3. Check the background validation by intercepting network calls — `/auth/me` should be called within a few seconds of launch.

### Sign out
1. Navigate to the profile/settings screen, tap **Sign Out**.
2. Verify the app returns to the login screen.
3. Re-open the app — verify the login screen is shown (not the home screen).

---

## 7. Key File Locations

| File | Purpose |
|------|---------|
| `backend/src/auth/auth.controller.ts` | Add new SSO routes |
| `backend/src/auth/auth.service.ts` | Add SSO registration/login logic |
| `backend/src/auth/sso/google.strategy.ts` | Google token verification |
| `backend/src/auth/sso/facebook.strategy.ts` | Facebook token verification |
| `backend/src/auth/sso/apple.strategy.ts` | Apple token verification |
| `backend/src/users/user.entity.ts` | Add new columns |
| `backend/src/migrations/<ts>-AddSsoAuth.ts` | DB migration |
| `shared/types/user.ts` | Updated UserProfile + new SsoLoginDto |
| `mobile/app/login.tsx` | Replace with SSO-only welcome screen |
| `mobile/hooks/use-auth.ts` | Add SSO-specific hooks |
| `mobile/services/sso.ts` | New: SSO provider orchestration |
