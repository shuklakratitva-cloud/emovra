import { useSyncExternalStore } from "react";

/**
 * English / Hindi for the volunteer site.
 * The English text is the key, so a missing Hindi line just shows English.
 * t("Hi {name}", { name }) fills in {name}.
 */
const KEY = "emovra_vol_lang";
let lang = (() => {
  try { return localStorage.getItem(KEY) === "hi" ? "hi" : "en"; } catch { return "en"; }
})();
const subs = new Set();
if (typeof document !== "undefined") document.documentElement.lang = lang;

export function setLang(next) {
  lang = next === "hi" ? "hi" : "en";
  try { localStorage.setItem(KEY, lang); } catch { /* private mode */ }
  document.documentElement.lang = lang;
  subs.forEach((f) => f());
}

export function translate(text, vars, l = lang) {
  let out = l === "hi" && HI[text] ? HI[text] : text;
  if (vars) out = out.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  return out;
}

export function useLang() {
  const l = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => lang);
  return { lang: l, t: (text, vars) => translate(text, vars, l), setLang };
}

/** EN | हिं switch. `dark` for use on the green panels. */
export function LangToggle({ dark = false }) {
  const { lang: l } = useLang();
  return (
    <div className={`lang-toggle ${dark ? "dark" : ""}`} role="group" aria-label="Language / भाषा">
      <button type="button" className={l === "en" ? "on" : ""} onClick={() => setLang("en")} aria-pressed={l === "en"}>EN</button>
      <button type="button" className={l === "hi" ? "on" : ""} onClick={() => setLang("hi")} aria-pressed={l === "hi"} lang="hi">हिं</button>
    </div>
  );
}

