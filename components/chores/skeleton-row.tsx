import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { Colors, Radius, Spacing, TouchTarget } from '../../constants/theme';

export function SkeletonRow() {
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.4, duration: 600, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [opacity]);

  return (
    <Animated.View style={[styles.row, { opacity }]}>
      <View style={styles.accent} />
      <View style={styles.checkbox} />
      <View style={styles.text} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primaryBG,
    borderRadius: Radius.lg,
    marginHorizontal: Spacing.sm,
    marginVertical: Spacing.xs / 2,
    minHeight: TouchTarget.minHeight,
    overflow: 'hidden',
  },
  accent: { width: 6, alignSelf: 'stretch', backgroundColor: Colors.primaryLight },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceCard,
    marginHorizontal: Spacing.sm,
  },
  text: {
    flex: 1,
    height: 14,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceCard,
    marginRight: Spacing.sm,
  },
});
