import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Check, Clock3, HelpCircle, RotateCcw, Scale, Trophy, Zap } from 'lucide-react';
import { brainPuzzles, type BrainPuzzle } from '../data/content';

type Props = {
  record: (topic: string, correct: boolean) => void;
  xp: number;
};

const MODE_LABELS: Record<string, string> = {
  all: 'جميع التحديات',
  loss_bearer: 'من يتحمل الخسارة؟',
  contract_error: 'اكتشف خطأ العقد',
  order_stages: 'ترتيب المراحل',
  party_match: 'مطابقة الأطراف',
  duel: 'المصطلحات المتشابهة',
};

export default function BrainChallenge({ record, xp }: Props) {
  const [filter, setFilter] = useState<string>('all');
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [hintLevel, setHintLevel] = useState(0);
  const [time, setTime] = useState(35);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const pool: BrainPuzzle[] = useMemo(
    () => (filter === 'all' ? brainPuzzles : brainPuzzles.filter((p) => p.mode === filter)),
    [filter]
  );

  const puzzle = pool[idx] ?? pool[0];

  useEffect(() => {
    if (picked !== null || done) return;
    const timer = setInterval(() => setTime((t) => (t > 0 ? t - 1 : 0)), 1000);
    return () => clearInterval(timer);
  }, [picked, done, idx]);

  useEffect(() => {
    if (time === 0 && picked === null) setPicked(-1);
  }, [time, picked]);

  function choose(optIdx: number) {
    if (picked !== null) return;
    setPicked(optIdx);
    const ok = optIdx === puzzle.answer;
    if (ok) setScore((s) => s + 1);
    record('تحدي العقول', ok);
  }

  function nextPuzzle() {
    if (idx + 1 >= pool.length) {
      setDone(true);
      return;
    }
    setIdx((i) => i + 1);
    setPicked(null);
    setHintLevel(0);
    setTime(35);
  }

  function restart(nextFilter = filter) {
    setFilter(nextFilter);
    setIdx(0);
    setPicked(null);
    setHintLevel(0);
    setTime(35);
    setScore(0);
    setDone(false);
  }

  return (
    <main className="page">
      <div className="pageTitle">
        <span>INCOTERMS BRAIN CHALLENGE</span>
        <h1>ألغاز وتحديات الخبراء الموقوتة.</h1>
        <p>اكتشف أخطاء العقود، حدّد من يتحمل الخسارة، واستفد من التلميحات التدريجية والأساس القانوني.</p>
      </div>

      <div className="docTabs">
        {Object.entries(MODE_LABELS).map(([k, label]) => (
          <button key={k} className={filter === k ? 'active' : ''} onClick={() => restart(k)}>
            {label}
          </button>
        ))}
      </div>

      {done ? (
        <div className="quizStart">
          <Trophy />
          <span className="scoreRing">{Math.round((score / Math.max(1, pool.length)) * 100)}%</span>
          <h2>اكتمل التحدي الذهني!</h2>
          <p>حققت {score} من {pool.length} ألغاز صحيحة، ورصيدك الحالي {xp} XP.</p>
          <button className="btn" onClick={() => restart(filter)}>
            <RotateCcw size={16} /> إعادة الجولة
          </button>
        </div>
      ) : (
        <section className="question">
          <div className="qTop">
            <span>
              لغز {idx + 1} / {pool.length} • {puzzle.title}
            </span>
            <b className={time < 10 ? 'danger' : ''}>
              <Clock3 size={16} /> {time}s
            </b>
          </div>
          <div className="qProgress">
            <i style={{ width: `${((idx + 1) / pool.length) * 100}%` }} />
          </div>
          <h2>{puzzle.prompt}</h2>

          <div className="hintRow">
            <button
              type="button"
              className="btn secondary"
              disabled={hintLevel >= 2 || picked !== null}
              onClick={() => setHintLevel((h) => Math.min(2, h + 1))}
            >
              <HelpCircle size={16} /> {hintLevel === 0 ? 'تلميح أول' : hintLevel === 1 ? 'تلميح ثانٍ' : 'استُنفدت التلميحات'}
            </button>
            {hintLevel >= 1 && <span className="hintPill">💡 {puzzle.hints[0]}</span>}
            {hintLevel >= 2 && <span className="hintPill">🔎 {puzzle.hints[1]}</span>}
          </div>

          <div className="answers">
            {puzzle.options.map((opt, i) => (
              <button
                key={opt}
                disabled={picked !== null}
                className={picked !== null ? (i === puzzle.answer ? 'correct' : i === picked ? 'wrong' : '') : ''}
                onClick={() => choose(i)}
              >
                <span>{String.fromCharCode(65 + i)}</span>
                {opt}
                {picked !== null && i === puzzle.answer && <Check size={16} />}
              </button>
            ))}
          </div>

          {picked !== null && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="explanation">
              <Scale />
              <div>
                <b>{picked === puzzle.answer ? 'إجابة دقيقة (+20 XP)' : 'الأساس القانوني النموذجي'}</b>
                <p>{puzzle.legalBasis}</p>
              </div>
              <button className="btn" onClick={nextPuzzle}>
                {idx + 1 === pool.length ? 'عرض النتيجة' : 'اللغز التالي'} <ArrowLeft size={16} />
              </button>
            </motion.div>
          )}
        </section>
      )}

      <div className="xpNote">
        <Zap size={16} /> رصيد الخبرة: {xp} XP • نصيحة: استخدام التلميح لا يخصم من نقاطك في التدريب.
      </div>
    </main>
  );
}
