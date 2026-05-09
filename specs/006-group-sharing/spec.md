# Feature Specification: Group Sharing & Collaborative Tasks

**Feature Branch**: `006-group-sharing`  
**Created**: 2026-05-09  
**Status**: Draft  
**Input**: User description: "the user should be able to share the group with another user by typing their email. If its a valid email and not the same as the user, an invite is sent via email. upon clicking the link on the email, the user accepts. then the user should start seeing the group on its home page, and should be able to add tasks to the group and check them as well. checked tasks should be a shared info as well so when something is checked, it shows as checked on all devices. we need to refactor the db so the user-group relationship is now N-N (users can have multiple groups and the same group can be shared by multiple users. store a flag on the group table so we know who created it but we need user_group table to associate user ids and group ids."

## Clarifications

### Session 2026-05-09

- Q: Can members of a shared group see who else is in the group? → A: Members see each other's display names but not email addresses.
- Q: Can tasks be deleted or edited after creation, and if so, by whom? → A: Any group member can delete or edit (rename) any task.
- Q: Can a group member remove themselves from a shared group? → A: Any non-owner member can leave; the group owner cannot leave (group remains intact with owner).
- Q: What should happen if an owner sends an invite to an email that already has a pending invite for the same group? → A: Allow it — create a second independent pending invite; all outstanding links remain valid until individually accepted, cancelled, or expired.
- Q: When an invitee without an account clicks the invite link and then signs up, how is the invite applied? → A: After signing up with the same email address, the invite is automatically applied and the group appears on their home page immediately.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Share a Group via Email Invite (Priority: P1)

A group owner opens their group and enters another user's email address to share it. If the email is valid and belongs to a different person, an invitation email is dispatched. The invitee clicks the link in the email and lands on an acceptance screen. After accepting, the group appears on their home page.

**Why this priority**: This is the foundation of the feature — without invite delivery and acceptance, no collaboration can occur.

**Independent Test**: Can be fully tested by sharing a group from one account, checking the invite email arrives, clicking the link, and confirming the group appears on the invitee's home page.

**Acceptance Scenarios**:

1. **Given** a logged-in user viewing their group, **When** they enter a valid email that is not their own and submit the invite form, **Then** an invitation email is sent to that address and a pending-invite indicator is shown in the UI.
2. **Given** an invitation email has been received, **When** the invitee clicks the acceptance link, **Then** they are taken to a confirmation screen and, upon confirming, the group is added to their account.
3. **Given** a user has accepted an invitation, **When** they open the app, **Then** the shared group appears on their home page alongside their own groups.
4. **Given** a user attempts to invite themselves (same email as the logged-in account), **When** they submit the form, **Then** an error message is shown and no invite is sent.
5. **Given** a user enters an invalid or malformed email, **When** they submit the form, **Then** an inline validation error is shown and no invite is sent.

---

### User Story 2 - Collaborate on Tasks Within a Shared Group (Priority: P2)

A member of a shared group (either the original owner or an accepted invitee) can add new chore tasks to the group and check existing tasks as complete. When any member checks off a task, all other members see it as checked immediately.

**Why this priority**: Real-time shared task state is the core collaborative value of the feature; invite delivery is meaningless without it.

**Independent Test**: Can be tested by having two accounts both joined to the same group, checking a task on one device, and confirming the task shows as checked on the other device without a manual refresh.

**Acceptance Scenarios**:

1. **Given** a shared group with at least two members, **When** any member adds a new task, **Then** the task appears in the task list for all members.
2. **Given** an unchecked task in a shared group, **When** one member marks it complete, **Then** all other members see the task as checked within a short time (under 5 seconds on a standard connection).
3. **Given** a checked task in a shared group, **When** one member unchecks it, **Then** the task reverts to unchecked for all members.

---

### User Story 3 - Re-invite and Manage Pending Invites (Priority: P3)

A group owner can see which invitations are still pending, and can resend or cancel an invite if the invitee hasn't acted yet.

**Why this priority**: Operational convenience — prevents duplicate invites and allows recovery when an email is missed.

**Independent Test**: Can be tested by sending an invite, viewing the pending list, resending, and then cancelling the invite and verifying the acceptance link is no longer valid.

**Acceptance Scenarios**:

1. **Given** a pending invite, **When** the group owner views the group's sharing settings, **Then** they see the invitee's email and a "pending" status.
2. **Given** a pending invite, **When** the owner cancels it, **Then** the invite is removed from the list and the original acceptance link no longer works.
3. **Given** a pending invite, **When** the owner resends it, **Then** a new invitation email is sent and the previous link is invalidated.

