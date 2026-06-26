import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Bot, Car, HeartPulse, Home, Settings } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { useAppSettings } from '../hooks/useAppSettings';
import { ChatbotScreen } from '../screens/ChatbotScreen';
import { EmergencyProfileScreen } from '../screens/EmergencyProfileScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { VehicleScreen } from '../screens/VehicleScreen';
import { radius, shadows, spacing } from '../theme';
import { MainTabParamList } from '../types';

const Tab = createBottomTabNavigator<MainTabParamList>();

export function MainTabNavigator() {
  const { colors, isRTL, t } = useAppSettings();

  return (
    <Tab.Navigator
      initialRouteName="Home"
      screenOptions={{
        headerShown: false,
        animation: 'shift',
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: colors.secondary,
        tabBarInactiveTintColor: colors.muted,
        tabBarItemStyle: styles.item,
        tabBarStyle: [
          styles.tabBar,
          {
            backgroundColor: colors.card,
            borderTopColor: colors.border,
            shadowColor: colors.shadow,
          },
        ],
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarLabel: ({ focused, color }) => (
            <TabLabel label={t('common.homeTab')} color={color} focused={focused} isRTL={isRTL} />
          ),
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused}>
              <Home size={23} color={color} strokeWidth={2.5} />
            </TabIcon>
          ),
        }}
      />
      <Tab.Screen
        name="EmergencyProfile"
        component={EmergencyProfileScreen}
        options={{
          tabBarLabel: ({ focused, color }) => (
            <TabLabel label={t('common.profileTab')} color={color} focused={focused} isRTL={isRTL} />
          ),
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused}>
              <HeartPulse size={23} color={color} strokeWidth={2.5} />
            </TabIcon>
          ),
        }}
      />
      <Tab.Screen
        name="Chatbot"
        component={ChatbotScreen}
        options={{
          tabBarLabel: ({ focused, color }) => (
            <TabLabel label={t('common.assistantTab')} color={color} focused={focused} isRTL={isRTL} />
          ),
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused}>
              <Bot size={23} color={color} strokeWidth={2.5} />
            </TabIcon>
          ),
        }}
      />
      <Tab.Screen
        name="Vehicle"
        component={VehicleScreen}
        options={{
          tabBarLabel: ({ focused, color }) => (
            <TabLabel label={t('common.vehicleTab')} color={color} focused={focused} isRTL={isRTL} />
          ),
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused}>
              <Car size={23} color={color} strokeWidth={2.5} />
            </TabIcon>
          ),
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          tabBarLabel: ({ focused, color }) => (
            <TabLabel label={t('common.settingsTab')} color={color} focused={focused} isRTL={isRTL} />
          ),
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused}>
              <Settings size={23} color={color} strokeWidth={2.5} />
            </TabIcon>
          ),
        }}
      />
    </Tab.Navigator>
  );
}

function TabLabel({
  label,
  color,
  focused,
  isRTL,
}: {
  label: string;
  color: string;
  focused: boolean;
  isRTL: boolean;
}) {
  return (
    <Text
      numberOfLines={1}
      style={[
        styles.label,
        {
          color,
          fontSize: focused ? 12 : 10,
          fontWeight: focused ? '900' : '700',
          writingDirection: isRTL ? 'rtl' : 'ltr',
        },
      ]}
    >
      {label}
    </Text>
  );
}

function TabIcon({ focused, children }: { focused: boolean; children: React.ReactNode }) {
  const { colors } = useAppSettings();

  return (
    <View
      style={[
        styles.iconPill,
        focused && {
          backgroundColor: colors.blueSoft,
          transform: [{ scale: 1.06 }],
        },
      ]}
    >
      {children}
      {focused ? <Text style={[styles.activeDot, { color: colors.secondary }]}>•</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    height: 86,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.sm,
    borderTopWidth: 1,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    position: 'absolute',
    overflow: 'hidden',
    ...shadows.lg,
  },
  item: {
    minHeight: 68,
    paddingVertical: spacing.xs,
  },
  label: {
    lineHeight: 15,
    maxWidth: 68,
    textAlign: 'center',
  },
  iconPill: {
    minWidth: 48,
    height: 36,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeDot: {
    position: 'absolute',
    bottom: -9,
    fontSize: 16,
    fontWeight: '900',
  },
});
