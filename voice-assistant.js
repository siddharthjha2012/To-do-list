"use strict";

/**
 * WasteWise Multilingual Voice Assistant
 * Plays the user's custom recorded MP3s from ./audio/<lang>/<key>.mp3
 * with Web Speech API fallback only if an MP3 file is missing.
 */
window.WasteWiseVoice = (function () {
  const synth = typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null;
  let voices = [];
  let speaking = false;
  let activeAudio = null;
  let unlocked = false;

  const LANG_META = {
    en: { code: "en-IN", label: "English", fallbacks: ["en-IN", "en-GB", "en-US", "en"] },
    hi: { code: "hi-IN", label: "हिन्दी (Hindi)", fallbacks: ["hi-IN", "hi"] },
    as: { code: "as-IN", label: "অসমীয়া (Assamese)", fallbacks: ["as-IN", "as", "bn-IN", "bn", "hi-IN"] }
  };

  function refreshVoices() {
    if (!synth) return [];
    voices = synth.getVoices() || [];
    return voices;
  }

  if (synth) {
    refreshVoices();
    if (typeof synth.addEventListener === "function") synth.addEventListener("voiceschanged", refreshVoices);
    else synth.onvoiceschanged = refreshVoices;
  }

  function pickVoice(lang) {
    const list = voices.length ? voices : refreshVoices();
    const meta = LANG_META[lang] || LANG_META.en;
    for (let i = 0; i < meta.fallbacks.length; i++) {
      const target = meta.fallbacks[i].toLowerCase();
      const match = list.find(function (v) { return v.lang && v.lang.toLowerCase() === target; }) ||
        list.find(function (v) { return v.lang && v.lang.toLowerCase().startsWith(target.split("-")[0] + "-"); });
      if (match) return { voice: match, matchedCode: match.lang, exact: match.lang.toLowerCase().startsWith(lang) };
    }
    return { voice: null, matchedCode: meta.code, exact: false };
  }

  // Unlock browser audio context synchronously inside a user gesture
  function unlock() {
    if (unlocked || typeof Audio === "undefined") return;
    try {
      const silent = new Audio("data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA");
      silent.muted = true;
      const p = silent.play();
      if (p && typeof p.then === "function") {
        p.then(function () {
          silent.pause();
          unlocked = true;
        }).catch(function () {});
      }
    } catch (_) {}
  }

  function stop() {
    if (activeAudio) {
      activeAudio.onplay = null;
      activeAudio.onended = null;
      activeAudio.onerror = null;
      activeAudio.pause();
      activeAudio.currentTime = 0;
      activeAudio = null;
    }
    if (synth) synth.cancel();
    speaking = false;
  }

  function speakTTS(text, lang, cb) {
    if (!synth || !text) {
      if (cb.onError) cb.onError("Speech synthesis is not supported in this browser.");
      return false;
    }
    const l = LANG_META[lang] ? lang : "en";
    const picked = pickVoice(l);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = picked.voice ? picked.voice.lang : LANG_META[l].code;
    if (picked.voice) utterance.voice = picked.voice;
    utterance.rate = l === "en" ? 0.98 : 0.94;
    utterance.onstart = function () { speaking = true; if (cb.onStart) cb.onStart(picked); };
    utterance.onend = function () { speaking = false; if (cb.onEnd) cb.onEnd(); };
    utterance.onerror = function (event) {
      speaking = false;
      if (event && event.error === "interrupted") return;
      if (cb.onError) cb.onError("Unable to play audio in this browser.");
    };
    synth.speak(utterance);
    return true;
  }

  function speak(text, lang, hooks, audioKey) {
    const cb = hooks || {};
    stop();
    const l = LANG_META[lang] ? lang : "en";

    if (audioKey) {
      const audio = new Audio("./audio/" + l + "/" + audioKey + ".mp3");
      activeAudio = audio;
      speaking = true;
      audio.onplay = function () {
        speaking = true;
        if (cb.onStart) cb.onStart({ customAudio: true });
      };
      audio.onended = function () {
        speaking = false;
        activeAudio = null;
        if (cb.onEnd) cb.onEnd();
      };
      audio.onerror = function () {
        activeAudio = null;
        speaking = false;
        speakTTS(text, l, cb);
      };
      audio.play().catch(function (err) {
        if (err && err.name === "AbortError") return;
        activeAudio = null;
        speaking = false;
        if (err && err.name === "NotAllowedError") {
          if (cb.onError) cb.onError("Click 'Speak Guidance' to play your recorded " + LANG_META[l].label + " audio.");
          return;
        }
        speakTTS(text, l, cb);
      });
      return true;
    }

    return speakTTS(text, l, cb);
  }

  function isSpeaking() {
    return Boolean(speaking || activeAudio || (synth && synth.speaking));
  }

  function isSupported() {
    return true;
  }

  function getVoiceStatus(lang) {
    const meta = LANG_META[lang] || LANG_META.en;
    return "Custom recorded " + meta.label + " voice ready.";
  }

  return {
    LANG_META: LANG_META,
    unlock: unlock,
    speak: speak,
    stop: stop,
    isSpeaking: isSpeaking,
    isSupported: isSupported,
    getVoiceStatus: getVoiceStatus
  };
})();
