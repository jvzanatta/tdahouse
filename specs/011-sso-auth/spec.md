# Feature Specification: SSO Authentication

**Feature Branch**: `011-sso-auth`  
**Created**: 2026-05-11  
**Status**: Draft  
**Input**: User description: "I want to enable both signup and login using sso. We should support Google, Facebook and Apple SSOs."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Sign Up with SSO Provider (Priority: P1)

A new user opens the app for the first time and wants to create an account. Instead of filling in a registration form, they tap "Continue with Google" (or Facebook or Apple), authenticate with their chosen provider, and land directly on the home screen. The home screen handles the empty state (no chores yet) — there is no separate onboarding wizard.

**Why this priority**: This is the primary onboarding path — without it, no new user can access the app. All other stories depend on a user having an account.

**Independent Test**: Tap any SSO button on a fresh install, complete the provider login, and verify a new account is created and the user reaches the home screen.

**Acceptance Scenarios**:

1. **Given** a user with no existing account, **When** they tap "Continue with Google" and authenticate successfully, **Then** a new account is created and they are taken to the home screen.
2. **Given** a user with no existing account, **When** they tap "Continue with Facebook" and authenticate successfully, **Then** a new account is created and they are taken to the home screen.
3. **Given** a user with no existing account, **When** they tap "Continue with Apple" and authenticate successfully, **Then** a new account is created and they are taken to the home screen.
4. **Given** a new user who cancels the provider's auth dialog, **When** they return to the app, **Then** they remain on the login screen with no account created and a clear message that sign-up was cancelled.

---

### User Story 2 - Log In with SSO Provider (Priority: P1)

A returning user opens the app and logs in by tapping the same SSO provider they used when they first signed up. They are authenticated and reach the home screen without entering any password.

**Why this priority**: Equal priority to sign-up — a returning user who cannot log in is effectively locked out of the app.

**Independent Test**: With an existing account created via SSO, close the app, reopen it, tap the matching SSO provider, and verify the user reaches the home screen with their data intact.

**Acceptance Scenarios**:

1. **Given** an existing account linked to Google, **When** the user taps "Continue with Google" and authenticates, **Then** they are logged in and reach the home screen.
2. **Given** an existing account linked to Facebook, **When** the user taps "Continue with Facebook" and authenticates, **Then** they are logged in and reach the home screen.
3. **Given** an existing account linked to Apple, **When** the user taps "Continue with Apple" and authenticates, **Then** they are logged in and reach the home screen.
4. **Given** a user with an Apple account, **When** they attempt to log in via Google, **Then** they see a message indicating that their account is associated with a different provider and are not logged in.

---

### User Story 3 - Sign Out (Priority: P2)

A logged-in user wants to sign out of the app. They access the setting or profile screen, tap "Sign Out", and are returned to the login screen. Their data is preserved for next login.

**Why this priority**: Necessary for shared-device scenarios and basic account management, but not blocking for core functionality.

**Independent Test**: Log in via any SSO provider, tap "Sign Out", verify the user is returned to the login screen and can log back in.

**Acceptance Scenarios**:

1. **Given** a logged-in user, **When** they tap "Sign Out", **Then** they are returned to the login/welcome screen.
2. **Given** a signed-out state, **When** the user reopens the app, **Then** they see the login screen, not the home screen.

---

### User Story 4 - Session Persistence Across App Restarts (Priority: P2)

A logged-in user closes the app and reopens it later. They are automatically taken to the home screen without having to log in again.

**Why this priority**: Improves daily usability — requiring SSO login every launch would be friction for a household chore app used multiple times a day.

**Independent Test**: Log in via SSO, background and force-close the app, reopen it, and verify the user lands on the home screen without re-authenticating.

**Acceptance Scenarios**:

1. **Given** a logged-in user who closes the app, **When** they reopen the app within a reasonable session window, **Then** they are taken directly to the home screen immediately (no loading gate); the session is validated in the background.
2. **Given** a session that has expired or been invalidated, **When** the user reopens the app and background validation detects this, **Then** they are redirected to the login screen.

---

### Edge Cases

