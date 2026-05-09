import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import 'react-native-reanimated';
import { useCurrentUser } from '../hooks/use-auth';

const queryClient = new QueryClient();

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { data: user, isLoading } = useCurrentUser();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    const inPublicRoute = segments[0] === 'login' || segments[0] === 'signup';
    if (!user && !inPublicRoute) {
      router.replace('/login');
    } else if (user && inPublicRoute) {
      router.replace('/(tabs)');
    }
  }, [user, isLoading, segments, router]);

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
          <Stack.Screen name="signup" options={{ headerShown: false }} />
          <Stack.Screen name="chore/create" options={{ title: 'New Chore', headerBackTitle: 'Back' }} />
          <Stack.Screen name="chore/[id]/edit" options={{ title: 'Edit Chore', headerBackTitle: 'Back' }} />
        </Stack>
        <StatusBar style="auto" />
      </AuthGuard>
    </QueryClientProvider>
  );
}
