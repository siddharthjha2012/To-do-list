"use strict";

// The bundled model lives here. To connect an online Teachable Machine model,
// paste its folder URL in Settings; WasteWise appends model.json and metadata.json.
const LOCAL_MODEL_URL = "./model/";
const STORAGE_KEY = "wastewise-editorial-v1";
const CATEGORIES = ["Paper", "Plastic", "Metal", "Other"];
const guidance = {
  Paper: { bin: "Blue bin · dry recyclable", tone: "blue", text: "Clean, dry paper and cardboard may be accepted with dry recyclables where you live.", steps: ["Keep paper dry and flatten cardboard.", "Remove plastic tape, envelope windows, or non-paper parts where practical.", "Keep greasy pizza boxes and soiled tissues out of paper recycling unless local rules say otherwise."] },
  Plastic: { bin: "Blue bin · dry recyclable", tone: "blue", text: "Acceptance depends on the plastic type and your local collection system.", steps: ["Empty, rinse, and dry bottles or rigid containers where local rules request it.", "Remove caps or wrappers only if your collection service asks for that.", "Keep clean rigid plastic separate from dirty film, bags, and mixed-material packets."] },
  Metal: { bin: "Blue bin · dry recyclable", tone: "blue", text: "Clean metal packaging may be recyclable; special items need another route.", steps: ["Rinse food and beverage cans if appropriate.", "Watch for sharp lids and keep them safely contained.", "Crush aluminium cans to save space; keep batteries, e-waste, chemicals, and pressurised cans out of ordinary recycling."] },
  Other: { bin: "Inspect first · special route", tone: "dark", text: "Other is a broad visual class, not a final disposal decision. Identify the item before discarding it.", steps: ["Check whether it is glass, organic material, fabric, e-waste, or a hazardous item.", "Keep batteries, medicines, chemicals, and sharp or broken items separate.", "Ask a parent, teacher, or local collection service if you are unsure."] }
};
const otherGuidance = {
  glass: { bin: "Special drop-off · glass", tone: "dark", text: "Keep glass separate; use a designated glass route where one is available.", steps: ["Empty and rinse containers if required locally.", "Do not put broken glass loose in a bin.", "Check whether your local service accepts glass separately."] },
  organic: { bin: "Green bin · organic", tone: "green", text: "Food and biodegradable waste may belong in an organic or compost route.", steps: ["Keep organic waste separate from dry recyclables.", "Use a covered compost or green bin if available.", "Follow local guidance for cooked food, meat, and dairy waste."] },
  ewaste: { bin: "Special drop-off · e-waste", tone: "dark", text: "Electronics and batteries need an authorised collection point.", steps: ["Never place batteries or electronics in ordinary recycling.", "Keep batteries dry and away from heat or metal objects.", "Use a school, retailer, or municipal e-waste collection route."] },
  textiles: { bin: "Reuse / donation route", tone: "green", text: "Textiles and leather may be reusable or accepted through a separate collection route.", steps: ["Keep reusable items clean and dry.", "Repair, donate, or reuse when possible.", "Check for a dedicated textile collection point before discarding."] },
  hazardous: { bin: "Red / black · hazardous", tone: "dark", text: "Sanitary and hazardous waste must not be mixed with dry recyclables.", steps: ["Keep it separate and contained.", "Use the local route for sanitary or hazardous waste.", "Ask an adult or local authority for guidance where needed."] }
};
const ui = Object.fromEntries(
  "mastheadModelStatus modelProgress cameraTab uploadTab cameraPanel uploadPanel cameraFeed cameraMessage cameraStart cameraSwitch captureButton autoScan imageInput dropFrame inputNote emptyDispatch resultDispatch modeStamp verdictName binBadge verdictMeta scoreList lowConfidence retakeButton nextItemButton flagButton feedbackForm correctionSelect protocolCategory protocolText protocolBin protocolSteps otherFilters totalStat paperStat plasticStat metalStat otherStat impactStat co2Stat tickerItems tickerImpact ledgerList resetStats exportFeedback settingsDialog openSettings footerSettings modelUrl saveSettings useLocalModel settingsStatus"
    .split(" ").map(function (id) { return [id, document.getElementById(id)]; })
);
ui.inputNote = document.querySelector(".input-note");

