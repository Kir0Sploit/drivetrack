/**
 * VoicePort backed by the Web Speech API (SpeechSynthesis). Available in all
 * modern browsers; degrades to a no-op when unsupported. A native AVSpeech
 * adapter can replace this without touching the navigation engine.
 */

import type { VoicePort } from '@core/ports';

export class WebSpeechVoiceAdapter implements VoicePort {
  isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  speak(text: string): void {
    if (!this.isSupported() || text.trim().length === 0) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-MY';
    utterance.rate = 1;
    utterance.pitch = 1;
    // Cancel any queued instruction so guidance stays current, not stale.
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }

  stop(): void {
    if (!this.isSupported()) return;
    window.speechSynthesis.cancel();
  }
}
