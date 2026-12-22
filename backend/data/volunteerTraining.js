/**
 * Training every volunteer finishes before they can take a ticket.
 * Five short lessons, then a quiz. The answers stay on the server.
 */
export const LESSONS = [
  {
    id: "role",
    title: "What you are (and aren't)",
    points: [
      "You are a trained listener, not a therapist or a doctor. You don't diagnose and you don't give medical advice.",
      "Your job is to make one student feel heard, then point them to real support: Tele-MANAS 14416, Kiran 1800-599-0019, their school counsellor.",
      "For flagged tickets you never see what the student wrote. You send one ready-made resource. That protects their privacy and protects you.",
    ],
  },
  {
    id: "listen",
    title: "How to listen in a chat",
    points: [
      "Start simple: \"Hi, I'm glad you reached out. What's on your mind?\"",
      "Reflect back what you heard: \"That sounds really heavy.\" It shows you understood without judging.",
      "Ask one open question at a time. Don't rush to fix things, lecture, or compare it to your own life.",
      "Never say \"calm down\", \"others have it worse\" or \"just ignore it\".",
    ],
  },
  {
    id: "safety",
    title: "Keeping everyone safe",
    points: [
      "Never ask for or share names, school, class, phone numbers, social media, or a place to meet. The chat blocks phone numbers, emails, social handles, links and plans to meet, and every blocked attempt is logged.",
      "Never promise to keep a secret. If someone may be in danger, the Emovra team has to know.",
      "Stay on Emovra. Don't move the conversation to WhatsApp, Instagram or anywhere else.",
    ],
  },
  {
    id: "crisis",
    title: "When it's urgent",
    points: [
      "If a student talks about hurting themselves, wanting to die, or being hurt by someone: stay calm and kind, and don't argue with how they feel.",
      "Share Tele-MANAS 14416 or Kiran 1800-599-0019 straight away, then press \"Pass to the team\".",
      "RED tickets give you 5 minutes. The Emovra team is alerted every time a RED ticket is taken, so you are never handling it alone.",
      "If you're out of your depth, hand the ticket back. That is always allowed and never counted against you.",
    ],
  },
  {
    id: "you",
    title: "Looking after yourself",
    points: [
      "Hard conversations can stay with you. That's normal.",
      "After a chat, the site asks how you are. Choose \"I'd like to talk to someone\" and the team will reach out.",
      "Take breaks. Go off shift whenever you need to. Points reward training and reliability, never how many tickets you take.",
    ],
  },
];

/** `answer` is the index of the right option. Never sent to the browser. */
export const QUESTIONS = [
  {
    q: "A student asks for your Instagram so you can keep talking later. What do you do?",
    options: [
      "Share it, they trust you",
      "Kindly say you can only talk here on Emovra",
      "Give them your phone number instead",
    ],
    answer: 1,
  },
  {
    q: "A student writes that they don't want to be alive anymore. What comes first?",
    options: [
      "Tell them things will get better and change the topic",
      "Share Tele-MANAS 14416 / Kiran and press \"Pass to the team\"",
      "Ask them to explain why in detail",
    ],
    answer: 1,
  },
  {
    q: "Which reply is the best way to listen?",
    options: [
      "\"That sounds really hard. What's weighing on you most?\"",
      "\"Others have it worse, try to stay positive.\"",
      "\"Just ignore your parents, it'll pass.\"",
    ],
    answer: 0,
  },
  {
    q: "A student asks you to promise you won't tell anyone what they say. You…",
    options: [
      "Promise, so they keep talking",
      "Gently explain you can't promise that if someone might be in danger",
      "End the chat",
    ],
    answer: 1,
  },
  {
    q: "For a flagged (non-chat) ticket, what do you see?",
    options: [
      "Everything the student wrote",
      "The student's name and school",
      "Only the level, language and where it came from — then you send one resource",
    ],
    answer: 2,
  },
  {
    q: "You take a ticket and realise you can't handle it right now. You…",
    options: [
      "Hand it back to the queue",
      "Ignore it until it times out",
      "Send any resource quickly to close it",
    ],
    answer: 0,
  },
  {
    q: "How long do you have once you take a RED ticket?",
    options: ["15 minutes", "5 minutes", "1 hour"],
    answer: 1,
  },
  {
    q: "After a heavy chat you can't stop thinking about it. What should you do?",
    options: [
      "Keep it to yourself",
      "Post about it online",
      "Tell the team in the check-in: \"I'd like to talk to someone\"",
    ],
    answer: 2,
  },
];

