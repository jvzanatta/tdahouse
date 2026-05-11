# Feature Specification: Swipeable Component Replacement

**Feature Branch**: `009-swipeable-replacement`  
**Created**: 2026-05-11  
**Status**: Draft  
**Input**: User description: "temos um componente legado e deprecated no app, chamado Swipeable, temos que substituir com um mais moderno"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Swipe Actions Remain Fully Functional (Priority: P1)

As a user of the app, when I swipe on a list item (e.g., a chore or task), I expect to see and trigger the same contextual actions I had before (such as completing, deleting, or editing a chore), with no visible disruption to the experience.

**Why this priority**: This is the core behavior the app relies on. If swipe actions break, users lose a primary interaction method. All downstream features (chore management, group sharing) depend on working swipe gestures.

**Independent Test**: Can be fully tested by performing swipe gestures on any list item and verifying all previously available actions (complete, delete, snooze, etc.) still appear and respond correctly.

**Acceptance Scenarios**:

1. **Given** a list of chores is displayed, **When** the user swipes left on a chore item, **Then** the available contextual actions (e.g., complete, delete) appear as expected.
2. **Given** a list of chores is displayed, **When** the user swipes right on a chore item, **Then** any right-swipe actions (if configured) appear and function correctly.
3. **Given** a swipe action is revealed, **When** the user taps an action button, **Then** the corresponding operation (complete/delete/edit) is executed successfully.

---

### User Story 2 - Consistent Visual Appearance (Priority: P2)

As a user, the swipe action UI should look and feel consistent with the rest of the app's design system — smooth animations, proper colors, appropriate touch targets.

**Why this priority**: Visual consistency ensures users trust the interface. Broken animations or misaligned colors degrade perceived quality even if functionality works.

**Independent Test**: Can be tested by opening the app on a device, swiping list items, and visually comparing the swipe UI against the design system tokens (colors, spacing, animations).

**Acceptance Scenarios**:

1. **Given** a user swipes on a list item, **When** the action drawer opens, **Then** the animation is smooth (no jank or flicker) and action buttons match the app's color palette and spacing.
2. **Given** the user is on an iOS or Android device, **When** performing a swipe gesture, **Then** the interaction feels native and responsive on both platforms.
3. **Given** a swipe is partially performed and then cancelled, **When** the user releases without reaching the action threshold, **Then** the item snaps back smoothly to its original position.

---

### User Story 3 - No Regression in Existing Screens (Priority: P3)

All screens that previously used the Swipeable component continue to work without regression — no crashes, no layout issues, no missing actions.

**Why this priority**: Replacement work must be transparent to the user. Any screen that breaks during this migration is a regression that impacts real usage.

**Independent Test**: Can be tested by navigating through all screens that use swipe interactions and confirming each screen loads, renders, and responds to swipe gestures correctly.

**Acceptance Scenarios**:

1. **Given** the app is launched, **When** the user navigates to any screen that previously had swipeable list items, **Then** the screen renders without errors and swipe gestures work as before.
2. **Given** the app is running on both iOS and Android, **When** swipe interactions are performed, **Then** no crashes or visual regressions occur on either platform.

---

### Edge Cases

- What happens when a swipe gesture is interrupted by a scroll gesture?
- How does the system handle extremely fast swipes past the threshold?
- What if the list item content is dynamically updated while the swipe drawer is open?
- How does the component behave with accessibility settings (e.g., reduce motion) enabled?
- What happens when a list is empty and no swipeable items are rendered?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The app MUST replace all usages of the deprecated Swipeable component with a supported, actively-maintained alternative.
- **FR-002**: The replacement MUST preserve all existing swipe actions (left swipe, right swipe, action callbacks) that were previously defined.
- **FR-003**: The replacement MUST render correctly and handle gestures on both iOS and Android.
- **FR-004**: Swipe action buttons MUST maintain their current labels, icons, and colors as defined by the design system.
- **FR-005**: The swipe interaction MUST include a snap-back animation when the gesture is cancelled before reaching the action threshold.
- **FR-006**: The replacement component MUST support configurable left and right swipe actions independently (some items may only have one side).
- **FR-007**: All screens previously using the Swipeable component MUST be migrated with no remaining usages of the deprecated component.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of screens that previously used the deprecated Swipeable component are migrated, with zero remaining usages of the old component in the codebase.
- **SC-002**: All swipe interactions on migrated screens function identically to before — users can trigger every action that was previously available.
- **SC-003**: No new crashes or error reports attributable to swipe interactions appear after the migration.
- **SC-004**: Swipe animations are smooth — no visible jank or lag on mid-range devices during gesture interactions.
- **SC-005**: The migration introduces no visual regressions — swipe UI elements match the app's design system in color, spacing, and typography.

## Assumptions

- The deprecated `Swipeable` component is from `react-native-gesture-handler` (the most common source in Expo/React Native apps) and is being replaced with the recommended `ReanimatedSwipeable` or an equivalent supported alternative from the same library ecosystem.
- All current swipe actions are defined in a consistent, discoverable pattern in the codebase, making them straightforward to migrate.
- The design system tokens and action configurations currently used with the old component will remain unchanged — only the underlying component implementation changes.
- The replacement component supports the same gesture configuration API (thresholds, callbacks, directions) or an equivalent one that can be mapped without UX changes.
- Both iOS and Android are in scope for this migration.
- The scope is limited to replacing the component; no new swipe actions or behaviors are being added as part of this feature.
