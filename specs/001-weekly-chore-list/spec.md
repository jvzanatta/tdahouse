# Feature Specification: Weekly Chore List

**Feature Branch**: `001-weekly-chore-list`
**Created**: 2026-05-07
**Status**: Draft
**Input**: User description: "Weekly TO-DO list, with option to pick a date for a recurring task,
such as laundry, doing dishes, and other chores. User must be able to create a new chore as
well as editing an existing one. There should be a list that shows all chores for the day and
allows to navigate to the next days."

## Clarifications

### Session 2026-05-07

- Q: Where is chore data stored — local device only, or synced to a backend with user account? → A: Backend API — chores are stored server-side, requiring user account/login.
- Q: Should users be able to mark a chore as completed for a specific day? → A: Yes, with history — completed occurrences are tracked and visible in past days.
- Q: How far forward can the user navigate from today? → A: 2 weeks forward from today; backward navigation is unlimited (full history).
- Q: How are chores ordered within a day's list? → A: User-toggleable between creation order and alphabetical (A–Z); preference persists across sessions.
- Q: How does the user access the edit form for a chore? → A: Long-press the chore row — reveals Edit and Delete options.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - View Today's Chores (Priority: P1)

A signed-in user opens the app and sees a daily chore list showing all chores scheduled for
today, including any already marked as done for that day. They can navigate forward or backward
to view chores on other days. Past days display the completion status of each chore that was
scheduled on those days.

**Why this priority**: This is the core read experience. Without it no other user story delivers
value. Every other feature depends on chores being visible.

**Independent Test**: Sign in with a test account. The list shows only chores scheduled for
that day with their completion status. Tap the forward arrow to advance to tomorrow — the list
updates. Tap back to a past day — chores show as completed or not based on history.

**Acceptance Scenarios**:

1. **Given** the user is signed in and the app is opened, **When** the home screen loads,
   **Then** the current day's chores are fetched from the backend and displayed with their
   completion state (done / not done) and the current date visible as the header.
2. **Given** the daily chore list is visible, **When** the user taps the "next day" control,
   **Then** the list updates to show chores for the following day (control is disabled once
   14 days ahead of today is reached).
3. **Given** the user has navigated forward several days, **When** they tap the "previous day"
   control, **Then** the list moves back one day at a time with no backward limit.
4. **Given** the user navigates to a past day, **When** that day's list loads, **Then** chores
   that were completed on that day are shown as done; chores not completed are shown as not done.
5. **Given** a day with no chores scheduled, **When** that day is viewed, **Then** an empty
   state message is shown (e.g., "No chores for this day").
6. **Given** the user is not signed in, **When** the app is opened, **Then** the user is
   redirected to a sign-in screen before accessing the chore list.
7. **Given** the daily chore list is visible, **When** the user taps the sort toggle,
   **Then** the list switches between creation order and alphabetical (A–Z) order; the
   selected sort mode is saved and applied on subsequent app opens.

---

### User Story 2 - Create a New Chore (Priority: P2)

A signed-in user creates a new chore by providing a name and specifying when it should recur
during the week (one or more days). The new chore is saved to the backend and immediately
appears on its scheduled days.

**Why this priority**: Creating chores is required before any list has meaningful content.
It directly enables User Story 1 to be useful.

**Independent Test**: Sign in, tap "Add Chore", enter a name (e.g., "Laundry"), select Monday
and Thursday as recurring days, and save. Navigate to the next Monday and Thursday — the chore
appears. Navigate to Wednesday — it does not appear. Sign out, sign in again — chore persists.

**Acceptance Scenarios**:

1. **Given** the user taps the "Add Chore" button, **When** the creation form opens,
   **Then** fields for chore name and day selection (checkboxes for each day of the week)
   are visible.
2. **Given** the form is filled with a name and at least one day selected, **When** the user
   saves, **Then** the chore is persisted to the backend and visible on its scheduled days.
3. **Given** the user submits the form with no name entered, **When** validation runs,
   **Then** an error message is shown and the chore is not saved.
4. **Given** the user submits the form with no days selected, **When** validation runs,
   **Then** an error message is shown and the chore is not saved.
