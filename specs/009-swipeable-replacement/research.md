# Research: Swipeable Component Replacement

**Feature**: 009-swipeable-replacement  
**Date**: 2026-05-11

---

## Decision 1: Replacement Component

**Decision**: Use `ReanimatedSwipeable` from `react-native-gesture-handler/ReanimatedSwipeable`.

**Rationale**: `ReanimatedSwipeable` is the officially documented replacement for the deprecated `Swipeable` component. Both libraries (`react-native-gesture-handler ~2.28.0` and `react-native-reanimated ~4.1.1`) are already installed in the project, so no new dependencies are required. The replacement ships in the same package, requires no additional installation steps, and offers the same surface-level API with improved performance via Reanimated's native-driven animations.

**Alternatives considered**:
- `react-native-swipeable-item` — a third-party library with a different API; adds a new dependency; not warranted when the official successor is already available.
- Building a custom swipeable from scratch with `PanGestureHandler` — unnecessary complexity given `ReanimatedSwipeable` covers the use case exactly.

---

## Decision 2: API Migration Path

**Decision**: Minimal change to `renderRightActions` — preserve static action buttons, update signature to accept `(progressAnimatedValue, dragAnimatedValue, swipeableMethods)`.

**Rationale**: In `ReanimatedSwipeable`, the `renderRightActions` prop signature is:
```
renderRightActions?: (
  progressAnimatedValue: SharedValue<number>,
  dragAnimatedValue: SharedValue<number>,
  swipeableMethods: SwipeableMethods
) => React.ReactNode
```
The current implementation does not use the animated values — it renders three static action buttons (Invite, Rename, Delete). The updated function simply accepts and ignores the first two parameters; no animation logic needs to be ported.

**The `close()` ref method**: The `Swipeable` ref is typed as `Swipeable | null`. With `ReanimatedSwipeable`, the ref type changes to `SwipeableMethods | null`, imported from `react-native-gesture-handler`. The `.close()` method is available on `SwipeableMethods`, so the call site `swipeableRef.current?.close()` requires no change beyond the type annotation.

**The `overshootRight` prop**: Available on `ReanimatedSwipeable` with the same name and semantics — no change needed.

**Alternatives considered**: Animating action buttons using the `progressAnimatedValue` (fade-in as the drawer opens) — out of scope for this feature; YAGNI.

---

## Decision 3: Test Coverage Strategy

**Decision**: Add a Jest + React Native Testing Library smoke test for `GroupHeader` that verifies: (a) component renders without errors, and (b) the mock swipe reveals all three action buttons.

**Rationale**: The constitution requires tests for all non-trivial logic and acceptance scenarios to have passing tests. No tests currently exist for `GroupHeader`. A smoke test catches render regressions and validates the action surface without requiring a full gesture simulation harness.

**Alternatives considered**: Full gesture simulation with `react-native-gesture-handler`'s test utilities — provides stronger coverage but significantly more setup effort; a render smoke test satisfies the constitution's acceptance scenario requirement for this migration.

---

## Import Reference

Old (deprecated):
```typescript
import { Swipeable } from 'react-native-gesture-handler';
// ...
const swipeableRef = useRef<Swipeable>(null);
```

New:
```typescript
import ReanimatedSwipeable, { SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
// ...
const swipeableRef = useRef<SwipeableMethods>(null);
```

`renderRightActions` call site:
```typescript
// Old
const renderRightActions = () => ( ... );

// New — extra params accepted but unused
const renderRightActions = (
  _progress: SharedValue<number>,
  _drag: SharedValue<number>,
) => ( ... );
```

The `SharedValue` type is imported from `react-native-reanimated`.
