import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import {
  extractAudioItems,
  fetchWord,
  getPrimaryPhonetic,
  normalizeSearchInput,
  validateSearchInput
} from "../api/dictionary";
import PronunciationButton from "../components/PronunciationButton";
import { getSuggestions } from "../data/wordSuggestions";

export default function DictionaryScreen({
  history,
  navigation,
  onToggleTheme,
  route,
  onSuccessfulSearch,
  theme,
  themeMode
}) {
  const [query, setQuery] = useState("");
  const [lastSearch, setLastSearch] = useState("");
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [validationError, setValidationError] = useState("");
  const [openMeaningKeys, setOpenMeaningKeys] = useState({});
  const [showSuggestions, setShowSuggestions] = useState(false);
  const styles = createStyles(theme);

  const primaryEntry = entries[0];
  const audioItems = useMemo(() => extractAudioItems(entries), [entries]);
  const suggestions = useMemo(
    () => getSuggestions(query, history),
    [history, query]
  );
  const meaningCount = useMemo(
    () =>
      entries.reduce(
        (total, entry) => total + (Array.isArray(entry.meanings) ? entry.meanings.length : 0),
        0
      ),
    [entries]
  );

  const runSearch = useCallback(
    async (rawWord) => {
      const word = normalizeSearchInput(rawWord);
      const validationMessage = validateSearchInput(word);

      if (validationMessage) {
        setValidationError(validationMessage);
        return;
      }

      Keyboard.dismiss();
      setShowSuggestions(false);
      setValidationError("");
      setError(null);
      setLoading(true);

      try {
        const data = await fetchWord(word);
        setEntries(data);
        const displayedWord = data[0]?.word || word;
        setLastSearch(displayedWord.toLowerCase());
        setQuery(displayedWord);
        setOpenMeaningKeys({ "0-0": true });
        onSuccessfulSearch(displayedWord);
      } catch (searchError) {
        setEntries([]);
        setError({
          type: searchError.code || "SEARCH_ERROR",
          message: searchError.message || "Something went wrong. Try again."
        });
      } finally {
        setLoading(false);
      }
    },
    [onSuccessfulSearch]
  );

  useEffect(() => {
    const historyWord = route.params?.historyWord;

    if (!historyWord) {
      return;
    }

    if (historyWord !== lastSearch) {
      runSearch(historyWord);
    }

    navigation.setParams({ historyWord: undefined });
  }, [lastSearch, navigation, route.params?.historyWord, runSearch]);

  const retrySearch = () => {
    runSearch(lastSearch || query);
  };

  const toggleMeaning = (key) => {
    setOpenMeaningKeys((currentKeys) => ({
      ...currentKeys,
      [key]: !currentKeys[key]
    }));
  };

  const selectSuggestion = (word) => {
    setQuery(word);
    setShowSuggestions(false);
    runSearch(word);
  };

  return (
    <View style={styles.root}>
      <View style={styles.searchPanel}>
        <View style={styles.titleRow}>
          <Text style={styles.screenTitle}>Dictionary</Text>
          <Pressable
            accessibilityLabel="Toggle light and dark mode"
            onPress={onToggleTheme}
            style={({ pressed }) => [
              styles.modeButton,
              pressed && styles.modeButtonPressed
            ]}
          >
            <Ionicons
              color={theme.accent}
              name={themeMode === "dark" ? "sunny-outline" : "moon-outline"}
              size={21}
            />
          </Pressable>
        </View>

        <View>
          <View style={styles.searchRow}>
            <TextInput
              autoCapitalize="none"
              autoCorrect={false}
              onBlur={() => {
                setTimeout(() => setShowSuggestions(false), 120);
              }}
              onChangeText={(value) => {
                setQuery(value);
                setShowSuggestions(true);
                if (validationError) {
                  setValidationError("");
                }
              }}
              onFocus={() => setShowSuggestions(true)}
              onSubmitEditing={() => runSearch(query)}
              placeholder="Search an English word"
              placeholderTextColor={theme.muted}
              returnKeyType="search"
              style={styles.input}
              value={query}
            />
            <Pressable
              accessibilityLabel="Search word"
              disabled={loading}
              onPress={() => runSearch(query)}
              style={({ pressed }) => [
                styles.searchButton,
                pressed && styles.searchButtonPressed,
                loading && styles.searchButtonDisabled
              ]}
            >
              <Ionicons color={theme.white} name="search" size={20} />
            </Pressable>
          </View>

          {showSuggestions && suggestions.length > 0 ? (
            <View style={styles.suggestionBox}>
              {suggestions.map((word) => (
                <Pressable
                  key={word}
                  onPress={() => selectSuggestion(word)}
                  style={({ pressed }) => [
                    styles.suggestionItem,
                    pressed && styles.suggestionPressed
                  ]}
                >
                  <Ionicons name="search-outline" size={17} color={theme.icon} />
                  <Text style={styles.suggestionText}>{word}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>

        {validationError ? (
          <Text style={styles.validationText}>{validationError}</Text>
        ) : null}
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator color={theme.accent} size="large" />
          <Text style={styles.stateText}>Searching dictionary...</Text>
        </View>
      ) : error ? (
        <View style={styles.centerState}>
          <Ionicons
            color={error.type === "WORD_NOT_FOUND" ? theme.accent : theme.danger}
            name={
              error.type === "WORD_NOT_FOUND"
                ? "search-outline"
                : "alert-circle-outline"
            }
            size={36}
          />
          <Text style={styles.errorTitle}>
            {error.type === "WORD_NOT_FOUND"
              ? "No match found"
              : "Something went wrong"}
          </Text>
          <Text style={styles.stateText}>{error.message}</Text>
          <Pressable onPress={retrySearch} style={styles.retryButton}>
            <Ionicons color={theme.white} name="refresh" size={18} />
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : primaryEntry ? (
        <ScrollView contentContainerStyle={styles.resultsContent}>
          <View style={styles.heroCard}>
            <View style={styles.wordHeader}>
              <View style={styles.wordTextBlock}>
                <Text style={styles.word}>{primaryEntry.word}</Text>
                {getPrimaryPhonetic(primaryEntry) ? (
                  <Text style={styles.phonetic}>
                    {getPrimaryPhonetic(primaryEntry)}
                  </Text>
                ) : null}
              </View>
              {audioItems[0] ? (
                <PronunciationButton compact item={audioItems[0]} theme={theme} />
              ) : null}
            </View>

            <View style={styles.summaryRow}>
              <View style={styles.summaryPill}>
                <Ionicons name="layers-outline" size={16} color={theme.accent} />
                <Text style={styles.summaryText}>
                  {meaningCount} {meaningCount === 1 ? "meaning" : "meanings"} found
                </Text>
              </View>
              <Text style={styles.tapHint}>Tap a meaning to view details</Text>
            </View>
          </View>

          {audioItems.length > 1 ? (
            <View style={styles.audioSection}>
              <Text style={styles.sectionLabel}>More pronunciations</Text>
              <View style={styles.audioList}>
                {audioItems.slice(1).map((item) => (
                  <PronunciationButton item={item} key={item.audio} theme={theme} />
                ))}
              </View>
            </View>
          ) : null}

          {entries.map((entry, entryIndex) => (
            <View key={`${entry.word}-${entryIndex}`} style={styles.entryBlock}>
              {(entry.meanings || []).map((meaning, meaningIndex) => {
                const meaningKey = `${entryIndex}-${meaningIndex}`;
                const isOpen = Boolean(openMeaningKeys[meaningKey]);
                const definitions = meaning.definitions || [];

                return (
                  <View
                    key={`${meaning.partOfSpeech}-${meaningIndex}`}
                    style={[styles.meaningBlock, isOpen && styles.meaningBlockOpen]}
                  >
                    <Pressable
                      onPress={() => toggleMeaning(meaningKey)}
                      style={styles.meaningHeader}
                    >
                      <View style={styles.partOfSpeechBlock}>
                        <Text style={styles.partOfSpeech}>
                          {meaning.partOfSpeech || "Meaning"}
                        </Text>
                        <Text style={styles.definitionCount}>
                          {definitions.length}{" "}
                          {definitions.length === 1 ? "definition" : "definitions"}
                        </Text>
                      </View>
                      <Ionicons
                        color={theme.accent}
                        name={isOpen ? "chevron-up" : "chevron-down"}
                        size={22}
                      />
                    </Pressable>

                    {isOpen ? (
                      <View style={styles.definitionList}>
                        {definitions.map((definition, index) => (
                          <View
                            key={`${definition.definition}-${index}`}
                            style={styles.definitionRow}
                          >
                            <Text style={styles.definitionNumber}>{index + 1}.</Text>
                            <View style={styles.definitionContent}>
                              <Text style={styles.definitionText}>
                                {definition.definition}
                              </Text>
                              {definition.example ? (
                                <Text style={styles.exampleText}>
                                  Example: {definition.example}
                                </Text>
                              ) : null}
                            </View>
                          </View>
                        ))}
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          ))}
        </ScrollView>
      ) : (
        <View style={styles.centerState}>
          <Ionicons color={theme.icon} name="book-outline" size={40} />
          <Text style={styles.emptyTitle}>Search for a word</Text>
          <Text style={styles.stateText}>
            Enter an English word to view definitions, examples, parts of
            speech, and available pronunciations.
          </Text>
        </View>
      )}
    </View>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
  root: {
    backgroundColor: theme.background,
    flex: 1
  },
  searchPanel: {
    backgroundColor: theme.card,
    borderBottomColor: theme.border,
    borderBottomWidth: 1,
    padding: 16
  },
  titleRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 14
  },
  screenTitle: {
    color: theme.text,
    fontSize: 28,
    fontWeight: "800",
    flex: 1
  },
  modeButton: {
    alignItems: "center",
    backgroundColor: theme.input,
    borderColor: theme.border,
    borderRadius: 8,
    borderWidth: 1,
    height: 42,
    justifyContent: "center",
    width: 42
  },
  modeButtonPressed: {
    backgroundColor: theme.pressed
  },
  searchRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10
  },
  input: {
    backgroundColor: theme.input,
    borderColor: theme.border,
    borderRadius: 8,
    borderWidth: 1,
    color: theme.text,
    flex: 1,
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: 14
  },
  searchButton: {
    alignItems: "center",
    backgroundColor: theme.accent,
    borderRadius: 8,
    height: 48,
    justifyContent: "center",
    width: 52
  },
  searchButtonDisabled: {
    opacity: 0.6
  },
  searchButtonPressed: {
    backgroundColor: theme.accentDark
  },
  suggestionBox: {
    backgroundColor: theme.card,
    borderColor: theme.border,
    borderRadius: 8,
    borderWidth: 1,
    left: 0,
    marginTop: 6,
    overflow: "hidden",
    position: "absolute",
    right: 62,
    top: 48,
    zIndex: 20
  },
  suggestionItem: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    minHeight: 42,
    paddingHorizontal: 12
  },
  suggestionPressed: {
    backgroundColor: theme.pressed
  },
  suggestionText: {
    color: theme.text,
    flex: 1,
    fontSize: 15,
    textTransform: "capitalize"
  },
  validationText: {
    color: theme.danger,
    marginTop: 8
  },
  centerState: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    padding: 28
  },
  stateText: {
    color: theme.muted,
    fontSize: 15,
    lineHeight: 22,
    marginTop: 10,
    textAlign: "center"
  },
  emptyTitle: {
    color: theme.text,
    fontSize: 20,
    fontWeight: "700",
    marginTop: 12
  },
  errorTitle: {
    color: theme.danger,
    fontSize: 20,
    fontWeight: "700",
    marginTop: 12
  },
  retryButton: {
    alignItems: "center",
    backgroundColor: theme.accent,
    borderRadius: 8,
    flexDirection: "row",
    gap: 8,
    marginTop: 18,
    minHeight: 44,
    paddingHorizontal: 16
  },
  retryText: {
    color: theme.white,
    fontWeight: "700"
  },
  resultsContent: {
    padding: 16,
    paddingBottom: 32
  },
  heroCard: {
    backgroundColor: theme.card,
    borderColor: theme.border,
    borderRadius: 8,
    borderWidth: 1,
    padding: 18,
    shadowColor: theme.text,
    shadowOffset: { height: 4, width: 0 },
    shadowOpacity: 0.08,
    shadowRadius: 10
  },
  wordHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between"
  },
  wordTextBlock: {
    flex: 1
  },
  word: {
    color: theme.text,
    fontSize: 34,
    fontWeight: "900",
    textTransform: "capitalize"
  },
  phonetic: {
    color: theme.accent,
    fontSize: 17,
    marginTop: 4
  },
  audioSection: {
    marginTop: 14
  },
  summaryRow: {
    alignItems: "flex-start",
    borderTopColor: theme.border,
    borderTopWidth: 1,
    gap: 8,
    marginTop: 16,
    paddingTop: 14
  },
  summaryPill: {
    alignItems: "center",
    backgroundColor: theme.pill,
    borderColor: theme.pillBorder,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    minHeight: 34,
    paddingHorizontal: 10
  },
  summaryText: {
    color: theme.accent,
    fontSize: 14,
    fontWeight: "800"
  },
  tapHint: {
    color: theme.muted,
    fontSize: 13,
    lineHeight: 18
  },
  sectionLabel: {
    color: theme.icon,
    fontSize: 13,
    fontWeight: "700",
    textTransform: "uppercase"
  },
  audioList: {
    flexDirection: "row",
    flexWrap: "wrap"
  },
  entryBlock: {
    marginTop: 16
  },
  meaningBlock: {
    backgroundColor: theme.card,
    borderColor: theme.border,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 14,
    overflow: "hidden"
  },
  meaningBlockOpen: {
    borderColor: theme.accent
  },
  meaningHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 64,
    paddingHorizontal: 16,
    paddingVertical: 12
  },
  partOfSpeechBlock: {
    flex: 1,
    paddingRight: 12
  },
  partOfSpeech: {
    color: theme.text,
    fontSize: 19,
    fontStyle: "italic",
    fontWeight: "800",
    textTransform: "capitalize"
  },
  definitionCount: {
    color: theme.muted,
    fontSize: 13,
    marginTop: 3
  },
  definitionList: {
    borderTopColor: theme.border,
    borderTopWidth: 1,
    paddingBottom: 16,
    paddingHorizontal: 16
  },
  definitionRow: {
    flexDirection: "row",
    marginTop: 12
  },
  definitionNumber: {
    color: theme.muted,
    fontWeight: "700",
    width: 28
  },
  definitionContent: {
    flex: 1
  },
  definitionText: {
    color: theme.textSoft,
    fontSize: 15,
    lineHeight: 22
  },
  exampleText: {
    color: theme.muted,
    fontSize: 14,
    fontStyle: "italic",
    lineHeight: 21,
    marginTop: 6
  }
  });
}
