"use strict";

/**
 * WasteWise — Organic Waste Assistant Engine
 * Scientifically grounded home vs. specialised/unsuitable composting rules,
 * Green (Nitrogen) vs. Brown (Carbon) balancing, transparent RGB color-cue hints
 * (explicitly NOT fabricated neural-network labels), and EN/HI/AS translations.
 */
window.WasteWiseOrganic = (function () {
  const ITEMS = {
    banana_peel: {
      id: "banana_peel",
      type: "green",
      status: "home",
      cutSmall: true,
      name: { en: "Banana Peels", hi: "केले के छिलके", as: "কলৰ বাকলি" },
      categoryLabel: { en: "Green (Nitrogen-rich)", hi: "हरा कचरा (नाइट्रोजन युक्त)", as: "সেউজীয়া (নাইট্ৰ'জেনযুক্ত)" },
      statusLabel: {
        en: "Suitable for ordinary home composting",
        hi: "साधारण घरेलू कम्पोस्टिंग के लिए उपयुक्त",
        as: "সাধাৰণ ঘৰুৱা কম্পোষ্টিঙৰ বাবে উপযোগী"
      },
      why: {
        en: "Soft, moisture-rich fruit peel that decomposes rapidly (2–4 weeks) and adds potassium and nitrogen.",
        hi: "नरम और नमी युक्त छिलका जो जल्दी (2–4 सप्ताह में) सड़कर खाद में पोटेशियम और नाइट्रोजन जोड़ता है।",
        as: "কোমল আৰু জলীয়া অংশ থকা বাকলি যি দ্ৰুতগতিত পচে (২–৪ সপ্তাহত) আৰু পটাছিয়াম ও নাইট্ৰ'জেন যোগায়।"
      },
      prep: {
        en: "Remove any plastic price stickers before composting.",
        hi: "खाद में डालने से पहले प्लास्टिक स्टिकर हटा दें।",
        as: "কম্পোষ্টত দিয়াৰ আগতে প্লাষ্টিকৰ ষ্টিকাৰ আঁতৰাওক।"
      },
      cutAdvice: {
        en: "Yes — chop into 2–3 cm pieces to speed up decomposition.",
        hi: "हाँ — तेजी से सड़ने के लिए 2–3 सेमी के छोटे टुकड़ों में काटें।",
        as: "হয় — সোনকালে পচিবলৈ ২–৩ চে.মি. সৰু টুকুৰাকৈ কাটি লওক।"
      },
      pairing: {
        en: "Cover with 2 parts Brown material (dry leaves or shredded untreated cardboard).",
        hi: "2 भाग भूरे कचरे (सूखे पत्ते या बिना कोटिंग वाले गत्ते के टुकड़े) से ढकें।",
        as: "২ ভাগ মুগা আৱৰ্জনা (শুকান পাত বা টুকুৰা কৰা কাৰ্ডব'ৰ্ড) দি ঢাকি দিয়ক।"
      },
      moistureAir: {
        en: "Moist material — mix into the pile and turn every 5–7 days to keep air flowing and avoid fruit flies.",
        hi: "इसमें नमी अधिक होती है — मक्खियों से बचने के लिए इसे अंदर दबाएं और हर 5–7 दिन में पलटें।",
        as: "ইয়াত যথেষ্ট পানী থাকে — পোক-পৰুৱা নাহিবলৈ ভিতৰলৈ মিহলাই প্ৰতি ৫–৭ দিনত লৰাই দিয়ক।"
      }
    },
    orange_peel: {
      id: "orange_peel",
      type: "green",
      status: "home",
      cutSmall: true,
      name: { en: "Orange & Citrus Peels", hi: "संतरे / नींबू के छिलके", as: "কমলা / নেমুৰ বাকলি" },
      categoryLabel: { en: "Green (Nitrogen-rich · Acidic)", hi: "हरा कचरा (नाइट्रोजन युक्त · अम्लीय)", as: "সেউজীয়া (নাইট্ৰ'জেনযুক্ত · অম্লীয়)" },
      statusLabel: {
        en: "Suitable for ordinary home composting (in moderation)",
        hi: "साधारण घरेलू कम्पोस्टिंग के लिए उपयुक्त (सीमित मात्रा में)",
        as: "সাধাৰণ ঘৰুৱা কম্পোষ্টিঙৰ বাবে উপযোগী (পৰিমিত পৰিমাণে)"
      },
      why: {
        en: "Citrus oils (limonene) and acidity slow microbes and bother earthworms if dumped in bulk, but moderate chopped amounts compost well in aerobic piles.",
        hi: "संतरे के छिलकों में मौजूद तेल और अम्ल अधिक मात्रा में केंचुओं को नुकसान पहुँचा सकते हैं, पर छोटे टुकड़ों और सीमित मात्रा में ये अच्छी खाद बनते हैं।",
        as: "নেমু জাতীয় বাকলিত থকা তেল আৰু অম্ল বেছি হ'লে কেঁচুৰ ক্ষতি কৰিব পাৰে, কিন্তু সৰু টুকুৰাকৈ কম পৰিমাণে দিলে ভালদৰে পচে।"
      },
      prep: {
        en: "Use in moderation (avoid more than 10–15% of a worm bin); avoid in vermicompost if heavily oiled.",
        hi: "केंचुआ खाद (वर्मीकम्पोस्ट) में बहुत अधिक खट्टे छिलके न डालें।",
        as: "কেঁচু সাৰত একেলগে বেছি নেমু জাতীয় বাকলি নিদিব।"
      },
      cutAdvice: {
        en: "Yes — slice finely into small strips (1–2 cm) because citrus rind is tough and waxy.",
        hi: "हाँ — सख्त और मोमी छिलके होने के कारण इन्हें 1–2 सेमी के बारीक टुकड़ों में काटें।",
        as: "হয় — বাকলি টান হোৱা বাবে ১–২ চে.মি. সৰু টুকুৰাকৈ কাটি লওক।"
      },
      pairing: {
        en: "Balance with 2–3 parts dry Brown leaves, sawdust, or crushed eggshells to buffer acidity.",
        hi: "अम्लता संतुलित करने के लिए 2–3 भाग सूखे पत्ते या कुचले हुए अंडे के छिलके मिलाएं।",
        as: "অম্লতা কমাবলৈ ২–৩ ভাগ শুকান পাত বা গুড়ি কৰা কণীৰ বাকলি মিহলাওক।"
      },
      moistureAir: {
        en: "Keep well aerated and buried under dry browns so oils volatilise cleanly.",
        hi: "सूखे पत्तों के नीचे दबाएं और हवा का प्रवाह बनाए रखें।",
        as: "শুকান পাতৰ তলত ঢাকি ৰাখক যাতে বায়ু চলাচল ঠিক থাকে।"
      }
    },
    apple_core: {
      id: "apple_core",
      type: "green",
      status: "home",
      cutSmall: true,
      name: { en: "Apple Cores & Fruit Scraps", hi: "सेब का बचा भाग और फलों के टुकड़े", as: "আপেলৰ গুটি-অংশ আৰু ফলৰ টুকুৰা" },
      categoryLabel: { en: "Green (Nitrogen-rich)", hi: "हरा कचरा (नाइट्रोजन युक्त)", as: "সেউজীয়া (নাইট্ৰ'জেনযুক্ত)" },
      statusLabel: {
        en: "Suitable for ordinary home composting",
        hi: "साधारण घरेलू कम्पोस्टिंग के लिए उपयुक्त",
        as: "সাধাৰণ ঘৰুৱা কম্পোষ্টিঙৰ বাবে উপযোগী"
      },
      why: {
        en: "High in moisture and simple sugars that microbes break down quickly into nutrient-rich humus.",
        hi: "इसमें नमी और प्राकृतिक शर्करा होती है जिसे सूक्ष्मजीव तेजी से उपजाऊ खाद में बदल देते हैं।",
        as: "ইয়াত থকা পানী আৰু শৰ্কৰা অণুজীৱই দ্ৰুতগতিত পচাই সাৰলৈ ৰূপান্তৰিত কৰে।"
      },
      prep: {
        en: "Remove any plastic fruit stickers; bury cores inside the pile to prevent fruit flies.",
        hi: "फल का स्टिकर हटा दें और मक्खियों से बचने के लिए इसे ढेर के भीतर दबाएं।",
        as: "ফলৰ ষ্টিকাৰ আঁতৰাই পোক নাহিবলৈ কম্পোষ্টৰ ভিতৰত পুতি থওক।"
      },
      cutAdvice: {
        en: "Yes — halve or chop whole fruits/cores so they break down evenly.",
        hi: "हाँ — पूरे फल या बड़े टुकड़ों को आधा या छोटा काट लें।",
        as: "হয় — সমানে পচিবলৈ দুফাল বা সৰু টুকুৰা কৰি লওক।"
      },
      pairing: {
        en: "Pair with 2 parts Brown materials (dry leaves or torn untreated paper).",
        hi: "2 भाग सूखे पत्ते या सादे कागज के टुकड़ों के साथ मिलाएं।",
        as: "২ ভাগ শুকান পাত বা ফালি লোৱা কাগজৰ সৈতে মিহলাওক।"
      },
      moistureAir: {
        en: "Releases water as it decomposes; keep dry browns on top to absorb excess moisture.",
        hi: "सड़ते समय पानी छोड़ता है; अतिरिक्त नमी सोखने के लिए ऊपर सूखे पत्ते डालें।",
        as: "পচাৰ সময়ত পানী ওলায়; অতিৰিক্ত পানী শুহিবলৈ ওপৰত শুকান পাত দিয়ক।"
      }
    },
    veg_scraps: {
      id: "veg_scraps",
      type: "green",
      status: "home",
      cutSmall: true,
      name: { en: "Vegetable Scraps", hi: "सब्जियों के छिलके और टुकड़े", as: "শাক-পাচলিৰ বাকলি আৰু টুকুৰা" },
      categoryLabel: { en: "Green (Nitrogen-rich)", hi: "हरा कचरा (नाइट्रोजन युक्त)", as: "সেউজীয়া (নাইট্ৰ'জেনযুক্ত)" },
      statusLabel: {
        en: "Suitable for ordinary home composting",
        hi: "साधारण घरेलू कम्पोस्टिंग के लिए उपयुक्त",
        as: "সাধাৰণ ঘৰুৱা কম্পোষ্টিঙৰ বাবে উপযোগী"
      },
      why: {
        en: "Raw vegetable trimmings provide ideal nitrogen and moisture for fast, odour-free aerobic composting.",
        hi: "कच्ची सब्जियों के छिलके तेज़ और गंध-रहित खाद बनाने के लिए आदर्श नाइट्रोजन और नमी देते हैं।",
        as: "কেঁচা পাচলিৰ বাকলিয়ে দুৰ্গন্ধহীনভাৱে দ্ৰুত কম্পোষ্ট হোৱাত সহায় কৰে।"
      },
      prep: {
        en: "Use raw scraps; keep cooked, oily, or salted vegetable curries out of home compost.",
        hi: "केवल कच्ची सब्जियों के टुकड़े डालें; तेल-मसाले वाली पकी सब्जी न डालें।",
        as: "কেৱল কেঁচা পাচলিহে দিব; তেল-মছলা থকা ৰন্ধা পাচলি ঘৰুৱা কম্পোষ্টত নিদিব।"
      },
      cutAdvice: {
        en: "Yes — chop thick stems (cabbage, broccoli, cauliflower) into 2–3 cm pieces.",
        hi: "हाँ — गोभी या मोटे डंठलों को 2–3 सेमी के टुकड़ों में काटें।",
        as: "হয় — ডাঠ ঠাৰিবোৰ ২–৩ চে.মি. সৰু টুকুৰাকৈ কাটি লওক।"
      },
      pairing: {
        en: "Mix with 2 parts Brown materials (dry leaves, cocopeat, or shredded cardboard).",
        hi: "2 भाग सूखे पत्ते, कोकोपीट या गत्ते के टुकड़ों के साथ मिलाएं।",
        as: "২ ভাগ শুকান পাত, ক'ক'পিট বা কাৰ্ডব'ৰ্ডৰ সৈতে মিহলাওক।"
      },
      moistureAir: {
        en: "Turn weekly so the pile feels like a wrung-out sponge, not soggy.",
        hi: "सप्ताह में एक बार पलटें ताकि ढेर गीले स्पंज जैसा रहे, कीचड़ जैसा नहीं।",
        as: "সপ্তাহত এবাৰ লৰাই দিয়ক যাতে মিশ্ৰণটো বেছি বোকা নহয়।"
      }
    },
    potato_peel: {
      id: "potato_peel",
      type: "green",
      status: "home",
      cutSmall: true,
      name: { en: "Potato Peels", hi: "आलू के छिलके", as: "আলুৰ বাকলি" },
      categoryLabel: { en: "Green (Nitrogen-rich)", hi: "हरा कचरा (नाइट्रोजन युक्त)", as: "সেউজীয়া (নাইট্ৰ'জেনযুক্ত)" },
      statusLabel: {
        en: "Suitable for ordinary home composting",
        hi: "साधारण घरेलू कम्पोस्टिंग के लिए उपयुक्त",
        as: "সাধাৰণ ঘৰুৱা কম্পোষ্টিঙৰ বাবে উপযোগী"
      },
      why: {
        en: "Thin raw peels decompose quickly and add potassium, though thick chunks or eyes can sprout in cool piles.",
        hi: "कच्चे आलू के पतले छिलके जल्दी खाद बनते हैं, पर आँख वाले हिस्से ठंडे ढेर में उग सकते हैं।",
        as: "পাতল আলুৰ বাকলি সোনকালে পচে, যদিও গজালি ওলোৱা অংশ ঠাণ্ডা কম্পোষ্টত গজিব পাৰে।"
      },
      prep: {
        en: "Exclude visibly diseased/blighted potatoes and oily fried potato leftovers.",
        hi: "सड़े-रोगग्रस्त आलू और तले हुए तेलयुक्त आलू न डालें।",
        as: "পঁচা বা ৰোগাক্ৰান্ত আলু আৰু ভজা তেলীয়া আলু কম্পোষ্টত নিদিব।"
      },
      cutAdvice: {
        en: "Yes — cut thick peels or whole leftover pieces smaller so they heat and break down instead of sprouting.",
        hi: "हाँ — मोटे टुकड़ों को छोटा काटें ताकि वे उगने के बजाय खाद बन जाएं।",
        as: "হয় — ডাঠ টুকুৰাবোৰ সৰু কৰি কাটক যাতে গজালি নোলাই পচি যায়।"
      },
      pairing: {
        en: "Pair with 2 parts dry Brown leaves or shredded untreated paper.",
        hi: "2 भाग सूखे पत्ते या सादे कागज के टुकड़ों के साथ मिलाएं।",
        as: "২ ভাগ শুকান পাত বা কাগজৰ টুকুৰাৰ সৈতে মিহলাওক।"
      },
      moistureAir: {
        en: "Mix thoroughly so wet peels do not clump together and go anaerobic.",
        hi: "अच्छी तरह मिलाएं ताकि छिलके आपस में चिपककर बदबू न करें।",
        as: "ভালদৰে মিহলাই দিয়ক যাতে বাকলিবোৰ গোট মাৰি দুৰ্গন্ধ নকৰে।"
      }
    },
    eggshells: {
      id: "eggshells",
      type: "mineral",
      status: "home",
      cutSmall: true,
      name: { en: "Eggshells", hi: "अंडे के छिलके", as: "কণীৰ বাকলি" },
      categoryLabel: { en: "Mineral Amendment (Calcium-rich)", hi: "खनिज तत्व (कैल्शियम युक्त)", as: "খনিজ পদাৰ্থ (কেলচিয়ামযুক্ত)" },
      statusLabel: {
        en: "Suitable for ordinary home composting (crush first)",
        hi: "साधारण घरेलू कम्पोस्टिंग के लिए उपयुक्त (पीसकर डालें)",
        as: "সাধাৰণ ঘৰুৱা কম্পোষ্টিঙৰ বাবে উপযোগী (গুড়ি কৰি দিয়ক)"
      },
      why: {
        en: "Made mostly of calcium carbonate (~95%), which enriches compost and helps neutralise excess acidity, though whole shells take years to break down.",
        hi: "इनमें लगभग 95% कैल्शियम कार्बोनेट होता है जो मिट्टी को पोषण देता है; साबुत छिलके गलने में सालों लेते हैं।",
        as: "ইয়াত প্ৰায় ৯৫% কেলচিয়াম কাৰ্বনেট থাকে যি মাটিৰ গুণাগুণ বঢ়ায়; গোটা বাকলি পচিবলৈ বহুত সময় লাগে।"
      },
      prep: {
        en: "Rinse lightly to remove raw egg residue (avoiding pests/odour) and let dry.",
        hi: "बदबू व कीड़ों से बचने के लिए हल्का धोकर सुखा लें।",
        as: "দুৰ্গন্ধ বা পোক নাহিবলৈ সামান্য ধুই শুকুৱাই লওক।"
      },
      cutAdvice: {
        en: "Yes — crush or grind into coarse powder before adding to compost.",
        hi: "हाँ — डालने से पहले मसलकर या पीसकर बारीक चूर्ण बना लें।",
        as: "হয় — পেলোৱাৰ আগতে ভালদৰে গুড়ি কৰি লওক।"
      },
      pairing: {
        en: "Pairs especially well with acidic Greens such as citrus peels, coffee grounds, or tomatoes.",
        hi: "कॉफी, टमाटर या संतरे जैसे अम्लीय हरे कचरे के साथ बहुत उपयोगी है।",
        as: "কফি, বিলাহী বা কমলাৰ দৰে অম্লীয় সেউজীয়া আৱৰ্জনাৰ সৈতে মিহলালে ভাল হয়।"
      },
      moistureAir: {
        en: "Dry mineral material — adds grit that aids aeration in worm and home bins.",
        hi: "सूखी सामग्री है — ढेर में हवा के छोटे रास्ते बनाए रखने में मदद करती है।",
        as: "শুকান পদাৰ্থ — কম্পোষ্টত বায়ু চলাচলত সহায় কৰে।"
      }
    },
    tea_leaves: {
      id: "tea_leaves",
      type: "green",
      status: "home",
      cutSmall: false,
      name: { en: "Used Tea Leaves", hi: "चाय की बची हुई पत्ती", as: "ব্যৱহৃত চাহপাত" },
      categoryLabel: { en: "Green (Nitrogen-rich)", hi: "हरा कचरा (नाइट्रोजन युक्त)", as: "সেউজীয়া (নাইট্ৰ'জেনযুক্ত)" },
      statusLabel: {
        en: "Suitable for ordinary home composting",
        hi: "साधारण घरेलू कम्पोस्टिंग के लिए उपयुक्त",
        as: "সাধাৰণ ঘৰুৱা কম্পোষ্টিঙৰ বাবে উপযোগী"
      },
      why: {
        en: "Fine, nitrogen-rich plant leaves that decompose quickly and attract beneficial microbes.",
        hi: "बारीक और नाइट्रोजन से भरपूर पत्तियाँ जो जल्दी सड़कर लाभकारी सूक्ष्मजीवों को बढ़ाती हैं।",
        as: "মিহি আৰু নাইট্ৰ'জেন সমৃদ্ধ পাত যি সোনকালে পচি উপকাৰী অণুজীৱ বৃদ্ধি কৰে।"
      },
      prep: {
        en: "Important: tear open tea bags and discard plastic/nylon mesh or staples in the Blue/Dry bin — only loose leaves belong in compost.",
        hi: "सावधानी: टी-बैग फाड़कर केवल पत्ती डालें; प्लास्टिक/नायलॉन बैग और पिन को सूखे कचरे में रखें।",
        as: "সাৱধানতা: টি-বেগ ফালি কেৱল চাহপাতখিনি দিয়ক; প্লাষ্টিক বা নাইলনৰ বেগ শুকান ডাষ্টবিনত পেলাওক।"
      },
      cutAdvice: {
        en: "No cutting needed — already finely broken.",
        hi: "काटने की आवश्यकता नहीं — पहले से ही बारीक है।",
        as: "কটাৰ প্ৰয়োজন নাই — আগৰে পৰাই মিহি হৈ আছে।"
      },
      pairing: {
        en: "Mix with 1–2 parts dry Brown leaves or shredded paper so wet tea leaves do not clump.",
        hi: "1–2 भाग सूखे पत्ते या कागज के टुकड़ों के साथ मिलाएं ताकि गुच्छे न बनें।",
        as: "১–২ ভাগ শুকান পাত বা কাগজৰ সৈতে মিহলাওক যাতে গোট নামাৰে।"
      },
      moistureAir: {
        en: "Drain excess liquid/milk residue first; rinse lightly if brewed with milk and sugar.",
        hi: "यदि दूध-चीनी वाली चाय हो, तो हल्का पानी से धोकर और निचोड़कर डालें।",
        as: "গাখীৰ-চেনি দি বনোৱা হ'লে পানীৰে অলপ ধুই চেপি পেলাই দিয়ক।"
      }
    },
    coffee_grounds: {
      id: "coffee_grounds",
      type: "green",
      status: "home",
      cutSmall: false,
      name: { en: "Coffee Grounds", hi: "कॉफी के बचे हुए दाने / चूरा", as: "কফিৰ গুড়ি" },
      categoryLabel: { en: "Green (High Nitrogen)", hi: "हरा कचरा (उच्च नाइट्रोजन)", as: "সেউজীয়া (অধিক নাইট্ৰ'জেন)" },
      statusLabel: {
        en: "Suitable for ordinary home composting",
        hi: "साधारण घरेलू कम्पोस्टिंग के लिए उपयुक्त",
        as: "সাধাৰণ ঘৰুৱা কম্পোষ্টিঙৰ বাবে উপযোগী"
      },
      why: {
        en: "Rich in nitrogen (~2% N) and trace minerals; heats up compost piles efficiently when balanced with browns.",
        hi: "नाइट्रोजन (~2%) और खनिजों से भरपूर; सूखे कचरे के साथ मिलाने पर खाद बनने की प्रक्रिया तेज होती है।",
        as: "নাইট্ৰ'জেন (~২%) আৰু খনিজেৰে ভৰপূৰ; শুকান পাতৰ সৈতে মিহলালে দ্ৰুত কম্পোষ্ট হয়।"
      },
      prep: {
        en: "Unbleached paper coffee filters can go in too; plastic coffee pods must go to Dry/Blue bin.",
        hi: "बिना ब्लीच वाला पेपर फिल्टर साथ डाल सकते हैं; प्लास्टिक पॉड अलग रखें।",
        as: "কাগজৰ ফিল্টাৰ একেলগে দিব পাৰি; প্লাষ্টিকৰ পড পৃথক ৰাখক।"
      },
      cutAdvice: {
        en: "No cutting needed — fine granular texture.",
        hi: "काटने की आवश्यकता नहीं — पहले से बारीक है।",
        as: "কটাৰ প্ৰয়োজন নাই — আগৰে পৰাই গুড়ি অৱস্থাত আছে।"
      },
      pairing: {
        en: "Always mix with 2–3 parts Brown carbon material (dry leaves or cardboard) — pure grounds compact easily.",
        hi: "हमेशा 2–3 भाग सूखे पत्ते या गत्ते में मिलाएं — अकेली कॉफी हवा रोक सकती है।",
        as: "সদায় ২–৩ ভাগ শুকান পাত বা কাৰ্ডব'ৰ্ডৰ সৈতে মিহলাওক — অকল কফিয়ে বায়ু চলাচল বন্ধ কৰে।"
      },
      moistureAir: {
        en: "Spread thinly and mix well so water and oxygen circulate freely.",
        hi: "पतली परत में फैलाकर अच्छे से मिलाएं ताकि हवा और नमी बनी रहे।",
        as: "পাতলকৈ ছটিয়াই ভালদৰে মিহলাওক যাতে অক্সিজেন চলাচল হয়।"
      }
    },
    dry_leaves: {
      id: "dry_leaves",
      type: "brown",
      status: "home",
      cutSmall: true,
      name: { en: "Dry Leaves", hi: "सूखे पत्ते", as: "শুকান পাত" },
      categoryLabel: { en: "Brown (Carbon-rich)", hi: "भूरा कचरा (कार्बन युक्त)", as: "মুগা (কাৰ্বনযুক্ত)" },
      statusLabel: {
        en: "Suitable for ordinary home composting",
        hi: "साधारण घरेलू कम्पोस्टिंग के लिए उपयुक्त",
        as: "সাধাৰণ ঘৰুৱা কম্পোষ্টিঙৰ বাবে উপযোগী"
      },
      why: {
        en: "Essential carbon source (~40–80:1 C:N) that prevents foul odours, absorbs excess kitchen moisture, and creates air pockets.",
        hi: "महत्वपूर्ण कार्बन स्रोत जो बदबू रोकता है, रसोई की अतिरिक्त नमी सोखता है और ढेर में हवा बनाए रखता है।",
        as: "প্ৰয়োজনীয় কাৰ্বনৰ উৎস যি দুৰ্গন্ধ ৰোধ কৰে, অতিৰিক্ত পানী শুহে আৰু বায়ুৰ সৰু ফাক সৃষ্টি কৰে।"
      },
      prep: {
        en: "Store extra dry leaves in a sack next to your bin to layer over daily wet kitchen scraps.",
        hi: "रोज़ाना के गीले कचरे पर परत बिछाने के लिए अतिरिक्त सूखे पत्ते एक बोरी में जमा रखें।",
        as: "দৈনিক তিতা আৱৰ্জনাৰ ওপৰত দিবলৈ অতিৰিক্ত শুকান পাত বস্তাত সাঁচি ৰাখক।"
      },
      cutAdvice: {
        en: "Recommended — crunch or shred large tough leaves so they do not mat flat like wet paper.",
        hi: "सलाह — बड़े सख्त पत्तों को मसलकर छोटा करें ताकि वे चिपककर हवा न रोकें।",
        as: "পৰামৰ্শ — ডাঙৰ টান পাতবোৰ ভাঙি সৰু কৰক যাতে তিতা হ'লে গোট নামাৰে।"
      },
      pairing: {
        en: "Pair 2–3 parts dry leaves with 1 part kitchen Green waste (fruit/veg peels, coffee grounds).",
        hi: "2–3 भाग सूखे पत्तों को 1 भाग गीले रसोई कचरे के साथ मिलाएं।",
        as: "২–৩ ভাগ শুকান পাত ১ ভাগ পাকঘৰৰ সেউজীয়া আৱৰ্জনাৰ সৈতে মিহলাওক।"
      },
      moistureAir: {
        en: "Sprinkle a little water only if the whole pile feels dry like straw.",
        hi: "यदि पूरा ढेर बहुत सूखा लगे, तभी हल्का पानी छिड़कें।",
        as: "যদি গোটেই কম্পোষ্ট একেবাৰে শুকান হয়, তেতিয়াহে সামান্য পানী ছটিয়াওক।"
      }
    },
    grass_clippings: {
      id: "grass_clippings",
      type: "green",
      status: "home",
      cutSmall: false,
      name: { en: "Fresh Grass Clippings", hi: "ताज़ी कटी घास", as: "কেঁচা ঘাঁহ" },
      categoryLabel: { en: "Green (High Nitrogen)", hi: "हरा कचरा (उच्च नाइट्रोजन)", as: "সেউজীয়া (অধিক নাইট্ৰ'জেন)" },
      statusLabel: {
        en: "Suitable for ordinary home composting (thin layers)",
        hi: "साधारण घरेलू कम्पोस्टिंग के लिए उपयुक्त (पतली परत में)",
        as: "সাধাৰণ ঘৰুৱা কম্পোষ্টিঙৰ বাবে উপযোগী (পাতল তৰপত)"
      },
      why: {
        en: "Fast-heating nitrogen source, but thick wet clumps quickly lose oxygen and smell like ammonia.",
        hi: "यह तेजी से गर्मी और नाइट्रोजन देता है, पर मोटी गीली परत में हवा रुकने से बदबू आ सकती है।",
        as: "দ্ৰুত নাইট্ৰ'জেনৰ উৎস, কিন্তু ডাঠ তৰপত দিলে বায়ু নচলি দুৰ্গন্ধ হ'ব পাৰে।"
      },
      prep: {
        en: "Avoid grass treated recently with chemical herbicides/weedkillers.",
        hi: "हाल ही में रासायनिक खरपतवारनाशी छिड़की गई घास का उपयोग न करें।",
        as: "শেহতীয়াকৈ ৰাসায়নিক কীটনাশক বা অপতৃণনাশক ছটিওৱা ঘাঁহ নিদিব।"
      },
      cutAdvice: {
        en: "No cutting needed — already mowed into small blades.",
        hi: "काटने की आवश्यकता नहीं — कटी हुई घास पहले से छोटी है।",
        as: "কটাৰ প্ৰয়োজন নাই — ঘাঁহ আগৰে পৰাই সৰু।"
      },
      pairing: {
        en: "Mix 1 part grass clippings with 2–3 parts Brown dry leaves or straw/cardboard.",
        hi: "1 भाग घास को 2–3 भाग सूखे पत्ते या गत्ते के साथ अच्छी तरह मिलाएं।",
        as: "১ ভাগ ঘাঁহ ২–৩ ভাগ শুকান পাত বা কাৰ্ডব'ৰ্ডৰ সৈতে ভালদৰে মিহলাওক।"
      },
      moistureAir: {
        en: "Spread in thin layers (<5 cm) or let wilt for a day before adding to prevent slimy matting.",
        hi: "5 सेमी से पतली परत में डालें या 1 दिन धूप में हल्का सुखाकर मिलाएं।",
        as: "৫ চে.মি.তকৈ পাতলকৈ দি মিহলাওক যাতে সেমেকি লেতেৰা নহয়।"
      }
    },
    garden_waste: {
      id: "garden_waste",
      type: "brown",
      status: "specialised",
      cutSmall: true,
      name: { en: "Small Garden Waste & Twigs", hi: "बगीचे की टहनियाँ और सख्त डंठल", as: "বাগিচাৰ সৰু ডাল আৰু ঠাৰি" },
      categoryLabel: { en: "Brown (High Carbon · Woody)", hi: "भूरा कचरा (उच्च कार्बन · कठोर)", as: "মুগা (অধিক কাৰ্বন · টান)" },
      statusLabel: {
        en: "Requires specialised composting (shredding / hot pile)",
        hi: "विशेष कम्पोस्टिंग की आवश्यकता (कतरन / गर्म ढेर)",
        as: "বিশেষ কম্পোষ্টিঙৰ প্ৰয়োজন (কুটা বা উচ্চ তাপ)"
      },
      why: {
        en: "Woody stems contain tough lignin that takes 6–18 months in an ordinary home bin unless shredded or processed in a hot/community compost windrow.",
        hi: "लकड़ी जैसी टहनियों में लिग्निन होता है जो सामान्य घरेलू बिन में गलने में 6–18 महीने लेता है; इसके लिए श्रेडर या बड़े गर्म ढेर की जरूरत होती है।",
        as: "টান ডালত থকা লিগনিন সাধাৰণ ঘৰুৱা কম্পোষ্টত পচিবলৈ ৬–১৮ মাহ লাগে; এইবোৰ টুকুৰা কৰি বা ডাঙৰ গৰম পাইলত দিলেহে সোনকালে পচে।"
      },
      prep: {
        en: "Keep diseased plants, thorny branches, and thick logs out of small home bins; use municipal green-waste collection if unshredded.",
        hi: "रोगग्रस्त पौधे और मोटी लकड़ी घरेलू बिन में न डालें; बिना कटी मोटी टहनियाँ नगर निकाय को दें।",
        as: "ৰোগাক্ৰান্ত গছ আৰু ডাঠ ডাল ঘৰুৱা কম্পোষ্টত নিদিব; পৌৰসভাৰ সেউজ আৱৰ্জনা সংগ্ৰহকাৰীক দিয়ক।"
      },
      cutAdvice: {
        en: "Yes — clip soft twigs under pencil thickness into 2–3 cm bits; thick branches need mechanical shredding.",
        hi: "हाँ — पेंसिल से पतली टहनियों को 2–3 सेमी में काटें; मोटी डालों को मशीन से कुतरना पड़ता है।",
        as: "হয় — পেন্সিলতকৈ পাতল ডাল ২–৩ চে.মি.কৈ কাটক; ডাঠ ডালৰ বাবে শ্ৰেডিং প্ৰয়োজন।"
      },
      pairing: {
        en: "Small clipped twigs at the bottom of a bin improve drainage and airflow under wet Greens.",
        hi: "बिन के तले में छोटी टहनियाँ बिछाने से नीचे से हवा और पानी निकासी बेहतर होती है।",
        as: "কম্পোষ্টৰ তলত সৰু ডাল দিলে তলৰ পৰা বায়ু চলাচল আৰু পানী নিষ্কাশন ভাল হয়।"
      },
      moistureAir: {
        en: "Very dry and airy — balance with wet Greens and keep moist if composting shredded wood.",
        hi: "बहुत सूखा होता है — गीले हरे कचरे के साथ नमी संतुलित करें।",
        as: "বহুত শুকান — তিতা সেউজীয়া আৱৰ্জনাৰ সৈতে মিহলাই আৰ্দ্ৰতা বজাই ৰাখক।"
      }
    },
    untreated_cardboard: {
      id: "untreated_cardboard",
      type: "brown",
      status: "home",
      cutSmall: true,
      name: { en: "Untreated Cardboard & Dry Paper", hi: "बिना कोटिंग वाला गत्ता और सूखा कागज", as: "সাধাৰণ কাৰ্ডব'ৰ্ড আৰু শুকান কাগজ" },
      categoryLabel: { en: "Brown (Carbon-rich)", hi: "भूरा कचरा (कार्बन युक्त)", as: "মুগা (কাৰ্বনযুক্ত)" },
      statusLabel: {
        en: "Suitable for ordinary home composting (if uncoated)",
        hi: "साधारण घरेलू कम्पोस्टिंग के लिए उपयुक्त (बिना प्लास्टिक परत)",
        as: "সাধাৰণ ঘৰুৱা কম্পোষ্টিঙৰ বাবে উপযোগী (প্লাষ্টিকৰ আৱৰণ নথকা)"
      },
      why: {
        en: "Plain corrugated cardboard and unbleached paper are pure cellulose carbon that soak up kitchen liquid and balance nitrogen-rich Greens.",
        hi: "सादा गत्ता और बिना चमक वाला कागज शुद्ध कार्बन है जो रसोई की नमी सोखकर नाइट्रोजन को संतुलित करता है।",
        as: "সাধাৰণ কাৰ্ডব'ৰ্ড আৰু প্লেইন কাগজ শুদ্ধ কাৰ্বন যি পানী শুহি নাইট্ৰ'জেনৰ ভাৰসাম্য ৰক্ষা কৰে।"
      },
      prep: {
        en: "Remove plastic tape, staples, and glossy/waxed coatings; clean dry cardboard can also go to the Blue Bin for paper recycling.",
        hi: "प्लास्टिक टेप, पिन और चमकदार/मोम वाली परत हटा दें; साफ सूखा गत्ता नीले डस्टबिन में रीसायकल भी हो सकता है।",
        as: "প্লাষ্টিক টেপ, পিন আৰু চিকমিকিয়া আৱৰণ আঁতৰাওক; পৰিষ্কাৰ কাৰ্ডব'ৰ্ড নীলা ডাষ্টবিনতো দিব পাৰি।"
      },
      cutAdvice: {
        en: "Yes — tear or shred into 2–4 cm strips and lightly dampen before mixing.",
        hi: "हाँ — 2–4 सेमी की पट्टियों में फाड़ें और हल्का गीला करके मिलाएं।",
        as: "হয় — ২–৪ চে.মি. টুকুৰাকৈ ফালি অলপ তিয়াই মিহলাওক।"
      },
      pairing: {
        en: "Pair 2 parts shredded cardboard with 1 part wet fruit/vegetable scraps.",
        hi: "2 भाग कटे गत्ते को 1 भाग गीले फल-सब्जी के कचरे में मिलाएं।",
        as: "২ ভাগ ফালি লোৱা কাৰ্ডব'ৰ্ড ১ ভাগ তিতা ফল-পাচলিৰ সৈতে মিহলাওক।"
      },
      moistureAir: {
        en: "Fluffs up dense kitchen piles and prevents foul smells.",
        hi: "ढेर को हवादार बनाता है और बदबू से बचाता है।",
        as: "কম্পোষ্টত বায়ু চলাচল বঢ়ায় আৰু দুৰ্গন্ধ ৰোধ কৰে।"
      }
    },
    meat_dairy_oily: {
      id: "meat_dairy_oily",
      type: "unsuitable",
      status: "not_recommended",
      cutSmall: false,
      name: { en: "Meat, Dairy, Bones & Oily Food", hi: "मांस, डेयरी, हड्डियाँ और तैलीय भोजन", as: "মাংস, গাখীৰজাত খাদ্য, হাড় আৰু তেলীয়া খাদ্য" },
      categoryLabel: { en: "Unsuitable for Home Pile", hi: "घरेलू खाद के लिए अनुपयुक्त", as: "ঘৰুৱা কম্পোষ্টৰ বাবে অনুপযোগী" },
      statusLabel: {
        en: "Not recommended for ordinary home composting",
        hi: "साधारण घरेलू कम्पोस्टिंग के लिए अनुशंसित नहीं",
        as: "সাধাৰণ ঘৰুৱা কম্পোষ্টিঙৰ বাবে উপযুক্ত নহয়"
      },
      why: {
        en: "Fats, proteins, and bones decompose slowly in cool home piles, turn rancid, attract rats/flies, and can harbour harmful pathogens. Hand over in the municipal Green Bin for industrial bio-methanation or high-temperature processing.",
        hi: "तेल, मांस और दूध घरेलू ठंडे ढेर में सड़कर बदबू, चूहे, मक्खियाँ और हानिकारक रोगाणु पैदा करते हैं। इन्हें नगर निकाय की गीले कचरे (हरे डस्टबिन) गाड़ी में दें।",
        as: "মাংস, তেল আৰু গাখীৰজাত খাদ্যই ঘৰুৱা কম্পোষ্টত দুৰ্গন্ধ, এন্দুৰ, মাখি আৰু বেক্টেৰিয়া বঢ়ায়। ইয়াক পৌৰসভাৰ সেউজীয়া ডাষ্টবিনত দিয়ক।"
      },
      prep: {
        en: "Drain excess oil/gravy and place in a covered municipal Green Bin (or sealed bokashi/industrial organic unit if available locally).",
        hi: "अतिरिक्त तेल निकालकर ढक्कन वाले हरे डस्टबिन में नगर निकाय संकलन के लिए रखें।",
        as: "অতিৰিক্ত তেল আঁতৰাই ঢাকনি থকা সেউজীয়া ডাষ্টবিনত পৌৰসভাৰ সংগ্ৰহৰ বাবে ৰাখক।"
      },
      cutAdvice: {
        en: "Do not add to open/backyard home compost bins.",
        hi: "खुले घरेलू कम्पोस्ट बिन में बिल्कुल न डालें।",
        as: "ঘৰুৱা কম্পোষ্ট বিনত একেবাৰে নিদিব।"
      },
      pairing: {
        en: "Only specialised high-heat industrial facilities, anaerobic digesters, or sealed Bokashi pre-fermentation handle these safely.",
        hi: "केवल औद्योगिक बायो-मिथेनेशन प्लांट या विशेष सील्ड बोकाशी प्रणाली ही इन्हें सुरक्षित पचा सकती है।",
        as: "কেৱল ডাঙৰ বায়'-গেছ প্ৰকল্প বা বিশেষ ব'কাছি পদ্ধতিয়েহে ইয়াক সুৰক্ষিতভাৱে পচাব পাৰে।"
      },
      moistureAir: {
        en: "Keep separate from home garden compost to prevent anaerobic rot.",
        hi: "सड़न और दुर्गंध रोकने के लिए घरेलू बगीचा खाद से अलग रखें।",
        as: "পঁচা দুৰ্গন্ধ নহ'বলৈ ঘৰুৱা বাগিচাৰ কম্পোষ্টৰ পৰা আঁতৰত ৰাখক।"
      }
    },
    bioplastic_compostable: {
      id: "bioplastic_compostable",
      type: "unsuitable",
      status: "specialised",
      cutSmall: false,
      name: { en: "Compostable Bio-Plastic (PLA)", hi: "कम्पोस्टेबल बायो-प्लास्टिक (PLA)", as: "কম্পোষ্টেবল বায়'-প্লাষ্টিক (PLA)" },
      categoryLabel: { en: "Industrial Compostable Only", hi: "केवल औद्योगिक कम्पोस्टिंग योग्य", as: "কেৱল উদ্যোগিক কম্পোষ্টযোগ্য" },
      statusLabel: {
        en: "Requires specialised composting",
        hi: "विशेष / औद्योगिक कम्पोस्टिंग की आवश्यकता",
        as: "বিশেষ / উদ্যোগিক কম্পোষ্টিঙৰ প্ৰয়োজন"
      },
      why: {
        en: "Certified compostable bioplastics (like PLA cups or bags) require sustained 55–65°C industrial composting conditions and rarely break down in cool backyard bins.",
        hi: "बायो-प्लास्टिक कप या थैलियों को गलने के लिए 55–65°C तापमान वाले औद्योगिक संयंत्र की जरूरत होती है; घरेलू बिन में ये नहीं गलते।",
        as: "বায়'-প্লাষ্টিক কাপ বা মোনা পচিবলৈ ৫৫–৬৫ ডিগ্ৰী চেলছিয়াছৰ উদ্যোগিক কম্পোষ্ট প্ৰয়োজন; ঘৰুৱা বিনত এইবোৰ নগলে।"
      },
      prep: {
        en: "Check for CPCB/IS 17088 certification and follow local ULB guidance instead of tossing into a home compost pot.",
        hi: "CPCB / IS 17088 प्रमाणन जांचें और घरेलू मटके/बिन में डालने के बजाय स्थानीय निकाय नियमों का पालन करें।",
        as: "CPCB / IS 17088 প্ৰমাণপত্ৰ চাওক আৰু ঘৰুৱা পাত্ৰত নিদি স্থানীয় পৌৰসভাৰ নিয়ম মানি চলক।"
      },
      cutAdvice: {
        en: "Do not shred into ordinary home compost — it leaves persistent plastic fragments.",
        hi: "साधारण घरेलू खाद में न काटें — इसके टुकड़े मिट्टी में बचे रह जाते हैं।",
        as: "সাধাৰণ ঘৰুৱা কম্পোষ্টত নাকাটিব — ইয়াৰ টুকুৰা মাটিত থাকি যায়।"
      },
      pairing: {
        en: "Route via authorised municipal compostable collection where available.",
        hi: "उपलब्ध होने पर अधिकृत नगरपालिका संग्रहण के माध्यम से भेजें।",
        as: "উপলব্ধ হ'লে অনুমোদিত পৌৰসভাৰ সংগ্ৰহ ব্যৱস্থাৰে পঠিয়াওক।"
      },
      moistureAir: {
        en: "Requires controlled industrial moisture and thermophilic heat.",
        hi: "नियंत्रित औद्योगिक नमी और उच्च तापमान की आवश्यकता होती है।",
        as: "নিয়ন্ত্ৰিত আৰ্দ্ৰতা আৰু উচ্চ উদ্যোগিক তাপমাত্ৰাৰ প্ৰয়োজন।"
      }
    }
  };

  const EDUCATION = {
    en: {
      title: "How Home Composting Works",
      cards: [
        { num: "01", heading: "Microorganisms Do the Work", body: "Aerobic bacteria, fungi, and actinomycetes digest organic scraps into dark, earthy humus—releasing heat, water vapour, and CO₂ without foul smells." },
        { num: "02", heading: "Green vs. Brown Balance", body: "Aim for roughly 2–3 parts Brown (carbon-rich dry leaves, cardboard) to 1 part Green (nitrogen-rich kitchen scraps). Carbon provides energy & airflow; nitrogen fuels microbes." },
        { num: "03", heading: "Moisture & Aeration", body: "Keep the pile as damp as a wrung-out sponge (~50% moisture) and turn it every 5–7 days so oxygen reaches the core and stops anaerobic rotting." },
        { num: "04", heading: "How Compost Benefits Soil", body: "Finished compost improves soil structure, holds rainwater during dry spells, feeds plant roots slowly, and reduces methane emissions from landfills." }
      ]
    },
    hi: {
      title: "घरेलू कम्पोस्टिंग कैसे काम करती है",
      cards: [
        { num: "01", heading: "सूक्ष्मजीवों की भूमिका", body: "ऑक्सीजन की उपस्थिति में बैक्टीरिया और कवक गीले कचरे को पचाकर भूरी, उपजाऊ खाद (ह्यूमस) बनाते हैं, वह भी बिना बदबू के।" },
        { num: "02", heading: "हरा बनाम भूरा संतुलन", body: "लगभग 2–3 भाग भूरा कचरा (कार्बन: सूखे पत्ते, गत्ता) और 1 भाग हरा कचरा (नाइट्रोजन: फल-सब्जी के छिलके) मिलाएं।" },
        { num: "03", heading: "नमी और हवा (ऑक्सीजन)", body: "ढेर में नमी निचोड़े हुए स्पंज जैसी (~50%) रखें और हर 5–7 दिन में पलटें ताकि ऑक्सीजन भीतर पहुंचे और सड़न न हो।" },
        { num: "04", heading: "मिट्टी को लाभ", body: "तैयार खाद मिट्टी की जल-धारण क्षमता बढ़ाती है, पौधों को धीरे-धीरे पोषण देती है और लैंडफिल से निकलने वाली मीथेन गैस रोकती है।" }
      ]
    },
    as: {
      title: "ঘৰুৱা কম্পোষ্টিঙে কেনেদৰে কাম কৰে",
      cards: [
        { num: "01", heading: "অণুজীৱৰ ভূমিকা", body: "বায়বীয় বেক্টেৰিয়া আৰু ভেঁকুৰে পেলনীয়া জৈৱিক বস্তু হজম কৰি দুৰ্গন্ধ নোহোৱাকৈ ক'লা, উৰ্বৰ পচন সাৰলৈ ৰূপান্তৰিত কৰে।" },
        { num: "02", heading: "সেউজীয়া আৰু মুগাৰ ভাৰসাম্য", body: "প্ৰায় ২–৩ ভাগ মুগা আৱৰ্জনা (কাৰ্বন: শুকান পাত, কাৰ্ডব'ৰ্ড) আৰু ১ ভাগ সেউজীয়া আৱৰ্জনা (নাইট্ৰ'জেন: পাচলিৰ বাকলি) মিহলাওক।" },
        { num: "03", heading: "আৰ্দ্ৰতা আৰু বায়ু চলাচল", body: "কম্পোষ্টৰ জলীয়া ভাব চেপা স্পঞ্জৰ দৰে (~৫০%) ৰাখক আৰু প্ৰতি ৫–৭ দিনত লৰাই দিয়ক যাতে অক্সিজেন ভিতৰলৈ যায়।" },
        { num: "04", heading: "মাটিৰ বাবে উপকাৰিতা", body: "পচন সাৰে মাটিৰ গঠন উন্নত কৰে, বৰষুণৰ পানী ধৰি ৰাখে, গছক পুষ্টি দিয়ে আৰু লেণ্ডফিলৰ মিথেন গেছ কমায়।" }
      ]
    }
  };

  /**
   * Transparent RGB color-cue heuristic on the center of the image.
   * Explicitly labeled as a rough visual suggestion (NOT a neural-network species classifier).
   */
  function analyzeColorCue(imageEl) {
    try {
      const w = 48, h = 48;
      const canvas = document.createElement("canvas");
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(imageEl, 0, 0, w, h);
      const data = ctx.getImageData(12, 12, 24, 24).data;
      let rSum = 0, gSum = 0, bSum = 0;
      const n = data.length / 4;
      for (let i = 0; i < data.length; i += 4) {
        rSum += data[i]; gSum += data[i + 1]; bSum += data[i + 2];
      }
      const r = rSum / n, g = gSum / n, b = bSum / n;
      const brightness = (r + g + b) / 3;

      if (g > r + 15 && g > b + 15) return ["grass_clippings", "veg_scraps"];
      if (r > 180 && g > 140 && b < 95) return ["banana_peel", "orange_peel"];
      if (r > 165 && g > 85 && g < 150 && b < 75) return ["orange_peel", "veg_scraps"];
      if (brightness < 75) return ["coffee_grounds", "tea_leaves"];
      if (brightness > 195 && Math.abs(r - g) < 18 && Math.abs(g - b) < 18) return ["eggshells", "untreated_cardboard"];
      if (r > g && g > b && brightness < 165) return ["dry_leaves", "potato_peel", "garden_waste"];
      return ["veg_scraps", "banana_peel"];
    } catch (_) {
      return ["veg_scraps"];
    }
  }

  function buildOrganicSpeech(item, lang) {
    if (!item) return "";
    const l = lang === "hi" || lang === "as" ? lang : "en";
    if (l === "hi") {
      return (
        item.name.hi + "। श्रेणी: " + item.categoryLabel.hi + "। " +
        "स्थिति: " + item.statusLabel.hi + "। " +
        item.why.hi + " " +
        "तैयारी: " + item.prep.hi + " " +
        item.cutAdvice.hi + " " +
        "मिश्रण: " + item.pairing.hi
      );
    }
    if (l === "as") {
      return (
        item.name.as + "। শ্ৰেণী: " + item.categoryLabel.as + "। " +
        "অৱস্থা: " + item.statusLabel.as + "। " +
        item.why.as + " " +
        "প্ৰস্তুতি: " + item.prep.as + " " +
        item.cutAdvice.as + " " +
        "মিহলোৱাৰ নিয়ম: " + item.pairing.as
      );
    }
    return (
      item.name.en + ". Category: " + item.categoryLabel.en + ". " +
      "Compostability: " + item.statusLabel.en + ". " +
      item.why.en + " " +
      "Preparation: " + item.prep.en + " " +
      item.cutAdvice.en + " " +
      "Pairing: " + item.pairing.en
    );
  }

  return {
    ITEMS: ITEMS,
    EDUCATION: EDUCATION,
    analyzeColorCue: analyzeColorCue,
    buildOrganicSpeech: buildOrganicSpeech
  };
})();