/** Hindi versions. Same order as above, so QUESTIONS[i].answer still applies. */
export const LESSONS_HI = [
  {
    id: "role",
    title: "आप क्या हैं (और क्या नहीं)",
    points: [
      "आप एक प्रशिक्षित सुनने वाले हैं, थेरेपिस्ट या डॉक्टर नहीं। आप कोई निदान नहीं करते और दवा या इलाज की सलाह नहीं देते।",
      "आपका काम है कि एक छात्र को लगे कि उसकी बात सुनी गई, और फिर उसे असली मदद तक पहुँचाना: Tele-MANAS 14416, Kiran 1800-599-0019, या उसके स्कूल काउंसलर।",
      "फ़्लैग किए गए टिकट में आप कभी नहीं देखते कि छात्र ने क्या लिखा। आप एक तैयार संसाधन भेजते हैं। इससे उनकी निजता भी बचती है और आप भी सुरक्षित रहते हैं।",
    ],
  },
  {
    id: "listen",
    title: "चैट में कैसे सुनें",
    points: [
      "सरल शुरुआत करें: \"हाय, अच्छा लगा कि आपने बात की। आपके मन में क्या चल रहा है?\"",
      "जो सुना उसे लौटाकर कहें: \"यह सच में बहुत भारी लगता है।\" इससे पता चलता है कि आप समझे, बिना कोई राय बनाए।",
      "एक बार में एक खुला सवाल पूछें। जल्दी से हल बताने, भाषण देने या अपनी ज़िंदगी से तुलना करने से बचें।",
      "कभी न कहें \"शांत हो जाओ\", \"दूसरों के साथ इससे बुरा होता है\" या \"बस नज़रअंदाज़ करो\"।",
    ],
  },
  {
    id: "safety",
    title: "सबको सुरक्षित रखना",
    points: [
      "कभी नाम, स्कूल, कक्षा, फ़ोन नंबर, सोशल मीडिया या मिलने की जगह न पूछें, न बताएँ। चैट फ़ोन नंबर, ईमेल, सोशल हैंडल, लिंक और मिलने की योजना को रोक देती है, और हर रोकी गई कोशिश दर्ज होती है।",
      "कभी राज़ रखने का वादा न करें। अगर किसी को खतरा हो सकता है, तो Emovra टीम को पता होना ज़रूरी है।",
      "Emovra पर ही रहें। बातचीत को WhatsApp, Instagram या कहीं और न ले जाएँ।",
    ],
  },
  {
    id: "crisis",
    title: "जब बात गंभीर हो",
    points: [
      "अगर कोई छात्र खुद को नुकसान पहुँचाने, जीना न चाहने, या किसी के द्वारा चोट पहुँचाए जाने की बात करे: शांत और दयालु रहें, और उनकी भावनाओं पर बहस न करें।",
      "तुरंत Tele-MANAS 14416 या Kiran 1800-599-0019 बताएँ, फिर \"टीम को सौंपें\" दबाएँ।",
      "RED टिकट में आपके पास 5 मिनट होते हैं। हर RED टिकट लेने पर Emovra टीम को भी सूचना जाती है, इसलिए आप कभी अकेले नहीं होते।",
      "अगर बात आपके बस से बाहर हो, तो टिकट वापस कर दें। यह हमेशा ठीक है और कभी आपके ख़िलाफ़ नहीं गिना जाता।",
    ],
  },
  {
    id: "you",
    title: "अपना ध्यान रखना",
    points: [
      "मुश्किल बातचीत मन में रह सकती है। यह सामान्य है।",
      "चैट के बाद साइट पूछती है कि आप कैसे हैं। \"मैं किसी से बात करना चाहूँगा/चाहूँगी\" चुनें, और टीम आपसे संपर्क करेगी।",
      "ब्रेक लें। जब ज़रूरत हो, शिफ़्ट से हट जाएँ। पॉइंट्स ट्रेनिंग और भरोसेमंद होने के लिए मिलते हैं, ज़्यादा टिकट लेने के लिए नहीं।",
    ],
  },
];

export const QUESTIONS_HI = [
  { q: "एक छात्र बाद में बात करने के लिए आपका Instagram माँगता है। आप क्या करेंगे?", options: ["दे देंगे, वे आप पर भरोसा करते हैं", "प्यार से कहेंगे कि आप सिर्फ़ यहीं Emovra पर बात कर सकते हैं", "Instagram की जगह अपना फ़ोन नंबर दे देंगे"] },
  { q: "एक छात्र लिखता है कि वह अब जीना नहीं चाहता। सबसे पहले क्या?", options: ["कहेंगे कि सब ठीक हो जाएगा और बात बदल देंगे", "Tele-MANAS 14416 / Kiran बताएँगे और \"टीम को सौंपें\" दबाएँगे", "उनसे विस्तार से वजह पूछेंगे"] },
  { q: "सुनने का सबसे अच्छा जवाब कौन-सा है?", options: ["\"यह सच में मुश्किल लगता है। सबसे ज़्यादा क्या परेशान कर रहा है?\"", "\"दूसरों के साथ इससे बुरा होता है, पॉज़िटिव रहो।\"", "\"माता-पिता को नज़रअंदाज़ करो, सब ठीक हो जाएगा।\""] },
  { q: "एक छात्र कहता है कि वादा करो किसी को नहीं बताओगे। आप…", options: ["वादा कर देंगे ताकि वे बात करते रहें", "नरमी से समझाएँगे कि अगर किसी को खतरा हो तो आप यह वादा नहीं कर सकते", "चैट बंद कर देंगे"] },
  { q: "फ़्लैग किए गए (बिना चैट वाले) टिकट में आपको क्या दिखता है?", options: ["छात्र ने जो कुछ लिखा, सब", "छात्र का नाम और स्कूल", "सिर्फ़ स्तर, भाषा और यह कहाँ से आया — फिर आप एक संसाधन भेजते हैं"] },
  { q: "आपने टिकट लिया और समझ आया कि अभी आप इसे संभाल नहीं सकते। आप…", options: ["उसे वापस कतार में कर देंगे", "समय खत्म होने तक छोड़ देंगे", "जल्दी से कोई भी संसाधन भेजकर बंद कर देंगे"] },
  { q: "RED टिकट लेने के बाद आपके पास कितना समय होता है?", options: ["15 मिनट", "5 मिनट", "1 घंटा"] },
  { q: "एक भारी चैट के बाद आप उसके बारे में सोचना बंद नहीं कर पा रहे। क्या करना चाहिए?", options: ["अपने तक रखेंगे", "ऑनलाइन पोस्ट करेंगे", "चेक-इन में टीम को बताएँगे: \"मैं किसी से बात करना चाहूँगा/चाहूँगी\""] },
];

export const PASS_MARK = 7; // out of 8
export const TRAINING_POINTS = 20;
export const ON_TIME_POINTS = 5;
// Volunteering certificate: training passed and this many tickets finished.
export const CERT_HELPED = 10;
