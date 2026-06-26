import { LinearGradient } from 'expo-linear-gradient';
import { Car, HeartPulse, ShieldCheck } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { colors, radius, shadows, spacing, typography } from '../theme';
import { StatusBadge } from './StatusBadge';

export function DashboardHeader() {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(-18);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 360 });
    translateY.value = withDelay(60, withTiming(0, { duration: 380 }));
  }, [opacity, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <LinearGradient colors={[colors.primary, colors.secondary]} style={styles.header}>
        <View style={styles.gridOverlay}>
          {Array.from({ length: 9 }).map((_, index) => (
            <View key={index} style={styles.gridLine} />
          ))}
        </View>
        <View style={[styles.shape, styles.shapeOne]} />
        <View style={[styles.shape, styles.shapeTwo]} />

        <View style={styles.topRow}>
          <View style={styles.logo}>
            <ShieldCheck size={32} color={colors.primary} strokeWidth={2.5} />
            <View style={styles.logoBadge}>
              <Car size={15} color={colors.secondary} strokeWidth={2.6} />
            </View>
          </View>
          <StatusBadge label="PROFILE ACTIVE" variant="success" compact />
        </View>

        <View style={styles.textBlock}>
          <Text style={styles.system}>Emergency Intelligence System</Text>
          <Text style={styles.subtitle}>Driver Emergency Profile</Text>
        </View>

        <View style={styles.signalRow}>
          <View style={styles.signalItem}>
            <HeartPulse size={16} color={colors.tealSoft} strokeWidth={2.5} />
            <Text style={styles.signalText}>Emergency-ready profile</Text>
          </View>
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 238,
    borderBottomLeftRadius: radius.xxl,
    borderBottomRightRadius: radius.xxl,
    padding: spacing.xl,
    paddingTop: spacing.xxl,
    gap: spacing.xl,
    overflow: 'hidden',
    ...shadows.lg,
  },
  gridOverlay: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.12,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  gridLine: {
    width: 1,
    backgroundColor: colors.surface,
  },
  shape: {
    position: 'absolute',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  shapeOne: {
    width: 160,
    height: 160,
    right: -64,
    top: -42,
  },
  shapeTwo: {
    width: 120,
    height: 120,
    left: -52,
    bottom: -36,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
  },
  logo: {
    width: 58,
    height: 58,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoBadge: {
    position: 'absolute',
    right: 9,
    bottom: 9,
    width: 24,
    height: 24,
    borderRadius: radius.pill,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBlock: {
    gap: spacing.sm,
  },
  system: {
    color: colors.surface,
    ...typography.h1,
    fontSize: 28,
  },
  subtitle: {
    color: '#D8E8FF',
    ...typography.body,
    fontSize: 16,
  },
  signalRow: {
    flexDirection: 'row',
  },
  signalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  signalText: {
    color: colors.surface,
    ...typography.caption,
  },
});
