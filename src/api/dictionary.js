import axios from "axios";

const dictionaryClient = axios.create({
  baseURL: "https://api.dictionaryapi.dev/api/v2/entries/en",
  timeout: 12000
});

const blockedTerms = [
  "fuck",
  "fucked",
  "fucking",
  "penis",
  "dildo",
  "sexual intercourse",
  "copulate",
  "virginity"
];

export function normalizeSearchInput(word) {
  return word.trim().replace(/^['"`“”‘’]+|['"`“”‘’]+$/g, "");
}

export function validateSearchInput(word) {
  const trimmedWord = normalizeSearchInput(word);

  if (!trimmedWord) {
    return "Please enter a word to search.";
  }

  if (/\s/.test(trimmedWord)) {
    return "Please search for one word, not a sentence.";
  }

  if (/\d/.test(trimmedWord)) {
    return "Please search for a word instead of numbers.";
  }

  if (/[^A-Za-z'-]/.test(trimmedWord)) {
    return "Please search for a word instead of numbers.";
  }

  return "";
}

function containsBlockedText(value = "") {
  const text = value.toLowerCase();
  return blockedTerms.some((term) => text.includes(term));
}

function cleanEntries(entries) {
  return entries
    .map((entry) => ({
      ...entry,
      meanings: (entry.meanings || [])
        .map((meaning) => ({
          ...meaning,
          definitions: (meaning.definitions || []).filter(
            (definition) =>
              !containsBlockedText(definition.definition) &&
              !containsBlockedText(definition.example)
          )
        }))
        .filter((meaning) => meaning.definitions.length > 0)
    }))
    .filter((entry) => entry.meanings.length > 0);
}

function getAudioOrigin(audioUrl = "") {
  const normalizedUrl = audioUrl.toLowerCase();

  if (normalizedUrl.includes("_us_") || normalizedUrl.includes("-us-")) {
    return "US";
  }

  if (
    normalizedUrl.includes("_gb_") ||
    normalizedUrl.includes("-gb-") ||
    normalizedUrl.includes("_uk_") ||
    normalizedUrl.includes("-uk-")
  ) {
    return "UK";
  }

  if (normalizedUrl.includes("_au_") || normalizedUrl.includes("-au-")) {
    return "Australia";
  }

  if (normalizedUrl.includes("_ca_") || normalizedUrl.includes("-ca-")) {
    return "Canada";
  }

  return "";
}

function getAudioDetails(phonetic, index) {
  const phoneticText = phonetic.text || "";
  const origin = getAudioOrigin(phonetic.audio);

  return {
    origin: origin || `Pronunciation ${index + 1}`,
    phoneticText,
    label: origin || phoneticText || `Pronunciation ${index + 1}`
  };
}

export async function fetchWord(word) {
  const normalizedWord = normalizeSearchInput(word).toLowerCase();
  const validationMessage = validateSearchInput(normalizedWord);

  if (validationMessage) {
    throw new Error(validationMessage);
  }

  try {
    const response = await dictionaryClient.get(
      `/${encodeURIComponent(normalizedWord)}`
    );

    if (!Array.isArray(response.data) || response.data.length === 0) {
      throw new Error("No dictionary data was returned for this word.");
    }

    const cleanedData = cleanEntries(response.data);

    if (cleanedData.length === 0) {
      throw new Error("No suitable dictionary meanings were found for this word.");
    }

    return cleanedData;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      if (error.response?.status === 404) {
        const notFoundError = new Error(
          "No exact match was found. Check the spelling or try another English word."
        );
        notFoundError.code = "WORD_NOT_FOUND";
        throw notFoundError;
      }

      if (error.code === "ECONNABORTED") {
        throw new Error("The request timed out. Please try again.");
      }

      if (!error.response) {
        throw new Error("Network error. Check your connection and try again.");
      }

      throw new Error("The dictionary service could not process the request.");
    }

    throw error;
  }
}

export function extractAudioItems(entries) {
  const seen = new Set();
  const audioItems = [];

  entries.forEach((entry) => {
    (entry.phonetics || []).forEach((phonetic) => {
      if (!phonetic?.audio || seen.has(phonetic.audio)) {
        return;
      }

      seen.add(phonetic.audio);
      const audioDetails = getAudioDetails(phonetic, audioItems.length);

      audioItems.push({
        audio: phonetic.audio,
        ...audioDetails
      });
    });
  });

  return audioItems;
}

export function getPrimaryPhonetic(entry) {
  return (
    entry?.phonetic ||
    entry?.phonetics?.find((phonetic) => phonetic.text)?.text ||
    ""
  );
}
