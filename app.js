"use strict";
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
if (window.location.hash) history.replaceState(null, "", window.location.pathname + window.location.search);
window.scrollTo({ top: 0, behavior: "instant" });
window.addEventListener("DOMContentLoaded", function () { window.scrollTo({ top: 0, behavior: "instant" }); });
window.addEventListener("load", function () { window.scrollTo({ top: 0, behavior: "instant" }); });

const LOCAL_MODEL_URL = "./model/";
const STORAGE_KEY = "wastewise-editorial-v2";
const Engine = window.WasteWiseEngine;
const OCR = window.WasteWiseOCR;
const Organic = window.WasteWiseOrganic;
const Voice = window.WasteWiseVoice;
const CATEGORIES = Engine.MODEL_CLASSES;

const ui = Object.fromEntries(
  "offlineStatus mastheadModelStatus modelProgress cameraTab uploadTab cameraPanel uploadPanel cameraFeed cameraMessage cameraStart cameraSwitch captureButton autoScan imageInput dropFrame inputNote emptyDispatch resultDispatch modeStamp verdictName binBadge verdictMeta scoreList ocrPanel ocrStatusBadge ocrSimpleLine ocrSimpleHint uploadedThumb preprocessedThumb ocrPrepMeta ocrCode ocrResin ocrConf ocrRawText ocrCropBtn ocrFullBtn reconcileBanner reconcileTitle reconcileDetail lowConfidence retakeButton quickSpeakButton nextItemButton flagButton feedbackForm correctionSelect resinCorrectionSelect protocolRuleTag protocolBinIcon protocolCategory protocolText protocolBin protocolWarning landfillFact reuseFact protocolSteps conditionTriage conditionChips otherFilters swmMatrix voiceToggleBtn voiceStatus voiceTranscript totalStat wetStat paperStat plasticStat metalStat ewasteStat otherStat impactStat co2Stat barGreen barBlue barRed barBlack countGreen countBlue countRed countBlack waterSavedStat energySavedStat diversionRateStat orgTotalStat orgGreenStat orgBrownStat orgRecStat orgWeeklyStat orgCameraTab orgUploadTab orgCameraPanel orgUploadPanel orgCameraFeed orgCameraMessage orgCameraStart orgCaptureBtn orgImageInput orgDropFrame orgAiStatus orgSuggestedRow orgSuggestedBtns orgItemGrid orgCategoryBadge orgEmptyState orgResultCard orgResultName orgStatusBadge orgWhyText orgPrepText orgCutText orgPairText orgAirText orgSpeakBtn orgEduTitle orgEduGrid tickerItems tickerImpact ledgerList resetStats exportFeedback languageDialog settingsDialog openSettings footerSettings modelUrl saveSettings useLocalModel settingsStatus"
    .split(" ").map(function (id) { return [id, document.getElementById(id)]; })
);
ui.inputNote = document.querySelector(".input-note");