let model = null;
let stream = null;
let frontCamera = false;
let autoTimer = null;
let selection = null;
let currentResult = null;
let currentLedgerId = null;
let isScanning = false;
let appState = loadState();

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return { mode: saved.mode || "live", customUrl: saved.customUrl || "", history: Array.isArray(saved.history) ? saved.history : [], feedback: Array.isArray(saved.feedback) ? saved.feedback : [] };
  } catch (_) {
    return { mode: "live", customUrl: "", history: [], feedback: [] };
  }
}
function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(appState)); }
function canonical(label) {
  const normal = String(label || "").trim().toLowerCase();
  return CATEGORIES.find(function (item) { return item.toLowerCase() === normal; }) || "Other";
}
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
    setProgress(100, "Model connected · 100%");
    setStatus(baseUrl === LOCAL_MODEL_URL ? "Connected · bundled local model" : "Connected · custom model");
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
  autoTimer = setInterval(function () { captureFromCamera(true); }, 500);
}
function captureFromCamera(auto) {
  if (!stream || !ui.cameraFeed.videoWidth) return;
  const canvas = document.createElement("canvas");
  canvas.width = ui.cameraFeed.videoWidth; canvas.height = ui.cameraFeed.videoHeight;
  canvas.getContext("2d").drawImage(ui.cameraFeed, 0, 0);
  const image = new Image();
  image.onload = function () {
    selection = { element: image, dataUrl: canvas.toDataURL("image/jpeg", .75), label: "Camera snapshot", expected: null };
    ui.inputNote.textContent = "Camera frame captured. Reading in progress…";
    runScan(auto);
  };
  image.src = canvas.toDataURL("image/jpeg", .8);
}

