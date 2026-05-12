# Quickstart: Activity History

**Feature**: `012-activity-history`
**Date**: 2026-05-11

End-to-end validation scenarios. Run in order; each scenario builds on the previous state unless marked **[fresh]**.

---

## Prerequisites

- Backend running, migration applied (`npm run migration:run` in `backend/`)
- Two test accounts in the same group (User A and User B)
- At least one shared group chore and one personal chore for each user

---

## Scenario 1 — Empty State **[fresh]**

**Goal**: Confirm empty-state message when no completions exist.

1. Log in as User A (fresh account with no completions).
2. Tap the **History** tab (second tab, clock/list icon).
3. **Verify**: Empty-state message is displayed (e.g., "No activity yet").
4. **Verify**: No list items, no loading spinner, no error.

---

## Scenario 2 — Single Completion Appears

**Goal**: Verify a completion shows up in history with correct data.

1. (Continuing from Scenario 1 as User A.) Go to the Home tab.
2. Mark "Wash dishes" (a personal chore) as complete for today.
3. Switch to the **History** tab.
4. **Verify**: "Wash dishes" appears as the first entry.
5. **Verify**: The entry shows User A's display name and today's date.
6. **Verify**: A date separator for today is shown above the entry.

---

## Scenario 3 — Date Separators

**Goal**: Confirm separators appear at every day boundary.

1. Mark a chore complete for **yesterday** (use the Day Navigator or set your device clock back one day, or seed directly via API: `PUT /chores/:id/completions/<yesterday>`).
2. Switch to the **History** tab (pull to refresh if needed, or close and reopen).
3. **Verify**: Two date separator labels appear — one for today, one for yesterday.
4. **Verify**: Today's completions appear above yesterday's, newest first within each day.

---

## Scenario 4 — Group Completions (Housemate Visibility)

**Goal**: Confirm User A can see User B's completions in a shared group.

1. Log in as User B on a second device (or log out and in on the same device).
2. Mark a **group chore** (shared between A and B) as complete.
3. Log back in as User A.
4. Switch to the **History** tab.
5. **Verify**: User B's completion appears in User A's history.
6. **Verify**: The entry shows User B's display name (not User A's).

---

## Scenario 5 — Infinite Scroll (Pagination)

**Goal**: Verify next pages load automatically without a button.

1. Seed or create enough completions to exceed one page (> 20 total completions visible to User A).
   - Quickest: use the API directly to POST multiple completions across different dates.
2. Open the **History** tab. The first 20 entries are visible.
3. Scroll to the bottom of the list.
4. **Verify**: A loading indicator appears briefly at the bottom.
5. **Verify**: Older completions are appended below the existing entries (no full-page reload).
6. Continue scrolling until all completions are loaded.
7. **Verify**: Loading indicator disappears and no further requests are made.

---

## Scenario 6 — End-of-List Detection

**Goal**: Confirm no spurious requests after all pages are loaded.

1. (Continuing from Scenario 5, all pages loaded.)
2. Scroll up and back down to the bottom repeatedly.
3. **Verify**: No loading indicator reappears.
4. **Verify**: No additional network requests visible in the terminal / proxy.

---

## Scenario 7 — Deleted Chore History Preservation

**Goal**: Confirm completions for a deleted chore remain in history.

1. Create a new chore "Temporary chore" and mark it complete today.
2. Verify it appears in the **History** tab with name "Temporary chore".
3. Delete "Temporary chore" from the chore list.
4. Switch back to the **History** tab.
5. **Verify**: The completion entry still appears with the name "Temporary chore" (snapshot preserved).

---

## Scenario 8 — Profile Access via Header Icon

**Goal**: Confirm Profile/Sign Out is accessible from the Home tab header.

1. Open the Home tab.
2. Tap the profile icon in the header (person/avatar icon).
3. **Verify**: Profile screen appears (shows display name, email, Sign Out button).
4. Tap **Sign Out**.
5. **Verify**: App returns to the login screen.

---

## Scenario 9 — Network Error on Pagination

**Goal**: Confirm graceful handling of a mid-scroll network failure.

1. Open the **History** tab with > 20 completions.
2. Scroll to the bottom (first page loads).
3. Disable network (airplane mode or kill backend).
4. Scroll to trigger next-page fetch.
5. **Verify**: A non-blocking error indicator appears at the bottom (e.g., "Could not load more. Tap to retry.").
6. **Verify**: Already-loaded entries remain visible and interactive.
7. Re-enable network and tap retry.
8. **Verify**: Next page loads successfully.
