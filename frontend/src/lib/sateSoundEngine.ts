"use client";

let activeAudioCtx: AudioContext | null = null;
let activeMasterGain: GainNode | null = null;
let activeSources: AudioScheduledSourceNode[] = [];
let speechTimerId: ReturnType<typeof setTimeout> | null = null;

function buildCharcoalSizzleBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);

  let lastOut = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    lastOut = (lastOut + 0.14 * white) / 1.14;
    const pop = Math.random() < 0.0045 ? (Math.random() * 2 - 1) * 1.35 : 0;
    const pulse = 0.65 + 0.35 * Math.sin((i / sampleRate) * 7.5);
    data[i] = Math.max(-1, Math.min(1, (lastOut * 0.9 + pop) * pulse));
  }

  return buffer;
}

function speakWarmGreeting(storeName: string, voiceText?: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

  if (speechTimerId) {
    clearTimeout(speechTimerId);
    speechTimerId = null;
  }

  try {
    const synth = window.speechSynthesis;
    synth.cancel();

    const cleanStore = storeName.trim() || "Sate Ayam Ponorogo Mas Yudi";
    const cleanVoice = (voiceText ?? "").trim() || "Enak, empuk, dan mengenyangkan!";
    const phrase = `${cleanStore}. ${cleanVoice}`;
    const utter = new SpeechSynthesisUtterance(phrase);
    utter.lang = "id-ID";
    utter.rate = 0.95;
    utter.pitch = 1.04;
    utter.volume = 0.92;

    const voices = synth.getVoices();
    const idVoice = voices.find((v) => /id[-_]ID/i.test(v.lang));
    if (idVoice) {
      utter.voice = idVoice;
    }

    speechTimerId = setTimeout(() => {
      try {
        synth.speak(utter);
      } catch {
        // Ignore browser TTS error gracefully
      }
    }, 320);
  } catch {
    // Ignore when SpeechSynthesis is unavailable
  }
}

export function stopSateIntroAudio() {
  if (typeof window === "undefined") return;

  if (speechTimerId) {
    clearTimeout(speechTimerId);
    speechTimerId = null;
  }

  try {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // ignore
  }

  try {
    for (const node of activeSources) {
      try {
        node.stop();
      } catch {
        // already stopped
      }
    }
    activeSources = [];

    if (activeMasterGain && activeAudioCtx && activeAudioCtx.state === "running") {
      const now = activeAudioCtx.currentTime;
      activeMasterGain.gain.cancelScheduledValues(now);
      activeMasterGain.gain.setValueAtTime(activeMasterGain.gain.value, now);
      activeMasterGain.gain.linearRampToValueAtTime(0.0001, now + 0.1);
    }
  } catch {
    // ignore
  }
}

export async function playSateIntroAudio(
  storeName = "Sate Ayam Ponorogo Mas Yudi",
  voiceText = "Enak, empuk, dan mengenyangkan!"
): Promise<"playing" | "blocked"> {
  if (typeof window === "undefined") return "blocked";

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

  if (!AudioCtx) {
    return "blocked";
  }

  try {
    stopSateIntroAudio();

    if (!activeAudioCtx || activeAudioCtx.state === "closed") {
      activeAudioCtx = new AudioCtx();
    }

    const ctx = activeAudioCtx;
    if (ctx.state === "suspended") {
      await ctx.resume();
    }

    if (ctx.state !== "running") {
      return "blocked";
    }

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.9, now);
    masterGain.connect(ctx.destination);
    activeMasterGain = masterGain;

    // 1. Charcoal grill sizzle & gentle crackle (~2.5s)
    const sizzleDuration = 2.5;
    const sizzleSource = ctx.createBufferSource();
    sizzleSource.buffer = buildCharcoalSizzleBuffer(ctx, sizzleDuration);

    const highpass = ctx.createBiquadFilter();
    highpass.type = "highpass";
    highpass.frequency.setValueAtTime(1100, now);

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = "bandpass";
    bandpass.frequency.setValueAtTime(3400, now);
    bandpass.Q.setValueAtTime(0.85, now);

    const sizzleGain = ctx.createGain();
    sizzleGain.gain.setValueAtTime(0.001, now);
    sizzleGain.gain.linearRampToValueAtTime(0.16, now + 0.25);
    sizzleGain.gain.setValueAtTime(0.12, now + 1.35);
    sizzleGain.gain.exponentialRampToValueAtTime(0.001, now + sizzleDuration);

    sizzleSource.connect(highpass);
    highpass.connect(bandpass);
    bandpass.connect(sizzleGain);
    sizzleGain.connect(masterGain);

    sizzleSource.start(now);
    sizzleSource.stop(now + sizzleDuration);
    activeSources.push(sizzleSource);

    // 2. Warm harmonic chime (C5 -> E5 -> G5)
    const chimeNotes = [523.25, 659.25, 783.99];
    chimeNotes.forEach((freq, idx) => {
      const startAt = now + 0.08 + idx * 0.14;
      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, startAt);

      noteGain.gain.setValueAtTime(0.001, startAt);
      noteGain.gain.linearRampToValueAtTime(0.075, startAt + 0.04);
      noteGain.gain.exponentialRampToValueAtTime(0.0008, startAt + 0.85);

      osc.connect(noteGain);
      noteGain.connect(masterGain);

      osc.start(startAt);
      osc.stop(startAt + 0.9);
      activeSources.push(osc);
    });

    // 3. Spoken Indonesian slogan
    speakWarmGreeting(storeName, voiceText);

    return "playing";
  } catch {
    return "blocked";
  }
}
