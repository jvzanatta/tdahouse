# Feature Specification: Chore Groups

**Feature Branch**: `005-chore-groups`
**Created**: 2026-05-08
**Status**: Draft
**Input**: User description: "Grupo - o usuário deve ser capaz de criar um ou mais grupos, e associar tarefas a um grupo. Assim o usuário tem tarefas pessoais (sem grupo) e tarefas da casa, trabalho ou família separadas em grupos, que devem ser colapsaveis."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create a Group (Priority: P1)

A user wants to organize their chores by context (e.g., "Casa", "Trabalho", "Família"). They create a named group so they can associate chores to it.

**Why this priority**: Without the ability to create groups, no other group feature is possible. This is the foundational action.

**Independent Test**: Can be fully tested by creating a group and verifying it appears in the chore list screen as a collapsible section header. Delivers immediate organizational value.

**Acceptance Scenarios**:

1. **Given** the user is on the chore list screen, **When** they tap "New Group", **Then** a form/modal appears where they can enter a group name.
2. **Given** the user enters a valid group name and confirms, **When** they submit, **Then** the new group appears as a collapsible section on the chore list with zero chores.
3. **Given** the user attempts to create a group with an empty name, **When** they submit, **Then** an error message is shown and the group is not created.
4. **Given** the user attempts to create a group with a duplicate name, **When** they submit, **Then** an error message is shown and the group is not created.

---

### User Story 2 - Assign a Chore to a Group (Priority: P2)

When creating or editing a chore, a user can associate it with one of their existing groups (or leave it unassigned for personal chores).

**Why this priority**: Groups only deliver value when chores can be assigned to them. This is the core association mechanism.

**Independent Test**: Can be tested by creating a group, then creating a chore assigned to that group, and verifying it appears under the correct group section in the list.

**Acceptance Scenarios**:

1. **Given** the user is creating or editing a chore, **When** they open the group picker, **Then** they see all their existing groups plus a "No Group" (personal) option.
2. **Given** the user selects a group and saves, **When** they return to the chore list, **Then** the chore appears under the selected group's collapsible section.
3. **Given** the user selects "No Group" (or does not assign), **When** they return to the chore list, **Then** the chore appears in the ungrouped/personal section at the top.

---

### User Story 3 - Collapse and Expand Groups (Priority: P2)

A user can collapse a group section to hide its chores and reduce visual noise, then expand it again to see them.

**Why this priority**: Collapsibility is a key usability feature — groups with many chores can otherwise overwhelm the list. Tied in priority with group assignment.

**Independent Test**: Can be tested by tapping a group header to collapse it (chores hidden) and tapping again to expand (chores visible).

**Acceptance Scenarios**:

1. **Given** a group with chores is visible on the chore list, **When** the user taps the group header, **Then** the group's chores are hidden and the header shows a collapsed indicator.
2. **Given** a group is collapsed, **When** the user taps the group header, **Then** the group's chores are shown again.
3. **Given** a page reload or app restart, **When** the user returns to the chore list, **Then** the collapse/expand state is preserved per group.

---

### User Story 4 - Delete or Rename a Group (Priority: P3)

A user can rename an existing group or delete it entirely.

**Why this priority**: Maintenance operations that improve long-term usability but are not required for the initial group experience.

**Independent Test**: Can be tested independently by renaming a group and verifying the new name appears in all locations, or deleting a group and verifying its chores move to the personal section.

**Acceptance Scenarios**:

1. **Given** a group header is visible, **When** the user swipes left on the header, **Then** Rename and Delete actions are revealed (matching the chore row swipe pattern).
2. **Given** the swipe actions are revealed, **When** the user taps "Rename", **Then** an inline or modal input appears pre-filled with the current name; on confirmation the name updates everywhere.
3. **Given** the swipe actions are revealed, **When** the user taps "Delete" and confirms, **Then** the group is removed and all its chores move to the personal (ungrouped) section.

---

### Edge Cases

- What happens when a user deletes a group that has chores? → Chores are moved to the personal section (pinned at top).
- What happens if the user has no groups yet? → Only the personal section is shown (pinned at top), with a prompt to create a group.
- How does the system handle a group name that exceeds a reasonable length? → A maximum name length is enforced (assumed 50 characters) with an error message.
- What if a user tries to create more groups than a practical limit? → There is no hard limit; users may create as many groups as needed.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Users MUST be able to create a named group from the chore list screen.
- **FR-002**: Group names MUST be unique per user and non-empty.
- **FR-003**: Group names MUST be limited to a maximum of 50 characters.
- **FR-004**: Users MUST be able to assign a chore to a group when creating or editing it.
- **FR-005**: Users MUST be able to leave a chore unassigned to any group (personal chores).
- **FR-006**: The chore list MUST display groups as labeled, collapsible sections.
- **FR-007**: The personal (ungrouped) section MUST always be pinned at the top of the chore list, above all named groups.
- **FR-008**: Users MUST be able to collapse and expand group sections independently.
- **FR-009**: The collapse/expand state of each group MUST persist across sessions.
- **FR-010**: Users MUST be able to rename an existing group.
- **FR-011**: Users MUST be able to delete a group; its chores MUST be moved to the ungrouped/personal section.
- **FR-012**: System MUST prevent duplicate group names for the same user.
- **FR-013**: There is no hard limit on the number of groups a user can create.

### Key Entities *(include if feature involves data)*

- **Group**: A named container belonging to one user. Has a name (unique per user), an owner (user), an ordered list of associated chores, and a display order.
- **Chore**: Existing entity — gains an optional `group` foreign key. A chore belongs to at most one group (or none).
- **User**: Existing entity — has zero or more groups.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can create a new group in under 30 seconds from the chore list screen.
- **SC-002**: Users can assign a chore to a group in under 15 seconds during chore creation or editing.
- **SC-003**: Collapsing or expanding a group section responds within 300ms with no perceptible lag.
- **SC-004**: 90% of users successfully organize chores into at least one group within their first session after the feature is introduced.
- **SC-005**: The collapsed/expanded state of all groups is correctly restored on every app restart or screen reload.

## Clarifications

### Session 2026-05-08

- Q: How does the user access group management actions (Rename / Delete)? → A: Swipe-to-reveal actions on the group header, consistent with the chore row interaction pattern.
- Q: Where does the personal (ungrouped) section appear relative to named groups? → A: Always pinned at the top of the list, above all named groups.
- Q: Is there a maximum number of groups per user? → A: No hard limit; users may create as many groups as needed.

## Assumptions

- The app already has an authenticated user session; groups are scoped to the logged-in user only.
- Each chore belongs to at most one group (no multi-group assignment in v1).
- A "personal" or ungrouped section is always present and cannot be deleted or renamed.
- Group display order on the chore list is user-defined (drag-to-reorder is out of scope for v1; initial order is creation order).
- The collapsibility state is stored locally on the device (not synced across devices in v1).
- Bulk-moving multiple chores between groups at once is out of scope for v1.
- The feature applies to all chore types equally; no chore type is excluded from group assignment.
