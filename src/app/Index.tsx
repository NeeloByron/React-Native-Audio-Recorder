import { useEffect, useMemo, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { Alert, Modal, View, Text, TextInput, TouchableOpacity, ScrollView,} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { File } from "expo-file-system";
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, useAudioRecorder, useAudioRecorderState, } from "expo-audio";
import RecordingRow from "../components/RecordingRow";
import SettingsModal from "../components/settingsModal";
import { DEFAULT_SETTINGS, RATES, RECORDINGS_KEY, Recording, SETTINGS_KEY, Settings, formatDate, formatDuration, } from "../lib/recordings";

export default function HomeScreen() {
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS)
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  // rename dialog state: which recording is being renamed and the draft title.
  const [renaming, setRenaming] = useState<Recording | null>(null);
  const [draftTitle, setDraftTitle] = useState("");

  // "document" keep file out of the cache directory, which the system can clear.
  const recorder = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, directory: "document", });
  const recorderState = useAudioRecorderState(recorder);

  // one shared Player; the source is swapped when a different row is played.
  const player = useAudioPlayer(null, { updateInterval: 250 });
  const playerStatus = useAudioPlayerStatus(player);

  // loads the saved recordings list from storage once on mount.
  useEffect(() => {
    (async () => {
      try {
        const [rawRecordings, rawSettings] = await Promise.all([
          AsyncStorage.getItem(RECORDINGS_KEY),
          AsyncStorage.getItem(SETTINGS_KEY),
        ]);
        if (rawRecordings) setRecordings(JSON.parse(rawRecordings) as Recording[]);
        if (rawSettings) {
          setSettings({ ...DEFAULT_SETTINGS, ...(JSON.parse(rawSettings) as Partial<Settings>) });
        }
      } catch {
        // Fall back to an empty list and default settings.
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  // saves the list whenever it changes but only after the initial load has finished so an empty list never overwrites saved data.
  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(RECORDINGS_KEY, JSON.stringify(recordings)).catch(() => {});
  }, [recordings, loaded]);

  // same for settings.
  useEffect(() => {
    if(!loaded) return;
    AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)).catch(() => {});
  }, [settings, loaded]);

  // asks for microphone permission, stops any playback, then starts a new recording. Shows an alert if permission is denied or recording fails.
  const startRecording = async () => {
    try{
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          "Microphone access is off", "Allow microphone access in your device settings to record voice note."
        );
        return;
      }

       player.pause();
       setActiveId(null);

       await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
       await recorder.prepareToRecordAsync();
       recorder.record();
    } catch {
      Alert.alert("Couldn't start recording", "Please try again.");
    }
  };  

  // stops the recording, restores the normal audio mode and adds the new file to the top of the list.
  const stopRecording = async () => {
    try {
      // reads the duration first
      const {durationMillis} = recorder.getStatus();
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false });

      const uri = recorder.uri;
      if (!uri) return;

      const createdAt = Date.now();
      const next: Recording = {
        id: String(createdAt),
        title: `Voice note ${formatDate(createdAt)}`,
        uri,
        createdAt,
        durationMs: durationMillis,
      };
      setRecordings((prev) => [next, ...prev]);
    } catch { 
      Alert.alert("Couldn't save recording", "Please try agin")
    }
  };

  // plays or pause a recording. Tapping the active now toggle it (and restarts from the beginning if it had finished) tapping another row loads that file into the shared okayer
  const togglePlayback = async (item: Recording) => {
    try {
      if (activeId === item.id) {
        if (playerStatus.playing) {
          player.pause();
          return;
        }
          if (playerStatus.didJustFinish) await player.seekTo(0);
          player.play();
          return;
      }
         player.replace(item.uri);
         player.setPlaybackRate(settings.playbackRate);
         setActiveId(item.id);
         player.play();
    } catch {
         Alert.alert("Couldn't play this recording");
    }
  }

  // jumps the active recording to the given position in seconds.
  const seekTo = async (seconds: number) => {
    try {
      await player.seekTo(seconds);
    } catch {
      // ignore seeks that fail while the file is still working loading.
    }
  }

  // steps to the next speed in the list and applies it now
  const cycleRate = () => {
    const index = RATES.indexOf(settings.playbackRate);
    const next = RATES[(index + 1) % RATES.length];
    setSettings((prev) => ({ ...prev, playbackRate: next}));
    player.setPlaybackRate(next);
  }

  // saves new settings; a speed change also applies to the current playback.
  const changeSettings = (next: Settings) => {
    setSettings(next);
    if (next.playbackRate !== settings.playbackRate)
      player.setPlaybackRate(next.playbackRate);
  }

  // opens the rename dialog pre-filled with the current title.
  const openRename = (item: Recording) => {
    setRenaming(item);
    setDraftTitle(item.title);
  };

  // saves the draft title: empty title is ignored
  const saveRename = () => {
    const title = draftTitle.trim();
    if (renaming && title) {
      setRecordings((prev) => 
      prev.map((r) => (r.id === renaming.id? {...r, title } : r)));
    }
    setRenaming(null);
  };

  // deletes a recording: stops playback if it is the active one, removes the audio file from disk, then removes it from the list
  const deleteRecording = (item: Recording) => {
    try {
      if (activeId === item.id) {
        player.pause();
        setActiveId(null);
      }
      const file = new File(item.uri);
      if (file.exists) file.delete();
    } catch {
      // if the file can't be removed we wil drop it from the list.
    }
    setRecordings((prev) => prev.filter((r) => r.id !== item.id));
  };

  // asks for confirmation before deleting.
  const confirmDelete = (item: Recording) => {
    Alert.alert("Delete recording?", `"${item.title}" will be removed from this device.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteRecording(item) },
    ]);
  };
  
  // recordings whose title matches the search box.
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return recordings;
    return recordings.filter((r) => r.title.toLowerCase().includes(q));
  }, [recordings, query]);

  const isRecording = recorderState.isRecording;

  return (
    <View className="flex-1 bg-[#111214]">
      <StatusBar style="light" />

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View className="px-6 pt-16 pb-6">
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="mt-2 text-3xl font-bold text-white">Voice Journal</Text>
            </View>

            <TouchableOpacity className="h-12 w-12 items-center justify-center rounded-2xl border border-[#292a2d] bg-[#1c1d20]">
              <Ionicons name="settings-outline" size={22} color="white" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Search */}
        <View className="mx-6 mb-8 flex-row items-center rounded-2xl border border-[#292a2d] bg-[#1c1d20] px-4">
          <Ionicons name="search-outline" size={20} color="#85858b" />
          <TextInput
                     value={query}
                     onChangeText={setQuery}
                     placeholder="Search your recordings..."
                     placeholderTextColor="#85858b"
                     className="flex-1 px-3 py-4 text-white"/>
        </View>

        {/* Recordings heading */}
        <View className="mx-6 mb-5 flex-row items-center justify-between">
          <Text className="text-xl font-semibold text-white">My recordings</Text>
          <Text className="text-sm text-gray-400">{recordings.length} {recordings.length === 1 ? "recording" : "recordings"}</Text>
        </View>

        {/* List / Empty state */}
        {recordings.length === 0 ? (
        <View className="mx-6 items-center rounded-3xl border border-[#292a2d] bg-[#1a1b1e] px-6 py-12">
          <View className="mb-5 h-20 w-20 items-center justify-center rounded-full bg-[#27282b]">
            <Ionicons name="mic-outline" size={36} color="#a1a1aa" />
          </View>

          <Text className="text-lg font-semibold text-white">No recordings yet</Text>

          <Text className="mt-3 text-center leading-6 text-gray-400">
            Your voice notes will appear here. Start recording your
            first thought, idea or memory.
          </Text>
        </View>
        ) : visible.length === 0 ? (
          <Text className="mt-6 text-center text-gray-400">No recordings match your search.</Text>
        ) : (
           <View className="mx-6">
            {visible.map((item) => {
              const isActive = activeId === item.id;
               return (
                 <RecordingRow
                               key={item.id}
                               item={item}
                               isActive={isActive}
                               isPlaying={isActive && playerStatus.playing}
                               positionSec={isActive ? playerStatus.currentTime : 0}
                               durationSec={isActive ? playerStatus.duration : 0}
                               rate={settings.playbackRate}
                               onTogglePlay={() => togglePlayback(item)}
                               onSeek={seekTo}
                               onCycleRate={cycleRate}
                               onRename={() => openRename(item)}
                               onDelete={() => confirmDelete(item)}/>
              );
            })}
          </View>
        )}

        {/* Tip */}
        <View className="mx-6 mt-6 rounded-2xl bg-[#202124] p-5">
          <View className="flex-row items-center">
            <Ionicons name="bulb-outline" size={20} color="#d4d4d8" />
            <Text className="ml-2 font-semibold text-white">Quick tip</Text>
          </View>

          <Text className="mt-2 leading-6 text-gray-400">
            Record your thoughts on the go. Your recordings will be
            saved on your device.
          </Text>
        </View>
      </ScrollView>

      {/* Record button */}
      <View className="px-6 pb-8 pt-4">
        <TouchableOpacity
                         activeOpacity={0.8}
                         onPress={isRecording ? stopRecording : startRecording}
                         className={`flex-row items-center justify-center rounded-2xl py-5 ${ isRecording ? "bg-[#ef4444]" : "bg-white"}`}>
          <Ionicons name="mic" size={24} color="#111214" />

          <Text className={`ml-3 text-lg font-bold ${isRecording ? "text-white" : "text-[#111214]"}`}>{isRecording
              ? `Stop recording  ${formatDuration(recorderState.durationMillis)}`
              : "Start recording"}</Text>
        </TouchableOpacity>
      </View>

      {/* Rename dialog */}
      <Modal
             visible={renaming !== null}
             transparent
             animationType="fade"
             onRequestClose={() => setRenaming(null)}>
        <View className="flex-1 items-center justify-center bg-black/60 px-6">
          <View className="w-full rounded-3xl border border-[#292a2d] bg-[#1a1b1e] p-6">
            <Text className="text-lg font-semibold text-white">Rename recording</Text>

            <TextInput
                      value={draftTitle}
                      onChangeText={setDraftTitle}
                      autoFocus
                      selectTextOnFocus
                      onSubmitEditing={saveRename}
                      returnKeyType="done"
                      className="mt-4 rounded-2xl border border-[#292a2d] bg-[#1c1d20] px-4 py-4 text-white"/>

            <View className="mt-5 flex-row justify-end">
              <TouchableOpacity onPress={() => setRenaming(null)} className="px-4 py-3">
                <Text className="font-semibold text-gray-400">Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={saveRename} className="rounded-xl bg-white px-5 py-3">
                <Text className="font-semibold text-[#111214]">Save</Text>
              </TouchableOpacity>
              
            </View>
          </View>
        </View>
      </Modal>

     {/* Settings */}
      <SettingsModal
                    visible={showSettings}
                    settings={settings}
                    onChange={changeSettings}
                    onClose={() => setShowSettings(false)}/>
    </View>
  );
}
