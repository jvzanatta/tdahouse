# Feature Specification: User Signup

**Feature Branch**: `002-user-signup`  
**Created**: 2026-05-08  
**Status**: Draft  
**Input**: User description: "Signup - add a signup page, accessible through the login page, as well as the endpoint to create a new user"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Register New Account (Priority: P1)

A new user who does not yet have an account navigates from the login page to the signup page, fills in their details, submits the form, and gains access to the app.

**Why this priority**: Core feature — without this, no new user can enter the system.

**Independent Test**: Can be fully tested by opening the app as a new user, tapping the signup link on the login screen, completing the form, confirming the user is redirected to the login screen, logging in, and confirming they land on the home screen.

**Acceptance Scenarios**:

1. **Given** the user is on the login screen, **When** they tap the "Sign up" link, **Then** they are taken to the signup screen.
2. **Given** the user is on the signup screen with valid email and password, **When** they submit the form, **Then** a new account is created and they are redirected to the login screen.
3. **Given** the user submits the signup form with an email already registered, **When** the server responds with a conflict, **Then** an inline error message indicates the email is already in use.
4. **Given** the user submits the signup form with an invalid email format, **When** validation runs, **Then** an inline error is shown and the form is not submitted.
5. **Given** the user submits the signup form with a password shorter than the minimum length, **When** validation runs, **Then** an inline error is shown and the form is not submitted.
6. **Given** the user has just signed up and is on the login screen, **When** they submit valid credentials, **Then** they are navigated to the home/main screen.

---

### User Story 2 - Return to Login (Priority: P2)

A user who accidentally navigated to the signup screen can return to the login screen without losing their place.

**Why this priority**: Important for usability but does not block the core signup path.

**Independent Test**: Can be tested by tapping "Already have an account? Log in" on the signup screen and confirming navigation back to login.

**Acceptance Scenarios**:

1. **Given** the user is on the signup screen, **When** they tap the "Log in" link, **Then** they are returned to the login screen.

---

### Edge Cases

- What happens when the network is unavailable during signup submission? → Show a user-friendly error and allow retry.
- What happens when the user submits the form multiple times rapidly? → The submit button is disabled after first tap until a response is received.
- What happens when the server returns an unexpected error (5xx)? → A generic "Something went wrong, please try again" message is shown.
- What if the password and confirm-password fields do not match? → Inline validation prevents submission and shows a mismatch error.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide a signup screen accessible via a text link ("Don't have an account? Sign up") placed below the sign-in button on the login screen.
- **FR-002**: The signup screen MUST collect at minimum: email address and password.
- **FR-003**: The signup screen MUST include a password confirmation field to prevent typos.
- **FR-004**: System MUST validate that the email field contains a properly formatted email address before submitting.
- **FR-005**: System MUST validate that the password meets the minimum length requirement (8 characters) before submitting.
- **FR-006**: System MUST validate that the password and confirm-password fields match before submitting.
- **FR-007**: System MUST disable the submit button while a signup request is in-flight to prevent duplicate submissions.
- **FR-008**: The backend endpoint (`POST /auth/register`) that accepts an email and password and creates a new user account is already implemented and MUST be covered by integration tests confirming the contract.
- **FR-009**: The backend endpoint MUST reject requests with an email address that already exists in the system and return an appropriate conflict error — already implemented; integration test required.
- **FR-010**: The backend MUST store passwords in a securely hashed form; plaintext passwords MUST NOT be persisted — already implemented via bcrypt.
- **FR-011**: On successful account creation, the app MUST navigate the user to the login screen, where they complete sign-in to access the main screen.
- **FR-012**: On failure, the app MUST display a descriptive inline error message explaining the reason.
- **FR-013**: On successful login, the app MUST navigate the user to the home/main screen. The existing `useLogin` hook handles credential submission; the navigation outcome is what this requirement governs.

### Key Entities

- **User**: Represents a registered household member. Key attributes: unique email address, hashed password, account creation timestamp.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A new user can complete the full signup flow (open app → navigate to signup → fill form → redirected to login → log in → land on home screen) in under 90 seconds.
- **SC-002**: All client-side validation errors surface immediately on field blur or form submit, with no server round-trip required.
- **SC-003**: Duplicate-email attempts are rejected 100% of the time with a clear error message.
- **SC-004**: Passwords are never stored or logged in plaintext anywhere in the system.
- **SC-005**: The signup endpoint returns a meaningful error response within 2 seconds under normal load.

## Clarifications

### Session 2026-05-08

- Q: How should the navigation entry point to signup be presented on the login screen? → A: Text link below the sign-in button reading "Don't have an account? Sign up"
- Q: Should the signup endpoint enforce rate limiting to prevent abuse? → A: No rate limiting — household app with a trusted, small user base; complexity not justified.
- Q: After successful signup, where should the app navigate the user? → A: To the login screen; the user must log in explicitly to access the main screen.
- Q: Should post-login redirect (login → home screen) be in scope for this spec? → A: Yes — the full "signup → login → home" journey is specified in this feature; FR-013 added using the existing `useLogin` hook.

## Assumptions

- The signup flow uses email + password authentication, consistent with the existing login screen.
- No email verification step is required at this stage; users gain immediate access after registration (can be added in a future feature).
- The backend `POST /auth/register` endpoint, `RegisterDto`/`AuthResponse` shared types, and `useRegister` mobile hook are **already implemented**. This feature's primary deliverable is the mobile signup screen UI and the navigation link from the login screen.
- The app requires authentication to access any screen beyond login/signup. Successful signup does NOT auto-establish a session; the user must log in explicitly after registering.
- No name or display-name field is required for the initial signup form; user profile can be extended later.
- Password minimum length is 8 characters, which is the industry-standard minimum baseline.
- The password confirmation field is validated client-side only; the server receives only the final password value.
