import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Anchor, ArrowLeft, ArrowUpLeft, Award, BarChart3, BookOpen, Bot, Box, Brain,
  Building2, Calculator, Check, ChevronDown, CircleAlert, CircleDollarSign, Clock3,
  Download, FileCheck2, FileText, Flag, Globe2, GraduationCap, Home as HomeIcon,
  Layers3, MapPin, Moon, Pause, Plane, Play, Plus, RotateCcw, Scale, Search,
  ShieldCheck, Ship, Sparkles, Sun, Trophy, Truck, Users, Volume2, VolumeX,
  Warehouse, X, Zap,
} from 'lucide-react';
import { terms, getTerm, riskStage, costStage, termField } from './data/terms';
import {
  buildAdaptiveQuizPool,
  contractBugs,
  deals,
  disasters,
  legalTopics,
  questions,
  tradeDocuments,
} from './data/content';
import { stagesByLang, tr, type Lang } from './data/i18n';
import { loadState, saveState, level, mastery, weakTopics, type CustomQuizItem, type Role, type State } from './lib/store';
import Logistics3DScene from './components/Logistics3DScene';
import BrainChallenge from './components/BrainChallenge';
import CasesLab from './components/CasesLab';
import TutorWidget from './components/TutorWidget';

type Page =
  | 'home'
  | 'terms'
  | 'sim'
  | 'deal'
  | 'disaster'
  | 'quiz'
  | 'cases'
  | 'challenge'
  | 'docs'
  | 'legal'
  | 'algeria'
  | 'teacher'
  | 'dashboard';

const NAV_ITEMS: [Page, string, typeof HomeIcon][] = [
  ['home', 'navHome', HomeIcon],
  ['terms', 'navTerms', BookOpen],
  ['sim', 'navSim', Ship],
  ['deal', 'navDeal', Building2],
  ['disaster', 'navDisaster', CircleAlert],
  ['quiz', 'navQuiz', Brain],
  ['cases', 'navCases', Calculator],
  ['challenge', 'navChallenge', Zap],
  ['docs', 'navDocs', FileText],
  ['legal', 'navLegal', Scale],
  ['algeria', 'navAlgeria', Flag],
  ['dashboard', 'navDashboard', BarChart3],
  ['teacher', 'navTeacher', GraduationCap],
];

const playSound = (ok: boolean, enabled: boolean) => {
  if (!enabled) return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = ok ? 660 : 180;
    gain.gain.setValueAtTime(0.04, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
    osc.start();
    osc.stop(ctx.currentTime + 0.17);
  } catch {
    // WebAudio blocked or unavailable in test environment
  }
};

function Btn({ children, onClick, kind = '', ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: string }) {
  return (
    <button className={`btn ${kind}`} onClick={onClick} {...p}>
      {children}
    </button>
  );
}