function useImageData(dataUrl, label, expected) {
  const image = new Image();
  image.onload = function () {
    selection = { element: image, dataUrl: dataUrl, label: label, expected: expected || null };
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
  const colors = { paper: "#fdfaf1", plastic: "#769ab2", metal: "#9ba3a3", other: "#78967a" };
  ctx.fillStyle = colors[kind];
  if (kind === "paper") { ctx.fillRect(135, 42, 210, 235); ctx.strokeRect(135, 42, 210, 235); for (let y = 88; y < 235; y += 31) { ctx.beginPath(); ctx.moveTo(165, y); ctx.lineTo(314, y); ctx.stroke(); } }
  if (kind === "plastic") { ctx.beginPath(); ctx.moveTo(202, 55);ctx.lineTo(278,55);ctx.lineTo(292,100);ctx.lineTo(282,270);ctx.lineTo(196,270);ctx.lineTo(186,100);ctx.closePath();ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(210,112);ctx.lineTo(270,112);ctx.stroke(); }
  if (kind === "metal") { ctx.beginPath(); ctx.roundRect(180, 44, 120, 235, 25);ctx.fill();ctx.stroke();ctx.beginPath();ctx.ellipse(240,65,43,11,0,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(190,120);ctx.lineTo(290,120);ctx.moveTo(190,192);ctx.lineTo(290,192);ctx.stroke(); }
  if (kind === "other") { ctx.beginPath();ctx.arc(240,162,86,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(210,76);ctx.lineTo(270,76);ctx.lineTo(280,102);ctx.lineTo(200,102);ctx.closePath();ctx.fill();ctx.stroke(); }
  ctx.fillStyle = "#1a1916";ctx.font = "700 19px Arial";ctx.textAlign = "center";ctx.fillText(kind.toUpperCase() + " TEST SPECIMEN", 240, 306);
  return canvas.toDataURL("image/png");
}
function demoPredictions(expected) {
  const top = canonical(expected || ["Paper", "Plastic", "Metal", "Other"][Math.floor(Math.random() * 4)]);
  const rest = CATEGORIES.filter(function (item) { return item !== top; });
  const numbers = [0.84, 0.08, 0.05, 0.03];
  return [top].concat(rest).map(function (name, index) { return { className: name, probability: numbers[index] }; });
}
async function runScan(auto) {
  if (!selection || isScanning) return;
  isScanning = true;
  let predictions;
  ui.emptyDispatch.hidden = false;
  ui.emptyDispatch.innerHTML = "<span>…</span><h3>Reading the item</h3><p>Comparing visible patterns with the available model classes.</p>";
  ui.resultDispatch.hidden = true;
  try {
    if (appState.mode === "demo") predictions = demoPredictions(selection.expected);
    else {
      if (!model) throw new Error("The live model is not connected.");
      predictions = await model.predict(selection.element);
    }
    predictions = predictions.map(function (item) { return { className: canonical(item.className), probability: Number(item.probability) }; }).sort(function (a, b) { return b.probability - a.probability; });
    renderResult(predictions, appState.mode === "demo");
    if (!auto || !currentLedgerId) addLedger(predictions);
  } catch (error) {
    ui.emptyDispatch.hidden = false;
    ui.emptyDispatch.innerHTML = "<span>!</span><h3>Reading unavailable</h3><p>Connect the model in Settings, or choose Demo Mode for simulated results.</p>";
    ui.resultDispatch.hidden = true;
  } finally {
    isScanning = false;
  }
}
function renderResult(predictions, isDemo, restored) {
  const top = predictions[0];
  const name = canonical(top.className);
  currentResult = { predictions: predictions, category: name, confidence: top.probability, isDemo: isDemo };
  ui.emptyDispatch.hidden = true; ui.resultDispatch.hidden = false;
  ui.verdictName.textContent = name;
  ui.verdictMeta.textContent = (isDemo ? "Demo result · simulated confidence · " : "Live model result · ") + pct(top.probability);
  const route = guidance[name];
  ui.binBadge.textContent = route.bin;
  ui.binBadge.className = "bin-badge " + route.tone;
  ui.scoreList.replaceChildren();
  CATEGORIES.forEach(function (category) {
    const item = predictions.find(function (score) { return canonical(score.className) === category; }) || { probability: 0 };
    const row = document.createElement("div"); row.className = "score-row" + (category === name ? " top" : "");
    row.innerHTML = "<span>" + category + "</span><span class='score-track'><i></i></span><strong>" + pct(item.probability) + "</strong>";
    row.querySelector("i").style.width = Math.max(0, Math.min(100, item.probability * 100)) + "%";
    ui.scoreList.append(row);
  });
  ui.lowConfidence.hidden = top.probability >= .7;
  updateProtocol(name);
  if (!restored) ui.feedbackForm.hidden = true;
}
function updateProtocol(category, otherType) {
  const item = category === "Other" && otherType ? otherGuidance[otherType] : guidance[category];
  ui.protocolCategory.textContent = category === "Other" && otherType ? otherType.replace("ewaste", "E-waste").replace("organic", "Organic / food") : category;
  ui.protocolText.textContent = item.text;
  ui.protocolBin.textContent = item.bin;
  ui.protocolBin.className = "route-label " + item.tone;
  ui.protocolSteps.replaceChildren();
  item.steps.forEach(function (step, index) {
    const li = document.createElement("li");
    li.innerHTML = "<span>0" + (index + 1) + "</span><p></p>";
    li.querySelector("p").textContent = step;
    ui.protocolSteps.append(li);
  });
  ui.otherFilters.hidden = category !== "Other";
}
function thumbnail(dataUrl) {
  if (!dataUrl || dataUrl.length > 90000) return "";
  return dataUrl;
}
function addLedger(predictions) {
  const top = predictions[0];
  const category = canonical(top.className);
  const record = { id: Date.now(), category: category, confidence: top.probability, bin: guidance[category].bin, time: timestamp(), scores: predictions, image: thumbnail(selection.dataUrl), demo: appState.mode === "demo" };
  appState.history.unshift(record);
  appState.history = appState.history.slice(0, 12);
  currentLedgerId = record.id;
  saveState(); renderLedger(); renderStats();
}
function renderLedger() {
  ui.ledgerList.replaceChildren();
  if (!appState.history.length) { ui.ledgerList.innerHTML = "<li class='ledger-empty'>No entries yet. Your readings will appear here.</li>"; return; }
  appState.history.forEach(function (record, index) {
    const li = document.createElement("li");
    li.dataset.id = record.id;
    li.innerHTML = "<span class='ledger-number'>" + String(index + 1).padStart(2, "0") + "</span><span><span class='ledger-name'>" + record.category + "</span><br><span class='ledger-meta'>" + record.time + (record.demo ? " · demo" : "") + "</span></span><span class='ledger-meta'>" + pct(record.confidence) + "</span><span class='ledger-bin'>" + record.bin + "</span>";
    ui.ledgerList.append(li);
  });
}
function renderStats() {
  const totals = { Paper: 0, Plastic: 0, Metal: 0, Other: 0 };
  appState.history.forEach(function (record) { totals[canonical(record.category)] += 1; });
  const total = appState.history.length, grams = total * 50, co2 = Math.round(grams * .33);
  ui.totalStat.textContent = total; ui.paperStat.textContent = totals.Paper; ui.plasticStat.textContent = totals.Plastic; ui.metalStat.textContent = totals.Metal; ui.otherStat.textContent = totals.Other;
  ui.impactStat.textContent = grams + " g"; ui.co2Stat.textContent = co2 + " g";
  ui.tickerItems.textContent = "Items Sorted: " + total; ui.tickerImpact.textContent = "Est. Landfill Diverted: " + grams + " g";
}
function restoreLedger(id) {
  const record = appState.history.find(function (item) { return item.id === Number(id); });
  if (!record) return;
  currentLedgerId = record.id; renderResult(record.scores, record.demo, true);
  document.getElementById("scanner").scrollIntoView({ behavior: "smooth", block: "start" });
}
function resetScanner() {
  selection = null; currentResult = null; currentLedgerId = null;
  ui.dropFrame.style.backgroundImage = ""; ui.dropFrame.classList.remove("has-image");
  ui.inputNote.textContent = "For the clearest reading, use one main object, neutral light, and a simple background.";
  ui.resultDispatch.hidden = true; ui.emptyDispatch.hidden = false;
  ui.emptyDispatch.innerHTML = "<span>01</span><h3>Awaiting an item</h3><p>Choose a photo, a camera frame, or a sample specimen to begin the reading.</p>";
}
function saveFeedback(event) {
  event.preventDefault();
  if (!currentResult || !currentLedgerId) return;
  const correction = canonical(ui.correctionSelect.value);
  const record = appState.history.find(function (item) { return item.id === currentLedgerId; });
  if (record) {
    appState.feedback.unshift({ id: Date.now(), scanId: record.id, predicted: record.category, corrected: correction, time: timestamp() });
    record.category = correction; record.bin = guidance[correction].bin;
    record.scores = record.scores.map(function (score) { return { className: canonical(score.className), probability: canonical(score.className) === correction ? Math.max(score.probability, .71) : score.probability }; }).sort(function (a, b) { return b.probability - a.probability; });
    saveState(); renderStats(); renderLedger(); renderResult(record.scores, record.demo, true);
    ui.feedbackForm.hidden = true;
  }
}
function exportFeedback() {
  const rows = [["timestamp", "scan_id", "predicted", "corrected"]].concat(appState.feedback.map(function (entry) { return [entry.time, entry.scanId, entry.predicted, entry.corrected]; }));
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
  if (chosen === "demo") { setStatus("Demo Mode · simulated results"); setProgress(100, "Demo Mode selected"); ui.settingsStatus.textContent = "Demo Mode is active. All predictions are clearly labelled simulated."; ui.settingsDialog.close(); return; }
  const target = appState.customUrl || LOCAL_MODEL_URL;
  const ok = await loadModel(target);
  if (ok) ui.settingsDialog.close();
}
async function useBundledModel() {
  appState.mode = "live"; appState.customUrl = ""; saveState(); updateModeStamp();
  const ok = await loadModel(LOCAL_MODEL_URL);
  if (ok) ui.settingsDialog.close();
}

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
document.querySelectorAll(".sample-card").forEach(function (button) { button.addEventListener("click", function () { document.querySelectorAll(".sample-card").forEach(function (card) { card.classList.remove("is-selected"); }); button.classList.add("is-selected"); const expected = button.dataset.sample; useImageData(sampleImage(expected), button.textContent.trim(), expected); }); });
ui.retakeButton.addEventListener("click", resetScanner); ui.nextItemButton.addEventListener("click", resetScanner);
ui.flagButton.addEventListener("click", function () { ui.feedbackForm.hidden = !ui.feedbackForm.hidden; });
ui.feedbackForm.addEventListener("submit", saveFeedback);
ui.otherFilters.addEventListener("click", function (event) { const button = event.target.closest("button[data-other]"); if (!button) return; ui.otherFilters.querySelectorAll("button").forEach(function (item) { item.classList.remove("active"); }); button.classList.add("active"); updateProtocol("Other", button.dataset.other); });
ui.ledgerList.addEventListener("click", function (event) { const row = event.target.closest("li[data-id]"); if (row) restoreLedger(row.dataset.id); });
ui.resetStats.addEventListener("click", function () { if (confirm("Reset the local WasteWise history and feedback?")) { appState.history = []; appState.feedback = []; saveState(); renderStats(); renderLedger(); resetScanner(); } });
ui.exportFeedback.addEventListener("click", exportFeedback);
[ui.openSettings, ui.footerSettings].forEach(function (button) { button.addEventListener("click", openSettings); });
ui.saveSettings.addEventListener("click", applySettings); ui.useLocalModel.addEventListener("click", useBundledModel);
window.addEventListener("beforeunload", stopCamera);

renderStats(); renderLedger(); updateModeStamp();
if (appState.mode === "demo") { setStatus("Demo Mode · simulated results"); setProgress(100, "Demo Mode selected"); }
else loadModel(appState.customUrl || LOCAL_MODEL_URL);
