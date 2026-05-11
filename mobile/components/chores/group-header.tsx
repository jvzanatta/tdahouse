import React, { useRef } from 'react';
import {
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import { type SharedValue } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import {
  Colors,
  FontSize,
  FontWeight,
  Radius,
  Shadows,
  Spacing,
  TouchTarget,
} from '../../constants/theme';
import { useUpdateGroup, useDeleteGroup } from '../../hooks/use-groups';

interface Props {
  groupId: string;
  name: string;
  choreCount: number;
  collapsed?: boolean;
  onToggle?: () => void;
}

export function GroupHeader({
  groupId,
  name,
  choreCount,
  collapsed = false,
  onToggle,
}: Props) {
  const swipeableRef = useRef<SwipeableMethods>(null);
  const router = useRouter();
  const { mutate: updateGroup } = useUpdateGroup();
  const { mutate: deleteGroup } = useDeleteGroup();

  const closeSwipeable = () => swipeableRef.current?.close();

  const handleRename = () => {
    closeSwipeable();
    Alert.prompt(
      'Rename Group',
      'Enter a new name:',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Rename',
          onPress: (newName?: string) => {
            const trimmed = newName?.trim();
            if (!trimmed) return;
            updateGroup({ id: groupId, dto: { name: trimmed } });
          },
        },
      ],
      'plain-text',
      name,
    );
  };

  const handleDelete = () => {
    closeSwipeable();
    Alert.alert(
      'Delete Group',
      `Delete "${name}"? Its chores will move to Personal.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteGroup(groupId),
        },
      ],
    );
  };

  const handleInvite = () => {
    closeSwipeable();
    router.push(`/group/${groupId}/invite`);
  };

  const renderRightActions = (_progress: SharedValue<number>, _translation: SharedValue<number>) => (
    <View style={styles.actions}>
      <TouchableOpacity style={styles.inviteAction} onPress={handleInvite}>
        <Text style={styles.actionText}>Invite</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.renameAction} onPress={handleRename}>
        <Text style={styles.actionText}>Rename</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.deleteAction} onPress={handleDelete}>
        <Text style={styles.actionText}>Delete</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <ReanimatedSwipeable
      ref={swipeableRef}
      renderRightActions={renderRightActions}
      overshootRight={false}
    >
      <TouchableOpacity
        style={styles.container}
        onPress={onToggle}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel={`${name} group, ${choreCount} chores`}
        accessibilityState={{ expanded: !collapsed }}
      >
        <View style={styles.left}>
          <View style={styles.dot} />
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{choreCount}</Text>
          </View>
        </View>
        <Text style={styles.chevron}>{collapsed ? '›' : '⌄'}</Text>
      </TouchableOpacity>
    </ReanimatedSwipeable>
  );
}

// Variant for the Personal section header (no swipe, no groupId needed)
interface PersonalHeaderProps {
  choreCount: number;
}

export function PersonalHeader({ choreCount }: PersonalHeaderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.left}>
        <View style={[styles.dot, styles.personalDot]} />
        <Text style={styles.name}>Personal</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{choreCount}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.primaryBG,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm,
    marginHorizontal: Spacing.sm,
    marginTop: Spacing.sm,
    marginBottom: Spacing.xs / 2,
    minHeight: TouchTarget.minHeight,
    ...Shadows.sm,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: Radius.round,
    backgroundColor: Colors.primary,
    marginRight: Spacing.xs,
  },
  personalDot: {
    backgroundColor: Colors.textMid,
  },
  name: {
    flex: 1,
    fontSize: FontSize.h3,
    fontWeight: FontWeight.bold,
    color: Colors.primaryDark,
  },
  badge: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.round,
    minWidth: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    marginLeft: Spacing.xs,
  },
  badgeText: {
    color: Colors.textLight,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  chevron: {
    fontSize: FontSize.h3,
    color: Colors.primary,
    marginLeft: Spacing.xs,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.sm,
    marginBottom: Spacing.xs / 2,
    marginRight: Spacing.sm,
    borderRadius: Radius.md,
    overflow: 'hidden',
  },
  inviteAction: {
    backgroundColor: Colors.skyBlue,
    paddingHorizontal: Spacing.sm,
    height: TouchTarget.minHeight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  renameAction: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.sm,
    height: TouchTarget.minHeight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteAction: {
    backgroundColor: Colors.coral,
    paddingHorizontal: Spacing.sm,
    height: TouchTarget.minHeight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionText: {
    color: Colors.textLight,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
});

