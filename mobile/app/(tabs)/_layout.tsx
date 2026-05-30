import { useEffect, useRef } from 'react';
import { View, TouchableOpacity, StyleSheet, Platform, Text, Animated } from 'react-native';
import { Tabs, Redirect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuthStore } from '../../stores/authStore';
import { COLORS, SHADOWS } from '../../constants/theme';

function AnimatedTabIcon({ focused, icon, iconFocused, label }: {
  focused: boolean;
  icon: keyof typeof Ionicons.glyphMap;
  iconFocused: keyof typeof Ionicons.glyphMap;
  label: string;
}) {
  const scale = useRef(new Animated.Value(focused ? 1.1 : 1)).current;
  const translateY = useRef(new Animated.Value(focused ? -2 : 0)).current;
  const dotOpacity = useRef(new Animated.Value(focused ? 1 : 0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: focused ? 1.15 : 1,
        tension: 200,
        friction: 12,
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: focused ? -3 : 0,
        tension: 200,
        friction: 12,
        useNativeDriver: true,
      }),
      Animated.timing(dotOpacity, {
        toValue: focused ? 1 : 0,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();
  }, [focused]);

  return (
    <View style={tabStyles.tabItem}>
      <Animated.View style={{ transform: [{ scale }, { translateY }] }}>
        <Ionicons
          name={focused ? iconFocused : icon}
          size={23}
          color={focused ? COLORS.tabActive : COLORS.tabInactive}
        />
      </Animated.View>
      <Text style={[tabStyles.label, focused && tabStyles.labelActive]}>{label}</Text>
      <Animated.View style={[tabStyles.dot, { opacity: dotOpacity }]} />
    </View>
  );
}

function CenterButton() {
  const scale = useRef(new Animated.Value(1)).current;

  const onPress = () => {
    Animated.sequence([
      Animated.spring(scale, { toValue: 0.88, tension: 300, friction: 8, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, tension: 250, friction: 10, useNativeDriver: true }),
    ]).start();
    router.push('/(tabs)/generate');
  };

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={1} style={tabStyles.centerWrap}>
      <Animated.View style={{ transform: [{ scale }] }}>
        <LinearGradient
          colors={[COLORS.primaryLight, COLORS.accent]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={tabStyles.centerBtn}
        >
          <Ionicons name="color-wand" size={24} color="#fff" />
        </LinearGradient>
      </Animated.View>
    </TouchableOpacity>
  );
}

export default function TabsLayout() {
  const { isAuthenticated, isLoading } = useAuthStore();

  if (!isLoading && !isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: tabStyles.bar,
        tabBarShowLabel: false,
      }}
    >
      <Tabs.Screen
        name="closet"
        options={{
          tabBarIcon: ({ focused }) => (
            <AnimatedTabIcon focused={focused} icon="shirt-outline" iconFocused="shirt" label="Armario" />
          ),
        }}
      />
      <Tabs.Screen
        name="outfits"
        options={{
          tabBarIcon: ({ focused }) => (
            <AnimatedTabIcon focused={focused} icon="layers-outline" iconFocused="layers" label="Outfits" />
          ),
        }}
      />
      <Tabs.Screen
        name="generate"
        options={{
          tabBarButton: () => <CenterButton />,
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          tabBarIcon: ({ focused }) => (
            <AnimatedTabIcon focused={focused} icon="calendar-outline" iconFocused="calendar" label="Historial" />
          ),
        }}
      />
      <Tabs.Screen
        name="advisor"
        options={{
          tabBarIcon: ({ focused }) => (
            <AnimatedTabIcon focused={focused} icon="chatbubble-ellipses-outline" iconFocused="chatbubble-ellipses" label="Asesor" />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          tabBarIcon: ({ focused }) => (
            <AnimatedTabIcon focused={focused} icon="person-outline" iconFocused="person" label="Perfil" />
          ),
        }}
      />
    </Tabs>
  );
}

const tabStyles = StyleSheet.create({
  bar: {
    backgroundColor: COLORS.tabBg,
    borderTopWidth: 0,
    height: Platform.OS === 'ios' ? 88 : 68,
    paddingBottom: Platform.OS === 'ios' ? 24 : 8,
    paddingTop: 10,
    ...SHADOWS.dark,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 2,
    minWidth: 40,
  },
  label: {
    fontSize: 9,
    fontWeight: '600',
    color: COLORS.tabInactive,
    marginTop: 2,
    letterSpacing: 0,
  },
  labelActive: {
    color: COLORS.tabActive,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.tabActive,
    marginTop: 3,
  },
  centerWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    bottom: Platform.OS === 'ios' ? 16 : 8,
    width: 56,
  },
  centerBtn: {
    width: 58,
    height: 58,
    borderRadius: 29,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: COLORS.tabBg,
    ...SHADOWS.colored,
  },
});
