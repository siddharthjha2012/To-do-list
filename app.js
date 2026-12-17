"use strict";
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
if (window.location.hash) history.replaceState(null, "", window.location.pathname + window.location.search);
window.scrollTo({ top: 0, behavior: "instant" });
window.addEventListener("DOMContentLoaded", function () { window.scrollTo({ top: 0, behavior: "instant" }); });
window.addEventListener("load", function () { window.scrollTo({ top: 0, behavior: "instant" }); });

const LOCAL_MODEL_URL = "./model/";
const STORAGE_KEY = "wastewise-editorial-v2";
const Engine = window.WasteWiseEngine;
const Voice = window.WasteWiseVoice;
const CATEGORIES = Engine.MODEL_CLASSES;

const ui = Object.fromEntries(
  "offlineStatus mastheadModelStatus modelProgress cameraTab uploadTab cameraPanel uploadPanel cameraFeed cameraMessage cameraStart cameraSwitch captureButton autoScan imageInput dropFrame inputNote emptyDispatch resultDispatch modeStamp verdictName binBadge verdictMeta scoreList qualityNotice lowConfidence lowConfMsg retakeButton quickSpeakButton nextItemButton flagButton feedbackForm correctionSelect localProfileSelect localProfileNote itemSubtypeBar itemSubtypeBtns conditionalQuestions qaList protocolRuleTag protocolBinIcon protocolCategory protocolMaterial protocolBin protocolWarning envFact reuseFact protocolSteps protocolMethod protocolAvoid otherFilters swmMatrix voiceToggleBtn voiceStatus voiceTranscript totalStat wetStat paperStat plasticStat metalStat ewasteStat otherStat impactStat co2Stat barGreen barBlue barRed barBlack countGreen countBlue countRed countBlack waterSavedStat energySavedStat diversionRateStat tickerItems tickerImpact ledgerList resetStats exportFeedback languageDialog settingsDialog openSettings footerSettings modelUrl saveSettings useLocalModel settingsStatus"
    .split(" ").map(function (id) { return [id, document.getElementById(id)]; })
);
ui.inputNote = document.querySelector(".input-note");

let model = null;
let stream = null;
let frontCamera = false;
let autoTimer = null;
let autoScanBuffer = [];
let selection = null;
let currentResult = null;
let currentDecision = null;
let currentLedgerId = null;
let isScanning = false;
let activeItemId = null;
let activeAnswers = {};
let disposalCustomized = false;
let activeOtherSubType = "sanitary";
let appState = loadState();

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    const defaultRegion = (saved.region && Engine && Engine.LOCAL_PROFILES && Engine.LOCAL_PROFILES[saved.region]) ? saved.region : "household";
    return {
      mode: saved.mode || "live",
      customUrl: saved.customUrl || "",
      lang: saved.lang || "en",
      region: defaultRegion,
      autoVoice: saved.autoVoice !== undefined ? Boolean(saved.autoVoice) : true,
      history: Array.isArray(saved.history) ? saved.history : [],
      feedback: Array.isArray(saved.feedback) ? saved.feedback : []
    };
  } catch (_) {
    return { mode: "live", customUrl: "", lang: "en", region: "household", autoVoice: true, history: [], feedback: [] };
  }
}
function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(appState)); }
function canonical(label) { return Engine.canonicalCategory(label); }
function pct(value) { return (value * 100).toFixed(1) + "%"; }
function timestamp() { return new Date().toLocaleString([], { dateStyle: "medium", timeStyle: "short" }); }
function setProgress(number, text) { ui.modelProgress.textContent = text || ("Loading Model… " + number + "%"); }
function setStatus(text, state) {
  ui.mastheadModelStatus.textContent = "Model Status: " + text;
  ui.settingsStatus.textContent = text;
  ui.settingsStatus.classList.toggle("error", state === "error");
}
function updateModeStamp() {
  const demo = appState.mode === "demo";
  ui.modeStamp.textContent = demo ? "DEMO / SIMULATED" : "LIVE MODEL";
  ui.modeStamp.classList.toggle("demo", demo);
  document.querySelectorAll('input[name="mode"]').forEach(function (input) { input.checked = input.value === appState.mode; });
}

async function loadModel(baseUrl) {
  if (!window.tmImage) {
    setStatus("AI library unavailable", "error");
    setProgress(0, "Model library unavailable");
    return false;
  }
  const base = baseUrl.endsWith("/") ? baseUrl : baseUrl + "/";
  model = null;
  setStatus("Connecting…");
  setProgress(15);
  try {
    await new Promise(function (resolve) { requestAnimationFrame(resolve); });
    setProgress(45);
    model = await window.tmImage.load(base + "model.json", base + "metadata.json");
    setProgress(100, "7-Class Model connected · 100%");
    setStatus(baseUrl === LOCAL_MODEL_URL ? "Connected · 7-class local model" : "Connected · custom model");
    return true;
  } catch (error) {
    console.warn("WasteWise model connection failed:", error);
    setStatus("Connection failed — choose Demo Mode or check URL", "error");
    setProgress(0, "Model connection failed");
    return false;
  }
}

