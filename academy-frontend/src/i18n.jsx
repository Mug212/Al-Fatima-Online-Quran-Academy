import { createContext, useCallback, useContext, useEffect, useState } from "react";

const D = {
  en: {
    nCourses: "Courses", nWhy: "Why us", nHow: "How to join", nFaq: "FAQ", login: "Log in", portal: "My portal", apply: "Apply",
    tag: "Admissions open", h1a: "Recite the Quran with confidence,", h1b: "from home",
    heroP: "Live online classes with an experienced female teacher for ladies, girls and children. Small groups, correct Tajweed, and real feedback on your recitation.",
    cta1: "Apply for admission", cta2: "See courses and fees", t1: "Female teacher", t2: "5 days a week", tFrom: "From", perMonth: "/ month", liveClass: "Live class",
    coursesH: "Courses and monthly fees", coursesSub: "Choose the way you like to learn. Fees are paid monthly in advance.", group: "Group class", one: "One-to-one", choose: "Choose this",
    whyH: "Why families learn with us",
    f1t: "Female teacher", f1d: "A safe, comfortable space for ladies, girls and children.",
    f2t: "Classes by level", f2d: "Students are grouped by how well they read, so nobody is left behind.",
    f3t: "Recite and get feedback", f3d: "Record your recitation as homework. Your teacher listens and replies.",
    f4t: "Track every Para", f4d: "See your Para, Tajweed level and attendance in your own portal.",
    f5t: "Pay online", f5d: "Pay the monthly fee by UPI or card from your login.",
    f6t: "Learn from home", f6d: "Join live with one tap, on a phone or a laptop.",
    howH: "How to join", s1t: "Message us on WhatsApp", s1d: "Send the student's name, age and the course you want.",
    s2t: "Confirm your batch", s2d: "We confirm a class timing and batch that suits you.", s3t: "Pay and begin", s3d: "Complete the monthly fee and start regular classes.",
    faqH: "Questions parents ask", q1: "Who can join?", a1: "Ladies, girls and children. All classes are taught by a female teacher.",
    q2: "Which days are classes held?", a2: "Five days a week. Saturday and Sunday are off.",
    q3: "How do I pay the fee?", a3: "Fees are paid monthly in advance. You can pay online from your student login.",
    q4: "What do I need to join?", a4: "A phone or laptop with internet and a working microphone.",
    q5: "Group or one-to-one?", a5: "Group classes cost less and suit most students. One-to-one gives full personal attention.",
    joinH: "Apply for admission", joinP: "Fill this in and we will contact you to confirm your class timing and batch.", name: "Student name", age: "Age", wa: "WhatsApp number",
    course: "Course", trialChk: "I would like a trial class first", trialDate: "Preferred date", trialTime: "Preferred time", submit: "Submit request",
    received: "Request received", receivedP: "We will contact you soon. To speed things up, message us now.", contWa: "Continue on WhatsApp",
    foot1: "Classes Monday to Friday · Fees paid monthly in advance", footLogin: "Student and teacher login",
    signIn: "Sign in", email: "Email", password: "Password", signingIn: "Signing in…", back: "Back to website", keep: "Keep me signed in on this device",
    admin: "Admin", teacher: "Teacher", student: "Student", parent: "Parent", overview: "Overview", people: "People", batches: "Batches", fees: "Fees",
    admissions: "Admissions", recordings: "Recordings", attendance: "Attendance", progress: "Progress", homework: "Homework", daily: "Daily log",
    quizzes: "Quizzes", myLearning: "My learning", myChildren: "My children", logout: "Log out", notify: "Turn on notifications", notifyOn: "Notifications on (tap to turn off)", notifyBlocked: "Notifications blocked in browser settings",
  },
  ur: {
    nCourses: "کورسز", nWhy: "ہمارا انتخاب کیوں", nHow: "داخلہ کیسے لیں", nFaq: "سوالات", login: "لاگ اِن", portal: "میرا پورٹل", apply: "داخلہ",
    tag: "داخلے جاری ہیں", h1a: "اعتماد کے ساتھ قرآن پڑھیں،", h1b: "اپنے گھر سے",
    heroP: "خواتین، بچیوں اور بچوں کے لیے تجربہ کار معلمہ کے ساتھ لائیو آن لائن کلاسز۔ چھوٹے گروپ، درست تجوید، اور آپ کی تلاوت پر حقیقی رہنمائی۔",
    cta1: "داخلے کے لیے درخواست دیں", cta2: "کورسز اور فیس دیکھیں", t1: "خاتون معلمہ", t2: "ہفتے میں 5 دن", tFrom: "شروع", perMonth: "/ ماہانہ", liveClass: "لائیو کلاس",
    coursesH: "کورسز اور ماہانہ فیس", coursesSub: "اپنی پسند کا طریقہ منتخب کریں۔ فیس ہر ماہ پیشگی ادا کی جاتی ہے۔", group: "گروپ کلاس", one: "ون ٹو ون", choose: "یہ منتخب کریں",
    whyH: "گھرانے ہمارے ساتھ کیوں پڑھتے ہیں",
    f1t: "خاتون معلمہ", f1d: "خواتین، بچیوں اور بچوں کے لیے محفوظ اور پُرسکون ماحول۔",
    f2t: "سطح کے مطابق کلاسز", f2d: "طلبہ کو ان کی پڑھائی کی سطح کے مطابق گروپ کیا جاتا ہے۔",
    f3t: "تلاوت ریکارڈ کریں، رائے پائیں", f3d: "ہوم ورک میں اپنی تلاوت ریکارڈ کریں۔ معلمہ سنتی ہیں اور جواب دیتی ہیں۔",
    f4t: "ہر پارے کی پیش رفت", f4d: "اپنے پورٹل میں پارہ، تجوید کی سطح اور حاضری دیکھیں۔",
    f5t: "آن لائن ادائیگی", f5d: "اپنے لاگ اِن سے UPI یا کارڈ کے ذریعے ماہانہ فیس ادا کریں۔",
    f6t: "گھر بیٹھے سیکھیں", f6d: "فون یا لیپ ٹاپ پر ایک ٹیپ سے لائیو کلاس میں شامل ہوں۔",
    howH: "داخلہ کیسے لیں", s1t: "واٹس ایپ پر پیغام بھیجیں", s1d: "طالب علم کا نام، عمر اور مطلوبہ کورس بھیجیں۔",
    s2t: "بیچ کی تصدیق کریں", s2d: "ہم آپ کے لیے موزوں وقت اور بیچ کی تصدیق کرتے ہیں۔", s3t: "فیس ادا کریں اور شروع کریں", s3d: "ماہانہ فیس ادا کریں اور باقاعدہ کلاسز شروع کریں۔",
    faqH: "والدین کے سوالات", q1: "کون داخلہ لے سکتا ہے؟", a1: "خواتین، بچیاں اور بچے۔ تمام کلاسز خاتون معلمہ پڑھاتی ہیں۔",
    q2: "کلاسز کن دنوں میں ہوتی ہیں؟", a2: "ہفتے میں پانچ دن۔ ہفتہ اور اتوار کی چھٹی ہے۔",
    q3: "فیس کیسے ادا کروں؟", a3: "فیس ہر ماہ پیشگی ادا کی جاتی ہے۔ آپ اپنے اسٹوڈنٹ لاگ اِن سے آن لائن ادا کر سکتے ہیں۔",
    q4: "شامل ہونے کے لیے کیا چاہیے؟", a4: "انٹرنیٹ والا فون یا لیپ ٹاپ اور چلتا ہوا مائیکروفون۔",
    q5: "گروپ یا ون ٹو ون؟", a5: "گروپ کلاس کی فیس کم ہے اور اکثر طلبہ کے لیے موزوں ہے۔ ون ٹو ون میں مکمل انفرادی توجہ ملتی ہے۔",
    joinH: "داخلے کے لیے درخواست", joinP: "یہ فارم بھریں، ہم آپ سے رابطہ کر کے وقت اور بیچ کی تصدیق کریں گے۔", name: "طالب علم کا نام", age: "عمر", wa: "واٹس ایپ نمبر",
    course: "کورس", trialChk: "پہلے ٹرائل کلاس چاہیے", trialDate: "پسندیدہ تاریخ", trialTime: "پسندیدہ وقت", submit: "درخواست بھیجیں",
    received: "درخواست موصول ہو گئی", receivedP: "ہم جلد رابطہ کریں گے۔ جلدی کے لیے ابھی پیغام بھی بھیج سکتے ہیں۔", contWa: "واٹس ایپ پر جاری رکھیں",
    foot1: "پیر تا جمعہ کلاسز · فیس ہر ماہ پیشگی", footLogin: "طلبہ اور اساتذہ کا لاگ اِن",
    signIn: "لاگ اِن", email: "ای میل", password: "پاس ورڈ", signingIn: "لاگ اِن ہو رہا ہے…", back: "ویب سائٹ پر واپس", keep: "اس ڈیوائس پر لاگ اِن رکھیں",
    admin: "ایڈمن", teacher: "استاد", student: "طالب علم", parent: "والدین", overview: "جائزہ", people: "افراد", batches: "بیچز", fees: "فیس",
    admissions: "داخلے", recordings: "ریکارڈنگز", attendance: "حاضری", progress: "پیش رفت", homework: "ہوم ورک", daily: "روزانہ ریکارڈ",
    quizzes: "کوئز", myLearning: "میری پڑھائی", myChildren: "میرے بچے", logout: "لاگ آؤٹ", notify: "اطلاعات آن کریں", notifyOn: "اطلاعات چالو (بند کرنے کے لیے دبائیں)", notifyBlocked: "براؤزر کے سیٹنگز میں اطلاعات بند ہیں",
  },
  hi: {
    nCourses: "कोर्स", nWhy: "हमें क्यों चुनें", nHow: "कैसे जुड़ें", nFaq: "सवाल", login: "लॉग इन", portal: "मेरा पोर्टल", apply: "दाखिला",
    tag: "दाखिले जारी हैं", h1a: "भरोसे के साथ क़ुरआन पढ़ें,", h1b: "अपने घर से",
    heroP: "महिलाओं, बच्चियों और बच्चों के लिए अनुभवी शिक्षिका के साथ लाइव ऑनलाइन क्लास। छोटे ग्रुप, सही तजवीद और आपकी तिलावत पर सच्चा फ़ीडबैक।",
    cta1: "दाखिले के लिए आवेदन करें", cta2: "कोर्स और फ़ीस देखें", t1: "महिला शिक्षिका", t2: "हफ़्ते में 5 दिन", tFrom: "शुरू", perMonth: "/ माह", liveClass: "लाइव क्लास",
    coursesH: "कोर्स और मासिक फ़ीस", coursesSub: "अपनी पसंद का तरीका चुनें। फ़ीस हर महीने पहले जमा होती है।", group: "ग्रुप क्लास", one: "वन-टू-वन", choose: "यह चुनें",
    whyH: "परिवार हमारे साथ क्यों पढ़ते हैं",
    f1t: "महिला शिक्षिका", f1d: "महिलाओं, बच्चियों और बच्चों के लिए सुरक्षित और आरामदायक माहौल।",
    f2t: "स्तर के अनुसार क्लास", f2d: "विद्यार्थियों को उनके पढ़ने के स्तर के अनुसार ग्रुप में रखा जाता है।",
    f3t: "तिलावत रिकॉर्ड करें, फ़ीडबैक पाएँ", f3d: "होमवर्क में अपनी तिलावत रिकॉर्ड करें। शिक्षिका सुनकर जवाब देती हैं।",
    f4t: "हर पारे की प्रगति", f4d: "अपने पोर्टल में पारा, तजवीद का स्तर और उपस्थिति देखें।",
    f5t: "ऑनलाइन भुगतान", f5d: "अपने लॉग इन से UPI या कार्ड द्वारा मासिक फ़ीस भरें।",
    f6t: "घर बैठे सीखें", f6d: "फ़ोन या लैपटॉप पर एक टैप से लाइव क्लास में जुड़ें।",
    howH: "कैसे जुड़ें", s1t: "WhatsApp पर संदेश भेजें", s1d: "विद्यार्थी का नाम, उम्र और चाहा गया कोर्स भेजें।",
    s2t: "बैच की पुष्टि करें", s2d: "हम आपके लिए सही समय और बैच की पुष्टि करते हैं।", s3t: "फ़ीस भरें और शुरू करें", s3d: "मासिक फ़ीस जमा करें और नियमित क्लास शुरू करें।",
    faqH: "अभिभावकों के सवाल", q1: "कौन जुड़ सकता है?", a1: "महिलाएँ, बच्चियाँ और बच्चे। सभी क्लास महिला शिक्षिका लेती हैं।",
    q2: "क्लास किन दिनों में होती हैं?", a2: "हफ़्ते में पाँच दिन। शनिवार और रविवार की छुट्टी है।",
    q3: "फ़ीस कैसे भरूँ?", a3: "फ़ीस हर महीने पहले जमा होती है। आप अपने स्टूडेंट लॉग इन से ऑनलाइन भर सकते हैं।",
    q4: "जुड़ने के लिए क्या चाहिए?", a4: "इंटरनेट वाला फ़ोन या लैपटॉप और चालू माइक्रोफ़ोन।",
    q5: "ग्रुप या वन-टू-वन?", a5: "ग्रुप क्लास की फ़ीस कम है और ज़्यादातर विद्यार्थियों के लिए ठीक है। वन-टू-वन में पूरा व्यक्तिगत ध्यान मिलता है।",
    joinH: "दाखिले के लिए आवेदन", joinP: "यह फ़ॉर्म भरें, हम संपर्क करके समय और बैच की पुष्टि करेंगे।", name: "विद्यार्थी का नाम", age: "उम्र", wa: "WhatsApp नंबर",
    course: "कोर्स", trialChk: "पहले ट्रायल क्लास चाहिए", trialDate: "पसंदीदा तारीख़", trialTime: "पसंदीदा समय", submit: "अनुरोध भेजें",
    received: "अनुरोध मिल गया", receivedP: "हम जल्द संपर्क करेंगे। जल्दी के लिए अभी संदेश भी भेज सकते हैं।", contWa: "WhatsApp पर जारी रखें",
    foot1: "सोमवार से शुक्रवार क्लास · फ़ीस हर माह पहले", footLogin: "विद्यार्थी और शिक्षक लॉग इन",
    signIn: "लॉग इन", email: "ईमेल", password: "पासवर्ड", signingIn: "लॉग इन हो रहा है…", back: "वेबसाइट पर वापस", keep: "इस डिवाइस पर साइन इन रखें",
    admin: "एडमिन", teacher: "शिक्षक", student: "विद्यार्थी", parent: "अभिभावक", overview: "अवलोकन", people: "लोग", batches: "बैच", fees: "फ़ीस",
    admissions: "दाखिले", recordings: "रिकॉर्डिंग", attendance: "उपस्थिति", progress: "प्रगति", homework: "होमवर्क", daily: "दैनिक रिकॉर्ड",
    quizzes: "क्विज़", myLearning: "मेरी पढ़ाई", myChildren: "मेरे बच्चे", logout: "लॉग आउट", notify: "सूचनाएँ चालू करें", notifyOn: "सूचनाएँ चालू (बंद करने के लिए टैप करें)", notifyBlocked: "ब्राउज़र के सेटिंग्स में सूचनाएँ बंद हैं",
  },
};

const Ctx = createContext(null);
export const useT = () => useContext(Ctx);

export const savedLang = () => {
  const l = typeof localStorage === "undefined" ? null : localStorage.getItem("lang");
  return D[l] ? l : "en";
};

export const applyLang = (lang) => {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ur" ? "rtl" : "ltr";
};

export function LangProvider({ children }) {
  const [lang, setLang] = useState(savedLang);
  useEffect(() => {
    applyLang(lang);
    localStorage.setItem("lang", lang);
  }, [lang]);
  const t = useCallback((k) => D[lang][k] ?? D.en[k] ?? k, [lang]);
  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}

export function LangSwitch() {
  const { lang, setLang } = useT();
  return (
    <select className="langsel" value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Language">
      <option value="en">English</option><option value="ur">اردو</option><option value="hi">हिन्दी</option>
    </select>
  );
}
