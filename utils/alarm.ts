import type { AlarmSound } from "@/server/models/inputs";

const ALARM_FILES: Record<AlarmSound, string> = {
  bell: "/sounds/gentle_bell.mp3",
  chime: "/sounds/chime.mp3",
  digital: "/sounds/digital.mp3",
  birds: "/sounds/bird.mp3",
  gong: "/sounds/gong.mp3",
  carolina: "/sounds/carolina.mp3",
};

export function getAlarmSoundUrl(sound: AlarmSound): string {
  return ALARM_FILES[sound];
}