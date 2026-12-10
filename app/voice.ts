// Santa's voice: the browser's own speech, tuned deep, slow and old.

// Best first. "Grandpa" ships with macOS and iOS; the rest are deep male voices
// found on Mac, Windows, Chrome and Android.
const preferred = [
  /grandpa/i,
  /ralph/i,
  /fred/i,
  /daniel/i,
  /google uk english male/i,
  /reed/i,
  /arthur/i,
  /rocko/i,
  /microsoft (guy|george|ryan|david|mark)/i,
  /aaron/i,
  /alex\b/i,
  /\bmale\b/i,
];

const female =
  /female|samantha|victoria|karen|moira|tessa|fiona|zira|susan|hazel|libby|sonia|aria|jenny|kathy|princess|grandma|google us english$/i;

let chosen: SpeechSynthesisVoice | null = null;

function pickVoice() {
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("en"));
  for (const re of preferred) {
    const match = voices.find((v) => re.test(v.name) && !female.test(v.name));
    if (match) return match;
  }
  return voices.find((v) => !female.test(v.name)) ?? voices[0] ?? null;
}

if (typeof window !== "undefined" && "speechSynthesis" in window) {
  chosen = pickVoice();
  window.speechSynthesis.addEventListener("voiceschanged", () => {
    chosen = pickVoice();
  });
}

export function canSpeak() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/** Speaks in Santa's voice. Resolves when he's done (or gives up waiting). */
export function speak(text: string, { laugh = false } = {}) {
  if (!canSpeak()) return Promise.resolve();
  return new Promise<void>((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.voice = chosen ?? pickVoice();
    // Grandpa is already old and deep; push other voices further.
    const grandpa = u.voice ? /grandpa/i.test(u.voice.name) : false;
    u.pitch = laugh ? 0.1 : grandpa ? 0.6 : 0.3;
    u.rate = laugh ? 0.85 : grandpa ? 0.85 : 0.8;
    u.volume = 1;
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      resolve();
    };
    u.onend = done;
    u.onerror = done;
    // Some browsers never fire onend.
    setTimeout(done, 3000 + text.split(/\s+/).length * 520);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  });
}

export function hush() {
  if (canSpeak()) window.speechSynthesis.cancel();
}
