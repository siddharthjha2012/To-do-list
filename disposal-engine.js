"use strict";

/**
 * WasteWise Intelligent Disposal Recommendation Engine (Offline-First)
 * - 5 waste streams (Wet, Dry Recyclable, Sanitary, Domestic Hazardous, Special Collection)
 * - 21 item-specific profiles across the 7 Teachable Machine classes
 * - Structured single-action steps ({ title, text }) in English, Hindi, and Assamese
 * - 4 dynamic Local Guidance Profiles (Household, School/Campus, Office/Commercial, Public/Community)
 *   that dynamically adapt disposal method, handover step, local explanation, and safety warnings.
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
        en: "Wet Waste · Biodegradable Stream",
        hi: "गीला कचरा · जैविक धारा",
        as: "তিতা আৱৰ্জনা · জৈৱিক ধাৰা"
      },
      shortBin: { en: "Wet Waste", hi: "गीला कचरा", as: "তিতা আৱৰ্জনা" },
      ruleTag: "Stream 01 · Wet / Biodegradable (Bin colours vary locally)"
    },
    blue: {
      id: "blue",
      tone: "blue",
      bin: {
        en: "Dry Recyclable Waste",
        hi: "सूखा पुनर्चक्रण योग्य कचरा",
        as: "শুকান পুনৰ ব্যৱহাৰযোগ্য আৱৰ্জনা"
      },
      shortBin: { en: "Dry Recyclable", hi: "सूखा पुनर्चक्रण", as: "শুকান পুনৰ ব্যৱহাৰ" },
      ruleTag: "Stream 02 · Dry Recyclable (Check local acceptance)"
    },
    red: {
      id: "red",
      tone: "red",
      bin: {
        en: "Sanitary Waste · Wrapped Stream",
        hi: "सैनिटरी कचरा · लपेटा हुआ मार्ग",
        as: "চেনিটেৰী আৱৰ্জনা · মেৰিয়াই পেলোৱা ধাৰা"
      },
      shortBin: { en: "Sanitary Waste", hi: "सैनिटरी कचरा", as: "চেনিটেৰী আৱৰ্জনা" },
      ruleTag: "Stream 03 · Sanitary / Hygiene"
    },
    black: {
      id: "black",
      tone: "dark",
      bin: {
        en: "Domestic Hazardous Waste",
        hi: "घरेलू खतरनाक कचरा",
        as: "ঘৰুৱা বিপজ্জনক আৱৰ্জনা"
      },
      shortBin: { en: "Domestic Hazardous", hi: "खतरनाक कचरा", as: "বিপজ্জনক আৱৰ্জনা" },
      ruleTag: "Stream 04 · Domestic Hazardous"
    },
    special: {
      id: "special",
      tone: "amber",
      bin: {
        en: "Special Collection Stream",
        hi: "विशेष संग्रहण मार्ग",
        as: "বিশেষ সংগ্ৰহ ধাৰা"
      },
      shortBin: { en: "Special Collection", hi: "विशेष संग्रहण", as: "বিশেষ সংগ্ৰহ" },
      ruleTag: "Stream 05 · Special Collection"
    },
    empty: {
      id: "empty",
      tone: "muted",
      bin: {
        en: "No Waste Detected · Empty Frame",
        hi: "कोई कचरा नहीं मिला · खाली फ्रेम",
        as: "কোনো আৱৰ্জনা পোৱা নগ'ল · খালী ফ্ৰেম"
      },
      shortBin: { en: "Empty Frame", hi: "खाली फ्रेम", as: "খালী ফ্ৰেম" },
      ruleTag: "Scanner Ready"
    }
  };

  const LOCAL_PROFILES = {
    household: {
      id: "household",
      label: {
        en: "Household / Residence",
        hi: "घर / आवासीय क्षेत्र",
        as: "ঘৰ / আৱাসিক এলেকা"
      },
      summary: {
        en: "Household guidance: use separate home bins for Wet, Dry, Sanitary, and Hazardous items and hand them over to municipal pickup or authorised drop-off points. Bin colours vary by municipality.",
        hi: "घरेलू मार्गदर्शन: गीले, सूखे, सैनिटरी और खतरनाक कचरे के लिए अलग घरेलू डस्टबिन रखें और नगर निकाय या अधिकृत केंद्र को सौंपें। डस्टबिन के रंग शहर के अनुसार भिन्न हो सकते हैं।",
        as: "ঘৰুৱা নিৰ্দেশনা: তিতা, শুকান, চেনিটেৰী আৰু বিপজ্জনক আৱৰ্জনাৰ বাবে পৃথক ডাষ্টবিন ৰাখক আৰু পৌৰসভাৰ গাড়ী বা অনুমোদিত কেন্দ্ৰত দিয়ক। ডাষ্টবিনৰ ৰং ঠাইভেদে বেলেগ হ'ব পাৰে।"
      }
    },
    campus: {
      id: "campus",
      label: {
        en: "School / College / Hostel Campus",
        hi: "स्कूल / कॉलेज / हॉस्टल परिसर",
        as: "বিদ্যালয় / মহাবিদ্যালয় / হোষ্টেল চৌহদ"
      },
      summary: {
        en: "Campus guidance: use designated classroom/corridor bins for clean dry waste, canteen/compost bins for wet food, covered washroom bins for sanitary waste, and the Science Lab / Eco-Club / Admin box for e-waste and batteries.",
        hi: "परिसर मार्गदर्शन: कक्षा/गलियारे के सूखे बिन, कैंटीन गीले/कम्पोस्ट बिन, वॉशरूम के सैनिटरी बिन, और बैटरी/ई-कचरे के लिए विज्ञान प्रयोगशाला या इको-क्लब संग्रहण बॉक्स का उपयोग करें।",
        as: "চৌহদ নিৰ্দেশনা: শ্ৰেণীকোঠাৰ শুকান বিন, কেণ্টিনৰ তিতা/কম্পোষ্ট বিন, শৌচাগাৰৰ চেনিটেৰী বিন আৰু বেটাৰী/ই-আৱৰ্জনাৰ বাবে বিজ্ঞান পৰীক্ষাগাৰ বা ইক'-ক্লাব বাকচ ব্যৱহাৰ কৰক।"
      }
    },
    office: {
      id: "office",
      label: {
        en: "Office / Commercial Building",
        hi: "कार्यालय / व्यावसायिक भवन",
        as: "কাৰ্যালয় / বাণিজ্যিক ভৱন"
      },
      summary: {
        en: "Office guidance: sort waste at pantry/corridor segregation stations for housekeeping collection, and route electronics, toner, batteries, and chemical cleaners through building facility / authorised handlers.",
        hi: "कार्यालय मार्गदर्शन: पैंट्री और गलियारे के सेग्रिगेशन स्टेशन का उपयोग करें, और इलेक्ट्रॉनिक्स, बैटरी व रसायनों को भवन प्रबंधन या अधिकृत हैंडलर को सौंपें।",
        as: "কাৰ্যালয় নিৰ্দেশনা: পেণ্ট্ৰী আৰু কৰিডৰৰ পৃথকীকৰণ বিন ব্যৱহাৰ কৰক, আৰু ইলেকট্ৰনিকছ, বেটাৰী বা ৰাসায়নিক পদাৰ্থ ভৱন পৰিচালনা বা অনুমোদিত সংগ্ৰহকাৰীক দিয়ক।"
      }
    },
    public: {
      id: "public",
      label: {
        en: "Public Place / Community",
        hi: "सार्वजनिक स्थान / समुदाय",
        as: "ৰাজহুৱা স্থান / সম্প্ৰদায়"
      },
      summary: {
        en: "Public place guidance: use segregated public bins where available; if hazardous, electronic, or broken sharp items cannot be safely placed in public bins, carry them to a municipal or community collection point.",
        hi: "सार्वजनिक स्थान मार्गदर्शन: उपलब्ध होने पर अलग-अलग सार्वजनिक डस्टबिन का उपयोग करें; यदि खतरनाक, ई-कचरा या टूटा कांच हो तो उसे सार्वजनिक बिन में न डालकर सामुदायिक/नगर केंद्र ले जाएं।",
        as: "ৰাজহুৱা স্থান নিৰ্দেশনা: উপলব্ধ হ'লে পৃথক ৰাজহুৱা ডাষ্টবিন ব্যৱহাৰ কৰক; বিপজ্জনক, ই-আৱৰ্জনা বা ভগা কাঁচ ৰাজহুৱা বিনত নেপেলাই পৌৰসভা বা সমূহীয়া সংগ্ৰহ কেন্দ্ৰলৈ নিয়ক।"
      }
    }
  };

  const CLASS_ITEMS = {
    "Wet/Organic": ["kitchen_scraps", "cooked_oily_food", "garden_leaves"],
    "Paper&Cardboard": ["cardboard_box", "clean_paper", "greasy_paper", "used_tissue"],
    "Plastic": ["plastic_bottle", "plastic_wrapper", "chemical_plastic"],
    "Metal": ["metal_can", "aerosol_paint_can", "sharp_metal_scrap"],
    "E-Waste & Hazardous": ["batteries", "small_electronics", "cfl_mercury_bulb", "medicines_chemicals"],
    "Others": ["sanitary_waste", "glass_jar", "cotton_fabric", "mixed_inert"],
    "Empty": ["empty_frame"]
  };

  const QUESTIONS = {
    isEmpty: {
      id: "isEmpty",
      prompt: {
        en: "Is the container completely empty?",
        hi: "क्या डिब्बा या बोतल पूरी तरह खाली है?",
        as: "পাত্ৰ বা বটলটো সম্পূৰ্ণ খালী নে?"
      },
      yes: { en: "Yes, empty", hi: "हाँ, खाली है", as: "হয়, খালী" },
      no: { en: "No, still has contents", hi: "नहीं, अंदर सामग्री है", as: "নহয়, ভিতৰত বস্তু আছে" }
    },
    isContaminated: {
      id: "isContaminated",
      prompt: {
        en: "Is the material contaminated with food, oil, or grease?",
        hi: "क्या सामग्री भोजन, तेल या ग्रीस से गंदी है?",
        as: "বস্তুটোত খাদ্য, তেল বা লেতেৰা লাগি আছে নে?"
      },
      yes: { en: "Yes, soiled / oily", hi: "हाँ, गंदा / तेल लगा है", as: "হয়, লেতেৰা / তেলীয়া" },
      no: { en: "No, clean & dry", hi: "नहीं, साफ और सूखा है", as: "নহয়, পৰিষ্কাৰ আৰু শুকান" }
    },
    isBroken: {
      id: "isBroken",
      prompt: {
        en: "Is it broken, cracked, or sharp-edged?",
        hi: "क्या यह टूटा हुआ, चटका या नुकीला है?",
        as: "এইটো ভগা বা চোকা ধাৰযুক্ত নে?"
      },
      yes: { en: "Yes, broken / sharp", hi: "हाँ, टूटा / नुकीला", as: "হয়, ভগা / চোকা" },
      no: { en: "No, intact", hi: "नहीं, साबुत है", as: "নহয়, অক্ষত আছে" }
    },
    localAccepted: {
      id: "localAccepted",
      prompt: {
        en: "Does your local collection accept this material for recycling?",
        hi: "क्या आपका स्थानीय संकलन इसे रीसाइक्लिंग के लिए स्वीकार करता है?",
        as: "আপোনাৰ স্থানীয় সংগ্ৰহ ব্যৱস্থাই এইটো পুনৰ ব্যৱহাৰৰ বাবে লয় নে?"
      },
      yes: { en: "Yes, accepted locally", hi: "हाँ, स्वीकार्य है", as: "হয়, স্থানীয়ভাৱে লয়" },
      no: { en: "No / Not sure", hi: "नहीं / जानकारी नहीं", as: "নহয় / নিশ্চিত নহয়" }
    }
  };

  function s(titleEn, titleHi, titleAs, textEn, textHi, textAs) {
    return {
      title: { en: titleEn, hi: titleHi, as: titleAs },
      text: { en: textEn, hi: textHi, as: textAs }
    };
  }

  // Dynamic disposal channel + final handover step per stream × profile
  function getContextualRoute(streamId, itemId, regionId) {
    const r = LOCAL_PROFILES[regionId] ? regionId : "household";

    if (streamId === "empty") {
      return {
        step: s("Place item", "वस्तु रखें", "বস্তু ৰাখক",
          "Place one waste item in clear light and scan again.",
          "साफ रोशनी में एक कचरा वस्तु रखें और फिर स्कैन करें।",
          "পৰিষ্কাৰ পোহৰত এটা আৱৰ্জনা বস্তু ৰাখি পুনৰ স্কেন কৰক।"),
        method: {
          en: "No item detected yet. Scan an object or select a demo to receive setting-specific guidance.",
          hi: "अभी कोई वस्तु नहीं मिली। मार्गदर्शन पाने के लिए वस्तु स्कैन करें या डेमो चुनें।",
          as: "কোনো বস্তু পোৱা নগ'ল। নিৰ্দেশনা পাবলৈ বস্তু স্কেন কৰক বা ডেম' বাছনি কৰক।"
        },
        note: LOCAL_PROFILES[r].summary,
        extraWarning: null
      };
    }

    if (streamId === "green") {
      const map = {
        household: {
          step: s("Dispose", "निपटान करें", "পেলাওক",
            "Place in your household wet-waste bin for home composting or municipal organic pickup.",
            "घरेलू खाद बनाने या नगर निकाय संकलन के लिए अपने घर के गीले कचरे के बिन में डालें।",
            "ঘৰতে কম্পোষ্ট কৰিবলৈ বা পৌৰসভাৰ সংগ্ৰহৰ বাবে ঘৰৰ তিতা আৱৰ্জনাৰ বিনত পেলাওক।"),
          method: {
            en: "Household Wet Waste bin (without plastic bags) for home composting or municipal door-to-door organic collection.",
            hi: "बिना प्लास्टिक थैली के घरेलू गीले कचरे के बिन में रखें (घरेलू खाद या नगर निकाय संकलन हेतु)।",
            as: "প্লাষ্টিকৰ বেগ অবিহনে ঘৰৰ তিতা আৱৰ্জনাৰ বিনত দিয়ক (ঘৰুৱা কম্পোষ্ট বা পৌৰসভাৰ সংগ্ৰহৰ বাবে)।"
          }
        },
        campus: {
          step: s("Dispose", "निपटान करें", "পেলাওক",
            "Place in the campus canteen or hostel wet-waste bin for campus composting or mess pickup.",
            "परिसर कम्पोस्ट या मेस संकलन के लिए कैंटीन या हॉस्टल के गीले कचरे के बिन में डालें।",
            "চৌহদৰ কম্পোষ্ট বা মেছ সংগ্ৰহৰ বাবে কেণ্টিন বা হোষ্টেলৰ তিতা আৱৰ্জনাৰ বিনত পেলাওক।"),
          method: {
            en: "Campus canteen / hostel Wet Waste bin feeding the campus compost unit or authorised organic pickup.",
            hi: "कैंटीन या हॉस्टल का गीला कचरा बिन जो परिसर कम्पोस्ट इकाई या अधिकृत संकलन से जुड़ा है।",
            as: "কেণ্টিন বা হোষ্টেলৰ তিতা আৱৰ্জনাৰ বিন যি চৌহদৰ কম্পোষ্ট গাঁত বা অনুমোদিত সংগ্ৰহৰ সৈতে যুক্ত।"
          }
        },
        office: {
          step: s("Dispose", "निपटान करें", "পেলাওক",
            "Place in the office pantry wet-waste bin for daily housekeeping organic collection.",
            "दैनिक सफाई संकलन के लिए कार्यालय पैंट्री के गीले कचरे के बिन में डालें।",
            "দৈনিক চাফাই সংগ্ৰহৰ বাবে কাৰ্যালয়ৰ পেণ্ট্ৰীৰ তিতা আৱৰ্জনাৰ বিনত পেলাওক।"),
          method: {
            en: "Office pantry Wet Waste station collected daily by building housekeeping for commercial bio-processing.",
            hi: "कार्यालय पैंट्री का गीला कचरा स्टेशन, जिसे भवन सफाई टीम जैविक प्रसंस्करण हेतु ले जाती है।",
            as: "কাৰ্যালয়ৰ পেণ্ট্ৰীৰ তিতা আৱৰ্জনা কেন্দ্ৰ, য'ৰ পৰা চাফাই কৰ্মীয়ে জৈৱিক প্ৰক্ৰিয়াকৰণলৈ নিয়ে।"
          }
        },
        public: {
          step: s("Dispose", "निपटान करें", "পেলাওক",
            "Place in a marked public wet-waste bin or community organic bin where available.",
            "उपलब्ध होने पर सार्वजनिक गीले कचरे या सामुदायिक जैविक बिन में डालें।",
            "উপলব্ধ হ'লে ৰাজহুৱা তিতা আৱৰ্জনাৰ বিন বা সমূহীয়া জৈৱিক বিনত পেলাওক।"),
          method: {
            en: "Public segregated wet-waste bin or community composting/municipal collection point (carry scraps wrapped in paper if no wet bin is nearby).",
            hi: "सार्वजनिक गीला कचरा बिन या सामुदायिक संकलन बिंदु (पास बिन न होने पर कागज में लपेटकर ले जाएं)।",
            as: "ৰাজহুৱা তিতা আৱৰ্জনাৰ বিন বা সমূহীয়া সংগ্ৰহ কেন্দ্ৰ (ওচৰত বিন নাথাকিলে কাগজত মেৰিয়াই লৈ যাওক)।"
          }
        }
      };
      return {
        step: map[r].step,
        method: map[r].method,
        note: LOCAL_PROFILES[r].summary,
        extraWarning: null
      };
    }

    if (streamId === "blue") {
      const map = {
        household: {
          step: s("Dispose", "निपटान करें", "পেলাওক",
            "Place in your household dry-waste bin for municipal recycling pickup or local scrap dealer.",
            "नगर निकाय के सूखे संकलन या स्थानीय रद्दी/कबाड़ी को देने के लिए घर के सूखे बिन में रखें।",
            "পৌৰসভাৰ শুকান সংগ্ৰহ বা স্থানীয় পুনৰ ব্যৱহাৰকাৰীক দিবলৈ ঘৰৰ শুকান বিনত ৰাখক।"),
          method: {
            en: "Household Dry Recyclable bin, municipal dry-waste pickup, or local scrap/kabadiwala recycler (confirm local rules).",
            hi: "घरेलू सूखा रीसाइक्लिंग बिन, नगर निकाय की सूखी गाड़ी या स्थानीय कबाड़ी (स्थानीय नियम जांचें)।",
            as: "ঘৰুৱা শুকান পুনৰ ব্যৱহাৰযোগ্য বিন, পৌৰসভাৰ শুকান গাড়ী বা স্থানীয় সংগ্ৰহকাৰী (নিয়ম পৰীক্ষা কৰক)।"
          }
        },
        campus: {
          step: s("Dispose", "निपटान करें", "পেলাওক",
            "Place in the classroom or corridor dry recyclable bin for campus recycling collection.",
            "परिसर रीसाइक्लिंग संकलन के लिए कक्षा या गलियारे के सूखे बिन में डालें।",
            "চৌহদৰ পুনৰ ব্যৱহাৰ সংগ্ৰহৰ বাবে শ্ৰেণীকোঠা বা কৰিডৰৰ শুকান বিনত পেলাওক।"),
          method: {
            en: "Classroom / corridor Dry Recyclable bin routed to the campus recycling store or institutional scrap partner.",
            hi: "कक्षा या गलियारे का सूखा रीसाइक्लिंग बिन, जो संस्थान के रीसाइक्लिंग संकलन से जुड़ा हो।",
            as: "শ্ৰেণীকোঠা বা কৰিডৰৰ শুকান বিন যি বিদ্যালয়/চৌহদৰ পুনৰ ব্যৱহাৰ কেন্দ্ৰলৈ যায়।"
          }
        },
        office: {
          step: s("Dispose", "निपटान करें", "পেলাওক",
            "Place in the office dry-waste station for housekeeping and authorised commercial recycling.",
            "हाउसकीपिंग और अधिकृत रीसाइक्लिंग के लिए कार्यालय के सूखे सेग्रिगेशन स्टेशन में डालें।",
            "হাউচকিপিং আৰু অনুমোদিত পুনৰ ব্যৱহাৰৰ বাবে কাৰ্যালয়ৰ শুকান বিনত পেলাওক।"),
          method: {
            en: "Office dry-paper / dry-recycling station collected by facility management for authorised commercial recyclers.",
            hi: "कार्यालय का सूखा रीसाइक्लिंग स्टेशन, जिसे सुविधा प्रबंधन अधिकृत रीसायकलर को सौंपता है।",
            as: "কাৰ্যালয়ৰ শুকান পুনৰ ব্যৱহাৰ কেন্দ্ৰ, য'ৰ পৰা ভৱন পৰিচালনাই অনুমোদিত সংস্থাক দিয়ে।"
          }
        },
        public: {
          step: s("Dispose", "निपटान करें", "পেলাওক",
            "Place in a marked public dry-waste bin, keeping food and liquids out.",
            "भोजन और तरल से अलग रखते हुए सार्वजनिक सूखे कचरे के बिन में डालें।",
            "খাদ্য আৰু পানী আঁতৰত ৰাখি ৰাজহুৱা শুকান আৱৰ্জনাৰ বিনত পেলাওক।"),
          method: {
            en: "Public segregated Dry Waste bin or municipal Material Recovery drop-off point (check local bin labels).",
            hi: "सार्वजनिक सूखा कचरा बिन या नगर निकाय रीसाइक्लिंग केंद्र (बिन का लेबल जांचें)।",
            as: "ৰাজহুৱা শুকান আৱৰ্জনাৰ বিন বা পৌৰসভাৰ পুনৰ ব্যৱহাৰ কেন্দ্ৰ (বিনৰ লেবেল চাওক)।"
          }
        }
      };
      return {
        step: map[r].step,
        method: map[r].method,
        note: LOCAL_PROFILES[r].summary,
        extraWarning: null
      };
    }

    if (streamId === "red") {
      const map = {
        household: {
          step: s("Dispose", "निपटान करें", "পেলাওক",
            "Place the wrapped item in your household sanitary waste bin for separate municipal pickup.",
            "लपेटी हुई वस्तु को अलग नगर संकलन के लिए अपने घर के सैनिटरी बिन में रखें।",
            "মেৰিয়াই লোৱা বস্তুটো পৃথক পৌৰসভা সংগ্ৰহৰ বাবে ঘৰৰ চেনিটেৰী বিনত ৰাখক।"),
          method: {
            en: "Household Sanitary Waste bin (marked wrapped pouch) handed over separately to municipal collection as per local rules.",
            hi: "घरेलू सैनिटरी बिन (चिह्नित लपेटा पैकेट), जिसे स्थानीय नियमों के अनुसार अलग से नगर निकाय को सौंपा जाए।",
            as: "ঘৰুৱা চেনিটেৰী বিন (মেৰিয়াই লোৱা মোনা) যাক স্থানীয় নিয়ম অনুসৰি পৌৰসভাৰ সংগ্ৰহত পৃথকে দিয়া হয়।"
          },
          warn: null
        },
        campus: {
          step: s("Dispose", "निपटान करें", "পেলাওক",
            "Place the wrapped item in the covered sanitary bin inside the campus washroom, not in classroom bins.",
            "लपेटी हुई वस्तु को कक्षा के बिन में नहीं, बल्कि परिसर वॉशरूम के ढक्कन वाले सैनिटरी बिन में डालें।",
            "মেৰিয়াই লোৱা বস্তুটো শ্ৰেণীকোঠাৰ বিনত নহয়, চৌহদৰ শৌচাগাৰৰ ঢাকনি থকা চেনিটেৰী বিনত পেলাওক।"),
          method: {
            en: "Covered campus washroom Sanitary Bin or school incinerator/hygiene disposal stream managed by campus housekeeping.",
            hi: "परिसर वॉशरूम का ढक्कन वाला सैनिटरी बिन या स्कूल स्वच्छता निपटान व्यवस्था।",
            as: "চৌহদৰ শৌচাগাৰৰ ঢাকনি থকা চেনিটেৰী বিন বা বিদ্যালয়ৰ স্বাস্থ্যজনিত নিষ্কাশন ব্যৱস্থা।"
          },
          warn: {
            en: "Campus rule: Never leave unwrapped sanitary waste in classroom or hostel corridor dry bins.",
            hi: "परिसर नियम: बिना लपेटा सैनिटरी कचरा कभी भी कक्षा या गलियारे के बिन में न डालें।",
            as: "চৌহদৰ নিয়ম: নুমেৰিয়াকৈ চেনিটেৰী আৱৰ্জনা কেতিয়াও শ্ৰেণীকোঠা বা কৰিডৰৰ বিনত নিদিব।"
          }
        },
        office: {
          step: s("Dispose", "निपटान करें", "পেলাওক",
            "Place the wrapped item in the restroom sanitary disposal unit serviced by building housekeeping.",
            "लपेटी हुई वस्तु को भवन सफाई टीम द्वारा संचालित वॉशरूम सैनिटरी बिन में डालें।",
            "মেৰিয়াই লোৱা বস্তুটো ভৱন চাফাই কৰ্মীয়ে পৰিচালনা কৰা শৌচাগাৰৰ চেনিটেৰী বিনত পেলাওক।"),
          method: {
            en: "Office restroom sanitary disposal unit handled separately by building housekeeping / hygiene contractor.",
            hi: "कार्यालय वॉशरूम की सैनिटरी निपटान इकाई, जिसे भवन प्रबंधन अलग से निस्तारित करता है।",
            as: "কাৰ্যালয়ৰ শৌচাগাৰৰ চেনিটেৰী বিন যাক ভৱন পৰিচালনাই পৃথকে নিষ্কাশন কৰে।"
          },
          warn: null
        },
        public: {
          step: s("Dispose", "निपटान करें", "পেলাওক",
            "Use a covered public washroom sanitary bin, or keep wrapped until reaching an appropriate municipal bin.",
            "सार्वजनिक शौचालय के ढक्कन वाले सैनिटरी बिन का उपयोग करें, या उपयुक्त बिन मिलने तक सुरक्षित लपेटे रखें।",
            "ৰাজহুৱা শৌচাগাৰৰ চেনিটেৰী বিন ব্যৱহাৰ কৰক, নতুবা উপযুক্ত বিন নোপোৱালৈকে সুৰক্ষিতভাৱে মেৰিয়াই ৰাখক।"),
          method: {
            en: "Public washroom sanitary bin or community municipal hygiene bin — never leave loose in open street bins.",
            hi: "सार्वजनिक शौचालय का सैनिटरी बिन — सड़क के खुले डस्टबिन में खुला न फेंकें।",
            as: "ৰাজহুৱা শৌচাগাৰৰ চেনিটেৰী বিন — ৰাস্তাৰ মুকলি বিনত খোলাকৈ নেপেলাব।"
          },
          warn: {
            en: "Public hygiene warning: Never flush pads, diapers, or masks in public toilets.",
            hi: "सार्वजनिक स्वच्छता चेतावनी: सार्वजनिक शौचालयों में कभी भी पैड, डायपर या मास्क फ्लश न करें।",
            as: "ৰাজহুৱা স্বাস্থ্য সতৰ্কতা: ৰাজহুৱা শৌচাগাৰত কেতিয়াও পেড, ডাইপাৰ বা মাস্ক ফ্লাছ নকৰিব।"
          }
        }
      };
      return {
        step: map[r].step,
        method: map[r].method,
        note: LOCAL_PROFILES[r].summary,
        extraWarning: map[r].warn
      };
    }

    if (streamId === "black") {
      const map = {
        household: {
          step: s("Hand over", "सौंपें", "জমা দিয়ক",
            "Hand over separately to municipal Domestic Hazardous Waste pickup or an authorised collection centre.",
            "अलग से नगर निकाय के घरेलू खतरनाक कचरा संकलन या अधिकृत केंद्र में सौंपें।",
            "পৃথককৈ পৌৰসভাৰ ঘৰুৱা বিপজ্জনক আৱৰ্জনা সংগ্ৰহ বা অনুমোদিত কেন্দ্ৰত জমা দিয়ক।"),
          method: {
            en: "Household Domestic Hazardous Waste stream or authorised municipal / pharmacy drop-off point.",
            hi: "घरेलू खतरनाक कचरा मार्ग या अधिकृत नगर / फार्मेसी ड्रॉप-ऑफ केंद्र।",
            as: "ঘৰুৱা বিপজ্জনক আৱৰ্জনা ধাৰা বা অনুমোদিত পৌৰসভা / ফাৰ্মাচী কেন্দ্ৰ।"
          },
          warn: null
        },
        campus: {
          step: s("Hand over", "सौंपें", "জমা দিয়ক",
            "Hand over to the campus Science Lab safety officer or Campus Maintenance hazardous box — never use student bins.",
            "छात्र डस्टबिन के बजाय परिसर की विज्ञान प्रयोगशाला या मेंटेनेंस सुरक्षा बॉक्स में सौंपें।",
            "ছাত্ৰ-ছাত্ৰীৰ বিনত নহয়, চৌহদৰ বিজ্ঞান পৰীক্ষাগাৰ বা মেইণ্টেনেন্স সুৰক্ষা বাকচত জমা দিয়ক।"),
          method: {
            en: "Campus Science Lab / Maintenance Domestic Hazardous storage for authorised institutional disposal.",
            hi: "परिसर विज्ञान प्रयोगशाला या मेंटेनेंस सुरक्षित संग्रहण, जिसे अधिकृत संस्था निस्तारित करती है।",
            as: "চৌহদৰ বিজ্ঞান পৰীক্ষাগাৰ বা মেইণ্টেনেন্স সুৰক্ষিত সংগ্ৰহ কেন্দ্ৰ।"
          },
          warn: {
            en: "Campus safety rule: Students should alert a teacher or lab staff before handling broken bulbs or chemical bottles.",
            hi: "परिसर सुरक्षा नियम: टूटे बल्ब या रसायन की बोतल को छूने से पहले शिक्षक या लैब स्टाफ को सूचित करें।",
            as: "চৌহদ সুৰক্ষা নিয়ম: ভগা বাল্ব বা ৰাসায়নিক বটল চুবলৈ যোৱাৰ আগতে শিক্ষক বা লেব কৰ্মচাৰীক জনাওক।"
          }
        },
        office: {
          step: s("Hand over", "सौंपें", "জমা দিয়ক",
            "Deliver to Building Facility Management / EHS hazardous waste collection rather than desk bins.",
            "डेस्क बिन में डालने के बजाय भवन सुविधा प्रबंधन / EHS खतरनाक कचरा संग्रहण को सौंपें।",
            "ডেস্ক বিনত নিদি ভৱন পৰিচালনা / EHS বিপজ্জনক আৱৰ্জনা সংগ্ৰহত জমা দিয়ক।"),
          method: {
            en: "Office Facility Management / EHS Domestic Hazardous stream for licensed hazardous-waste disposal.",
            hi: "कार्यालय भवन प्रबंधन / EHS खतरनाक कचरा संग्रहण, जो लाइसेंस प्राप्त निपटान सुनिश्चित करता है।",
            as: "কাৰ্যালয় ভৱন পৰিচালনা / EHS বিপজ্জনক আৱৰ্জনা সংগ্ৰহ।"
          },
          warn: null
        },
        public: {
          step: s("Take to drop-off", "ड्रॉप-ऑफ केंद्र ले जाएं", "সংগ্ৰহ কেন্দ্ৰলৈ নিয়ক",
            "Do not put in public street bins; carry safely to a municipal hazardous drop-off or pharmacy take-back.",
            "सार्वजनिक सड़क बिन में न डालें; सुरक्षित रूप से नगर खतरनाक केंद्र या फार्मेसी वापसी केंद्र ले जाएं।",
            "ৰাজহুৱা ৰাস্তাৰ বিনত নিদিব; সুৰক্ষিতভাৱে পৌৰসভাৰ বিপজ্জনক বা ফাৰ্মাচী কেন্দ্ৰলৈ লৈ যাওক।"),
          method: {
            en: "Municipal Domestic Hazardous drop-off point or pharmacy medicine take-back — never leave chemicals or bulbs in public bins.",
            hi: "नगर खतरनाक कचरा केंद्र या फार्मेसी वापसी बिंदु — रसायन या बल्ब सार्वजनिक बिन में न छोड़ें।",
            as: "পৌৰসভাৰ বিপজ্জনক আৱৰ্জনা কেন্দ্ৰ বা ফাৰ্মাচী কেন্দ্ৰ — ৰাসায়নিক বা বাল্ব ৰাজহুৱা বিনত নেৰিব।"
          },
          warn: {
            en: "Public safety warning: Public bins are unsealed and handled manually; hazardous items put bystanders and workers at risk.",
            hi: "सार्वजनिक चेतावनी: खुले सार्वजनिक बिन से राहगीरों और सफाईकर्मियों को गंभीर खतरा हो सकता है।",
            as: "ৰাজহুৱা সতৰ্কতা: খোলা ৰাজহুৱা বিনত বিপজ্জনক বস্তু পেলালে পথচাৰী আৰু চাফাইকৰ্মীৰ বিপদ হ'ব পাৰে।"
          }
        }
      };
      return {
        step: map[r].step,
        method: map[r].method,
        note: LOCAL_PROFILES[r].summary,
        extraWarning: map[r].warn
      };
    }

    // Stream 05: special (e-waste, batteries, sharp scrap, unaccepted film/glass/textiles)
    const isEwaste = itemId === "batteries" || itemId === "small_electronics";
    const map = {
      household: {
        step: s("Drop off", "संग्रहण केंद्र में दें", "কেন্দ্ৰত জমা দিয়ক",
          isEwaste
            ? "Take to an authorised E-Waste / Battery drop-off box or municipal special collection drive."
            : "Hand over separately to municipal Special Collection, scrap dealer, or local donation/drop-off.",
          isEwaste
            ? "अधिकृत ई-कचरा / बैटरी ड्रॉप-ऑफ बॉक्स या नगर निकाय के विशेष संग्रहण में जमा करें।"
            : "अलग से नगर निकाय विशेष संग्रहण, स्थानीय कबाड़ी या दान केंद्र में दें।",
          isEwaste
            ? "অনুমোদিত ই-আৱৰ্জনা / বেটাৰী বাকচ বা পৌৰসভাৰ বিশেষ সংগ্ৰহ কেন্দ্ৰত জমা দিয়ক।"
            : "পৃথককৈ পৌৰসভাৰ বিশেষ সংগ্ৰহ, স্থানীয় সংগ্ৰহকাৰী বা দান কেন্দ্ৰত দিয়ক।"),
        method: {
          en: isEwaste
            ? "Household Special Collection: Authorised E-Waste / Battery collection bin (retailer, EPR centre, or municipal drive)."
            : "Household Special Collection: Local drop-off bank, municipal special pickup, or charity/scrap channel.",
          hi: isEwaste
            ? "घरेलू विशेष संग्रहण: अधिकृत ई-कचरा / बैटरी संग्रहण बॉक्स (दुकान, EPR केंद्र या नगर अभियान)।"
            : "घरेलू विशेष संग्रहण: स्थानीय ड्रॉप-ऑफ केंद्र, नगर विशेष गाड़ी या दान/कबाड़ी मार्ग।",
          as: isEwaste
            ? "ঘৰুৱা বিশেষ সংগ্ৰহ: অনুমোদিত ই-আৱৰ্জনা / বেটাৰী সংগ্ৰহ বাকচ (দোকান, EPR বা পৌৰসভা)।"
            : "ঘৰুৱা বিশেষ সংগ্ৰহ: স্থানীয় কেন্দ্ৰ, পৌৰসভাৰ বিশেষ সংগ্ৰহ বা দান কেন্দ্ৰ।"
        },
        warn: null
      },
      campus: {
        step: s("Drop off", "संग्रहण बॉक्स में दें", "বাকচত জমা দিয়ক",
          isEwaste
            ? "Place in the campus Science Lab, IT Desk, or Eco-Club E-Waste collection box."
            : "Hand over wrapped sharp items or clean textiles to the designated campus collection desk.",
          isEwaste
            ? "परिसर की विज्ञान प्रयोगशाला, आईटी डेस्क या इको-क्लब ई-कचरा संग्रहण बॉक्स में जमा करें।"
            : "सुरक्षित लपेटी नुकीली वस्तु या साफ कपड़े परिसर के निर्धारित संग्रहण केंद्र में दें।",
          isEwaste
            ? "চৌহদৰ বিজ্ঞান পৰীক্ষাগাৰ, আইটি ডেস্ক বা ইক'-ক্লাব ই-আৱৰ্জনা বাকচত জমা দিয়ক।"
            : "মেৰিয়াই লোৱা চোকা বস্তু বা পৰিষ্কাৰ কাপোৰ চৌহদৰ নিৰ্দিষ্ট সংগ্ৰহ কেন্দ্ৰত দিয়ক।"),
        method: {
          en: isEwaste
            ? "Campus Special Collection: Science Lab / Eco-Club / IT Admin E-Waste collection box."
            : "Campus Special Collection: Campus Maintenance (for wrapped sharp items) or Student Welfare / Eco-Club drives (textiles/glass).",
          hi: isEwaste
            ? "परिसर विशेष संग्रहण: विज्ञान प्रयोगशाला / इको-क्लब / आईटी प्रशासन ई-कचरा बॉक्स।"
            : "परिसर विशेष संग्रहण: मेंटेनेंस डेस्क (नुकीले कचरे हेतु) या इको-क्लब संग्रहण।",
          as: isEwaste
            ? "চৌহদ বিশেষ সংগ্ৰহ: বিজ্ঞান পৰীক্ষাগাৰ / ইক'-ক্লাব / আইটি কাৰ্যালয়ৰ ই-আৱৰ্জনা বাকচ।"
            : "চৌহদ বিশেষ সংগ্ৰহ: মেইণ্টেনেন্স ডেস্ক (চোকা বস্তুৰ বাবে) বা ইক'-ক্লাব সংগ্ৰহ।"
        },
        warn: isEwaste ? {
          en: "Campus reminder: Never toss dead batteries or broken electronics into classroom paper/plastic bins.",
          hi: "परिसर निर्देश: बेकार बैटरी या टूटे इलेक्ट्रॉनिक्स कभी भी कक्षा के सामान्य बिन में न डालें।",
          as: "চৌহদ নিৰ্দেশ: নষ্ট বেটাৰী বা ভগা ইলেকট্ৰনিকছ কেতিয়াও শ্ৰেণীকোঠাৰ সাধাৰণ বিনত নেপেলাব।"
        } : null
      },
      office: {
        step: s("Hand over", "सौंपें", "জমা দিয়ক",
          isEwaste
            ? "Place in the office IT / Admin E-Waste bin for certified EPR recycling."
            : "Hand wrapped sharp items or unaccepted items to building facility housekeeping.",
          isEwaste
            ? "प्रमाणित EPR रीसाइक्लिंग के लिए कार्यालय के आईटी / प्रशासन ई-कचरा बिन में जमा करें।"
            : "सुरक्षित लपेटी नुकीली वस्तु या विशेष कचरा भवन हाउसकीपिंग को सौंपें।",
          isEwaste
            ? "প্ৰমাণিত EPR পুনৰ ব্যৱহাৰৰ বাবে কাৰ্যালয়ৰ আইটি / প্ৰশাসন ই-আৱৰ্জনা বিনত জমা দিয়ক।"
            : "মেৰিয়াই লোৱা চোকা বা বিশেষ বস্তু ভৱনৰ হাউচকিপিঙক দিয়ক।"),
        method: {
          en: isEwaste
            ? "Office Special Collection: IT / Facility Management certified E-Waste & Battery take-back stream."
            : "Office Special Collection: Building Facility Management special-handling stream.",
          hi: isEwaste
            ? "कार्यालय विशेष संग्रहण: आईटी / सुविधा प्रबंधन प्रमाणित ई-कचरा व बैटरी संग्रहण।"
            : "कार्यालय विशेष संग्रहण: भवन सुविधा प्रबंधन का विशेष निपटान मार्ग।",
          as: isEwaste
            ? "কাৰ্যালয় বিশেষ সংগ্ৰহ: আইটি / ভৱন পৰিচালনাৰ প্ৰমাণিত ই-আৱৰ্জনা আৰু বেটাৰী সংগ্ৰহ।"
            : "কাৰ্যালয় বিশেষ সংগ্ৰহ: ভৱন পৰিচালনাৰ বিশেষ নিষ্কাশন ব্যৱস্থা।"
        },
        warn: null
      },
      public: {
        step: s("Take to drop-off", "ड्रॉप-ऑफ केंद्र ले जाएं", "সংগ্ৰহ কেন্দ্ৰলৈ নিয়ক",
          "Do not leave in ordinary public bins; take to a municipal Special Collection or authorised store drop-off.",
          "सामान्य सार्वजनिक बिन में न छोड़ें; नगर विशेष केंद्र या अधिकृत दुकान ड्रॉप-ऑफ बॉक्स में दें।",
          "সাধাৰণ ৰাজহুৱা বিনত নেৰিব; পৌৰসভাৰ বিশেষ সংগ্ৰহ বা অনুমোদিত দোকানৰ বাকচত জমা দিয়ক।"),
        method: {
          en: "Community / Municipal Special Collection point or electronics retailer drop-off box — do not discard in street litter bins.",
          hi: "सामुदायिक / नगर विशेष संग्रहण बिंदु या इलेक्ट्रॉनिक्स दुकान ड्रॉप-ऑफ बॉक्स — सड़क के बिन में न फेंकें।",
          as: "সমূহীয়া / পৌৰসভাৰ বিশেষ সংগ্ৰহ কেন্দ্ৰ বা ইলেকট্ৰনিকছ দোকানৰ বাকচ — ৰাস্তাৰ বিনত নেপেলাব।"
        },
        warn: {
          en: "Public warning: Batteries, sharp shards, and electronics must never go into general public litter bins.",
          hi: "सार्वजनिक चेतावनी: बैटरी, नुकीले टुकड़े और इलेक्ट्रॉनिक्स कभी भी सामान्य सड़क बिन में न डालें।",
          as: "ৰাজহুৱা সতৰ্কতা: বেটাৰী, চোকা টুকুৰা আৰু ইলেকট্ৰনিকছ কেতিয়াও সাধাৰণ ৰাস্তাৰ বিনত নিদিব।"
        }
      }
    };
    return {
      step: map[r].step,
      method: map[r].method,
      note: LOCAL_PROFILES[r].summary,
      extraWarning: map[r].warn
    };
  }

  // Item profiles with structured single-action preparation steps (final disposal step added dynamically by profile)
  const PROFILES = {
    kitchen_scraps: {
      name: { en: "Fruit, Vegetable & Kitchen Scraps", hi: "फल, सब्जी और रसोई के छिलके", as: "ফল, পাচলি আৰু পাকঘৰৰ আৱৰ্জনা" },
      material: { en: "Raw Biodegradable Organic Matter", hi: "कच्चा जैविक / पचने योग्य पदार्थ", as: "কেঁচা পচনশীল জৈৱিক পদাৰ্থ" },
      defaultStream: "green",
      questions: [],
      steps: [
        s("Drain", "पानी निथारें", "পানী আঁতৰাওক",
          "Drain excess liquid before placing scraps in the bin.",
          "डस्टबिन में डालने से पहले अतिरिक्त पानी निथार दें।",
          "ডাষ্টবিনত পেলোৱাৰ আগতে অতিৰিক্ত পানী আঁতৰাওক।"),
        s("Remove non-organics", "अन्य सामग्री हटाएं", "অন্যান্য বস্তু আঁতৰাওক",
          "Remove plastic fruit stickers, rubber bands, or foil.",
          "फलों के प्लास्टिक स्टिकर, रबर बैंड और फॉयल अलग करें।",
          "ফলৰ প্লাষ্টিক ষ্টিকাৰ, ৰবৰ বেণ্ড আৰু ফয়েল পৃথক কৰক।"),
        s("Cut if thick", "मोटे टुकड़े काटें", "ডাঠ অংশ কাটক",
          "Chop thick stems smaller if composting on-site.",
          "खाद बनाने के लिए मोटे डंठल छोटे टुकड़ों में काट लें।",
          "কম্পোষ্ট কৰিলে ডাঠ ঠাৰিবোৰ সৰুকৈ কাটি লওক।")
      ],
      avoid: {
        en: "Avoid tying wet scraps inside plastic carry bags — bags block oxygen and spoil composting.",
        hi: "गीले कचरे को प्लास्टिक थैली में बांधकर न फेंकें — इससे हवा रुकती है।",
        as: "তিতা আৱৰ্জনা প্লাষ্টিকৰ বেগত বান্ধি নেপেলাব — ই অক্সিজেন বন্ধ কৰে।"
      },
      reuse: {
        en: "Compost raw fruit and vegetable peels with dry leaves to make nutrient-rich soil for plants.",
        hi: "कच्चे छिलकों और सूखे पत्तों से घर पर पौधों के लिए जैविक खाद बनाएं।",
        as: "কেঁচা বাকলি আৰু শুকান পাতেৰে গছৰ বাবে ঘৰুৱা পচন সাৰ বনাওক।"
      },
      env: {
        en: "When buried in mixed landfills without oxygen, wet food produces methane; separate composting or bio-processing recovers nutrients safely.",
        hi: "मिश्रित लैंडफिल में बिना ऑक्सीजन के सड़ने से मीथेन गैस बनती है; अलग करने से पोषक तत्व सुरक्षित खाद में बदलते हैं।",
        as: "মিশ্ৰিত লেণ্ডফিলত অক্সিজেন অবিহনে পচিলে মিথেন গেছ হয়; পৃথক কৰিলে পুষ্টিকৰ সাৰ উভতাই পোৱা যায়।"
      }
    },
    cooked_oily_food: {
      name: { en: "Cooked, Oily or Dairy Food Waste", hi: "पका हुआ, तैलीय या डेयरी भोजन", as: "ৰন্ধা, তেলীয়া বা গাখীৰজাত খাদ্য" },
      material: { en: "Fats, Proteins & Cooked Organics", hi: "वसा, प्रोटीन और पका जैविक पदार्थ", as: "চৰ্বি, প্ৰটিন আৰু ৰন্ধা জৈৱিক খাদ্য" },
      defaultStream: "green",
      questions: [],
      steps: [
        s("Drain oil", "तेल अलग करें", "তেল আঁতৰাওক",
          "Pour excess cooking oil into a separate sealed jar, not the sink.",
          "बचा हुआ तेल नाली के बजाय अलग ढक्कन वाले डिब्बे में इकट्ठा करें।",
          "অতিৰিক্ত তেল নলাত নেপেলাই ঢাকনি থকা সুকীয়া পাত্ৰত ৰাখক।"),
        s("Contain", "ढककर रखें", "ঢাকি ৰাখক",
          "Place solid food leftovers in a covered wet-waste container.",
          "बचे भोजन को ढक्कन वाले गीले कचरे के डिब्बे में रखें।",
          "ৰৈ যোৱা খাদ্য ঢাকনি থকা তিতা আৱৰ্জনাৰ পাত্ৰত ৰাখক।")
      ],
      avoid: {
        en: "Avoid adding oily food, meat, or dairy to open backyard compost piles — they attract pests and smell.",
        hi: "तैलीय भोजन, मांस या डेयरी को खुले घरेलू खाद के ढेर में न डालें।",
        as: "তেলীয়া খাদ্য, মাংস বা গাখীৰজাত খাদ্য খোলা ঘৰুৱা কম্পোষ্টত নিদিব।"
      },
      reuse: null,
      reuseBlockedReason: {
        en: "Home garden reuse is not recommended due to fats, odour, and rodent risk.",
        hi: "वसा और कीट-बदबू के कारण इसका घरेलू बगीचे में पुनः उपयोग अनुशंसित नहीं है।",
        as: "চৰ্বি আৰু পোক-দুৰ্গন্ধৰ আশংকাৰ বাবে ইয়াৰ পুনৰ ব্যৱহাৰ অনুচিত।"
      },
      env: {
        en: "Diverting food waste to municipal bio-digesters captures biogas and keeps fats out of urban drains.",
        hi: "भोजन कचरे को बायो-गैस संयंत्रों में भेजने से ऊर्जा बनती है और नालियाँ जाम नहीं होतीं।",
        as: "খাদ্য আৱৰ্জনা বায়'-গেছ প্ৰকল্পলৈ পঠিয়ালে শক্তি পোৱা যায় আৰু নলা বন্ধ নহয়।"
      }
    },
    garden_leaves: {
      name: { en: "Dry Leaves & Soft Garden Trimmings", hi: "सूखे पत्ते और बगीचे की पत्तियाँ", as: "শুকান পাত আৰু বাগিচাৰ সৰু আৱৰ্জনা" },
      material: { en: "Lignocellulosic Plant Matter", hi: "पौधों का जैविक रेशा", as: "উদ্ভিদৰ আঁহযুক্ত জৈৱিক পদাৰ্থ" },
      defaultStream: "green",
      questions: [],
      steps: [
        s("Sort", "पत्थर-प्लास्टिक हटाएं", "শিল-প্লাষ্টিক আঁতৰাওক",
          "Remove stones, plastic wrappers, and thorny branches.",
          "पत्तों में से पत्थर, प्लास्टिक और कांटेदार डालियाँ अलग करें।",
          "পাতৰ মাজৰ শিল, প্লাষ্টিক আৰু কাঁইটীয়া ডাল আঁতৰাওক।"),
        s("Crunch", "छोटा करें", "সৰু কৰক",
          "Crunch or tear large dry leaves so they decompose evenly.",
          "तेजी से गलने के लिए बड़े सूखे पत्तों को मसलकर छोटा करें।",
          "সোনকালে পচিবলৈ ডাঙৰ শুকান পাতবোৰ ভাঙি সৰু কৰক।")
      ],
      avoid: {
        en: "Never burn dry leaves — burning releases fine smoke (PM2.5) and destroys organic nutrients.",
        hi: "सूखे पत्तों को कभी न जलाएं — इससे जहरीला धुआँ (PM2.5) फैलता है।",
        as: "শুকান পাত কেতিয়াও নুজ্বলাব — ই বায়ুত ক্ষতিকাৰক ধোঁৱা (PM2.5) বিয়পায়।"
      },
      reuse: {
        en: "Store dry leaves to layer over wet kitchen compost or spread as moisture-saving garden mulch.",
        hi: "सूखे पत्तों को रसोई के गीले कचरे पर परत बिछाने या पौधों के मल्च के रूप में उपयोग करें।",
        as: "শুকান পাত পাকঘৰৰ তিতা কম্পোষ্টৰ ওপৰত দিবলৈ বা গছৰ গুৰিত মুলচ হিচাপে ব্যৱহাৰ কৰক।"
      },
      env: {
        en: "Composting or mulching leaves returns carbon to soil without causing open-burning air pollution.",
        hi: "पत्तों की खाद बनाने से बिना वायु प्रदूषण के मिट्टी में कार्बन वापस लौटता है।",
        as: "পাতৰ কম্পোষ্ট কৰিলে বায়ু প্ৰদূষণ নোহোৱাকৈ মাটিত কাৰ্বন ঘূৰি আহে।"
      }
    },
    cardboard_box: {
      name: { en: "Cardboard Box / Corrugated Carton", hi: "गत्ते का डिब्बा / कार्टन", as: "কাৰ্ডব'ৰ্ডৰ বাকচ" },
      material: { en: "Corrugated Cellulose Paperboard", hi: "कागज-गत्ता फाइबर", as: "কাৰ্ডব'ৰ্ড কাগজৰ আঁহ" },
      defaultStream: "blue",
      questions: ["isContaminated", "localAccepted"],
      steps: [
        s("Empty & strip", "खाली कर टेप हटाएं", "খালী কৰি টেপ আঁতৰাওক",
          "Empty the box and peel off plastic packing tape or foam.",
          "डिब्बा खाली करें और प्लास्टिक टेप या थर्माकोल निकाल दें।",
          "বাকচটো খালী কৰি প্লাষ্টিক টেপ বা ফ'ম আঁতৰাওক।"),
        s("Flatten", "चपटा करें", "চেপেটা কৰক",
          "Fold the carton completely flat to save collection space.",
          "जगह बचाने के लिए डिब्बे को पूरी तरह चपटा कर लें।",
          "ঠাই বচাবলৈ বাকচটো সম্পূৰ্ণ চেপেটা কৰি লওক।"),
        s("Keep dry", "सूखा रखें", "শুকানকৈ ৰাখক",
          "Store away from rain or wet kitchen waste until pickup.",
          "संकलन तक बारिश और गीले कचरे से दूर सूखा रखें।",
          "সংগ্ৰহ নকৰালৈকে বৰষুণ আৰু তিতা আৱৰ্জনাৰ পৰা আঁতৰত শুকানকৈ ৰাখক।")
      ],
      avoid: {
        en: "Avoid mixing food-soaked or oily cardboard with clean dry paper — grease ruins paper recycling.",
        hi: "तेल या भोजन से सना गत्ता साफ कागज रीसाइक्लिंग में न मिलाएं।",
        as: "তেল বা খাদ্য লগা কাৰ্ডব'ৰ্ড পৰিষ্কাৰ কাগজৰ লগত নিমিহলাব।"
      },
      reuse: {
        en: "Reuse sturdy cardboard boxes for home/office storage, or shred clean uncoated strips for home compost.",
        hi: "मजबूत गत्ते के डिब्बों को सामान रखने में दोबारा उपयोग करें या बिना कोटिंग वाले टुकड़े खाद में डालें।",
        as: "টান কাৰ্ডব'ৰ্ডৰ বাকচ বস্তু সজাই ৰাখিবলৈ ব্যৱহাৰ কৰক, বা প্লেইন টুকুৰা কম্পোষ্টত ব্যৱহাৰ কৰক।"
      },
      env: {
        en: "Recycling clean cardboard recovers wood fibres and reduces landfill volume and pulping energy.",
        hi: "साफ गत्ते की रीसाइक्लिंग से लकड़ी के रेशे बचते हैं और लैंडफिल भार कम होता है।",
        as: "পৰিষ্কাৰ কাৰ্ডব'ৰ্ড পুনৰ ব্যৱহাৰ কৰিলে গছৰ আঁহ ৰক্ষা হয় আৰু লেণ্ডফিলৰ বোজা কমে।"
      }
    },
    clean_paper: {
      name: { en: "Newspaper, Notebooks & Clean Paper", hi: "अखबार, कॉपी और साफ कागज", as: "বাতৰি কাকত, বহী আৰু পৰিষ্কাৰ কাগজ" },
      material: { en: "Dry Paper Fibre", hi: "सूखा कागज रेशा", as: "শুকান কাগজৰ আঁহ" },
      defaultStream: "blue",
      questions: ["isContaminated", "localAccepted"],
      steps: [
        s("Remove bindings", "पिन-कवर हटाएं", "পিন-কভাৰ আঁতৰাওক",
          "Remove metal spirals, staples, and plastic covers.",
          "धातु की स्पायरल पिन और प्लास्टिक कवर अलग कर दें।",
          "ধাতুৰ স্পাইৰেল পিন আৰু প্লাষ্টিকৰ কভাৰ আঁতৰাওক।"),
        s("Keep dry", "सूखा रखें", "শুকানকৈ ৰাখক",
          "Stack sheets flat and keep away from moisture or spills.",
          "कागज को नमी से बचाकर सूखा और साफ रखें।",
          "কাগজ সেমেকাৰ পৰা বচাই শুকানকৈ ৰাখক।")
      ],
      avoid: {
        en: "Avoid mixing wet tissues, thermal receipts, or laminated sheets into dry paper recycling.",
        hi: "गीले टिश्यू, थर्मल बिल या लेमिनेटेड कागज को सूखे कागज में न मिलाएं।",
        as: "তিতা টিছু, থাৰ্মেল ৰচিদ বা লেমিনেটেড কাগজ শুকান কাগজত নিমিহলাব।"
      },
      reuse: {
        en: "Use blank reverse sides of printed sheets for rough notes, practice work, or paper envelopes.",
        hi: "एक तरफ छपे कागज के पीछे के खाली हिस्से का उपयोग रफ नोट्स के लिए करें।",
        as: "এফালে ছপা কাগজৰ পিছফালৰ খালী অংশ ৰাফ নোট লিখিবলৈ ব্যৱহাৰ কৰক।"
      },
      env: {
        en: "Recycling clean paper reuses cellulose fibres multiple times, saving pulping water and energy.",
        hi: "साफ कागज के पुनर्चक्रण से सेल्यूलोज रेशों का कई बार उपयोग होता है और पानी बचता है।",
        as: "পৰিষ্কাৰ কাগজ পুনৰ ব্যৱহাৰ কৰিলে ছেলুল'জ আঁহ একাধিকবাৰ ব্যৱহাৰ হয় আৰু পানী ৰাহি হয়।"
      }
    },
    greasy_paper: {
      name: { en: "Greasy Pizza Box / Food-Soiled Paper", hi: "तेल लगा पिज़्ज़ा बॉक्स / गंदा कागज", as: "তেল লগা পিৎজা বাকচ / খাদ্য লগা কাগজ" },
      material: { en: "Oil-Contaminated Cellulose", hi: "तेल से दूषित कागज रेशा", as: "তেলেৰে দূষিত কাগজ" },
      defaultStream: "green",
      questions: [],
      steps: [
        s("Separate clean lid", "साफ हिस्सा अलग करें", "পৰিষ্কাৰ অংশ পৃথক কৰক",
          "Tear off any oil-free lid half so clean paper can still be recycled.",
          "यदि ऊपर का ढक्कन बिल्कुल साफ है, तो उसे फाड़कर सूखे कचरे में रखें।",
          "যদি ওপৰৰ ঢাকনিখন তেলমুক্ত হয়, তেন্তে ফালি শুকান আৱৰ্জনাত ৰাখক।"),
        s("Remove liners", "फॉयल-प्लास्टिक हटाएं", "ফয়েল-প্লাষ্টিক আঁতৰাওক",
          "Discard foil liners or plastic spacers separately.",
          "फॉयल या प्लास्टिक स्टैन्ड अलग कर दें।",
          "ফয়েল বা প্লাষ্টিকৰ অংশ পৃথককৈ পেলাওক।"),
        s("Tear soiled base", "गंदा हिस्सा फाड़ें", "লেতেৰা অংশ ফালক",
          "Tear uncoated greasy paper into smaller pieces before composting or wet handover.",
          "तेल लगे बिना प्लास्टिक परत वाले कागज को छोटे टुकड़ों में फाड़ लें।",
          "তেল লগা প্লেইন কাগজ সৰু টুকুৰাকৈ ফালি লওক।")
      ],
      avoid: {
        en: "Never put oil-stained boxes into clean dry paper recycling — oil ruins paper pulp batches.",
        hi: "तेल लगे डिब्बों को कभी भी साफ कागज रीसाइक्लिंग में न डालें।",
        as: "তেল লগা বাকচ কেতিয়াও পৰিষ্কাৰ কাগজ পুনৰ ব্যৱহাৰত নিদিব।"
      },
      reuse: null,
      reuseBlockedReason: {
        en: "Reuse is not recommended because food oil attracts pests and causes mould.",
        hi: "भोजन और तेल लगे होने के कारण इसका पुनः उपयोग उचित नहीं है।",
        as: "খাদ্য আৰু তেল লাগি থকাৰ বাবে ইয়াৰ পুনৰ ব্যৱহাৰ অনুচিত।"
      },
      env: {
        en: "Keeping greasy paper out of clean paper bales prevents entire batches of recyclables from being rejected.",
        hi: "तेल लगे कागज को अलग रखने से रीसाइक्लिंग मिल में पूरा बैच खराब होने से बचता है।",
        as: "তেল লগা কাগজ পৃথক কৰিলে কাগজৰ কাৰখানাত গোটেই লট নষ্ট হোৱাৰ পৰা ৰক্ষা পৰে।"
      }
    },
    used_tissue: {
      name: { en: "Used Tissues, Napkins & Hygiene Paper", hi: "उपयोग किए टिश्यू और नैपकिन", as: "ব্যৱহৃত টিছু আৰু নেপকিন" },
      material: { en: "Contaminated Short-Fibre Paper", hi: "संक्रमित छोटे रेशे वाला कागज", as: "দূষিত চুটি আঁহৰ কাগজ" },
      defaultStream: "red",
      questions: [],
      steps: [
        s("Fold inward", "अंदर की ओर मोड़ें", "ভিতৰলৈ ভাঁজ কৰক",
          "Fold the soiled tissue inward carefully.",
          "इस्तेमाल किए टिश्यू को अंदर की ओर सावधानी से मोड़ें।",
          "ব্যৱহৃত টিছুখিনি সাৱধানে ভিতৰলৈ ভাঁজ কৰক।"),
        s("Wrap", "लपेटें", "মেৰিয়াওক",
          "Wrap medical or nasal tissues in a small piece of scrap paper.",
          "मेडिकल या जुकाम वाले टिश्यू को सादे कागज में लपेटें।",
          "চিকিৎসা বা চৰ্দিত ব্যৱহৃত টিছু সৰু কাগজত মেৰিয়াই লওক।"),
        s("Wash hands", "हाथ धोएं", "হাত ধোৱক",
          "Wash your hands with soap after handling hygiene tissues.",
          "टिश्यू छूने के बाद साबुन से हाथ धोएं।",
          "ব্যৱহাৰৰ পিছত চাবোনেৰে হাত ধোৱক।")
      ],
      avoid: {
        en: "Avoid placing used hygiene tissues into dry paper recycling or open wet compost.",
        hi: "उपयोग किए टिश्यू को कभी भी सूखे कागज रीसाइक्लिंग या खुली खाद में न डालें।",
        as: "ব্যৱহৃত টিছু কেতিয়াও শুকান কাগজ পুনৰ ব্যৱহাৰ বা খোলা কম্পোষ্টত নিদিব।"
      },
      reuse: null,
      reuseBlockedReason: {
        en: "Single-use hygiene paper cannot be reused safely.",
        hi: "स्वच्छता कारणों से इसका पुनः उपयोग नहीं किया जा सकता।",
        as: "স্বাস্থ্যজনিত কাৰণত ইয়াক পুনৰ ব্যৱহাৰ কৰিব নোৱাৰি।"
      },
      env: {
        en: "Isolating hygiene paper protects sanitation workers from pathogens and keeps dry paper clean.",
        hi: "स्वच्छता कचरे को अलग रखने से सफाईकर्मी सुरक्षित रहते हैं और सूखा कागज साफ रहता है।",
        as: "চেনিটেৰী কাগজ পৃথক কৰিলে চাফাইকৰ্মী সুৰক্ষিত থাকে আৰু শুকান কাগজ পৰিষ্কাৰ থাকে।"
      }
    },
    plastic_bottle: {
      name: { en: "Plastic Bottle or Rigid Container", hi: "प्लास्टिक की बोतल या सख्त डिब्बा", as: "প্লাষ্টিকৰ বটল বা টান পাত্ৰ" },
      material: { en: "Rigid Polymer (e.g., PET / HDPE / PP)", hi: "सख्त प्लास्टिक (PET / HDPE / PP)", as: "টান প্লাষ্টিক (PET / HDPE / PP)" },
      defaultStream: "blue",
      questions: ["isEmpty", "isContaminated", "localAccepted"],
      steps: [
        s("Empty", "खाली करें", "খালী কৰক",
          "Pour out any leftover drink or food completely.",
          "बोतल या डिब्बे का बचा तरल या भोजन पूरी तरह खाली करें।",
          "বটল বা পাত্ৰৰ ভিতৰত থকা পদাৰ্থ সম্পূৰ্ণ খালী কৰক।"),
        s("Rinse & dry", "धोकर सुखाएं", "ধুই শুকুৱাওক",
          "Rinse briefly if sticky or oily and shake dry.",
          "चिकनाई होने पर हल्का धोकर सुखा लें।",
          "আঠা বা তেল লাগি থাকিলে সামান্য ধুই শুকুৱাই লওক।"),
        s("Crush & cap", "दबाकर ढक्कन लगाएं", "চেপেটা কৰি ঢাকনি লগাওক",
          "Squeeze flat to save space and screw the cap back on.",
          "जगह बचाने के लिए बोतल को दबाकर ढक्कन वापस लगा दें।",
          "ঠাই বচাবলৈ বটলটো চেপেটা কৰি ঢাকনিখন লগাই থওক।")
      ],
      avoid: {
        en: "Never burn plastic in the open and never discard bottles half-full of liquid.",
        hi: "प्लास्टिक को कभी न जलाएं और आधी भरी बोतलें न फेंकें।",
        as: "প্লাষ্টিক কেতিয়াও নুজ্বলাব আৰু পানী থকা বটল নেপেলাব।"
      },
      reuse: {
        en: "Clean rigid food-grade tubs can be reused for dry storage or small seedling pots.",
        hi: "साफ मजबूत डिब्बों को सूखे सामान रखने या छोटे गमले के रूप में दोबारा इस्तेमाल करें।",
        as: "পৰিষ্কাৰ টান প্লাষ্টিকৰ টেমাবোৰ শুকান বস্তু ৰাখিবলৈ বা গছৰ পুলি ৰুবলৈ ব্যৱহাৰ কৰক।"
      },
      env: {
        en: "Recovering clean rigid plastics saves virgin petroleum feedstock and reduces microplastic pollution.",
        hi: "साफ प्लास्टिक की रीसाइक्लिंग से कच्चे तेल की बचत होती है और माइक्रोप्लास्टिक प्रदूषण रुकता है।",
        as: "পৰিষ্কাৰ প্লাষ্টিক পুনৰ ব্যৱহাৰ কৰিলে পেট্ৰ'লিয়াম ৰাহি হয় আৰু মাইক্ৰ'প্লাষ্টিক প্ৰদূষণ কমে।"
      }
    },
    plastic_wrapper: {
      name: { en: "Plastic Wrapper, Packet or Film", hi: "प्लास्टिक रैपर, चिप्स पैकेट या पन्नी", as: "প্লাষ্টিকৰ ৰেপাৰ, পেকেট বা পলিথিন" },
      material: { en: "Flexible / Multi-Layer Plastic (MLP / LDPE)", hi: "लचीला / मल्टी-लेयर प्लास्टिक", as: "কোমল বা বহু-স্তৰীয় প্লাষ্টিক" },
      defaultStream: "special",
      questions: ["isContaminated", "localAccepted"],
      steps: [
        s("Shake clean", "टुकड़े झाड़ें", "গুড়ি জাৰি পেলাওক",
          "Shake out crumbs and wipe off loose residue.",
          "पैकेट के अंदर के टुकड़े झाड़कर पोंछ लें।",
          "পেকেটৰ ভিতৰৰ খাদ্যৰ গুড়ি জাৰি মচি দিয়ক।"),
        s("Keep dry", "सूखा रखें", "শুকানকৈ ৰাখক",
          "Collect dry wrappers together in a separate dry bag.",
          "सूखे रैपरों को अलग सूखे थैले में इकट्ठा रखें।",
          "শুকান ৰেপাৰবোৰ সুকীয়া শুকান মোনাত জমা ৰাখক।")
      ],
      avoid: {
        en: "Never burn snack wrappers or throw thin plastic films into wet organic waste.",
        hi: "रैपर कभी न जलाएं और पन्नी को गीले कचरे में न डालें।",
        as: "ৰেপাৰ কেতিয়াও নুজ্বলাব আৰু পলিথিন তিতা আৱৰ্জনাৰ লগত নেপেলাব।"
      },
      reuse: {
        en: "Reuse clean dry carry bags for shopping trips instead of taking new single-use bags.",
        hi: "साफ थैलियों को दोबारा खरीदारी के समय उपयोग करें।",
        as: "পৰিষ্কাৰ শুকান মোনাবোৰ বজাৰ কৰোঁতে পুনৰ ব্যৱহাৰ কৰক।"
      },
      env: {
        en: "Containing lightweight films keeps them out of storm drains, rivers, and agricultural soil.",
        hi: "हल्की पन्नी को अलग रखने से वह नालों, नदियों और मिट्टी में फैलने से रुकती है।",
        as: "পাতল পলিথিন পৃথক ৰাখিলে ই নলা, নদী আৰু মাটিত মিহলি হোৱাত বাধা পায়।"
      }
    },
    chemical_plastic: {
      name: { en: "Chemical, Pesticide or Oil Plastic Bottle", hi: "रसायन, कीटनाशक या तेल की प्लास्टिक बोतल", as: "ৰাসায়নিক, কীটনাশক বা তেলৰ প্লাষ্টিক বটল" },
      material: { en: "Hazardous-Contaminated Polymer", hi: "खतरनाक रसायन युक्त प्लास्टिक", as: "বিপজ্জনক ৰাসায়নিকযুক্ত প্লাষ্টিক" },
      defaultStream: "black",
      questions: ["isEmpty"],
      steps: [
        s("Seal cap", "ढक्कन बंद करें", "ঢাকনি বন্ধ কৰক",
          "Screw the original cap on tightly to stop spills.",
          "रिसाव रोकने के लिए असली ढक्कन कसकर बंद करें।",
          "লিক নোহোৱাকৈ মূল ঢাকনিখন টানকৈ বন্ধ কৰক।"),
        s("Keep label", "लेबल रहने दें", "লেবেল ৰাখক",
          "Leave the warning label intact so handlers know what was inside.",
          "चेतावनी लेबल न हटाएं ताकि सफाईकर्मी खतरे को पहचान सकें।",
          "সতৰ্কবাণী লেবেলখন নাফালিব যাতে সংগ্ৰহকাৰীয়ে বস্তু চিনি পায়।"),
        s("Bag separately", "अलग पैक करें", "পৃথকে পেকেট কৰক",
          "Place upright inside a separate leak-proof pouch.",
          "अलग लीक-प्रूफ थैली में सीधा रखें।",
          "সুকীয়া লিক-প্ৰুফ বেগত থিয়কৈ ৰাখক।")
      ],
      avoid: {
        en: "Do NOT rinse toxic chemicals into drains, and NEVER reuse chemical bottles for water or food.",
        hi: "जहरीले रसायन नाली में न बहाएं और इन बोतलों का उपयोग कभी पीने के पानी/भोजन के लिए न करें।",
        as: "বিষাক্ত ৰাসায়নিক নলাত নুধুৱাব আৰু এই বটল কেতিয়াও পানী বা খাদ্যৰ বাবে ব্যৱহাৰ নকৰিব।"
      },
      reuse: null,
      reuseBlockedReason: {
        en: "NEVER reuse chemical or pesticide bottles — toxic residues remain in the plastic.",
        hi: "रसायन की बोतलों का पुनः उपयोग कभी न करें — प्लास्टिक में जहरीले अवशेष रह जाते हैं।",
        as: "ৰাসায়নিক বটল কেতিয়াও পুনৰ ব্যৱহাৰ নকৰিব — প্লাষ্টিকত বিষাক্ত অংশ লাগি থাকিব পাৰে।"
      },
      env: {
        en: "Separating chemical containers prevents toxic leaching into groundwater and protects sanitation workers.",
        hi: "रासायनिक डिब्बों को अलग रखने से भूजल जहरीला होने से बचता है।",
        as: "ৰাসায়নিক পাত্ৰ পৃথক কৰিলে ভূগৰ্ভস্থ পানী দূষিত হোৱাৰ পৰা ৰক্ষা পৰে।"
      }
    },
    metal_can: {
      name: { en: "Aluminium or Steel Food/Drink Can", hi: "एल्युमिनियम या टिन का डिब्बा", as: "এলুমিনিয়াম বা টিনৰ টেমা" },
      material: { en: "Recyclable Ferrous / Non-Ferrous Metal", hi: "पुनर्चक्रण योग्य धातु", as: "পুনৰ ব্যৱহাৰযোগ্য ধাতু" },
      defaultStream: "blue",
      questions: ["isEmpty", "isContaminated", "isBroken", "localAccepted"],
      steps: [
        s("Empty & rinse", "खाली कर धोएं", "খালী কৰি ধোৱক",
          "Empty all food or drink and rinse lightly.",
          "डिब्बे को खाली करके हल्का पानी से धो लें।",
          "টেমাটো খালী কৰি সামান্য পানীৰে ধুই লওক।"),
        s("Tuck sharp lid", "नुकीला ढक्कन मोड़ें", "চোকা ঢাকনি ভাঁজ কৰক",
          "Push sharp cut lids inside the can to prevent hand cuts.",
          "हाथ कटने से बचाने के लिए नुकीले ढक्कन को अंदर की ओर मोड़ दें।",
          "হাত নাকাটিবলৈ চোকা ঢাকনি ভিতৰলৈ ভাঁজ কৰি থওক।")
      ],
      avoid: {
        en: "Do not mix batteries, electronics, or pressurised aerosol cans with food cans.",
        hi: "सामान्य धातु के डिब्बों में बैटरी, इलेक्ट्रॉनिक्स या स्प्रे कैन न मिलाएं।",
        as: "সাধাৰণ টেমাৰ লগত বেটাৰী, ইলেকট্ৰনিকছ বা স্প্ৰে কেন নিমিহলাব।"
      },
      reuse: {
        en: "Clean smooth-edged tin cans can be reused as pen holders or small herb planters.",
        hi: "बिना नुकीले किनारों वाले साफ टिन के डिब्बों को पेन होल्डर या गमले के रूप में इस्तेमाल करें।",
        as: "চোকা ধাৰ নথকা পৰিষ্কাৰ টিনৰ টেমা কলম ৰখা পাত্ৰ বা সৰু গছ ৰোৱাত ব্যৱহাৰ কৰক।"
      },
      env: {
        en: "Recycling aluminium and steel uses significantly less energy than mining and smelting new ore.",
        hi: "धातु की रीसाइक्लिंग में नए अयस्क के खनन की तुलना में बहुत कम ऊर्जा लगती है।",
        as: "ধাতু পুনৰ ব্যৱহাৰ কৰিলে নতুন খনন কৰাতকৈ বহু কম শক্তি খৰচ হয়।"
      }
    },
    aerosol_paint_can: {
      name: { en: "Aerosol Spray, Paint or Fuel Metal Can", hi: "स्प्रे, पेंट या ज्वलनशील धातु का डिब्बा", as: "স্প্ৰে, ৰং বা ৰাসায়নিক ধাতুৰ টেমা" },
      material: { en: "Pressurised / Chemical-Coated Metal", hi: "दबावयुक्त / रसायन युक्त धातु", as: "চাপযুক্ত / ৰাসায়নিক ধাতু" },
      defaultStream: "black",
      questions: ["isEmpty"],
      steps: [
        s("Keep intact", "साबुत रखें", "অক্ষত ৰাখক",
          "Leave the cap on without puncturing, crushing, or heating the can.",
          "डिब्बे को छेदे, दबाए या गर्म किए बिना ढक्कन लगा रहने दें।",
          "টেমাটো ফুটা নকৰাকৈ বা চেপেটা নকৰাকৈ ঢাকনি লগাই ৰাখক।"),
        s("Store safely", "सुरक्षित अलग रखें", "সুৰক্ষিতভাৱে পৃথকে ৰাখক",
          "Keep upright away from sunlight, stoves, and general garbage bags.",
          "धूप, आग और सामान्य कचरा बैग से दूर अलग रखें।",
          "ৰ'দ, জুই আৰু সাধাৰণ আৱৰ্জনাৰ পৰা আঁতৰত সুৰক্ষিতভাৱে ৰাখক।")
      ],
      avoid: {
        en: "NEVER puncture, crush, or incinerate pressurised cans — residual propellant can explode.",
        hi: "दबावयुक्त स्प्रे डिब्बों को कभी छेदें, जलाएं या कुचलें नहीं — विस्फोट हो सकता है।",
        as: "স্প্ৰে কেন কেতিয়াও ফুটা নকৰিব, নুজ্বলাব বা নাভাঙিব — বিস্ফোৰণ হ'ব পাৰে।"
      },
      reuse: null,
      reuseBlockedReason: {
        en: "Unsafe to reuse due to pressurised gas and toxic paint or chemical residues.",
        hi: "दबावयुक्त गैस और जहरीले रसायन के कारण इसका पुनः उपयोग खतरनाक है।",
        as: "চাপযুক্ত গেছ আৰু ৰাসায়নিক অৱশিষ্টৰ বাবে ইয়াৰ পুনৰ ব্যৱহাৰ বিপজ্জনক।"
      },
      env: {
        en: "Hazardous-stream handling prevents compactor fires and stops heavy-metal paints from polluting soil.",
        hi: "सुरक्षित निपटान से कचरा गाड़ियों में आग का खतरा टलता है और पेंट मिट्टी में नहीं मिलता।",
        as: "সুৰক্ষিত নিষ্কাশনে আৱৰ্জনা গাড়ীত জুই লগা ৰোধ কৰে আৰু ৰঙৰ বিষাক্ত ধাতু মাটিত নাযায়।"
      }
    },
    sharp_metal_scrap: {
      name: { en: "Broken Metal, Blades or Sharp Lids", hi: "टूटा धातु, ब्लेड या नुकीले ढक्कन", as: "ভগা ধাতু, ব্লেড বা চোকা ঢাকনি" },
      material: { en: "Sharp Metallic Waste", hi: "नुकीला धातु कचरा", as: "চোকা ধাতুৰ আৱৰ্জনা" },
      defaultStream: "special",
      questions: [],
      steps: [
        s("Wrap edges", "किनारे लपेटें", "ধাৰ মেৰিয়াওক",
          "Cover sharp blades or jagged edges in thick folded cardboard.",
          "नुकीले ब्लेड या किनारों को मोटे गत्ते में लपेटें।",
          "চোকা ব্লেড বা ধাৰ ডাঠ কাৰ্ডব'ৰ্ডত মেৰিয়াওক।"),
        s("Tape & label", "टेप और लेबल लगाएं", "টেপ আৰু লেবেল লগাওক",
          "Tape the wrap shut and write 'SHARP METAL' clearly outside.",
          "टेप से बंद करें और बाहर स्पष्ट लिखें ('नुकीला धातु')।",
          "টেপেৰে বন্ধ কৰি বাহিৰত স্পষ্টকৈ লিখি থওক ('চোকা ধাতু')।")
      ],
      avoid: {
        en: "Never place loose razor blades or jagged metal inside thin household bags.",
        hi: "खुले ब्लेड या नुकीला धातु कभी भी पतली कचरा थैली में न डालें।",
        as: "খোলা ব্লেড বা চোকা ধাতু কেতিয়াও পাতল বেগত নেপেলাব।"
      },
      reuse: null,
      reuseBlockedReason: {
        en: "Do not reuse rusted or sharp scrap metal due to cut and tetanus risk.",
        hi: "चोट और टिटनेस के खतरे के कारण जंग लगे या नुकीले धातु का पुनः उपयोग न करें।",
        as: "হাত কটা আৰু টিটেনাছৰ ভয় থকাৰ বাবে মামৰে ধৰা বা চোকা ধাতু পুনৰ ব্যৱহাৰ নকৰিব।"
      },
      env: {
        en: "Wrapped metal scrap can be recovered safely without injuring waste handlers.",
        hi: "सुरक्षित पैक धातु को सफाईकर्मियों को चोट पहुँचाए बिना रीसायकल किया जा सकता है।",
        as: "সুৰক্ষিতভাৱে মেৰিয়াই দিয়া ধাতু চাফাইকৰ্মীৰ ক্ষতি নোহোৱাকৈ পুনৰ ব্যৱহাৰ কৰিব পাৰি।"
      }
    },
    batteries: {
      name: { en: "Batteries (AA, Lithium-ion, Button Cells)", hi: "बैटरी (AA, लिथियम, बटन सेल)", as: "বেটাৰী (AA, লিথিয়াম, বুটাম চেল)" },
      material: { en: "Regulated Electrochemical Cell (E-Waste / Hazardous)", hi: "नियंत्रित रासायनिक सेल (ई-कचरा / खतरनाक)", as: "নিয়ন্ত্ৰিত ৰাসায়নিক কোষ (ই-আৱৰ্জনা)" },
      defaultStream: "special",
      questions: [],
      steps: [
        s("Tape terminals", "सिरों पर टेप लगाएं", "মূৰত টেপ লগাওক",
          "Cover both + and - ends with tape to prevent short-circuit sparks.",
          "शॉर्ट-सर्किट से बचने के लिए बैटरी के दोनों सिरों (+ और -) पर टेप लगाएं।",
          "শ্বৰ্ট-চাৰ্কিট ৰোধ কৰিবলৈ বেটাৰীৰ দুয়োটা মূৰত (+ আৰু -) টেপ লগাওক।"),
        s("Store dry", "सूखा अलग रखें", "শুকানকৈ ৰাখক",
          "Keep intact batteries in a dry container away from metal coins and children.",
          "बैटरी को धातु के सिक्कों और बच्चों से दूर एक सूखे डिब्बे में रखें।",
          "বেটাৰী ধাতুৰ মুদ্ৰা আৰু শিশুৰ পৰা আঁতৰত শুকান পাত্ৰত ৰাখক।")
      ],
      avoid: {
        en: "NEVER discard batteries in wet or dry bins, never crush them, and never burn them.",
        hi: "बैटरी को कभी भी गीले/सूखे डस्टबिन में न फेंकें, न तोड़ें और न जलाएं।",
        as: "বেটাৰী কেতিয়াও তিতা বা শুকান ডাষ্টবিনত নেপেলাব, নাভাঙিব আৰু নুজ্বলাব।"
      },
      reuse: null,
      reuseBlockedReason: {
        en: "Spent or swollen batteries cannot be reused; recharge only undamaged rechargeable cells.",
        hi: "खराब या फूली बैटरी का पुनः उपयोग सुरक्षित नहीं है।",
        as: "নষ্ট বা ফুলি যোৱা বেটাৰী পুনৰ ব্যৱহাৰ কৰাটো সুৰক্ষিত নহয়।"
      },
      env: {
        en: "Specialised recycling recovers metals like lithium and cobalt while preventing soil and groundwater toxicity.",
        hi: "विशेष रीसाइक्लिंग से लिथियम और कोबाल्ट सुरक्षित निकलते हैं और मिट्टी-पानी प्रदूषित नहीं होते।",
        as: "বিশেষ পুনৰ ব্যৱহাৰে লিথিয়াম আৰু ক'বাল্ট উদ্ধাৰ কৰে আৰু মাটি-পানী প্ৰদূষণ ৰোধ কৰে।"
      }
    },
    small_electronics: {
      name: { en: "Old Phones, Chargers, Cables & Small Electronics", hi: "पुराने फोन, चार्जर, केबल और इलेक्ट्रॉनिक्स", as: "পুৰণি ফোন, চাৰ্জাৰ, কেবল আৰু সৰু ইলেকট্ৰনিকছ" },
      material: { en: "Regulated Electronic Waste (WEEE)", hi: "नियंत्रित इलेक्ट्रॉनिक कचरा (ई-कचरा)", as: "নিয়ন্ত্ৰিত ইলেকট্ৰনিক আৱৰ্জনা" },
      defaultStream: "special",
      questions: [],
      steps: [
        s("Wipe data", "डेटा मिटाएं", "ডাটা মচক",
          "Back up files and factory-reset phones or storage devices.",
          "जरूरी डेटा सुरक्षित करके फोन या डिवाइस को फैक्टरी रीसेट करें।",
          "ডাটা বেকআপ লৈ ফোন বা ডিভাইচ ফেক্টৰী ৰিছেট কৰক।"),
        s("Keep intact", "साबुत रखें", "অক্ষত ৰাখক",
          "Cover cracked screens with tape and do not break open circuit boards.",
          "टूटी स्क्रीन पर टेप लगाएं और घर पर डिवाइस को न खोलें।",
          "ভগা স্ক্ৰীণত টেপ লগাওক আৰু ঘৰতে ডিভাইচ নাভাঙিব।")
      ],
      avoid: {
        en: "Never throw electronics into ordinary bins or burn cables/boards to strip copper.",
        hi: "इलेक्ट्रॉनिक्स को सामान्य डस्टबिन में न डालें और न ही तांबा निकालने के लिए केबल जलाएं।",
        as: "ইলেকট্ৰনিকছ সাধাৰণ বিনত নেপেলাব আৰু তাম উলিয়াবলৈ কেবল নুজ্বলাব।"
      },
      reuse: {
        en: "If still working, repair, donate to a school/community programme, or trade in cleanly.",
        hi: "यदि उपकरण चालू है, तो मरम्मत कराएं, दान करें या अधिकृत एक्सचेंज में दें।",
        as: "যদি এতিয়াও কাম কৰে, তেন্তে মেৰামতি কৰক, দান কৰক বা অনুমোদিত এক্সচেঞ্জত দিয়ক।"
      },
      env: {
        en: "Formal e-waste recovery extracts copper and gold safely while keeping lead and flame retardants out of dumps.",
        hi: "अधिकृत ई-कचरा रीसाइक्लिंग से तांबा सुरक्षित निकलता है और सीसा पर्यावरण में नहीं फैलता।",
        as: "অনুমোদিত ই-আৱৰ্জনা পুনৰ ব্যৱহাৰে তাম উদ্ধাৰ কৰে আৰু সীহ পৰিৱেশত বিয়পাত বাধা দিয়ে।"
      }
    },
    cfl_mercury_bulb: {
      name: { en: "CFLs, Tube Lights & Mercury Thermometers", hi: "सीएफएल बल्ब, ट्यूबलाइट और पारा थर्मामीटर", as: "চিএফএল বাল্ব, টিউবলাইট আৰু পাৰা থাৰ্ম'মিটাৰ" },
      material: { en: "Mercury-Containing Hazardous Waste", hi: "पारा युक्त खतरनाक कचरा", as: "পাৰাযুক্ত বিপজ্জনক আৱৰ্জনা" },
      defaultStream: "black",
      questions: ["isBroken"],
      steps: [
        s("Cushion", "सुरक्षित लपेटें", "সুৰক্ষিতভাৱে মেৰিয়াওক",
          "Place intact bulbs in their original sleeve or padded cardboard box.",
          "साबुत बल्ब को गत्ते के डिब्बे या अखबार में सुरक्षित रखें।",
          "ভাল বাল্ব কাৰ্ডব'ৰ্ডৰ বাকচ বা কাকতত মেৰিয়াই ৰাখক।"),
        s("Seal if broken", "टूटने पर सील करें", "ভাঙিলে বন্ধ কৰক",
          "If broken, air out the room, scoop shards with stiff paper (no vacuum), and seal in a lidded jar.",
          "टूटने पर खिड़की खोलें, वैक्यूम न चलाएं; मोटे कागज से समेटकर बंद डिब्बे में सील करें।",
          "ভাঙিলে খিৰিকী খোলক, ভেকুৱাম নচলাব; ডাঠ কাগজেৰে তুলি ঢাকনি থকা পাত্ৰত বন্ধ কৰক।"),
        s("Wash hands", "हाथ धोएं", "হাত ধোৱক",
          "Wash hands thoroughly after handling or cleaning up.",
          "संभालने या सफाई के बाद हाथ अच्छी तरह धोएं।",
          "সাৱধানে চম্ভালি উঠাৰ পিছত হাত ভালদৰে ধোৱক।")
      ],
      avoid: {
        en: "Never smash tube lights into a bin and never vacuum broken mercury glass.",
        hi: "ट्यूबलाइट को डस्टबिन में न तोड़ें और टूटे पारा बल्ब पर वैक्यूम न चलाएं।",
        as: "ডাষ্টবিনত টিউবলাইট নাভাঙিব আৰু ভগা পাৰা কাঁচত ভেকুৱাম নচলাব।"
      },
      reuse: null,
      reuseBlockedReason: {
        en: "Spent or broken CFLs and mercury items must never be reused.",
        hi: "खराब या टूटे सीएफएल और पारा वस्तुओं का पुनः उपयोग नहीं किया जा सकता।",
        as: "নষ্ট বা ভগা চিএফএল আৰু পাৰাযুক্ত বস্তু কেতিয়াও পুনৰ ব্যৱহাৰ কৰিব নালাগে।"
      },
      env: {
        en: "Preventing mercury breakage keeps toxic heavy metal out of soil, air, and aquatic food chains.",
        hi: "पारे को बिखरने से रोकने से यह जहरीली धातु मिट्टी, हवा और जल में नहीं मिलती।",
        as: "পাৰা বিয়পিবলৈ নিদিলে এই বিষাক্ত ধাতু মাটি, বায়ু আৰু পানীত মিহলি নহয়।"
      }
    },
    medicines_chemicals: {
      name: { en: "Expired Medicines, Cleaners & Paint Leftovers", hi: "एक्सपायर्ड दवाइयां, क्लीनर और पेंट", as: "ম্যাদ উকলা ঔষধ, ক্লিনাৰ আৰু ৰং" },
      material: { en: "Pharmaceutical / Chemical Hazardous Waste", hi: "दवा / रासायनिक खतरनाक कचरा", as: "ঔষধ / ৰাসায়নিক বিপজ্জনক আৱৰ্জনা" },
      defaultStream: "black",
      questions: [],
      steps: [
        s("Keep sealed", "बंद रखें", "বন্ধ ৰাখক",
          "Leave medicines or cleaners inside their original capped containers.",
          "दवाइयों या रसायनों को उनके असली बंद डिब्बे में ही रहने दें।",
          "ঔষধ বা ৰাসায়নিকবোৰ মূল ঢাকনি লগোৱা পাত্ৰতে বন্ধ কৰি ৰাখক।"),
        s("Keep label", "नाम रहने दें", "লেবেল ৰাখক",
          "Scratch out personal names if needed, but keep the medicine/chemical label visible.",
          "निजी नाम मिटा सकते हैं, पर दवा या रसायन का नाम स्पष्ट रहने दें।",
          "ব্যক্তিগত নাম মচিব পাৰিলেও ঔষধ বা ৰাসায়নিকৰ নাম স্পষ্ট ৰাখক।")
      ],
      avoid: {
        en: "Do NOT flush medicines down toilets or pour paint/cleaners down drains.",
        hi: "दवाइयों को टॉयलेट में न बहाएं और पेंट/क्लीनर नाली में न डालें।",
        as: "ঔষধ শৌচাগাৰত ফ্লাছ নকৰিব আৰু ৰং বা ক্লিনাৰ নলাত নেপেলাব।"
      },
      reuse: null,
      reuseBlockedReason: {
        en: "Expired medicines and leftover chemicals must never be reused or shared.",
        hi: "एक्सपायर्ड दवाइयों और रसायनों का पुनः उपयोग या साझा करना असुरक्षित है।",
        as: "ম্যাদ উকলা ঔষধ আৰু ৰাসায়নিক কেতিয়াও পুনৰ ব্যৱহাৰ কৰিব নালাগে।"
      },
      env: {
        en: "Keeping pharmaceuticals out of sewage helps reduce antibiotic resistance and water pollution.",
        hi: "दवाइयों को पानी में मिलने से रोकने से जल प्रदूषण और एंटीबायोटिक प्रतिरोध कम होता है।",
        as: "ঔষধ পানীত মিহলি হোৱাত বাধা দিলে জল প্ৰদূষণ আৰু এণ্টিবায়'টিক প্ৰতিৰোধ কমে।"
      }
    },
    sanitary_waste: {
      name: { en: "Diapers, Sanitary Pads, Bandages & Mask Waste", hi: "डायपर, सैनिटरी पैड, पट्टियाँ और मास्क", as: "ডাইপাৰ, চেনিটেৰী পেড, বেণ্ডেজ আৰু মাস্ক" },
      material: { en: "Domestic Sanitary / Hygiene Waste", hi: "घरेलू सैनिटरी / स्वच्छता कचरा", as: "ঘৰুৱা চেনিটেৰী / স্বাস্থ্যজনিত আৱৰ্জনা" },
      defaultStream: "red",
      questions: [],
      steps: [
        s("Fold", "मोड़ें", "ভাঁজ কৰক",
          "Fold the soiled item inward carefully.",
          "इस्तेमाल किए गए सामान को सावधानी से अंदर की ओर मोड़ें।",
          "ব্যৱহৃত সামগ্ৰী সাৱধানে ভিতৰলৈ ভাঁজ কৰক।"),
        s("Wrap", "लपेटें", "মেৰিয়াওক",
          "Wrap it securely in newspaper or an appropriate disposal pouch.",
          "इसे अखबार या उपयुक्त डिस्पोज़ल थैली में सुरक्षित रूप से लपेटें।",
          "বাতৰি কাকত বা উপযুক্ত মোনাত সুৰক্ষিতভাৱে মেৰিয়াই লওক।"),
        s("Maintain hygiene", "स्वच्छता बनाए रखें", "স্বাস্থ্যবিধি মানক",
          "Wash your hands with soap afterwards.",
          "इसके बाद अपने हाथ साबुन से अच्छी तरह धोएं।",
          "তাৰ পিছত চাবোনেৰে হাত ভালদৰে ধোৱক।")
      ],
      avoid: {
        en: "NEVER flush pads, diapers, or wipes down toilets and NEVER mix into dry recycling or wet compost.",
        hi: "पैड या डायपर को कभी टॉयलेट में न बहाएं और न ही गीले/सूखे कचरे में मिलाएं।",
        as: "পেড বা ডাইপাৰ কেতিয়াও শৌচাগাৰত ফ্লাছ নকৰিব আৰু তিতা বা শুকান আৱৰ্জনাত নিমিহলাব।"
      },
      reuse: null,
      reuseBlockedReason: {
        en: "Disposable sanitary items must never be reused for hygiene safety.",
        hi: "संक्रमण और स्वच्छता के कारण डिस्पोजेबल सैनिटरी सामान का पुनः उपयोग न करें।",
        as: "সংক্ৰমণ আৰু স্বাস্থ্যৰ সুৰক্ষাৰ বাবে এইবোৰ কেতিয়াও পুনৰ ব্যৱহাৰ কৰিব নালাগে।"
      },
      env: {
        en: "Wrapping and separating sanitary waste protects sanitation workers from biohazards and prevents sewer blockages.",
        hi: "सैनिटरी कचरे को अलग और लपेटकर देने से सफाईकर्मी सुरक्षित रहते हैं और सीवर जाम नहीं होते।",
        as: "চেনিটেৰী আৱৰ্জনা মেৰিয়াই পৃথক কৰিলে চাফাইকৰ্মী সুৰক্ষিত থাকে আৰু নলা বন্ধ নহয়।"
      }
    },
    glass_jar: {
      name: { en: "Glass Bottle or Jar", hi: "कांच की बोतल या जार", as: "কাঁচৰ বটল বা জাৰ" },
      material: { en: "Silica Glass Packaging", hi: "कांच की पैकेजिंग", as: "কাঁচৰ পেকেজিং" },
      defaultStream: "blue",
      questions: ["isEmpty", "isContaminated", "isBroken", "localAccepted"],
      steps: [
        s("Empty & rinse", "खाली कर धोएं", "খালী কৰি ধোৱক",
          "Empty contents, rinse lightly, and remove any metal lid.",
          "जार खाली करके हल्का धोएं और धातु का ढक्कन अलग करें।",
          "জাৰটো খালী কৰি ধুই লওক আৰু ধাতুৰ ঢাকনি পৃথক কৰক।"),
        s("Protect glass", "सुरक्षित रखें", "সুৰক্ষিত ৰাখক",
          "Keep intact glass cushioned so it does not shatter in transit.",
          "साबुत कांच को सुरक्षित रखें ताकि ले जाते समय न टूटे।",
          "ভাল কাঁচ কঢ়িয়াই নিওঁতে ভাঙি নোযোৱাকৈ সুৰক্ষিতকৈ ৰাখক।")
      ],
      avoid: {
        en: "Never put broken glass loose in thin bags, and never mix ceramics or mirrors with bottle glass.",
        hi: "टूटा कांच पतली थैली में खुला न डालें और सिरेमिक या आईना बोतल-कांच में न मिलाएं।",
        as: "ভগা কাঁচ পাতল বেগত খোলাকৈ নেপেলাব আৰু আইনা বা চিৰামিক কাঁচৰ বটলত নিমিহলাব।"
      },
      reuse: {
        en: "Wash intact glass jars and reuse them to store dry spices, pickles, grains, or cuttings.",
        hi: "साबुत साफ कांच के जार को मसाले, अचार या दालें रखने के लिए दोबारा उपयोग करें।",
        as: "পৰিষ্কাৰ কাঁচৰ জাৰ মছলা, আচাৰ বা শুকান খাদ্য সজাই ৰাখিবলৈ পুনৰ ব্যৱহাৰ কৰক।"
      },
      env: {
        en: "Intact glass cullet can be remelted repeatedly, reducing sand mining and furnace energy.",
        hi: "साफ कांच को बार-बार गलाकर नई बोतलें बनाई जा सकती हैं जिससे रेत और ऊर्जा बचती है।",
        as: "পৰিষ্কাৰ কাঁচ বাৰে বাৰে গলাই নতুন বটল বনালে বালি আৰু শক্তি ৰাহি হয়।"
      }
    },
    cotton_fabric: {
      name: { en: "Old Cotton Fabric, Clothes or Textiles", hi: "पुराने सूती कपड़े और वस्त्र", as: "পুৰণি কপাহী কাপোৰ আৰু বস্ত্ৰ" },
      material: { en: "Woven Textile Fibre", hi: "कपड़े का रेशा", as: "বস্ত্ৰ আঁহ" },
      defaultStream: "special",
      questions: ["isContaminated", "localAccepted"],
      steps: [
        s("Check condition", "स्थिति जांचें", "অৱস্থা চাওক",
          "Separate wearable garments from torn rags or oil-stained cloth.",
          "पहनने लायक कपड़ों को फटे या तेल लगे चीथड़ों से अलग करें।",
          "পিন্ধিব পৰা কাপোৰবোৰ ফটা বা তেল লগা কাপোৰৰ পৰা পৃথক কৰক।"),
        s("Wash & dry", "धोकर सुखाएं", "ধুই শুকুৱাওক",
          "Ensure clean textiles are completely dry before bagging.",
          "देने से पहले साफ कपड़ों को अच्छी तरह सुखा लें।",
          "দিয়াৰ আগতে পৰিষ্কাৰ কাপোৰ ভালদৰে শুকুৱাই লওক।")
      ],
      avoid: {
        en: "Never mix damp mouldy clothes or synthetic fabrics into wet waste or compost.",
        hi: "गीले फफूंद लगे या सिंथेटिक कपड़े कभी भी खाद या गीले कचरे में न डालें।",
        as: "সেমেকা বা চিন্থেটিক কাপোৰ কেতিয়াও কম্পোষ্ট বা তিতা আৱৰ্জনাত নিদিব।"
      },
      reuse: {
        en: "Cut worn-out clean cotton T-shirts or sheets into washable dusters or stitched cloth shopping bags.",
        hi: "पुराने साफ सूती कपड़ों को काटकर पोंछे, डस्टर या कपड़े के थैले बनाकर उपयोग करें।",
        as: "পুৰণি কপাহী কাপোৰ কাটি ঘৰ চাফা কৰা কাপোৰ বা বজাৰৰ মোনা চিলাই ব্যৱহাৰ কৰক।"
      },
      env: {
        en: "Reusing textiles extends fabric life and saves the high water footprint of producing new cotton.",
        hi: "कपड़ों के दोबारा उपयोग से नए कपास उत्पादन में लगने वाले भारी पानी की बचत होती है।",
        as: "কাপোৰ পুনৰ ব্যৱহাৰ কৰিলে নতুন কপাহ উৎপাদনত লগা পানী ৰাহি হয়।"
      }
    },
    mixed_inert: {
      name: { en: "Ceramics, Crockery or Mixed Inert Items", hi: "सिरेमिक, टूटे बर्तन या मिश्रित कचरा", as: "চিৰামিক, ভগা বাচন বা মিশ্ৰিত আৱৰ্জনা" },
      material: { en: "Non-Recyclable Inert / Composite Material", hi: "गैर-पुनर्चक्रण योग्य मिश्रित पदार्थ", as: "পুনৰ ব্যৱহাৰ নোহোৱা মিশ্ৰিত পদাৰ্থ" },
      defaultStream: "special",
      questions: ["isBroken"],
      steps: [
        s("Keep separate", "अलग रखें", "পৃথক ৰাখক",
          "Separate ceramics and rubble from wet food and clean recyclables.",
          "सिरेमिक और मलबे को गीले कचरे व साफ रीसाइक्लिंग से अलग रखें।",
          "চিৰামিক আৰু শিল-বালি তিতা আৱৰ্জনা আৰু পৰিষ্কাৰ পুনৰ ব্যৱহাৰযোগ্যৰ পৰা পৃথক ৰাখক।"),
        s("Wrap if sharp", "नुकीले हिस्से लपेटें", "চোকা অংশ মেৰিয়াওক",
          "Wrap broken ceramic shards in folded cardboard or newspaper.",
          "टूटे सिरेमिक के किनारों को मोटे गत्ते या अखबार में लपेटें।",
          "ভগা চিৰামিকৰ টুকুৰা ডাঠ কাৰ্ডব'ৰ্ড বা কাকতত মেৰিয়াই লওক।")
      ],
      avoid: {
        en: "Avoid throwing ceramic cups or terracotta into glass bottle recycling — ceramics contaminate melted glass.",
        hi: "सिरेमिक कप या मिट्टी के टूटे बर्तन कभी भी कांच रीसाइक्लिंग में न डालें।",
        as: "চিৰামিক বা মাটিৰ পাত্ৰ কেতিয়াও কাঁচৰ বটল পুনৰ ব্যৱহাৰত নিদিব।"
      },
      reuse: {
        en: "Chipped ceramic mugs can be reused as pen holders or drainage pieces inside plant pots.",
        hi: "पुराने सिरेमिक कप को पेन होल्डर या गमलों में जल-निकासी हेतु इस्तेमाल करें।",
        as: "পুৰণি চিৰামিক মগ কলম ৰখা বা গছৰ টাবত পানী নিষ্কাশনত ব্যৱহাৰ কৰিব পাৰি।"
      },
      env: {
        en: "Keeping ceramics out of clean glass streams preserves glass recyclability and protects workers.",
        hi: "सिरेमिक को अलग रखने से कांच रीसाइक्लिंग खराब नहीं होती और सफाईकर्मियों को चोट नहीं लगती।",
        as: "চিৰামিক পৃথক ৰাখিলে কাঁচৰ পুনৰ ব্যৱহাৰ নষ্ট নহয় আৰু চাফাইকৰ্মী সুৰক্ষিত থাকে।"
      }
    },
    empty_frame: {
      name: { en: "Empty Frame — No Item Selected", hi: "खाली फ्रेम — कोई वस्तु नहीं मिली", as: "খালী ফ্ৰেম — কোনো বস্তু পোৱা নগ'ল" },
      material: { en: "No Waste Item Detected", hi: "कोई कचरा वस्तु नहीं मिली", as: "কোনো আৱৰ্জনা চিনাক্ত হোৱা নাই" },
      defaultStream: "empty",
      questions: [],
      steps: [
        s("Place item", "वस्तु रखें", "বস্তু ৰাখক",
          "Place a single waste item in clear light on a plain background.",
          "साफ रोशनी और सादे बैकग्राउंड पर एक कचरा वस्तु रखें।",
          "পৰিষ্কাৰ পোহৰ আৰু সাধাৰণ পটভূমিত এটা আৱৰ্জনা বস্তু ৰাখক।")
      ],
      avoid: {
        en: "Avoid scanning multiple overlapping items in one frame.",
        hi: "एक फोटो में कई अलग-अलग वस्तुओं को एक साथ स्कैन न करें।",
        as: "এটা ফ্ৰেমত একেলগে বহুতো ভিন্ন বস্তু স্কেন নকৰিব।"
      },
      reuse: null,
      reuseBlockedReason: null,
      env: {
        en: "Accurate single-item identification helps avoid cross-stream contamination.",
        hi: "एक बार में एक वस्तु की सही पहचान कचरे को गलत बिन में जाने से रोकती है।",
        as: "এবাৰত এটা বস্তুৰ সঠিক চিনাক্তকৰণে আৱৰ্জনা ভুল ডাষ্টবিনত যোৱাটো ৰোধ কৰে।"
      }
    }
  };

  function canonicalCategory(label) {
    const raw = String(label || "").trim().toLowerCase();
    if (!raw) return "Others";
    const exact = MODEL_CLASSES.find(function (c) { return c.toLowerCase() === raw; });
    if (exact) return exact;
    if (raw.includes("wet") || raw.includes("organic") || raw.includes("food")) return "Wet/Organic";
    if (raw.includes("paper") || raw.includes("cardboard")) return "Paper&Cardboard";
    if (raw.includes("plastic")) return "Plastic";
    if (raw.includes("metal")) return "Metal";
    if (raw.includes("e-waste") || raw.includes("ewaste") || raw.includes("hazard")) return "E-Waste & Hazardous";
    if (raw.includes("empty")) return "Empty";
    return "Others";
  }

  function defaultItemForClass(cat, subType) {
    if (cat === "Others" && subType) {
      if (subType === "glass") return "glass_jar";
      if (subType === "textiles") return "cotton_fabric";
      if (subType === "inert") return "mixed_inert";
      return "sanitary_waste";
    }
    const list = CLASS_ITEMS[cat] || CLASS_ITEMS.Others;
    return list[0];
  }

  function evaluateDisposal(category, options) {
    const cat = canonicalCategory(category);
    const opts = options || {};
    const answers = opts.answers || {};
    const confidence = typeof opts.confidence === "number" ? opts.confidence : 1;
    const regionId = opts.region && LOCAL_PROFILES[opts.region] ? opts.region : "household";
    const localProfile = LOCAL_PROFILES[regionId];
    const itemId = opts.itemId && PROFILES[opts.itemId] ? opts.itemId : defaultItemForClass(cat, opts.subType);
    const profile = PROFILES[itemId] || PROFILES.empty_frame;

    let streamId = profile.defaultStream;
    let steps = profile.steps.slice();
    let safetyWarning = null;
    let allowReuse = Boolean(profile.reuse);
    let reuseBlockedReason = profile.reuseBlockedReason;

    // Apply conditional Q&A refinements
    if (answers.isEmpty === "no") {
      if (itemId === "chemical_plastic" || itemId === "aerosol_paint_can") {
        streamId = "black";
        safetyWarning = {
          en: "SAFETY WARNING: Container still holds hazardous contents. Keep tightly capped, do NOT pour into drains, and hand over to Domestic Hazardous Waste.",
          hi: "सुरक्षा चेतावनी: डिब्बे में अभी भी खतरनाक सामग्री है। ढक्कन बंद रखें, नाली में न बहाएं और खतरनाक कचरे में दें।",
          as: "সুৰক্ষা সতৰ্কতা: পাত্ৰটোত এতিয়াও বিপজ্জনক পদাৰ্থ আছে। ঢাকনি বন্ধ ৰাখক, নলাত নেপেলাব আৰু বিপজ্জনক আৱৰ্জনাত দিয়ক।"
        };
      } else {
        steps.unshift(s("Empty first", "पहले खाली करें", "আগতে খালী কৰক",
          "Empty remaining liquid or food before placing the container in recycling.",
          "रीसाइक्लिंग में डालने से पहले बचा तरल या भोजन पूरी तरह खाली करें।",
          "পুনৰ ব্যৱহাৰত দিয়াৰ আগতে ভিতৰৰ জুলীয়া বা খাদ্য সম্পূৰ্ণ খালী কৰক।"));
      }
    }

    if (answers.isContaminated === "yes") {
      allowReuse = false;
      reuseBlockedReason = {
        en: "Reuse is not recommended because food, oil, or chemical residue contaminates the item.",
        hi: "भोजन या तेल से गंदा होने के कारण इसका पुनः उपयोग अनुशंसित नहीं है।",
        as: "খাদ্য বা তেলেৰে লেতেৰা হোৱা বাবে ইয়াৰ পুনৰ ব্যৱহাৰ অনুচিত।"
      };
      if (itemId === "cardboard_box" || itemId === "clean_paper") {
        streamId = "green";
        steps.push(s("Separate soiled part", "गंदा हिस्सा अलग करें", "লেতেৰা অংশ পৃথক কৰক",
          "Tear greasy uncoated paper away from clean dry paper and route soiled pieces to Wet Waste.",
          "तेल लगा बिना कोटिंग वाला कागज साफ कागज से अलग कर गीले कचरे/खाद में दें।",
          "তেল লগা প্লেইন কাগজ পৰিষ্কাৰ কাগজৰ পৰা আঁতৰাই তিতা আৱৰ্জনা বা কম্পোষ্টত দিয়ক।"));
      } else if (itemId === "plastic_wrapper") {
        streamId = "special";
      } else if (itemId === "cotton_fabric") {
        streamId = "special";
      } else {
        steps.unshift(s("Wash contamination", "गंदगी धोएं", "লেতেৰা ধুই পেলাওক",
          "Rinse food or oil residue lightly so it does not spoil clean dry recyclables.",
          "सूखे रीसाइक्लिंग को खराब होने से बचाने के लिए भोजन या तेल हल्के पानी से धो लें।",
          "শুকান পুনৰ ব্যৱহাৰযোগ্য বস্তু নষ্ট নহ'বলৈ খাদ্য বা তেল সামান্য ধুই পেলাওক।"));
      }
    }

    if (answers.isBroken === "yes") {
      allowReuse = false;
      reuseBlockedReason = {
        en: "Do NOT reuse broken or sharp-edged items due to injury risk.",
        hi: "चोट के खतरे के कारण टूटी या नुकीली वस्तुओं का पुनः उपयोग न करें।",
        as: "হাত কটাৰ আশংকা থকাৰ বাবে ভগা বা চোকা বস্তু পুনৰ ব্যৱহাৰ নকৰিব।"
      };
      if (itemId === "cfl_mercury_bulb") {
        streamId = "black";
        safetyWarning = {
          en: "SAFETY WARNING (MERCURY & BROKEN GLASS): Ventilate room, wear gloves, scoop shards with stiff paper (NEVER vacuum), seal in a lidded jar, and hand over to Hazardous Waste.",
          hi: "सुरक्षा चेतावनी (पारा और टूटा कांच): खिड़की खोलें, दस्ताने पहनें, वैक्यूम न चलाएं; मोटे कागज से समेटकर बंद डिब्बे में सील करें।",
          as: "সুৰক্ষা সতৰ্কতা (পাৰা আৰু ভগা কাঁচ): খিৰিকী খোলক, ভেকুৱাম নচলাব; ডাঠ কাগজেৰে বুটলি বন্ধ পাত্ৰত ভৰাওক।"
        };
      } else {
        streamId = "special";
        safetyWarning = {
          en: "SAFETY WARNING (SHARP EDGES): Wrap broken glass or sharp metal thickly in cardboard/newspaper, tape shut, and label clearly — never put loose in bags.",
          hi: "सुरक्षा चेतावनी (नुकीले किनारे): टूटा कांच या नुकीला धातु मोटे गत्ते/अखबार में लपेटकर लेबल लगाएं — थैली में खुला न डालें।",
          as: "সুৰক্ষা সতৰ্কতা (চোকা ধাৰ): ভগা কাঁচ বা চোকা ধাতু ডাঠ কাৰ্ডব'ৰ্ডত মেৰিয়াই লেবেল লগাওক — খোলাকৈ নেপেলাব।"
        };
      }
    }

    if (answers.localAccepted === "no" && streamId === "blue") {
      streamId = "special";
    }

    // Inherent safety warnings
    if (!safetyWarning) {
      if (itemId === "batteries") {
        safetyWarning = {
          en: "SAFETY WARNING (FIRE & TOXIC METALS): Tape battery terminals (+ / -) to prevent short-circuit fires. Never place in ordinary waste bins.",
          hi: "सुरक्षा चेतावनी (आग और जहरीली धातु): शॉर्ट-सर्किट से बचने के लिए बैटरी के सिरों (+ / -) पर टेप लगाएं। सामान्य बिन में न फेंकें।",
          as: "সুৰক্ষা সতৰ্কতা (জুই আৰু বিষাক্ত ধাতু): শ্বৰ্ট-চাৰ্কিট ৰোধ কৰিবলৈ বেটাৰীৰ মূৰত (+ / -) টেপ লগাওক। সাধাৰণ বিনত নেপেলাব।"
        };
      } else if (itemId === "small_electronics") {
        safetyWarning = {
          en: "SAFETY WARNING (E-WASTE): Do not smash screens or open batteries at home. Wipe data and use an authorised e-waste drop-off.",
          hi: "सुरक्षा चेतावनी (ई-कचरा): घर पर स्क्रीन या बैटरी न तोड़ें। डेटा मिटाएं और अधिकृत ई-कचरा केंद्र में दें।",
          as: "সুৰক্ষা সতৰ্কতা (ই-আৱৰ্জনা): ঘৰতে স্ক্ৰীণ বা বেটাৰী নাভাঙিব। ডাটা মচি অনুমোদিত ই-আৱৰ্জনা কেন্দ্ৰত দিয়ক।"
        };
      } else if (itemId === "cfl_mercury_bulb") {
        safetyWarning = {
          en: "SAFETY WARNING (MERCURY): Handle gently to avoid shattering. Contains mercury; route to Domestic Hazardous Waste.",
          hi: "सुरक्षा चेतावनी (पारा): टूटने से बचाकर संभालें। इसमें पारा होता है; इसे घरेलू खतरनाक कचरे में ही दें।",
          as: "সুৰক্ষা সতৰ্কতা (পাৰা): ভাঙি নোযোৱাকৈ সাৱধানে ৰাখক। ইয়াত পাৰা থাকে; ঘৰুৱা বিপজ্জনক আৱৰ্জনাত দিয়ক।"
        };
      } else if (itemId === "chemical_plastic" || itemId === "aerosol_paint_can" || itemId === "medicines_chemicals") {
        safetyWarning = {
          en: "SAFETY WARNING (CHEMICAL / HAZARDOUS): Keep cap closed, store away from children and flames, and NEVER pour into drains or toilets.",
          hi: "सुरक्षा चेतावनी (रासायनिक खतरा): ढक्कन बंद रखें, बच्चों व आग से दूर रखें और नाली या शौचालय में न बहाएं।",
          as: "সুৰক্ষা সতৰ্কতা (ৰাসায়নিক বিপদ): ঢাকনি বন্ধ ৰাখক, শিশু আৰু জুইৰ পৰা আঁতৰাওক আৰু নলা বা শৌচাগাৰত নেপেলাব।"
        };
      } else if (itemId === "sanitary_waste" || itemId === "used_tissue") {
        safetyWarning = {
          en: "SAFETY WARNING (BIO-HYGIENE): Keep wrapped securely to protect waste handlers from infection.",
          hi: "सुरक्षा चेतावनी (स्वच्छता): सफाईकर्मियों को संक्रमण से बचाने के लिए हमेशा सुरक्षित लपेटकर ही डालें।",
          as: "সুৰক্ষা সতৰ্কতা (স্বাস্থ্য): চাফাইকৰ্মীক সংক্ৰমণৰ পৰা ৰক্ষা কৰিবলৈ সদায় সুৰক্ষিতভাৱে মেৰিয়াই দিয়ক।"
        };
      } else if (itemId === "sharp_metal_scrap") {
        safetyWarning = {
          en: "SAFETY WARNING (SHARP OBJECT): Wrap blades and jagged metal in cardboard before handover.",
          hi: "सुरक्षा चेतावनी (नुकीला कचरा): सौंपने से पहले ब्लेड या नुकीले धातु को मोटे गत्ते में लपेटें।",
          as: "সুৰক্ষা সতৰ্কতা (চোকা বস্তু): জমা দিয়াৰ আগতে ব্লেড বা চোকা ধাতু ডাঠ কাৰ্ডব'ৰ্ডত মেৰিয়াওক।"
        };
      }
    }

    // Apply contextual route for the selected Local Guidance Profile
    const contextual = getContextualRoute(streamId, itemId, regionId);
    if (streamId !== "empty") {
      // Insert Dispose / Handover step right before "Wash hands" when hygiene is the last step, otherwise append at end
      if (itemId === "sanitary_waste" || itemId === "used_tissue" || itemId === "cfl_mercury_bulb") {
        steps.splice(steps.length - 1, 0, contextual.step);
      } else {
        steps.push(contextual.step);
      }
    }

    if (contextual.extraWarning) {
      safetyWarning = safetyWarning
        ? {
            en: safetyWarning.en + " " + contextual.extraWarning.en,
            hi: safetyWarning.hi + " " + contextual.extraWarning.hi,
            as: safetyWarning.as + " " + contextual.extraWarning.as
          }
        : contextual.extraWarning;
    }

    const lowConfidenceWarning = (confidence < 0.7 && cat !== "Empty") ? {
      en: "Uncertain visual reading — please confirm the material and item type below before disposing.",
      hi: "मॉडल का विश्वास कम है — फेंकने से पहले नीचे वस्तु और सामग्री की पुष्टि कर लें।",
      as: "মডেলৰ নিশ্চিততা কম — পেলোৱাৰ আগতে তলত বস্তুৰ প্ৰকাৰ নিশ্চিত কৰক।"
    } : null;

    const co2Map = { green: 24, blue: 22, red: 6, black: 30, special: 32, empty: 0 };

    return {
      category: cat,
      itemId: itemId,
      regionId: regionId,
      localProfile: localProfile,
      localNote: contextual.note,
      availableItems: CLASS_ITEMS[cat] || CLASS_ITEMS.Others,
      itemName: profile.name,
      materialType: profile.material,
      stream: STREAMS[streamId],
      questions: (profile.questions || []).map(function (qKey) { return QUESTIONS[qKey]; }),
      steps: steps,
      disposalMethod: contextual.method,
      avoid: profile.avoid,
      safetyWarning: safetyWarning,
      lowConfidenceWarning: lowConfidenceWarning,
      reuse: allowReuse ? profile.reuse : null,
      reuseBlockedReason: !allowReuse ? reuseBlockedReason : null,
      envExplanation: profile.env,
      co2Grams: co2Map[streamId] || 15
    };
  }

  function buildSpeechScript(decision, lang) {
    const l = lang === "hi" || lang === "as" ? lang : "en";
    if (!decision) return "";
    if (decision.category === "Empty") {
      return decision.disposalMethod[l];
    }
    const item = decision.itemName[l];
    const mat = decision.materialType[l];
    const profileName = decision.localProfile.label[l];
    const stream = decision.stream.bin[l];
    const method = decision.disposalMethod[l];
    const stepsText = decision.steps.map(function (st, i) {
      const title = st.title[l] || st.title.en;
      const body = st.text[l] || st.text.en;
      if (l === "hi") return "कदम " + (i + 1) + " — " + title + ": " + body;
      if (l === "as") return "পদক্ষেপ " + (i + 1) + " — " + title + ": " + body;
      return "Step " + (i + 1) + " — " + title + ": " + body;
    }).join(" ");
    const warn = decision.safetyWarning ? decision.safetyWarning[l] : "";
    const reuse = decision.reuse ? decision.reuse[l] : "";
    const env = decision.envExplanation[l];

    if (l === "hi") {
      return (
        "पहचान: " + item + "। प्रोफ़ाइल: " + profileName + "। सामग्री: " + mat + "। " +
        "कचरा श्रेणी: " + stream + "। " +
        (warn ? warn + " " : "") +
        stepsText + " " +
        "निपटान तरीका: " + method + " " +
        (reuse ? "पुनः उपयोग: " + reuse + " " : "") +
        "पर्यावरण कारण: " + env
      );
    }
    if (l === "as") {
      return (
        "চিনাক্তকৰণ: " + item + "। স্থান: " + profileName + "। সামগ্ৰী: " + mat + "। " +
        "আৱৰ্জনাৰ ধাৰা: " + stream + "। " +
        (warn ? warn + " " : "") +
        stepsText + " " +
        "নিষ্কাশন পদ্ধতি: " + method + " " +
        (reuse ? "পুনৰ ব্যৱহাৰ: " + reuse + " " : "") +
        "পৰিৱেশগত কাৰণ: " + env
      );
    }
    return (
      "Item: " + item + ". Setting: " + profileName + ". Material: " + mat + ". " +
      "Recommended stream: " + stream + ". " +
      (warn ? warn + " " : "") +
      stepsText + " " +
      "Disposal method: " + method + " " +
      (reuse ? "Reuse suggestion: " + reuse + " " : "") +
      "Why it matters: " + env
    );
  }

  function getItemLabel(itemId, lang) {
    const p = PROFILES[itemId];
    if (!p) return itemId;
    return p.name[lang] || p.name.en;
  }

  return {
    MODEL_CLASSES: MODEL_CLASSES,
    STREAMS: STREAMS,
    LOCAL_PROFILES: LOCAL_PROFILES,
    CLASS_ITEMS: CLASS_ITEMS,
    PROFILES: PROFILES,
    QUESTIONS: QUESTIONS,
    canonicalCategory: canonicalCategory,
    evaluateDisposal: evaluateDisposal,
    buildSpeechScript: buildSpeechScript,
    getItemLabel: getItemLabel
  };
})();
