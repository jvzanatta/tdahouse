import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Colors, FontSize, FontWeight, Radius, Shadows, Spacing, TouchTarget } from '@/constants/theme';
import { useCurrentUser, useLogout } from '@/hooks/use-auth';

export default function ProfileScreen() {
  const { data: user } = useCurrentUser();
  const { mutate: logout, isPending } = useLogout();

  return (
    <View style={styles.container}>
      <View style={styles.inner}>
        <Text style={styles.title}>Profile</Text>

        {user ? (
          <View style={styles.userInfo}>
            {user.displayName ? (
              <Text style={styles.displayName}>{user.displayName}</Text>
            ) : null}
            <Text style={styles.email}>{user.email}</Text>
          </View>
        ) : null}

        <TouchableOpacity
          style={[styles.signOutButton, isPending && styles.buttonDisabled]}
          onPress={() => logout()}
          disabled={isPending}
          activeOpacity={0.8}
        >
          {isPending ? (
            <ActivityIndicator color={Colors.textLight} />
          ) : (
            <Text style={styles.signOutText}>Sign Out</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surfaceBase,
  },
  inner: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  title: {
    fontSize: FontSize.h1,
    fontWeight: FontWeight.extraBold,
    color: Colors.primaryDark,
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  userInfo: {
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.lg,
  },
  displayName: {
    fontSize: FontSize.h3,
    fontWeight: FontWeight.bold,
    color: Colors.textDark,
  },
  email: {
    fontSize: FontSize.body,
    color: Colors.textMid,
  },
  signOutButton: {
    backgroundColor: Colors.coral,
    borderRadius: Radius.round,
    minHeight: TouchTarget.minHeight,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.coralGlow,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  signOutText: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.bold,
    color: Colors.textLight,
  },
});
