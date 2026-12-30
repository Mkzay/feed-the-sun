export interface Mix { market?: number; deep?: number; city?: number; sea?: number; threat?: number; theme?: number; depth?: number }
export interface MusicChapterStatus { chapter: string; index: number; total: number; cycleSec: number; elapsedSec: number }
export interface MusicStatus {
  mix: Mix;
  depth: number;
  theme: MusicChapterStatus;
  market: MusicChapterStatus;
  deep: MusicChapterStatus;
  threat: MusicChapterStatus;
}
export interface Synth {
  c: BaseAudioContext;
  out: GainNode;
  scene(m: Mix): void;
  schedule(from: number, to: number): void;
  volume(music: number, effects: number): void;
  duck(level: number, ms: number): void;
  play(name: string, delay?: number, stretch?: number, forcedVariant?: number): void;
  names: string[];
  L?: Record<string, GainNode>;
  variants?: Record<string, number>;
  lastVariant?: Record<string, number>;
  musicStatus?: () => MusicStatus;
  buses?: Record<string, GainNode>;
}
export function makeAudio(c: BaseAudioContext): Synth;
