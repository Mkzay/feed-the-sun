export interface Mix { market?: number; deep?: number; city?: number; sea?: number; threat?: number; theme?: number; depth?: number }
export interface Synth { c: BaseAudioContext; scene(m: Mix): void; schedule(from: number, to: number): void; volume(music: number, effects: number): void; duck(level: number, ms: number): void; play(name: string, delay?: number, stretch?: number): void; names: string[] }
export function makeAudio(c: BaseAudioContext): Synth;
