// Injected into the test browser: a stand-in for the Web Speech API, because headless
// Chrome cannot reach Google's speech service. Each recording session returns the next transcript.
(() => {
  const TRANSCRIPTS = [
    "Um, I live in an apartment in Seoul. It have three rooms and a small kitchen. My favorite room is my bedroom because it is very cozy. I usually read books there. Uh, the living room is big and bright. I like my home because it is quiet.",
    "I live in a two-bedroom apartment in Seoul. It has a small kitchen, a bright living room and a cozy bedroom, which is my favorite room because I read books there every night. The neighborhood is quiet, so I can relax after work. On weekends I sometimes rearrange the furniture to make it feel new.",
  ];
  if (window.__noFakeSpeech) return;
  class FakeRecognition {
    constructor() { this.lang = ""; this.continuous = false; this.interimResults = false; this.maxAlternatives = 1; this.onresult = null; this.onerror = null; this.onend = null; this._stopped = false; }
    start() {
      const n = Number(localStorage.getItem("fakeSttIdx") ?? "0");
      localStorage.setItem("fakeSttIdx", String(n + 1));
      const text = TRANSCRIPTS[Math.min(n, TRANSCRIPTS.length - 1)];
      const half = text.split(". ");
      // Two final chunks, then Chrome-like auto end after a pause (the app must restart).
      setTimeout(() => this.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: half.slice(0, 2).join(". ") + ". " }], { isFinal: true })] }), 500);
      setTimeout(() => { if (!this._stopped) { this._autoEnded = true; this.onend?.(); } }, 1200);
      this._rest = half.slice(2).join(". ");
      window.__fakeRec = this;
    }
    stop() {
      this._stopped = true;
      setTimeout(() => this.onend?.(), 100);
    }
    abort() { this._stopped = true; }
  }
  // Restarted sessions (after auto end) deliver the rest of the text as an interim result.
  class Restarted extends FakeRecognition {
    start() {
      const first = window.__fakeRec;
      if (first && first._autoEnded && first._rest) {
        const rest = first._rest; first._rest = "";
        window.__fakeRec = this;
        setTimeout(() => this.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: rest }], { isFinal: false })] }), 300);
        return;
      }
      super.start();
    }
  }
  window.webkitSpeechRecognition = Restarted;
  window.SpeechRecognition = Restarted;
})();
