import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { Car, HeartPulse, ShieldCheck } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { AppButton } from '../components/AppButton';
import { AnimatedScreen } from '../components/AnimatedScreen';
import { StatusBadge } from '../components/StatusBadge';
import { colors, radius, shadows, spacing, typography } from '../theme';
import { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

export function SplashScreen({ navigation }: Props) {
  const logoScale = useSharedValue(0.82);
  const titleOpacity = useSharedValue(0);
  const taglineOpacity = useSharedValue(0);
  const taglineY = useSharedValue(18);
  const buttonOpacity = useSharedValue(0);
  const buttonY = useSharedValue(16);

  useEffect(() => {
    logoScale.value = withSpring(1, { damping: 12, stiffness: 120 });
    titleOpacity.value = withDelay(160, withTiming(1, { duration: 420 }));
    taglineOpacity.value = withDelay(320, withTiming(1, { duration: 420 }));
    taglineY.value = withDelay(320, withTiming(0, { duration: 420 }));
    buttonOpacity.value = withDelay(620, withTiming(1, { duration: 360 }));
    buttonY.value = withDelay(620, withTiming(0, { duration: 360 }));
  }, [buttonOpacity, buttonY, logoScale, taglineOpacity, taglineY, titleOpacity]);

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: logoScale.value }],
  }));

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
  }));

  const taglineStyle = useAnimatedStyle(() => ({
    opacity: taglineOpacity.value,
    transform: [{ translateY: taglineY.value }],
  }));

  const buttonStyle = useAnimatedStyle(() => ({
    opacity: buttonOpacity.value,
    transform: [{ translateY: buttonY.value }],
  }));

  return (
    <View style={styles.root}>
      <LinearGradient colors={[colors.primary, colors.secondary]} style={styles.gradient}>
        <View style={[styles.circle, styles.circleTop]} />
        <View style={[styles.circle, styles.circleMiddle]} />
        <View style={[styles.circle, styles.circleBottom]} />

        <AnimatedScreen style={styles.content}>
          <View style={styles.center}>
            <Animated.View style={[styles.logo, logoStyle]}>
              <ShieldCheck size={54} color={colors.primary} strokeWidth={2.5} />
              <View style={styles.logoBadge}>
                <Car size={18} color={colors.secondary} strokeWidth={2.6} />
              </View>
            </Animated.View>

            <Animated.View style={[styles.titleBlock, titleStyle]}>
              <Text style={styles.title}>Emergency Intelligence System</Text>
              <Text style={styles.subtitle}>EIS Driver App</Text>
            </Animated.View>

            <Animated.View style={[styles.taglineBlock, taglineStyle]}>
              <HeartPulse size={20} color={colors.tealSoft} strokeWidth={2.4} />
              <Text style={styles.tagline}>
                Your emergency profile,{'\n'}ready when every second matters.
              </Text>
            </Animated.View>
          </View>

          <Animated.View style={[styles.bottom, buttonStyle]}>
            <View style={styles.chips}>
              <StatusBadge label="Driver Profile" variant="neutral" compact />
              <StatusBadge label="Vehicle Linked" variant="info" compact />
              <StatusBadge label="Emergency Ready" variant="success" compact />
            </View>
            <AppButton
              title="Get Started"
              variant="light"
              onPress={() => navigation.navigate('Login')}
            />
          </Animated.View>
        </AnimatedScreen>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  gradient: {
    flex: 1,
    overflow: 'hidden',
  },
  content: {
    flex: 1,
    padding: spacing.xl,
  },
  circle: {
    position: 'absolute',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  circleTop: {
    width: 230,
    height: 230,
    top: -70,
    right: -86,
  },
  circleMiddle: {
    width: 150,
    height: 150,
    left: -60,
    top: 190,
  },
  circleBottom: {
    width: 280,
    height: 280,
    right: -120,
    bottom: 80,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
  },
  logo: {
    width: 108,
    height: 108,
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.lg,
  },
  logoBadge: {
    position: 'absolute',
    right: 18,
    bottom: 18,
    width: 30,
    height: 30,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.blueSoft,
  },
  titleBlock: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: {
    color: colors.surface,
    ...typography.h1,
    textAlign: 'center',
  },
  subtitle: {
    color: '#D8E8FF',
    ...typography.label,
    fontSize: 16,
    textAlign: 'center',
  },
  taglineBlock: {
    alignItems: 'center',
    gap: spacing.md,
  },
  tagline: {
    color: '#EAF2FF',
    ...typography.body,
    fontSize: 17,
    lineHeight: 27,
    textAlign: 'center',
  },
  bottom: {
    gap: spacing.lg,
    paddingBottom: spacing.lg,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
  },
});
