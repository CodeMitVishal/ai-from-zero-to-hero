// langnote.js — the lessons are written in English. Visitors whose browser asks for another language
// see one short note in their own language, once, until they close it. Add a language by adding a line.
export const LANG_NOTE = {
  de: 'Die Lektionen gibt es nur auf Englisch. Ihr Browser kann den Text übersetzen.',
  fr: 'Les leçons sont disponibles uniquement en anglais. Votre navigateur peut traduire le texte.',
  es: 'Las lecciones solo están disponibles en inglés. Tu navegador puede traducir el texto.',
  it: 'Le lezioni sono disponibili solo in inglese. Il tuo browser può tradurre il testo.',
  pt: 'As aulas estão disponíveis apenas em inglês. O seu navegador pode traduzir o texto.',
  nl: 'De lessen zijn alleen in het Engels beschikbaar. Je browser kan de tekst vertalen.',
  pl: 'Lekcje są dostępne tylko w języku angielskim. Twoja przeglądarka może przetłumaczyć tekst.',
  tr: 'Dersler yalnızca İngilizce olarak mevcuttur. Tarayıcınız metni çevirebilir.',
  ru: 'Уроки доступны только на английском языке. Ваш браузер может перевести текст.',
  uk: 'Уроки доступні лише англійською мовою. Ваш браузер може перекласти текст.',
  hi: 'पाठ केवल अंग्रेज़ी में उपलब्ध हैं। आपका ब्राउज़र सामग्री का अनुवाद कर सकता है।',
  bn: 'পাঠগুলো শুধু ইংরেজিতে পাওয়া যায়। আপনার ব্রাউজার লেখাটি অনুবাদ করতে পারে।',
  mr: 'धडे फक्त इंग्रजीत उपलब्ध आहेत. तुमचा ब्राउझर मजकुराचे भाषांतर करू शकतो.',
  gu: 'પાઠ ફક્ત અંગ્રેજીમાં ઉપલબ્ધ છે. તમારું બ્રાઉઝર લખાણનો અનુવાદ કરી શકે છે.',
  ta: 'பாடங்கள் ஆங்கிலத்தில் மட்டுமே கிடைக்கின்றன. உங்கள் உலாவி உரையை மொழிபெயர்க்க முடியும்.',
  te: 'పాఠాలు ఆంగ్లంలో మాత్రమే అందుబాటులో ఉన్నాయి. మీ బ్రౌజర్ వచనాన్ని అనువదించగలదు.',
  kn: 'ಪಾಠಗಳು ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಮಾತ್ರ ಲಭ್ಯವಿವೆ. ನಿಮ್ಮ ಬ್ರೌಸರ್ ಪಠ್ಯವನ್ನು ಅನುವಾದಿಸಬಹುದು.',
  ur: 'اسباق صرف انگریزی میں دستیاب ہیں۔ آپ کا براؤزر متن کا ترجمہ کر سکتا ہے۔',
  ar: 'الدروس متاحة باللغة الإنجليزية فقط. يمكن لمتصفحك ترجمة النص.',
  zh: '课程目前仅提供英文版。你的浏览器可以翻译页面文字。',
  ja: 'レッスンは英語のみで提供しています。ブラウザで文章を翻訳できます。',
  ko: '강의는 영어로만 제공됩니다. 브라우저에서 텍스트를 번역할 수 있습니다.',
  id: 'Pelajaran hanya tersedia dalam bahasa Inggris. Browser Anda dapat menerjemahkan teksnya.',
  vi: 'Các bài học chỉ có bằng tiếng Anh. Trình duyệt của bạn có thể dịch văn bản.',
};
export const RTL = new Set(['ar', 'ur']);
/** The visitor's first preferred language if it is not English and we have a note for it. */
export function noteLanguage(langs = (typeof navigator !== 'undefined' ? navigator.languages || [navigator.language] : [])) {
  const forced = typeof location !== 'undefined' && new URLSearchParams(location.search).get('lang'); // for testing: ?lang=de
  if (forced) langs = [forced];
  const first = String(langs[0] || 'en').toLowerCase().split('-')[0];
  return first !== 'en' && LANG_NOTE[first] ? first : null;
}
