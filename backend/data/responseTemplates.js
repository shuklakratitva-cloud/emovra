/**
 * The only things a volunteer can send.
 * Add templates here; the app reads this list from GET /api/volunteer/templates.
 */
const TEMPLATES = {
  TELEMANAS_CARD: {
    label: "Tele-MANAS card + counsellor hours",
    lang: ["en", "hi", "hinglish"],
    body: {
      en: "Tele-MANAS is free and open 24/7 on 14416. Our school counsellor is available Monday to Friday, 11:00 to 13:00.",
      hi: "टेली-मानस 14416 पर मुफ़्त है और चौबीसों घंटे उपलब्ध है। स्कूल काउंसलर सोमवार से शुक्रवार, 11:00 से 13:00 तक उपलब्ध हैं।",
      hinglish:
        "Tele-MANAS 14416 par free hai aur 24/7 available hai. School counsellor Monday se Friday, 11:00 se 13:00 tak milte hain.",
    },
  },
  KIRAN_CARD: {
    label: "Kiran helpline card",
    lang: ["en", "hi", "hinglish"],
    body: {
      en: "Kiran is a free national helpline on 1800-599-0019, open 24/7, in several languages.",
      hi: "किरण एक मुफ़्त राष्ट्रीय हेल्पलाइन है, 1800-599-0019, चौबीसों घंटे, कई भाषाओं में।",
      hinglish:
        "Kiran ek free national helpline hai, 1800-599-0019, 24/7 khuli rehti hai, kai bhashaon mein.",
    },
  },
  GROUNDING_SHEET: {
    label: "Grounding exercises sheet",
    lang: ["en", "hi", "hinglish"],
    body: {
      en: "Here is a short grounding sheet you can use right now. It takes about three minutes.",
      hi: "यह एक छोटी ग्राउंडिंग शीट है जिसे आप अभी इस्तेमाल कर सकते हैं। इसमें लगभग तीन मिनट लगते हैं।",
      hinglish:
        "Yeh ek chhoti grounding sheet hai jo aap abhi use kar sakte ho. Isme lagbhag teen minute lagte hain.",
    },
  },
  EXAM_PRESSURE: {
    label: "Exam pressure guide + drop-in",
    lang: ["en", "hi", "hinglish"],
    body: {
      en: "Here is our exam pressure guide. There is also a drop-in session in the library every Monday, no booking needed.",
      hi: "यह हमारी परीक्षा-दबाव गाइड है। हर सोमवार लाइब्रेरी में ड्रॉप-इन सेशन भी होता है, बुकिंग की ज़रूरत नहीं।",
      hinglish:
        "Yeh hamari exam pressure guide hai. Har Monday library mein drop-in session bhi hota hai, booking ki zaroorat nahi.",
    },
  },
  BULLYING_STEPS: {
    label: "Bullying reporting steps",
    lang: ["en", "hi", "hinglish"],
    body: {
      en: "Here are the steps for reporting bullying, including what happens at each stage and who sees it.",
      hi: "बदमाशी की शिकायत करने के चरण यहाँ दिए गए हैं, हर चरण में क्या होता है और कौन देखता है।",
      hinglish:
        "Bullying report karne ke steps yahan hain, har stage par kya hota hai aur kaun dekhta hai.",
    },
  },
};

export default TEMPLATES;
