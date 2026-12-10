import type { Lang } from '../data/i18n';

export type Result = { topic: string; correct: boolean; date: string };
export type Role = 'student' | 'teacher' | 'admin';
export type CustomQuizItem = {
  id: string;
  title: string;
  difficulty: 'مبتدئ' | 'متوسط' | 'خبير';
  question: string;
  options: [string, string, string, string];
  answer: number;
  why: string;
};

export type State = {
  xp: number;
  completed: string[];
  results: Result[];
  streak: number;
  role: Role;
  studentName: string;
  dailyCompleted: string[];
  weeklyCompleted: string[];
  customQuizzes: CustomQuizItem[];
};

const STORAGE_KEY = 'incoterms-lab-state';

const initial: State = {
  xp: 0,
  completed: [],
  results: [],
  streak: 1,
  role: 'student',
  studentName: 'طالب تجارة دولية',
  dailyCompleted: [],
  weeklyCompleted: [],
  customQuizzes: [],
};

export function loadState(): State {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initial;
    return { ...initial, ...JSON.parse(raw) };
  } catch {
    return initial;
  }
}

export function saveState(s: State) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    // ignore storage quota errors
  }
}

const LEVELS: Record<Lang, string[]> = {
  ar: ['مبتدئ في التجارة الدولية', 'مساعد مستورد', 'مسؤول تصدير', 'مدير لوجستيك', 'خبير شروط التسليم', 'مستشار التجارة الدولية'],
  fr: ['Débutant Commerce Int.', 'Assistant Import', 'Responsable Export', 'Directeur Logistique', 'Expert Incoterms', 'Conseiller Commerce Int.'],
  en: ['Trade Beginner', 'Import Assistant', 'Export Officer', 'Logistics Manager', 'Incoterms Expert', 'International Trade Advisor'],
};

export function level(xp: number, lang: Lang = 'ar'): string {
  const list = LEVELS[lang] || LEVELS.ar;
  return list[Math.min(5, Math.floor(Math.max(0, xp) / 300))];
}

export function mastery(results: Result[]): number {
  return results.length ? Math.round((results.filter((r) => r.correct).length / results.length) * 100) : 0;
}

export function weakTopics(results: Result[]): string[] {
  const topics = [...new Set(results.map((r) => r.topic))];
  return topics
    .map((t) => ({ topic: t, score: mastery(results.filter((r) => r.topic === t)) }))
    .filter((x) => x.score < 70)
    .sort((a, b) => a.score - b.score)
    .map((x) => x.topic);
}
