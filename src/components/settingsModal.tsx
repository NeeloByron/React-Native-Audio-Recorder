import { Alert, Linking, Modal, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Quality, RATES, SUPPORT_EMAIL, Settings } from "../lib/recordings";

type Props = {
  visible: boolean;
  settings: Settings;
  onChange: (next: Settings) => void;
  onClose: () => void;
};

const QUALITIES: { value: Quality; label: string }[] = [
  { value: "high", label: "High" },
  { value: "low", label: "Low (smaller files)" },
];

// Opens the user's mail app with a pre-filled subject. Used for both feedback and support
function openMail(subject: string) {
  Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}`).catch(() =>
    Alert.alert("No mail app found", `You can reach us at ${SUPPORT_EMAIL}.`)
  );
}

// A row of mutually exclusive options styled as a segmented control.
function Segmented<T extends string | number>({
  options,
  value,
  onSelect,
}: {
  options: { value: T; label: string }[];
  value: T;
  onSelect: (value: T) => void;
}) {
  return (
    <View className="mt-3 flex-row rounded-2xl border border-[#292a2d] bg-[#1c1d20] p-1">
      {options.map((option) => {
        const selected = option.value === value;
         return (
                  <TouchableOpacity
                    key={String(option.value)}
                    onPress={() => onSelect(option.value)}
                    className={`flex-1 items-center rounded-xl py-3 ${selected ? "bg-white" : ""}`}>
            <Text className={`text-sm font-semibold ${selected ? "text-[#111214]" : "text-gray-400"}`}>{option.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// Bottom-sheet style settings dialog: recording quality, default playbackspeed, and links to send feedback or get support.
export default function SettingsModal({ visible, settings, onChange, onClose }: Props) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/60">
        <View className="rounded-t-3xl border border-[#292a2d] bg-[#1a1b1e] px-6 pb-10 pt-6">
          <View className="flex-row items-center justify-between">
            <Text className="text-xl font-semibold text-white">Settings</Text>
              <TouchableOpacity
                                onPress={onClose}
                                accessibilityLabel="Close settings"
                                className="h-10 w-10 items-center justify-center">
                <Ionicons name="close" size={22} color="#a1a1aa" />
              </TouchableOpacity>
             </View>

          <Text className="mt-6 text-sm text-gray-400">Recording quality</Text>
          <Segmented
                     options={QUALITIES}
                     value={settings.quality}
                     onSelect={(quality) => onChange({ ...settings, quality })}/>
            <Text className="mt-2 text-xs leading-5 text-gray-500">Applies to new recordings. Existing ones are not changed.</Text>
           <Text className="mt-6 text-sm text-gray-400">Playback speed</Text>
          <Segmented
                    options={RATES.map((rate) => ({ value: rate, label: `${rate}x` }))}
                    value={settings.playbackRate}
                    onSelect={(playbackRate) => onChange({ ...settings, playbackRate })}/>

          <View className="mt-8 overflow-hidden rounded-2xl border border-[#292a2d]">
            <TouchableOpacity
                              onPress={() => openMail("Voice Journal feedback")}
                              className="flex-row items-center bg-[#1c1d20] px-4 py-4">
               <Ionicons name="chatbubble-outline" size={20} color="#d4d4d8" />
               <Text className="ml-3 flex-1 text-white">Send feedback</Text>
              <Ionicons name="chevron-forward" size={18} color="#85858b" />
            </TouchableOpacity>

            <View className="h-px bg-[#292a2d]" />

            <TouchableOpacity
                             onPress={() => openMail("Voice Journal support")}
                             className="flex-row items-center bg-[#1c1d20] px-4 py-4">
                     <Ionicons name="help-circle-outline" size={20} color="#d4d4d8" />
                   <Text className="ml-3 flex-1 text-white">Get support</Text>
                <Ionicons name="chevron-forward" size={18} color="#85858b" />
            </TouchableOpacity>
            
          </View>
        </View>
      </View>
    </Modal>
  );
}
