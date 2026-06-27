/**
 * PORT: Voice guidance. Web Speech (SpeechSynthesis) adapter today; AVSpeech /
 * native TTS later. Turn-by-turn instructions are spoken through this seam so
 * the navigation engine never touches a platform speech API directly.
 */

export interface VoicePort {
  isSupported(): boolean;
  speak(text: string): void;
  stop(): void;
}
