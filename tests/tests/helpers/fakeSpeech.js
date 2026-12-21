/**
 * Replaces the browser's speech recognition with a fake one, because tests have no microphone.
 *
 * In the page:
 *   window.__speak(text)         behaves like the user saying `text` (everything said so far)
 *   window.__speechError(code)   behaves like a recognition error, e.g. 'not-allowed'
 *
 * @param {import('@playwright/test').Page} page
 */
export async function installFakeSpeech(page) {
  await page.addInitScript(() => {
    class FakeSpeechRecognition {
      start() {
        window.__recognition = this;
        this.onstart?.();
      }
      stop() {
        this.onend?.();
      }
      abort() {
        this.onend?.();
      }
    }
    window.SpeechRecognition = FakeSpeechRecognition;
    window.webkitSpeechRecognition = FakeSpeechRecognition;
    window.__speak = (text, isFinal = true) => {
      const result = Object.assign([{ transcript: text }], { isFinal });
      window.__recognition.onresult({ results: [result] });
    };
    window.__speechError = (error) => window.__recognition.onerror({ error });
    // The session ends with no text and no error. `audio` / `speech` say how far it got.
    window.__endSilently = ({ audio = false, speech = false } = {}) => {
      const recognition = window.__recognition;
      if (audio) recognition.onaudiostart?.();
      if (speech) recognition.onspeechstart?.();
      recognition.onend?.();
    };
  });
}