5. **Given** a saved chore with recurring days, **When** the user views those days,
   **Then** the chore appears consistently every week on the selected days.

---

### User Story 3 - Edit an Existing Chore (Priority: P3)

A signed-in user selects an existing chore from any day's list and edits its name or recurring
days. Changes are saved to the backend and take effect immediately across all future occurrences.
Past completion history is preserved regardless of edits.

**Why this priority**: Editing is important for ongoing accuracy but is only usable after
chores have been created (P2).

**Independent Test**: Tap an existing chore, change its name and remove one recurring day,
save. Verify the updated name appears on remaining scheduled days. Navigate to a past day where
the chore was completed — historical record is still visible. Sign out and back in — changes
persist.

**Acceptance Scenarios**:

1. **Given** the user long-presses a chore row in the daily list, **When** the long-press
   is recognised, **Then** an action menu appears with "Edit" and "Delete" options.
2. **Given** the edit form is open, **When** the user changes the name and saves,
   **Then** all future instances of the chore reflect the new name.
3. **Given** the edit form is open, **When** the user changes the recurring days and saves,
   **Then** the chore appears only on the newly selected days going forward.
4. **Given** the edit form is open, **When** the user clears the chore name and saves,
   **Then** validation blocks the save and shows an error message.
5. **Given** the action menu is open, **When** the user taps "Delete", **Then** a confirmation
   prompt appears; on confirmation the chore and all its future occurrences are permanently
   removed from the backend.

---

### User Story 4 - Mark Chore as Done & View History (Priority: P2)

A signed-in user marks a chore on today's list as done. The completion is recorded for that
specific day without affecting the recurring schedule. Navigating to past days shows which
chores were completed and which were not.

**Why this priority**: Completion tracking is the primary feedback loop of a to-do list.
Ranked P2 alongside chore creation since both are required for the app to deliver its core
value proposition.

**Independent Test**: Mark "Laundry" as done on Monday. Navigate to Tuesday — "Laundry" still
appears (not done). Navigate back to Monday — "Laundry" shows as done. Navigate to last
Monday — "Laundry" shows as not done (no retroactive completion). Sign out and back in —
completion state persists.

**Acceptance Scenarios**:

1. **Given** a chore is shown in the daily list, **When** the user taps the completion
   control (e.g., checkbox), **Then** the chore is marked as done for that specific day and
   the visual state updates immediately.
2. **Given** a chore is marked as done, **When** the user taps the completion control again,
   **Then** the done state is toggled off (undone) for that day.
3. **Given** a chore is marked as done for a specific day, **When** the user navigates to the
   next occurrence of that chore (e.g., next week same day), **Then** the chore appears as
   not done (recurring schedule is unaffected).
4. **Given** the user navigates to a past day, **When** the chore list loads, **Then** chores
   completed on that day are shown with a visual done indicator; chores not completed are
   shown as not done.
5. **Given** the user navigates to a past day, **When** they tap the completion control on a
   past chore, **Then** the system allows retroactive marking (done or undone) and persists
   the change to the backend.

---

### Edge Cases

- Forward navigation is capped at 14 days from today; the control is disabled at the boundary.
- Backward navigation is unlimited; history is available as far back as the account exists.
- On a new day (past midnight), the 14-day forward window shifts automatically to the new
  current date; a user already viewing the boundary day will see the control re-enable.
- What happens if the app is opened after midnight — does "today" automatically update?
  (Assumed: today is derived from the device clock on each app open.)
- What happens if a chore name is extremely long (100+ characters)?
  (Assumed: a character limit of 100 is enforced with a visible counter or truncation.)
- What happens if the backend is unreachable when the user tries to load or save chores?
  (Assumed: a user-friendly error message is shown; the list shows last-fetched data where
  possible rather than a blank screen.)
- What happens to completion history if a chore is deleted?
  (Assumed: past completion records are soft-deleted or retained for history display; they are
  no longer navigable once the chore itself is deleted.)
- Long-pressing a completed (done) chore row still opens the edit/delete action menu; the
  completion state does not prevent editing or deletion.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The app MUST display a daily chore list showing all chores scheduled for the
  currently viewed date, fetched from the backend API for the authenticated user.