let model = null;
let stream = null;
let orgStream = null;
let frontCamera = false;
let autoTimer = null;
let selection = null;
let currentResult = null;
let currentOcrResult = null;
let currentOrganicId = null;
let currentDecision = null;
let currentLedgerId = null;
let isScanning = false;
let ocrBusy = false;
let activeConditions = { soiled: false, multiLayer: false, sharp: false, hazardousMix: false, sanitary: false };
let activeOtherSubType = "sanitary";
let appState = loadState();

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      mode: saved.mode || "live",
      customUrl: saved.customUrl || "",
      lang: saved.lang || "en",
      autoVoice: saved.autoVoice !== undefined ? Boolean(saved.autoVoice) : true,
      history: Array.isArray(saved.history) ? saved.history : [],
      organicHistory: Array.isArray(saved.organicHistory) ? saved.organicHistory : [],
      feedback: Array.isArray(saved.feedback) ? saved.feedback : []
    };
  } catch (_) {
    return { mode: "live", customUrl: "", lang: "en", autoVoice: true, history: [], organicHistory: [], feedback: [] };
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
  } else {
    ctx.fillStyle = "#78967a";
    ctx.beginPath(); ctx.arc(240, 162, 86, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(210, 76); ctx.lineTo(270, 76); ctx.lineTo(280, 102); ctx.lineTo(200, 102); ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  ctx.fillStyle = "#1a1916"; ctx.font = "700 17px Arial"; ctx.textAlign = "center";
  ctx.fillText(kind.toUpperCase() + " SPECIMEN", 240, 306);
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
  activeConditions = { soiled: false, multiLayer: false, sharp: false, hazardousMix: false, sanitary: false };
  activeOtherSubType = "sanitary";
  ui.otherFilters.querySelectorAll("button").forEach(function (b) {
    b.classList.toggle("active", b.dataset.other === "sanitary");
  });
}

async function runOcrAnalysis(cropOption) {
  if (!OCR || !selection || !selection.element) return null;
  if (ocrBusy) return currentOcrResult;
  ocrBusy = true;
  if (ui.ocrStatusBadge) {
    ui.ocrStatusBadge.textContent = "Reading OCR…";
    ui.ocrStatusBadge.className = "ocr-badge";
  }
  try {
    const res = await OCR.analyzeImage(selection.element, cropOption ? { crop: cropOption } : undefined);
    currentOcrResult = res;
    return res;
  } catch (err) {
    currentOcrResult = {
      status: "unreadable",
      resinCode: null,
      resinInfo: null,
      nonPlastic: null,
      extractedText: "",
      confidence: 0,
      reason: "OCR engine encountered an error: " + (err && err.message ? err.message : "unknown error")
    };
    return currentOcrResult;
  } finally {
    ocrBusy = false;
  }
}

function renderOcrPanel(ocrRes, tmCategory, tmConfidence) {
  if (!ui.ocrPanel) return;
  if (ui.uploadedThumb && selection && selection.dataUrl) {
    ui.uploadedThumb.src = selection.dataUrl;
  }
  if (!ocrRes) {
    ui.ocrStatusBadge.textContent = ocrBusy ? "Checking…" : "Ready";
    ui.ocrStatusBadge.className = "ocr-badge";
    if (ui.ocrSimpleLine) ui.ocrSimpleLine.textContent = ocrBusy ? "Looking for a printed recycling number…" : "Waiting to check symbol.";
    if (ui.ocrSimpleHint) ui.ocrSimpleHint.textContent = "";
    ui.ocrCode.textContent = "—";
    ui.ocrResin.textContent = "—";
    ui.ocrConf.textContent = "—";
    ui.ocrRawText.textContent = "—";
    ui.reconcileBanner.hidden = true;
    return;
  }

  if (ui.preprocessedThumb && ocrRes.preprocessedDataUrl) {
    ui.preprocessedThumb.src = ocrRes.preprocessedDataUrl;
    if (ui.ocrPrepMeta && ocrRes.preprocessedSize) {
      ui.ocrPrepMeta.textContent = "Preprocessed (" + ocrRes.preprocessedSize + " · Grayscale · Sharpened)";
    }
  }

  const rec = OCR ? OCR.reconcileSystems(tmCategory, tmConfidence, ocrRes) : null;

  if (ocrRes.status === "detected" && ocrRes.resinInfo) {
    if (ui.ocrSimpleLine) {
      ui.ocrSimpleLine.textContent = "Plastic Code " + ocrRes.resinCode + " (" + ocrRes.resinInfo.symbol + ")" + (ocrRes.manualOverride ? " · Manual" : "");
    }
    if (ui.ocrSimpleHint) {
      ui.ocrSimpleHint.textContent = "Commonly used in: " + ocrRes.resinInfo.examples + ".";
    }
    ui.ocrCode.textContent = "Code " + ocrRes.resinCode + (ocrRes.manualOverride ? " (Manual)" : "");
    ui.ocrResin.textContent = ocrRes.resinInfo.symbol + " — " + ocrRes.resinInfo.fullName;
    ui.ocrConf.textContent = ocrRes.manualOverride ? "Manual entry" : (ocrRes.confidence.toFixed(1) + "%");
    ui.ocrStatusBadge.textContent = rec && rec.hasConflict ? "Mismatch" : "Code Found";
    ui.ocrStatusBadge.className = "ocr-badge " + (rec && rec.hasConflict ? "conflict" : "detected");
  } else if (ocrRes.status === "non_plastic_code" && ocrRes.nonPlastic) {
    if (ui.ocrSimpleLine) ui.ocrSimpleLine.textContent = ocrRes.nonPlastic.label + " (" + ocrRes.nonPlastic.code + ")";
    if (ui.ocrSimpleHint) ui.ocrSimpleHint.textContent = "This is a non-plastic packaging recycling mark.";
    ui.ocrCode.textContent = ocrRes.nonPlastic.code;
    ui.ocrResin.textContent = ocrRes.nonPlastic.label + " (Non-plastic)";
    ui.ocrConf.textContent = ocrRes.confidence.toFixed(1) + "%";
    ui.ocrStatusBadge.textContent = rec && rec.hasConflict ? "Mismatch" : "Found";
    ui.ocrStatusBadge.className = "ocr-badge " + (rec && rec.hasConflict ? "conflict" : "detected");
  } else {
    if (ui.ocrSimpleLine) ui.ocrSimpleLine.textContent = "No recycling number found on this item.";
    if (ui.ocrSimpleHint) ui.ocrSimpleHint.textContent = "Not all items have a printed code. Follow the main bin guidance below.";
    ui.ocrCode.textContent = ocrRes.status === "uncertain_text" ? "Unconfirmed" : "None detected";
    ui.ocrResin.textContent = ocrRes.status === "uncertain_text" ? "No verified resin code (1–7)" : "Unreadable / No symbol";
    ui.ocrConf.textContent = ocrRes.confidence ? (ocrRes.confidence.toFixed(1) + "%") : "—";
    ui.ocrStatusBadge.textContent = "No Code";
    ui.ocrStatusBadge.className = "ocr-badge unreadable";
  }

  ui.ocrRawText.textContent = ocrRes.extractedText ? ocrRes.extractedText : "None (unreadable or absent)";

  if (rec && ui.reconcileBanner) {
    if (rec.hasConflict) {
      ui.reconcileBanner.hidden = false;
      ui.reconcileBanner.className = "reconcile-banner conflict";
      ui.reconcileTitle.textContent = "Please double-check this item";
      ui.reconcileDetail.textContent =
        "The picture looks like \"" + tmCategory + "\", but the printed symbol says \"" +
        (ocrRes.resinInfo ? ("Plastic Code " + ocrRes.resinCode + " · " + ocrRes.resinInfo.symbol) : ocrRes.nonPlastic.code) +
        "\". Check the item carefully before putting it in a bin.";
    } else if (rec.state === "agreed") {
      ui.reconcileBanner.hidden = false;
      ui.reconcileBanner.className = "reconcile-banner agreed";
      ui.reconcileTitle.textContent = "Confirmed match";
      ui.reconcileDetail.textContent = "Both the picture check and the printed code agree.";
    } else {
      ui.reconcileBanner.hidden = true;
    }
  }
}

async function runScan(auto) {
  if (!selection || isScanning) return;
  isScanning = true;
  if (!auto && Voice && typeof Voice.unlock === "function") {
    Voice.unlock();
  }
  if (!auto) {
    resetTriage();
    currentOcrResult = null;
    if (selection.subType) {
      activeOtherSubType = selection.subType;
      ui.otherFilters.querySelectorAll("button").forEach(function (b) {
        b.classList.toggle("active", b.dataset.other === activeOtherSubType);
      });
    }
  }
  let predictions;
  ui.emptyDispatch.hidden = false;
  ui.emptyDispatch.innerHTML = "<span>…</span><h3>Reading the item</h3><p>Running System A (Visual AI) and System B (OCR Symbol Reader)…</p>";
  ui.resultDispatch.hidden = true;
  try {
    const isPreset = Boolean(selection.expected);
    const sysAPromise = (appState.mode === "demo" || isPreset)
      ? Promise.resolve(demoPredictions(selection.expected))
      : (model ? model.predict(selection.element) : Promise.reject(new Error("The live model is not connected.")));

    const sysBPromise = (!auto || !ocrBusy) ? runOcrAnalysis() : Promise.resolve(currentOcrResult);

    // Render System A and play custom voice immediately without waiting for slow OCR
    predictions = await sysAPromise;
    predictions = predictions
      .map(function (item) { return { className: canonical(item.className), probability: Number(item.probability) }; })
      .sort(function (a, b) { return b.probability - a.probability; });
    renderResult(predictions, appState.mode === "demo" || isPreset, false, null);
    if (canonical(predictions[0].className) !== "Empty" && (!auto || !currentLedgerId)) {
      addLedger(predictions);
    }
    if (!auto) {
      speakCurrentGuidance();
    }

    // Update UI with System B OCR + reconciliation once OCR completes
    const ocrRes = await sysBPromise;
    if (currentResult) {
      renderResult(predictions, appState.mode === "demo" || isPreset, true, ocrRes);
    }
  } catch (error) {
    ui.emptyDispatch.hidden = false;
    ui.emptyDispatch.innerHTML = "<span>!</span><h3>Oops! Something went wrong</h3><p>Try in a different lighting or place, or check Demo Mode in Settings.</p>";
    ui.resultDispatch.hidden = true;
  } finally {
    isScanning = false;
  }
}

function renderResult(predictions, isDemo, restored, ocrRes) {
  const top = predictions[0];
  const name = canonical(top.className);
  currentResult = { predictions: predictions, category: name, confidence: top.probability, isDemo: isDemo };
  if (ocrRes !== undefined) currentOcrResult = ocrRes;
  ui.emptyDispatch.hidden = true;
  ui.resultDispatch.hidden = false;
  ui.verdictName.textContent = name;
  const isPreset = Boolean(selection && selection.expected);
  ui.verdictMeta.textContent = (isPreset ? "Specimen preset · " : (isDemo ? "Demo result · simulated confidence · " : "Live 7-class model · ")) + pct(top.probability);

  ui.scoreList.replaceChildren();
  CATEGORIES.forEach(function (category) {
    const item = predictions.find(function (score) { return canonical(score.className) === category; }) || { probability: 0 };
    const row = document.createElement("div");
    row.className = "score-row" + (category === name ? " top" : "");
    row.innerHTML = "<span>" + category + "</span><span class='score-track'><i></i></span><strong>" + pct(item.probability) + "</strong>";
    row.querySelector("i").style.width = Math.max(0, Math.min(100, item.probability * 100)) + "%";
    ui.scoreList.append(row);
  });

  ui.lowConfidence.hidden = top.probability >= 0.7 || name === "Empty";
  if (ui.correctionSelect) ui.correctionSelect.value = name;
  if (ui.resinCorrectionSelect) {
    ui.resinCorrectionSelect.value = currentOcrResult && currentOcrResult.resinCode ? currentOcrResult.resinCode : "";
  }
  renderOcrPanel(currentOcrResult, name, top.probability);
  renderConditionChips(name);
  updateDisposalEngine();
  if (!restored) ui.feedbackForm.hidden = true;
}

function renderConditionChips(category) {
  const relevant = Engine.evaluateDisposal(category).relevantConditions;
  ui.conditionChips.replaceChildren();
  ui.conditionTriage.hidden = relevant.length === 0;
  const lang = appState.lang;

  relevant.forEach(function (key) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "triage-chip" + (activeConditions[key] ? " active" : "");
    btn.dataset.condition = key;
    btn.textContent = Engine.CONDITION_LABELS[key][lang] || Engine.CONDITION_LABELS[key].en;
    ui.conditionChips.append(btn);
  });
}

