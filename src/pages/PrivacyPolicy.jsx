import LegalPage from "./LegalPage.jsx";
import { SUPPORT_EMAIL } from "../config/contact.js";

const content = {
  en: {
    back: "Back",
    title: "Privacy Policy",
    updated: "Last updated: December 21, 2026",
    sections: [
      { title: "What Emovra is", body: ["Emovra is an AI-assisted mental wellness app for young people in India. It is not a hospital, licensed therapy, or a medical provider, and does not replace professional care. If you are in crisis, call Tele-MANAS (14416), Kiran (1800-599-0019), or AASRA (1800-233-3330)."] },
      {
        title: "When we cannot keep something confidential (POCSO)",
        highlight: true,
        body: [
          "What you share with Emovra is kept private, with one exception required by Indian law. Under the Protection of Children from Sexual Offences Act, 2012 (POCSO), anyone who learns that a child (anyone under 18) is being or has been sexually abused must report it to the police or the Special Juvenile Police Unit.",
          "So if you tell us, in a check-in, voice note or volunteer chat, about sexual abuse of anyone under 18 (including yourself), we cannot keep that confidential and may have to report it, so the child can be protected. We show this notice before you write in those places so it never comes as a surprise.",
          "Your Personal Journal is not read by anyone, so this does not apply to it.",
        ],
      },
      { title: "What we collect", body: ["When you create an account: your name, email, age, a password (stored only as a one-way hash, never in readable form), and an emergency contact name and phone number (used only for the SOS feature).", "When you use the app: check-in text, voice recordings, and mood entries you submit for analysis; personal journal entries; optional profile customization (avatar photo, theme colors, birthday month/day)."] },
      { title: "How your check-ins are handled", body: ["Messages you submit for analysis (Check-in, Voice & Mood) are processed by AI to assess risk level. Messages assessed as low-risk (\"GREEN\") are never saved to our servers at all. Messages assessed as higher-risk are encrypted and stored so support resources can be shown to you and, for a narrow category (school-related emotional abuse), so a trained admin can review it."] },
      { title: "Your personal Journal is different", body: ["Entries in the Personal Journal tab are encrypted, never analyzed by AI, and never visible to an admin. This space is intentionally unmonitored."] },
      { title: "AI providers we use", body: ["To analyze check-in text and voice, Emovra sends that content to Google Gemini and, as a backup, Groq. Google Sign-In (if you use it) shares your name, email, and a Google account identifier with us, governed by Google's own privacy policy for that exchange."] },
      { title: "Other services we rely on", body: ["MongoDB Atlas (database hosting), Render (backend hosting), Cloudflare (frontend hosting), and Brevo (transactional email, e.g. password-reset codes). Each has its own privacy practices governing infrastructure-level data handling."] },
      { title: "Cookies & local storage", body: ["Emovra uses your browser's local storage to keep you signed in (an authentication token) and to remember preferences. We don't use third-party advertising trackers.", "A few features - Mood Tracker history, CBT thought-reframe entries, Life Timeline, and your most recent check-in result - are stored only in your browser, not on our servers, so they stay on your device. This local data is obscured before it's stored, but this is a lighter protection than the server-side encryption used for saved check-ins and Letters to Future You, which use a securely-managed key your browser never has access to. Anyone with technical access to your own device and enough know-how could still potentially recover this local data - if you use a shared or public computer, we'd recommend not leaving yourself signed in."] },
      { title: "Children & age", body: ["Emovra asks for your age at signup because it's built for young people navigating mental health, and some features are age-aware. If you are a parent or guardian with concerns about a minor's use of this app, please reach out using the contact info below."] },
      { title: "Your choices", body: ["You can edit your profile, delete individual journal entries, and clear your mood history at any time from within the app. To request full account deletion or ask what data is stored about you, contact us using the details below."] },
      { title: "Contact", body: [`For privacy questions or data requests, contact: ${SUPPORT_EMAIL}`] },
    ],
  },
  hi: {
    back: "वापस",
    title: "गोपनीयता नीति",
    updated: "अंतिम अपडेट: 21 दिसंबर 2026",
    sections: [
      { title: "Emovra क्या है", body: ["Emovra भारत के युवाओं के लिए AI की मदद से चलने वाला एक मानसिक वेलनेस ऐप है। यह अस्पताल, लाइसेंस प्राप्त थेरेपी या कोई चिकित्सा सेवा नहीं है, और पेशेवर देखभाल की जगह नहीं लेता। अगर आप संकट में हैं, तो टेली-मानस (14416), किरण (1800-599-0019) या आसरा (1800-233-3330) पर कॉल करें।"] },
      {
        title: "जब हम कोई बात गोपनीय नहीं रख सकते (POCSO)",
        highlight: true,
        body: [
          "आप Emovra के साथ जो साझा करते हैं वह निजी रहता है, सिवाय एक अपवाद के जो भारतीय कानून के तहत ज़रूरी है। यौन अपराधों से बच्चों का संरक्षण अधिनियम, 2012 (POCSO) के तहत, जिस किसी को भी पता चलता है कि किसी बच्चे (18 साल से कम उम्र का कोई भी व्यक्ति) का यौन शोषण हो रहा है या हुआ है, उसे पुलिस या विशेष किशोर पुलिस इकाई को इसकी रिपोर्ट करनी होती है।",
          "इसलिए अगर आप हमें चेक-इन, वॉइस नोट या वॉलंटियर चैट में 18 साल से कम उम्र के किसी व्यक्ति (आप स्वयं भी) के यौन शोषण के बारे में बताते हैं, तो हम इसे गोपनीय नहीं रख सकते और हमें इसकी रिपोर्ट करनी पड़ सकती है, ताकि बच्चे की सुरक्षा हो सके। इन जगहों पर लिखने से पहले हम यह सूचना दिखाते हैं, ताकि यह कभी अचानक न लगे।",
          "आपकी निजी डायरी (पर्सनल जर्नल) कोई नहीं पढ़ता, इसलिए यह उस पर लागू नहीं होता।",
        ],
      },
      { title: "हम क्या जानकारी लेते हैं", body: ["खाता बनाते समय: आपका नाम, ईमेल, उम्र, पासवर्ड (केवल एकतरफ़ा हैश के रूप में रखा जाता है, कभी पढ़ने योग्य रूप में नहीं), और एक आपातकालीन संपर्क का नाम और फ़ोन नंबर (केवल SOS सुविधा के लिए)।", "ऐप इस्तेमाल करते समय: विश्लेषण के लिए भेजे गए चेक-इन टेक्स्ट, वॉइस रिकॉर्डिंग और मूड एंट्री; निजी डायरी की एंट्री; और वैकल्पिक प्रोफ़ाइल सेटिंग (अवतार फ़ोटो, थीम रंग, जन्मदिन का महीना/दिन)।"] },
      { title: "आपके चेक-इन कैसे संभाले जाते हैं", body: ["विश्लेषण के लिए भेजे गए संदेश (चेक-इन, वॉइस और मूड) जोखिम स्तर समझने के लिए AI द्वारा जांचे जाते हैं। कम जोखिम (\"GREEN\") वाले संदेश हमारे सर्वर पर कभी सेव नहीं होते। ज़्यादा जोखिम वाले संदेश एन्क्रिप्ट करके सेव किए जाते हैं ताकि आपको सहायता संसाधन दिखाए जा सकें, और एक सीमित श्रेणी (स्कूल से जुड़ा भावनात्मक शोषण) में एक प्रशिक्षित एडमिन उसकी समीक्षा कर सके।"] },
      { title: "आपकी निजी डायरी अलग है", body: ["पर्सनल जर्नल टैब की एंट्री एन्क्रिप्ट की जाती हैं, AI द्वारा कभी विश्लेषण नहीं की जातीं, और किसी एडमिन को कभी नहीं दिखतीं। यह जगह जानबूझकर बिना निगरानी के रखी गई है।"] },
      { title: "हम कौन-सी AI सेवाएं इस्तेमाल करते हैं", body: ["चेक-इन टेक्स्ट और आवाज़ का विश्लेषण करने के लिए Emovra वह सामग्री Google Gemini को, और बैकअप के रूप में Groq को भेजता है। अगर आप Google साइन-इन इस्तेमाल करते हैं, तो वह आपका नाम, ईमेल और Google खाता पहचान हमारे साथ साझा करता है, जिस पर Google की अपनी गोपनीयता नीति लागू होती है।"] },
      { title: "अन्य सेवाएं जिन पर हम निर्भर हैं", body: ["MongoDB Atlas (डेटाबेस होस्टिंग), Render (बैकएंड होस्टिंग), Cloudflare (फ़्रंटएंड होस्टिंग) और Brevo (ज़रूरी ईमेल, जैसे पासवर्ड रीसेट कोड)। इनमें से हर एक की अपनी गोपनीयता प्रक्रियाएं हैं।"] },
      { title: "कुकीज़ और लोकल स्टोरेज", body: ["Emovra आपको साइन-इन रखने (एक ऑथेंटिकेशन टोकन) और आपकी पसंद याद रखने के लिए आपके ब्राउज़र के लोकल स्टोरेज का इस्तेमाल करता है। हम किसी बाहरी विज्ञापन ट्रैकर का इस्तेमाल नहीं करते।", "कुछ सुविधाएं - मूड ट्रैकर का इतिहास, CBT विचार-पुनर्गठन एंट्री, लाइफ़ टाइमलाइन और आपका सबसे हाल का चेक-इन नतीजा - केवल आपके ब्राउज़र में रखी जाती हैं, हमारे सर्वर पर नहीं, ताकि वे आपके डिवाइस पर ही रहें। यह लोकल डेटा सेव करने से पहले छिपाया जाता है, लेकिन यह सुरक्षा सर्वर पर सेव चेक-इन और 'भविष्य के लिए पत्र' के एन्क्रिप्शन से हल्की है। आपके डिवाइस तक तकनीकी पहुंच और जानकारी रखने वाला कोई व्यक्ति इसे निकाल सकता है - इसलिए साझा या सार्वजनिक कंप्यूटर पर साइन-इन छोड़कर न जाएं।"] },
      { title: "बच्चे और उम्र", body: ["Emovra साइन-अप पर आपकी उम्र पूछता है क्योंकि यह मानसिक स्वास्थ्य से जूझ रहे युवाओं के लिए बना है, और कुछ सुविधाएं उम्र के अनुसार काम करती हैं। अगर आप माता-पिता या अभिभावक हैं और किसी नाबालिग के इस ऐप के इस्तेमाल को लेकर चिंतित हैं, तो नीचे दिए गए संपर्क पर हमसे बात करें।"] },
      { title: "आपके विकल्प", body: ["आप कभी भी ऐप के अंदर अपनी प्रोफ़ाइल बदल सकते हैं, डायरी की एंट्री हटा सकते हैं और अपना मूड इतिहास साफ़ कर सकते हैं। पूरा खाता हटवाने या यह जानने के लिए कि आपके बारे में कौन-सा डेटा रखा गया है, नीचे दिए गए संपर्क पर लिखें।"] },
      { title: "संपर्क", body: [`गोपनीयता से जुड़े सवालों या डेटा अनुरोधों के लिए संपर्क करें: ${SUPPORT_EMAIL}`] },
    ],
  },
};

export default function PrivacyPolicy() {
  return <LegalPage content={content} />;
}
