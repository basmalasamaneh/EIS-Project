import { ReactNode } from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';

import { colors } from '../theme/colors';

type Props = {
  title?: string;
  subtitle?: string;
  children?: ReactNode;
  icon?: ReactNode;
  tone?: 'default' | 'success' | 'warning' | 'danger';
  style?: ViewStyle;
};

export function InfoCard({ title, subtitle, children, icon, tone = 'default', style }: Props) {
  return (
    <View style={[styles.card, toneStyles[tone], style]}>
      <View style={styles.header}>
        {icon ? <View style={styles.icon}>{icon}</View> : null}
        <View style={styles.titleWrap}>
          {title ? <Text style={styles.title}>{title}</Text> : null}
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
      </View>
      {children ? <View style={styles.body}>{children}</View> : null}
    </View>
  );
}

const toneStyles = StyleSheet.create({
  default: {
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  success: {
    borderColor: '#B8E6D2',
    backgroundColor: colors.successSoft,
  },
  warning: {
    borderColor: '#FFD9A8',
    backgroundColor: colors.warningSoft,
  },
  danger: {
    borderColor: '#FAC5C0',
    backgroundColor: colors.emergencySoft,
  },
});

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  icon: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleWrap: {
    flex: 1,
  },
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  subtitle: {
    marginTop: 3,
    color: colors.muted,
    fontSize: 13,
    lineHeight: 18,
  },
  body: {
    marginTop: 14,
  },
});
