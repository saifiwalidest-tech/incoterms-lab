import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Check, ChevronDown } from 'lucide-react';
import { casesBank } from '../data/cases';

type Props = {
  addXP: (n: number) => void;
};

export default function CasesLab({ addXP }: Props) {
  const [levelFilter, setLevelFilter] = useState<'الكل' | 'مبتدئ' | 'متوسط' | 'خبير' | 'مطولة'>('الكل');
  const [caseIdx, setCaseIdx] = useState(0);
  const [showSteps, setShowSteps] = useState(0);
  const [attempt, setAttempt] = useState('');
  const [checked, setChecked] = useState<boolean | null>(null);

  const visibleCases = useMemo(() => {
    if (levelFilter === 'الكل') return casesBank;
    if (levelFilter === 'مطولة') return casesBank.filter((c) => c.isLongCase);
    return casesBank.filter((c) => c.level === levelFilter);
  }, [levelFilter]);

  const activeCase = visibleCases[caseIdx] ?? visibleCases[0];

  function selectCase(i: number) {
    setCaseIdx(i);
    setShowSteps(0);
    setAttempt('');
    setChecked(null);
  }

  function verifyAttempt() {
    const val = Number(attempt.replace(/[\s,]/g, ''));
    const ok = Number.isFinite(val) && Math.abs(val - activeCase.expectedValue) <= 1;
    setChecked(ok);
    if (ok) addXP(25);
    setShowSteps((s) => Math.max(1, s));
  }

  return (
    <main className="page">
      <div className="pageTitle">
        <span>بنك المسائل والحالات التطبيقية</span>
        <h1>احسب الصفقة خطوة بخطوة.</h1>
        <p>ثلاثة مستويات جامعية بالإضافة إلى وضع المسائل المطولة (500 إلى 1500 كلمة). الحل يظهر تدريجياً بعد محاولتك.</p>
      </div>

      <div className="docTabs">
        {(['الكل', 'مبتدئ', 'متوسط', 'خبير', 'مطولة'] as const).map((lvl) => (
          <button
            key={lvl}
            className={levelFilter === lvl ? 'active' : ''}
            onClick={() => {
              setLevelFilter(lvl);
              setCaseIdx(0);
              setShowSteps(0);
              setAttempt('');
              setChecked(null);
            }}
          >
            {lvl === 'مطولة' ? 'المسائل المطولة (500+ كلمة)' : lvl}
          </button>
        ))}
      </div>

      <div className="docTabs">
        {visibleCases.map((c, i) => (
          <button key={c.id} className={i === caseIdx ? 'active' : ''} onClick={() => selectCase(i)}>
            <BookOpen size={14} /> {c.level}: {c.title.split(':')[0]}
          </button>
        ))}
      </div>

      <section className="caseDoc">
        <div className="caseTag">
          المستوى: {activeCase.level}
          {activeCase.isLongCase ? ` • مسألة مطولة (~${activeCase.wordCountApprox} كلمة)` : ''}
        </div>
        <h2>{activeCase.title}</h2>
        <p className="caseSummary">{activeCase.summary}</p>
        <div className="caseNarrative">
          {activeCase.narrative.split('\n\n').map((para, idx) => (
            <p key={idx}>{para}</p>
          ))}
        </div>

        <div className="costGrid">
          {activeCase.costs.map((c) => (
            <div key={c.label}>
              <span>{c.label}</span>
              <b>
                {c.value.toLocaleString()} {activeCase.currency}
              </b>
            </div>
          ))}
        </div>

        <h3>تحقق من محاولتك الحسابية أولاً ({activeCase.promptTerm})</h3>
        <div className="attempt">
          <input
            inputMode="numeric"
            value={attempt}
            onChange={(e) => setAttempt(e.target.value)}
            placeholder={`أدخل قيمة ${activeCase.promptTerm} بـ ${activeCase.currency}`}
          />
          <button className="btn" onClick={verifyAttempt}>
            تحقق من المحاولة <Check size={16} />
          </button>
          {checked !== null && (
            <span className={checked ? 'good' : 'bad'}>
              {checked
                ? `إجابة صحيحة! (${activeCase.expectedValue.toLocaleString()} ${activeCase.currency}) +25 XP`
                : `راجع البنود المشمولة في ${activeCase.promptTerm} ثم كشف الخطوات تدريجياً`}
            </span>
          )}
        </div>
      </section>

      <div className="solution">
        <div>
          <h2>الحل النموذجي التدريجي</h2>
          <span>
            {showSteps}/{activeCase.steps.length} خطوات
          </span>
        </div>
        {showSteps === 0 && <p>لن نكشف الحل الكامل قبل محاولتك. ابدأ بإدخال رقمك أو اطلب الخطوة الأولى.</p>}

        {activeCase.steps.slice(0, showSteps).map((step, idx) => (
          <motion.div key={step.title} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
            <h3>{step.title}</h3>
            <p>{step.body}</p>
            {idx === 4 && (
              <div className="calcTable">
                {activeCase.computedTerms.map((row) => (
                  <div key={row.term}>
                    <b>{row.term}</b>
                    <span>
                      {row.value.toLocaleString()} {activeCase.currency}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        ))}

        <button
          className="btn secondary"
          disabled={showSteps >= activeCase.steps.length}
          onClick={() => setShowSteps((s) => Math.min(activeCase.steps.length, s + 1))}
        >
          {showSteps === 0 ? 'كشف الحل النموذجي خطوة بخطوة' : 'اكشف الخطوة التالية'} <ChevronDown size={16} />
        </button>
      </div>
    </main>
  );
}
