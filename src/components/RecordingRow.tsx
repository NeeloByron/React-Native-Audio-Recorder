import { useState } from "react";
import { Pressable, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Recording, formatDate, formatDuration } from "../lib/recordings";
 
type Props = {
  item: Recording;
  isActive: boolean;
  isPlaying: boolean;
  positionSec: number;
  durationSec: number;
  rate: number;
  onTogglePlay: () => void;
  onSeek: (seconds: number) => void;
  onCycleRate: () => void;
  onRename: () => void;
  onDelete: () => void;
};
 
// One row in the recordings list. Always shows title, date/time and length.
export default function RecordingRow({
  item,
  isActive,
  isPlaying,
  positionSec,
  durationSec,
  rate,
  onTogglePlay,
  onSeek,
  onCycleRate,
  onRename,
  onDelete,
}: Props) {
  const [barWidth, setBarWidth] = useState(0);
 
  // Use the player's duration once loaded, otherwise the saved one.
  const totalSec = durationSec > 0 ? durationSec : item.durationMs / 1000;
  const progress = totalSec > 0 ? Math.min(1, positionSec / totalSec) : 0;
 
  /** Converts a tap position on the bar into a time and seeks there. */
  const handleBarPress = (x: number) => {
    if (barWidth <= 0) return;
    const ratio = Math.min(1, Math.max(0, x / barWidth));
    onSeek(ratio * totalSec);
  };
 
  return (
    <View className="mb-3 rounded-2xl border border-[#292a2d] bg-[#1a1b1e] p-4">
      <View className="flex-row items-center">
        <TouchableOpacity
                         onPress={onTogglePlay}
                         accessibilityLabel={isPlaying ? "Pause recording" : "Play recording"}
                         className="h-12 w-12 items-center justify-center rounded-full bg-white">
           <Ionicons name={isPlaying ? "pause" : "play"} size={22} color="#111214" />
        </TouchableOpacity>
 
        <View className="ml-4 flex-1">
          <Text className="font-semibold text-white" numberOfLines={1}>{item.title}</Text>
          <Text className="mt-1 text-sm text-gray-400">{formatDate(item.createdAt)} · {formatDuration(item.durationMs)}</Text>
        </View>
 
        <TouchableOpacity
          onPress={onRename}
          accessibilityLabel="Rename recording"
          className="h-10 w-10 items-center justify-center">
          <Ionicons name="create-outline" size={20} color="#a1a1aa" />
        </TouchableOpacity>
 
        <TouchableOpacity
          onPress={onDelete}
          accessibilityLabel="Delete recording"
          className="h-10 w-10 items-center justify-center">
          <Ionicons name="trash-outline" size={20} color="#a1a1aa" />
        </TouchableOpacity>
      </View>
 
      {isActive && (
        <View className="mt-4">
          <Pressable
            onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
            onPress={(e) => handleBarPress(e.nativeEvent.locationX)}
            accessibilityLabel="Seek"
            className="h-6 justify-center">
            {/* pointerEvents none so locationX is measured on the bar, not a child */}
            <View pointerEvents="none" className="h-1.5 rounded-full bg-[#2b2c30]">
              <View style={{ width: `${progress * 100}%` }} className="h-1.5 rounded-full bg-white"/>
            </View>
          </Pressable>
 
          <View className="mt-1 flex-row items-center justify-between">
            <Text className="text-xs text-gray-400">{formatDuration(positionSec * 1000)} / {formatDuration(totalSec * 1000)}</Text>
 
            <TouchableOpacity
                             onPress={onCycleRate}
                             accessibilityLabel="Change playback speed"
                             className="rounded-full border border-[#292a2d] bg-[#202124] px-3 py-1">
                  <Text className="text-xs font-semibold text-white">{rate}x</Text>
            </TouchableOpacity>
            
          </View>
        </View>
      )}
    </View>
  );
}
 
