export const STORY_THEME_IDS = [
  "magical-adventure",
  "growing-up",
  "family-love",
  "everyday-wonders",
] as const;

export type StoryThemeId = (typeof STORY_THEME_IDS)[number];

export const DEFAULT_STORY_THEME_ID: StoryThemeId = "family-love";

export const STORY_THEMES = {
  "magical-adventure": {
    label: "Magical adventure",
    description: "A little wonder, grounded in real moments.",
    coverTitle: "A day full of wonder",
    guidance: "Use a gentle sense of wonder in the narration, while treating only selected memory details as facts.",
  },
  "growing-up": {
    label: "Growing up",
    description: "Celebrate milestones already in the memories.",
    coverTitle: "Little steps, big heart",
    guidance: "Highlight changes and milestones explicitly present in the selected memories; do not infer ages or development.",
  },
  "family-love": {
    label: "Family love",
    description: "A warm keepsake about time together.",
    coverTitle: "Together, always",
    guidance: "Use a warm family-centered tone, naming relationships only when they are stated in the selected memories.",
  },
  "everyday-wonders": {
    label: "Everyday wonders",
    description: "Make small, familiar details shine.",
    coverTitle: "The little things",
    guidance: "Make everyday details feel meaningful without adding events, quotes, or facts not present in the selected memories.",
  },
} as const satisfies Record<StoryThemeId, {
  label: string;
  description: string;
  coverTitle: string;
  guidance: string;
}>;
