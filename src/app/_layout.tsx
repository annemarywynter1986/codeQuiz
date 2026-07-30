import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useColorSchemeName } from '@/hooks/use-theme';
import { ProgressProvider } from '@/store/progress-provider';

export default function RootLayout() {
  const scheme = useColorSchemeName();

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
          <ProgressProvider>
            <StatusBar style="auto" />
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="category/[id]" />
              {/* The quiz and its results own the whole screen: no tab bar to
                  wander off into, and no swipe-back mid-question. */}
              <Stack.Screen
                name="quiz"
                options={{ presentation: 'fullScreenModal', gestureEnabled: false }}
              />
              <Stack.Screen
                name="results"
                options={{ presentation: 'fullScreenModal', gestureEnabled: false }}
              />
            </Stack>
          </ProgressProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