---

### Edge Cases

- What happens when an invitation link is clicked after it has expired or been cancelled?
- What happens if the invitee does not yet have an account in the app?
- What happens when the same email is invited to a group that already contains them as a member?
- What happens when a group owner deletes their account — who owns the group? (ownership transfer is out of scope; account deletion handling deferred to a future feature)
- The group owner cannot leave; attempting to leave shows an explanatory error message.
- What if two members check different tasks simultaneously — are both updates preserved?
- What happens when a member has no internet connection and checks a task — does it sync when connectivity resumes?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST allow a group member with owner privileges to invite another user by entering an email address.
- **FR-002**: The system MUST validate that the invite email is a properly formatted email address and is not the same as the inviting user's email.
- **FR-003**: The system MUST send an invitation email containing a unique, time-limited acceptance link.
- **FR-004**: The system MUST present an acceptance screen when an invitee follows the invite link, and add the group to their account upon confirmation.
- **FR-005**: The system MUST display all groups a user belongs to (both owned and joined via invite) on their home page.
- **FR-006**: The system MUST allow any member of a shared group to add tasks to that group.
- **FR-007**: The system MUST allow any member of a shared group to mark tasks as complete or incomplete.
- **FR-008**: Task completion state MUST be shared across all members — when one member checks a task, all members see it checked.
- **FR-009**: The data model MUST support a many-to-many relationship between users and groups (a user can belong to multiple groups; a group can have multiple members).
- **FR-010**: Each group MUST record which user originally created it (the creator/owner).
- **FR-011**: Invitation links MUST become invalid after they are accepted, cancelled, or expire.
- **FR-012**: The system MUST prevent duplicate membership (the same user cannot be added to the same group twice).
- **FR-013**: Group owners MUST be able to view, resend, and cancel pending invitations.
- **FR-014**: The system MUST display the display names of all members within a shared group; email addresses of other members MUST NOT be visible to any member.
- **FR-015**: Any group member MUST be able to edit (rename) or delete any task within the group; deletions are permanent and visible to all members.
- **FR-016**: Any non-owner group member MUST be able to leave a group; upon leaving, they lose access to the group and its tasks. The group owner cannot leave the group.
- **FR-017**: The system MUST allow an owner to send multiple invitations to the same email address for the same group; each invite generates an independent, uniquely-linked invitation. Accepting any one of them grants membership and invalidates all remaining outstanding invites for that email/group combination.
- **FR-018**: When a new user registers with an email address that has one or more pending invitations, the system MUST automatically apply all pending invites and add those groups to the user's home page immediately upon sign-up completion.

### Key Entities

- **Group**: A named collection of chore tasks. Records which user created it. Can be shared with multiple users.
- **User**: An authenticated person using the app. Has a display name visible to group members. Can belong to multiple groups.
- **UserGroup**: A membership record joining a User to a Group. Tracks the role (owner or member) and join date.
- **GroupInvitation**: A pending invite record linking an inviting user, a target email, and a specific group. Has a status (pending, accepted, cancelled, expired) and an expiry timestamp.
- **Task**: A chore item belonging to a Group. Has a name, completion state, and optionally a creator reference. Any group member can rename, delete, or toggle its completion state; all changes are visible to all members.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A group owner can send an invitation and the invitee receives the email within 60 seconds under normal conditions.
- **SC-002**: An invitee can complete the full accept-invite flow (click link → confirm → see group on home page) in under 2 minutes.
- **SC-003**: When a task is checked by one member, all other members see the updated state within 5 seconds on a standard mobile connection.
- **SC-004**: 100% of invitation links that have been accepted, cancelled, or expired are rejected if clicked again.
- **SC-005**: A user belonging to multiple groups sees all their groups listed correctly on the home page with no omissions.
- **SC-006**: Task additions and completions made by any member are reflected for all members without requiring a manual page refresh.

## Assumptions

- Only the original group creator (owner) can invite other users; regular members cannot invite others in this version.
- Invitation links expire after 7 days if not acted upon — a standard default for household app invitations.
- If the invitee does not yet have an account, they are directed to sign up first; upon completing registration with the same email address, all pending invitations for that email are automatically applied and the shared groups appear on their home page immediately — no second link click required.
- Group deletion is out of scope for this feature; only membership management (invite/accept/cancel) is in scope.
- The existing task-checking UI used by solo users will be extended to support shared state; no entirely new UI paradigm is introduced.
- Offline task-checking will queue the change locally and sync when the connection is restored; full offline conflict resolution is out of scope for this version.
- Only one creator per group; ownership transfer is out of scope.
