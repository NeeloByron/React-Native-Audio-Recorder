export type Recording = {
  id: string;
  title: string;
  uri: string;
  createdAt: number;
  durationMs: number;
};

export type Quality = "high" | "low";

export type Settings = {
  quality: Quality;
  playbackRate: number;
};

export const DEFAULT_SETTINGS: Settings = { quality: "high", playbackRate: 1 };

// Speeds the user can pick from; both the row chip and Settings use this list.
export const RATES = [0.75, 1, 1.5, 2];

export const RECORDINGS_KEY = "recordings:v1";
export const SETTINGS_KEY = "settings:v1";

// Replace with your real address before submitting.
export const SUPPORT_EMAIL = "support@example.com";

/** Turns milliseconds into an mm:ss string, e.g. 83000 -> "01:23". */
export function formatDuration(ms: number) {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/** Short local date and time, e.g. "Nov 28, 14:03". */
export function formatDate(timestamp: number) {
  return new Date(timestamp).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}