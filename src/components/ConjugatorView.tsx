import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  BookOpenCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lock,
  PenTool,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  ALL_ABWAB_GARDAN,
  BAB_CATEGORIES,
  normalizeSarfAnswer,
  type BabCategory,
  type SeeghaQuestion,
} from '../data/abwabCurriculum';
import {
  buildMaadiType14,
  getMaadiTypeMeta,
  MAADI_TYPES,
  MUDARI_FORMATION_RULE,
  type MaadiTypeId,
} from '../lib/maadiTypes';
import { speakArabic } from '../lib/speech';

interface ConjugatorViewProps {
  userId?: string;
  isTeacher?: boolean;
}

type MainPage = 'maadi_lesson' | 'gardans' | 'seegha_exam';
type GardanTense = MaadiTypeId | 'mudari';
type FieldKey = 'wazn' | 'seegha' | 'bahs' | 'shashAqsam' | 'haftAqsam' | 'bab';

const PARSE_FIELDS: { key: FieldKey; label: string }[] = [
  { key: 'wazn', label: 'بر وزن' },
  { key: 'seegha', label: 'صیغہ' },
  { key: 'bahs', label: 'بحث' },
  { key: 'shashAqsam', label: 'شش اقسام' },
  { key: 'haftAqsam', label: 'ہفت اقسام' },
  { key: 'bab', label: 'از باب' },
];

type AnswerMap = Record<string, Record<FieldKey, string>>;

interface GardanProgress {
  passedIds: string[];
  bestScores: Record<string, number>;
}

function getStorageKey(userId?: string) {
  return `maktab_gardan_passed_${userId || 'guest'}`;
}

function loadProgress(userId?: string): GardanProgress {
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GardanProgress>;
      return {
        passedIds: Array.isArray(parsed.passedIds) ? parsed.passedIds : [],
        bestScores:
          parsed.bestScores && typeof parsed.bestScores === 'object'
            ? parsed.bestScores
            : {},
      };
    }
  } catch {
    // ignore storage errors
  }
  return { passedIds: [], bestScores: {} };
}

function saveProgress(userId: string | undefined, progress: GardanProgress) {
  try {
    localStorage.setItem(getStorageKey(userId), JSON.stringify(progress));
  } catch {
    // ignore storage errors
  }
}

function emptyAnswersFor(questions: SeeghaQuestion[]): AnswerMap {
  const map: AnswerMap = {};
  for (const q of questions) {
    map[q.id] = {
      wazn: '',
      seegha: '',
      bahs: '',
      shashAqsam: '',
      haftAqsam: '',
      bab: '',
    };
  }
  return map;
}

function isFieldCorrect(q: SeeghaQuestion, key: FieldKey, userVal: string): boolean {
  const normUser = normalizeSarfAnswer(userVal);
  if (!normUser) return false;

  if (key === 'wazn') {
    const accepted = [q.wazn, ...(q.acceptedWazn ?? [])].map(normalizeSarfAnswer);
    return accepted.includes(normUser);
  }
  if (key === 'bab') {
    const accepted = [q.bab, ...(q.acceptedBab ?? [])].map(normalizeSarfAnswer);
    return accepted.some(
      (a) => a === normUser || (normUser.length >= 4 && a.includes(normUser))
    );
  }
  return normUser === normalizeSarfAnswer(q[key]);
}

