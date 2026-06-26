import { ShieldAlert } from 'lucide-react-native';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useAppSettings } from '../hooks/useAppSettings';
import { PressableScale } from './PressableScale';

type Props = {
  loading?: boolean;
  onPress: () => void;
};

export function FloatingEmergencyButton({ loading, onPress }: Props) {
  const { colors, isRTL, t } = useAppSettings();
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }),
      -1,
      false
    );
  }, [pulse]);

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: 0.28 - pulse.value * 0.2,
    transform: [{ scale: 1 + pulse.value * 0.36 }],
  }));

  return (
    <View pointerEvents="box-none" style={styles.wrapper}>
      <View
        pointerEvents="none"
        style={[
          styles.helper,
          {
            backgroundColor: colors.card,
            borderColor: colors.emergencySoft,
            shadowColor: colors.emergency,
          },
        ]}
      >
        <Text
          style={[
            styles.helperTitle,
            {
              color: colors.emergency,
              textAlign: 'center',
              writingDirection: isRTL ? 'rtl' : 'ltr',
            },
          ]}
        >
          {t('home.alertHelperTitle')}
        </Text>
        <Text
          numberOfLines={2}
          style={[
            styles.helperMessage,
            {
              color: colors.muted,
              textAlign: 'center',
              writingDirection: isRTL ? 'rtl' : 'ltr',
            },
          ]}
        >
          {t('home.alertHelperMessage')}
        </Text>
      </View>
      <Animated.View
        pointerEvents="none"
        style={[styles.pulse, { backgroundColor: colors.emergency }, pulseStyle]}
      />
      <PressableScale
        disabled={loading}
        onPress={onPress}
        accessibilityLabel={t('home.instantAlert')}
        style={styles.buttonWrapper}
      >
        <View style={styles.touchTarget}>
          <View
            style={[
              styles.circleButton,
              {
                backgroundColor: colors.emergency,
                shadowColor: colors.emergency,
              },
            ]}
          >
            {loading ? (
              <ActivityIndicator color={colors.surface} />
            ) : (
              <ShieldAlert size={30} color={colors.surface} strokeWidth={2.7} />
            )}
          </View>
          <Text
            style={[
              styles.label,
              {
                color: colors.emergency,
                writingDirection: isRTL ? 'rtl' : 'ltr',
              },
            ]}
          >
            {t('home.instantAlert')}
          </Text>
        </View>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 86,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
    elevation: 20,
  },
  helper: {
    width: 210,
    minHeight: 56,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 9,
    marginBottom: 5,
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  helperTitle: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '900',
  },
  helperMessage: {
    marginTop: 1,
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '700',
  },
  pulse: {
    position: 'absolute',
    bottom: 21,
    width: 76,
    height: 76,
    borderRadius: 38,
  },
  buttonWrapper: {
    alignItems: 'center',
  },
  touchTarget: {
    minWidth: 96,
    minHeight: 92,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleButton: {
    width: 66,
    height: 66,
    borderRadius: 33,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 12,
  },
  label: {
    marginTop: 6,
    fontWeight: '800',
    fontSize: 12,
    textAlign: 'center',
  },
});
