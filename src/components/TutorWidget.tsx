import { useState } from 'react';
import { ArrowLeft, Bot, X } from 'lucide-react';
import { getTerm, terms } from '../data/terms';
import { weakTopics, type Result } from '../lib/store';
import type { Lang } from '../data/i18n';

type Persona = 'tutor' | 'seller' | 'buyer' | 'lawyer';

type Props = {
  close: () => void;
  results: Result[];
  lang: Lang;
};

export default function TutorWidget({ close, results, lang }: Props) {
  const [persona, setPersona] = useState<Persona>('tutor');
  const [q, setQ] = useState('');
  const [messages, setMessages] = useState<{ me: boolean; text: string }[]>([
    {
      me: false,
      text:
        lang === 'en'
          ? 'Welcome to INCOTERMS AI TUTOR! Ask about any rule (EXW..DDP), compare two terms (e.g. FOB vs FCA), or switch persona to simulate seller/buyer/lawyer.'
          : lang === 'fr'
            ? 'Bienvenue sur INCOTERMS AI TUTOR ! Demandez une règle, comparez deux Incoterms (ex. CIF vs CIP) ou changez de rôle.'
            : 'مرحباً! أنا INCOTERMS AI TUTOR. اسأل عن أي مصطلح (EXW..DDP)، أو قارن بين مصطلحين (مثل CIF vs CIP)، أو اطلب تمريناً حسب مستواك، وسأميّز دائماً بين قاعدة ICC وبين العقد والقانون.',
    },
  ]);

  function replyFor(query: string): string {
    const upper = query.toUpperCase();
    const mentioned = terms.filter((t) => new RegExp(`\\b${t.code}\\b`).test(upper));
    const weak = weakTopics(results);

    const personaPrefix =
      persona === 'seller'
        ? '[منظور البائع / المصدّر]: '
        : persona === 'buyer'
          ? '[منظور المشتري / المستورد]: '
          : persona === 'lawyer'
            ? '[منظور المستشار القانوني]: '
            : '';

    if (mentioned.length >= 2) {
      const a = mentioned[0];
      const b = mentioned[1];
      return (
        `${personaPrefix}مقارنة (${a.code} مقابل ${b.code}) وفق ICC Incoterms® 2020 Pub. 723E:\n` +
        `• التسليم والمخاطر: ${a.code} (${a.risk}) | ${b.code} (${b.risk}).\n` +
        `• النقل: ${a.code} (${a.mode}) | ${b.code} (${b.mode}).\n` +
        `• التأمين: ${a.code} (${a.insurance}) | ${b.code} (${b.insurance}).\n` +
        `تنبيه: الشروط العقدية الأخرى (الدفع والملكية والتحكيم) يحددها العقد وليس Incoterms.`
      );
    }

    if (mentioned.length === 1) {
      const t = getTerm(mentioned[0].code);
      return (
        `${personaPrefix}${t.code} (${t.name} - ${t.ar}):\n` +
        `• التسليم: ${t.delivery}\n` +
        `• انتقال المخاطر: ${t.risk}\n` +
        `• التأمين: ${t.insurance}\n` +
        `• الجمارك: تصدير (${t.export}) | استيراد (${t.import}).\n` +
        `المصدر: ICC Incoterms® 2020؛ أما الملكية أو التعويضات فتخضع للعقد والقانون/CISG.`
      );
    }

    if (query.includes('ملكية') || upper.includes('OWNERSHIP') || upper.includes('PROPRI')) {
      return `${personaPrefix}قاعدة جوهرية: قواعد Incoterms® 2020 لا تنظم انتقال الملكية! تنظم فقط التسليم والمخاطر وتوزيع التكاليف والجمركة. انتقال الملكية يخضع لبند الاحتفاظ بالملكية في العقد والقانون الوطني الواجب التطبيق.`;
    }

    if (query.includes('تمرين') || query.includes('اقترح') || upper.includes('WEAK') || upper.includes('PRACTICE')) {
      if (weak.length) {
        return `${personaPrefix}بناءً على نتائجك، أنصحك بالتركيز على محور: (${weak.join('، ')}). افتح قسم «الاختبارات الذكية» بالوضع التكيفي أو «مختبر الكوارث» للتدريب المستهدف.`;
      }
      return `${personaPrefix}أداؤك متوازن! جرّب «المسألة المطولة 1» في قسم المسائل التطبيقية أو «تحدي العقول» لاختبار مستواك تحت ضغط الوقت.`;
    }

    if (query.includes('CISG') || query.includes('فيينا')) {
      return `${personaPrefix}اتفاقية فيينا للبيع الدولي (CISG) تكمل Incoterms: قواعد ICC تحدد التسليم والمخاطر والتكاليف، بينما تعالج CISG تكوين العقد والمطابقة والإخلال والتعويضات عند انطباقها، ما لم يتفق الطرفان على استبعادها.`;
    }

    return `${personaPrefix}أجيبك من قاعدة موثقة لـ ICC Incoterms® 2020: اذكر رمز مصطلح مثل CIP أو FOB، أو اكتب "CIF vs CIP" للمقارنة، أو اسأل عن "الملكية" أو "CISG" أو اكتب "اقترح تمريناً".`;
  }

  function ask() {
    if (!q.trim()) return;
    const query = q.trim();
    const answer = replyFor(query);
    setMessages((m) => [...m, { me: true, text: query }, { me: false, text: answer }]);
    setQ('');
  }

  return (
    <div className="tutor" role="dialog" aria-label="INCOTERMS AI TUTOR">
      <div className="tutorHead">
        <Bot />
        <div>
          <b>INCOTERMS AI TUTOR</b>
          <small>
            <i /> قاعدة معرفية موثقة • ICC 2020
          </small>
        </div>
        <button onClick={close} aria-label="Close tutor">
          <X />
        </button>
      </div>
      <div className="personaBar">
        {(
          [
            ['tutor', 'المدرب'],
            ['seller', 'البائع'],
            ['buyer', 'المشتري'],
            ['lawyer', 'المحامي'],
          ] as [Persona, string][]
        ).map(([p, label]) => (
          <button key={p} type="button" className={persona === p ? 'on' : ''} onClick={() => setPersona(p)}>
            {label}
          </button>
        ))}
      </div>
      <div className="messages">
        {messages.map((m, i) => (
          <p key={i} className={m.me ? 'me' : ''}>
            {m.text}
          </p>
        ))}
      </div>
      <div className="tutorInput">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && ask()}
          placeholder="اسأل عن CIF vs CIP أو الملكية أو اقترح تمريناً..."
        />
        <button onClick={ask} aria-label="Send">
          <ArrowLeft />
        </button>
      </div>
    </div>
  );
}
