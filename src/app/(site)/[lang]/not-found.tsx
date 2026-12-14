'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';

// Kept here because this screen runs in the browser, without the full message files.
const TEXT: Record<string, [title: string, home: string]> = {
  en: ['Page not found', 'Go to Home'],
  hi: ['पेज नहीं मिला', 'होम पर जाएँ'],
  mr: ['पान सापडले नाही', 'मुख्यपृष्ठावर जा'],
  ta: ['பக்கம் கிடைக்கவில்லை', 'முகப்புக்குச் செல்'],
  te: ['పేజీ కనబడలేదు', 'హోమ్‌కు వెళ్లండి'],
  bn: ['পাতাটি পাওয়া যায়নি', 'হোমে যান'],
  kn: ['ಪುಟ ಸಿಗಲಿಲ್ಲ', 'ಮುಖಪುಟಕ್ಕೆ ಹೋಗಿ'],
  ml: ['പേജ് കണ്ടെത്തിയില്ല', 'ഹോമിലേക്ക് പോകുക'],
  gu: ['પેજ મળ્યું નથી', 'હોમ પર જાઓ'],
  pa: ['ਪੰਨਾ ਨਹੀਂ ਮਿਲਿਆ', 'ਹੋਮ ’ਤੇ ਜਾਓ'],
};

export default function NotFound() {
  const lang = String(useParams().lang ?? 'en');
  const [title, home] = TEXT[lang] ?? TEXT.en;
  return (
    <div className="panel soon">
      <p className="eyebrow">404</p>
      <h1>{title}</h1>
      <div className="loader" aria-hidden="true"><span className="pocket" /><span className="ball" /></div>
      <Link className="btn btn-primary" href={`/${lang}`}>{home}</Link>
    </div>
  );
}