function updateDisposalEngine() {
  const category = currentResult ? currentResult.category : "Empty";
  const confidence = currentResult ? currentResult.confidence : 1;
  const lang = appState.lang;

  const decision = Engine.evaluateDisposal(category, {
    confidence: confidence,
    conditions: activeConditions,
    subType: activeOtherSubType
  });
  currentDecision = decision;

  if (currentResult) {
    ui.binBadge.textContent = decision.stream.shortBin[lang];
    ui.binBadge.className = "bin-badge " + decision.stream.tone;
  }

  ui.protocolRuleTag.textContent = decision.stream.ruleTag;
  ui.protocolBinIcon.className = "bin-icon " + decision.stream.tone;
  ui.protocolCategory.textContent = decision.routeTitle[lang];
  ui.protocolText.textContent = decision.summary[lang];
  ui.protocolBin.textContent = decision.stream.bin[lang];
  ui.protocolBin.className = "route-label " + decision.stream.tone;

  const FACTS = {
    "Wet/Organic": ["Decomposes in 2–6 weeks; composting prevents landfill methane.", "Turn fruit peels and coffee grounds into nutrient-rich garden compost."],
    "Paper&Cardboard": ["Decomposes in 2–6 weeks; recycling 1 tonne of paper saves ~17 trees and 26,000 L of water.", "Use scrap sheets for rough notes, or fold cardboard cartons into desk organizers."],
    "Plastic": ["Takes 450+ years in a landfill; recycling saves ~66% of the energy needed for virgin plastic.", "Refill sturdy bottles or repurpose rigid tubs for storage before recycling."],
    "Metal": ["Aluminium takes 200+ years to break down, yet recycles infinitely using 95% less energy.", "Wash and reuse sturdy tin containers as pen holders or planters."],
    "E-Waste & Hazardous": ["Never decomposes safely; heavy metals (lead, mercury) leach into groundwater.", "Donate working electronics or return old batteries to authorised collection bins."],
    "Others": ["Mixed materials often cannot be separated once compacted in a landfill.", "Repair textiles, reuse glass jars for pantry storage, and wrap sanitary waste."],
    "Empty": ["Properly segregating waste at source prevents methane emissions and recovers valuable materials.", "Check if the container, bag, or box can be repaired, refilled, or repurposed first."]
  };
  const pair = FACTS[category] || FACTS.Empty;
  ui.landfillFact.textContent = pair[0];
  ui.reuseFact.textContent = pair[1];

  if (decision.warning) {
    ui.protocolWarning.hidden = false;
    ui.protocolWarning.textContent = decision.warning[lang];
  } else {
    ui.protocolWarning.hidden = true;
  }

  // Integrate System B reconciliation & resin guidance without overriding conflicts
  if (OCR && currentResult && currentOcrResult) {
    const rec = OCR.reconcileSystems(category, confidence, currentOcrResult);
    if (rec.hasConflict) {
      ui.protocolWarning.hidden = false;
      ui.protocolWarning.textContent = rec.headline + " — " + rec.detail;
    } else if (currentOcrResult.status === "detected" && currentOcrResult.resinInfo) {
      ui.protocolText.textContent =
        decision.summary[lang] + " [Resin " + currentOcrResult.resinCode + " · " + currentOcrResult.resinInfo.symbol + ": " + currentOcrResult.resinInfo.recyclabilityNote + "]";
    }
  }

  const STEP_ICONS = ["▤", "⇄", "✓", "⚠"];
  ui.protocolSteps.replaceChildren();
  decision.steps[lang].forEach(function (step, index) {
    const li = document.createElement("li");
    li.innerHTML = "<span class='step-icon' aria-hidden='true'>" + (STEP_ICONS[index] || "•") + "</span><span>0" + (index + 1) + "</span><p></p>";
    li.querySelector("p").textContent = step;
    ui.protocolSteps.append(li);
  });

  ui.otherFilters.hidden = category !== "Others";
  ui.otherFilters.querySelectorAll("button[data-other]").forEach(function (btn) {
    const key = btn.dataset.other;
    if (Engine.OTHER_SUBTYPES[key]) btn.textContent = Engine.OTHER_SUBTYPES[key][lang];
  });

  // Highlight active stream in the 4-bin matrix
  ui.swmMatrix.querySelectorAll(".swm-card").forEach(function (card) {
    card.classList.toggle("is-active", card.dataset.stream === decision.stream.id);
  });

  // Update transcript preview if already visible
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
  if (currentResult) renderConditionChips(currentResult.category);
  updateDisposalEngine();
  if (Organic) {
    renderOrganicItemGrid();
    renderOrganicEducation();
    if (currentOrganicId) renderOrganicResult(currentOrganicId);
  }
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
  }, audioKeyForDecision(currentDecision));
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
  const decision = Engine.evaluateDisposal(category, { conditions: activeConditions, subType: activeOtherSubType });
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
  const streamTotals = { green: 0, blue: 0, red: 0, black: 0 };
  let totalCo2 = 0;
  let waterLitres = 0;
  let ledHours = 0;

  appState.history.forEach(function (record) {
    const c = canonical(record.category);
    if (totals[c] !== undefined) totals[c] += 1;
    totalCo2 += Number(record.co2 || 18);

    const streamId = record.stream || Engine.evaluateDisposal(c).stream.id;
    if (streamTotals[streamId] !== undefined) streamTotals[streamId] += 1;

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
  currentOcrResult = null;
  resetTriage();
  renderResult(record.scores, record.demo, true, null);
  document.getElementById("scanner").scrollIntoView({ behavior: "smooth", block: "start" });
}
function resetScanner() {
  Voice.stop();
  updateVoiceButtons(false);
  selection = null; currentResult = null; currentOcrResult = null; currentLedgerId = null; ocrBusy = false;
  resetTriage();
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
  const manualResin = ui.resinCorrectionSelect ? ui.resinCorrectionSelect.value : "";

  if (manualResin && OCR && OCR.RESIN_CATALOG[manualResin]) {
    const info = OCR.RESIN_CATALOG[manualResin];
    currentOcrResult = Object.assign({}, currentOcrResult || {}, {
      status: "detected",
      resinCode: manualResin,
      resinInfo: info,
      manualOverride: true,
      extractedText: (currentOcrResult && currentOcrResult.extractedText) || ("Manual resin code " + manualResin),
      confidence: 100
    });
  } else if (ui.resinCorrectionSelect && manualResin === "" && currentOcrResult && currentOcrResult.manualOverride) {
    currentOcrResult = null;
  }

  const record = appState.history.find(function (item) { return item.id === currentLedgerId; });
  if (record) {
    const decision = Engine.evaluateDisposal(correction);
    appState.feedback.unshift({
      id: Date.now(),
      scanId: record.id,
      predicted: record.category,
      corrected: correction,
      ocrCode: currentOcrResult && currentOcrResult.resinCode ? currentOcrResult.resinCode : "none",
      correctedResin: manualResin || "none",
      time: timestamp()
    });
    record.category = correction;
    record.bin = decision.stream.shortBin.en;
    record.stream = decision.stream.id;
    record.co2 = decision.co2Grams;
    record.scores = record.scores
      .map(function (score) { return { className: canonical(score.className), probability: canonical(score.className) === correction ? Math.max(score.probability, 0.72) : score.probability }; })
      .sort(function (a, b) { return b.probability - a.probability; });
    saveState(); renderStats(); renderLedger(); renderResult(record.scores, record.demo, true, currentOcrResult);
    ui.feedbackForm.hidden = true;
  }
}
function exportFeedback() {
  const rows = [["timestamp", "scan_id", "predicted", "corrected", "ocr_code", "corrected_resin"]].concat(
    appState.feedback.map(function (entry) {
      return [entry.time, entry.scanId, entry.predicted, entry.corrected, entry.ocrCode || "", entry.correctedResin || ""];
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

if (ui.ocrCropBtn) {
  ui.ocrCropBtn.addEventListener("click", async function () {
    if (!selection || !currentResult) return;
    ocrBusy = false;
    const res = await runOcrAnalysis({ x: 0.2, y: 0.2, w: 0.6, h: 0.6 });
    renderResult(currentResult.predictions, currentResult.isDemo, true, res);
  });
}
if (ui.ocrFullBtn) {
  ui.ocrFullBtn.addEventListener("click", async function () {
    if (!selection || !currentResult) return;
    ocrBusy = false;
    const res = await runOcrAnalysis({ x: 0, y: 0, w: 1, h: 1 });
    renderResult(currentResult.predictions, currentResult.isDemo, true, res);
  });
}

ui.conditionChips.addEventListener("click", function (event) {
  const btn = event.target.closest("button[data-condition]");
  if (!btn) return;
  const key = btn.dataset.condition;
  activeConditions[key] = !activeConditions[key];
  btn.classList.toggle("active", activeConditions[key]);
  updateDisposalEngine();
});

ui.otherFilters.addEventListener("click", function (event) {
  const button = event.target.closest("button[data-other]");
  if (!button) return;
  ui.otherFilters.querySelectorAll("button").forEach(function (item) { item.classList.remove("active"); });
  button.classList.add("active");
  activeOtherSubType = button.dataset.other;
  updateDisposalEngine();
});

document.querySelectorAll(".lang-btn, .nav-lang-btn").forEach(function (btn) {
  btn.addEventListener("click", function () { setLanguage(btn.dataset.lang); });
});
ui.voiceToggleBtn.addEventListener("click", toggleVoice);
ui.quickSpeakButton.addEventListener("click", toggleVoice);

ui.ledgerList.addEventListener("click", function (event) { const row = event.target.closest("li[data-id]"); if (row) restoreLedger(row.dataset.id); });
ui.resetStats.addEventListener("click", function () { if (confirm("Reset the local WasteWise history and feedback?")) { appState.history = []; appState.organicHistory = []; appState.feedback = []; saveState(); renderStats(); renderOrganicStats(); renderLedger(); resetScanner(); } });
ui.exportFeedback.addEventListener("click", exportFeedback);
[ui.openSettings, ui.footerSettings].forEach(function (button) { button.addEventListener("click", openSettings); });
ui.saveSettings.addEventListener("click", applySettings);
ui.useLocalModel.addEventListener("click", useBundledModel);
window.addEventListener("beforeunload", function () { stopCamera(); stopOrgCamera(); Voice.stop(); });

// ================= Organic Waste Assistant =================
function renderOrganicItemGrid() {
  if (!Organic || !ui.orgItemGrid) return;
  const lang = appState.lang;
  const tagText = {
    green: lang === "hi" ? "हरा" : (lang === "as" ? "সেউজীয়া" : "Green"),
    brown: lang === "hi" ? "भूरा" : (lang === "as" ? "মুগা" : "Brown"),
    mineral: lang === "hi" ? "खनिज" : (lang === "as" ? "খনিজ" : "Mineral"),
    unsuitable: lang === "hi" ? "सावधान" : (lang === "as" ? "সাৱধান" : "Caution")
  };
  ui.orgItemGrid.replaceChildren();
  Object.keys(Organic.ITEMS).forEach(function (id) {
    const item = Organic.ITEMS[id];
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "org-item-btn" + (currentOrganicId === id ? " active" : "");
    btn.dataset.orgId = id;
    btn.innerHTML = "<span class='org-item-name'></span><span class='org-item-tag " + item.type + "'>" + tagText[item.type] + "</span>";
    btn.querySelector(".org-item-name").textContent = item.name[lang] || item.name.en;
    ui.orgItemGrid.append(btn);
  });
}

function renderOrganicEducation() {
  if (!Organic || !ui.orgEduGrid) return;
  const lang = appState.lang;
  const edu = Organic.EDUCATION[lang] || Organic.EDUCATION.en;
  if (ui.orgEduTitle) ui.orgEduTitle.textContent = edu.title;
  ui.orgEduGrid.replaceChildren();
  edu.cards.forEach(function (c) {
    const art = document.createElement("article");
    art.innerHTML = "<span>" + c.num + "</span><h3></h3><p></p>";
    art.querySelector("h3").textContent = c.heading;
    art.querySelector("p").textContent = c.body;
    ui.orgEduGrid.append(art);
  });
}

function renderOrganicResult(itemId) {
  if (!Organic || !Organic.ITEMS[itemId]) return;
  const item = Organic.ITEMS[itemId];
  const lang = appState.lang;
  currentOrganicId = itemId;

  ui.orgEmptyState.hidden = true;
  ui.orgResultCard.hidden = false;
  ui.orgResultName.textContent = item.name[lang] || item.name.en;

  const badgeTone = item.type === "green" ? "green" : (item.type === "brown" ? "dark" : (item.type === "mineral" ? "blue" : "red"));
  ui.orgCategoryBadge.textContent = item.categoryLabel[lang] || item.categoryLabel.en;
  ui.orgCategoryBadge.className = "bin-badge " + badgeTone;

  const statusTone = item.status === "home" ? "green" : (item.status === "specialised" ? "amber" : "red");
  ui.orgStatusBadge.textContent = item.statusLabel[lang] || item.statusLabel.en;
  ui.orgStatusBadge.className = "route-label " + statusTone;

  ui.orgWhyText.textContent = item.why[lang] || item.why.en;
  ui.orgPrepText.textContent = item.prep[lang] || item.prep.en;
  ui.orgCutText.textContent = item.cutAdvice[lang] || item.cutAdvice.en;
  ui.orgPairText.textContent = item.pairing[lang] || item.pairing.en;
  ui.orgAirText.textContent = item.moistureAir[lang] || item.moistureAir.en;

  renderOrganicItemGrid();
}

function logOrganicScan(itemId, source) {
  const item = Organic && Organic.ITEMS[itemId];
  if (!item) return;
  const nowMs = Date.now();
  appState.organicHistory.unshift({
    id: nowMs,
    ts: nowMs,
    itemId: itemId,
    name: item.name.en,
    type: item.type,
    status: item.status,
    source: source || "manual"
  });
  appState.organicHistory = appState.organicHistory.slice(0, 50);

  // Also add to main sorting ledger cleanly without inventing CO2/weight values
  const stream = item.status === "home" || item.type === "green" || item.type === "brown" ? "green" : "black";
  appState.history.unshift({
    id: nowMs,
    category: "Wet/Organic · " + item.name.en,
    confidence: 1,
    stream: stream,
    bin: item.status === "home" ? "Home Compost / Green Bin" : (item.status === "specialised" ? "Specialised Compost" : "Municipal Green Bin"),
    co2: 0,
    time: timestamp(),
    scores: [{ className: "Wet/Organic", probability: 1 }],
    demo: false,
    organic: true
  });
  appState.history = appState.history.slice(0, 15);
  saveState();
  renderOrganicStats();
  renderLedger();
  renderStats();
}

function renderOrganicStats() {
  if (!ui.orgTotalStat) return;
  const list = appState.organicHistory || [];
  let greens = 0, browns = 0;
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  let weekly = 0;
  list.forEach(function (entry) {
    if (entry.type === "green") greens += 1;
    if (entry.type === "brown") browns += 1;
    if ((entry.ts || entry.id) >= weekAgo) weekly += 1;
  });
  ui.orgTotalStat.textContent = list.length;
  ui.orgGreenStat.textContent = greens;
  ui.orgBrownStat.textContent = browns;
  ui.orgRecStat.textContent = list.length;
  ui.orgWeeklyStat.textContent = weekly;
}

function speakOrganicGuidance() {
  if (!Organic || !currentOrganicId) return;
  const item = Organic.ITEMS[currentOrganicId];
  const script = Organic.buildOrganicSpeech(item, appState.lang);
  if (!script) return;
  if (ui.voiceTranscript) {
    ui.voiceTranscript.hidden = false;
    ui.voiceTranscript.textContent = script;
  }
  Voice.speak(script, appState.lang, {
    onStart: function () {
      if (ui.orgSpeakBtn) ui.orgSpeakBtn.textContent = "■ Stop Voice";
    },
    onEnd: function () {
      if (ui.orgSpeakBtn) ui.orgSpeakBtn.textContent = "🔊 Read instructions aloud →";
    },
    onError: function () {
      if (ui.orgSpeakBtn) ui.orgSpeakBtn.textContent = "🔊 Read instructions aloud →";
    }
  });
}

async function analyzeOrganicPhoto(imageEl, dataUrl, label) {
  if (ui.orgDropFrame && dataUrl) {
    ui.orgDropFrame.classList.add("has-image");
    ui.orgDropFrame.style.backgroundImage = "linear-gradient(rgba(245,240,232,.78),rgba(245,240,232,.78)),url('" + dataUrl + "')";
  }
  ui.orgAiStatus.className = "org-ai-status";
  ui.orgAiStatus.textContent = "Checking \"" + label + "\" with Teachable Machine…";
  ui.orgSuggestedRow.hidden = true;

  let tmNote = "";
  let toneClass = "";
  if (model && appState.mode !== "demo") {
    try {
      const preds = await model.predict(imageEl);
      preds.sort(function (a, b) { return b.probability - a.probability; });
      const top = preds[0];
      const cls = canonical(top.className);
      const confPct = (top.probability * 100).toFixed(1) + "%";
      if (top.probability < 0.65 || cls === "Empty") {
        toneClass = "warn";
        tmNote = "Visual AI is uncertain (" + cls + " · " + confPct + "). Do not rely on the photo alone — please select your item manually below.";
      } else if (cls === "Wet/Organic" || cls === "Paper&Cardboard") {
        toneClass = "ok";
        tmNote = "Visual AI detected broad category: " + cls + " (" + confPct + "). Since this model does not identify specific fruit/vegetable items, confirm your item below.";
      } else {
        toneClass = "warn";
        tmNote = "Warning: Visual AI detected \"" + cls + "\" (" + confPct + "), which may NOT be compostable organic waste. Verify carefully before composting.";
      }
    } catch (_) {
      tmNote = "Live AI unavailable — please select your organic item manually below.";
    }
  } else {
    tmNote = "Live model not active — please select your organic item manually below.";
  }

  ui.orgAiStatus.className = "org-ai-status " + toneClass;
  ui.orgAiStatus.textContent = tmNote;

  // Transparent RGB colour-cue suggestions
  if (Organic && ui.orgSuggestedBtns) {
    const cues = Organic.analyzeColorCue(imageEl);
    ui.orgSuggestedBtns.replaceChildren();
    cues.forEach(function (id) {
      const it = Organic.ITEMS[id];
      if (!it) return;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "triage-chip";
      b.textContent = it.name[appState.lang] || it.name.en;
      b.addEventListener("click", function () {
        if (Voice && typeof Voice.unlock === "function") Voice.unlock();
        renderOrganicResult(id);
        logOrganicScan(id, "photo-confirmed");
        speakOrganicGuidance();
      });
      ui.orgSuggestedBtns.append(b);
    });
    ui.orgSuggestedRow.hidden = cues.length === 0;
  }
}

function setOrgTabs(kind) {
  if (!ui.orgCameraTab || !ui.orgUploadTab) return;
  const cam = kind === "camera";
  ui.orgCameraTab.setAttribute("aria-selected", String(cam));
  ui.orgUploadTab.setAttribute("aria-selected", String(!cam));
  ui.orgCameraPanel.hidden = !cam;
  ui.orgUploadPanel.hidden = cam;
  if (!cam) stopOrgCamera();
}
function stopOrgCamera() {
  if (orgStream) orgStream.getTracks().forEach(function (t) { t.stop(); });
  orgStream = null;
  if (ui.orgCameraFeed) ui.orgCameraFeed.srcObject = null;
  if (ui.orgCameraStart) ui.orgCameraStart.textContent = "Start camera →";
  if (ui.orgCaptureBtn) ui.orgCaptureBtn.disabled = true;
}
async function startOrgCamera() {
  if (orgStream) { stopOrgCamera(); return; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    if (ui.orgCameraMessage) ui.orgCameraMessage.textContent = "Camera is not supported in this browser.";
    return;
  }
  try {
    ui.orgCameraMessage.textContent = "Requesting camera permission…";
    orgStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
    ui.orgCameraFeed.srcObject = orgStream;
    ui.orgCameraMessage.textContent = "";
    ui.orgCameraStart.textContent = "Stop camera →";
    ui.orgCaptureBtn.disabled = false;
  } catch (_) {
    ui.orgCameraMessage.textContent = "Camera permission not granted. You can still upload a photo.";
  }
}

if (ui.orgCameraTab) ui.orgCameraTab.addEventListener("click", function () { setOrgTabs("camera"); });
if (ui.orgUploadTab) ui.orgUploadTab.addEventListener("click", function () { setOrgTabs("upload"); });
if (ui.orgCameraStart) ui.orgCameraStart.addEventListener("click", startOrgCamera);
if (ui.orgCaptureBtn) {
  ui.orgCaptureBtn.addEventListener("click", function () {
    if (!orgStream || !ui.orgCameraFeed.videoWidth) return;
    if (Voice && typeof Voice.unlock === "function") Voice.unlock();
    const c = document.createElement("canvas");
    c.width = ui.orgCameraFeed.videoWidth; c.height = ui.orgCameraFeed.videoHeight;
    c.getContext("2d").drawImage(ui.orgCameraFeed, 0, 0);
    const dataUrl = c.toDataURL("image/jpeg", 0.8);
    const img = new Image();
    img.onload = function () { analyzeOrganicPhoto(img, dataUrl, "Camera snapshot"); };
    img.src = dataUrl;
  });
}
if (ui.orgImageInput) {
  ui.orgImageInput.addEventListener("change", function () {
    const file = ui.orgImageInput.files[0];
    if (!file || !file.type.startsWith("image/")) return;
    if (Voice && typeof Voice.unlock === "function") Voice.unlock();
    const reader = new FileReader();
    reader.onload = function () {
      const dataUrl = String(reader.result);
      const img = new Image();
      img.onload = function () { analyzeOrganicPhoto(img, dataUrl, file.name); };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
if (ui.orgItemGrid) {
  ui.orgItemGrid.addEventListener("click", function (event) {
    const btn = event.target.closest("button[data-org-id]");
    if (!btn) return;
    if (Voice && typeof Voice.unlock === "function") Voice.unlock();
    const id = btn.dataset.orgId;
    renderOrganicResult(id);
    logOrganicScan(id, "item-picker");
    speakOrganicGuidance();
  });
}
if (ui.orgSpeakBtn) {
  ui.orgSpeakBtn.addEventListener("click", function () {
    if (Voice.isSpeaking()) {
      Voice.stop();
      ui.orgSpeakBtn.textContent = "🔊 Read instructions aloud →";
    } else {
      speakOrganicGuidance();
    }
  });
}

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
renderOrganicStats();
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
