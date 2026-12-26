export const STORY_NARRATION_SPEAKERS = [
  "simran_en_narration",
  "aditi_en_stories",
  "chandrika_en_stories",
  "shubh_en_narration_gentle",
  "sarang_en_narration",
] as const;

export type StoryNarrationSpeaker = (typeof STORY_NARRATION_SPEAKERS)[number];

export const STORY_VOICE_OPTIONS: ReadonlyArray<{ speaker: StoryNarrationSpeaker; label: string }> = [
  { speaker: "simran_en_narration", label: "Simran - warm narration" },
  { speaker: "aditi_en_stories", label: "Aditi - storytelling" },
  { speaker: "chandrika_en_stories", label: "Chandrika - storytelling" },
  { speaker: "shubh_en_narration_gentle", label: "Shubh - gentle narration" },
  { speaker: "sarang_en_narration", label: "Sarang - narration" },
];

export const DEFAULT_STORY_NARRATION_SPEAKER: StoryNarrationSpeaker = "simran_en_narration";

export function isStoryNarrationSpeaker(value: string): value is StoryNarrationSpeaker {
  return STORY_VOICE_OPTIONS.some((option) => option.speaker === value);
}
