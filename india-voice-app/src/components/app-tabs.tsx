
import { Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useColorScheme } from 'react-native';
import { Colors } from '@/constants/theme';

function AndroidTabs() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#E51C32',
        tabBarInactiveTintColor: '#777777',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#EEEEEE',
          height: 65,
          paddingTop: 6,
          paddingBottom: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen name="index" options={{
        title: 'Home',
        tabBarIcon: ({ color, size }) => (
          <Ionicons name="home" size={size} color={String(color)} />
        ),
      }} />

      <Tabs.Screen name="video" options={{
        title: 'Video',
        tabBarIcon: ({ color, size }) => (
          <Ionicons name="play-circle" size={size} color={String(color)} />
        ),
      }} />

      <Tabs.Screen name="live-tv" options={{
        title: 'Live TV',
        tabBarIcon: ({ color, size }) => (
          <Ionicons name="tv" size={size} color={String(color)} />
        ),
      }} />

      <Tabs.Screen name="saved" options={{
        title: 'Saved',
        tabBarIcon: ({ color, size }) => (
          <Ionicons name="bookmark" size={size} color={String(color)} />
        ),
      }} />

      <Tabs.Screen name="profile" options={{
        title: 'Profile',
        tabBarIcon: ({ color, size }) => (
          <Ionicons name="person-circle" size={size} color={String(color)} />
        ),
      }} />
    </Tabs>
  );
}

function IosTabs() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  return (
    <NativeTabs
      backgroundColor={colors.background}
      indicatorColor={colors.backgroundElement}
      labelStyle={{ selected: { color: colors.text } }}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="house" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="video">
        <NativeTabs.Trigger.Label>Video</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="play.rectangle" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="live-tv">
        <NativeTabs.Trigger.Label>Live TV</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="tv" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="saved">
        <NativeTabs.Trigger.Label>Saved</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="bookmark" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="person.crop.circle" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

export default function AppTabs() {
  return Platform.OS === 'ios' ? <IosTabs /> : <AndroidTabs />;
}
