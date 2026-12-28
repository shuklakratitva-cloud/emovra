/**
 * The only things a volunteer can send.
 * Add templates here; the app reads this list from GET /api/volunteer/templates.
 *
 * Every message must be complete by itself and true for a student at ANY
 * school: no "here is our guide" without the guide, and no counsellor hours
 * or sessions unless they really run. Helplines checked Dec 2026:
 * Tele-MANAS 14416 (telemanas.mohfw.gov.in), Child Helpline 1098 (wcd.gov.in).
 */
const ALL = ["en", "hi", "hinglish"];

const TEMPLATES = {
  TELEMANAS_CARD: {
    label: "Tele-MANAS helpline (14416)",
    lang: ALL,
    body: {
      en: "Tele-MANAS is free and open 24/7. Call 14416 to talk to a trained counsellor. You don't need a big reason to call: feeling low is enough.",
      hi: "टेली-मानस मुफ़्त है और चौबीसों घंटे खुला रहता है। किसी प्रशिक्षित काउंसलर से बात करने के लिए 14416 पर कॉल करें। कॉल करने के लिए कोई बड़ी वजह ज़रूरी नहीं, मन भारी होना ही काफ़ी है।",
      hinglish:
        "Tele-MANAS free hai aur 24/7 khula rehta hai. Trained counsellor se baat karne ke liye 14416 par call karo. Koi badi wajah zaroori nahi, mann bhaari hona hi kaafi hai.",
    },
  },
  KIRAN_CARD: {
    label: "Kiran helpline card",
    lang: ALL,
    body: {
      en: "Kiran is a free national helpline on 1800-599-0019, open 24/7, in several languages.",
      hi: "किरण एक मुफ़्त राष्ट्रीय हेल्पलाइन है, 1800-599-0019, चौबीसों घंटे, कई भाषाओं में।",
      hinglish:
        "Kiran ek free national helpline hai, 1800-599-0019, 24/7 khuli rehti hai, kai bhashaon mein.",
    },
  },
  CHILD_HELPLINE: {
    label: "Child Helpline (1098): unsafe at home or school",
    lang: ALL,
    body: {
      en: "If someone is hurting you, or you don't feel safe at home or at school, call 1098. It is India's free child helpline, open 24/7, for anyone under 18. In immediate danger, call 112. It is not your fault.",
      hi: "अगर कोई आपको चोट पहुँचा रहा है, या आप घर या स्कूल में सुरक्षित महसूस नहीं करते, तो 1098 पर कॉल करें। यह 18 साल से कम उम्र के बच्चों के लिए भारत की मुफ़्त चाइल्ड हेल्पलाइन है, जो चौबीसों घंटे खुली रहती है। तुरंत ख़तरा हो तो 112 पर कॉल करें। इसमें आपकी कोई गलती नहीं है।",
      hinglish:
        "Agar koi aapko hurt kar raha hai, ya aap ghar ya school mein safe feel nahi karte, toh 1098 par call karo. Yeh 18 saal se kam umar walon ke liye India ki free child helpline hai, 24/7. Turant khatra ho toh 112 par call karo. Isme aapki koi galti nahi hai.",
    },
  },
  GROUNDING_SHEET: {
    label: "Grounding exercise (5-4-3-2-1)",
    lang: ALL,
    body: {
      en: "Here is a short grounding exercise. Go slowly.\n\n5: name five things you can see.\n4: touch four things near you.\n3: listen for three sounds.\n2: notice two things you can smell.\n1: take one slow breath, in and out.\n\nIf your mind wanders, just start again from 5.",
      hi: "यह एक छोटा ग्राउंडिंग अभ्यास है। आराम से करें।\n\n5: पाँच चीज़ें बताइए जो आप देख सकते हैं।\n4: पास की चार चीज़ों को छूकर देखिए।\n3: तीन आवाज़ें सुनिए।\n2: दो खुशबुओं पर ध्यान दीजिए।\n1: एक धीमी साँस अंदर लीजिए और छोड़िए।\n\nध्यान भटके तो 5 से फिर शुरू कर लीजिए।",
      hinglish:
        "Yeh ek chhoti grounding exercise hai. Aaram se karo.\n\n5: paanch cheezein jo dikh rahi hain.\n4: paas ki chaar cheezon ko touch karo.\n3: teen awaazein suno.\n2: do smells par dhyaan do.\n1: ek slow breath, andar aur bahar.\n\nDhyaan bhatke toh 5 se phir start karo.",
    },
  },
  EXAM_PRESSURE: {
    label: "Exam pressure: small steps",
    lang: ALL,
    body: {
      en: "When exams feel too big, make today smaller.\n\n1. Pick one topic, not the whole syllabus.\n2. Study for 25 minutes, then take 5 minutes off.\n3. Sleep tonight. A tired brain remembers less.\n4. Tell one person at home or school that it feels heavy.\n\nOne exam does not decide your worth. If it gets too much, Tele-MANAS is free on 14416, 24/7.",
      hi: "जब परीक्षा बहुत बड़ी लगे, तो आज के दिन को छोटा कर लीजिए।\n\n1. पूरा सिलेबस नहीं, एक टॉपिक चुनिए।\n2. 25 मिनट पढ़िए, फिर 5 मिनट का ब्रेक लीजिए।\n3. आज रात ठीक से सोइए। थका दिमाग कम याद रखता है।\n4. घर या स्कूल में किसी एक को बताइए कि मुश्किल लग रहा है।\n\nएक परीक्षा आपकी कीमत तय नहीं करती। बहुत ज़्यादा लगे तो टेली-मानस 14416 पर मुफ़्त है, चौबीसों घंटे।",
      hinglish:
        "Jab exams bahut bade lagein, toh aaj ka din chhota kar lo.\n\n1. Poora syllabus nahi, ek topic chuno.\n2. 25 minute padho, phir 5 minute ka break.\n3. Aaj raat theek se so jao. Thaka dimaag kam yaad rakhta hai.\n4. Ghar ya school mein kisi ek ko batao ki mushkil lag raha hai.\n\nEk exam aapki worth decide nahi karta. Zyada lage toh Tele-MANAS 14416 par free hai, 24/7.",
    },
  },
  BULLYING_STEPS: {
    label: "Bullying: what you can do",
    lang: ALL,
    body: {
      en: "What is happening is not your fault. Some things that can help:\n\n1. Write down what happened, when, where and who saw it.\n2. Save messages or screenshots.\n3. Tell an adult you trust: a parent, a relative or a teacher. If the first person doesn't listen, tell another.\n4. Ask them to go with you, or to write to the school.\n5. If someone hurts or threatens you, call 1098, the free child helpline, 24/7.",
      hi: "जो हो रहा है, उसमें आपकी गलती नहीं है। ये चीज़ें मदद कर सकती हैं:\n\n1. लिख लीजिए कि क्या हुआ, कब, कहाँ और किसने देखा।\n2. मैसेज या स्क्रीनशॉट संभालकर रखिए।\n3. किसी भरोसेमंद बड़े को बताइए: माता-पिता, रिश्तेदार या शिक्षक। पहला व्यक्ति न सुने तो किसी और को बताइए।\n4. उनसे कहिए कि वे आपके साथ चलें या स्कूल को लिखें।\n5. कोई चोट पहुँचाए या धमकाए तो 1098 पर कॉल करें, यह मुफ़्त चाइल्ड हेल्पलाइन चौबीसों घंटे खुली है।",
      hinglish:
        "Jo ho raha hai usme aapki galti nahi hai. Yeh cheezein help kar sakti hain:\n\n1. Likh lo kya hua, kab, kahan aur kisne dekha.\n2. Messages ya screenshots save karo.\n3. Kisi trusted bade ko batao: parents, relative ya teacher. Pehla insaan na sune toh kisi aur ko batao.\n4. Unse kaho ki aapke saath chalein ya school ko likhein.\n5. Koi hurt kare ya dhamkaye toh 1098 par call karo, free child helpline, 24/7.",
    },
  },
};

export default TEMPLATES;
