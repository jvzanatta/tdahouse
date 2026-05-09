import { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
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
import { useCreateGroup } from '../../hooks/use-groups';

export default function CreateGroupScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const { mutate: createGroup, isPending } = useCreateGroup();

  const handleSave = () => {
    if (!name.trim()) {
      setError('Group name is required');
      return;
    }
    setError('');
    createGroup(
      { name: name.trim() },
      {
        onSuccess: () => router.back(),
        onError: (e: unknown) => {
          const message =
            e instanceof Error ? e.message : 'Failed to create group';
          setError(message);
        },
      },
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.label}>Group name</Text>
      <TextInput
        style={[styles.input, error ? styles.inputError : null]}
        placeholder="e.g. Casa, Trabalho, Família"
        placeholderTextColor={Colors.textMid}
        value={name}
        onChangeText={(t) => {
          setName(t);
          setError('');
        }}
        maxLength={50}
        autoFocus
      />
      <View style={styles.charRow}>
        {error ? (
          <Text style={styles.error}>{error}</Text>
        ) : (
          <View />
        )}
        <Text style={styles.charCount}>{name.length}/50</Text>
      </View>

      <TouchableOpacity
        style={[styles.saveBtn, isPending && styles.saveBtnDisabled]}
        onPress={handleSave}
        disabled={isPending}
      >
        {isPending ? (
          <ActivityIndicator color={Colors.textDark} />
        ) : (
          <Text style={styles.saveBtnText}>Create Group</Text>
        )}
      </TouchableOpacity>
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
  charRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  charCount: { fontSize: FontSize.xs, color: Colors.textMid },
  error: { fontSize: FontSize.sm, color: Colors.error },
  saveBtn: {
    backgroundColor: Colors.accent,
    borderRadius: Radius.round,
    minHeight: TouchTarget.minHeight,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.lg,
    ...Shadows.accentGlow,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.bold,
    color: Colors.textDark,
  },
});
