# Quickstart: Swipeable Component Replacement

**Feature**: 009-swipeable-replacement  
**Date**: 2026-05-11

## What Changed

The deprecated `Swipeable` component from `react-native-gesture-handler` is replaced with `ReanimatedSwipeable` — the officially recommended successor — in `mobile/components/chores/group-header.tsx`.

No new libraries are installed. Both `react-native-gesture-handler` and `react-native-reanimated` are already in the project.

## File Affected

```
mobile/components/chores/group-header.tsx
```

## Migration Summary

| Before | After |
|--------|-------|
| `import { Swipeable } from 'react-native-gesture-handler'` | `import ReanimatedSwipeable, { SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable'` |
| `useRef<Swipeable>(null)` | `useRef<SwipeableMethods>(null)` |
| `renderRightActions = () => (...)` | `renderRightActions = (_prog, _drag) => (...)` |
| `<Swipeable ref={swipeableRef} ...>` | `<ReanimatedSwipeable ref={swipeableRef} ...>` |

All other props (`overshootRight`, callbacks, children) remain unchanged.

## Running the App

```bash
cd mobile
npx expo start
```

Test swipe gestures on the group headers in the home screen to verify Invite, Rename, and Delete actions still appear and function correctly.

## Running Tests

```bash
cd mobile
npx jest components/chores/group-header
```

## Verifying No Remaining Usages of Deprecated Component

```bash
grep -r "from 'react-native-gesture-handler'" mobile/components --include="*.tsx" --include="*.ts"
```

The result should contain no direct `Swipeable` named import from the root package — only the `ReanimatedSwipeable` import from the sub-path.