function setTabs(kind) {
  const camera = kind === "camera";
  ui.cameraTab.setAttribute("aria-selected", String(camera));
  ui.uploadTab.setAttribute("aria-selected", String(!camera));
  ui.cameraPanel.hidden = !camera;
  ui.uploadPanel.hidden = camera;
  if (!camera) stopCamera();
}
function stopCamera() {
  if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
  autoScanBuffer = [];
  if (stream) stream.getTracks().forEach(function (track) { track.stop(); });
  stream = null;
  ui.cameraFeed.srcObject = null;
  ui.cameraStart.textContent = "Start camera →";
  ui.cameraSwitch.disabled = true;
  ui.captureButton.disabled = true;
  ui.autoScan.checked = false;
}
async function startCamera() {
  if (stream) { stopCamera(); return; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    ui.cameraMessage.textContent = "Camera access is not supported in this browser.";
    return;
  }
  try {
    ui.cameraMessage.textContent = "Requesting camera permission…";
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: frontCamera ? "user" : "environment" }, audio: false });
    ui.cameraFeed.srcObject = stream;
    ui.cameraMessage.textContent = "";
    ui.cameraStart.textContent = "Stop camera →";
    ui.cameraSwitch.disabled = false;
    ui.captureButton.disabled = false;
  } catch (_) {
    ui.cameraMessage.textContent = "Camera permission was not granted. You can still upload a photo.";
  }
}
function enableAutoScan() {
  if (autoTimer) clearInterval(autoTimer);
  if (!ui.autoScan.checked || !stream) return;
  autoTimer = setInterval(function () { captureFromCamera(true); }, 600);
}
function captureFromCamera(auto) {
  if (!stream || !ui.cameraFeed.videoWidth) return;
  const canvas = document.createElement("canvas");
  canvas.width = ui.cameraFeed.videoWidth; canvas.height = ui.cameraFeed.videoHeight;
  canvas.getContext("2d").drawImage(ui.cameraFeed, 0, 0);
  const image = new Image();
  image.onload = function () {
    selection = { element: image, dataUrl: canvas.toDataURL("image/jpeg", 0.75), label: "Camera snapshot", expected: null };
    ui.inputNote.textContent = "Camera frame captured. Reading in progress…";
    runScan(auto);
  };
  image.src = canvas.toDataURL("image/jpeg", 0.8);
}

function useImageData(dataUrl, label, expected, subType) {
  const image = new Image();
  image.onload = function () {
    selection = { element: image, dataUrl: dataUrl, label: label, expected: expected || null, subType: subType || null };
    ui.dropFrame.classList.add("has-image");
    ui.dropFrame.style.backgroundImage = "linear-gradient(rgba(245,240,232,.74),rgba(245,240,232,.74)),url('" + dataUrl + "')";
    ui.inputNote.textContent = label + " is ready for a reading.";
    runScan(false);
  };
  image.src = dataUrl;
}
function readFile(file) {
  if (!file || !file.type.startsWith("image/")) return;
  const reader = new FileReader();
  reader.onload = function () { useImageData(String(reader.result), file.name, null); };
  reader.readAsDataURL(file);
}

