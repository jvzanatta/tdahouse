# Feature Specification: Activity History

**Feature Branch**: `012-activity-history`
**Created**: 2026-05-11
**Status**: Draft
**Input**: User description: "the 2nd tab on the app should display a history of actions checked, so the user can see how much stuff they did. the list needs to have a separator between dates. it should use infinite scroll."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — View Completion History (Priority: P1)

A logged-in user opens the second tab and sees a chronological list of every chore completion across their household group — their own and their housemates'. Each entry shows who completed the chore. Entries are grouped by date with a clear visual separator between each day. The user can scroll down to load older completions without navigating away.

**Why this priority**: This is the entire purpose of the feature. Without a working history list there is nothing else to build.

**Independent Test**: Log in with two accounts in the same group → each marks a chore complete on different days → open the second tab on either account → verify both completions appear (from both users), ordered newest first, each showing the completer's name, with a date separator between the two days.

**Acceptance Scenarios**:

1. **Given** any member of the user's household group has completed at least one chore, **When** the user opens the second tab, **Then** they see a list of completions (their own and their housemates') ordered from most recent to oldest.
2. **Given** completions exist on multiple calendar dates, **When** the list is rendered, **Then** each new date group is preceded by a visible date separator label (e.g., "Today", "Yesterday", or the formatted date).
3. **Given** no completions exist in the group, **When** the user opens the second tab, **Then** they see an empty-state message indicating no activity yet.
4. **Given** a completion entry, **When** it is displayed, **Then** it shows at minimum the chore name, the name of the person who completed it, and the time of completion.

---

### User Story 2 — Infinite Scroll Pagination (Priority: P2)

As the history grows over time, the user can scroll to the bottom of the currently loaded entries and the app automatically fetches and appends the next page of older completions without any explicit "Load more" button.

**Why this priority**: Pagination is required to avoid loading unbounded data, but the core list (US1) is independently valuable before pagination is added.

**Independent Test**: Seed more than one page of completions (e.g., > 20) → open the second tab → scroll to the bottom → verify older entries appear automatically without a page reload or button tap.

**Acceptance Scenarios**:

1. **Given** the user has more completions than the initial page size, **When** they scroll to the bottom of the list, **Then** the next page of older completions is fetched and appended below the existing entries.
2. **Given** all available completions have been loaded, **When** the user reaches the bottom, **Then** no further network requests are made and no loading indicator is shown.
3. **Given** a network error occurs while fetching the next page, **When** the user is at the bottom, **Then** a non-blocking error indicator appears and the user can retry by scrolling again or tapping a retry prompt.

---

### Edge Cases

- What happens when a chore that was completed is later deleted? The completion entry still appears in history using the chore name snapshot stored at the time of completion — no fallback label is needed.
- What if a user completed the same chore multiple times in one day? Each completion appears as a separate entry under the same date group.
- What if the device goes offline while paginating? The already-loaded entries remain visible; the next-page fetch fails gracefully with a retry option.
- What if dates span different time zones? All dates and times are displayed in the device's local time zone.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The second tab MUST display the chore completion history for the authenticated user's household group (all members' completions, not just the current user's).
- **FR-002**: Completions MUST be listed in reverse chronological order (newest first).
- **FR-003**: The list MUST group completions by calendar date and display a date separator label between each group.
- **FR-004**: Each completion entry MUST display the chore name, the display name of the person who marked it complete, and the time it was marked complete.
- **FR-005**: When the user has no completions, the screen MUST display an empty-state message.
- **FR-006**: The list MUST support infinite scroll: when the user reaches the end of the loaded entries, the next page MUST be fetched and appended automatically.
- **FR-007**: A loading indicator MUST be shown at the bottom of the list while a next page is being fetched.
- **FR-008**: When all completions have been loaded, the loading indicator MUST disappear and no further fetches MUST occur.
- **FR-009**: Pagination MUST use a cursor- or page-based strategy that does not duplicate or skip entries when new completions are added while the user is scrolling.
- **FR-010**: The feature MUST expose a backend endpoint that returns a paginated list of completions for the authenticated user's household group, ordered newest first, including the display name of the user who completed each item.
- **FR-011**: When a chore is marked complete, the chore's name MUST be captured and stored in the completion record at that moment; history display MUST use this snapshot and MUST NOT re-query the chore entity.

### Key Entities

- **Completion**: A record that a specific chore was marked done by a household group member at a specific timestamp. Attributes: chore name snapshot (stored at time of completion), completer's display name snapshot (stored at time of completion), completion timestamp, chore ID (for reference; kept even if chore is later deleted), user ID of the completer.
- **Household Group**: The existing group entity that links multiple users. The history endpoint returns completions across all members of the authenticated user's group.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user with 50+ completions can scroll through the entire history without a full-page reload.
- **SC-002**: The initial history screen loads and displays the first page of completions within 2 seconds on a standard mobile connection.
- **SC-003**: Date separators appear between every calendar-day boundary with no missing or duplicated separators.
- **SC-004**: Appending a new page while scrolling takes under 1 second from the moment the bottom of the list is reached.
- **SC-005**: The empty-state message is displayed whenever the user has zero completions.

## Clarifications

### Session 2026-05-11

- Q: Where does Profile/Sign Out go when Activity History takes the 2nd tab? → A: Profile/Sign Out is removed as a tab and accessed via a header icon on the Home tab.
- Q: Should the chore name be stored as a snapshot in the completion record, or looked up at query time? → A: Store chore name as a snapshot column in the completion record at the moment of completion.
- Q: Should history show only the current user's completions, or all completions in the household group? → A: Show all completions across the household group, with the name of who completed each item.

## Assumptions

- The existing `completions` table (used by the chore-completion feature) already records the user ID, chore name/ID, and a timestamp for each completion. The new endpoint queries this table.
- The current second tab (Profile/Sign Out, added in the SSO feature) will be reorganised: Activity History becomes the second tab; Profile/Sign Out is removed as a tab and instead accessible via a header icon (e.g., a person or settings icon) on the Home tab.
- Page size defaults to 20 completions per request; this is not user-configurable.
- Completions are shown for the entire household group the authenticated user belongs to. The completer's display name is stored as a snapshot on the completion record alongside the chore name snapshot.
- The chore name MUST be stored as a snapshot column on the completion record at the time the chore is marked complete. The completion endpoint reads this snapshot directly without joining the chore entity.
- Authentication is already handled by the existing JWT session; the new endpoint is protected and requires a valid token.
