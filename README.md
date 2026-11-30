# Voice Journal 

A voice note journal built with React Native and Expo. Record audio notes with the device microphone, play them back with full controls, rename and search them and delete the ones you no longer need. Everything is stored on the device, so it works fully offline.

## Features

- **Record** voice notes with the device microphone, with live timer.
- **List** of notes showing titles, date, time and length
- **Playback controls:** play/pause, tap to seek progress bar,elapsed/total time and playback speed(0.75x, 1x, 1.5x, 2x)
- **Rename** any note
- **Search** notes by name
- **Delete** notes (with confirmation); the audio file is removed from the device too
- **Persistent storage:** notes survive closing and restarting the app
- **Permissions handling:** asks for microphone access and explains what to do if it is denied.
- **Settings:** Recording quality (High or Low) and default playback speed/
- **Feedback and support:** opens the mail app with pre-filled subject
- **Offline:** no network or account required.

# Tech Stack

| Area | Library |
|------|---------|
| **Framework** | Expo SDK 58, React Native 0.88, React 19 |
| **Navigation** | Expo Router |
| **Audio recording and playback** | expo-audio |
| **File deletion** | expo-file-system |
| **Local storage (note list and settings)** | @react-native-async-storage/async-storage |
| **Styling** | NativeWind (Tailwind CSS) |
| **Icons** | @expo/vector-icons (Ionicons) |
| **Language** | TypeScript |

# Getting started

## Requirements
- Node.js 22.13 or newer 
- Either the Expo Go app or an **Andriod/IOS emulator**

## Installation

```bash
# install dependencies
npm install

# start the dev server (add -c to clear the cache)
npx expo start
```
Then press `a` for Android, `i` for iOS, or scan the QR code with Expo Go.

## Development Build

If a native module is not available in Expo Go, create a development build instead:

```bash
npx expo run:android
# or
npx expo run:ios
```

## Useful Checks

```bash
npx tsc --noEmit        # type check
npx expo lint           # lint
npx expo-doctor         # diagnose dependency and config issues
```

## Configuration

- **URL scheme:** app.json needs a scheme (e.g., "scheme": "audiorecorder") which Expo Router requires.
- **Microphone permission text:** set the expo-audio plugin app.json.
- **Support email:** change SUPPORT_EMAIL in src/lib/recordings.ts to your own address.

## How it works

- **Recording:** useAudioRecorder records to the app's document directory (not the cache, which the system can clear). Quality is choosen from the HIGH_QUALITY or LOW_QUALITY present in Settings when each recording starts.
- **Storage:** the audio file live on disk. The list of notes (id, title, file location, created time, duration) and the settings are saved as JSON in AsyncStorage and reloaded on launch.
- **Playback:** One shared useAudioPlayer instance is reused for every row. Starting a different notes swaps its source, so only one note plays at a time.
- **Delete:** removes the file with expo-file-system, then removes the entry from the list.

## Platform notes

- On Andriod, low quality records .3pg files; High records .m4a 
- Changing quality only affects new recordings.