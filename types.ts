export enum UserMode {
  ADULT = 'ADULT',
  CHILD = 'CHILD'
}

export interface UserGoal {
  mode: UserMode;
  chiefAim: string; // The goal or the trait
  obstacle: string; // The current failure or fear
  timeline?: string; // For adults
  recipientName: string;
}

export interface StorySegment {
  id: number;
  text: string;
  imagePrompt: string;
  imageUrl?: string;
  audioBase64?: string;
}

export interface ManifestationSession {
  id: string;
  date: string;
  goal: UserGoal;
  segments: StorySegment[];
  isComplete: boolean;
}

export type LoadingState = 'idle' | 'generating-text' | 'generating-visuals' | 'generating-audio' | 'complete' | 'error';
