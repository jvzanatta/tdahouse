import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Colors, FontSize, FontWeight, Radius, Shadows, Spacing, TouchTarget } from '../constants/theme';
import { useAppleLogin, useFacebookLogin, useGoogleLogin } from '../hooks/use-auth';

export default function LoginScreen() {
  const google = useGoogleLogin();
  const facebook = useFacebookLogin();
  const apple = useAppleLogin();

  const isLoading = google.isPending || facebook.isPending || apple.isPending;
  const error = google.error ?? facebook.error ?? apple.error;
  const errorMessage = error instanceof Error ? error.message : null;

  return (
    <View style={styles.container}>
      <View style={styles.inner}>
        <Text style={styles.title}>TDAHouse</Text>
        <Text style={styles.subtitle}>Sign in to continue</Text>

        {errorMessage && errorMessage !== 'Cancelled' ? (
          <Text style={styles.errorText}>{errorMessage}</Text>
        ) : null}

        <TouchableOpacity
          style={[styles.button, styles.googleButton, isLoading && styles.buttonDisabled]}
          onPress={() => google.mutate()}
          disabled={isLoading}
          activeOpacity={0.8}
        >
          {google.isPending ? (
            <ActivityIndicator color={Colors.textDark} />
          ) : (
            <Text style={styles.buttonText}>Continue with Google</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.facebookButton, isLoading && styles.buttonDisabled]}
          onPress={() => facebook.mutate()}
          disabled={isLoading}
          activeOpacity={0.8}
        >
          {facebook.isPending ? (
            <ActivityIndicator color={Colors.textLight} />
          ) : (
            <Text style={[styles.buttonText, styles.lightButtonText]}>
              Continue with Facebook
            </Text>
          )}
        </TouchableOpacity>

        {Platform.OS === 'ios' ? (
          <TouchableOpacity
            style={[styles.button, styles.appleButton, isLoading && styles.buttonDisabled]}
            onPress={() => apple.mutate()}
            disabled={isLoading}
            activeOpacity={0.8}
          >
            {apple.isPending ? (
              <ActivityIndicator color={Colors.textLight} />
            ) : (
              <Text style={[styles.buttonText, styles.lightButtonText]}>
                Continue with Apple
              </Text>
            )}
          </TouchableOpacity>
        ) : null}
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
    gap: Spacing.sm,
  },
  title: {
    fontSize: FontSize.display,
    fontWeight: FontWeight.extraBold,
    color: Colors.primary,
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  subtitle: {
    fontSize: FontSize.body,
    color: Colors.textMid,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  errorText: {
    color: Colors.error,
    fontSize: FontSize.sm,
    textAlign: 'center',
  },
  button: {
    borderRadius: Radius.round,
    minHeight: TouchTarget.minHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  googleButton: {
    backgroundColor: Colors.cream,
    ...Shadows.sm,
  },
  facebookButton: {
    backgroundColor: '#1877F2',
    ...Shadows.md,
  },
  appleButton: {
    backgroundColor: Colors.textDark,
    ...Shadows.md,
  },
  buttonText: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.bold,
    color: Colors.textDark,
  },
  lightButtonText: {
    color: Colors.textLight,
  },
});