export function ConjugatorView({ userId, isTeacher = false }: ConjugatorViewProps) {
  const [page, setPage] = useState<MainPage>('maadi_lesson');
  const [progress, setProgress] = useState<GardanProgress>(() => loadProgress(userId));

  // Page 1 (6 Maadi Types Lesson)
  const [lessonMaadiId, setLessonMaadiId] = useState<MaadiTypeId>('mutlaq');

  // Page 2 (Gardans - compact switcher, zero huge sidebar)
  const [categoryFilter, setCategoryFilter] = useState<BabCategory>('thulathi_mujarrad');
  const [selectedId, setSelectedId] = useState(ALL_ABWAB_GARDAN[0].id);
  const [gardanTense, setGardanTense] = useState<GardanTense>('mutlaq');

  // Page 3 (Seegha Exam - one question at a time + collapsible guide)
  const [guideOpen, setGuideOpen] = useState(false);
  const [activeQIndex, setActiveQIndex] = useState(0);
  const [answers, setAnswers] = useState<AnswerMap>(() =>
    emptyAnswersFor(ALL_ABWAB_GARDAN[0].seeghaQuestions)
  );
  const [submittedResult, setSubmittedResult] = useState<{
    correctFields: number;
    totalFields: number;
    percent: number;
    passed: boolean;
    details: Record<string, Record<FieldKey, boolean>>;
  } | null>(null);

  useEffect(() => {
    setProgress(loadProgress(userId));
  }, [userId]);

  const babIndex = useMemo(
    () => ALL_ABWAB_GARDAN.findIndex((b) => b.id === selectedId),
    [selectedId]
  );
  const bab = ALL_ABWAB_GARDAN[babIndex >= 0 ? babIndex : 0];
  const nextBab = ALL_ABWAB_GARDAN[babIndex + 1] ?? null;

  const isBabUnlocked = (idx: number) => {
    if (isTeacher || idx === 0) return true;
    const prevId = ALL_ABWAB_GARDAN[idx - 1].id;
    return progress.passedIds.includes(prevId);
  };

  const selectBab = (id: string, idx: number) => {
    if (!isBabUnlocked(idx)) return;
    const target = ALL_ABWAB_GARDAN[idx];
    setSelectedId(id);
    setCategoryFilter(target.category);
    setAnswers(emptyAnswersFor(target.seeghaQuestions));
    setSubmittedResult(null);
    setActiveQIndex(0);
  };

  const handleFieldChange = (qId: string, key: FieldKey, value: string) => {
    setAnswers((prev) => ({
      ...prev,
      [qId]: {
        ...(prev[qId] ?? {
          wazn: '',
          seegha: '',
          bahs: '',
          shashAqsam: '',
          haftAqsam: '',
          bab: '',
        }),
        [key]: value,
      },
    }));
  };

  const handleGradeExam = () => {
    let correctFields = 0;
    const totalFields = bab.seeghaQuestions.length * PARSE_FIELDS.length;
    const details: Record<string, Record<FieldKey, boolean>> = {};

    for (const q of bab.seeghaQuestions) {
      const qRes = {} as Record<FieldKey, boolean>;
      for (const f of PARSE_FIELDS) {
        const ok = isFieldCorrect(q, f.key, answers[q.id]?.[f.key] ?? '');
        qRes[f.key] = ok;
        if (ok) correctFields += 1;
      }
      details[q.id] = qRes;
    }

    const percent = Math.round((correctFields / totalFields) * 100);
    const passed = percent >= 90;

    setSubmittedResult({ correctFields, totalFields, percent, passed, details });

    const prevBest = progress.bestScores[bab.id] ?? 0;
    const updated: GardanProgress = {
      passedIds:
        passed && !progress.passedIds.includes(bab.id)
          ? [...progress.passedIds, bab.id]
          : progress.passedIds,
      bestScores: {
        ...progress.bestScores,
        [bab.id]: Math.max(prevBest, percent),
      },
    };
    setProgress(updated);
    saveProgress(userId, updated);
  };

  const handleResetExam = () => {
    setAnswers(emptyAnswersFor(bab.seeghaQuestions));
    setSubmittedResult(null);
    setActiveQIndex(0);
  };

  const categoryBabs = useMemo(
    () =>
      ALL_ABWAB_GARDAN.map((item, globalIdx) => ({ item, globalIdx })).filter(
        (x) => x.item.category === categoryFilter
      ),
    [categoryFilter]
  );

  // Use ضَرَبَ (index 0) for the general 6 Maadi Types Lesson page
  const lessonBaseBab = ALL_ABWAB_GARDAN[0];
  const lessonMeta = getMaadiTypeMeta(lessonMaadiId);
  const lessonForms = buildMaadiType14(lessonBaseBab, lessonMaadiId);

  // Active Gardan forms
  const gardanForms =
    gardanTense === 'mudari' ? bab.mudari14 : buildMaadiType14(bab, gardanTense);
  const gardanRuleMeta =
    gardanTense === 'mudari' ? null : getMaadiTypeMeta(gardanTense);

  const activeQuestion = bab.seeghaQuestions[activeQIndex] ?? bab.seeghaQuestions[0];
  const passedCount = progress.passedIds.length;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-16 space-y-5 page-enter">
      {/* Compact Indigo-Slate Header Strip */}
      <div className="bg-gradient-to-l from-[#1E3A5F] via-[#274A78] to-[#162C49] text-white rounded-2xl px-6 py-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-white">
            🔄 گردانیں، ماضی کی اقسام اور صیغہ پہچان
          </h1>
          <p className="text-xs sm:text-sm text-[#DCE7F5]">
            تیسیر ابواب الصرف کے ۲۲ ابواب · مکمل: <strong className="text-[#E8C872] tabular-nums">{passedCount}/{ALL_ABWAB_GARDAN.length}</strong> · ۹۰٪ پر اگلی گردان Unlock
          </p>
        </div>

        {/* 3 Separate Clean Sub-Page Tabs */}
        <div className="flex flex-wrap gap-1.5 bg-white/10 p-1 rounded-xl shrink-0">
          {[
            { id: 'maadi_lesson' as MainPage, label: '۱۔ ماضی کی ۶ اقسام', icon: BookOpen },
            { id: 'gardans' as MainPage, label: '۲۔ گردانیں', icon: BookOpenCheck },
            { id: 'seegha_exam' as MainPage, label: '۳۔ صیغے حل کریں', icon: PenTool },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = page === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setPage(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#E8C872] text-[#162C49]'
                    : 'text-white/90 hover:bg-white/15'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ──────────────────────────────────────────────
          PAGE 1: ماضی کی ۶ اقسام (سبق اور بنانے کا طریقہ)
          ────────────────────────────────────────────── */}
      {page === 'maadi_lesson' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {MAADI_TYPES.map((mt) => {
              const active = mt.id === lessonMaadiId;
              return (
                <button
                  key={mt.id}
                  onClick={() => setLessonMaadiId(mt.id)}
                  className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                    active
                      ? 'bg-[#1E3A5F] border-[#1E3A5F] text-white shadow-xs'
                      : 'bg-white border-[#C9D6E6] text-[#162C49] hover:border-[#1E3A5F]'
                  }`}
                >
                  <p className={`text-[11px] font-bold ${active ? 'text-[#E8C872]' : 'text-[#5A6D84]'}`}>
                    قسم {mt.order}
                  </p>
                  <p className="text-xs sm:text-sm font-bold mt-0.5">{mt.shortTitle}</p>
                </button>
              );
            })}
          </div>

          <div className="bg-white border border-[#C9D6E6] rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E3EAF3] pb-4">
              <div className="space-y-1.5 flex-1">
                <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#1E3A5F]">
                  {lessonMeta.order}۔ {lessonMeta.title}
                </h2>
                <p className="text-sm text-[#394B61] leading-[1.95]">
                  <strong className="text-[#162C49]">{lessonMeta.formulaTitle}: </strong>
                  {lessonMeta.formulaText}
                </p>
                <p className="text-xs sm:text-sm text-[#5A6D84]">
                  <strong>معنیٰ کا فرق:</strong> {lessonMeta.meaningNote}
                </p>
              </div>
              <button
                onClick={() => speakArabic(lessonMeta.exampleBase)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#EEF3FA] text-[#1E3A5F] rounded-xl font-arabic text-2xl cursor-pointer hover:bg-[#DCE7F5]"
              >
                <span>{lessonMeta.exampleBase}</span>
                <Volume2 className="w-4 h-4" />
              </button>
            </div>

            {/* Compact 14-Form Grid for Lesson Example */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {lessonForms.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => speakArabic(item.seegha)}
                  className="bg-[#F6F9FD] hover:bg-[#E7EEF8] border border-[#D5E0EE] rounded-lg px-3.5 py-2 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                >
                  <span className="text-[11px] text-[#4A607A] truncate">
                    <strong className="text-[#1E3A5F] me-1 tabular-nums">{idx + 1}.</strong>
                    {item.label}
                  </span>
                  <span className="font-arabic text-lg text-[#1E3A5F] shrink-0">
                    {item.seegha}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E3EAF3]">
              <button
                onClick={() => {
                  const idx = MAADI_TYPES.findIndex((m) => m.id === lessonMaadiId);
                  if (idx < MAADI_TYPES.length - 1) {
                    setLessonMaadiId(MAADI_TYPES[idx + 1].id);
                  } else {
                    setPage('gardans');
                  }
                }}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#EEF3FA] hover:bg-[#DCE7F5] text-[#1E3A5F] text-xs sm:text-sm font-semibold rounded-lg cursor-pointer"
              >
                <span>
                  {lessonMeta.order < 6 ? 'اگلی قسم دیکھیں' : 'اب گردانیں صفحے پر جائیں'}
                </span>
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setPage('seegha_exam')}
                className="px-4 py-2 bg-[#1E3A5F] hover:bg-[#274A78] text-white text-xs sm:text-sm font-semibold rounded-lg cursor-pointer"
              >
                ✍️ صیغے حل کریں پر جائیں
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ──────────────────────────────────────────────
          PAGE 2: گردانیں (۲۲ ابواب — بغیر لمبی سکرول کے)
          ────────────────────────────────────────────── */}
      {page === 'gardans' && (
        <div className="space-y-4">
          {/* Compact Category + Bab Selector Bar */}
          <div className="bg-white border border-[#C9D6E6] rounded-2xl p-4 space-y-3 shadow-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              {BAB_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                    categoryFilter === cat.id
                      ? 'bg-[#1E3A5F] text-white'
                      : 'bg-[#EEF3FA] text-[#394B61] hover:bg-[#DCE7F5]'
                  }`}
                >
                  {cat.title} ({cat.countLabel})
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              {categoryBabs.map(({ item, globalIdx }) => {
                const unlocked = isBabUnlocked(globalIdx);
                const passed = progress.passedIds.includes(item.id);
                const active = item.id === bab.id;
                return (
                  <button
                    key={item.id}
                    disabled={!unlocked}
                    onClick={() => selectBab(item.id, globalIdx)}
                    className={`px-3 py-1.5 rounded-lg border text-xs flex items-center gap-1.5 transition-colors ${
                      !unlocked
                        ? 'bg-[#F4F6FA] border-[#E3EAF3] text-[#8492A6] cursor-not-allowed'
                        : active
                          ? 'bg-[#1E3A5F] border-[#1E3A5F] text-white font-semibold cursor-pointer'
                          : 'bg-[#F8FAFD] border-[#D5E0EE] text-[#162C49] hover:border-[#1E3A5F] cursor-pointer'
                    }`}
                  >
                    <span className="font-arabic text-sm">{item.babName}</span>
                    {passed ? (
                      <span className="text-[10px]">✅</span>
                    ) : !unlocked ? (
                      <Lock className="w-3 h-3 text-[#9A3434]" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Compact Bab Summary + Sarf Saghir */}
          <div className="bg-white border border-[#C9D6E6] rounded-2xl p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3EAF3] pb-3">
              <div>
                <p className="text-xs text-[#4A607A]">
                  سبق {bab.order} · {bab.categoryLabel} · مادہ: {bab.root} · معنی: <strong className="text-[#162C49]">{bab.meaning}</strong>
                </p>
                <h2 className="font-arabic text-2xl sm:text-3xl font-bold text-[#1E3A5F]">
                  {bab.maadi} · {bab.mudari}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {[
                  ['مصدر', bab.masdar],
                  ['فاعل', bab.ismFail],
                  ['مفعول', bab.ismMafool],
                  ['امر', bab.amr],
                ].map(([label, val]) => (
                  <button
                    key={label}
                    onClick={() => speakArabic(val)}
                    className="px-2.5 py-1.5 bg-[#F4F7FC] border border-[#D5E0EE] rounded-lg cursor-pointer hover:bg-[#E7EEF8]"
                  >
                    <span className="text-[#5A6D84] me-1">{label}:</span>
                    <span className="font-arabic text-base text-[#1E3A5F]">{val}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Tense Selector: 6 Maadi Types + Mudari */}
            <div className="flex flex-wrap gap-1.5">
              {MAADI_TYPES.map((mt) => (
                <button
                  key={mt.id}
                  onClick={() => setGardanTense(mt.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                    gardanTense === mt.id
                      ? 'bg-[#1E3A5F] text-white'
                      : 'bg-[#EEF3FA] text-[#394B61] hover:bg-[#DCE7F5]'
                  }`}
                >
                  {mt.shortTitle}
                </button>
              ))}
              <button
                onClick={() => setGardanTense('mudari')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                  gardanTense === 'mudari'
                    ? 'bg-[#6B4E16] text-white'
                    : 'bg-[#FAF3E1] text-[#6B4E16] hover:bg-[#F1E2BD]'
                }`}
              >
                فعل مضارع
              </button>
            </div>

            {/* Formation rule displayed RIGHT BEFORE the Gardan */}
            <div className="bg-[#FAF6EA] border border-[#DEC98A] rounded-xl px-4 py-2.5 text-xs sm:text-sm text-[#5C4312] leading-[1.9]">
              <strong>
                {gardanRuleMeta
                  ? `${gardanRuleMeta.title} بنانے کا طریقہ:`
                  : 'فعل مضارع بنانے کا طریقہ:'}
              </strong>{' '}
              {gardanRuleMeta ? gardanRuleMeta.formulaText : MUDARI_FORMATION_RULE}
            </div>

            {/* Compact 14-Form Table */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {gardanForms.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => speakArabic(item.seegha)}
                  className="bg-[#F6F9FD] hover:bg-[#E7EEF8] border border-[#D5E0EE] rounded-lg px-3.5 py-2 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                >
                  <span className="text-[11px] text-[#4A607A] truncate">
                    <strong className="text-[#1E3A5F] me-1 tabular-nums">{idx + 1}.</strong>
                    {item.label}
                  </span>
                  <span className="font-arabic text-lg text-[#1E3A5F] shrink-0">
                    {item.seegha}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex justify-end pt-2 border-t border-[#E3EAF3]">
              <button
                onClick={() => setPage('seegha_exam')}
                className="px-5 py-2 bg-[#1E3A5F] hover:bg-[#274A78] text-white text-xs sm:text-sm font-semibold rounded-xl cursor-pointer"
              >
                ✍️ اب اس باب کے ۵ صیغے حل کریں ←
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ──────────────────────────────────────────────
          PAGE 3: صیغے حل کریں اور ہدایات (ایک وقت میں ایک سوال)
          ────────────────────────────────────────────── */}
      {page === 'seegha_exam' && (
        <div className="space-y-4">
          {/* Collapsible Instructions Card */}
          <div className="bg-white border border-[#C9D6E6] rounded-2xl overflow-hidden shadow-xs">
            <button
              onClick={() => setGuideOpen((o) => !o)}
              className="w-full px-5 py-3 bg-[#EEF3FA] hover:bg-[#E4ECF6] flex items-center justify-between text-start cursor-pointer"
            >
              <span className="text-sm font-bold text-[#1E3A5F]">
                ℹ️ مقدمہ علم الصرف، ہدایات اور حل کرنے کا طریقہ ({bab.babName})
              </span>
              {guideOpen ? (
                <ChevronUp className="w-4 h-4 text-[#1E3A5F]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#1E3A5F]" />
              )}
            </button>
            {guideOpen && (
              <div className="p-4 sm:p-5 space-y-3 text-xs sm:text-sm text-[#394B61] leading-[1.95]">
                <p>
                  <strong>ہدایت:</strong> ہر باب کے ۵ صیغے حل کرنے کے لیے ترتیب وار{' '}
                  <strong>بر وزن، صیغہ، بحث، شش اقسام، ہفت اقسام، از باب</strong> ہاتھ سے ٹائپ کریں۔
                  اعراب لکھنا ضروری نہیں۔ <strong>۹۰٪ نمبر (۲۷/۳۰ خانے)</strong> حاصل کرنے پر اگلی گردان{' '}
                  <strong>Unlock</strong> ہو گی۔
                </p>
                <div className="bg-[#FAF6EA] border border-[#DEC98A] rounded-xl p-3.5">
                  <p className="font-bold text-[#6B4E16] mb-2">
                    نمونہ: <span className="font-arabic text-xl text-[#1E3A5F]">ضَرَبَ</span>
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                    <span>۱۔ بر وزن: <strong>فَعَلَ</strong></span>
                    <span>۲۔ صیغہ: <strong>واحد مذکر غائب</strong></span>
                    <span>۳۔ بحث: <strong>فعل ماضی مثبت معروف</strong></span>
                    <span>۴۔ شش اقسام: <strong>ثلاثی مجرد</strong></span>
                    <span>۵۔ ہفت اقسام: <strong>صحیح</strong></span>
                    <span>۶۔ از باب: <strong>ضرب یضرب</strong></span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Active Bab Picker & Question Stepper Strip */}
          <div className="bg-white border border-[#C9D6E6] rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3EAF3] pb-3">
              <div className="flex items-center gap-2.5 flex-wrap">
                <label htmlFor="exam-bab-select" className="text-xs font-bold text-[#4A607A]">
                  منتخب باب:
                </label>
                <select
                  id="exam-bab-select"
                  value={bab.id}
                  onChange={(e) => {
                    const idx = ALL_ABWAB_GARDAN.findIndex((b) => b.id === e.target.value);
                    if (idx >= 0) selectBab(e.target.value, idx);
                  }}
                  className="px-3 py-1.5 text-sm font-semibold border border-[#C9D6E6] rounded-lg bg-[#F6F9FD] text-[#1E3A5F] focus:outline-none focus:border-[#1E3A5F]"
                >
                  {ALL_ABWAB_GARDAN.map((b, idx) => {
                    const unlocked = isBabUnlocked(idx);
                    const passed = progress.passedIds.includes(b.id);
                    return (
                      <option key={b.id} value={b.id} disabled={!unlocked}>
                        {b.order}. {b.babName} ({b.maadi}) {passed ? '✅' : !unlocked ? '🔒 LOCK' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Numbered Jump Pills 1..5 */}
              <div className="flex items-center gap-1.5">
                {bab.seeghaQuestions.map((q, idx) => {
                  const filledCount = PARSE_FIELDS.filter(
                    (f) => (answers[q.id]?.[f.key] ?? '').trim().length > 0
                  ).length;
                  const active = idx === activeQIndex;
                  return (
                    <button
                      key={q.id}
                      onClick={() => setActiveQIndex(idx)}
                      className={`w-9 h-9 rounded-lg text-xs font-bold tabular-nums transition-colors cursor-pointer border ${
                        active
                          ? 'bg-[#1E3A5F] border-[#1E3A5F] text-white'
                          : filledCount === 6
                            ? 'bg-[#EDF9F1] border-[#1F7A4C]/40 text-[#145333]'
                            : 'bg-[#F4F7FC] border-[#D5E0EE] text-[#394B61]'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Question Card (Only 1 Question Shown at a Time!) */}
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-[#4A607A] tabular-nums">
                    صیغہ {activeQIndex + 1} / ۵
                  </span>
                  <span className="font-arabic text-3xl sm:text-4xl font-bold text-[#1E3A5F]">
                    {activeQuestion.word}
                  </span>
                </div>
                <button
                  onClick={() => speakArabic(activeQuestion.word)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs bg-[#EEF3FA] text-[#1E3A5F] rounded-lg cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>سنیں</span>
                </button>
              </div>

              {/* Exact 6 Blank Lines (No Examples/Placeholders) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PARSE_FIELDS.map((field) => {
                  const val = answers[activeQuestion.id]?.[field.key] ?? '';
                  const checked = submittedResult?.details[activeQuestion.id]?.[field.key];
                  return (
                    <div key={field.key} className="space-y-1">
                      <label
                        htmlFor={`${activeQuestion.id}-${field.key}`}
                        className="block text-xs font-bold text-[#162C49]"
                      >
                        {field.label}:
                      </label>
                      <div className="relative">
                        <input
                          id={`${activeQuestion.id}-${field.key}`}
                          type="text"
                          value={val}
                          onChange={(e) =>
                            handleFieldChange(activeQuestion.id, field.key, e.target.value)
                          }
                          className={`w-full px-3.5 py-2 text-sm rounded-lg border focus:outline-none transition-colors ${
                            checked === true
                              ? 'bg-[#EDF9F1] border-[#1F7A4C] text-[#145333]'
                              : checked === false
                                ? 'bg-[#FDF1F1] border-[#B43C3C] text-[#802525]'
                                : 'bg-[#FAFBFD] border-[#C9D6E6] focus:border-[#1E3A5F] text-[#1A211F]'
                          }`}
                        />
                        {checked === true && (
                          <CheckCircle2 className="w-4 h-4 text-[#1F7A4C] absolute end-3 top-1/2 -translate-y-1/2" />
                        )}
                        {checked === false && (
                          <XCircle className="w-4 h-4 text-[#B43C3C] absolute end-3 top-1/2 -translate-y-1/2" />
                        )}
                      </div>
                      {checked === false && (
                        <p className="text-[11px] text-[#9A3434]">
                          درست جواب: <strong>{activeQuestion[field.key]}</strong>
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Navigation & Grade Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E3EAF3]">
                <div className="flex items-center gap-2">
                  <button
                    disabled={activeQIndex === 0}
                    onClick={() => setActiveQIndex((i) => Math.max(0, i - 1))}
                    className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold border border-[#C9D6E6] rounded-lg bg-white text-[#162C49] disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                    <span>پچھلا صیغہ</span>
                  </button>
                  <button
                    disabled={activeQIndex === bab.seeghaQuestions.length - 1}
                    onClick={() =>
                      setActiveQIndex((i) => Math.min(bab.seeghaQuestions.length - 1, i + 1))
                    }
                    className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold border border-[#C9D6E6] rounded-lg bg-white text-[#162C49] disabled:opacity-40 cursor-pointer"
                  >
                    <span>اگلا صیغہ</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={handleResetExam}
                    className="inline-flex items-center gap-1 text-xs text-[#4A607A] hover:text-[#1E3A5F] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>صاف کریں</span>
                  </button>
                  <button
                    onClick={handleGradeExam}
                    className="px-5 py-2.5 bg-[#1E3A5F] hover:bg-[#274A78] text-white text-xs sm:text-sm font-semibold rounded-xl cursor-pointer"
                  >
                    ✅ جوابات چیک کریں
                  </button>
                </div>
              </div>
            </div>

            {submittedResult && (
              <div
                className={`rounded-xl p-4 border flex flex-wrap items-center justify-between gap-3 ${
                  submittedResult.passed
                    ? 'bg-[#EDF9F1] border-[#1F7A4C]/40 text-[#145333]'
                    : 'bg-[#FDF1F1] border-[#B43C3C]/35 text-[#802525]'
                }`}
              >
                <div>
                  <p className="font-bold text-sm sm:text-base">
                    {submittedResult.passed
                      ? `🎉 ماشاءاللہ! آپ کامیاب ہو گئے (${submittedResult.percent}%)`
                      : `ابھی ۹۰٪ مکمل نہیں ہوا (${submittedResult.percent}%)`}
                  </p>
                  <p className="text-xs tabular-nums">
                    درست خانے: <strong>{submittedResult.correctFields}</strong> /{' '}
                    <strong>{submittedResult.totalFields}</strong>
                  </p>
                </div>
                {submittedResult.passed && nextBab && (
                  <button
                    onClick={() => selectBab(nextBab.id, babIndex + 1)}
                    className="px-4 py-2 bg-[#156A3F] hover:bg-[#105231] text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    اگلی گردان ({nextBab.babName}) ←
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