- **FR-002**: Users MUST be able to navigate backward one day at a time without limit and
  forward up to 14 days from the current date; the "next day" control MUST be disabled
  when the user reaches the 14-day forward limit.
- **FR-003**: Users MUST be able to create a new chore by providing a name and selecting one
  or more days of the week on which it recurs; the chore MUST be persisted to the backend.
- **FR-004**: Chore names MUST be required; the system MUST reject creation or editing
  attempts where the name is empty.
- **FR-005**: At least one recurring day MUST be selected when creating or editing a chore;
  the system MUST reject attempts with no days selected.
- **FR-006**: Users MUST be able to edit the name and recurring days of any existing chore;
  changes MUST be persisted to the backend.
- **FR-007**: Edits to a chore MUST apply to all future occurrences of that chore.
- **FR-008**: Users MUST be able to delete a chore, with a confirmation step before permanent
  removal from the backend.
- **FR-009**: Deleted chores MUST be removed from all future scheduled days.
- **FR-010**: When no chores are scheduled for the viewed day, the system MUST display an
  empty state message.
- **FR-011**: Users MUST authenticate with a personal account before accessing their chore
  list; unauthenticated access MUST be blocked.
- **FR-012**: Each user's chore data MUST be isolated; a user MUST only see and manage their
  own chores.
- **FR-013**: Users MUST be able to mark any chore occurrence (today or past) as done or
  undone; the completion state MUST be persisted to the backend for that specific date.
- **FR-014**: Marking a chore occurrence as done MUST NOT affect the recurring schedule;
  the chore MUST continue to appear on future scheduled days as not done.
- **FR-015**: Past days MUST display the completion status of each chore that was scheduled
  on those days, reflecting whether it was marked done or not.
- **FR-016**: Users MUST be able to toggle the sort order of the daily chore list between
  creation order and alphabetical (A–Z) order via a visible control on the list view.
- **FR-017**: The selected sort preference MUST persist across sessions and devices; it is
  stored per user account on the backend.

### Key Entities *(include if feature involves data)*

- **User Account**: Represents an authenticated user. Key attributes: unique identifier,
  credentials (managed by auth system). Each user owns a private set of chores.
- **Chore**: Represents a household task owned by a user. Key attributes: name (string,
  required, max 100 chars), recurring days (set of weekday values, at least one required),
  owner user ID, created date.
- **Chore Completion**: Records that a specific chore was marked done on a specific calendar
  date by the owning user. Key attributes: chore ID, date (YYYY-MM-DD), completed (boolean),
  recorded timestamp. One record per chore per date; toggling updates the existing record.
- **Scheduled Occurrence**: A derived view — the intersection of a chore's recurring days
  and the week being viewed, joined with any Chore Completion record for that date.
  Not stored separately; computed at query time.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can add a new chore — from tapping "Add" to seeing it in the list — in
  under 60 seconds on a standard mobile connection.
- **SC-002**: Navigating between days takes less than 2 seconds to update the displayed list
  under normal network conditions.
- **SC-003**: 100% of chores created with recurring days appear correctly on those days with
  no manual refresh required.
- **SC-004**: Editing a chore's recurring days is reflected across the weekly view within one
  navigation action.
- **SC-005**: Users can locate the edit, delete, and completion controls for any chore without
  referring to documentation (first-use success rate above 80% in usability testing).
- **SC-006**: A user's chore data and completion history are available identically on any
  device they sign in from, within 5 seconds of signing in.
- **SC-007**: Marking a chore as done or undone is reflected in the UI within 1 second of
  the user action.

## Assumptions

- Recurring chores repeat on the same weekdays every week indefinitely; there is no end date
  for recurrence in this initial version.
- "Today" is always derived from the device's local clock; the backend stores completion
  records using the date provided by the client.
- Each user has a personal account; no multi-user sharing or household collaboration is in
  scope for this version.
- Chore names are limited to 100 characters.
- The app starts on the current day when launched; navigation state is not persisted between
  sessions (the view always resets to today on app open).
- Completion history is retained as long as the user account exists; there is no automatic
  purge of past completion records in this version.
- Authentication (sign-up, sign-in, password reset) is a separate feature assumed to exist
  as a prerequisite; this spec covers chore management only for already-authenticated users.
