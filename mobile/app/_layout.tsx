import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import 'react-native-reanimated';
import { useCurrentUser, useValidateSession } from '../hooks/use-auth';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

if (Platform.OS === 'android') {
  void Notifications.setNotificationChannelAsync('chore-alarms', {
    name: 'Chore Alarms',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    sound: 'default',
  });
}

const queryClient = new QueryClient();

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { data: user, isLoading } = useCurrentUser();
  const segments = useSegments();
  const router = useRouter();
  const { mutate: validateSession } = useValidateSession();

  useEffect(() => {
    if (isLoading) return;
    const inPublicRoute = segments[0] === 'login';
    if (!user && !inPublicRoute) {
      router.replace('/login');
    } else if (user && inPublicRoute) {
      router.replace('/(tabs)');
    } else if (user && !inPublicRoute) {
      validateSession();
    }
  }, [user, isLoading, segments, router, validateSession]);

  if (isLoading) return null;
  return <>{children}</>;
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthGuard>
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="login" options={{ headerShown: false }} />
          <Stack.Screen name="profile" options={{ title: 'Profile', headerBackTitle: 'Back' }} />
          <Stack.Screen name="chore/create" options={{ title: 'New Chore', headerBackTitle: 'Back' }} />
          <Stack.Screen name="chore/[id]/edit" options={{ title: 'Edit Chore', headerBackTitle: 'Back' }} />
        </Stack>
        <StatusBar style="auto" />
      </AuthGuard>
    </QueryClientProvider>
  );
}
