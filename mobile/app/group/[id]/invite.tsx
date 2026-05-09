import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Colors,
  FontSize,
  FontWeight,
  Radius,
  Shadows,
  Spacing,
  TouchTarget,
} from '../../../constants/theme';
import {
  useCancelInvite,
  useGroupInvitations,
  useResendInvite,
  useSendInvite,
} from '../../../hooks/use-invitations';
import type { GroupInvitation } from '@shared/invitation';

function formatExpiry(expiresAt: string): string {
  const days = Math.ceil(
    (new Date(expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
  );
  if (days <= 0) return 'Expired';
  if (days === 1) return 'Expires tomorrow';
  return `Expires in ${days} days`;
}

export default function InviteScreen() {
  const { id: groupId } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const { mutate: sendInvite, isPending: isSending } = useSendInvite(groupId);
  const { data: pendingInvites = [] } = useGroupInvitations(groupId);
  const { mutate: cancelInvite } = useCancelInvite(groupId);
  const { mutate: resendInvite, isPending: isResending } = useResendInvite(groupId);

  const handleSend = () => {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) {
      setError('Email is required');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Please enter a valid email address');
      return;
    }
    setError('');
    setSuccessMsg('');
    sendInvite(
      { email: trimmed },
      {
        onSuccess: () => {
          setEmail('');
          setSuccessMsg(`Invitation sent to ${trimmed}`);
        },
        onError: (e: unknown) => {
          setError(e instanceof Error ? e.message : 'Failed to send invite');
        },
      },
    );
  };

  const handleCancel = (invite: GroupInvitation) => {
    Alert.alert(
      'Cancel Invitation',
      `Cancel the invite sent to ${invite.email}?`,
      [
        { text: 'Keep', style: 'cancel' },
        {
          text: 'Cancel Invite',
          style: 'destructive',
          onPress: () => cancelInvite(invite.id),
        },
      ],
    );
  };

  const handleResend = (invite: GroupInvitation) => {
    resendInvite(invite.id, {
      onSuccess: () => Alert.alert('Resent', `Invitation resent to ${invite.email}`),
      onError: (e: unknown) => {
        Alert.alert('Error', e instanceof Error ? e.message : 'Failed to resend');
      },
    });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.label}>Invite by email</Text>
      <TextInput
        style={[styles.input, error ? styles.inputError : null]}
        placeholder="friend@example.com"
        placeholderTextColor={Colors.textMid}
        value={email}
        onChangeText={(t) => {
          setEmail(t);
          setError('');
          setSuccessMsg('');
        }}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {successMsg ? <Text style={styles.success}>{successMsg}</Text> : null}

      <TouchableOpacity
        style={[styles.sendBtn, isSending && styles.sendBtnDisabled]}
        onPress={handleSend}
        disabled={isSending}
      >
        {isSending ? (
          <ActivityIndicator color={Colors.textDark} />
        ) : (
          <Text style={styles.sendBtnText}>Send Invite</Text>
        )}
      </TouchableOpacity>

      {pendingInvites.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Pending invitations</Text>
          {pendingInvites.map((invite) => (
            <View key={invite.id} style={styles.inviteRow}>
              <View style={styles.inviteInfo}>
                <Text style={styles.inviteEmail} numberOfLines={1}>
                  {invite.email}
                </Text>
                <Text style={styles.inviteExpiry}>{formatExpiry(invite.expiresAt)}</Text>
              </View>
              <View style={styles.inviteActions}>
                <TouchableOpacity
                  style={styles.resendBtn}
                  onPress={() => handleResend(invite)}
                  disabled={isResending}
                >
                  <Text style={styles.resendBtnText}>Resend</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => handleCancel(invite)}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surfaceBase },
  content: { padding: Spacing.sm, gap: Spacing.xs },
  label: {
    fontSize: FontSize.h3,
    fontWeight: FontWeight.bold,
    color: Colors.textDark,
    marginTop: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  input: {
    backgroundColor: Colors.cream,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.sm,
    fontSize: FontSize.body,
    color: Colors.textDark,
    minHeight: TouchTarget.minHeight,
    borderWidth: 1.5,
    borderColor: 'transparent',
    ...Shadows.sm,
  },
  inputError: { borderColor: Colors.error },
  error: { fontSize: FontSize.sm, color: Colors.error },
  success: { fontSize: FontSize.sm, color: Colors.success },
  sendBtn: {
    backgroundColor: Colors.accent,
    borderRadius: Radius.round,
    minHeight: TouchTarget.minHeight,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.xs,
    ...Shadows.accentGlow,
  },
  sendBtnDisabled: { opacity: 0.6 },
  sendBtnText: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.bold,
    color: Colors.textDark,
  },
  sectionTitle: {
    fontSize: FontSize.h3,
    fontWeight: FontWeight.bold,
    color: Colors.textDark,
    marginTop: Spacing.md,
    marginBottom: Spacing.xs,
  },
  inviteRow: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...Shadows.sm,
  },
  inviteInfo: { flex: 1, marginRight: Spacing.xs },
  inviteEmail: {
    fontSize: FontSize.body,
    color: Colors.textDark,
    fontWeight: FontWeight.medium,
  },
  inviteExpiry: { fontSize: FontSize.xs, color: Colors.textMid, marginTop: 2 },
  inviteActions: { flexDirection: 'row', gap: Spacing.xs },
  resendBtn: {
    backgroundColor: Colors.primaryBG,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resendBtnText: {
    fontSize: FontSize.sm,
    color: Colors.primary,
    fontWeight: FontWeight.medium,
  },
  cancelBtn: {
    backgroundColor: Colors.coralLight,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: FontSize.sm,
    color: Colors.textLight,
    fontWeight: FontWeight.medium,
  },
});