- What happens when the SSO provider returns an error (e.g., network timeout, provider outage)?
- If the same email address exists under a different provider, the system blocks the new sign-up and shows a message directing the user to their existing provider.
- What happens when a user denies the required permissions during the provider's auth dialog?
- What happens when Apple hides the user's email (using "Hide My Email") during sign-up?
- What happens if the user's provider account has been deactivated or suspended?
- How does the system behave when the device has no internet connection during SSO login?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The login/welcome screen MUST display "Continue with Google", "Continue with Facebook", and "Continue with Apple" options.
- **FR-002**: The system MUST create a new user account on first successful SSO authentication with a provider.
- **FR-003**: The system MUST log in an existing user when they authenticate with the same provider used at sign-up.
- **FR-004**: The system MUST prevent a user from logging in with a different SSO provider than the one linked to their account, and MUST display a clear explanatory message naming the correct provider.
- **FR-011**: The system MUST detect when an email address returned by an SSO provider is already associated with a different provider's account, block the sign-up, and display a message directing the user to sign in with their existing provider.
- **FR-005**: The system MUST persist the user's session so they are not required to re-authenticate on every app launch. On launch, the home screen is shown immediately using the locally stored session; the session is silently validated with the server in the background, and the user is redirected to the login screen if the session is found to be invalid.
- **FR-006**: The system MUST provide a "Sign Out" action that deletes the locally stored session token and returns the user to the login screen. No server-side revocation is required.
- **FR-007**: The system MUST display a user-friendly error message when SSO authentication fails for any reason (provider error, network issue, permission denied).
- **FR-008**: The system MUST NOT store or expose the user's SSO provider credentials.
- **FR-009**: The system MUST capture and store a display name and profile picture URL from the SSO provider where available, to personalize the user's experience.
- **FR-010**: The system MUST support Apple's "Hide My Email" feature — accounts must not require a real email address for Apple sign-in.

### Key Entities

- **User**: Represents an authenticated person. Key attributes: unique ID, display name, avatar URL, linked SSO provider, provider-issued user ID.
- **Session**: Represents an active login. Key attributes: user reference, creation time, expiry time, validity status.
- **SSO Provider**: One of Google, Facebook, or Apple — the external service used to authenticate.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A new user can complete sign-up via any SSO provider in under 60 seconds from tapping the SSO button to reaching the home screen.
- **SC-002**: A returning user can log in via their linked SSO provider in under 30 seconds.
- **SC-003**: 95% of SSO authentication attempts that succeed at the provider level also succeed within the app (no silent failures or unexpected errors).
- **SC-004**: Users who close and reopen the app within 30 days are automatically logged in without re-authenticating (session persists for 30 days).
- **SC-005**: 100% of authentication failures surface a user-visible, actionable error message — no blank screens or unhandled states.

## Clarifications

### Session 2026-05-11

- Q: What happens if a user tries to sign up with a provider whose email already exists via a different provider? → A: Block sign-up and display a message telling the user their email is already registered via another provider, guiding them to use that provider instead. No account merging.
- Q: Where does a brand-new user land after completing SSO sign-up? → A: Directly on the home screen. The empty state (no chores yet) is handled within the home screen itself — no separate onboarding wizard.
- Q: When a user signs out, is the session revoked on the server or only cleared locally? → A: Local only — the stored session token is deleted from the device. No server-side revocation or provider-level sign-out.
- Q: How should the app validate the session on launch — immediately trust the local token or verify with the server first? → A: Show the home screen immediately from the local token, then silently validate with the server in the background. Redirect to login if the server rejects the token.

## Assumptions

- The app currently has no authentication system; this feature introduces the first and only sign-in mechanism.
- Email/password login is out of scope for this feature — SSO is the sole authentication method.
- All three SSO providers (Google, Facebook, Apple) must be supported at launch; phased rollout of individual providers is not planned.
- Apple Sign In is required because the app will be distributed on iOS (App Store policy mandates it when other social logins are present).
- User profile data (name, avatar) fetched from the SSO provider at sign-up is stored by the app; the app does not re-fetch it on every login.
- Account merging (linking multiple SSO providers to one account) is out of scope for this feature.
- The session expiry window of 30 days is a reasonable default for a personal household app; this may be revisited based on security review.
- Sign-out clears the session token locally only; no server-side revocation is performed. This is acceptable given the personal/household nature of the app.
- Users are assumed to have a valid account with at least one of the supported providers.
