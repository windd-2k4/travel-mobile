import { Tabs, useFocusEffect, useSegments, useRouter } from "expo-router";
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useState, useEffect, useCallback } from 'react';
import { getCurrentUser } from '../../services/authService';
import { AppState } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

export default function TabLayout() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const segments = useSegments();

  const checkAuth = useCallback(async () => {
    try {
      const user = await getCurrentUser();
      const authenticated = !!user;
      console.log('🔍 Tab Layout - Auth check:', authenticated ? 'Logged in' : 'Logged out');
      setIsAuthenticated(authenticated);
    } catch (error) {
      console.log('🔍 Tab Layout - Auth check: Error, setting to logged out');
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  // Kiểm tra lại trạng thái đăng nhập mỗi khi tab được focus
  useFocusEffect(
    useCallback(() => {
      console.log('🔍 Tab Layout - Focus effect triggered');
      checkAuth();
    }, [checkAuth])
  );

  // Kiểm tra auth khi app state thay đổi (foreground/background)
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        console.log('🔍 Tab Layout - App became active, checking auth');
        checkAuth();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [checkAuth]);

  // Kiểm tra auth mỗi khi route thay đổi
  useEffect(() => {
    console.log('🔍 Tab Layout - Segments changed:', segments);
    checkAuth();
  }, [segments, checkAuth]);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1 }} edges={['bottom', 'top']}>
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#00846B',
        tabBarInactiveTintColor: '#789087',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#DDEBE4',
          borderTopWidth: 1,
          paddingBottom: 9,
          paddingTop: 7,
          height: 68,
          shadowColor: '#075C4F',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.06,
          shadowRadius: 12,
          elevation: 8,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '700',
          marginTop: 3,
        },
        tabBarIconStyle: {
          marginTop: 4,
        },
      }}
    >
      <Tabs.Screen 
        name="index" 
        options={{ 
          title: "Trang chủ",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons 
              name={focused ? "home" : "home-outline"} 
              size={24} 
              color={color} 
            />
          ),
        }} 
      />
      <Tabs.Screen 
        name="services" 
        options={{ 
          title: "Dịch vụ",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons 
              name={focused ? "grid" : "grid-outline"} 
              size={24} 
              color={color} 
            />
          ),
        }} 
      />
      <Tabs.Screen 
        name="bookings" 
        options={{ 
          title: "Đặt chỗ của tôi",
          tabBarIcon: ({ color, focused }) => (
            <MaterialCommunityIcons 
              name={focused ? "text-box-multiple" : "text-box-multiple-outline"} 
              size={24} 
              color={color} 
            />
          ),
          href: isAuthenticated ? undefined : null, // Ẩn tab nếu chưa đăng nhập
        }} 
      />
      <Tabs.Screen 
        name="notifications" 
        options={{ 
          title: "Thông tin",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons 
              name={focused ? "mail" : "mail-outline"} 
              size={24} 
              color={color} 
            />
          ),
          href: isAuthenticated ? undefined : null, // Ẩn tab nếu chưa đăng nhập
        }} 
      />
      <Tabs.Screen 
        name="profile" 
        options={{ 
          title: "Tài khoản",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons 
              name={focused ? "person" : "person-outline"} 
              size={24} 
              color={color} 
            />
          ),
        }} 
      />
    </Tabs>
    </SafeAreaView>
    </SafeAreaProvider>
  );
}
