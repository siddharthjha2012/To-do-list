"use strict";

/**
 * WasteWise System B — Recycling Symbol & Resin Code Reader (Tesseract.js OCR)
 * Independent from System A (Teachable Machine 7-class visual classifier).
 * Includes canvas image preprocessing (crop, upscale, grayscale, contrast stretch, sharpen),
 * ASTM/BIS plastic resin identification code parsing (1–7), and System A vs System B conflict detection.
 */
window.WasteWiseOCR = (function () {
  let workerPromise = null;
  let workerReady = false;
  const SCRIPT_BASE = (typeof document !== "undefined" && document.currentScript && document.currentScript.src)
    ? new URL("./", document.currentScript.src).href
    : (typeof window !== "undefined" && window.location ? new URL("./", window.location.href).href : "./");

  const RESIN_CATALOG = {
    "1": {
      code: "1",
      symbol: "PET / PETE",
      fullName: "Polyethylene Terephthalate",
      examples: "Water/soda bottles, transparent food jars",
      recyclabilityNote: "Widely accepted in dry recycling (Blue Bin) when empty and dry, subject to local ULB rules."
    },
    "2": {
      code: "2",
      symbol: "HDPE",
      fullName: "High-Density Polyethylene",
      examples: "Milk jugs, shampoo/detergent bottles, rigid caps",
      recyclabilityNote: "Commonly accepted in dry recycling (Blue Bin) if clean and free of chemical residues."
    },
    "3": {
      code: "3",
      symbol: "PVC",
      fullName: "Polyvinyl Chloride",
      examples: "Pipes, blister packs, cling film, cable insulation",
      recyclabilityNote: "Often NOT accepted in standard kerbside recycling due to chlorine/additives; check local municipal guidance."
    },
    "4": {
      code: "4",
      symbol: "LDPE",
      fullName: "Low-Density Polyethylene",
      examples: "Carry bags, squeeze bottles, flexible packaging films",
      recyclabilityNote: "Flexible films often jam sorting machinery; acceptance varies widely by local dry-waste facility."
    },
    "5": {
      code: "5",
      symbol: "PP",
      fullName: "Polypropylene",
      examples: "Yogurt tubs, medicine bottles, bottle caps, takeout containers",
      recyclabilityNote: "Increasingly accepted in rigid dry recycling (Blue Bin) when rinsed and dry; confirm local rules."
    },
    "6": {
      code: "6",
      symbol: "PS",
      fullName: "Polystyrene",
      examples: "Disposable foam cups, food trays, rigid CD cases",
      recyclabilityNote: "Rarely recycled in standard municipal streams; avoid mixing contaminated foam with clean dry recyclables."
    },
    "7": {
      code: "7",
      symbol: "OTHER",
      fullName: "Other / Mixed Plastics (PC, ABS, Multi-layer, Bioplastics)",
      examples: "Multi-layer snack wrappers, polycarbonate bottles, composite plastics",
      recyclabilityNote: "Resin 7 covers mixed or multi-layer polymers that are usually not mechanically recyclable locally; check ULB RDF/dry-reject guidance."
    }
  };

  const NON_PLASTIC_CODES = [
    { regex: /\b(PAP)\s*[-:]?\s*(20|21|22)\b|\b(20|21|22)\s*[-:]?\s*(PAP)\b/i, code: "PAP 20/21/22", material: "Paper&Cardboard", label: "Paper / Cardboard Code" },
    { regex: /\b(ALU)\s*[-:]?\s*(41)\b|\b(41)\s*[-:]?\s*(ALU)\b/i, code: "ALU 41", material: "Metal", label: "Aluminium Code" },
    { regex: /\b(FE)\s*[-:]?\s*(40)\b|\b(40)\s*[-:]?\s*(FE)\b/i, code: "FE 40", material: "Metal", label: "Steel / Ferrous Metal Code" },
    { regex: /\b(GL)\s*[-:]?\s*(70|71|72)\b|\b(70|71|72)\s*[-:]?\s*(GL)\b/i, code: "GL 70/71/72", material: "Others", label: "Glass Packaging Code" }
  ];

  function resolveAssetUrl(relPath) {
    return new URL(relPath, SCRIPT_BASE).href;
  }

  async function getWorker() {
    if (workerPromise) return workerPromise;
    if (typeof window === "undefined" || !window.Tesseract) {
      throw new Error("Tesseract.js library is not loaded.");
    }
    workerPromise = (async function () {
      const worker = await window.Tesseract.createWorker("eng", 1, {
        workerPath: resolveAssetUrl("./vendor/tesseract/worker.min.js"),
        corePath: resolveAssetUrl("./vendor/tesseract/tesseract-core-simd.wasm.js"),
        langPath: resolveAssetUrl("./vendor/tesseract"),
        workerBlobURL: false,
        gzip: true
      });
      workerReady = true;
      return worker;
    })();
    return workerPromise;
  }

  /**
   * Preprocess an HTMLImageElement or HTMLCanvasElement for OCR:
   * 1. Optional normalized crop ROI {x, y, w, h}
   * 2. Resize / upscale small symbols so shortest side >= 384px (max 960px)
   * 3. Luminance grayscale conversion
   * 4. Percentile linear contrast stretch (2% - 98%)
   * 5. 3x3 unsharp sharpening kernel
   */
  function preprocessImage(imageEl, options) {
    const opts = options || {};
    const srcW = imageEl.naturalWidth || imageEl.videoWidth || imageEl.width;
    const srcH = imageEl.naturalHeight || imageEl.videoHeight || imageEl.height;
    if (!srcW || !srcH) {
      throw new Error("Image dimensions unavailable for preprocessing.");
    }

    const crop = opts.crop || { x: 0, y: 0, w: 1, h: 1 };
    const sx = Math.max(0, Math.round(crop.x * srcW));
    const sy = Math.max(0, Math.round(crop.y * srcH));
    const sw = Math.max(1, Math.min(srcW - sx, Math.round(crop.w * srcW)));
    const sh = Math.max(1, Math.min(srcH - sy, Math.round(crop.h * srcH)));

    const minDim = Math.min(sw, sh);
    const maxDim = Math.max(sw, sh);
    let scale = 1;
    if (minDim < 384) scale = 384 / minDim;
    if (maxDim * scale > 960) scale = 960 / maxDim;

    const dstW = Math.max(1, Math.round(sw * scale));
    const dstH = Math.max(1, Math.round(sh * scale));

    const canvas = document.createElement("canvas");
    canvas.width = dstW;
    canvas.height = dstH;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(imageEl, sx, sy, sw, sh, 0, 0, dstW, dstH);

    const imgData = ctx.getImageData(0, 0, dstW, dstH);
    const data = imgData.data;
    const count = dstW * dstH;
    const gray = new Uint8ClampedArray(count);
    const hist = new Uint32Array(256);

    for (let i = 0, p = 0; i < count; i++, p += 4) {
      const lum = Math.round(0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]);
      gray[i] = lum;
      hist[lum] += 1;
    }

    // 2% - 98% percentile contrast stretch
    const lowTarget = Math.floor(count * 0.02);
    const highTarget = Math.floor(count * 0.98);
    let acc = 0;
    let minVal = 0;
    let maxVal = 255;
    for (let v = 0; v < 256; v++) {
      acc += hist[v];
      if (acc >= lowTarget) { minVal = v; break; }
    }
    acc = 0;
    for (let v = 255; v >= 0; v--) {
      acc += hist[v];
      if (count - acc <= highTarget) { maxVal = v; break; }
    }
    const span = Math.max(12, maxVal - minVal);
    const stretched = new Uint8ClampedArray(count);
    for (let i = 0; i < count; i++) {
      const norm = ((gray[i] - minVal) * 255) / span;
      stretched[i] = norm < 0 ? 0 : norm > 255 ? 255 : Math.round(norm);
    }

    // 3x3 Sharpen kernel blended (60% sharpened, 40% stretched)
    const out = new Uint8ClampedArray(count);
    for (let y = 0; y < dstH; y++) {
      for (let x = 0; x < dstW; x++) {
        const idx = y * dstW + x;
        if (x === 0 || y === 0 || x === dstW - 1 || y === dstH - 1) {
          out[idx] = stretched[idx];
          continue;
        }
        const sharp =
          5 * stretched[idx] -
          stretched[idx - 1] -
          stretched[idx + 1] -
          stretched[idx - dstW] -
          stretched[idx + dstW];
        const blended = Math.round(0.6 * sharp + 0.4 * stretched[idx]);
        out[idx] = blended < 0 ? 0 : blended > 255 ? 255 : blended;
      }
    }

    for (let i = 0, p = 0; i < count; i++, p += 4) {
      const val = out[i];
      data[p] = val;
      data[p + 1] = val;
      data[p + 2] = val;
      data[p + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);

    return {
      canvas: canvas,
      dataUrl: canvas.toDataURL("image/png"),
      width: dstW,
      height: dstH,
      cropUsed: crop
    };
  }

  /**
   * Parse extracted OCR text into a Plastic Resin Identification Code (1–7)
   * or a non-plastic material recycling code (e.g. PAP 21, ALU 41).
   * Never fabricates a result when text is absent or ambiguous.
   */
  function parseResinCode(rawText, confidence) {
    const cleaned = String(rawText || "").replace(/\s+/g, " ").trim();
    if (!cleaned) {
      return {
        status: "unreadable",
        resinCode: null,
        resinInfo: null,
        nonPlastic: null,
        extractedText: "",
        confidence: 0,
        reason: "No readable text could be extracted by OCR."
      };
    }

    const upper = cleaned.toUpperCase();

    // Check non-plastic packaging codes first (e.g., PAP 21, ALU 41, FE 40, GL 70)
    for (let i = 0; i < NON_PLASTIC_CODES.length; i++) {
      const entry = NON_PLASTIC_CODES[i];
      if (entry.regex.test(upper)) {
        return {
          status: "non_plastic_code",
          resinCode: null,
          resinInfo: null,
          nonPlastic: entry,
          extractedText: cleaned,
          confidence: Number(confidence || 0),
          reason: "Detected non-plastic material recycling code (" + entry.code + ")."
        };
      }
    }

    // Explicit resin abbreviations (strongest signal)
    const keywordRules = [
      { code: "1", regex: /\b(PETE|PET)\b|0?1\s*PETE?/i },
      { code: "2", regex: /\b(HDPE|PE-HD|PEHD|PE\s+HD)\b|0?2\s*(HDPE|PEHD)/i },
      { code: "3", regex: /\b(PVC)\b|0?3\s*PVC/i },
      { code: "4", regex: /\b(LDPE|PE-LD|PELD|PE\s+LD)\b|0?4\s*(LDPE|PELD)/i },
      { code: "5", regex: /\b(PP)\b|0?5\s*PP/i },
      { code: "6", regex: /\b(PS)\b|0?6\s*PS/i },
      { code: "7", regex: /\b0?7\s*OTHER\b|\bOTHER\s*0?7\b|\b07\b/i }
    ];

    for (let i = 0; i < keywordRules.length; i++) {
      const rule = keywordRules[i];
      if (rule.regex.test(upper)) {
        const info = RESIN_CATALOG[rule.code];
        return {
          status: "detected",
          resinCode: info.code,
          resinInfo: info,
          nonPlastic: null,
          extractedText: cleaned,
          confidence: Number(confidence || 0),
          reason: "Matched resin identifier " + info.symbol + " (Code " + info.code + ")."
        };
      }
    }

    // Standalone 2-digit RIC codes ("01".."07") when confidence >= 35
    const tokens = upper.replace(/[^A-Z0-9\s]/g, " ").trim().split(/\s+/).filter(Boolean);
    const conf = Number(confidence || 0);
    const twoDigitMatch = tokens.find(function (t) { return /^0[1-7]$/.test(t); });
    if (twoDigitMatch && conf >= 35) {
      const code = String(Number(twoDigitMatch));
      const info = RESIN_CATALOG[code];
      return {
        status: "detected",
        resinCode: info.code,
        resinInfo: info,
        nonPlastic: null,
        extractedText: cleaned,
        confidence: conf,
        reason: "Matched numeric resin code " + twoDigitMatch + " (" + info.symbol + ")."
      };
    }

    // Isolated single digit ("1".."7") only when no noisy extra tokens exist and confidence >= 65
    if (tokens.length === 1 && /^[1-7]$/.test(tokens[0]) && conf >= 65) {
      const info = RESIN_CATALOG[tokens[0]];
      return {
        status: "detected",
        resinCode: info.code,
        resinInfo: info,
        nonPlastic: null,
        extractedText: cleaned,
        confidence: conf,
        reason: "Matched isolated symbol digit " + tokens[0] + " (" + info.symbol + ")."
      };
    }

    // Check "OTHER" alone only if text is short (avoid matching random sentence containing "other")
    if (tokens.length <= 3 && tokens.indexOf("OTHER") !== -1) {
      const info = RESIN_CATALOG["7"];
      return {
        status: "detected",
        resinCode: "7",
        resinInfo: info,
        nonPlastic: null,
        extractedText: cleaned,
        confidence: Number(confidence || 0),
        reason: "Matched OTHER plastic resin label (Code 7)."
      };
    }

    return {
      status: "uncertain_text",
      resinCode: null,
      resinInfo: null,
      nonPlastic: null,
      extractedText: cleaned,
      confidence: Number(confidence || 0),
      reason: "Extracted text did not match a verified plastic resin code (1–7)."
    };
  }

  async function runOcrPass(worker, canvas, psm) {
    await worker.setParameters({
      tessedit_pageseg_mode: String(psm),
      tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-/ "
    });
    const res = await worker.recognize(canvas);
    const data = res && res.data ? res.data : {};
    return {
      text: (data.text || "").trim(),
      confidence: typeof data.confidence === "number" ? data.confidence : 0
    };
  }

  async function analyzeImage(imageEl, options) {
    const opts = options || {};
    const worker = await getWorker();

    // Pass 1: Full image (or user-provided crop) preprocessed
    const pass1Prep = preprocessImage(imageEl, { crop: opts.crop || { x: 0, y: 0, w: 1, h: 1 } });
    const pass1Raw = await runOcrPass(worker, pass1Prep.canvas, 11);
    let parsed = parseResinCode(pass1Raw.text, pass1Raw.confidence);
    let usedPrep = pass1Prep;

    // Pass 2 & 3: If full image didn't yield a verified code and no custom crop was supplied,
    // try center ROI (inside symbol) and lower label band (text beneath triangle)
    if (parsed.status !== "detected" && parsed.status !== "non_plastic_code" && !opts.crop) {
      const extraRegions = [
        { crop: { x: 0.18, y: 0.18, w: 0.64, h: 0.64 }, psm: 6 },
        { crop: { x: 0.10, y: 0.62, w: 0.80, h: 0.35 }, psm: 7 }
      ];
      for (let r = 0; r < extraRegions.length; r++) {
        const region = extraRegions[r];
        const prepR = preprocessImage(imageEl, { crop: region.crop });
        const rawR = await runOcrPass(worker, prepR.canvas, region.psm);
        const parsedR = parseResinCode(rawR.text, rawR.confidence);
        if (parsedR.status === "detected" || parsedR.status === "non_plastic_code") {
          parsed = parsedR;
          usedPrep = prepR;
          break;
        }
        if (parsed.status === "unreadable" && parsedR.status === "uncertain_text") {
          parsed = parsedR;
          usedPrep = prepR;
        }
      }
    }

    return Object.assign({}, parsed, {
      preprocessedDataUrl: usedPrep.dataUrl,
      preprocessedSize: usedPrep.width + "×" + usedPrep.height
    });
  }

  /**
   * Reconcile System A (Teachable Machine visual category) and System B (OCR Symbol Reader).
   * Explicitly surfaces conflicts instead of silently overriding either system.
   */
  function reconcileSystems(tmCategory, tmConfidence, ocrResult) {
    if (!ocrResult) {
      return {
        state: "ocr_pending",
        hasConflict: false,
        headline: "OCR Reader did not run",
        detail: "Visual AI ran without OCR verification."
      };
    }

    if (ocrResult.status === "detected") {
      if (tmCategory === "Plastic") {
        return {
          state: "agreed",
          hasConflict: false,
          headline: "Systems Agree · Plastic Confirmed (" + ocrResult.resinInfo.symbol + ")",
          detail:
            "System A classified Plastic (" + (tmConfidence * 100).toFixed(1) + "%) and System B extracted Resin Code " +
            ocrResult.resinCode + " (" + ocrResult.resinInfo.symbol + "). Note: Resin code alone does not guarantee local recyclability."
        };
      }
      return {
        state: "conflict",
        hasConflict: true,
        headline: "Conflict Detected · Visual AI vs OCR Symbol Reader",
        detail:
          "System A (Teachable Machine) predicted \"" + tmCategory + "\" (" + (tmConfidence * 100).toFixed(1) +
          "%), but System B (OCR) read Plastic Resin Code " + ocrResult.resinCode + " (" + ocrResult.resinInfo.symbol +
          ", " + ocrResult.confidence.toFixed(0) + "% OCR confidence). Inspect the item and choose the correct category manually."
      };
    }

    if (ocrResult.status === "non_plastic_code") {
      const expectedCat = ocrResult.nonPlastic.material;
      if (tmCategory === expectedCat) {
        return {
          state: "agreed",
          hasConflict: false,
          headline: "Systems Agree · " + ocrResult.nonPlastic.code + " Confirmed",
          detail: "Both System A (" + tmCategory + ") and System B (" + ocrResult.nonPlastic.label + ") agree on the material."
        };
      }
      return {
        state: "conflict",
        hasConflict: true,
        headline: "Conflict Detected · Visual AI vs Material Code",
        detail:
          "System A predicted \"" + tmCategory + "\" (" + (tmConfidence * 100).toFixed(1) +
          "%), whereas System B read \"" + ocrResult.nonPlastic.code + "\" (" + ocrResult.nonPlastic.label + "). Verify before disposing."
      };
    }

    if (ocrResult.status === "uncertain_text") {
      return {
        state: "unconfirmed",
        hasConflict: false,
        headline: "OCR Extracted Text — No Verified Resin Code",
        detail:
          "OCR read \"" + ocrResult.extractedText + "\", which does not confirm a plastic resin code (1–7). Relying on System A cautiously; verify any printed symbol manually."
      };
    }

    return {
      state: "unreadable",
      hasConflict: false,
      headline: "No Readable Symbol Detected by OCR",
      detail:
        "System B could not read a printed resin code (the item may lack a resin stamp, carry an embossed same-colour mark, or be blurry/poorly lit)."
    };
  }

  return {
    RESIN_CATALOG: RESIN_CATALOG,
    isReady: function () { return workerReady; },
    preprocessImage: preprocessImage,
    parseResinCode: parseResinCode,
    analyzeImage: analyzeImage,
    reconcileSystems: reconcileSystems
  };
})();