const HI = {
  // ---- shared
  "Loading…": "लोड हो रहा है…",
  "Try again": "फिर कोशिश करें",
  "Sign out": "साइन आउट",
  "Volunteers": "वॉलंटियर्स",
  "In danger right now? Call": "अभी खतरे में हैं? कॉल करें",
  "or": "या",
  "Cancel": "रद्द करें",
  "Close": "बंद करें",
  "Send": "भेजें",
  "Sending…": "भेजा जा रहा है…",
  "Please wait…": "कृपया रुकें…",
  "English": "अंग्रेज़ी",
  "Hindi": "हिंदी",
  "Hinglish": "हिंग्लिश",

  // ---- auth
  "Be the voice that": "वह आवाज़ बनें जो",
  "listens.": "सुनती है।",
  "Emovra volunteers help students who asked to talk, and send them the right support when the app notices they are struggling.":
    "Emovra वॉलंटियर उन छात्रों की मदद करते हैं जो बात करना चाहते हैं, और जब ऐप देखता है कि कोई परेशान है, तब उन्हें सही मदद भेजते हैं।",
  "Make an account or sign in with your Emovra login.": "अकाउंट बनाएँ या अपने Emovra लॉगिन से साइन इन करें।",
  "Tell us your background and upload one certificate in psychology or counselling.": "अपने बारे में बताएँ और मनोविज्ञान या काउंसलिंग का एक सर्टिफ़िकेट अपलोड करें।",
  "Volunteer with us and earn an Emovra volunteering certificate.": "हमारे साथ वॉलंटियर करें और Emovra वॉलंटियरिंग सर्टिफ़िकेट पाएँ।",
  "Stay active and you'll earn an Emovra volunteering certificate for your service.": "सक्रिय रहें और अपनी सेवा के लिए Emovra वॉलंटियरिंग सर्टिफ़िकेट पाएँ।",
  "The Emovra team checks it. Once approved, your volunteer space opens here.": "Emovra टीम इसे जाँचती है। मंज़ूरी मिलते ही आपकी वॉलंटियर जगह यहीं खुल जाती है।",
  "Welcome back": "फिर से स्वागत है",
  "Create your account": "अपना अकाउंट बनाएँ",
  "Use the same email and password as emovra.pages.dev.": "वही ईमेल और पासवर्ड इस्तेमाल करें जो emovra.pages.dev पर है।",
  "You'll apply to volunteer on the next screen.": "अगली स्क्रीन पर आप वॉलंटियर के लिए आवेदन करेंगे।",
  "Full name": "पूरा नाम",
  "Email": "ईमेल",
  "Password": "पासवर्ड",
  "Age": "उम्र",
  "Phone number": "फ़ोन नंबर",
  "Country code": "देश कोड",
  "I accept Emovra's": "मैं Emovra की",
  "Privacy Policy": "प्राइवेसी पॉलिसी",
  "and": "और",
  "Terms": "शर्तें",
  "accept_tail": "स्वीकार करता/करती हूँ।",
  "Sign in": "साइन इन",
  "Create account": "अकाउंट बनाएँ",
  "New here?": "नए हैं?",
  "Already have an account?": "पहले से अकाउंट है?",
  "Create an account": "अकाउंट बनाएँ",
  "Please accept the Privacy Policy and Terms to continue.": "आगे बढ़ने के लिए प्राइवेसी पॉलिसी और शर्तें स्वीकार करें।",

  // ---- apply
  "Degree or diploma in psychology": "मनोविज्ञान में डिग्री या डिप्लोमा",
  "Psychology course certificate": "मनोविज्ञान कोर्स सर्टिफ़िकेट",
  "Counselling / listening training": "काउंसलिंग / सुनने की ट्रेनिंग",
  "Mental health first aid": "मेंटल हेल्थ फ़र्स्ट एड",
  "Something else": "कुछ और",
  "Upload a PDF, JPG or PNG.": "PDF, JPG या PNG अपलोड करें।",
  "That file is over 5 MB. Try a smaller scan or a photo.": "यह फ़ाइल 5 MB से बड़ी है। छोटा स्कैन या फ़ोटो आज़माएँ।",
  "Pick what kind of certificate you're uploading.": "चुनें कि आप किस तरह का सर्टिफ़िकेट अपलोड कर रहे हैं।",
  "Upload your certificate.": "अपना सर्टिफ़िकेट अपलोड करें।",
  "Pick at least one language you can chat in.": "कम से कम एक भाषा चुनें जिसमें आप चैट कर सकते हैं।",
  "Please confirm the certificate is yours and real.": "कृपया पुष्टि करें कि सर्टिफ़िकेट आपका है और असली है।",
  "Apply to volunteer": "वॉलंटियर के लिए आवेदन करें",
  "Volunteers talk with students who are having a hard time, so we check that everyone has some training in psychology or counselling first.":
    "वॉलंटियर मुश्किल समय से गुज़र रहे छात्रों से बात करते हैं, इसलिए हम पहले देखते हैं कि सबके पास मनोविज्ञान या काउंसलिंग की कुछ ट्रेनिंग हो।",
  " Your last application wasn't approved — fix what the note asked for and send it again.": " आपका पिछला आवेदन मंज़ूर नहीं हुआ — नोट में जो कहा गया है वह ठीक करके फिर से भेजें।",
  "Note from the Emovra team:": "Emovra टीम का नोट:",
  "About you": "आपके बारे में",
  "City": "शहर",
  "Phone (for the team to reach you)": "फ़ोन (ताकि टीम आपसे संपर्क कर सके)",
  "Hours you can give each week": "हर हफ़्ते आप कितने घंटे दे सकते हैं",
  "Languages you can chat in": "जिन भाषाओं में आप चैट कर सकते हैं",
  "Your certificate": "आपका सर्टिफ़िकेट",
  "What kind is it?": "यह किस तरह का है?",
  "Choose one…": "एक चुनें…",
  "Name of the course or degree": "कोर्स या डिग्री का नाम",
  "e.g. B.A. Psychology, Coursera: Psychological First Aid": "जैसे B.A. Psychology, Coursera: Psychological First Aid",
  "Given by": "किसने दिया",
  "University, platform or organisation": "यूनिवर्सिटी, प्लेटफ़ॉर्म या संस्था",
  "Upload it": "अपलोड करें",
  "tap to change": "बदलने के लिए टैप करें",
  "Tap to choose a file": "फ़ाइल चुनने के लिए टैप करें",
  "PDF, JPG or PNG · up to 5 MB": "PDF, JPG या PNG · 5 MB तक",
  "Only the Emovra team sees this file. It is used to check your training and nothing else.": "यह फ़ाइल सिर्फ़ Emovra टीम देखती है। इसका इस्तेमाल सिर्फ़ आपकी ट्रेनिंग जाँचने के लिए होता है।",
  "A little more": "थोड़ा और",
  "Any experience listening to or supporting people?": "लोगों को सुनने या उनका साथ देने का कोई अनुभव?",
  "Peer support, helplines, school counselling club, anything counts.": "पीयर सपोर्ट, हेल्पलाइन, स्कूल काउंसलिंग क्लब — कुछ भी चलेगा।",
  "Why do you want to volunteer with Emovra?": "आप Emovra के साथ वॉलंटियर क्यों बनना चाहते हैं?",
  "This certificate is mine and real. I understand Emovra may contact the issuer to check it.": "यह सर्टिफ़िकेट मेरा है और असली है। मैं समझता/समझती हूँ कि Emovra इसे जाँचने के लिए जारी करने वाले से संपर्क कर सकता है।",
  "Send application": "आवेदन भेजें",

  // ---- status
  "Not quite": "अभी",
  "yet.": "नहीं।",
  "Thank you for": "आवेदन के लिए",
  "applying.": "धन्यवाद।",
  "Read the note, fix what it asks for, and send your application again.": "नोट पढ़ें, जो कहा गया है वह ठीक करें, और आवेदन फिर से भेजें।",
  "The Emovra team reads every application by hand. This page updates by itself once you're approved.": "Emovra टीम हर आवेदन खुद पढ़ती है। मंज़ूरी मिलते ही यह पेज अपने आप बदल जाएगा।",
  "Not approved": "मंज़ूर नहीं हुआ",
  "Waiting for review": "समीक्षा का इंतज़ार",
  "Sent {date}": "{date} को भेजा",
  "Apply again": "फिर से आवेदन करें",
  "We check your certificate and what you wrote.": "हम आपका सर्टिफ़िकेट और आपका लिखा हुआ जाँचते हैं।",
  "If we need anything else, we'll email {email}.": "अगर कुछ और चाहिए होगा, तो हम {email} पर ईमेल करेंगे।",
  "Once approved, your volunteer space opens on this site.": "मंज़ूरी के बाद आपकी वॉलंटियर जगह इसी साइट पर खुलेगी।",
  "Check again": "फिर से देखें",

  // ---- workspace
  "just now": "अभी",
  "{n} min ago": "{n} मिनट पहले",
  "{n} h ago": "{n} घंटे पहले",
  "{n} d ago": "{n} दिन पहले",
  "{t} late": "{t} देर",
  "{t} left": "{t} बाकी",
  "RED · urgent": "RED · ज़रूरी",
  "Queue": "कतार",
  "My tickets": "मेरे टिकट",
  "Training": "ट्रेनिंग",
  "Points": "पॉइंट्स",
  "How to help": "कैसे मदद करें",
  "Asked to talk": "बात करना चाहते हैं",
  "From a check-in": "चेक-इन से",
  "From the journal": "जर्नल से",
  "From the AI chat": "AI चैट से",
  "From a voice note": "वॉइस नोट से",
  "Flagged by the app": "ऐप ने फ़्लैग किया",
  "RED — someone needs help now": "RED — किसी को अभी मदद चाहिए",
  "{n} new tickets": "{n} नए टिकट",
  "A student is waiting": "एक छात्र इंतज़ार कर रहा है",
  "You'd have 5 minutes once you take it.": "लेने के बाद आपके पास 5 मिनट होंगे।",
  "Open Emovra Volunteers to take it.": "लेने के लिए Emovra Volunteers खोलें।",
  "You're on shift. Alerts will reach you even with this site closed.": "आप शिफ़्ट पर हैं। साइट बंद होने पर भी अलर्ट आएँगे।",
  "You're on shift. Keep this tab open to hear new tickets.": "आप शिफ़्ट पर हैं। नए टिकट सुनने के लिए यह टैब खुला रखें।",
  "You're on shift. New tickets will chime.": "आप शिफ़्ट पर हैं। नए टिकट पर घंटी बजेगी।",
  "You're off shift. Thank you.": "आप शिफ़्ट से हट गए। धन्यवाद।",
  "Alerts are on, even when this site is closed (while you're on shift).": "अलर्ट चालू हैं, साइट बंद होने पर भी (जब तक आप शिफ़्ट पर हैं)।",
  "Alerts are on while this site is open in a tab.": "जब तक यह साइट किसी टैब में खुली है, अलर्ट चालू हैं।",
  "Your browser blocked notifications. Allow them for this site in the browser settings.": "आपके ब्राउज़र ने नोटिफ़िकेशन रोक दिए हैं। ब्राउज़र सेटिंग्स में इस साइट के लिए इन्हें चालू करें।",
  "This browser can't show notifications. New tickets will still chime while the tab is open.": "यह ब्राउज़र नोटिफ़िकेशन नहीं दिखा सकता। टैब खुला रहने पर नए टिकट पर घंटी फिर भी बजेगी।",
  "Ticket taken. The Emovra team has also been alerted, as it always is for RED.": "टिकट ले लिया। RED के लिए हमेशा की तरह Emovra टीम को भी सूचना दे दी गई है।",
  "Ticket taken. The clock has started.": "टिकट ले लिया। समय शुरू हो गया है।",
  "Finish the training first — then you can take tickets.": "पहले ट्रेनिंग पूरी करें — फिर आप टिकट ले सकेंगे।",
  "Someone else just took that one.": "वह टिकट अभी किसी और ने ले लिया।",
  "Handed back to the queue. That's always okay.": "कतार में वापस कर दिया। यह हमेशा ठीक है।",
  "Sent in time. +{n} points.": "समय पर भेजा। +{n} पॉइंट्स।",
  "Sent. It was after the time window, so no points, but it still reached them.": "भेज दिया। समय सीमा के बाद था, इसलिए पॉइंट्स नहीं, पर उन तक पहुँच गया।",
  "Volunteer sections": "वॉलंटियर सेक्शन",
  "On shift": "शिफ़्ट पर",
  "Off shift": "शिफ़्ट से बाहर",
  "{n} volunteers on shift": "{n} वॉलंटियर शिफ़्ट पर",
  "{n} volunteer on shift": "{n} वॉलंटियर शिफ़्ट पर",
  "You're on shift": "आप शिफ़्ट पर हैं",
  "You're off shift": "आप शिफ़्ट से बाहर हैं",
  "tap to switch": "बदलने के लिए टैप करें",
  "Signed in as": "साइन इन:",
  "(admin)": "(एडमिन)",
  "volunteer": "वॉलंटियर",
  "Passed to the Emovra team. Thank you for flagging it.": "Emovra टीम को सौंप दिया। बताने के लिए धन्यवाद।",
  "Hi {name}": "नमस्ते {name}",
  "there": "दोस्त",
  "Students waiting for someone. Urgent ones are at the top. This list refreshes by itself.": "किसी का इंतज़ार कर रहे छात्र। ज़रूरी वाले सबसे ऊपर हैं। यह सूची अपने आप रीफ़्रेश होती है।",
  "🔔 Turn on alerts": "🔔 अलर्ट चालू करें",
  "Refresh": "रीफ़्रेश",
  "One step before your first ticket:": "पहले टिकट से पहले एक कदम:",
  "a 10-minute training and quiz.": "10 मिनट की ट्रेनिंग और क्विज़।",
  "Start training": "ट्रेनिंग शुरू करें",
  "You're off shift, so new tickets won't alert you.": "आप शिफ़्ट से बाहर हैं, इसलिए नए टिकट पर अलर्ट नहीं आएगा।",
  "Go on shift": "शिफ़्ट पर जाएँ",
  "waiting": "इंतज़ार में",
  "urgent (RED)": "ज़रूरी (RED)",
  "with you now": "अभी आपके पास",
  "No one is waiting": "कोई इंतज़ार नहीं कर रहा",
  "Keep this tab open. New tickets show up here and in the tab title.": "यह टैब खुला रखें। नए टिकट यहाँ और टैब के नाम में दिखेंगे।",
  "waiting {t}": "इंतज़ार {t}",
  "They pressed “Talk to a volunteer”. You'll chat with them.": "उन्होंने “वॉलंटियर से बात करें” दबाया। आप उनसे चैट करेंगे।",
  "You'll send one ready-made resource. You won't see what they wrote.": "आप एक तैयार संसाधन भेजेंगे। आप नहीं देखेंगे कि उन्होंने क्या लिखा।",
  " You have 5 minutes once you take it.": " लेने के बाद आपके पास 5 मिनट हैं।",
  "Taking…": "ले रहे हैं…",
  "Take this": "यह लें",
  "Tickets you took. Finish each one by sending a resource, or hand it back.": "आपके लिए हुए टिकट। हर एक को संसाधन भेजकर पूरा करें, या वापस कर दें।",
  "Nothing with you right now": "अभी आपके पास कुछ नहीं है",
  "Go to the queue": "कतार पर जाएँ",
  "Finished": "पूरे हुए",
  "Sent:": "भेजा:",
  "Open chat": "चैट खोलें",
  "Finish by sending a resource": "संसाधन भेजकर पूरा करें",
  "Choose a resource…": "संसाधन चुनें…",
  "Hand back to the queue": "कतार में वापस करें",

  // ---- guide
  "Listen first.": "पहले सुनें।",
  "Let them say it in their own words. Short replies, no lectures.": "उन्हें अपने शब्दों में कहने दें। छोटे जवाब, कोई भाषण नहीं।",
  "Never ask who they are.": "कभी न पूछें कि वे कौन हैं।",
  "No names, school, class, phone numbers, Instagram or meeting up. The chat blocks contact details and plans to meet, and blocked attempts are logged.":
    "नाम, स्कूल, कक्षा, फ़ोन नंबर, Instagram या मिलना — कुछ नहीं। चैट संपर्क जानकारी और मिलने की योजना रोक देती है, और रोकी गई कोशिशें दर्ज होती हैं।",
  "Don't promise secrecy.": "राज़ रखने का वादा न करें।",
  "If someone is in danger, the Emovra team has to know.": "अगर कोई खतरे में है, तो Emovra टीम को पता होना ज़रूरी है।",
  "Danger right now?": "अभी खतरा है?",
  "Share Tele-MANAS": "Tele-MANAS",
  "or Kiran": "या Kiran",
  ", then press": " बताएँ, फिर दबाएँ",
  "“Pass to the team”": "“टीम को सौंपें”",
  "in the chat.": "चैट में।",
  "RED tickets": "RED टिकट",
  "are urgent: you have 5 minutes. The Emovra team is always alerted too, so you're never handling it alone.": "ज़रूरी हैं: आपके पास 5 मिनट हैं। Emovra टीम को भी हमेशा सूचना जाती है, इसलिए आप कभी अकेले नहीं होते।",
  "Not okay to continue?": "आगे बढ़ना ठीक नहीं लग रहा?",
  "Hand the ticket back. It's never counted against you.": "टिकट वापस कर दें। यह कभी आपके ख़िलाफ़ नहीं गिना जाता।",
  "Look after yourself.": "अपना ध्यान रखें।",
  "If something you read stays with you, talk to the volunteer coordinator.": "अगर पढ़ी हुई कोई बात मन में रह जाए, तो वॉलंटियर कोऑर्डिनेटर से बात करें।",

  // ---- chat
  "Back to my tickets": "मेरे टिकट पर वापस",
  "A student": "एक छात्र",
  "Finish": "पूरा करें",
  "Pass to the team": "टीम को सौंपें",
  "Hand back": "वापस करें",
  "⚠ They used crisis words. Share Tele-MANAS 14416 / Kiran 1800-599-0019 and press “Pass to the team”.": "⚠ उन्होंने संकट वाले शब्द इस्तेमाल किए। Tele-MANAS 14416 / Kiran 1800-599-0019 बताएँ और “टीम को सौंपें” दबाएँ।",
  "Loading conversation…": "बातचीत लोड हो रही है…",
  "They asked to talk. Say hello — keep it simple and warm.": "वे बात करना चाहते हैं। नमस्ते कहें — सरल और अपनापन भरा।",
  "This conversation is closed.": "यह बातचीत बंद है।",
  "Write a message…": "संदेश लिखें…",
  "Not sent: {msg}": "नहीं भेजा गया: {msg}",
  "Finish the chat": "चैट पूरी करें",
  "Send one resource to close the conversation. Say goodbye in the chat first.": "बातचीत बंद करने के लिए एक संसाधन भेजें। पहले चैट में अलविदा कहें।",
  "Send and finish": "भेजें और पूरा करें",
  "Pass to the Emovra team": "Emovra टीम को सौंपें",
  "Use this if they may be in danger, or it's more than you can handle. The chat closes and the team is alerted.": "इसका इस्तेमाल करें अगर वे खतरे में हो सकते हैं, या बात आपके बस से बाहर है। चैट बंद हो जाएगी और टीम को सूचना जाएगी।",
  "Why? (optional, a few words)": "क्यों? (ज़रूरी नहीं, कुछ शब्द)",
  "Pass it on": "सौंप दें",
  "Ways to start": "शुरू करने के तरीके",
  "Kind things to say": "कहने लायक अच्छी बातें",
  "Tap one to put it in the box. Change it to sound like you.": "बॉक्स में डालने के लिए टैप करें। उसे अपने अंदाज़ में बदल लें।",

  // ---- check-in
  "I'm okay": "मैं ठीक हूँ",
  "Carry on": "जारी रखें",
  "I need a break": "मुझे ब्रेक चाहिए",
  "Takes you off shift": "आपको शिफ़्ट से हटा देता है",
  "I'd like to talk to someone": "मैं किसी से बात करना चाहूँगा/चाहूँगी",
  "The team will reach out": "टीम आपसे संपर्क करेगी",
  "Someone will reach out": "कोई आपसे संपर्क करेगा",
  "Take your time": "आराम से",
  "Thank you": "धन्यवाद",
  "The Emovra team has been told. You did the right thing asking.": "Emovra टीम को बता दिया गया है। पूछकर आपने सही किया।",
  "You're off shift now. Come back whenever you're ready.": "अब आप शिफ़्ट से बाहर हैं। जब तैयार हों, लौट आइए।",
  "Thanks for helping. Look after yourself too.": "मदद के लिए धन्यवाद। अपना भी ध्यान रखें।",
  "How are you after that?": "उसके बाद आप कैसे हैं?",
  "Hard conversations can stay with you. Be honest — this only goes to the Emovra team.": "मुश्किल बातचीत मन में रह सकती है। सच बताइए — यह सिर्फ़ Emovra टीम तक जाता है।",
  "Anything you want them to know? (optional)": "कुछ जो आप उन्हें बताना चाहें? (ज़रूरी नहीं)",
  "Skip": "छोड़ें",

  // ---- training
  "Loading training…": "ट्रेनिंग लोड हो रही है…",
  "Done on {date}. Read it again any time.": "{date} को पूरी हुई। कभी भी फिर से पढ़ें।",
  "Five short lessons and an 8-question quiz. Pass it to start taking tickets. About 10 minutes.": "पाँच छोटे पाठ और 8 सवालों का क्विज़। टिकट लेने के लिए पास करें। लगभग 10 मिनट।",
  "Passed": "पास",
  "Progress": "प्रगति",
  "Quiz": "क्विज़",
  "Lesson {n} of {total}": "पाठ {n} / {total}",
  "Back": "पीछे",
  "Start the quiz": "क्विज़ शुरू करें",
  "Next": "आगे",
  "Get {pass} of {total} right to pass. You can retry as many times as you like.": "पास होने के लिए {total} में से {pass} सही करें। जितनी बार चाहें फिर कोशिश कर सकते हैं।",
  "Not quite — look back at the lessons.": "पूरी तरह सही नहीं — पाठ फिर से देखें।",
  "You got {score}/{total}. You passed and earned {points} points. You can take tickets now.": "आपके {score}/{total} आए। आप पास हुए और {points} पॉइंट्स मिले। अब आप टिकट ले सकते हैं।",
  "You got {score}/{total}. You passed. You can take tickets now.": "आपके {score}/{total} आए। आप पास हुए। अब आप टिकट ले सकते हैं।",
  "You got {score}/{total}. You need {pass}. Check the ones marked and try again.": "आपके {score}/{total} आए। {pass} चाहिए। निशान लगे सवाल देखें और फिर कोशिश करें।",
  "Checking…": "जाँच हो रही है…",
  "Check my answers": "मेरे जवाब जाँचें",

  // ---- points
  "My points": "मेरे पॉइंट्स",
  "Only you can see this. There's no leaderboard.": "इसे सिर्फ़ आप देख सकते हैं। कोई लीडरबोर्ड नहीं है।",
  "points so far": "अब तक के पॉइंट्स",
  "How points work": "पॉइंट्स कैसे मिलते हैं",
  "for finishing the training": "ट्रेनिंग पूरी करने पर",
  "for each resource sent inside the time window": "समय सीमा के अंदर भेजे गए हर संसाधन पर",
  "Nothing for taking lots of tickets or being the fastest — points reward preparation and reliability, not volume.": "ज़्यादा टिकट लेने या सबसे तेज़ होने पर कुछ नहीं — पॉइंट्स तैयारी और भरोसे के लिए हैं, गिनती के लिए नहीं।",
  "Handing a ticket back never costs you points.": "टिकट वापस करने पर कभी पॉइंट्स नहीं कटते।",
  "History": "इतिहास",
  "Nothing yet. Finish the training to earn your first points.": "अभी कुछ नहीं। पहले पॉइंट्स के लिए ट्रेनिंग पूरी करें।",
  "Finished volunteer training": "वॉलंटियर ट्रेनिंग पूरी की",
  "Resource sent in time": "समय पर संसाधन भेजा",
};