function PageTitle({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) {
  return (
    <div className="pageTitle">
      <span>{eyebrow}</span>
      <h1>{title}</h1>
      <p>{text}</p>
    </div>
  );
}

function Info({ title, text, icon: Icon }: { title: string; text: string; icon: typeof MapPin }) {
  return (
    <div className="info">
      <Icon />
      <div>
        <h3>{title}</h3>
        <p>{text}</p>
      </div>
    </div>
  );
}

function Header({
  page,
  setPage,
  dark,
  setDark,
  snd,
  setSnd,
  lang,
  setLang,
  state,
  setRole,
}: {
  page: Page;
  setPage: (p: Page) => void;
  dark: boolean;
  setDark: (b: boolean) => void;
  snd: boolean;
  setSnd: (b: boolean) => void;
  lang: Lang;
  setLang: (l: Lang) => void;
  state: State;
  setRole: (r: Role) => void;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <header className="top">
        <button className="brand" onClick={() => setPage('home')}>
          <span className="brandmark">
            <Anchor size={24} />
          </span>
          <span>
            <b>
              INCOTERMS <i>LAB</i>
            </b>
            <small>{tr(lang, 'brandSub')}</small>
          </span>
        </button>

        <nav className="topnav" aria-label="Main navigation">
          <button onClick={() => setPage('terms')}>{tr(lang, 'navTerms')}</button>
          <button onClick={() => setPage('sim')}>{tr(lang, 'navSim')}</button>
          <button onClick={() => setPage('quiz')}>{tr(lang, 'navQuiz')}</button>
          <button onClick={() => setPage('challenge')}>{tr(lang, 'navChallenge')}</button>
          <button onClick={() => setPage('dashboard')}>
            <BarChart3 size={17} /> {tr(lang, 'navDashboard')}
          </button>
        </nav>

        <div className="tools">
          <select aria-label="Role" value={state.role} onChange={(e) => setRole(e.target.value as Role)}>
            <option value="student">{tr(lang, 'roleStudent')}</option>
            <option value="teacher">{tr(lang, 'roleTeacher')}</option>
            <option value="admin">{tr(lang, 'roleAdmin')}</option>
          </select>
          <select aria-label="Language" value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
            <option value="ar">AR</option>
            <option value="fr">FR</option>
            <option value="en">EN</option>
          </select>
          <button title="Sound" aria-label="Toggle sound" onClick={() => setSnd(!snd)}>
            {snd ? <Volume2 /> : <VolumeX />}
          </button>
          <button title="Theme" aria-label="Toggle theme" onClick={() => setDark(!dark)}>
            {dark ? <Sun /> : <Moon />}
          </button>
          <button className="avatar" aria-label="Profile" onClick={() => setPage('dashboard')}>
            {state.studentName.slice(0, 1) || 'م'}
          </button>
          <button className="menu" aria-label="Menu" onClick={() => setOpen(!open)}>
            <Layers3 />
          </button>
        </div>
      </header>

      <aside className={open ? 'sidebar open' : 'sidebar'} aria-label="Academy sections">
        {NAV_ITEMS.map(([id, key, Icon]) => (
          <button
            key={id}
            className={page === id ? 'active' : ''}
            onClick={() => {
              setPage(id);
              setOpen(false);
            }}
          >
            <Icon size={18} />
            {tr(lang, key)}
            <ArrowUpLeft size={14} />
          </button>
        ))}
      </aside>
      {open && <div className="backdrop" onClick={() => setOpen(false)} />}
    </>
  );
}

function MiniSim() {
  return (
    <div className="miniSim">
      <div className="simTop">
        <span>
          <i /> محاكاة مباشرة
        </span>
        <b>CIF • Incoterms® 2020</b>
      </div>
      <div className="seaScene">
        <div className="factory">
          <Building2 />
          <small>المصنع</small>
        </div>
        <div className="truckAnim">
          <Truck />
        </div>
        <div className="shipAnim">
          <Ship size={65} />
        </div>
        <div className="port">
          <Warehouse />
          <small>ميناء الجزائر</small>
        </div>
        <svg viewBox="0 0 600 160">
          <path d="M10 120 Q150 70 280 120 T590 110" />
          <path className="dash" d="M50 100 Q300 10 540 95" />
        </svg>
        <span className="riskFlag">
          <Flag /> انتقال المخاطر
        </span>
      </div>
      <div className="simLegend">
        <span>
          <i className="sellerDot" /> مسؤولية البائع
        </span>
        <span>
          <i className="buyerDot" /> مسؤولية المشتري
        </span>
      </div>
    </div>
  );
}

function Home({ go, xp, lang }: { go: (p: Page) => void; xp: number; lang: Lang }) {
  return (
    <main>
      <section className="hero">
        <div className="herobg" />
        <div className="heroContent">
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}>
            <span className="eyebrow">
              <span /> {tr(lang, 'heroEyebrow')}
            </span>
            <h1>
              {tr(lang, 'heroTitle1')}
              <br />
              <em>{tr(lang, 'heroTitle2')}</em>
            </h1>
            <p>{tr(lang, 'heroDesc')}</p>
            <div className="heroBtns">
              <Btn onClick={() => go('terms')}>
                {tr(lang, 'ctaStart')} <ArrowLeft />
              </Btn>
              <Btn kind="secondary" onClick={() => go('sim')}>
                <Play size={18} /> {tr(lang, 'ctaSim')}
              </Btn>
              <Btn kind="secondary" onClick={() => go('quiz')}>
                <Brain size={18} /> {tr(lang, 'ctaQuiz')}
              </Btn>
              <Btn kind="secondary" onClick={() => go('challenge')}>
                <Zap size={18} /> {tr(lang, 'ctaChallenge')}
              </Btn>
            </div>
            <div className="micro">
              <span>
                <Check /> {tr(lang, 'micro1')}
              </span>
              <span>
                <Check /> {tr(lang, 'micro2')}
              </span>
              <span>
                <Check /> {tr(lang, 'micro3')}
              </span>
            </div>
          </motion.div>

          <div className="world">
            <div className="worldHead">
              <span>
                <i /> {tr(lang, 'worldTitle')}
              </span>
              <small>{tr(lang, 'worldBadge')}</small>
            </div>
            <svg viewBox="0 0 700 400" className="map" aria-label="Interactive Global Trade Map">
              <path
                className="continent"
                d="M42 110l35-50 89-31 61 19 14 41-32 36-21 58-54 16-27-39-43-7zM181 212l48 20 27 75-31 77-29-43-9-62-24-38zM330 76l50-38 69 16 21 26 50-9 95 39 52 55-29 43-68-14-33 35-57-18-33 12-30-54-35-22-18-43zM403 180l72 13 24 65-47 105-47-44-20-75zM576 270l48-24 44 35-20 45-59-5z"
              />
              <path className="route" d="M95 120 Q260 -10 485 144 T625 276" />
              <path className="route r2" d="M190 223 Q340 110 490 157" />
              <path className="route r3" d="M85 125 Q310 340 620 277" />
              <circle className="pulse" cx="490" cy="156" r="7" />
              <circle className="pulse" cx="402" cy="230" r="7" />
              <circle className="pulse" cx="116" cy="130" r="6" />
              <circle className="pulse" cx="613" cy="276" r="6" />
              <g className="shipMove" transform="translate(320 120)">
                <path d="M0 0h40l-7 11H8z" fill="#f2a93b" />
                <path d="M10-9h20V0H10z" fill="#dce9ed" />
                <path d="M13-14h12v5H13z" fill="#f2a93b" />
              </g>
              <g className="planeMove" transform="translate(450 80)">
                <path d="M0 0l33-4 13-15 5 1-5 16 15 5-1 4-18-1-10 12-4-1 4-12-17 1z" fill="#fff" />
              </g>
              <g className="truckMove" transform="translate(210 218)">
                <rect x="0" y="0" width="22" height="10" rx="2" fill="#27d4ba" />
                <rect x="22" y="2" width="9" height="8" rx="1" fill="#f0ad43" />
                <circle cx="6" cy="11" r="2.5" fill="#fff" />
                <circle cx="25" cy="11" r="2.5" fill="#fff" />
              </g>
            </svg>
            <div className="maplabel china">
              <i /> {tr(lang, 'originLabel')} <small>{tr(lang, 'originSub')}</small>
            </div>
            <div className="maplabel dz">
              <i /> {tr(lang, 'destLabel')} <small>{tr(lang, 'destSub')}</small>
            </div>
            <div className="shipment">
              <span className="miniicon">
                <Ship />
              </span>
              <div>
                <small>#IL-2026-084</small>
                <b>
                  {tr(lang, 'originLabel')} <ArrowLeft size={14} /> {tr(lang, 'destLabel')}
                </b>
              </div>
              <span className="transit">{tr(lang, 'transit')}</span>
            </div>
          </div>
        </div>

        <div className="heroStats">
          <div>
            <BookOpen />
            <span>
              <b>11</b>
              <small>{tr(lang, 'statTerms')}</small>
            </span>
          </div>
          <div>
            <Box />
            <span>
              <b>07</b>
              <small>{tr(lang, 'statLabs')}</small>
            </span>
          </div>
          <div>
            <Brain />
            <span>
              <b>{questions.length}+</b>
              <small>{tr(lang, 'statQuestions')}</small>
            </span>
          </div>
          <div>
            <Trophy />
            <span>
              <b>{xp}</b>
              <small>{tr(lang, 'statXp')}</small>
            </span>
          </div>
        </div>
      </section>

      <section className="section pathway">
        <div className="sectionTitle">
          <span>{tr(lang, 'pathwayEyebrow')}</span>
          <h2>{tr(lang, 'pathwayTitle')}</h2>
          <p>{tr(lang, 'pathwayDesc')}</p>
        </div>
        <div className="steps">
          {(
            [
              ['01', 'LEARN', 'تعلّم', 'افهم القواعد الـ11 باللغات الثلاث.', BookOpen, 'terms'],
              ['02', 'INTERACT', 'تفاعل', 'قارن المخاطر والتكاليف بصرياً.', Layers3, 'terms'],
              ['03', 'SIMULATE', 'حاكِ', 'أدر سلسلة النقل في مشهد 3D.', Ship, 'sim'],
              ['04', 'DECIDE', 'قرّر', 'أبرم الصفقات وعالج الحوادث.', Scale, 'deal'],
              ['05', 'MASTER', 'أتقن', 'اختبارات تكيفية وتحديات موقوتة.', Trophy, 'challenge'],
            ] as [string, string, string, string, typeof BookOpen, Page][]
          ).map(([n, en, t, d, Icon, p]) => (
            <button className="step" key={n} onClick={() => go(p)}>
              <small>
                {n} <span>{en}</span>
              </small>
              <span className="stepIcon">
                <Icon />
              </span>
              <h3>{t}</h3>
              <p>{d}</p>
              <ArrowUpLeft />
            </button>
          ))}
        </div>
      </section>

      <section className="section feature">
        <div>
          <span className="eyebrow">{tr(lang, 'featureEyebrow')}</span>
          <h2>
            {tr(lang, 'featureTitle1')}
            <br />
            {tr(lang, 'featureTitle2')}
          </h2>
          <p>{tr(lang, 'featureDesc')}</p>
          <ul>
            <li>
              <Check /> {tr(lang, 'featureList1')}
            </li>
            <li>
              <Check /> {tr(lang, 'featureList2')}
            </li>
            <li>
              <Check /> {tr(lang, 'featureList3')}
            </li>
          </ul>
          <Btn onClick={() => go('sim')}>
            {tr(lang, 'featureBtn')} <ArrowLeft />
          </Btn>
        </div>
        <MiniSim />
      </section>

      <section className="section bottomcta">
        <Sparkles />
        <h2>{tr(lang, 'bottomTitle')}</h2>
        <p>{tr(lang, 'bottomDesc')}</p>
        <div className="ctaRow">
          <Btn onClick={() => go('quiz')}>
            {tr(lang, 'ctaQuiz')} <ArrowLeft />
          </Btn>
          <Btn kind="secondary" onClick={() => go('challenge')}>
            {tr(lang, 'ctaChallenge')} <Zap />
          </Btn>
        </div>
      </section>
    </main>
  );
}

