import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useCallback, useEffect, useState } from "react";
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer
} from "@react-navigation/native";
import { createDrawerNavigator } from "@react-navigation/drawer";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";

import AppDrawerContent from "./src/components/AppDrawerContent";
import DictionaryScreen from "./src/screens/DictionaryScreen";
import { themes } from "./src/theme";

const Drawer = createDrawerNavigator();
const HISTORY_STORAGE_KEY = "dictionary.searchHistory";
const THEME_STORAGE_KEY = "dictionary.themeMode";

export default function App() {
  const [history, setHistory] = useState([]);
  const [themeMode, setThemeMode] = useState("light");
  const theme = themes[themeMode];
  const navigationTheme = {
    ...(themeMode === "dark" ? DarkTheme : DefaultTheme),
    colors: {
      ...(themeMode === "dark" ? DarkTheme.colors : DefaultTheme.colors),
      background: theme.background,
      border: theme.border,
      card: theme.card,
      notification: theme.accent,
      primary: theme.accent,
      text: theme.text
    }
  };

  useEffect(() => {
    let isMounted = true;

    async function loadStoredData() {
      try {
        const [storedHistory, storedThemeMode] = await Promise.all([
          AsyncStorage.getItem(HISTORY_STORAGE_KEY),
          AsyncStorage.getItem(THEME_STORAGE_KEY)
        ]);

        if (storedHistory && isMounted) {
          const parsedHistory = JSON.parse(storedHistory);
          if (Array.isArray(parsedHistory)) {
            setHistory(parsedHistory.filter((item) => typeof item === "string"));
          }
        }

        if (
          isMounted &&
          (storedThemeMode === "light" || storedThemeMode === "dark")
        ) {
          setThemeMode(storedThemeMode);
        }
      } catch {
        if (isMounted) {
          setHistory([]);
        }
      }
    }

    loadStoredData();

    return () => {
      isMounted = false;
    };
  }, []);

  const addToHistory = useCallback((word) => {
    const cleanedWord = word.trim().toLowerCase();
    if (!cleanedWord) {
      return;
    }

    setHistory((previousHistory) => {
      const nextHistory = [
        cleanedWord,
        ...previousHistory.filter((item) => item !== cleanedWord)
      ];

      AsyncStorage.setItem(
        HISTORY_STORAGE_KEY,
        JSON.stringify(nextHistory)
      ).catch(() => {});

      return nextHistory;
    });
  }, []);

  const removeFromHistory = useCallback((word) => {
    setHistory((previousHistory) => {
      const nextHistory = previousHistory.filter((item) => item !== word);
      AsyncStorage.setItem(
        HISTORY_STORAGE_KEY,
        JSON.stringify(nextHistory)
      ).catch(() => {});
      return nextHistory;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    AsyncStorage.removeItem(HISTORY_STORAGE_KEY).catch(() => {});
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeMode((currentMode) => {
      const nextMode = currentMode === "light" ? "dark" : "light";
      AsyncStorage.setItem(THEME_STORAGE_KEY, nextMode).catch(() => {});
      return nextMode;
    });
  }, []);

  return (
    <SafeAreaProvider>
      <NavigationContainer theme={navigationTheme}>
        <StatusBar style={themeMode === "dark" ? "light" : "dark"} />
        <Drawer.Navigator
          drawerContent={(props) => (
            <AppDrawerContent
              {...props}
              history={history}
              onClearHistory={clearHistory}
              onRemoveHistoryItem={removeFromHistory}
              onToggleTheme={toggleTheme}
              theme={theme}
              themeMode={themeMode}
            />
          )}
          screenOptions={{
            headerTintColor: theme.text,
            headerStyle: { backgroundColor: theme.card },
            drawerType: "front"
          }}
        >
          <Drawer.Screen name="Dictionary">
            {(props) => (
              <DictionaryScreen
                {...props}
                history={history}
                onSuccessfulSearch={addToHistory}
                onToggleTheme={toggleTheme}
                theme={theme}
                themeMode={themeMode}
              />
            )}
          </Drawer.Screen>
        </Drawer.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
