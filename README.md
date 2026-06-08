# Dictionary Mobile App

Expo SDK 54 React Native application for searching English words with the Free Dictionary API.

## API Endpoint

- `GET https://api.dictionaryapi.dev/api/v2/entries/en/{word}` - fetch dictionary entries for a validated English search term.

## Pages / Screens

- `DictionaryScreen` - search input, validation, loading state, API error state, retry, word details, definitions, examples, and pronunciation controls.
- `AppDrawerContent` - drawer navigation content with AsyncStorage-backed search history. Tapping a history item re-runs the API request and refreshes details.

## Run With Expo CLI

```bash
npm install
npm start
```

Then open the app with Expo Go SDK 54 on Android or iOS.