function sampleImage(kind) {
  const canvas = document.createElement("canvas");
  canvas.width = 480; canvas.height = 320;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ede9df"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#1a1916"; ctx.lineWidth = 7; ctx.lineJoin = "round";

  if (kind === "Wet/Organic") {
    ctx.fillStyle = "#6e9a5d";
    ctx.beginPath(); ctx.ellipse(240, 165, 95, 65, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(240, 100); ctx.quadraticCurveTo(265, 60, 290, 72); ctx.stroke();
  } else if (kind === "Paper&Cardboard") {
    ctx.fillStyle = "#fdfaf1";
    ctx.fillRect(135, 42, 210, 235); ctx.strokeRect(135, 42, 210, 235);
    for (let y = 88; y < 235; y += 31) { ctx.beginPath(); ctx.moveTo(165, y); ctx.lineTo(314, y); ctx.stroke(); }
  } else if (kind === "Plastic") {
    ctx.fillStyle = "#769ab2";
    ctx.beginPath(); ctx.moveTo(202, 55); ctx.lineTo(278, 55); ctx.lineTo(292, 100); ctx.lineTo(282, 270); ctx.lineTo(196, 270); ctx.lineTo(186, 100); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(210, 112); ctx.lineTo(270, 112); ctx.stroke();
  } else if (kind === "Metal") {
    ctx.fillStyle = "#9ba3a3";
    ctx.beginPath(); ctx.roundRect(180, 44, 120, 235, 25); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(240, 65, 43, 11, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(190, 120); ctx.lineTo(290, 120); ctx.moveTo(190, 192); ctx.lineTo(290, 192); ctx.stroke();
  } else if (kind === "E-Waste & Hazardous") {
    ctx.fillStyle = "#292724";
    ctx.fillRect(160, 80, 160, 175); ctx.strokeRect(160, 80, 160, 175);
    ctx.fillStyle = "#b5192c"; ctx.fillRect(195, 58, 28, 22); ctx.fillRect(257, 58, 28, 22);
    ctx.fillStyle = "#f5f0e8"; ctx.font = "700 48px Arial"; ctx.textAlign = "center"; ctx.fillText("⚡", 240, 185);
  } else if (kind === "Empty") {
    ctx.strokeStyle = "#9e9c97";
    ctx.setLineDash([10, 8]);
    ctx.strokeRect(120, 52, 240, 210);
    ctx.setLineDash([]);
  } else {
    ctx.fillStyle = "#78967a";
    ctx.beginPath(); ctx.arc(240, 162, 86, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(210, 76); ctx.lineTo(270, 76); ctx.lineTo(280, 102); ctx.lineTo(200, 102); ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  ctx.fillStyle = "#1a1916"; ctx.font = "700 17px Arial"; ctx.textAlign = "center";
  ctx.fillText(kind.toUpperCase() + " DEMO", 240, 306);
  return canvas.toDataURL("image/png");
}

function demoPredictions(expected) {
  const pool = CATEGORIES.filter(function (c) { return c !== "Empty"; });
  const top = canonical(expected || pool[Math.floor(Math.random() * pool.length)]);
  const rest = CATEGORIES.filter(function (item) { return item !== top; });
  const numbers = [0.83, 0.06, 0.04, 0.03, 0.02, 0.01, 0.01];
  return [top].concat(rest).map(function (name, index) { return { className: name, probability: numbers[index] || 0.01 }; });
}

function resetTriage() {
  activeItemId = null;
  activeAnswers = {};
  disposalCustomized = false;
  activeOtherSubType = "sanitary";
}

function inspectImageQuality(imageEl) {
  try {
    const w = 48, h = 48;
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(imageEl, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;
    const n = data.length / 4;
    let sum = 0;
    const lums = new Float32Array(n);
    for (let i = 0, p = 0; i < n; i++, p += 4) {
      const lum = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
      lums[i] = lum;
      sum += lum;
    }
    const mean = sum / n;
    let sq = 0;
    for (let i = 0; i < n; i++) {
      const diff = lums[i] - mean;
      sq += diff * diff;
    }
    const std = Math.sqrt(sq / n);
    if (mean < 42) return "Lighting notice: image appears too dark — move to brighter, even lighting for a reliable reading.";
    if (mean > 235) return "Lighting notice: image appears overexposed or washed out — reduce glare before deciding.";
    if (std < 12) return "Framing notice: very low contrast — ensure a single waste item is clearly in focus.";
    return "";
  } catch (_) {
    return "";
  }
}

async function runScan(auto) {
  if (!selection || isScanning) return;
  isScanning = true;
  if (!auto && Voice && typeof Voice.unlock === "function") {
    Voice.unlock();
  }
  if (!auto) {
    autoScanBuffer = [];
    resetTriage();
    if (selection.subType) {
      activeOtherSubType = selection.subType;
    }
  }
  let predictions;
  if (!auto || !currentResult) {
    ui.emptyDispatch.hidden = false;
    ui.emptyDispatch.innerHTML = "<span>…</span><h3>Reading the item</h3><p>Comparing visible patterns across 7 waste classes.</p>";
    ui.resultDispatch.hidden = true;
  }
  try {
    const isPreset = Boolean(selection.expected);
    if (appState.mode === "demo" || isPreset) predictions = demoPredictions(selection.expected);
    else {
      if (!model) throw new Error("The live model is not connected.");
      predictions = await model.predict(selection.element);
    }
    predictions = predictions
      .map(function (item) { return { className: canonical(item.className), probability: Number(item.probability) }; })
      .sort(function (a, b) { return b.probability - a.probability; });

    // 3-frame majority smoothing during live camera auto-scan
    if (auto) {
      autoScanBuffer.push(predictions[0].className);
      if (autoScanBuffer.length > 3) autoScanBuffer.shift();
      const counts = {};
      autoScanBuffer.forEach(function (c) { counts[c] = (counts[c] || 0) + 1; });
      const stableClass = Object.keys(counts).find(function (k) { return counts[k] >= 2; });
      if (!stableClass && currentResult) {
        isScanning = false;
        return;
      }
    }

    const qualityMsg = isPreset ? "" : inspectImageQuality(selection.element);
    renderResult(predictions, appState.mode === "demo" || isPreset, false, qualityMsg);
    if (canonical(predictions[0].className) !== "Empty" && (!auto || !currentLedgerId)) {
      addLedger(predictions);
    }
    if (!auto) {
      speakCurrentGuidance();
    }
  } catch (error) {
    ui.emptyDispatch.hidden = false;
    ui.emptyDispatch.innerHTML = "<span>!</span><h3>Oops! Something went wrong</h3><p>Try in a different lighting or place, or check Demo Mode in Settings.</p>";
    ui.resultDispatch.hidden = true;
  } finally {
    isScanning = false;
  }
}

function renderResult(predictions, isDemo, restored, qualityMsg) {
  const top = predictions[0];
  const second = predictions[1] || { className: "", probability: 0 };
  const name = canonical(top.className);
  const margin = top.probability - second.probability;
  const isAmbiguous = name !== "Empty" && (top.probability < 0.7 || margin < 0.15);

  currentResult = { predictions: predictions, category: name, confidence: top.probability, isDemo: isDemo };
  ui.emptyDispatch.hidden = true;
  ui.resultDispatch.hidden = false;
  ui.verdictName.textContent = name;
  const isPreset = Boolean(selection && selection.expected);
  ui.verdictMeta.textContent = (isPreset ? "Demo preset · " : (isDemo ? "Demo result · simulated confidence · " : "Live 7-class model · ")) + pct(top.probability);

  ui.scoreList.replaceChildren();
  CATEGORIES.forEach(function (category) {
    const item = predictions.find(function (score) { return canonical(score.className) === category; }) || { probability: 0 };
    const row = document.createElement("div");
    row.className = "score-row" + (category === name ? " top" : "");
    row.innerHTML = "<span>" + category + "</span><span class='score-track'><i></i></span><strong>" + pct(item.probability) + "</strong>";
    row.querySelector("i").style.width = Math.max(0, Math.min(100, item.probability * 100)) + "%";
    ui.scoreList.append(row);
  });

  if (ui.qualityNotice) {
    if (qualityMsg && name !== "Empty") {
      ui.qualityNotice.hidden = false;
      ui.qualityNotice.textContent = qualityMsg;
    } else {
      ui.qualityNotice.hidden = true;
    }
  }

  ui.lowConfidence.hidden = !isAmbiguous;
  if (isAmbiguous && ui.lowConfMsg) {
    if (margin < 0.15 && second.className) {
      ui.lowConfMsg.textContent =
        "Close score between " + name + " (" + pct(top.probability) + ") and " +
        canonical(second.className) + " (" + pct(second.probability) + ") — try better lighting or confirm manually.";
    } else {
      ui.lowConfMsg.textContent = "The AI couldn't identify this clearly — try in a different lighting or place.";
    }
  }

  if (ui.correctionSelect) ui.correctionSelect.value = name;
  updateDisposalEngine();
  if (!restored) ui.feedbackForm.hidden = true;
}

function renderItemSubtypeButtons(decision) {
  if (!ui.itemSubtypeBar || !ui.itemSubtypeBtns) return;
  const list = decision.availableItems || [];
  ui.itemSubtypeBar.hidden = list.length <= 1;
  ui.itemSubtypeBtns.replaceChildren();
  const lang = appState.lang;
  list.forEach(function (id) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "triage-chip" + (decision.itemId === id ? " active" : "");
    btn.dataset.itemId = id;
    btn.textContent = Engine.getItemLabel(id, lang);
    ui.itemSubtypeBtns.append(btn);
  });
}

function renderConditionalQuestions(decision) {
  if (!ui.conditionalQuestions || !ui.qaList) return;
  const qs = decision.questions || [];
  ui.conditionalQuestions.hidden = qs.length === 0;
  ui.qaList.replaceChildren();
  const lang = appState.lang;

  qs.forEach(function (q) {
    const wrap = document.createElement("div");
    wrap.className = "qa-item";
    const p = document.createElement("p");
    p.textContent = q.prompt[lang] || q.prompt.en;
    const btns = document.createElement("div");
    btns.className = "qa-btns";

    [["yes", q.yes], ["no", q.no]].forEach(function (pair) {
      const val = pair[0];
      const lbl = pair[1];
      const b = document.createElement("button");
      b.type = "button";
      b.className = "qa-btn" + (activeAnswers[q.id] === val ? " active" : "");
      b.dataset.qId = q.id;
      b.dataset.qVal = val;
      b.textContent = lbl[lang] || lbl.en;
      btns.append(b);
    });

    wrap.append(p, btns);
    ui.qaList.append(wrap);
  });
}

function updateDisposalEngine() {
  const category = currentResult ? currentResult.category : "Empty";
  const confidence = currentResult ? currentResult.confidence : 1;
  const lang = appState.lang;

  const decision = Engine.evaluateDisposal(category, {
    confidence: confidence,
    region: appState.region,
    itemId: activeItemId,
    answers: activeAnswers,
    subType: activeOtherSubType
  });
  currentDecision = decision;

  if (ui.localProfileSelect && Engine.LOCAL_PROFILES) {
    ui.localProfileSelect.value = decision.regionId;
    Array.from(ui.localProfileSelect.options).forEach(function (opt) {
      const prof = Engine.LOCAL_PROFILES[opt.value];
      if (prof) opt.textContent = prof.label[lang] || prof.label.en;
    });
  }
  if (ui.localProfileNote && decision.localNote) {
    ui.localProfileNote.textContent = decision.localNote[lang] || decision.localNote.en;
  }

  if (currentResult) {
    ui.binBadge.textContent = decision.stream.shortBin[lang];
    ui.binBadge.className = "bin-badge " + decision.stream.tone;
  }

  renderItemSubtypeButtons(decision);
  renderConditionalQuestions(decision);

  ui.protocolRuleTag.textContent = decision.stream.ruleTag;
  ui.protocolBinIcon.className = "bin-icon " + decision.stream.tone;
  ui.protocolCategory.textContent = decision.itemName[lang] || decision.itemName.en;
  if (ui.protocolMaterial) {
    ui.protocolMaterial.textContent = decision.materialType[lang] || decision.materialType.en;
  }
  ui.protocolBin.textContent = decision.stream.bin[lang];
  ui.protocolBin.className = "route-label " + decision.stream.tone;

  if (ui.envFact) ui.envFact.textContent = decision.envExplanation[lang] || decision.envExplanation.en;
  if (ui.reuseFact) {
    if (decision.reuse) {
      ui.reuseFact.textContent = decision.reuse[lang] || decision.reuse.en;
    } else if (decision.reuseBlockedReason) {
      ui.reuseFact.textContent = decision.reuseBlockedReason[lang] || decision.reuseBlockedReason.en;
    } else {
      ui.reuseFact.textContent = "Scan an item to check whether safe reuse is possible.";
    }
  }

  const warnParts = [];
  if (decision.safetyWarning) warnParts.push(decision.safetyWarning[lang] || decision.safetyWarning.en);
  if (decision.lowConfidenceWarning) warnParts.push(decision.lowConfidenceWarning[lang] || decision.lowConfidenceWarning.en);
  if (warnParts.length) {
    ui.protocolWarning.hidden = false;
    ui.protocolWarning.textContent = warnParts.join(" ");
  } else {
    ui.protocolWarning.hidden = true;
  }

  if (ui.protocolMethod) ui.protocolMethod.textContent = decision.disposalMethod[lang] || decision.disposalMethod.en;
  if (ui.protocolAvoid) ui.protocolAvoid.textContent = decision.avoid[lang] || decision.avoid.en;

  const STEP_ICONS = ["▤", "⇄", "✓", "⚠"];
  const STEP_PREFIX = { en: "Step", hi: "कदम", as: "পদক্ষেপ" };
  const stepWord = STEP_PREFIX[lang] || STEP_PREFIX.en;
  ui.protocolSteps.replaceChildren();
  (decision.steps || []).forEach(function (stepObj, index) {
    const li = document.createElement("li");
    const titleText = stepObj && stepObj.title ? (stepObj.title[lang] || stepObj.title.en || "") : "";
    const bodyText = stepObj && stepObj.text ? (stepObj.text[lang] || stepObj.text.en || "") : (typeof stepObj === "string" ? stepObj : "");
    li.innerHTML = "<span class='step-icon' aria-hidden='true'>" + (STEP_ICONS[index] || "•") + "</span><span>0" + (index + 1) + "</span><div class='step-content'><strong class='step-title'></strong><p></p></div>";
    li.querySelector(".step-title").textContent = stepWord + " " + (index + 1) + (titleText ? " – " + titleText + ":" : ":");
    li.querySelector("p").textContent = bodyText;
    ui.protocolSteps.append(li);
  });

  ui.swmMatrix.querySelectorAll(".swm-card").forEach(function (card) {
    card.classList.toggle("is-active", card.dataset.stream === decision.stream.id);
  });

  if (!ui.voiceTranscript.hidden) {
    ui.voiceTranscript.textContent = Engine.buildSpeechScript(decision, lang);
  }
}

function applyUiLanguage(lang) {
  const dict = (window.WasteWiseI18n && window.WasteWiseI18n[lang]) || (window.WasteWiseI18n && window.WasteWiseI18n.en);
  if (!dict) return;
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach(function (el) {
    const key = el.dataset.i18n;
    if (dict[key] !== undefined) el.textContent = dict[key];
  });
  updateVoiceButtons(Voice.isSpeaking());
}

function setLanguage(lang) {
  appState.lang = lang === "hi" || lang === "as" ? lang : "en";
  saveState();
  document.querySelectorAll(".lang-btn, .nav-lang-btn").forEach(function (btn) {
    btn.classList.toggle("active", btn.dataset.lang === appState.lang);
  });
  applyUiLanguage(appState.lang);
  ui.voiceStatus.textContent = Voice.getVoiceStatus(appState.lang);
  updateDisposalEngine();
  if (Voice.isSpeaking()) speakCurrentGuidance();
}

function updateVoiceButtons(speaking) {
  const dict = (window.WasteWiseI18n && window.WasteWiseI18n[appState.lang]) || (window.WasteWiseI18n && window.WasteWiseI18n.en) || {};
  ui.voiceToggleBtn.textContent = speaking ? (dict.stopBtn || "■ Stop Voice ■") : (dict.speakBtn || "🔊 Speak Guidance →");
  ui.quickSpeakButton.textContent = speaking ? (dict.stopBtn || "■ Stop Voice ■") : (dict.quickSpeakBtn || "🔊 Read aloud →");
}

function audioKeyForDecision(decision) {
  if (!decision) return "empty";
  if (currentResult && currentResult.confidence < 0.7 && decision.category !== "Empty") {
    return "low-confidence";
  }
  const map = {
    "Wet/Organic": "wet-organic",
    "Paper&Cardboard": "paper-cardboard",
    "Plastic": "plastic",
    "Metal": "metal",
    "E-Waste & Hazardous": "ewaste-hazardous",
    "Others": "others",
    "Empty": "empty"
  };
  return map[decision.category] || "others";
}

function speakCurrentGuidance() {
  if (!currentDecision) updateDisposalEngine();
  const script = Engine.buildSpeechScript(currentDecision, appState.lang);
  if (!script) return;
  ui.voiceTranscript.hidden = false;
  ui.voiceTranscript.textContent = script;

  const audioKey = disposalCustomized ? null : audioKeyForDecision(currentDecision);
  Voice.speak(script, appState.lang, {
    onStart: function () {
      updateVoiceButtons(true);
      ui.voiceStatus.textContent = "Speaking in " + Voice.LANG_META[appState.lang].label + "…";
    },
    onEnd: function () {
      updateVoiceButtons(false);
      ui.voiceStatus.textContent = Voice.getVoiceStatus(appState.lang);
    },
    onError: function (msg) {
      updateVoiceButtons(false);
      ui.voiceStatus.textContent = msg;
    }
  }, audioKey);
}

function toggleVoice() {
  if (Voice.isSpeaking()) {
    Voice.stop();
    updateVoiceButtons(false);
    ui.voiceStatus.textContent = Voice.getVoiceStatus(appState.lang);
  } else {
    speakCurrentGuidance();
  }
}

function thumbnail(dataUrl) {
  if (!dataUrl || dataUrl.length > 90000) return "";
  return dataUrl;
}
function addLedger(predictions) {
  const top = predictions[0];
  const category = canonical(top.className);
  const decision = Engine.evaluateDisposal(category, { region: appState.region, itemId: activeItemId, answers: activeAnswers, subType: activeOtherSubType });
  const record = {
    id: Date.now(),
    category: category,
    confidence: top.probability,
    stream: decision.stream.id,
    bin: decision.stream.shortBin.en,
    co2: decision.co2Grams,
    time: timestamp(),
    scores: predictions,
    image: thumbnail(selection.dataUrl),
    demo: appState.mode === "demo"
  };
  appState.history.unshift(record);
  appState.history = appState.history.slice(0, 15);
  currentLedgerId = record.id;
  saveState(); renderLedger(); renderStats();
}
function renderLedger() {
  ui.ledgerList.replaceChildren();
  if (!appState.history.length) { ui.ledgerList.innerHTML = "<li class='ledger-empty'>No entries yet. Your readings will appear here.</li>"; return; }

  const grouped = [];
  const byKey = {};
  appState.history.forEach(function (record) {
    const key = record.category + "::" + record.bin;
    if (!byKey[key]) {
      byKey[key] = { latest: record, count: 0 };
      grouped.push(byKey[key]);
    }
    byKey[key].count += 1;
  });

  grouped.forEach(function (entry, index) {
    const record = entry.latest;
    const countTag = entry.count > 1 ? " <span class='ledger-count'>x" + entry.count + "</span>" : "";
    const li = document.createElement("li");
    li.dataset.id = record.id;
    li.innerHTML = "<span class='ledger-number'>" + String(index + 1).padStart(2, "0") + "</span><span><span class='ledger-name'>" + record.category + countTag + "</span><br><span class='ledger-meta'>" + record.time + (record.demo ? " · demo" : "") + "</span></span><span class='ledger-meta'>" + pct(record.confidence) + "</span><span class='ledger-bin'>" + record.bin + "</span>";
    ui.ledgerList.append(li);
  });
}
function renderStats() {
  const totals = { "Wet/Organic": 0, "Paper&Cardboard": 0, Plastic: 0, Metal: 0, "E-Waste & Hazardous": 0, Others: 0 };
  const streamTotals = { green: 0, blue: 0, red: 0, black: 0, special: 0 };
  let totalCo2 = 0;
  let waterLitres = 0;
  let ledHours = 0;

  appState.history.forEach(function (record) {
    const c = canonical(record.category);
    if (totals[c] !== undefined) totals[c] += 1;
    totalCo2 += Number(record.co2 || 18);

    const streamId = record.stream || Engine.evaluateDisposal(c).stream.id;
    const barKey = streamId === "special" ? "black" : streamId;
    if (streamTotals[barKey] !== undefined) streamTotals[barKey] += 1;

    if (c === "Paper&Cardboard") { waterLitres += 1.4; ledHours += 2.5; }
    else if (c === "Plastic") { waterLitres += 0.8; ledHours += 3.2; }
    else if (c === "Metal") { waterLitres += 0.6; ledHours += 6.0; }
    else if (c === "Wet/Organic") { waterLitres += 0.4; ledHours += 1.2; }
    else if (c === "E-Waste & Hazardous") { waterLitres += 1.0; ledHours += 4.5; }
  });

  const nonOrganicCount = appState.history.filter(function (r) { return !r.organic; }).length;
  const total = appState.history.length;
  const grams = nonOrganicCount * 55;
  const divertedCount = streamTotals.green + streamTotals.blue;
  const diversionPct = total ? Math.round((divertedCount / total) * 100) : 0;

  ui.totalStat.textContent = total;
  ui.wetStat.textContent = totals["Wet/Organic"];
  ui.paperStat.textContent = totals["Paper&Cardboard"];
  ui.plasticStat.textContent = totals.Plastic;
  ui.metalStat.textContent = totals.Metal;
  ui.ewasteStat.textContent = totals["E-Waste & Hazardous"];
  ui.otherStat.textContent = totals.Others;
  ui.co2Stat.textContent = totalCo2 >= 1000 ? (totalCo2 / 1000).toFixed(2) + " kg" : totalCo2 + " g";
  ui.impactStat.textContent = (grams >= 1000 ? (grams / 1000).toFixed(2) + " kg" : grams + " g") + " diverted · estimate";

  ["Green", "Blue", "Red", "Black"].forEach(function (label) {
    const key = label.toLowerCase();
    const count = streamTotals[key];
    const pctWidth = total ? Math.round((count / total) * 100) : 0;
    if (ui["count" + label]) ui["count" + label].textContent = count;
    if (ui["bar" + label]) ui["bar" + label].style.width = pctWidth + "%";
  });

  if (ui.waterSavedStat) ui.waterSavedStat.textContent = waterLitres.toFixed(1) + " L";
  if (ui.energySavedStat) ui.energySavedStat.textContent = Math.round(ledHours) + " hrs";
  if (ui.diversionRateStat) ui.diversionRateStat.textContent = diversionPct + "%";

  ui.tickerItems.textContent = "Items Sorted: " + total;
  ui.tickerImpact.textContent = "Est. Landfill Diverted: " + grams + " g";
}
function restoreLedger(id) {
  const record = appState.history.find(function (item) { return item.id === Number(id); });
  if (!record) return;
  currentLedgerId = record.id;
  resetTriage();
  renderResult(record.scores, record.demo, true);
  document.getElementById("scanner").scrollIntoView({ behavior: "smooth", block: "start" });
}
function resetScanner() {
  Voice.stop();
  updateVoiceButtons(false);
  autoScanBuffer = [];
  selection = null; currentResult = null; currentLedgerId = null;
  resetTriage();
  if (ui.qualityNotice) ui.qualityNotice.hidden = true;
  ui.dropFrame.style.backgroundImage = ""; ui.dropFrame.classList.remove("has-image");
  ui.inputNote.textContent = "For the clearest reading, use one main object, neutral light, and a simple background.";
  ui.resultDispatch.hidden = true; ui.emptyDispatch.hidden = false;
  ui.emptyDispatch.innerHTML = "<span>01</span><h3>Awaiting an item</h3><p>Choose a photo, a camera frame, or a sample specimen to begin the reading.</p>";
  updateDisposalEngine();
}
function saveFeedback(event) {
  event.preventDefault();
  if (!currentResult || !currentLedgerId) return;
  const correction = canonical(ui.correctionSelect.value);
  const record = appState.history.find(function (item) { return item.id === currentLedgerId; });
  if (record) {
    const decision = Engine.evaluateDisposal(correction);
    appState.feedback.unshift({
      id: Date.now(),
      scanId: record.id,
      predicted: record.category,
      corrected: correction,
      time: timestamp()
    });
    record.category = correction;
    record.bin = decision.stream.shortBin.en;
    record.stream = decision.stream.id;
    record.co2 = decision.co2Grams;
    record.scores = record.scores
      .map(function (score) { return { className: canonical(score.className), probability: canonical(score.className) === correction ? Math.max(score.probability, 0.72) : score.probability }; })
      .sort(function (a, b) { return b.probability - a.probability; });
    saveState(); renderStats(); renderLedger(); renderResult(record.scores, record.demo, true);
    ui.feedbackForm.hidden = true;
  }
}
function exportFeedback() {
  const rows = [["timestamp", "scan_id", "predicted", "corrected"]].concat(
    appState.feedback.map(function (entry) {
      return [entry.time, entry.scanId, entry.predicted, entry.corrected];
    })
  );
  const text = rows.map(function (row) { return row.map(function (cell) { return '"' + String(cell).replace(/"/g, '""') + '"'; }).join(","); }).join("\n");
  const link = document.createElement("a"); link.href = URL.createObjectURL(new Blob([text], { type: "text/csv" })); link.download = "wastewise-feedback.csv"; link.click(); URL.revokeObjectURL(link.href);
}
function openSettings() {
  ui.modelUrl.value = appState.customUrl;
  updateModeStamp();
  if (typeof ui.settingsDialog.showModal === "function") ui.settingsDialog.showModal();
}
async function applySettings() {
  const chosen = document.querySelector('input[name="mode"]:checked').value;
  appState.mode = chosen; appState.customUrl = ui.modelUrl.value.trim();
  saveState(); updateModeStamp();
  if (chosen === "demo") {
    setStatus("Demo Mode · simulated results");
    setProgress(100, "Demo Mode selected");
    ui.settingsStatus.textContent = "Demo Mode is active. All predictions are clearly labelled simulated.";
    ui.settingsDialog.close();
    return;
  }
  const target = appState.customUrl || LOCAL_MODEL_URL;
  const ok = await loadModel(target);
  if (ok) ui.settingsDialog.close();
}
async function useBundledModel() {
  appState.mode = "live"; appState.customUrl = ""; saveState(); updateModeStamp();
  const ok = await loadModel(LOCAL_MODEL_URL);
  if (ok) ui.settingsDialog.close();
}

// Event bindings
ui.cameraTab.addEventListener("click", function () { setTabs("camera"); });
ui.uploadTab.addEventListener("click", function () { setTabs("upload"); });
ui.cameraStart.addEventListener("click", startCamera);
ui.cameraSwitch.addEventListener("click", function () { frontCamera = !frontCamera; stopCamera(); startCamera(); });
ui.captureButton.addEventListener("click", function () { captureFromCamera(false); });
ui.autoScan.addEventListener("change", enableAutoScan);
ui.imageInput.addEventListener("change", function () { readFile(ui.imageInput.files[0]); });
["dragenter", "dragover"].forEach(function (eventName) { ui.dropFrame.addEventListener(eventName, function (event) { event.preventDefault(); ui.dropFrame.classList.add("is-dragging"); }); });
["dragleave", "drop"].forEach(function (eventName) { ui.dropFrame.addEventListener(eventName, function (event) { event.preventDefault(); ui.dropFrame.classList.remove("is-dragging"); }); });
ui.dropFrame.addEventListener("drop", function (event) { readFile(event.dataTransfer.files[0]); });
window.addEventListener("paste", function (event) { const file = Array.from(event.clipboardData.files || [])[0]; if (file) readFile(file); });

document.querySelectorAll(".sample-card").forEach(function (button) {
  button.addEventListener("click", function () {
    if (Voice && typeof Voice.unlock === "function") Voice.unlock();
    document.querySelectorAll(".sample-card").forEach(function (card) { card.classList.remove("is-selected"); });
    button.classList.add("is-selected");
    const expected = button.dataset.sample;
    useImageData(sampleImage(expected), button.textContent.trim(), expected, button.dataset.subtype);
  });
});

ui.retakeButton.addEventListener("click", resetScanner);
ui.nextItemButton.addEventListener("click", resetScanner);
ui.flagButton.addEventListener("click", function () { ui.feedbackForm.hidden = !ui.feedbackForm.hidden; });
ui.feedbackForm.addEventListener("submit", saveFeedback);

if (ui.localProfileSelect) {
  ui.localProfileSelect.addEventListener("change", function () {
    appState.region = ui.localProfileSelect.value || "household";
    saveState();
    disposalCustomized = true;
    updateDisposalEngine();
  });
}

if (ui.itemSubtypeBtns) {
  ui.itemSubtypeBtns.addEventListener("click", function (event) {
    const btn = event.target.closest("button[data-item-id]");
    if (!btn) return;
    activeItemId = btn.dataset.itemId;
    activeAnswers = {};
    disposalCustomized = true;
    updateDisposalEngine();
  });
}

if (ui.qaList) {
  ui.qaList.addEventListener("click", function (event) {
    const btn = event.target.closest("button[data-q-id]");
    if (!btn) return;
    const qId = btn.dataset.qId;
    const qVal = btn.dataset.qVal;
    activeAnswers[qId] = activeAnswers[qId] === qVal ? undefined : qVal;
    disposalCustomized = true;
    updateDisposalEngine();
  });
}

document.querySelectorAll(".lang-btn, .nav-lang-btn").forEach(function (btn) {
  btn.addEventListener("click", function () { setLanguage(btn.dataset.lang); });
});
ui.voiceToggleBtn.addEventListener("click", toggleVoice);
ui.quickSpeakButton.addEventListener("click", toggleVoice);

ui.ledgerList.addEventListener("click", function (event) { const row = event.target.closest("li[data-id]"); if (row) restoreLedger(row.dataset.id); });
ui.resetStats.addEventListener("click", function () { if (confirm("Reset the local WasteWise history and feedback?")) { appState.history = []; appState.feedback = []; saveState(); renderStats(); renderLedger(); resetScanner(); } });
ui.exportFeedback.addEventListener("click", exportFeedback);
[ui.openSettings, ui.footerSettings].forEach(function (button) { button.addEventListener("click", openSettings); });
ui.saveSettings.addEventListener("click", applySettings);
ui.useLocalModel.addEventListener("click", useBundledModel);
window.addEventListener("beforeunload", function () { stopCamera(); Voice.stop(); });

// Language popup on visit
function holdOnSortingDesk() {
  window.scrollTo({ top: 0, behavior: "instant" });
}
const langCloseBtn = document.getElementById("langDialogClose");
if (langCloseBtn) {
  langCloseBtn.addEventListener("click", function () {
    if (ui.languageDialog && ui.languageDialog.open) ui.languageDialog.close();
    holdOnSortingDesk();
  });
}
document.querySelectorAll(".lang-pick-btn").forEach(function (btn) {
  btn.addEventListener("click", function () {
    if (Voice && typeof Voice.unlock === "function") Voice.unlock();
    setLanguage(btn.dataset.pickLang);
    if (ui.languageDialog && ui.languageDialog.open) ui.languageDialog.close();
    holdOnSortingDesk();
  });
});

// Offline & Service Worker registration
function updateNetworkBadge(cachedReady) {
  if (!ui.offlineStatus) return;
  if (!navigator.onLine) {
    ui.offlineStatus.textContent = "Offline Mode · Running Locally";
  } else if (cachedReady) {
    ui.offlineStatus.textContent = "Online · Offline Cache Ready";
  } else {
    ui.offlineStatus.textContent = "Online · Caching for Offline…";
  }
}
window.addEventListener("online", function () { updateNetworkBadge(true); });
window.addEventListener("offline", function () { updateNetworkBadge(true); });
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").then(function () {
    updateNetworkBadge(true);
  }).catch(function () {
    updateNetworkBadge(false);
  });
} else {
  updateNetworkBadge(false);
}

// Init
renderStats();
renderLedger();
updateModeStamp();
setLanguage(appState.lang);
if (appState.mode === "demo") {
  setStatus("Demo Mode · simulated results");
  setProgress(100, "Demo Mode selected");
} else {
  loadModel(appState.customUrl || LOCAL_MODEL_URL);
}
if (ui.languageDialog && typeof ui.languageDialog.showModal === "function") {
  holdOnSortingDesk();
  setTimeout(function () {
    holdOnSortingDesk();
    ui.languageDialog.showModal();
    requestAnimationFrame(holdOnSortingDesk);
  }, 1000);
}
