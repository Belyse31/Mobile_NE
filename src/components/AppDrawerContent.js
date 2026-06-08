import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  DrawerContentScrollView,
  DrawerItemList
} from "@react-navigation/drawer";
import { Ionicons } from "@expo/vector-icons";

export default function AppDrawerContent(props) {
  const {
    history,
    navigation,
    onClearHistory,
    onRemoveHistoryItem,
    onToggleTheme,
    theme,
    themeMode
  } = props;
  const styles = createStyles(theme);

  const selectHistoryItem = (word) => {
    navigation.navigate("Dictionary", { historyWord: word });
    navigation.closeDrawer();
  };

  return (
    <DrawerContentScrollView
      {...props}
      contentContainerStyle={styles.container}
    >
      <View style={styles.header}>
        <Text style={styles.title}>LexiTech Dictionary</Text>
        <Text style={styles.subtitle}>Search history</Text>
      </View>

      <Pressable
        onPress={onToggleTheme}
        style={({ pressed }) => [
          styles.themeButton,
          pressed && styles.themeButtonPressed
        ]}
      >
        <Ionicons
          name={themeMode === "dark" ? "sunny-outline" : "moon-outline"}
          size={18}
          color={theme.accent}
        />
        <Text style={styles.themeText}>
          {themeMode === "dark" ? "Light mode" : "Dark mode"}
        </Text>
      </Pressable>

      <DrawerItemList {...props} />

      <View style={styles.historySection}>
        {history.length > 0 ? (
          <Pressable
            onPress={onClearHistory}
            style={({ pressed }) => [
              styles.clearButton,
              pressed && styles.clearButtonPressed
            ]}
          >
            <Ionicons name="trash-outline" size={17} color={theme.danger} />
            <Text style={styles.clearText}>Clear history</Text>
          </Pressable>
        ) : null}

        {history.length === 0 ? (
          <Text style={styles.emptyText}>No successful searches yet.</Text>
        ) : (
          history.map((word) => (
            <View key={word} style={styles.historyItem}>
              <Pressable
                onPress={() => selectHistoryItem(word)}
                style={({ pressed }) => [
                  styles.historyWordButton,
                  pressed && styles.pressed
                ]}
              >
                <Ionicons name="time-outline" size={18} color={theme.icon} />
                <Text style={styles.historyWord}>{word}</Text>
              </Pressable>
              <Pressable
                accessibilityLabel={`Delete ${word} from search history`}
                onPress={() => onRemoveHistoryItem(word)}
                style={({ pressed }) => [
                  styles.deleteButton,
                  pressed && styles.deleteButtonPressed
                ]}
              >
                <Ionicons name="close" size={18} color={theme.danger} />
              </Pressable>
            </View>
          ))
        )}
      </View>
    </DrawerContentScrollView>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
  container: {
    backgroundColor: theme.card,
    paddingTop: 0
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 18,
    paddingTop: 24,
    borderBottomColor: theme.border,
    borderBottomWidth: 1
  },
  title: {
    color: theme.text,
    fontSize: 20,
    fontWeight: "800"
  },
  subtitle: {
    color: theme.muted,
    marginTop: 4
  },
  themeButton: {
    alignItems: "center",
    borderColor: theme.border,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    marginHorizontal: 12,
    marginTop: 12,
    minHeight: 42,
    paddingHorizontal: 12
  },
  themeButtonPressed: {
    backgroundColor: theme.pressed
  },
  themeText: {
    color: theme.text,
    fontSize: 14,
    fontWeight: "700"
  },
  historySection: {
    paddingHorizontal: 12,
    paddingTop: 12
  },
  clearButton: {
    alignItems: "center",
    alignSelf: "flex-start",
    borderColor: theme.danger,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    marginBottom: 8,
    minHeight: 38,
    paddingHorizontal: 10
  },
  clearButtonPressed: {
    backgroundColor: theme.dangerSoft
  },
  clearText: {
    color: theme.danger,
    fontSize: 13,
    fontWeight: "700"
  },
  deleteButton: {
    alignItems: "center",
    borderRadius: 8,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  deleteButtonPressed: {
    backgroundColor: theme.dangerSoft
  },
  historyItem: {
    alignItems: "center",
    borderRadius: 8,
    flexDirection: "row",
    minHeight: 44
  },
  historyWordButton: {
    alignItems: "center",
    borderRadius: 8,
    flex: 1,
    flexDirection: "row",
    gap: 10,
    minHeight: 44,
    paddingHorizontal: 10
  },
  historyWord: {
    color: theme.textSoft,
    flex: 1,
    fontSize: 15,
    textTransform: "capitalize"
  },
  emptyText: {
    color: theme.muted,
    lineHeight: 20,
    paddingHorizontal: 10,
    paddingVertical: 12
  },
  pressed: {
    backgroundColor: theme.pressed
  }
  });
}
