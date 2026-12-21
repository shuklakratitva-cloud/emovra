import LegalPage from "./LegalPage.jsx";
import { SUPPORT_EMAIL } from "../config/contact.js";

const content = {
  en: {
    back: "Back",
    title: "Terms of Service",
    updated: "Last updated: December 21, 2026",
    sections: [
      { title: "What Emovra is - and isn't", body: ["Emovra is a wellness and self-reflection tool for young people in India. It is not a hospital, a licensed medical provider, or a replacement for professional therapy or psychiatric care. If you are in crisis, call Tele-MANAS (14416), Kiran (1800-599-0019), or AASRA (1800-233-3330), or contact a trusted adult."] },
      { title: "Who can use Emovra", body: ["Emovra collects an emergency contact at signup as a required safety feature, which assumes a parent or guardian is reachable. If you are using Emovra and are under the age appropriate for creating your own account under your local law, please have a parent or guardian assist with signup."] },
      { title: "Your account", body: ["You're responsible for keeping your password private and for what happens under your account. Give us accurate signup information, especially your emergency contact - it exists specifically to reach someone who can help you in a crisis, and it only works if it's real and current."] },
      { title: "Acceptable use", body: ["Use Emovra for your own genuine wellness reflection. Don't use it to harass others, impersonate someone else, submit someone else's private information without their consent (Shared Journal is opt-in for a reason), or attempt to interfere with or reverse-engineer the safety detection systems."] },
      { title: "No medical or crisis guarantee", body: ["Emovra's AI risk detection is a support tool, not a diagnostic or monitoring service, and it can be wrong - it may miss something serious or flag something that isn't. It is not a substitute for calling a helpline or a trusted person directly in an actual emergency. Do not rely on Emovra as your only safety plan."] },
      { title: "Your content", body: ["What you write stays yours. Your Personal Journal is never analyzed, read, or used for any purpose beyond storing it for you, encrypted, exactly as described in the Privacy Policy. Content you submit for risk analysis (Check-in, Voice & Mood) is used only for the safety purposes described there.", "One legal exception applies: if you tell us about sexual abuse of anyone under 18, Indian law (the POCSO Act) means we cannot keep it confidential and may have to report it. The Privacy Policy explains this in full."] },
      { title: "Changes to the service", body: ["Emovra is an actively developed, independent project. Features may be added, changed, or removed over time as it improves. We'll keep the core safety commitments in the Privacy Policy - GREEN messages never saved, your Journal never analyzed - regardless of what else changes."] },
      { title: "Ending your account", body: ["You can export or permanently delete your account and data at any time from Settings, no need to ask anyone's permission first."] },
      { title: "Contact", body: [`Questions about these terms: ${SUPPORT_EMAIL}`] },
    ],
  },
  hi: {
    back: "वापस",
    title: "सेवा की शर्तें",
    updated: "अंतिम अपडेट: 21 दिसंबर 2026",
    sections: [
      { title: "Emovra क्या है - और क्या नहीं", body: ["Emovra भारत के युवाओं के लिए वेलनेस और आत्म-चिंतन का एक साधन है। यह अस्पताल, लाइसेंस प्राप्त चिकित्सा सेवा, या पेशेवर थेरेपी या मनोचिकित्सा देखभाल का विकल्प नहीं है। अगर आप संकट में हैं, तो टेली-मानस (14416), किरण (1800-599-0019) या आसरा (1800-233-3330) पर कॉल करें, या किसी भरोसेमंद बड़े से बात करें।"] },
      { title: "Emovra कौन इस्तेमाल कर सकता है", body: ["Emovra साइन-अप पर एक ज़रूरी सुरक्षा सुविधा के रूप में आपातकालीन संपर्क लेता है, जिसका मतलब है कि कोई माता-पिता या अभिभावक संपर्क में हों। अगर आप अपने स्थानीय कानून के अनुसार खुद खाता बनाने की उम्र से छोटे हैं, तो साइन-अप में माता-पिता या अभिभावक की मदद लें।"] },
      { title: "आपका खाता", body: ["अपना पासवर्ड निजी रखना और आपके खाते से होने वाली हर चीज़ आपकी ज़िम्मेदारी है। साइन-अप में सही जानकारी दें, खासकर आपातकालीन संपर्क - यह संकट में आपकी मदद कर सकने वाले किसी व्यक्ति तक पहुंचने के लिए है, और तभी काम करता है जब यह असली और मौजूदा हो।"] },
      { title: "सही इस्तेमाल", body: ["Emovra को अपने खुद के सच्चे वेलनेस चिंतन के लिए इस्तेमाल करें। इसका इस्तेमाल दूसरों को परेशान करने, किसी और होने का दिखावा करने, किसी की निजी जानकारी उनकी सहमति के बिना डालने (इसीलिए शेयर्ड जर्नल अपनी मर्ज़ी से है), या सुरक्षा पहचान प्रणाली में दखल देने या उसे तोड़ने की कोशिश के लिए न करें।"] },
      { title: "कोई चिकित्सा या संकट गारंटी नहीं", body: ["Emovra की AI जोखिम पहचान एक सहायक साधन है, कोई जांच या निगरानी सेवा नहीं, और यह गलत हो सकती है - यह किसी गंभीर बात को चूक सकती है या किसी सामान्य बात को गंभीर मान सकती है। असली आपातकाल में यह हेल्पलाइन या किसी भरोसेमंद व्यक्ति को सीधे फ़ोन करने का विकल्प नहीं है। Emovra को अपनी अकेली सुरक्षा योजना न बनाएं।"] },
      { title: "आपकी सामग्री", body: ["आप जो लिखते हैं वह आपका रहता है। आपकी निजी डायरी का कभी विश्लेषण नहीं होता, उसे कोई नहीं पढ़ता, और उसे केवल आपके लिए एन्क्रिप्ट करके रखा जाता है, जैसा गोपनीयता नीति में बताया गया है। जोखिम विश्लेषण के लिए भेजी गई सामग्री (चेक-इन, वॉइस और मूड) केवल वहां बताए गए सुरक्षा उद्देश्यों के लिए इस्तेमाल होती है।", "एक कानूनी अपवाद लागू होता है: अगर आप हमें 18 साल से कम उम्र के किसी व्यक्ति के यौन शोषण के बारे में बताते हैं, तो भारतीय कानून (POCSO अधिनियम) के कारण हम इसे गोपनीय नहीं रख सकते और हमें इसकी रिपोर्ट करनी पड़ सकती है। गोपनीयता नीति में इसकी पूरी जानकारी है।"] },
      { title: "सेवा में बदलाव", body: ["Emovra एक स्वतंत्र प्रोजेक्ट है जिस पर लगातार काम हो रहा है। समय के साथ सुविधाएं जोड़ी, बदली या हटाई जा सकती हैं। चाहे कुछ भी बदले, हम गोपनीयता नीति की मुख्य सुरक्षा प्रतिबद्धताएं बनाए रखेंगे - GREEN संदेश कभी सेव नहीं होंगे, आपकी डायरी का कभी विश्लेषण नहीं होगा।"] },
      { title: "खाता बंद करना", body: ["आप कभी भी सेटिंग्स से अपना खाता और डेटा एक्सपोर्ट कर सकते हैं या हमेशा के लिए हटा सकते हैं, इसके लिए किसी से अनुमति लेने की ज़रूरत नहीं।"] },
      { title: "संपर्क", body: [`इन शर्तों से जुड़े सवालों के लिए: ${SUPPORT_EMAIL}`] },
    ],
  },
};

export default function TermsOfService() {
  return <LegalPage content={content} />;
}
