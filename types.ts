
import { Type } from "@google/genai";

export enum AppStep {
  SETUP_CHARACTERS = 0,
  SETUP_SONG = 1,
  GENERATING = 2,
  STORYBOARD = 3
}

export type ViewMode = 'wizard' | 'projects' | 'storyboards';

export interface Character {
  id: string;
  name: string;
  description: string;
  imageUrl: string | null; // Base64
}

export interface WorldSettings {
  city: string;
  cityCustom: string;
  year: string;
  weather: string;
  weatherIntensity: 'Light' | 'Medium' | 'Heavy';
  mood: string;
  moodCustom: string;
}

export type AspectRatio = '16:9' | '4:3' | '9:16';

export interface SongConfig {
  title: string;
  durationSeconds: number;
  lyrics: string;
  audioFileUrl?: string; 
  audioFileName?: string;
  styles: Record<string, number>; 
  allowedSceneDurations: number[]; 
  aspectRatio: AspectRatio;
  worldSettings: WorldSettings;
  selectedCharacterIds: string[];
}

export interface Scene {
  id: number;
  startTime: string; // MM:SS
  endTime: string; // MM:SS
  startTimeSeconds: number; // calculated for sync
  endTimeSeconds: number; // calculated for sync
  duration: number;
  lyricsSnippet: string;
  visualDescription: string;
  videoPrompt: string;
  transition: string;
  charactersInvolved: string[];
  generatedImageUrl?: string; // Single concept image
  isGeneratingImage?: boolean;
  storyboardImageUrl?: string; // 4-panel storyboard
  isGeneratingStoryboard?: boolean;
}

export interface StoryboardData {
  scenes: Scene[];
  overallVibe: string;
  imageStyle?: 'photorealistic' | 'sketch';
}

export interface User {
  username: string;
  password?: string;
}

export interface SavedProject {
  id: string;
  name: string;
  updatedAt: string;
  characters: Character[]; // Snapshot of characters at time of save
  songConfig: SongConfig;
  storyboardData: StoryboardData | null;
  step: AppStep;
}

// Schema for Gemini JSON output
export const StoryboardSchema = {
  type: Type.OBJECT,
  properties: {
    overallVibe: { type: Type.STRING, description: "A summary of the mixed visual style and world setting." },
    scenes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.INTEGER },
          startTime: { type: Type.STRING, description: "MM:SS format" },
          endTime: { type: Type.STRING, description: "MM:SS format" },
          duration: { type: Type.INTEGER },
          lyricsSnippet: { type: Type.STRING, description: "Lyrics sung during this part, or 'Instrumental'" },
          visualDescription: { type: Type.STRING, description: "Detailed visual description for image generation (Korean)." },
          videoPrompt: { type: Type.STRING, description: "Detailed technical prompt for video AI (Korean)." },
          transition: { type: Type.STRING, description: "Transition to next scene." },
          charactersInvolved: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: ["id", "startTime", "endTime", "duration", "lyricsSnippet", "visualDescription", "videoPrompt", "transition", "charactersInvolved"]
      }
    }
  },
  required: ["scenes", "overallVibe"]
};