function Terms({ complete, completed, lang }: { complete: (code: string, xp: number) => void; completed: string[]; lang: Lang }) {
  const [selected, setSelected] = useState(terms[0]);
  const [compare, setCompare] = useState<string[]>([]);
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<'overview' | 'duties' | 'practice'>('overview');
  const shown = terms.filter((t) => (t.code + t.ar + t.fr + t.name).toLowerCase().includes(q.toLowerCase()));
  const stageList = stagesByLang[lang];

  return (
    <main className="page">
      <PageTitle
        eyebrow={tr(lang, 'navTerms')}
        title="11 Incoterms® 2020"
        text={tr(lang, 'heroDesc')}
      />
      <div className="search">
        <Search />
        <input placeholder={tr(lang, 'searchPlaceholder')} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <div className="termGrid">
        {shown.map((t) => (
          <button
            key={t.code}
            className={`termCard ${selected.code === t.code ? 'selected' : ''}`}
            onClick={() => {
              setSelected(t);
              setTab('overview');
            }}
          >
            <div>
              <b>{t.code}</b>
              <span>{t.group} GROUP</span>
            </div>
            <h3>{t.name}</h3>
            <p>{lang === 'fr' ? t.fr : lang === 'en' ? t.name : t.ar}</p>
            <small>{termField(t, 'mode', lang)}</small>
            <span
              className="compareCheck"
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                setCompare((c) => (c.includes(t.code) ? c.filter((x) => x !== t.code) : c.length < 4 ? [...c, t.code] : c));
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.stopPropagation();
                  setCompare((c) => (c.includes(t.code) ? c.filter((x) => x !== t.code) : c.length < 4 ? [...c, t.code] : c));
                }
              }}
            >
              {compare.includes(t.code) ? <Check /> : <Plus />} {tr(lang, 'compareBtn')}
            </span>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.section key={selected.code} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="termDetail">
          <div className="detailHead">
            <div>
              <span className="bigCode">{selected.code}</span>
              <div>
                <h2>{selected.name}</h2>
                <p>
                  {selected.ar} • {selected.fr}
                </p>
              </div>
            </div>
            <Btn kind="secondary" onClick={() => complete(selected.code, 30)}>
              <Award /> {completed.includes(selected.code) ? tr(lang, 'completedBadge') : tr(lang, 'markComplete')}
            </Btn>
          </div>

          <div className="tabs">
            {(
              [
                ['overview', tr(lang, 'tabOverview')],
                ['duties', tr(lang, 'tabDuties')],
                ['practice', tr(lang, 'tabPractice')],
              ] as const
            ).map(([k, label]) => (
              <button key={k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>
                {label}
              </button>
            ))}
          </div>

          {tab === 'overview' && (
            <div className="overview">
              <div className="riskVisual">
                <div className="routeLine">
                  <span style={{ [lang === 'ar' ? 'right' : 'left']: `${(riskStage[selected.code] / 6) * 100}%` }}>
                    <Flag />
                  </span>
                  {stageList.map((s, i) => (
                    <div key={s} className={i <= riskStage[selected.code] ? 'seller' : ''}>
                      <i />
                      {s}
                    </div>
                  ))}
                </div>
                <p>
                  <Flag /> {tr(lang, 'riskPoint')}: <b>{termField(selected, 'risk', lang)}</b>
                </p>
              </div>
              <div className="infoGrid">
                <Info title={tr(lang, 'deliveryPlace')} text={termField(selected, 'delivery', lang)} icon={MapPin} />
                <Info title={tr(lang, 'transportMode')} text={termField(selected, 'mode', lang)} icon={Ship} />
                <Info title={tr(lang, 'insuranceLabel')} text={termField(selected, 'insurance', lang)} icon={ShieldCheck} />
                <Info
                  title={tr(lang, 'customsLabel')}
                  text={`${termField(selected, 'export', lang)} / ${termField(selected, 'import', lang)}`}
                  icon={FileCheck2}
                />
              </div>
            </div>
          )}

          {tab === 'duties' && (
            <div className="two">
              <Info title={tr(lang, 'sellerDuties')} text={termField(selected, 'seller', lang)} icon={Building2} />
              <Info title={tr(lang, 'buyerDuties')} text={termField(selected, 'buyer', lang)} icon={Users} />
            </div>
          )}

          {tab === 'practice' && (
            <div className="infoGrid">
              <Info title={tr(lang, 'docsLabel')} text={termField(selected, 'docs', lang)} icon={FileText} />
              <Info
                title={tr(lang, 'prosConsLabel')}
                text={`${termField(selected, 'pros', lang)} — ${termField(selected, 'cons', lang)}`}
                icon={Scale}
              />
              <Info title={tr(lang, 'mistakeLabel')} text={termField(selected, 'mistake', lang)} icon={CircleAlert} />
              <Info title={tr(lang, 'exampleLabel')} text={termField(selected, 'example', lang)} icon={Globe2} />
            </div>
          )}
        </motion.section>
      </AnimatePresence>

      {compare.length >= 2 && (
        <div className="comparePanel">
          <div>
            <h2>
              {tr(lang, 'compareTitle')} ({compare.length}/4)
            </h2>
            <button aria-label="Clear comparison" onClick={() => setCompare([])}>
              <X />
            </button>
          </div>
          <div className="tableWrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  {compare.map((c) => (
                    <th key={c}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(
                  [
                    [tr(lang, 'deliveryPlace'), 'delivery'],
                    [tr(lang, 'riskPoint'), 'risk'],
                    [tr(lang, 'insuranceLabel'), 'insurance'],
                    [tr(lang, 'transportMode'), 'mode'],
                    [tr(lang, 'seller'), 'seller'],
                    [tr(lang, 'buyer'), 'buyer'],
                  ] as const
                ).map(([label, key]) => (
                  <tr key={key}>
                    <td>{label}</td>
                    {compare.map((c) => (
                      <td key={c}>{termField(getTerm(c), key, lang)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  );
}

function Sim({ addXP, lang }: { addXP: (n: number) => void; lang: Lang }) {
  const [code, setCode] = useState('FOB');
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [stage, setStage] = useState(0);
  const [showResp, setShowResp] = useState(true);
  const [showRisk, setShowRisk] = useState(true);
  const [money, setMoney] = useState(false);
  const [mode, setMode] = useState('بحري');
  const [from, setFrom] = useState('الصين');
  const [to, setTo] = useState('الجزائر');
  const t = getTerm(code);
  const stageList = stagesByLang[lang];

  useEffect(() => {
    if (!playing) return;
    const i = setInterval(() => setStage((s) => (s + 1) % 7), 1600 / speed);
    return () => clearInterval(i);
  }, [playing, speed]);

  return (
    <main className="page simPage">
      <PageTitle
        eyebrow={tr(lang, 'navSim')}
        title={tr(lang, 'featureTitle1')}
        text={`${from} → ${to} • ${code} (Incoterms® 2020)`}
      />

      <div className="simControls">
        <select
          aria-label="Incoterm"
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setStage(0);
          }}
        >
          {terms.map((item) => (
            <option key={item.code} value={item.code}>
              {item.code} — {lang === 'fr' ? item.fr : lang === 'en' ? item.name : item.ar}
            </option>
          ))}
        </select>
        <select aria-label="Mode" value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="بحري">بحري / Sea</option>
          <option value="جوي">جوي / Air</option>
          <option value="بري">بري / Road</option>
          <option value="متعدد الوسائط">متعدد الوسائط / Multimodal</option>
        </select>
        <select aria-label="Origin country" value={from} onChange={(e) => setFrom(e.target.value)}>
          {['الصين', 'تركيا', 'فرنسا', 'ألمانيا', 'إيطاليا', 'إسبانيا'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select aria-label="Destination country" value={to} onChange={(e) => setTo(e.target.value)}>
          {['الجزائر', 'فرنسا', 'المغرب', 'تونس', 'السعودية'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>

      <Logistics3DScene
        code={code}
        stage={stage}
        mode={mode}
        showMoney={money}
        lang={lang}
        onSelectStage={(i) => {
          setStage(i);
          setPlaying(false);
        }}
      />

      <section className="simStage">
        <div className="stageTop">
          <span>
            <i /> {from} → {to} • {mode}
          </span>
          <b>
            {code} <small>Incoterms® 2020</small>
          </b>
        </div>
        <div className={`transportScene mode-${mode}`}>
          <div className="sceneNodes">
            {stageList.map((s, i) => (
              <button
                key={s}
                onClick={() => {
                  setStage(i);
                  setPlaying(false);
                }}
                className={`sceneNode ${i <= costStage[code] ? 'sellerZone' : 'buyerZone'} ${i === stage ? 'current' : ''}`}
              >
                <span>
                  {i === 0 ? (
                    <Building2 />
                  ) : i === 1 ? (
                    <Truck />
                  ) : i === 2 ? (
                    <Warehouse />
                  ) : i === 3 ? (
                    mode === 'جوي' ? <Plane /> : <Ship />
                  ) : i === 4 ? (
                    <Anchor />
                  ) : i === 5 ? (
                    <FileCheck2 />
                  ) : (
                    <Warehouse />
                  )}
                </span>
                <small>{s}</small>
              </button>
            ))}
          </div>
          <div className="progressTrack">
            <motion.i animate={{ width: `${(stage / 6) * 100}%` }} />
            <motion.span animate={{ [lang === 'ar' ? 'right' : 'left']: `${(stage / 6) * 100}%` }}>
              {mode === 'جوي' ? <Plane /> : stage < 2 ? <Truck /> : <Ship />}
            </motion.span>
          </div>
          {showRisk && (
            <motion.div className="riskMarker" animate={{ [lang === 'ar' ? 'right' : 'left']: `${(riskStage[code] / 6) * 100}%` }}>
              <Flag /> {tr(lang, 'riskPoint')}
              <small>{termField(t, 'risk', lang)}</small>
            </motion.div>
          )}
          {money && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="moneyFlow">
              <CircleDollarSign /> نطاق تكلفة البائع حتى: {stageList[costStage[code]]}
            </motion.div>
          )}
        </div>

        <div className="playback">
          <button onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pause' : 'Play'}>
            {playing ? <Pause /> : <Play />}
          </button>
          <button
            onClick={() => {
              setStage(0);
              setPlaying(true);
            }}
            aria-label="Restart"
          >
            <RotateCcw />
          </button>
          <button onClick={() => setStage((s) => Math.min(6, s + 1))}>
            التالي <ArrowLeft />
          </button>
          <button onClick={() => setSpeed((s) => (s === 1 ? 2 : s === 2 ? 4 : 1))}>
            {speed}× <Zap />
          </button>
          <button className={showResp ? 'on' : ''} onClick={() => setShowResp(!showResp)}>
            المسؤوليات
          </button>
          <button className={showRisk ? 'on' : ''} onClick={() => setShowRisk(!showRisk)}>
            انتقال المخاطر
          </button>
          <button className={money ? 'on' : ''} onClick={() => setMoney(!money)}>
            حركة الأموال
          </button>
        </div>
      </section>

      {showResp && (
        <div className="responsibility">
          <div className="resp sellerResp">
            <span>{tr(lang, 'seller')}</span>
            <h3>مسؤول المخاطر حتى: {stageList[riskStage[code]]}</h3>
            <p>{termField(t, 'seller', lang)}</p>
            <div>
              <b>نطاق التكاليف:</b> {stageList.slice(0, costStage[code] + 1).join(' ← ')}
            </div>
          </div>
          <div className="resp buyerResp">
            <span>{tr(lang, 'buyer')}</span>
            <h3>يتحمل المخاطر بعد نقطة التسليم</h3>
            <p>{termField(t, 'buyer', lang)}</p>
            <div>
              <b>الاستيراد:</b> {termField(t, 'import', lang)}
            </div>
          </div>
        </div>
      )}

      <div className="stageInsight">
        <div>
          <span>المرحلة {stage + 1}/7</span>
          <h2>{stageList[stage]}</h2>
        </div>
        <div>
          <p>
            <b>من يتحمل المخاطر؟</b> {stage <= riskStage[code] ? tr(lang, 'seller') : tr(lang, 'buyer')} — {termField(t, 'risk', lang)}
          </p>
          <p>
            <b>من يتحمل التكلفة؟</b> {stage <= costStage[code] ? tr(lang, 'seller') : tr(lang, 'buyer')}
          </p>
          <p>
            <b>التأمين:</b> {termField(t, 'insurance', lang)} | <b>المستندات:</b> {termField(t, 'docs', lang)}
          </p>
        </div>
        <Btn onClick={() => addXP(15)}>
          سجّل إنجاز المحاكاة (+15 XP) <Check />
        </Btn>
      </div>
    </main>
  );
}

function Deal({ record }: { record: (topic: string, correct: boolean) => void }) {
  const [idx, setIdx] = useState(0);
  const [choice, setChoice] = useState('');
  const [result, setResult] = useState(false);
  const d = deals[idx];

  function randomDeal() {
    const nextIdx = deals.length > 1 ? (idx + 1 + Math.floor(Math.random() * (deals.length - 1))) % deals.length : 0;
    setIdx(nextIdx);
    setChoice('');
    setResult(false);
  }

  const chosenTerm = getTerm(choice || d.best);
  const modeFit =
    !choice ||
    chosenTerm.mode === 'كل وسائل النقل' ||
    d.mode.includes('بحري');

  return (
    <main className="page">
      <PageTitle
        eyebrow="محاكي إبرام الصفقات الدولية"
        title="أنت مدير الصفقة. اختر بحكمة."
        text="قيّم السلعة والنقل والدفع والرسوم، ثم واجه التقييم القانوني والمالي لقرارك."
      />
      <div className="dealLayout">
        <section className="contract">
          <div className="docHead">
            <FileText />
            <div>
              <small>ملف صفقة دولية</small>
              <b>DEAL-{String(idx + 1).padStart(3, '0')}</b>
            </div>
            <span>تدريبي</span>
          </div>
          <h2>{d.goods}</h2>
          <div className="dealParties">
            <div>
              <small>البائع / المصدّر</small>
              <b>{d.seller}</b>
              <span>{d.from}</span>
            </div>
            <ArrowLeft />
            <div>
              <small>المشتري / المستورد</small>
              <b>{d.buyer}</b>
              <span>{d.to}</span>
            </div>
          </div>
          <div className="dealData">
            {[
              ['الكمية', d.qty],
              ['القيمة الإجمالية', `${d.value.toLocaleString()} €`],
              ['وسيلة النقل', d.mode],
              ['ميناء الشحن / الوصول', d.port],
              ['شروط الدفع', d.payment],
              ['تكلفة النقل المقدرة', `${d.freightEst.toLocaleString()} €`],
              ['الرسوم الجمركية المقدرة', `${d.dutyEst.toLocaleString()} €`],
              ['التأمين', choice ? getTerm(choice).insurance : 'يُحدد وفق الشرط'],
            ].map(([a, b]) => (
              <div key={a}>
                <small>{a}</small>
                <b>{b}</b>
              </div>
            ))}
          </div>
          <div className="need">
            <Sparkles />
            <p>
              <b>أولوية التفاوض</b>
              {d.need}
            </p>
          </div>
        </section>

        <section className="decision">
          <h2>قرارك التعاقدي</h2>
          <p>اختر شرط Incoterms الأنسب للمعطيات:</p>
          <div className="choiceGrid">
            {terms.map((t) => (
              <button
                key={t.code}
                className={choice === t.code ? 'chosen' : ''}
                onClick={() => {
                  setChoice(t.code);
                  setResult(false);
                }}
              >
                {t.code}
              </button>
            ))}
          </div>
          <div className="ctaRow">
            <Btn
              disabled={!choice}
              onClick={() => {
                setResult(true);
                record('اختيار المصطلح', choice === d.best);
              }}
            >
              اعتماد القرار <Check />
            </Btn>
            <Btn kind="secondary" onClick={randomDeal}>
              <RotateCcw /> صفقة جديدة عشوائية
            </Btn>
          </div>

          {result && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`decisionResult ${choice === d.best ? 'success' : 'warning'}`}>
              <h3>
                {choice === d.best ? <Check /> : <CircleAlert />} {choice === d.best ? 'قرار ممتاز' : 'قرار قابل للتحسين'}
              </h3>
              <b>التقييم: {d.scores[choice] ?? 30}/100</b>
              <p>
                الاختيار الأمثل: <b>{d.best}</b>. {d.why}
              </p>
              <ul className="decisionAudit">
                <li>
                  <b>ملاءمة وسيلة النقل:</b> {modeFit ? 'مناسب لوسيلة النقل المحددة.' : `تحذير: ${choice} حصري للنقل البحري والمائي الداخلي.`}
                </li>
                <li>
                  <b>مصلحة البائع والمشتري:</b> {chosenTerm.pros} مقابل تحدي: {chosenTerm.cons}
                </li>
                <li>
                  <b>التزامات وتنبيهات:</b> التصدير ({chosenTerm.export}) | الاستيراد ({chosenTerm.import}) | التأمين ({chosenTerm.insurance}).
                </li>
              </ul>
            </motion.div>
          )}
        </section>
      </div>
    </main>
  );
}

function Quiz({ record, state }: { record: (topic: string, correct: boolean) => void; state: State }) {
  const [count, setCount] = useState(5);
  const [mode, setMode] = useState<'adaptive' | 'exam' | 'oral'>('adaptive');
  const [started, setStarted] = useState(false);
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [time, setTime] = useState(30);
  const [finished, setFinished] = useState(false);

  const pool = useMemo(() => {
    const customAsQuestions = state.customQuizzes.map((c) => ({
      q: c.question,
      options: c.options,
      answer: c.answer,
      why: c.why,
      topic: c.title,
      level: c.difficulty,
    }));
    const basePool = buildAdaptiveQuizPool(state.results, count, mode);
    if (!customAsQuestions.length) return basePool;
    return [...customAsQuestions, ...basePool].slice(0, count);
  }, [count, mode, state.results, state.customQuizzes]);

  useEffect(() => {
    if (!started || picked !== null || finished) return;
    const i = setInterval(() => setTime((t) => (t > 0 ? t - 1 : 0)), 1000);
    return () => clearInterval(i);
  }, [started, picked, finished, idx]);

  useEffect(() => {
    if (time === 0 && picked === null) setPicked(-1);
  }, [time, picked]);

  const q = pool[idx];
  const weak = weakTopics(state.results);

  function answer(n: number) {
    if (picked !== null) return;
    setPicked(n);
    const ok = n === q.answer;
    record(q.topic, ok);
    if (ok) setScore((s) => s + 1);
  }

  function next() {
    if (idx + 1 >= pool.length) {
      setFinished(true);
    } else {
      setIdx((i) => i + 1);
      setPicked(null);
      setTime(mode === 'oral' ? 45 : 30);
    }
  }

  return (
    <main className="page">
      <PageTitle
        eyebrow="التقييم التكيفي الذكي"
        title="اختبار يتكيف مع مستواك."
        text={
          weak.length
            ? `تم رصد حاجة للمراجعة في: (${weak.join('، ')}) — الوضع التكيفي يركز عليها تلقائياً.`
            : 'كل إجابة تغذّي لوحة التقدم وتحدد نقاط القوة والضعف.'
        }
      />

      {!started ? (
        <div className="quizStart">
          <Brain />
          <h2>اختر نوع الاختبار وطوله</h2>
          <p>اختر من اختبار سريع (5) حتى الاختبار النهائي (100) أو محاكاة امتحان جامعي واختبار شفهي افتراضي.</p>

          <div className="docTabs">
            {(
              [
                ['adaptive', 'تكيفي ذكي'],
                ['exam', 'محاكاة امتحان جامعي'],
                ['oral', 'اختبار شفهي افتراضي'],
              ] as const
            ).map(([m, label]) => (
              <button key={m} className={mode === m ? 'active' : ''} onClick={() => setMode(m)}>
                {label}
              </button>
            ))}
          </div>

          <div className="quizCountGrid">
            {[5, 20, 50, 100].map((n) => (
              <button key={n} className={count === n ? 'active' : ''} onClick={() => setCount(n)}>
                <b>{n}</b>
                <span>{n === 5 ? 'سريع' : n === 20 ? 'شامل' : n === 50 ? 'متقدم' : 'نهائي'}</span>
              </button>
            ))}
          </div>

          <Btn
            onClick={() => {
              setIdx(0);
              setScore(0);
              setPicked(null);
              setFinished(false);
              setTime(mode === 'oral' ? 45 : 30);
              setStarted(true);
            }}
          >
            ابدأ الاختبار <ArrowLeft />
          </Btn>
        </div>
      ) : finished ? (
        <div className="quizStart">
          <Trophy />
          <span className="scoreRing">{Math.round((score / pool.length) * 100)}%</span>
          <h2>{score / pool.length >= 0.8 ? 'أداء خبير' : 'خطوة جيدة نحو الإتقان'}</h2>
          <p>
            أجبت بشكل صحيح عن {score} من {pool.length}. راجع المحاور ذات النسبة المنخفضة في لوحة الطالب.
          </p>
          <Btn
            onClick={() => {
              setStarted(false);
              setFinished(false);
            }}
          >
            اختبار جديد <RotateCcw />
          </Btn>
        </div>
      ) : (
        <section className="question">
          <div className="qTop">
            <span>
              السؤال {idx + 1} من {pool.length} • {q.topic} ({q.level})
            </span>
            <b className={time < 10 ? 'danger' : ''}>
              <Clock3 /> {time}s
            </b>
          </div>
          <div className="qProgress">
            <i style={{ width: `${((idx + 1) / pool.length) * 100}%` }} />
          </div>
          <h2>{q.q}</h2>
          <div className="answers">
            {q.options.map((o, i) => (
              <button
                key={o}
                disabled={picked !== null}
                className={picked !== null ? (i === q.answer ? 'correct' : i === picked ? 'wrong' : '') : ''}
                onClick={() => answer(i)}
              >
                <span>{String.fromCharCode(65 + i)}</span>
                {o}
                {picked !== null && i === q.answer && <Check />}
              </button>
            ))}
          </div>
          {picked !== null && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="explanation">
              <Scale />
              <div>
                <b>{picked === q.answer ? 'إجابة صحيحة (+20 XP)' : 'الإجابة النموذجية'}</b>
                <p>{q.why}</p>
              </div>
              <Btn onClick={next}>
                {idx + 1 === pool.length ? 'النتيجة' : 'السؤال التالي'} <ArrowLeft />
              </Btn>
            </motion.div>
          )}
        </section>
      )}
      <div className="xpNote">
        <Zap /> رصيدك الحالي: {state.xp} XP • إجمالي الإجابات المسجلة: {state.results.length}
      </div>
    </main>
  );
}

function Disasters({ record }: { record: (topic: string, correct: boolean) => void }) {
  const [idx, setIdx] = useState(0);
  const [ans, setAns] = useState('');
  const d = disasters[idx];

  function pick(party: 'البائع' | 'المشتري') {
    if (ans) return;
    setAns(party);
    record('الكوارث والمخاطر', party === d.answer);
  }

  return (
    <main className="page">
      <PageTitle
        eyebrow="مختبر الكوارث والأخطاء التجارية"
        title="10 حوادث واقعية في التجارة الدولية."
        text="حدد من يتحمل خطر الهلاك والتكلفة والإخلال — مع التمييز الصارم بين المخاطر والملكية."
      />
      <div className="docTabs">
        {disasters.map((item, i) => (
          <button
            key={item.title}
            className={i === idx ? 'active' : ''}
            onClick={() => {
              setIdx(i);
              setAns('');
            }}
          >
            حادث {i + 1} ({item.term})
          </button>
        ))}
      </div>

      <section className="disaster">
        <div className="disasterScene">
          <CircleAlert />
          <span>
            CASE {idx + 1}/{disasters.length}
          </span>
          <h2>{d.title}</h2>
          <b>{d.term} • Incoterms® 2020</b>
        </div>
        <div className="disasterBody">
          <p>{d.text}</p>
          <h3>من يتحمل خطر الهلاك أو التلف لحظة الحادث؟</h3>
          <div className="twoBtns">
            {(['البائع', 'المشتري'] as const).map((a) => (
              <button key={a} className={ans ? (a === d.answer ? 'correct' : a === ans ? 'wrong' : '') : ''} onClick={() => pick(a)}>
                {a}
              </button>
            ))}
          </div>

          {ans && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="legalAnalysis">
              <h3>
                <Scale /> التحليل القانوني والإجرائي
              </h3>
              <p>{d.analysis}</p>
              <ul>
                <li>
                  <b>تحمل التكاليف:</b> {d.cost}
                </li>
                <li>
                  <b>الالتزام الذي تم فحصه:</b> {d.breach}
                </li>
                <li>
                  <b>الإجراء والحل التعاقدي:</b> {d.remedy}
                </li>
              </ul>
              <div>
                <ShieldCheck /> قاعدة جوهرية: انتقال مخاطر الهلاك يحدده Incoterms، أما انتقال الملكية فيحدده العقد والقانون الوطني.
              </div>
            </motion.div>
          )}
          <Btn
            kind="secondary"
            onClick={() => {
              setIdx((idx + 1) % disasters.length);
              setAns('');
            }}
          >
            الحادث التالي <ArrowLeft />
          </Btn>
        </div>
      </section>
    </main>
  );
}

function Docs() {
  const [d, setD] = useState(0);
  const [bugIdx, setBugIdx] = useState(0);
  const [fixed, setFixed] = useState(false);
  const [term, setTerm] = useState('FCA');
  const [place, setPlace] = useState('Shanghai Container Terminal, China');
  const [copied, setCopied] = useState(false);

  const activeDoc = tradeDocuments[d];
  const activeBug = contractBugs[bugIdx];
  const needsExactPlace = place.trim().length < 5 || !place.includes(' ');

  return (
    <main className="page">
      <PageTitle
        eyebrow="مختبر العقود والمستندات التجارية"
        title="افتح المستندات وصحّح أخطاء العقود."
        text="9 مستندات تجارية وجمركية، كشف أخطاء الصياغة، ومولّد بند Incoterms® 2020 دقيق."
      />
      <div className="docTabs">
        {tradeDocuments.map((x, i) => (
          <button key={x.code} className={d === i ? 'active' : ''} onClick={() => setD(i)}>
            {x.code}
          </button>
        ))}
      </div>

      <section className="paper">
        <div className="paperHead">
          <Anchor />
          <div>
            <h2>{activeDoc.code}</h2>
            <span>{activeDoc.ar}</span>
          </div>
          <b>TRAINING COPY</b>
        </div>
        <p>{activeDoc.desc}</p>
        <div className="paperFields">
          {activeDoc.fields.map(([k, v]) => (
            <span key={k}>
              {k}: <b>{v}</b>
            </span>
          ))}
        </div>
        <small>نموذج تعليمي افتراضي للتدريب الأكاديمي.</small>
      </section>

      <section className="contractFix">
        <div className="docTabs">
          {contractBugs.map((b, i) => (
            <button
              key={b.id}
              className={bugIdx === i ? 'active' : ''}
              onClick={() => {
                setBugIdx(i);
                setFixed(false);
              }}
            >
              خطأ عقد #{i + 1}
            </button>
          ))}
        </div>
        <h2>
          <Search /> اكتشف الخطأ في العقد
        </h2>
        <p>{activeBug.clause}</p>
        {!fixed ? (
          <Btn onClick={() => setFixed(true)}>
            كشف وتصحيح العيوب <Check />
          </Btn>
        ) : (
          <div className="success">
            <h3>التحليل والتصحيح</h3>
            <p>{activeBug.fix}</p>
          </div>
        )}
      </section>

      <section className="generator">
        <h2>مولّد البند التعاقدي الدقيق (ICC® 2020)</h2>
        <div>
          <select aria-label="Rule" value={term} onChange={(e) => setTerm(e.target.value)}>
            {terms.map((t) => (
              <option key={t.code}>{t.code}</option>
            ))}
          </select>
          <input
            aria-label="Named place or port"
            value={place}
            onChange={(e) => {
              setPlace(e.target.value);
              setCopied(false);
            }}
          />
        </div>
        {needsExactPlace && <p className="placeWarn">⚠ تنبيه: يجب تحديد اسم الميناء أو العنوان الدقيق للتسليم/الوصول.</p>}
        <blockquote>
          {term} {place || '[Named Place / Port]'}, Incoterms® 2020.
        </blockquote>
        <Btn
          onClick={() => {
            navigator.clipboard?.writeText(`${term} ${place}, Incoterms® 2020.`);
            setCopied(true);
          }}
        >
          {copied ? 'تم النسخ!' : 'نسخ البند'} <FileCheck2 />
        </Btn>
      </section>
    </main>
  );
}

function Legal() {
  return (
    <main className="page">
      <PageTitle
        eyebrow="العمق القانوني والعلمي"
        title="12 محوراً قانونياً موثقاً."
        text="تمييز دقيق بين ما تنظمه قواعد Incoterms® 2020 وما يخضع للعقد وCISG والقانون الوطني."
      />
      <div className="notice">
        <ShieldCheck />
        <p>
          المصدر الأساسي للقواعد: <b>ICC Incoterms® 2020, Publication No. 723E</b>. المحتوى تعليمي وليس استشارة قانونية؛ ولا يختلق أرقام مواد غير متحققة.
        </p>
      </div>
      <div className="legalGrid">
        {legalTopics.map(([t, p]) => (
          <details key={t}>
            <summary>
              {t}
              <ChevronDown />
            </summary>
            <p>{p}</p>
          </details>
        ))}
      </div>
      <a className="sourceLink" href="https://iccwbo.org/business-solutions/incoterms-rules/" target="_blank" rel="noreferrer">
        المصدر الرسمي لدى غرفة التجارة الدولية ICC <ArrowUpLeft />
      </a>
    </main>
  );
}

function Algeria() {
  return (
    <main className="page">
      <PageTitle
        eyebrow="INCOTERMS IN ALGERIAN FOREIGN TRADE"
        title="تطبيق قواعد التسليم في التجارة الخارجية الجزائرية."
        text="ربط شروط التسليم بالتوطين البنكي، الاعتماد المستندي، الجمارك، التأمين، والموانئ الجزائرية."
      />
      <div className="notice">
        <CircleAlert />
        <p>
          تنبيه تنظيمي: أمثلة وصفقات تعليمية عامة؛ لا يُقدم أي إجراء تنظيمي على أنه سارٍ حالياً إلا بعد الرجوع إلى النصوص الرسمية لبنك الجزائر وإدارة الجمارك وتاريخ نفاذها.
        </p>
      </div>
      <div className="dzFlow">
        {(
          [
            ['الصفقة والتعاقد', 'اختيار المصطلح والمكان والنسخة بدقة', FileText],
            ['البنوك والتوطين', 'الاعتماد المستندي والتحصيل المستندي والتوطين', Building2],
            ['النقل والموانئ', 'الجزائر، وهران، بجاية، سكيكدة، عنابة، والمطارات', Ship],
            ['شركات التأمين', 'وثائق التأمين واتساق المستفيد مع شروط البنك', ShieldCheck],
            ['الإجراءات الجمركية', 'التصريح والتصنيف والقيمة الجمركية والرسوم', FileCheck2],
            ['الاستلام والمعاينة', 'توثيق الحالة وحفظ محاضر المعاينة عند الوصول', Warehouse],
          ] as [string, string, typeof FileText][]
        ).map(([t, p, Icon], i) => (
          <div key={t}>
            <span>{i + 1}</span>
            <Icon />
            <h3>{t}</h3>
            <p>{p}</p>
          </div>
        ))}
      </div>
      <section className="dzExamples">
        <h2>أمثلة صفقات جزائرية افتراضية (الصين، تركيا، فرنسا، ألمانيا، إيطاليا، إسبانيا)</h2>
        {deals.map((d) => (
          <div key={d.seller}>
            <b>
              {d.from} ← {d.to} ({d.port})
            </b>
            <span>{d.goods}</span>
            <strong>{d.best}</strong>
          </div>
        ))}
      </section>
    </main>
  );
}

function Dashboard({
  state,
  setState,
  exportReport,
  lang,
}: {
  state: State;
  setState: React.Dispatch<React.SetStateAction<State>>;
  exportReport: () => void;
  lang: Lang;
}) {
  const m = mastery(state.results);
  const topics = [...new Set(state.results.map((r) => r.topic))];
  const weak = weakTopics(state.results);

  const dailyTasks = [
    { id: 'd1', label: 'أكمل مصطلحاً واحداً في الموسوعة', done: state.completed.length >= 1, xp: 20 },
    { id: 'd2', label: 'أجب عن 3 قرارات في الاختبارات أو الصفقات', done: state.results.length >= 3, xp: 30 },
    { id: 'd3', label: 'درّب نفسك في مختبر المحاكاة 3D', done: state.xp >= 30, xp: 20 },
  ];

  function claimMission(id: string, bonus: number) {
    if (state.dailyCompleted.includes(id)) return;
    setState((s) => ({ ...s, xp: s.xp + bonus, dailyCompleted: [...s.dailyCompleted, id] }));
  }

  return (
    <main className="page">
      <PageTitle
        eyebrow={tr(lang, 'navDashboard')}
        title="لوحة التقدم والشارات والمهام."
        text="ملفك محفوظ محلياً على الجهاز مع توصيات مراجعة تكيفية وتصدير PDF."
      />

      <div className="dashboardStats">
        <div>
          <Trophy />
          <b>{state.xp}</b>
          <span>{tr(lang, 'statXp')}</span>
        </div>
        <div>
          <Award />
          <b>{m}%</b>
          <span>نسبة الإتقان</span>
        </div>
        <div>
          <BookOpen />
          <b>{state.completed.length}/11</b>
          <span>مصطلحات مكتملة</span>
        </div>
        <div>
          <Flag />
          <b>{state.results.length}</b>
          <span>قرارات مدروسة</span>
        </div>
      </div>

      <section className="levelCard">
        <span>
          <Award />
        </span>
        <div>
          <small>مستواك الحالي ({state.studentName})</small>
          <h2>{level(state.xp, lang)}</h2>
          <div className="levelBar">
            <i style={{ width: `${(state.xp % 300) / 3}%` }} />
          </div>
          <p>{300 - (state.xp % 300)} XP للمستوى التالي</p>
        </div>
      </section>

      <div className="two">
        <section className="panel">
          <h2>تحليل الأداء ونقاط الضعف</h2>
          {weak.length > 0 && <p className="placeWarn">الموضوعات التي تحتاج مراجعة: {weak.join('، ')}</p>}
          {topics.length ? (
            topics.map((t) => {
              const rs = state.results.filter((r) => r.topic === t);
              const v = mastery(rs);
              return (
                <div className="topic" key={t}>
                  <span>{t}</span>
                  <b>{v}%</b>
                  <div>
                    <i style={{ width: `${v}%` }} />
                  </div>
                  <small>{v < 60 ? 'يحتاج مراجعة' : 'أداء جيد'}</small>
                </div>
              );
            })
          ) : (
            <p>أكمل اختباراً أو صفقة لتظهر تحليلات الأداء التكيفية.</p>
          )}
        </section>

        <section className="panel">
          <h2>المهام اليومية والشارات</h2>
          <div className="missionList">
            {dailyTasks.map((mt) => {
              const claimed = state.dailyCompleted.includes(mt.id);
              return (
                <div key={mt.id} className="missionRow">
                  <span>{mt.label}</span>
                  <button className="btn secondary" disabled={!mt.done || claimed} onClick={() => claimMission(mt.id, mt.xp)}>
                    {claimed ? 'مُستلمة' : mt.done ? `استلم +${mt.xp} XP` : 'قيد الإنجاز'}
                  </button>
                </div>
              );
            })}
          </div>
          <div className="badges">
            <span className={state.xp >= 20 ? 'earned' : ''}>
              <Zap /> أول قرار
            </span>
            <span className={state.completed.length >= 1 ? 'earned' : ''}>
              <BookOpen /> مستكشف
            </span>
            <span className={state.xp >= 300 ? 'earned' : ''}>
              <Ship /> مدير لوجستيك
            </span>
            <span className={m >= 80 && state.results.length >= 5 ? 'earned' : ''}>
              <Trophy /> دقة الخبراء
            </span>
          </div>
          <Btn onClick={exportReport}>
            <Download /> تصدير تقرير الأداء (PDF)
          </Btn>
        </section>
      </div>
    </main>
  );
}

function Teacher({
  state,
  setState,
  exportReport,
}: {
  state: State;
  setState: React.Dispatch<React.SetStateAction<State>>;
  exportReport: () => void;
}) {
  const [title, setTitle] = useState('حالة تطبيقية');
  const [difficulty, setDifficulty] = useState<'مبتدئ' | 'متوسط' | 'خبير'>('متوسط');
  const [qText, setQText] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [answerIdx, setAnswerIdx] = useState(0);
  const [why, setWhy] = useState('');

  function createQuestion() {
    if (!qText.trim() || !optA.trim() || !optB.trim()) return;
    const item: CustomQuizItem = {
      id: `tq-${Date.now()}`,
      title: title.trim() || 'سؤال أستاذ',
      difficulty,
      question: qText.trim(),
      options: [optA.trim(), optB.trim(), optC.trim() || 'لا ينطبق', optD.trim() || 'يتبع العقد'],
      answer: answerIdx,
      why: why.trim() || 'وفق القواعد التعاقدية وICC Incoterms® 2020.',
    };
    setState((s) => ({ ...s, customQuizzes: [item, ...s.customQuizzes] }));
    setQText('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
    setWhy('');
  }

  function exportExcelCSV() {
    const rows = ['Topic,Correct,Date', ...state.results.map((r) => `${r.topic},${r.correct},${r.date}`)];
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.join('\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = 'incoterms-lab-results.csv';
    a.click();
  }

  const weak = weakTopics(state.results);

  return (
    <main className="page">
      <PageTitle
        eyebrow="لوحة تحكم الأستاذ الجامعي"
        title="أنشئ اختباراتك وتابع أداء الطلبة."
        text="الأسئلة المضافة هنا تُدمج فوراً في بنك الاختبارات الذكية، مع تصدير PDF وCSV المتوافق مع Excel."
      />

      <div className="two">
        <section className="panel teacherForm">
          <h2>
            <Plus /> إنشاء سؤال أو امتحان مخصص
          </h2>
          <div className="teacherRow">
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="المحور / عنوان الاختبار" />
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as 'مبتدئ' | 'متوسط' | 'خبير')}>
              <option value="مبتدئ">مبتدئ</option>
              <option value="متوسط">متوسط</option>
              <option value="خبير">خبير</option>
            </select>
          </div>
          <input value={qText} onChange={(e) => setQText(e.target.value)} placeholder="نص السؤال أو الحالة..." />
          <div className="teacherRow">
            <input value={optA} onChange={(e) => setOptA(e.target.value)} placeholder="الخيار A" />
            <input value={optB} onChange={(e) => setOptB(e.target.value)} placeholder="الخيار B" />
          </div>
          <div className="teacherRow">
            <input value={optC} onChange={(e) => setOptC(e.target.value)} placeholder="الخيار C" />
            <input value={optD} onChange={(e) => setOptD(e.target.value)} placeholder="الخيار D" />
          </div>
          <div className="teacherRow">
            <select value={answerIdx} onChange={(e) => setAnswerIdx(Number(e.target.value))}>
              <option value={0}>الصحيح: A</option>
              <option value={1}>الصحيح: B</option>
              <option value={2}>الصحيح: C</option>
              <option value={3}>الصحيح: D</option>
            </select>
            <input value={why} onChange={(e) => setWhy(e.target.value)} placeholder="التبرير القانوني..." />
          </div>
          <Btn onClick={createQuestion}>
            حفظ في بنك الاختبارات <Check />
          </Btn>
          {state.customQuizzes.map((x) => (
            <div className="customTest" key={x.id}>
              <FileText size={16} /> [{x.difficulty}] {x.title}: {x.question}
            </div>
          ))}
        </section>

        <section className="panel">
          <h2>
            <Users /> تقارير وتقييم المجموعة
          </h2>
          <p>إجمالي الإجابات المسجلة: {state.results.length}</p>
          <p>نسبة الإتقان العام: {mastery(state.results)}%</p>
          <p>نقاط الضعف الجماعية: {weak.length ? weak.join('، ') : 'لا توجد فجوات مرصودة بعد'}</p>
          <p>الأسئلة المخصصة المفعلة: {state.customQuizzes.length}</p>
          <div className="ctaRow">
            <Btn onClick={exportExcelCSV}>
              <Download /> تصدير Excel / CSV
            </Btn>
            <Btn kind="secondary" onClick={exportReport}>
              <FileText /> تصدير تقرير PDF
            </Btn>
          </div>
        </section>
      </div>
    </main>
  );
}

export default function App() {
  const [page, setPage] = useState<Page>('home');
  const [dark, setDark] = useState(true);
  const [snd, setSnd] = useState(false);
  const [lang, setLang] = useState<Lang>('ar');
  const [state, setState] = useState<State>(loadState);
  const [tutor, setTutor] = useState(false);

  useEffect(() => saveState(state), [state]);
  useEffect(() => {
    document.documentElement.classList.toggle('light', !dark);
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    window.scrollTo?.(0, 0);
  }, [dark, lang, page]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setTutor(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function addXP(n: number) {
    setState((s) => ({ ...s, xp: s.xp + n }));
    playSound(true, snd);
  }

  function record(topic: string, correct: boolean) {
    setState((s) => ({
      ...s,
      xp: s.xp + (correct ? 20 : 2),
      results: [...s.results, { topic, correct, date: new Date().toISOString() }],
    }));
    playSound(correct, snd);
  }

  function complete(code: string, xp: number) {
    setState((s) => {
      if (s.completed.includes(code)) return s;
      return { ...s, xp: s.xp + xp, completed: [...s.completed, code] };
    });
    playSound(true, snd);
  }

  function exportReport() {
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(
      `<!doctype html><html lang='ar' dir='rtl'><meta charset='utf-8'><title>INCOTERMS LAB — تقرير الأداء</title>` +
        `<style>body{font-family:Arial,sans-serif;padding:42px;color:#17303b}h1{color:#b57b21}table{border-collapse:collapse;width:100%;margin-top:22px}td,th{border:1px solid #ccd8dc;padding:12px;text-align:right}small{display:block;margin-top:36px;color:#667}</style>` +
        `<h1>INCOTERMS LAB — تقرير الأداء</h1>` +
        `<table><tr><th>المؤشر</th><th>النتيجة</th></tr>` +
        `<tr><td>نقاط الخبرة</td><td>${state.xp} XP</td></tr>` +
        `<tr><td>المستوى</td><td>${level(state.xp, lang)}</td></tr>` +
        `<tr><td>نسبة الإتقان</td><td>${mastery(state.results)}%</td></tr>` +
        `<tr><td>عدد الإجابات</td><td>${state.results.length}</td></tr>` +
        `<tr><td>المصطلحات المكتملة</td><td>${state.completed.length}/11</td></tr></table>` +
        `<small>© 2026 saifistudio — تقرير تعليمي. اختر حفظ بصيغة PDF من نافذة الطباعة.</small><script>onload=()=>print()</script></html>`
    );
    w.document.close();
  }

  const content =
    page === 'home' ? (
      <Home go={setPage} xp={state.xp} lang={lang} />
    ) : page === 'terms' ? (
      <Terms complete={complete} completed={state.completed} lang={lang} />
    ) : page === 'sim' ? (
      <Sim addXP={addXP} lang={lang} />
    ) : page === 'deal' ? (
      <Deal record={record} />
    ) : page === 'disaster' ? (
      <Disasters record={record} />
    ) : page === 'quiz' ? (
      <Quiz record={record} state={state} />
    ) : page === 'cases' ? (
      <CasesLab addXP={addXP} />
    ) : page === 'challenge' ? (
      <BrainChallenge record={record} xp={state.xp} />
    ) : page === 'docs' ? (
      <Docs />
    ) : page === 'legal' ? (
      <Legal />
    ) : page === 'algeria' ? (
      <Algeria />
    ) : page === 'teacher' ? (
      <Teacher state={state} setState={setState} exportReport={exportReport} />
    ) : (
      <Dashboard state={state} setState={setState} exportReport={exportReport} lang={lang} />
    );

  return (
    <div className="app">
      <Header
        page={page}
        setPage={setPage}
        dark={dark}
        setDark={setDark}
        snd={snd}
        setSnd={setSnd}
        lang={lang}
        setLang={setLang}
        state={state}
        setRole={(role) => setState((s) => ({ ...s, role }))}
      />

      <AnimatePresence mode="wait">
        <motion.div key={page} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
          {content}
        </motion.div>
      </AnimatePresence>

      <button className="tutorFab" onClick={() => setTutor(!tutor)}>
        <Bot />
        <span>{tr(lang, 'tutorBtn')}</span>
      </button>
      {tutor && <TutorWidget close={() => setTutor(false)} results={state.results} lang={lang} />}

      <footer>
        <div className="brand">
          <span className="brandmark">
            <Anchor />
          </span>
          <span>
            <b>
              INCOTERMS <i>LAB</i>
            </b>
            <small>{tr(lang, 'footerTagline')}</small>
          </span>
        </div>
        <p>{tr(lang, 'footerLegal')}</p>
        <div>
          <button onClick={() => setPage('legal')}>{tr(lang, 'navLegal')}</button>
          <button onClick={() => setPage('teacher')}>{tr(lang, 'navTeacher')}</button>
        </div>
      </footer>
    </div>
  );
}
