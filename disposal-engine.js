"use strict";

/**
 * WasteWise Intelligent Disposal Engine
 * Aligned with India's Solid Waste Management (SWM) Rules, 2026 (effective April 1, 2026):
 * Mandatory Four-Stream Segregation at Source:
 *   1. Green Bin  — Wet / Biodegradable Waste
 *   2. Blue Bin   — Dry / Recyclable Waste
 *   3. Red Bin    — Sanitary & Domestic Hygiene Waste
 *   4. Black Bin  — Special Care (Domestic Hazardous & E-Waste)
 */

window.WasteWiseEngine = (function () {
  const MODEL_CLASSES = [
    "Wet/Organic",
    "Paper&Cardboard",
    "Plastic",
    "Metal",
    "E-Waste & Hazardous",
    "Empty",
    "Others"
  ];

  const STREAMS = {
    green: {
      id: "green",
      tone: "green",
      bin: {
        en: "Green Bin · Wet / Organic Waste",
        hi: "हरा डस्टबिन · गीला / जैविक कचरा",
        as: "সেউজীয়া ডাষ্টবিন · তিতা / পচনশীল আৱৰ্জনা"
      },
      shortBin: {
        en: "Green Bin (Wet)",
        hi: "हरा डस्टबिन (गीला)",
        as: "সেউজীয়া ডাষ্টবিন (তিতা)"
      },
      ruleTag: "SWM Rules 2026 · Stream 01"
    },
    blue: {
      id: "blue",
      tone: "blue",
      bin: {
        en: "Blue Bin · Dry / Recyclable Waste",
        hi: "नीला डस्टबिन · सूखा / पुनर्चक्रण योग्य कचरा",
        as: "নীলা ডাষ্টবিন · শুকান / পুনৰ ব্যৱহাৰযোগ্য আৱৰ্জনা"
      },
      shortBin: {
        en: "Blue Bin (Dry)",
        hi: "नीला डस्टबिन (सूखा)",
        as: "নীলা ডাষ্টবিন (শুকান)"
      },
      ruleTag: "SWM Rules 2026 · Stream 02"
    },
    red: {
      id: "red",
      tone: "red",
      bin: {
        en: "Red Bin · Sanitary Waste",
        hi: "लाल डस्टबिन · सैनिटरी कचरा",
        as: "ৰঙা ডাষ্টবিন · চেনিটেৰী আৱৰ্জনা"
      },
      shortBin: {
        en: "Red Bin (Sanitary)",
        hi: "लाल डस्टबिन (सैनिटरी)",
        as: "ৰঙা ডাষ্টবিন (চেনিটেৰী)"
      },
      ruleTag: "SWM Rules 2026 · Stream 03"
    },
    black: {
      id: "black",
      tone: "dark",
      bin: {
        en: "Black / Special Care Bin · Hazardous & E-Waste",
        hi: "काला / विशेष देखभाल डस्टबिन · खतरनाक और ई-कचरा",
        as: "ক'লা / বিশেষ ডাষ্টবিন · বিপজ্জনক আৰু ই-আৱৰ্জনা"
      },
      shortBin: {
        en: "Black / Special Care Bin",
        hi: "काला / विशेष डस्टबिन",
        as: "ক'লা / বিশেষ ডাষ্টবিন"
      },
      ruleTag: "SWM Rules 2026 · Stream 04"
    },
    empty: {
      id: "empty",
      tone: "muted",
      bin: {
        en: "No Waste Detected · Empty Frame",
        hi: "कोई कचरा नहीं मिला · खाली फ्रेम",
        as: "কোনো আৱৰ্জনা পোৱা নগ'ল · খালী ফ্ৰেম"
      },
      shortBin: {
        en: "Empty Frame",
        hi: "खाली फ्रेम",
        as: "খালী ফ্ৰেম"
      },
      ruleTag: "Scanner Ready"
    }
  };

  const CONDITION_LABELS = {
    soiled: {
      en: "Food-soiled / Greasy",
      hi: "भोजन से गंदा / चिकना",
      as: "খাদ্য বা তেলেৰে লেতেৰা"
    },
    multiLayer: {
      en: "Multi-layer / Foil wrapper",
      hi: "मल्टी-लेयर / पन्नी रैपर",
      as: "বহু-স্তৰীয় / পেকেট ৰেপাৰ"
    },
    sharp: {
      en: "Sharp / Broken edges",
      hi: "नुकीला / टूटा हुआ",
      as: "চোকা / ভগা অংশ"
    },
    hazardousMix: {
      en: "Contains chemicals / battery / liquid",
      hi: "रसायन / बैटरी / तरल पदार्थ युक्त",
      as: "ৰাসায়নিক / বেটাৰী / জুলীয়া পদাৰ্থ আছে"
    },
    sanitary: {
      en: "Sanitary / Hygiene / Used tissue",
      hi: "सैनिटरी / उपयोग किया टिश्यू",
      as: "চেনিটেৰী / ব্যৱহৃত টিছু"
    }
  };

  const OTHER_SUBTYPES = {
    sanitary: {
      en: "Sanitary & Hygiene",
      hi: "सैनिटरी और स्वच्छता",
      as: "চেনিটেৰী আৰু স্বাস্থ্যজনিত"
    },
    glass: {
      en: "Glass Bottle / Jar",
      hi: "कांच की बोतल / जार",
      as: "কাঁচৰ বটল / জাৰ"
    },
    textiles: {
      en: "Textiles / Footwear",
      hi: "कपड़े / जूते",
      as: "কাপোৰ / জোতা"
    },
    inert: {
      en: "Mixed / Construction / Inert",
      hi: "मिश्रित / निर्माण मलबे",
      as: "মিশ্ৰিত / নিৰ্মাণৰ আৱৰ্জনা"
    }
  };

  const RELEVANT_CONDITIONS = {
    "Wet/Organic": ["hazardousMix"],
    "Paper&Cardboard": ["soiled", "sanitary"],
    "Plastic": ["soiled", "multiLayer", "hazardousMix"],
    "Metal": ["sharp", "hazardousMix"],
    "E-Waste & Hazardous": ["sharp", "hazardousMix"],
    "Empty": [],
    "Others": ["sharp", "hazardousMix"]
  };

  function canonicalCategory(label) {
    const raw = String(label || "").trim().toLowerCase();
    if (!raw) return "Others";
    const exact = MODEL_CLASSES.find(function (c) {
      return c.toLowerCase() === raw;
    });
    if (exact) return exact;
    if (raw.includes("wet") || raw.includes("organic") || raw.includes("food")) return "Wet/Organic";
    if (raw.includes("paper") || raw.includes("cardboard")) return "Paper&Cardboard";
    if (raw.includes("plastic")) return "Plastic";
    if (raw.includes("metal")) return "Metal";
    if (raw.includes("e-waste") || raw.includes("ewaste") || raw.includes("hazard")) return "E-Waste & Hazardous";
    if (raw.includes("empty")) return "Empty";
    return "Others";
  }

  function evaluateDisposal(category, options) {
    const cat = canonicalCategory(category);
    const opts = options || {};
    const cond = opts.conditions || {};
    const subType = opts.subType || "sanitary";
    const confidence = typeof opts.confidence === "number" ? opts.confidence : 1;

    // Default decision per class
    let streamId = "blue";
    let co2Grams = 18;
    let routeTitle = { en: cat, hi: cat, as: cat };
    let summary = { en: "", hi: "", as: "" };
    let steps = { en: [], hi: [], as: [] };
    let warning = null;

    if (cat === "Empty") {
      streamId = "empty";
      co2Grams = 0;
      routeTitle = {
        en: "Empty Frame — Place an Item",
        hi: "खाली फ्रेम — कोई वस्तु रखें",
        as: "খালী ফ্ৰেম — কোনো বস্তু ৰাখক"
      };
      summary = {
        en: "No waste item is visible in the frame. Place a single waste item in clear light to receive India SWM 2026 disposal guidance.",
        hi: "फ्रेम में कोई कचरा नहीं दिख रहा है। भारत के एसडब्ल्यूएम 2026 नियमों के अनुसार मार्गदर्शन पाने के लिए स्पष्ट रोशनी में एक वस्तु रखें।",
        as: "ফ্ৰেমত কোনো আৱৰ্জনা দেখা পোৱা নাই। ভাৰতৰ এছডব্লিউএম ২০২৬ নিয়ম অনুসৰি নিৰ্দেশনা পাবলৈ স্পষ্ট পোহৰত এটা বস্তু ৰাখক।"
      };
      steps = {
        en: [
          "Place one waste item against a plain background.",
          "Ensure good lighting and hold steady for a clear scan.",
          "Select a quick test specimen below if you want to preview the 4-bin guidance."
        ],
        hi: [
          "साफ पृष्ठभूमि पर एक कचरा वस्तु रखें।",
          "सही स्कैन के लिए अच्छी रोशनी रखें और कैमरा स्थिर रखें।",
          "4-डस्टबिन मार्गदर्शन देखने के लिए नीचे दिए गए नमूने चुनें।"
        ],
        as: [
          "সাধাৰণ পটভূমিত এটা আৱৰ্জনা বস্তু ৰাখক।",
          "ভাল স্কেনৰ বাবে পৰ্যাপ্ত পোহৰ ৰাখক।",
          "৪-ডাষ্টবিন নিৰ্দেশনা চাবলৈ তলৰ নমুনা বাছনি কৰক।"
        ]
      };
    } else if (cat === "Wet/Organic") {
      if (cond.hazardousMix) {
        streamId = "black";
        co2Grams = 10;
        routeTitle = {
          en: "Contaminated Organic (Special Care)",
          hi: "रासायनिक रूप से दूषित जैविक कचरा",
          as: "ৰাসায়নিকভাৱে দূষিত জৈৱিক আৱৰ্জনা"
        };
        summary = {
          en: "Organic waste mixed with chemicals, pesticides, or medical liquids cannot be composted. Route to the Black / Special Care Bin.",
          hi: "रसायन या कीटनाशक मिले जैविक कचरे की खाद नहीं बनाई जा सकती। इसे काले / विशेष देखभाल डस्टबिन में डालें।",
          as: "ৰাসায়নিক বা কীটনাশক মিহলি জৈৱিক আৱৰ্জনাৰ পৰা পচন সাৰ বনাব নোৱাৰি। ইয়াক ক'লা / বিশেষ ডাষ্টবিনত পেলাওক।"
        };
        steps = {
          en: [
            "Do not put chemically contaminated food or garden waste into home compost.",
            "Seal in a leak-proof bag and place in the Black / Special Care Bin.",
            "Inform your municipal collector during handover."
          ],
          hi: [
            "रसायन मिले कचरे को घर के कम्पोस्ट में न डालें।",
            "रिसाव-रोधी थैली में बंद करके काले / विशेष डस्टबिन में रखें।",
            "सफाईकर्मी को सौंपते समय इसकी जानकारी दें।"
          ],
          as: [
            "ৰাসায়নিক মিহলি আৱৰ্জনা ঘৰুৱা কম্পোষ্টত নিদিব।",
            "লিক-প্ৰুফ বেগত ভৰাই ক'লা / বিশেষ ডাষ্টবিনত ৰাখক।",
            "পৌৰসভাৰ সংগ্ৰহকাৰীক অৱগত কৰক।"
          ]
        };
      } else {
        streamId = "green";
        co2Grams = 28;
        routeTitle = {
          en: "Wet / Biodegradable Waste",
          hi: "गीला / जैविक कचरा",
          as: "তিতা / পচনশীল আৱৰ্জনা"
        };
        summary = {
          en: "Under India's SWM Rules 2026, kitchen scraps, food leftovers, and garden trimmings must go into the Green Bin for composting or bio-methanation.",
          hi: "भारत के एसडब्ल्यूएम नियम 2026 के अनुसार, रसोई का कचरा, बचा हुआ भोजन और बगीचे की पत्तियाँ खाद बनाने के लिए हरे डस्टबिन में डालें।",
          as: "ভাৰতৰ এছডব্লিউএম নিয়ম ২০২৬ অনুসৰি, পাকঘৰৰ আৱৰ্জনা, ৰৈ যোৱা খাদ্য আৰু বাগিচাৰ পাত আদি পচন সাৰ বা বায়'-গেছৰ বাবে সেউজীয়া ডাষ্টবিনত পেলাওক।"
        };
        steps = {
          en: [
            "Drain excess liquid before placing food waste in the Green Bin.",
            "Remove any plastic bags, rubber bands, or foil wrappers first.",
            "Compost on-site if possible, or hand over daily to the Green Wet Waste collection."
          ],
          hi: [
            "हरे डस्टबिन में डालने से पहले अतिरिक्त तरल या पानी निकाल दें।",
            "प्लास्टिक की थैली, रबर बैंड या फॉयल पहले अलग कर लें।",
            "संभव हो तो घर पर खाद बनाएं, या प्रतिदिन गीले कचरे की गाड़ी को दें।"
          ],
          as: [
            "সেউজীয়া ডাষ্টবিনত পেলোৱাৰ আগতে অতিৰিক্ত পানী বা জুলীয়া অংশ আঁতৰাওক।",
            "প্লাষ্টিকৰ বেগ, ৰবৰ বেণ্ড বা ফয়েল আগতে পৃথক কৰক।",
            "সম্ভৱ হ'লে ঘৰতে কম্পোষ্ট কৰক, নতুবা দৈনিক তিতা আৱৰ্জনা সংগ্ৰহকাৰীক দিয়ক।"
          ]
        };
      }
    } else if (cat === "Paper&Cardboard") {
      if (cond.sanitary) {
        streamId = "red";
        co2Grams = 5;
        routeTitle = {
          en: "Used Tissue / Hygiene Paper (Red Bin)",
          hi: "उपयोग किया टिश्यू / स्वच्छता कागज (लाल डस्टबिन)",
          as: "ব্যৱহৃত টিছু / স্বাস্থ্যজনিত কাগজ (ৰঙা ডাষ্টবিন)"
        };
        summary = {
          en: "Used facial tissues, soiled paper napkins, or medical paper are non-recyclable hygiene waste. Place in the Red Bin under SWM Rules 2026.",
          hi: "उपयोग किए गए टिश्यू या सैनिटरी पेपर पुनर्चक्रण योग्य नहीं हैं। इन्हें एसडब्ल्यूएम 2026 के तहत लाल डस्टबिन में डालें।",
          as: "ব্যৱহৃত টিছু বা স্বাস্থ্যজনিত কাগজ পুনৰ ব্যৱহাৰ কৰিব নোৱাৰি। এছডব্লিউএম ২০২৬ অনুসৰি ইয়াক ৰঙা ডাষ্টবিনত পেলাওক।"
        };
        steps = {
          en: [
            "Never mix used tissues or hygiene paper with dry recyclable paper.",
            "Wrap securely in a small paper pouch or bag.",
            "Place in the Red Bin for safe sanitary disposal."
          ],
          hi: [
            "इस्तेमाल किए गए टिश्यू को सूखे पुनर्चक्रण कागज में न मिलाएं।",
            "कागज के पैकेट या थैली में सुरक्षित लपेटें।",
            "सुरक्षित निपटान के लिए लाल डस्टबिन में डालें।"
          ],
          as: [
            "ব্যৱহৃত টিছু শুকান পুনৰ ব্যৱহাৰযোগ্য কাগজৰ সৈতে নিমিহলাব।",
            "সৰু কাগজৰ মোনা বা বেগত সুৰক্ষিতভাৱে মেৰিয়াই লওক।",
            "সুৰক্ষিত নিষ্কাশনৰ বাবে ৰঙা ডাষ্টবিনত পেলাওক।"
          ]
        };
      } else if (cond.soiled) {
        streamId = "green";
        co2Grams = 14;
        routeTitle = {
          en: "Food-Soiled Paper / Cardboard (Green Bin)",
          hi: "तेल या भोजन से सना कागज / गत्ता (हरा डस्टबिन)",
          as: "খাদ্য বা তেলেৰে লেতেৰা কাগজ / কাৰ্ডব'ৰ্ড (সেউজীয়া ডাষ্টবিন)"
        };
        summary = {
          en: "Greasy pizza boxes and food-stained paper spoil dry recycling batches. Tear off clean parts for the Blue Bin and put food-soiled paper in the Green Bin.",
          hi: "तेल या भोजन से सना कागज सूखे कचरे को खराब करता है। साफ हिस्सा नीले डस्टबिन में और गंदा हिस्सा हरे डस्टबिन में डालें।",
          as: "তেল বা খাদ্য লগা কাগজে শুকান পুনৰ ব্যৱহাৰযোগ্য আৱৰ্জনা নষ্ট কৰে। পৰিষ্কাৰ অংশ নীলাত আৰু লেতেৰা অংশ সেউজীয়া ডাষ্টবিনত পেলাওক।"
        };
        steps = {
          en: [
            "Separate any clean, dry cardboard lid for the Blue Bin.",
            "Shred or tear the greasy, food-soiled paper into smaller pieces.",
            "Place in the Green Bin for composting (if uncoated paper)."
          ],
          hi: [
            "साफ और सूखे गत्ते का हिस्सा नीले डस्टबिन के लिए अलग करें।",
            "तेल लगे हिस्से को छोटे टुकड़ों में फाड़ लें।",
            "बिना प्लास्टिक कोटिंग वाले गीले कागज को हरे डस्टबिन में डालें।"
          ],
          as: [
            "পৰিষ্কাৰ শুকান কাৰ্ডব'ৰ্ডৰ অংশ নীলা ডাষ্টবিনৰ বাবে পৃথক কৰক।",
            "তেল লগা অংশ সৰু টুকুৰাকৈ ফালি লওক।",
            "প্লাষ্টিকৰ আৱৰণ নথকা লেতেৰা কাগজ সেউজীয়া ডাষ্টবিনত পেলাওক।"
          ]
        };
      } else {
        streamId = "blue";
        co2Grams = 22;
        routeTitle = {
          en: "Clean Paper & Cardboard",
          hi: "साफ कागज और गत्ता",
          as: "পৰিষ্কাৰ কাগজ আৰু কাৰ্ডব'ৰ্ড"
        };
        summary = {
          en: "Clean, dry newspapers, notebooks, and corrugated cardboard belong in the Blue Bin for paper recycling under India's SWM Rules 2026.",
          hi: "साफ और सूखा कागज, अखबार और गत्ता भारत के एसडब्ल्यूएम 2026 नियमों के तहत नीले डस्टबिन में डालें।",
          as: "পৰিষ্কাৰ শুকান বাতৰি কাকত, বহী আৰু কাৰ্ডব'ৰ্ড ভাৰতৰ এছডব্লিউএম ২০২৬ নিয়ম অনুসৰি নীলা ডাষ্টবিনত পেলাওক।"
        };
        steps = {
          en: [
            "Flatten cardboard boxes to save space in the Blue Bin.",
            "Keep paper completely dry and free from food or oil stains.",
            "Remove plastic tape, bubble wrap, or metal spirals where practical."
          ],
          hi: [
            "जगह बचाने के लिए गत्ते के डिब्बों को चपटा कर लें।",
            "कागज को पूरी तरह सूखा और तेल/भोजन से मुक्त रखें।",
            "प्लास्टिक टेप या धातु की स्पायरल पिन अलग कर लें।"
          ],
          as: [
            "ঠাই বচাবলৈ কাৰ্ডব'ৰ্ডৰ বাকচবোৰ চেপেটা কৰি লওক।",
            "কাগজ সম্পূৰ্ণ শুকান আৰু খাদ্য বা তেলৰ পৰা মুক্ত ৰাখক।",
            "সম্ভৱ হ'লে প্লাষ্টিক টেপ বা ধাতুৰ পিন আঁতৰাওক।"
          ]
        };
      }
    } else if (cat === "Plastic") {
      if (cond.hazardousMix) {
        streamId = "black";
        co2Grams = 12;
        routeTitle = {
          en: "Chemical / Pesticide Plastic Container (Special Care)",
          hi: "रसायन / कीटनाशक प्लास्टिक कंटेनर (विशेष देखभाल)",
          as: "ৰাসায়নিক / কীটনাশক প্লাষ্টিকৰ বটল (বিশেষ ডাষ্টবিন)"
        };
        summary = {
          en: "Plastic containers that held pesticides, acids, engine oil, or toxic cleaners are domestic hazardous waste. Route to the Black / Special Care Bin.",
          hi: "कीटनाशक, एसिड या जहरीले रसायन वाले प्लास्टिक के डिब्बे खतरनाक कचरा हैं। इन्हें काले / विशेष देखभाल डस्टबिन में डालें।",
          as: "কীটনাশক, এচিড বা বিষাক্ত ৰাসায়নিক পদাৰ্থ থকা প্লাষ্টিকৰ বটল বিপজ্জনক আৱৰ্জনা। ইয়াক ক'লা / বিশেষ ডাষ্টবিনত পেলাওক।"
        };
        steps = {
          en: [
            "Keep the cap tightly closed; do not rinse toxic chemicals into household drains.",
            "Never mix chemical bottles with ordinary Blue Bin plastic recycling.",
            "Hand over to the Black / Special Care Bin or ULB hazardous drop-off."
          ],
          hi: [
            "ढक्कन कसकर बंद रखें; जहरीले रसायन नाली में न बहाएं।",
            "इन बोतलों को सामान्य नीले डस्टबिन के प्लास्टिक में न मिलाएं।",
            "काले / विशेष देखभाल डस्टबिन या नगर निकाय केंद्र में दें।"
          ],
          as: [
            "ঢাকনিখন টানকৈ বন্ধ ৰাখক; বিষাক্ত ৰাসায়নিক নলাত নেপেলাব।",
            "সাধাৰণ নীলা ডাষ্টবিনৰ প্লাষ্টিকৰ সৈতে নিমিহলাব।",
            "ক'লা / বিশেষ ডাষ্টবিন বা পৌৰসভাৰ কেন্দ্ৰত জমা দিয়ক।"
          ]
        };
      } else if (cond.multiLayer) {
        streamId = "blue";
        co2Grams = 10;
        routeTitle = {
          en: "Multi-Layer Plastic / Wrapper (Dry RDF Route)",
          hi: "मल्टी-लेयर प्लास्टिक / रैपर (सूखा आरडीएफ मार्ग)",
          as: "বহু-স্তৰীয় প্লাষ্টিক / ৰেপাৰ (শুকান আৰডিএফ পথ)"
        };
        summary = {
          en: "Chips packets and foil-lined wrappers are Multi-Layer Plastic (MLP). Keep them clean and dry in the Blue Bin so ULBs can channel them to Refuse-Derived Fuel (RDF) or cement kilns under SWM 2026.",
          hi: "चिप्स के पैकेट और पन्नी रैपर मल्टी-लेयर प्लास्टिक (MLP) हैं। इन्हें साफ और सूखा रखकर नीले डस्टबिन में डालें ताकि इनका ऊर्जा/सीमेंट संयंत्रों में उपयोग हो सके।",
          as: "চিপছৰ পেকেট আৰু ফয়েল ৰেপাৰবোৰ বহু-স্তৰীয় প্লাষ্টিক। এইবোৰ পৰিষ্কাৰ আৰু শুকানকৈ নীলা ডাষ্টবিনত পেলাওক যাতে শক্তি বা চিমেণ্ট কাৰখানাত ব্যৱহাৰ কৰিব পাৰি।"
        };
        steps = {
          en: [
            "Shake out crumbs and wipe dry so it does not attract pests.",
            "Keep in the Blue Bin (Dry Waste) — never burn wrappers in the open.",
            "Avoid single-use plastic bags and switch to reusable cloth bags."
          ],
          hi: [
            "अंदर के टुकड़े झाड़ दें और पैकेट को सूखा रखें।",
            "नीले डस्टबिन (सूखा कचरा) में डालें — खुले में कभी न जलाएं।",
            "सिंगल-यूज प्लास्टिक से बचें और कपड़े के थैले का उपयोग करें।"
          ],
          as: [
            "ভিতৰৰ খাদ্যৰ গুড়ি জাৰি পেলাওক আৰু পেকেট শুকান ৰাখক।",
            "নীলা ডাষ্টবিনত পেলাওক — মুকলিত কেতিয়াও নুজ্বলাব।",
            "একক-ব্যৱহাৰযোগ্য প্লাষ্টিক এৰি কাপোৰৰ মোনা ব্যৱহাৰ কৰক।"
          ]
        };
      } else {
        streamId = "blue";
        co2Grams = 20;
        routeTitle = {
          en: "Dry Recyclable Plastic",
          hi: "सूखा पुनर्चक्रण योग्य प्लास्टिक",
          as: "শুকান পুনৰ ব্যৱহাৰযোগ্য প্লাষ্টিক"
        };
        summary = {
          en: cond.soiled
            ? "Food-stained plastic containers must be emptied and rinsed first, then placed dry in the Blue Bin under SWM Rules 2026."
            : "Clean PET bottles, HDPE containers, and rigid plastics belong in the Blue Bin for recycling under India's SWM Rules 2026.",
          hi: cond.soiled
            ? "भोजन लगे प्लास्टिक डिब्बों को पहले धोकर सुखा लें, फिर एसडब्ल्यूएम 2026 के तहत नीले डस्टबिन में डालें।"
            : "साफ पीईटी बोतलें और सख्त प्लास्टिक भारत के एसडब्ल्यूएम 2026 नियमों के तहत नीले डस्टबिन में डालें।",
          as: cond.soiled
            ? "খাদ্য লগা প্লাষ্টিকৰ পাত্ৰ আগতে ধুই শুকুৱাই লওক, তাৰ পিছত এছডব্লিউএম ২০২৬ অনুসৰি নীলা ডাষ্টবিনত পেলাওক।"
            : "পৰিষ্কাৰ প্লাষ্টিকৰ বটল আৰু টান প্লাষ্টিক ভাৰতৰ এছডব্লিউএম ২০২৬ নিয়ম অনুসৰি নীলা ডাষ্টবিনত পেলাওক।"
        };
        steps = {
          en: [
            "Empty liquids and give the container a quick rinse if food-soiled.",
            "Let it dry and crush bottles to save space; keep caps on.",
            "Place in the Blue Bin (Dry Waste) — keep out of wet waste."
          ],
          hi: [
            "तरल पदार्थ खाली करें और भोजन लगा हो तो हल्का धो लें।",
            "सुखाकर बोतल को दबा दें और ढक्कन लगा रहने दें।",
            "नीले डस्टबिन (सूखा कचरा) में डालें — गीले कचरे से अलग रखें।"
          ],
          as: [
            "পানী বা জুলীয়া পদাৰ্থ খালী কৰক আৰু খাদ্য লাগি থাকিলে ধুই লওক।",
            "শুকুৱাই বটলটো চেপেটা কৰক আৰু ঢাকনিখন লগাই ৰাখক।",
            "নীলা ডাষ্টবিনত পেলাওক — তিতা আৱৰ্জনাৰ পৰা আঁতৰত ৰাখক।"
          ]
        };
      }
    } else if (cat === "Metal") {
      if (cond.hazardousMix) {
        streamId = "black";
        co2Grams = 15;
        routeTitle = {
          en: "Pressurised / Chemical Metal Can (Special Care)",
          hi: "दबावयुक्त / रासायनिक धातु का डिब्बा (विशेष देखभाल)",
          as: "ৰাসায়নিক বা স্প্ৰে ধাতুৰ টেমা (বিশেষ ডাষ্টবিন)"
        };
        summary = {
          en: "Aerosol sprays, paint tins, and chemical cans are hazardous under SWM Rules 2026. Route to the Black / Special Care Bin; never puncture or crush.",
          hi: "एरोसोल स्प्रे, पेंट के डिब्बे और रासायनिक टिन खतरनाक हैं। इन्हें काले / विशेष देखभाल डस्टबिन में डालें; इन्हें कभी छेदें या दबाएं नहीं।",
          as: "স্প্ৰে কেন, ৰঙৰ টেমা আৰু ৰাসায়নিক ধাতুৰ টেমা বিপজ্জনক। ইয়াক ক'লা / বিশেষ ডাষ্টবিনত পেলাওক; কেতিয়াও ফুটা বা চেপেটা নকৰিব।"
        };
        steps = {
          en: [
            "Do not puncture, burn, or crush pressurised aerosol cans.",
            "Keep lids tightly sealed to prevent paint or chemical leaks.",
            "Place in the Black / Special Care Bin for authorised handling."
          ],
          hi: [
            "दबावयुक्त स्प्रे डिब्बों को न तो छेदें, न जलाएं और न ही दबाएं।",
            "रिसाव रोकने के लिए ढक्कन कसकर बंद रखें।",
            "अधिकृत निपटान के लिए काले / विशेष डस्टबिन में रखें।"
          ],
          as: [
            "স্প্ৰে কেন ফুটা নকৰিব, নুজ্বলাব বা চেপেটা নকৰিব।",
            "লিক নোহোৱাকৈ ঢাকনি টানকৈ বন্ধ ৰাখক।",
            "সুৰক্ষিত নিষ্কাশনৰ বাবে ক'লা / বিশেষ ডাষ্টবিনত ৰাখক।"
          ]
        };
      } else {
        streamId = "blue";
        co2Grams = 35;
        routeTitle = {
          en: cond.sharp ? "Sharp Metal / Open Tin (Wrap & Blue Bin)" : "Clean Metal Packaging",
          hi: cond.sharp ? "नुकीला धातु / खुला टिन (लपेटकर नीले डस्टबिन में)" : "साफ धातु की पैकेजिंग",
          as: cond.sharp ? "চোকা ধাতু / খোলা টিন (মেৰিয়াই নীলা ডাষ্টবিনত)" : "পৰিষ্কাৰ ধাতুৰ পেকেজিং"
        };
        summary = {
          en: "Aluminium beverage cans, clean tin cans, and foil trays are high-value recyclables. Place in the Blue Bin under SWM Rules 2026.",
          hi: "एल्युमिनियम कैन और साफ टिन के डिब्बे उच्च मूल्य वाले पुनर्चक्रण योग्य कचरे हैं। इन्हें एसडब्ल्यूएम 2026 के तहत नीले डस्टबिन में डालें।",
          as: "এলুমিনিয়ামৰ কেন আৰু পৰিষ্কাৰ টিনৰ টেমা মূল্যৱান পুনৰ ব্যৱহাৰযোগ্য ধাতু। এছডব্লিউএম ২০২৬ অনুসৰি ইয়াক নীলা ডাষ্টবিনত পেলাওক।"
        };
        steps = {
          en: [
            "Empty and rinse food or beverage residue, then let dry.",
            cond.sharp
              ? "Tuck sharp lids inside the can or wrap edges in cardboard to protect collectors."
              : "Crush aluminium cans gently to save space in the Blue Bin.",
            "Keep batteries and electronic parts strictly out of the Blue Bin."
          ],
          hi: [
            "डिब्बे को खाली करके हल्का धो लें और सुखा लें।",
            cond.sharp
              ? "सफाईकर्मियों की सुरक्षा के लिए नुकीले ढक्कन को अंदर मोड़ दें या गत्ते में लपेटें।"
              : "जगह बचाने के लिए एल्युमिनियम कैन को हल्का दबा दें।",
            "बैटरी और इलेक्ट्रॉनिक हिस्सों को नीले डस्टबिन से दूर रखें।"
          ],
          as: [
            "টেমাটো খালী কৰি ধুই শুকুৱাই লওক।",
            cond.sharp
              ? "সংগ্ৰহকাৰীৰ সুৰক্ষাৰ বাবে চোকা ঢাকনি ভিতৰলৈ ভাঁজ কৰক বা কাৰ্ডব'ৰ্ডত মেৰিয়াই দিয়ক।"
              : "ঠাই বচাবলৈ এলুমিনিয়াম কেনটো অলপ চেপেটা কৰক।",
            "বেটাৰী আৰু ইলেকট্ৰনিক অংশ নীলা ডাষ্টবিনত নিদিব।"
          ]
        };
      }
    } else if (cat === "E-Waste & Hazardous") {
      streamId = "black";
      co2Grams = 40;
      routeTitle = {
        en: "E-Waste & Domestic Hazardous Waste",
        hi: "ई-कचरा और घरेलू खतरनाक कचरा",
        as: "ই-আৱৰ্জনা আৰু ঘৰুৱা বিপজ্জনক আৱৰ্জনা"
      };
      summary = {
        en: "Under India's SWM Rules 2026, batteries, chargers, bulbs/CFLs, expired medicines, and electronics must NEVER enter wet or dry bins. Use the Black / Special Care Bin or authorised e-waste drop-off.",
        hi: "भारत के एसडब्ल्यूएम 2026 नियमों के तहत बैटरी, चार्जर, बल्ब, एक्सपायर्ड दवाइयां और इलेक्ट्रॉनिक्स को कभी भी गीले या सूखे डस्टबिन में न डालें। काले / विशेष डस्टबिन या अधिकृत ई-कचरा केंद्र का उपयोग करें।",
        as: "ভাৰতৰ এছডব্লিউএম ২০২৬ নিয়ম অনুসৰি বেটাৰী, চাৰ্জাৰ, বাল্ব, ম্যাদ উকলা ঔষধ আৰু ইলেকট্ৰনিকছ কেতিয়াও তিতা বা শুকান ডাষ্টবিনত নিদিব। ক'লা / বিশেষ ডাষ্টবিন বা অনুমোদিত ই-আৱৰ্জনা কেন্দ্ৰ ব্যৱহাৰ কৰক।"
      };
      steps = {
        en: [
          "Tape lithium or button-cell battery terminals to prevent fire sparks.",
          cond.sharp
            ? "Wrap broken glass bulbs or mercury thermometers in thick cardboard and mark 'HAZARDOUS'."
            : "Keep e-waste dry and intact; do not dismantle batteries or screens at home.",
          "Place in the Black / Special Care Bin or deposit at an authorised PRO / municipal e-waste centre."
        ],
        hi: [
          "आग या चिंगारी से बचने के लिए बैटरी के सिरों पर टेप लगा दें।",
          cond.sharp
            ? "टूटे हुए बल्ब या थर्मामीटर को मोटे गत्ते में लपेटकर 'खतरनाक' लिखें।"
            : "ई-कचरे को सूखा रखें; घर पर बैटरी या स्क्रीन को न तोड़ें।",
          "काले / विशेष देखभाल डस्टबिन या अधिकृत ई-कचरा संग्रहण केंद्र में दें।"
        ],
        as: [
          "জুই বা স্ফুলিঙ্গৰ পৰা ৰক্ষা পাবলৈ বেটাৰীৰ মূৰত টেপ লগাই দিয়ক।",
          cond.sharp
            ? "ভগা বাল্ব বা থাৰ্ম'মিটাৰ ডাঠ কাৰ্ডব'ৰ্ডত মেৰিয়াই 'বিপজ্জনক' বুলি লিখি ৰাখক।"
            : "ই-আৱৰ্জনা শুকানকৈ ৰাখক; ঘৰত বেটাৰী বা স্ক্ৰীণ নাভাঙিব।",
          "ক'লা / বিশেষ ডাষ্টবিন বা অনুমোদিত ই-আৱৰ্জনা কেন্দ্ৰত জমা দিয়ক।"
        ]
      };
    } else {
      // Others — route by subType
      if (subType === "glass") {
        streamId = cond.sharp ? "black" : "blue";
        co2Grams = 25;
        routeTitle = {
          en: cond.sharp ? "Broken Glass (Wrapped · Special Care)" : "Intact Glass Bottle / Jar",
          hi: cond.sharp ? "टूटा हुआ कांच (लपेटकर · विशेष देखभाल)" : "साबुत कांच की बोतल / जार",
          as: cond.sharp ? "ভগা কাঁচ (মেৰিয়াই · বিশেষ ডাষ্টবিন)" : "ভাল কাঁচৰ বটল / জাৰ"
        };
        summary = {
          en: cond.sharp
            ? "Broken glass injures sanitation workers. Wrap tightly in thick newspaper/cardboard, label it, and route safely."
            : "Clean, intact glass bottles and jars belong in the Blue Bin (or dedicated glass drop-off) under SWM Rules 2026.",
          hi: cond.sharp
            ? "टूटे कांच से सफाईकर्मियों को चोट लग सकती है। इसे मोटे अखबार या गत्ते में लपेटकर सुरक्षित रूप से सौंपें।"
            : "साफ और साबुत कांच की बोतलें एसडब्ल्यूएम 2026 के तहत नीले डस्टबिन में डालें।",
          as: cond.sharp
            ? "ভগা কাঁচে চাফাইকৰ্মীৰ হাত কাটিব পাৰে। ডাঠ কাকত বা কাৰ্ডব'ৰ্ডত মেৰিয়াই সুৰক্ষিতভাৱে দিয়ক।"
            : "পৰিষ্কাৰ কাঁচৰ বটল আৰু জাৰ এছডব্লিউএম ২০২৬ অনুসৰি নীলা ডাষ্টবিনত পেলাওক।"
        };
        steps = {
          en: [
            "Empty and rinse glass jars before disposal.",
            cond.sharp
              ? "Wrap broken shards in multiple layers of newspaper or a rigid box."
              : "Keep glass separate from fragile paper if your ULB provides a glass crate.",
            "Hand over safely without mixing with wet organic waste."
          ],
          hi: [
            "निपटान से पहले कांच के जार को खाली करके धो लें।",
            cond.sharp
              ? "टूटे टुकड़ों को अखबार की कई परतों या सख्त डिब्बे में लपेटें।"
              : "यदि अलग व्यवस्था हो तो कांच को अलग क्रेट में रखें।",
            "गीले कचरे में मिलाए बिना सुरक्षित रूप से सौंपें।"
          ],
          as: [
            "পেলোৱাৰ আগতে কাঁচৰ জাৰ খালী কৰি ধুই লওক।",
            cond.sharp
              ? "ভগা টুকুৰাবোৰ কেইবা তৰপ কাকত বা টান বাকচত মেৰিয়াই লওক।"
              : "যদি সুকীয়া ব্যৱস্থা আছে তেন্তে কাঁচ পৃথককৈ ৰাখক।",
            "তিতা আৱৰ্জনাৰ সৈতে নিমিহলোৱাকৈ সুৰক্ষিতভাৱে দিয়ক।"
          ]
        };
      } else if (subType === "textiles") {
        streamId = "blue";
        co2Grams = 30;
        routeTitle = {
          en: "Textiles / Footwear (Reuse or Dry Stream)",
          hi: "कपड़े / जूते (पुनः उपयोग या सूखा कचरा)",
          as: "কাপোৰ / জোতা (পুনৰ ব্যৱহাৰ বা শুকান আৱৰ্জনা)"
        };
        summary = {
          en: "Wearable clothes and shoes should be donated or repaired first. Unusable dry textiles go into the Blue Bin / dry collection.",
          hi: "पहनने लायक कपड़े और जूते दान करें। अनुपयोगी सूखे कपड़े नीले डस्टबिन या कपड़ा संग्रहण केंद्र में दें।",
          as: "পিন্ধিব পৰা কাপোৰ আৰু জোতা দান কৰক। ব্যৱহাৰৰ অনুপযোগী শুকান কাপোৰ নীলা ডাষ্টবিনত দিয়ক।"
        };
        steps = {
          en: [
            "Keep reusable garments clean, dry, and tied in a pair/bundle.",
            "Donate wearable items to local shelters or textile drives.",
            "Place torn, dry non-reusable fabric in the Blue Bin (never wet waste)."
          ],
          hi: [
            "दोबारा पहनने लायक कपड़ों को साफ और सूखा रखें।",
            "स्थानीय आश्रय या वस्त्र संग्रहण अभियान में दान करें।",
            "फटे-पुराने सूखे कपड़े नीले डस्टबिन में डालें।"
          ],
          as: [
            "পুনৰ ব্যৱহাৰযোগ্য কাপোৰ পৰিষ্কাৰ আৰু শুকানকৈ ৰাখক।",
            "স্থানীয় আশ্ৰয় বা কাপোৰ সংগ্ৰহ কেন্দ্ৰত দান কৰক।",
            "ফটা শুকান কাপোৰ নীলা ডাষ্টবিনত পেলাওক।"
          ]
        };
      } else if (subType === "inert") {
        streamId = "black";
        co2Grams = 5;
        routeTitle = {
          en: "Mixed / Construction / Inert Waste",
          hi: "मिश्रित / निर्माण मलबे / निष्क्रिय कचरा",
          as: "মিশ্ৰিত / নিৰ্মাণৰ আৱৰ্জনা"
        };
        summary = {
          en: "Ceramics, rubble, and non-recyclable inert material must not enter Green or Blue bins. Use municipal C&D or special collection.",
          hi: "सिरेमिक, ईंट-पत्थर और निष्क्रिय कचरा हरे या नीले डस्टबिन में न डालें। नगर निकाय की विशेष संग्रहण सेवा का उपयोग करें।",
          as: "চিৰামিক, ইটা-শিল আৰু নিৰ্মাণৰ আৱৰ্জনা সেউজীয়া বা নীলা ডাষ্টবিনত নিদিব। পৌৰসভাৰ বিশেষ সংগ্ৰহ সেৱা ব্যৱহাৰ কৰক।"
        };
        steps = {
          en: [
            "Keep ceramic shards, dust, and rubble separate from household bins.",
            "Wrap sharp ceramic edges before bagging.",
            "Use your city's C&D / inert waste drop-off schedule."
          ],
          hi: [
            "सिरेमिक के टुकड़े और मलबे को घरेलू डस्टबिन से अलग रखें।",
            "थैली में रखने से पहले नुकीले किनारों को लपेटें।",
            "नगर निकाय के निर्माण-मलबा संग्रहण केंद्र का उपयोग करें।"
          ],
          as: [
            "চিৰামিকৰ টুকুৰা আৰু ধূলি-মাকতি ঘৰুৱা ডাষ্টবিনৰ পৰা পৃথক ৰাখক।",
            "বেগত ভৰোৱাৰ আগতে চোকা অংশ মেৰিয়াই লওক।",
            "পৌৰসভাৰ নিৰ্মাণ আৱৰ্জনা সংগ্ৰহ ব্যৱস্থা ব্যৱহাৰ কৰক।"
          ]
        };
      } else {
        // Default "Others" -> Sanitary & Hygiene (Red Bin)
        streamId = cond.hazardousMix ? "black" : "red";
        co2Grams = 8;
        routeTitle = {
          en: cond.hazardousMix ? "Hazardous / Chemical Item (Special Care)" : "Sanitary / Non-Recyclable Other (Red Bin)",
          hi: cond.hazardousMix ? "खतरनाक / रासायनिक वस्तु (विशेष देखभाल)" : "सैनिटरी / अन्य गैर-पुनर्चक्रण कचरा (लाल डस्टबिन)",
          as: cond.hazardousMix ? "বিপজ্জনক / ৰাসায়নিক বস্তু (বিশেষ ডাষ্টবিন)" : "চেনিটেৰী / অন্যান্য আৱৰ্জনা (ৰঙা ডাষ্টবিন)"
        };
        summary = {
          en: cond.hazardousMix
            ? "Items containing chemicals or toxins belong in the Black / Special Care Bin under India's SWM Rules 2026."
            : "Sanitary waste (diapers, pads, bandages) and unrecyclable hygiene items must be wrapped and placed in the Red Bin under India's SWM Rules 2026.",
          hi: cond.hazardousMix
            ? "रसायन युक्त वस्तुएं भारत के एसडब्ल्यूएम 2026 नियमों के तहत काले / विशेष डस्टबिन में जाती हैं।"
            : "सैनिटरी कचरा (डायपर, पैड, पट्टियाँ) लपेटकर भारत के एसडब्ल्यूएम 2026 के तहत लाल डस्टबिन में डालें।",
          as: cond.hazardousMix
            ? "ৰাসায়নিক থকা বস্তু ভাৰতৰ এছডব্লিউএম ২০২৬ নিয়ম অনুসৰি ক'লা / বিশেষ ডাষ্টবিনত পেলাওক।"
            : "চেনিটেৰী আৱৰ্জনা (ডাইপাৰ, পেড, বেণ্ডেজ) মেৰিয়াই ভাৰতৰ এছডব্লিউএম ২০২৬ অনুসৰি ৰঙা ডাষ্টবিনত পেলাওক।"
        };
        steps = {
          en: [
            "Confirm whether the item is sanitary, glass, textile, or hazardous using the selector below.",
            "Wrap sanitary waste securely in newspaper or a marked pouch.",
            "Keep strictly separate from Green (Wet) and Blue (Dry) bins."
          ],
          hi: [
            "नीचे दिए विकल्पों से पुष्टि करें कि वस्तु सैनिटरी, कांच, कपड़ा या खतरनाक है।",
            "सैनिटरी कचरे को अखबार या चिह्नित पैकेट में सुरक्षित लपेटें।",
            "हरे (गीले) और नीले (सूखे) डस्टबिन से बिल्कुल अलग रखें।"
          ],
          as: [
            "তলৰ বিকল্পসমূহৰ পৰা বস্তুটো চেনিটেৰী, কাঁচ, কাপোৰ নে বিপজ্জনক সেয়া নিশ্চিত কৰক।",
            "চেনিটেৰী আৱৰ্জনা বাতৰি কাকত বা চিনযুক্ত মোনাত সুৰক্ষিতভাৱে মেৰিয়াই লওক।",
            "সেউজীয়া (তিতা) আৰু নীলা (শুকান) ডাষ্টবিনৰ পৰা সম্পূৰ্ণ পৃথক ৰাখক।"
          ]
        };
      }
    }

    if (confidence < 0.7 && cat !== "Empty") {
      warning = {
        en: "Low model confidence — verify material and contamination before discarding.",
        hi: "मॉडल का विश्वास कम है — फेंकने से पहले सामग्री की जांच कर लें।",
        as: "মডেলৰ নিশ্চিততা কম — পেলোৱাৰ আগতে বস্তুটো নিজে পৰীক্ষা কৰক।"
      };
    }

    return {
      category: cat,
      stream: STREAMS[streamId],
      routeTitle: routeTitle,
      summary: summary,
      steps: steps,
      warning: warning,
      co2Grams: co2Grams,
      relevantConditions: RELEVANT_CONDITIONS[cat] || []
    };
  }

  function buildSpeechScript(decision, lang) {
    const l = lang === "hi" || lang === "as" ? lang : "en";
    if (!decision) return "";
    if (decision.category === "Empty") {
      return decision.summary[l];
    }
    const binName = decision.stream.bin[l];
    const title = decision.routeTitle[l];
    const summary = decision.summary[l];
    const steps = decision.steps[l];

    if (l === "hi") {
      return (
        "पहचान: " + title + "। " +
        "सही डस्टबिन: " + binName + "। " +
        summary + " " +
        "निर्देश: " + steps.map(function (s, i) { return "कदम " + (i + 1) + ": " + s; }).join(" ")
      );
    }
    if (l === "as") {
      return (
        "চিনাক্তকৰণ: " + title + "। " +
        "সঠিক ডাষ্টবিন: " + binName + "। " +
        summary + " " +
        "নিৰ্দেশনা: " + steps.map(function (s, i) { return "পদক্ষেপ " + (i + 1) + ": " + s; }).join(" ")
      );
    }
    return (
      "Identified: " + title + ". " +
      "Destination: " + binName + ". " +
      summary + " " +
      "Steps: " + steps.map(function (s, i) { return "Step " + (i + 1) + ": " + s; }).join(" ")
    );
  }

  return {
    MODEL_CLASSES: MODEL_CLASSES,
    STREAMS: STREAMS,
    CONDITION_LABELS: CONDITION_LABELS,
    OTHER_SUBTYPES: OTHER_SUBTYPES,
    canonicalCategory: canonicalCategory,
    evaluateDisposal: evaluateDisposal,
    buildSpeechScript: buildSpeechScript
  };
})();
