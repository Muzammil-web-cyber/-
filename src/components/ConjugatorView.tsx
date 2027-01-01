import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  BookOpenCheck,
  CheckCircle2,
  Lock,
  Mic,
  MicOff,
  PenTool,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  ALL_ABWAB_GARDAN,
  BAB_CATEGORIES,
  BAB_OPTIONS,
  BAHS_OPTIONS,
  HAFT_AQSAM_OPTIONS,
  SEEGHA_OPTIONS,
  SHASH_AQSAM_OPTIONS,
  evaluateSarfAnswer,
  type BabCategory,
  type SarfMatchResult,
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
import { addMistake } from '../lib/mistakeNotebook';
import { formatUrduFraction, toUrduDigits } from '../lib/numerals';
import { OFFLINE_ERROR_URDU, isBrowserOnline } from '../hooks/usePWA';
import {
  isVoiceRecognitionSupported,
  startUrduVoiceRecognition,
  type SpeechRecognitionInstance,
} from '../lib/voiceRecognition';

interface ConjugatorViewProps {
  userId?: string;
  isTeacher?: boolean;
  initialPage?: MainPage;
}

type MainPage = 'menu' | 'maadi_lesson' | 'gardans' | 'seegha_exam';
type GardanTense = MaadiTypeId | 'mudari';
type FieldKey =
  | 'wazn'
  | 'seegha'
  | 'bahs'
  | 'shashAqsam'
  | 'haftAqsam'
  | 'bab'
  | 'hurufAsliyah'
  | 'muallalStatus';

const MUALLAL_OPTIONS = ['غیر معلل', 'معلل'];

const PARSE_FIELDS: {
  key: FieldKey;
  label: string;
  options?: string[];
  voice?: boolean;
  placeholder?: string;
}[] = [
  { key: 'wazn', label: 'بر وزن', voice: true, placeholder: 'وزن لکھیں یا بولیں' },
  { key: 'seegha', label: 'صیغہ', options: SEEGHA_OPTIONS, voice: true },
  { key: 'bahs', label: 'بحث', options: BAHS_OPTIONS, voice: true },
  { key: 'shashAqsam', label: 'شش اقسام', options: SHASH_AQSAM_OPTIONS, voice: true },
  { key: 'haftAqsam', label: 'ہفت اقسام', options: HAFT_AQSAM_OPTIONS, voice: true },
  { key: 'bab', label: 'از باب', options: BAB_OPTIONS, voice: true },
  { key: 'hurufAsliyah', label: 'حروف اصلیہ', voice: true, placeholder: 'حروف اصلیہ لکھیں یا بولیں' },
  { key: 'muallalStatus', label: 'معلل / غیر معلل', options: MUALLAL_OPTIONS, voice: true },
];

type AnswerMap = Record<string, Record<FieldKey, string>>;
type TaleelNotesMap = Record<string, string>;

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
      hurufAsliyah: '',
      muallalStatus: '',
    };
  }
  return map;
}

function getExpectedMuallalStatus(q: SeeghaQuestion): 'معلل' | 'غیر معلل' {
  const h = q.haftAqsam.trim();
  if (h === 'مثال' || h === 'اجوف' || h === 'ناقص' || h === 'لفیف') return 'معلل';
  return 'غیر معلل';
}

function getExpectedFieldValue(q: SeeghaQuestion, key: FieldKey, babRoot: string): string {
  if (key === 'hurufAsliyah') return babRoot;
  if (key === 'muallalStatus') return getExpectedMuallalStatus(q);
  return q[key];
}

function checkField(
  q: SeeghaQuestion,
  key: FieldKey,
  userVal: string,
  babRoot: string
): SarfMatchResult {
  if (key === 'wazn') {
    const accepted = [q.wazn, ...(q.acceptedWazn ?? [])];
    return evaluateSarfAnswer(userVal, accepted);
  }
  if (key === 'bab') {
    const accepted = [q.bab, ...(q.acceptedBab ?? [])];
    return evaluateSarfAnswer(userVal, accepted, { allowBabSubstring: true });
  }
  if (key === 'hurufAsliyah') {
    const compact = babRoot.replace(/[\s\-—]/g, '');
    return evaluateSarfAnswer(userVal, [babRoot, compact]);
  }
  if (key === 'bahs') {
    const accepted =
      q.bahs === 'فعل ماضی مثبت معروف'
        ? ['فعل ماضی مثبت معروف', 'فعل ماضی مطلق مثبت معروف']
        : [q.bahs];
    return evaluateSarfAnswer(userVal, accepted);
  }
  if (key === 'muallalStatus') {
    const expected = getExpectedMuallalStatus(q);
    return evaluateSarfAnswer(userVal, [expected]);
  }
  return evaluateSarfAnswer(userVal, [q[key]]);
}

export function ConjugatorView({
  userId,
  isTeacher = false,
  initialPage,
}: ConjugatorViewProps) {
  const [page, setPage] = useState<MainPage>(initialPage ?? 'menu');
  const [progress, setProgress] = useState<GardanProgress>(() => loadProgress(userId));

  useEffect(() => {
    if (initialPage) setPage(initialPage);
  }, [initialPage]);

  // Page 1 (6 Maadi Types Lesson)
  const [lessonMaadiId, setLessonMaadiId] = useState<MaadiTypeId>('mutlaq');

  // Page 2 (Gardans - compact switcher, zero huge sidebar)
  const [categoryFilter, setCategoryFilter] = useState<BabCategory>('thulathi_mujarrad');
  const [selectedId, setSelectedId] = useState(ALL_ABWAB_GARDAN[0].id);
  const [gardanTense, setGardanTense] = useState<GardanTense>('mutlaq');
  const [selectedForm, setSelectedForm] = useState<{
    index: number;
    seegha: string;
    label: string;
  } | null>(null);

  // Page 3 (Seegha Exam - one question at a time + 2-line guide)
  const [activeQIndex, setActiveQIndex] = useState(0);
  const [answers, setAnswers] = useState<AnswerMap>(() =>
    emptyAnswersFor(ALL_ABWAB_GARDAN[0].seeghaQuestions)
  );
  const [submittedResult, setSubmittedResult] = useState<{
    correctFields: number;
    totalFields: number;
    percent: number;
    passed: boolean;
    details: Record<string, Record<FieldKey, SarfMatchResult>>;
  } | null>(null);

  const [taleelNotes, setTaleelNotes] = useState<TaleelNotesMap>({});

  // Voice answer state (built-in browser Speech Recognition, ur-PK or ar-SA)
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [voiceLang, setVoiceLang] = useState<'ur-PK' | 'ar-SA'>('ur-PK');
  const [listeningFieldId, setListeningFieldId] = useState<string | null>(null);
  const [voiceNotices, setVoiceNotices] = useState<Record<string, { type: 'ok' | 'err'; text: string }>>({});
  const [manualVoiceFields, setManualVoiceFields] = useState<Record<string, boolean>>({});
  const [offlineError, setOfflineError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    setVoiceSupported(isVoiceRecognitionSupported());
    return () => {
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, []);

  useEffect(() => {
    setProgress(loadProgress(userId));
  }, [userId]);

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore if already stopped
      }
      recognitionRef.current = null;
    }
    setListeningFieldId(null);
  };

  const handleToggleVoiceTarget = (
    fieldDomId: string,
    options: string[] | undefined,
    applyValue: (text: string) => void,
    fieldKey?: FieldKey
  ) => {
    if (listeningFieldId === fieldDomId) {
      stopListening();
      return;
    }

    stopListening();
    if (!voiceSupported) {
      setVoiceNotices((prev) => ({
        ...prev,
        [fieldDomId]: {
          type: 'err',
          text: 'آپ کے براؤزر میں آواز سے لکھنے کی سہولت دستیاب نہیں۔ براہ کرم Chrome براؤزر استعمال کریں یا ٹائپ / فہرست کے ذریعے جواب دیں۔',
        },
      }));
      return;
    }

    setVoiceNotices((prev) => {
      const next = { ...prev };
      delete next[fieldDomId];
      return next;
    });
    setListeningFieldId(fieldDomId);

    const instance = startUrduVoiceRecognition({
      lang: voiceLang,
      onInterim: (liveText) => {
        if (options && options.length > 0) {
          setManualVoiceFields((prev) => ({ ...prev, [fieldDomId]: true }));
        }
        applyValue(liveText);
        setVoiceNotices((prev) => ({
          ...prev,
          [fieldDomId]: {
            type: 'ok',
            text: `سن رہا ہوں: «${liveText}»`,
          },
        }));
      },
      onResult: ({ transcript, alternatives }) => {
        // Clean and normalize recognized phrases
        const candidates = [transcript, ...alternatives].map((c) => c.trim()).filter(Boolean);

        let bestMatch: string | null = null;

        // 1. If options exist, check exact or fuzzy match against known options
        if (options && options.length > 0) {
          let highestSim = 0;
          for (const cand of candidates) {
            for (const opt of options) {
              const res = evaluateSarfAnswer(cand, [opt], {
                allowBabSubstring: fieldKey === 'bab',
              });
              if (res.matched) {
                if (res.exact) {
                  bestMatch = opt;
                  break;
                }
                if (res.similarity > highestSim) {
                  highestSim = res.similarity;
                  if (res.similarity >= 0.65) {
                    bestMatch = opt;
                  }
                }
              }
            }
            if (bestMatch) break;
          }
        } else if (fieldKey === 'wazn') {
          // Common Sarf wazn normalization / auto-correction
          const cleanWazn = transcript
            .replace(/فعل/gi, 'فَعَلَ')
            .replace(/افعال/gi, 'إِفْعَال')
            .replace(/تفعیل/gi, 'تَفْعِیل')
            .replace(/فاعل/gi, 'فَاعَلَ')
            .replace(/تفعل/gi, 'تَفَعَّلَ')
            .replace(/تفاعل/gi, 'تَفَاعَلَ')
            .replace(/افتعل/gi, 'اِفْتَعَلَ')
            .replace(/انفعل/gi, 'اِنْفَعَلَ')
            .replace(/استفعل/gi, 'اِسْتَفْعَلَ');
          bestMatch = cleanWazn;
        } else if (fieldKey === 'hurufAsliyah') {
          // Normalize root letters like "ن ص ر" or "نون صاد راء"
          const cleanRoot = transcript
            .replace(/[اورپتثجحخدذرزسشصضطظعغفقكلمنهويءؤإأآ]/g, (ch) => ch)
            .replace(/\s+/g, ' - ');
          bestMatch = cleanRoot.length >= 3 ? cleanRoot : transcript;
        } else {
          bestMatch = transcript;
        }

        const resolved = bestMatch || transcript;
        applyValue(resolved);

        if (options && options.length > 0) {
          const isKnownOption = options.includes(resolved);
          setManualVoiceFields((prev) => ({ ...prev, [fieldDomId]: !isKnownOption }));
          setVoiceNotices((prev) => ({
            ...prev,
            [fieldDomId]: {
              type: 'ok',
              text: `آواز سے درج ہوا: «${resolved}» ${isKnownOption ? '✓' : '(تصدیق کر لیں)'}`,
            },
          }));
        } else {
          setVoiceNotices((prev) => ({
            ...prev,
            [fieldDomId]: {
              type: 'ok',
              text: `آواز سے درج ہوا: «${resolved}»`,
            },
          }));
        }
      },
      onError: (urduMessage) => {
        setVoiceNotices((prev) => ({
          ...prev,
          [fieldDomId]: { type: 'err', text: urduMessage },
        }));
      },
      onEnd: () => {
        recognitionRef.current = null;
        setListeningFieldId((curr) => (curr === fieldDomId ? null : curr));
      },
    });

    if (!instance) {
      setListeningFieldId(null);
      return;
    }
    recognitionRef.current = instance;
  };

  const handleToggleVoice = (qId: string, fieldKey: FieldKey, options?: string[]) => {
    const fieldDomId = `${qId}-${fieldKey}`;
    handleToggleVoiceTarget(
      fieldDomId,
      options,
      (val) => handleFieldChange(qId, fieldKey, val),
      fieldKey
    );
  };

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
    stopListening();
    setManualVoiceFields({});
    setVoiceNotices({});
    setAnswers(emptyAnswersFor(target.seeghaQuestions));
    setTaleelNotes({});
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
          hurufAsliyah: '',
          muallalStatus: '',
        }),
        [key]: value,
      },
    }));
  };

  const handleGradeExam = () => {
    if (!isBrowserOnline()) {
      setOfflineError(OFFLINE_ERROR_URDU);
      return;
    }
    setOfflineError(null);

    let correctFields = 0;
    const totalFields = bab.seeghaQuestions.length * PARSE_FIELDS.length;
    const details: Record<string, Record<FieldKey, SarfMatchResult>> = {};

    for (const q of bab.seeghaQuestions) {
      const qRes = {} as Record<FieldKey, SarfMatchResult>;
      for (const f of PARSE_FIELDS) {
        const userVal = answers[q.id]?.[f.key] ?? '';
        const res = checkField(q, f.key, userVal, bab.root);
        qRes[f.key] = res;
        if (res.matched) {
          correctFields += 1;
        } else {
          addMistake(userId, {
            id: `conj-${bab.id}-${q.id}-${f.key}`,
            source: 'conjugator',
            sourceTitle: `${bab.babName} — ${f.label}`,
            question: `صیغہ «${q.word}» کا ${f.label} بتائیں`,
            arabicPrompt: q.word,
            yourAnswer: userVal || 'خالی چھوڑا گیا',
            correctAnswer: getExpectedFieldValue(q, f.key, bab.root),
          });
        }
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
    stopListening();
    setOfflineError(null);
    setVoiceNotices({});
    setManualVoiceFields({});
    setAnswers(emptyAnswersFor(bab.seeghaQuestions));
    setTaleelNotes({});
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

  // Use ضَرَبَ (tm_daraba) for the general 6 Maadi Types Lesson page
  const lessonBaseBab =
    ALL_ABWAB_GARDAN.find((b) => b.id === 'tm_daraba') ?? ALL_ABWAB_GARDAN[0];
  const lessonMeta = getMaadiTypeMeta(lessonMaadiId);
  const lessonForms = buildMaadiType14(lessonBaseBab, lessonMaadiId);

  // Active Gardan forms
  const gardanForms =
    gardanTense === 'mudari' ? bab.mudari14 : buildMaadiType14(bab, gardanTense);
  const gardanRuleMeta =
    gardanTense === 'mudari' ? null : getMaadiTypeMeta(gardanTense);

  const activeQuestion = bab.seeghaQuestions[activeQIndex] ?? bab.seeghaQuestions[0];
  const passedCount = progress.passedIds.length;

  const SUB_PAGE_TITLES: Record<Exclude<MainPage, 'menu'>, string> = {
    maadi_lesson: 'ماضی کی 6 اقسام',
    gardans: 'گردانیں (22 ابواب)',
    seegha_exam: 'صیغے حل کریں',
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-16 space-y-5 page-enter">
      {/* Compact Emerald & Gold Header Strip */}
      <div className="maktab-hero px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-white">
            {page === 'menu' ? 'گردان و اجراء' : `گردان و اجراء — ${SUB_PAGE_TITLES[page]}`}
          </h1>
          <p className="text-sm text-[#EAF2EE] leading-[2.1]">
            تیسیر ابواب الصرف کے {toUrduDigits(22)} ابواب · مکمل:{' '}
            <strong className="text-[#F5D77A] ltr-frac">
              {formatUrduFraction(passedCount, ALL_ABWAB_GARDAN.length)}
            </strong>{' '}
            · {toUrduDigits(90)}٪ پر اگلی گردان کھلتی ہے
          </p>
        </div>

        {page !== 'menu' && (
          <button
            type="button"
            onClick={() => {
              stopListening();
              setPage('menu');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="touch-btn inline-flex items-center gap-2 px-4 py-2.5 bg-white/15 hover:bg-white/25 border border-[#C9A227]/45 text-white text-sm font-bold rounded-2xl transition-colors cursor-pointer shrink-0 self-start sm:self-center"
          >
            <ArrowRight className="w-4 h-4 shrink-0" />
            <span>گردان و اجراء کے مینو پر واپس</span>
          </button>
        )}
      </div>

      {/* ──────────────────────────────────────────────
          MENU HUB: گردان و اجراء کے 3 صفحات
          ────────────────────────────────────────────── */}
      {page === 'menu' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 pt-1">
          {[
            {
              id: 'maadi_lesson' as const,
              order: '1',
              title: 'ماضی کی 6 اقسام',
              desc: 'ماضی مطلق، قریب، بعید، استمراری، احتمالی اور تمنائی کے قواعد اور 14 صیغوں کی مثالیں۔',
              action: 'اسباق کھولیں',
              icon: BookOpen,
            },
            {
              id: 'gardans' as const,
              order: '2',
              title: 'گردانیں (22 ابواب)',
              desc: 'ثلاثی مجرد، مزید فیہ، رباعی مجرد اور رباعی مزید فیہ کے تمام 22 ابواب کی مکمل گردانیں۔',
              action: 'گردانیں دیکھیں',
              icon: BookOpenCheck,
            },
            {
              id: 'seegha_exam' as const,
              order: '3',
              title: 'صیغے حل کریں',
              desc: 'بر وزن، صیغہ، بحث، شش اقسام، ہفت اقسام اور از باب کی تحریری و صوتی مشق اور امتحان۔',
              action: 'مشق شروع کریں',
              icon: PenTool,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setPage(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="maktab-card-interactive p-6 text-start flex flex-col justify-between gap-5 cursor-pointer group"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-11 h-11 rounded-2xl bg-[#E8F2EE] dark:bg-[#193B33] text-[#0B3D2E] dark:text-[#F2D58C] flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold text-[#9A711D] dark:text-[#E5BC5E]">
                      صفحہ {item.order}
                    </span>
                  </div>
                  <h2 className="font-editorial text-[22px] font-bold text-[#0B3D2E] dark:text-[#F2D58C] group-hover:text-[#14532D] dark:group-hover:text-[#F5D77A]">
                    {item.title}
                  </h2>
                  <p className="text-sm text-[#52615B] dark:text-[#B5C4BE] leading-[2.2]">
                    {item.desc}
                  </p>
                </div>
                <div className="pt-3 border-t border-[#EFECE4] dark:border-[#243B35] flex items-center justify-between text-sm font-bold text-[#0B3D2E] dark:text-[#F2D58C]">
                  <span>{item.action}</span>
                  <ArrowLeft className="w-4 h-4 shrink-0" />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* ──────────────────────────────────────────────
          PAGE 1: ماضی کی 6 اقسام (سبق اور بنانے کا طریقہ)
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
                  className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                    active
                      ? 'bg-[#0B3D2E] border-[#0B3D2E] text-white shadow-xs'
                      : 'bg-[#FFFDF8] dark:bg-[#13221F] border-[#E2DAC6] dark:border-[#243B35] text-[#16221E] dark:text-[#F0ECE1] hover:border-[#C9A227]'
                  }`}
                >
                  <p className={`text-[11px] font-bold ${active ? 'text-[#F5D77A]' : 'text-[#9A711D] dark:text-[#E5BC5E]'}`}>
                    قسم {mt.order}
                  </p>
                  <p className="text-xs sm:text-sm font-bold mt-0.5">{mt.shortTitle}</p>
                </button>
              );
            })}
          </div>

          <div className="maktab-card p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EFECE4] dark:border-[#243B35] pb-4">
              <div className="space-y-1.5 flex-1">
                <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#0B3D2E] dark:text-[#F2D58C]">
                  {lessonMeta.order}۔ {lessonMeta.title}
                </h2>
                <p className="text-sm text-[#2A3330] dark:text-[#DCE3E0] leading-[1.95]">
                  <strong className="text-[#0B3D2E] dark:text-[#F2D58C]">{lessonMeta.formulaTitle}: </strong>
                  {lessonMeta.formulaText}
                </p>
                <p className="text-xs sm:text-sm text-[#52615B] dark:text-[#B5C4BE]">
                  <strong>معنیٰ کا فرق:</strong> {lessonMeta.meaningNote}
                </p>
              </div>
              <button
                onClick={() => speakArabic(lessonMeta.exampleBase)}
                className="maktab-btn-secondary px-4 py-2 font-arabic text-2xl cursor-pointer"
              >
                <span>{lessonMeta.exampleBase}</span>
                <Volume2 className="w-4 h-4" />
              </button>
            </div>

            {/* 14-Form Conjugation Grid (horizontally scrollable on very narrow phones) */}
            <div className="scroll-table-wrap">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 min-w-[280px]">
              {lessonForms.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => speakArabic(item.seegha)}
                  className="bg-[#FAF6EA]/80 dark:bg-[#0D1A17] hover:bg-[#E8F2EE] dark:hover:bg-[#193B33] border border-[#E2DAC6] dark:border-[#243B35] hover:border-[#C9A227] rounded-xl px-3.5 py-2 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                >
                  <span className="text-[11px] text-[#52615B] dark:text-[#B5C4BE] truncate">
                    <strong className="text-[#0B3D2E] dark:text-[#E5BC5E] me-1 tabular-nums">{idx + 1}.</strong>
                    {item.label}
                  </span>
                  <span className="font-arabic text-lg text-[#0B3D2E] dark:text-[#F2D58C] shrink-0">
                    {item.seegha}
                  </span>
                </button>
              ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EFECE4] dark:border-[#243B35]">
              <button
                onClick={() => {
                  const idx = MAADI_TYPES.findIndex((m) => m.id === lessonMaadiId);
                  if (idx < MAADI_TYPES.length - 1) {
                    setLessonMaadiId(MAADI_TYPES[idx + 1].id);
                  } else {
                    setPage('gardans');
                  }
                }}
                className="maktab-btn-secondary px-4 py-2 text-xs sm:text-sm cursor-pointer"
              >
                <span>
                  {lessonMeta.order < 6 ? 'اگلی قسم دیکھیں' : 'اب گردانیں صفحے پر جائیں'}
                </span>
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setPage('seegha_exam')}
                className="maktab-btn-primary px-4 py-2 text-xs sm:text-sm cursor-pointer"
              >
                صیغے حل کریں پر جائیں
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ──────────────────────────────────────────────
          PAGE 2: گردانیں (22 ابواب — بغیر لمبی سکرول کے)
          ────────────────────────────────────────────── */}
      {page === 'gardans' && (
        <div className="space-y-4">
          {/* Compact Category + Bab Selector Bar */}
          <div className="maktab-card p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {BAB_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-xl cursor-pointer transition-colors border ${
                    categoryFilter === cat.id
                      ? 'bg-[#0B3D2E] border-[#0B3D2E] text-white'
                      : 'bg-[#FAF6EA] dark:bg-[#0D1A17] border-[#E2DAC6] dark:border-[#243B35] text-[#52615B] dark:text-[#B5C4BE] hover:border-[#C9A227]'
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
                    className={`px-3 py-1.5 rounded-xl border text-xs flex items-center gap-1.5 transition-colors ${
                      !unlocked
                        ? 'bg-[#F4F1E8] dark:bg-[#0D1816] border-[#E2DAC6] dark:border-[#20332F] text-[#8A9490] cursor-not-allowed'
                        : active
                          ? 'bg-[#0B3D2E] border-[#0B3D2E] text-white font-semibold cursor-pointer'
                          : 'bg-[#FAF6EA]/80 dark:bg-[#0D1A17] border-[#E2DAC6] dark:border-[#243B35] text-[#16221E] dark:text-[#F0ECE1] hover:border-[#C9A227] cursor-pointer'
                    }`}
                  >
                    <span className="font-arabic text-sm">{item.babName}</span>
                    {passed ? (
                      <span className="text-[10px] text-[#F5D77A]">مکمل</span>
                    ) : !unlocked ? (
                      <Lock className="w-3 h-3 text-[#9A3434]" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Compact Bab Summary + Sarf Saghir */}
          <div className="maktab-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE4] dark:border-[#243B35] pb-3">
              <div>
                <p className="text-xs text-[#52615B] dark:text-[#B5C4BE]">
                  سبق {bab.order} · {bab.categoryLabel} · مادہ: {bab.root} · معنی: <strong className="text-[#0B3D2E] dark:text-[#F2D58C]">{bab.meaning}</strong>
                </p>
                <h2 className="font-arabic text-2xl sm:text-3xl font-bold text-[#0B3D2E] dark:text-[#F2D58C]">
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
                    className="px-2.5 py-1.5 bg-[#FAF6EA] dark:bg-[#0D1A17] border border-[#E2DAC6] dark:border-[#243B35] hover:border-[#C9A227] rounded-xl cursor-pointer transition-colors"
                  >
                    <span className="text-[#52615B] dark:text-[#B5C4BE] me-1">{label}:</span>
                    <span className="font-arabic text-base text-[#0B3D2E] dark:text-[#F2D58C]">{val}</span>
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
                  className={`px-3 py-1.5 text-xs font-semibold rounded-xl cursor-pointer transition-colors border ${
                    gardanTense === mt.id
                      ? 'bg-[#0B3D2E] border-[#0B3D2E] text-white'
                      : 'bg-[#FAF6EA] dark:bg-[#0D1A17] border-[#E2DAC6] dark:border-[#243B35] text-[#52615B] dark:text-[#B5C4BE] hover:border-[#C9A227]'
                  }`}
                >
                  {mt.shortTitle}
                </button>
              ))}
              <button
                onClick={() => setGardanTense('mudari')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl cursor-pointer transition-colors border ${
                  gardanTense === 'mudari'
                    ? 'bg-[#9A711D] border-[#9A711D] text-white'
                    : 'bg-[#FAF3E1] dark:bg-[#2A2110] border-[#C9A227]/50 text-[#7A5917] dark:text-[#F2D58C] hover:bg-[#F1E2BD]'
                }`}
              >
                فعل مضارع
              </button>
            </div>

            {/* Formation rule displayed RIGHT BEFORE the Gardan */}
            <div className="bg-[#FAF6EA] dark:bg-[#231B0E] border border-[#C9A227]/55 rounded-2xl px-4 py-2.5 text-xs sm:text-sm text-[#5C4312] dark:text-[#F2D58C] leading-[1.9]">
              <strong>
                {gardanRuleMeta
                  ? `${gardanRuleMeta.title} بنانے کا طریقہ:`
                  : 'فعل مضارع بنانے کا طریقہ:'}
              </strong>{' '}
              {gardanRuleMeta ? gardanRuleMeta.formulaText : MUDARI_FORMATION_RULE}
            </div>

            {/* Selected Sigha Meaning & Pronunciation Card */}
            {selectedForm && (
              <div className="bg-[#E8F2EE] dark:bg-[#17332C] border border-[#0B3D2E]/25 dark:border-[#2C5C50] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 lesson-celebrate">
                <div className="space-y-1">
                  <p className="text-xs font-bold text-[#0B3D2E] dark:text-[#A9DFCE]">
                    {gardanRuleMeta ? gardanRuleMeta.title : 'فعل مضارع'} · {bab.babName}
                  </p>
                  <p className="font-arabic text-2xl font-bold text-[#0B3D2E] dark:text-[#F2D58C]">
                    {selectedForm.seegha}
                  </p>
                  <p className="text-xs sm:text-sm text-[#16221E] dark:text-[#E5E2D8] leading-[2]">
                    <strong>صیغہ:</strong> {selectedForm.label} · <strong>مادہ و معنی:</strong>{' '}
                    {bab.root} ({bab.meaning})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => speakArabic(selectedForm.seegha)}
                  className="maktab-btn-primary touch-btn px-4 py-2 text-xs cursor-pointer shrink-0"
                >
                  <Volume2 className="w-4 h-4 shrink-0" />
                  <span>تلفظ سنیں</span>
                </button>
              </div>
            )}

            {/* 14-Form Conjugation Table (horizontally scrollable on narrow screens) */}
            <div className="scroll-table-wrap">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 min-w-[280px]">
              {gardanForms.map((item, idx) => {
                const isSelected =
                  selectedForm?.index === idx && selectedForm?.seegha === item.seegha;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setSelectedForm({ index: idx, seegha: item.seegha, label: item.label });
                      speakArabic(item.seegha);
                    }}
                    className={`border rounded-xl px-3.5 py-2 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#E8F2EE] dark:bg-[#1B3D35] border-[#0B3D2E] dark:border-[#E5BC5E]'
                        : 'bg-[#FAF6EA]/80 dark:bg-[#14221F] hover:bg-[#E8F2EE] dark:hover:bg-[#1A2F2A] border-[#E2DAC6] dark:border-[#243B35] hover:border-[#C9A227]'
                    }`}
                  >
                    <span className="text-[11px] text-[#52615B] dark:text-[#C5D1CC] truncate">
                      <strong className="text-[#0B3D2E] dark:text-[#E5BC5E] me-1 tabular-nums">
                        {idx + 1}.
                      </strong>
                      {item.label}
                    </span>
                    <span className="font-arabic text-lg text-[#0B3D2E] dark:text-[#F2D58C] shrink-0">
                      {item.seegha}
                    </span>
                  </button>
                );
              })}
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-[#EFECE4] dark:border-[#243B35]">
              <button
                onClick={() => setPage('seegha_exam')}
                className="maktab-btn-primary px-5 py-2.5 text-xs sm:text-sm cursor-pointer"
              >
                اب اس باب کے 5 صیغے حل کریں ←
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
          {/* Concise 2-Line Instruction Banner (zero giveaway examples) */}
          <div className="maktab-card-gold px-4 sm:px-5 py-3.5 text-xs sm:text-sm text-[#0B3D2E] dark:text-[#F2D58C] leading-[2.2]">
            <p className="font-bold">
              دیے گئے صیغے کا وزن، صیغہ، بحث، شش اقسام، ہفت اقسام، باب، حروف اصلیہ اور معلل یا غیر معلل حالت بتائیں۔
            </p>
            <p className="text-[#52615B] dark:text-[#B5C4BE]">
              صیغہ، بحث، اقسام اور باب فہرست سے منتخب کریں یا مائیک سے بول کر درج کریں؛ معلل ہونے کی صورت میں نیچے قاعدہ لکھیں (90% پر اگلا باب کھلتا ہے)۔
            </p>
          </div>

          {/* Active Bab Picker & Question Stepper Strip */}
          <div className="maktab-card p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE4] dark:border-[#243B35] pb-3">
              <div className="flex items-center gap-2.5 flex-wrap">
                <label htmlFor="exam-bab-select" className="text-xs font-bold text-[#52615B] dark:text-[#B5C4BE]">
                  منتخب باب:
                </label>
                <select
                  id="exam-bab-select"
                  value={bab.id}
                  onChange={(e) => {
                    const idx = ALL_ABWAB_GARDAN.findIndex((b) => b.id === e.target.value);
                    if (idx >= 0) selectBab(e.target.value, idx);
                  }}
                  className="maktab-input px-3 py-1.5 text-sm font-semibold text-[#0B3D2E] dark:text-[#F2D58C]"
                >
                  {ALL_ABWAB_GARDAN.map((b, idx) => {
                    const unlocked = isBabUnlocked(idx);
                    const passed = progress.passedIds.includes(b.id);
                    return (
                      <option key={b.id} value={b.id} disabled={!unlocked}>
                        {b.order}. {b.babName} ({b.maadi}) {passed ? '(مکمل)' : !unlocked ? '(بند ہے)' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Numbered Jump Pills 1..5 (locked to view-only when showing result list) */}
              {!submittedResult && (
                <div className="flex items-center gap-1.5" dir="ltr">
                  {bab.seeghaQuestions.map((q, idx) => {
                    const filledCount = PARSE_FIELDS.filter(
                      (f) => (answers[q.id]?.[f.key] ?? '').trim().length > 0
                    ).length;
                    const active = idx === activeQIndex;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => {
                          stopListening();
                          setActiveQIndex(idx);
                        }}
                        className={`w-9 h-9 rounded-xl text-xs font-bold tabular-nums transition-colors cursor-pointer border ${
                          active
                            ? 'bg-[#0B3D2E] border-[#0B3D2E] text-white'
                            : filledCount > 0
                              ? 'bg-[#E8F2EE] dark:bg-[#193B33] border-[#0B3D2E]/35 dark:border-[#53B898]/45 text-[#0B3D2E] dark:text-[#A9DFCE]'
                              : 'bg-[#FAF6EA] dark:bg-[#0D1A17] border-[#E2DAC6] dark:border-[#243B35] text-[#52615B] dark:text-[#B5C4BE] hover:border-[#C9A227]'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {!submittedResult ? (
              /* Active Question Card (Only 1 Question Shown at a Time — Zero Marks While Solving) */
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-[#9A711D] dark:text-[#E5BC5E]">
                      صیغہ <span className="ltr-frac" dir="ltr">{activeQIndex + 1}/{bab.seeghaQuestions.length}</span>
                    </span>
                    <span className="font-arabic text-3xl sm:text-4xl font-bold text-[#0B3D2E] dark:text-[#F2D58C]">
                      {activeQuestion.word}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakArabic(activeQuestion.word)}
                    className="maktab-btn-secondary px-3.5 py-1.5 text-xs cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>سنیں</span>
                  </button>
                </div>

                {offlineError && (
                  <div className="bg-[#FAF0F0] dark:bg-[#311A1A] border border-[#9A3434]/35 text-[#9A3434] dark:text-[#F3B0B0] rounded-2xl p-3.5 text-sm font-bold leading-[2.2]">
                    {offlineError}
                  </div>
                )}

                {/* Voice dictation language toggle (Urdu / Arabic) */}
                <div className="maktab-inset flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                  <span className="font-bold text-[#0B3D2E] dark:text-[#F2D58C] inline-flex items-center gap-1.5">
                    <Mic className="w-3.5 h-3.5 shrink-0 text-[#9A711D] dark:text-[#E5BC5E]" />
                    <span>بول کر جواب لکھنے کی زبان:</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setVoiceLang('ur-PK')}
                      className={`px-3 py-1 rounded-xl font-bold transition-colors cursor-pointer border ${
                        voiceLang === 'ur-PK'
                          ? 'bg-[#0B3D2E] border-[#0B3D2E] text-white'
                          : 'bg-[#FFFDF8] dark:bg-[#13221F] border-[#E2DAC6] dark:border-[#243B35] text-[#0B3D2E] dark:text-[#F2D58C] hover:border-[#C9A227]'
                      }`}
                    >
                      اردو
                    </button>
                    <button
                      type="button"
                      onClick={() => setVoiceLang('ar-SA')}
                      className={`px-3 py-1 rounded-xl font-bold transition-colors cursor-pointer border ${
                        voiceLang === 'ar-SA'
                          ? 'bg-[#0B3D2E] border-[#0B3D2E] text-white'
                          : 'bg-[#FFFDF8] dark:bg-[#13221F] border-[#E2DAC6] dark:border-[#243B35] text-[#0B3D2E] dark:text-[#F2D58C] hover:border-[#C9A227]'
                      }`}
                    >
                      العربية
                    </button>
                  </div>
                </div>

                {/* All 8 parsing fields (incl. حروف اصلیہ and معلل / غیر معلل) + live Voice Mic button */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {PARSE_FIELDS.map((field) => {
                    const fieldDomId = `${activeQuestion.id}-${field.key}`;
                    const val = answers[activeQuestion.id]?.[field.key] ?? '';
                    const isListening = listeningFieldId === fieldDomId;
                    const vNotice = voiceNotices[fieldDomId];
                    const useManualText = !field.options || Boolean(manualVoiceFields[fieldDomId]);

                    const fieldClass = `flex-1 min-w-0 w-full min-h-[48px] ps-3.5 pe-4 py-2.5 text-base rounded-2xl border focus:outline-none transition-colors ${
                      isListening
                        ? 'bg-[#E8F2EE] dark:bg-[#193B33] border-[#0B3D2E] dark:border-[#C9A227] text-[#16221E] dark:text-[#F0ECE1]'
                        : 'maktab-input'
                    }`;
                    return (
                      <div key={field.key} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor={fieldDomId}
                            className="block text-sm font-bold text-[#0B3D2E] dark:text-[#F2D58C]"
                          >
                            {field.label}:
                          </label>
                          {field.options && manualVoiceFields[fieldDomId] && (
                            <button
                              type="button"
                              onClick={() =>
                                setManualVoiceFields((prev) => ({
                                  ...prev,
                                  [fieldDomId]: false,
                                }))
                              }
                              className="text-xs font-bold text-[#0B3D2E] dark:text-[#E5BC5E] hover:underline cursor-pointer"
                            >
                              فہرست سے منتخب کریں
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="relative flex-1 min-w-0">
                            {!useManualText && field.options ? (
                              <select
                                id={fieldDomId}
                                value={val}
                                onChange={(e) =>
                                  handleFieldChange(activeQuestion.id, field.key, e.target.value)
                                }
                                className={fieldClass}
                              >
                                <option value="">-- منتخب کریں --</option>
                                {field.options.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <input
                                id={fieldDomId}
                                type="text"
                                value={val}
                                placeholder={field.placeholder}
                                onChange={(e) =>
                                  handleFieldChange(activeQuestion.id, field.key, e.target.value)
                                }
                                className={fieldClass}
                              />
                            )}
                          </div>

                          {field.voice && (
                            <button
                              type="button"
                              onClick={() =>
                                handleToggleVoice(activeQuestion.id, field.key, field.options)
                              }
                              aria-label={isListening ? 'سننا بند کریں' : `${field.label} بول کر بتائیں`}
                              title={isListening ? 'سننا بند کریں' : 'بول کر جواب بتائیں'}
                              className={`min-w-[46px] min-h-[46px] rounded-2xl border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                                isListening
                                  ? 'bg-[#9A3434] border-[#9A3434] text-white animate-pulse'
                                  : 'bg-[#FAF6EA] dark:bg-[#0D1A17] border-[#C9A227]/55 text-[#0B3D2E] dark:text-[#F2D58C] hover:bg-[#E8F2EE] dark:hover:bg-[#193B33]'
                              }`}
                            >
                              {isListening ? (
                                <MicOff className="w-5 h-5" />
                              ) : (
                                <Mic className="w-5 h-5" />
                              )}
                            </button>
                          )}
                        </div>

                        {isListening && (
                          <p className="text-xs font-bold text-[#0B3D2E] dark:text-[#A9DFCE] leading-[1.9]">
                            بولیں، سن رہا ہوں ({voiceLang === 'ar-SA' ? 'عربی' : 'اردو'})...
                          </p>
                        )}
                        {!isListening && vNotice && (
                          <p
                            className={`text-xs leading-[1.9] ${
                              vNotice.type === 'err'
                                ? 'text-[#9A3434] dark:text-[#F3B0B0]'
                                : 'text-[#0B3D2E] dark:text-[#A9DFCE]'
                            }`}
                          >
                            {vNotice.text}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Conditional Ta'leel Rule box shown ONLY when student selects «معلل» */}
                {(answers[activeQuestion.id]?.muallalStatus ?? '').trim() === 'معلل' && (() => {
                  const taleelDomId = `${activeQuestion.id}-taleelRule`;
                  const taleelListening = listeningFieldId === taleelDomId;
                  const taleelNotice = voiceNotices[taleelDomId];
                  return (
                    <div className="bg-[#FAF6EA] dark:bg-[#231B0E] border border-[#C9A227]/60 rounded-2xl p-3.5 space-y-2 page-enter">
                      <label
                        htmlFor={taleelDomId}
                        className="block text-sm font-bold text-[#6B4E16] dark:text-[#F2D58C]"
                      >
                        تعلیل / قاعدہ لکھیں (اس صیغہ میں کیا تعلیل ہوئی؟):
                      </label>
                      <div className="flex items-start gap-2">
                        <textarea
                          id={taleelDomId}
                          rows={2}
                          value={taleelNotes[activeQuestion.id] ?? ''}
                          onChange={(e) =>
                            setTaleelNotes((prev) => ({
                              ...prev,
                              [activeQuestion.id]: e.target.value,
                            }))
                          }
                          placeholder="اس صیغہ میں جو تعلیل ہوئی ہے وہ مختصراً یہاں لکھیں یا بولیں..."
                          className="maktab-input flex-1 min-w-0 w-full px-3 py-2 text-sm leading-[1.95]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleVoiceTarget(taleelDomId, undefined, (text) =>
                              setTaleelNotes((prev) => ({
                                ...prev,
                                [activeQuestion.id]: text,
                              }))
                            )
                          }
                          aria-label={taleelListening ? 'سننا بند کریں' : 'تعلیل بول کر لکھیں'}
                          title={taleelListening ? 'سننا بند کریں' : 'بول کر لکھیں'}
                          className={`min-w-[46px] min-h-[46px] rounded-2xl border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                            taleelListening
                              ? 'bg-[#9A3434] border-[#9A3434] text-white animate-pulse'
                              : 'bg-[#FFFDF8] dark:bg-[#13221F] border-[#C9A227]/60 text-[#6B4E16] dark:text-[#F2D58C] hover:bg-[#FAF3DC]'
                          }`}
                        >
                          {taleelListening ? (
                            <MicOff className="w-5 h-5" />
                          ) : (
                            <Mic className="w-5 h-5" />
                          )}
                        </button>
                      </div>
                      {taleelListening && (
                        <p className="text-xs font-bold text-[#6B4E16] dark:text-[#F2D58C] leading-[1.9]">
                          بولیں، سن رہا ہوں ({voiceLang === 'ar-SA' ? 'عربی' : 'اردو'})...
                        </p>
                      )}
                      {!taleelListening && taleelNotice && (
                        <p
                          className={`text-xs leading-[1.9] ${
                            taleelNotice.type === 'err'
                              ? 'text-[#9A3434] dark:text-[#F3B0B0]'
                              : 'text-[#6B4E16] dark:text-[#F2D58C]'
                          }`}
                        >
                          {taleelNotice.text}
                        </p>
                      )}
                    </div>
                  );
                })()}

                {/* Sequential Navigation Footer: Only 'اگلا صیغہ دیکھیں' until the last question, then 'جوابات چیک کریں' */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#EFECE4] dark:border-[#243B35]">
                  <div className="flex items-center gap-2">
                    {activeQIndex > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          stopListening();
                          setActiveQIndex((i) => Math.max(0, i - 1));
                        }}
                        className="maktab-btn-secondary px-3.5 py-2 text-xs cursor-pointer"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                        <span>پچھلا صیغہ</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleResetExam}
                      className="inline-flex items-center gap-1 px-2.5 py-2 text-xs text-[#52615B] dark:text-[#B5C4BE] hover:text-[#0B3D2E] dark:hover:text-[#F2D58C] cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>صاف کریں</span>
                    </button>
                  </div>

                  {activeQIndex < bab.seeghaQuestions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => {
                        stopListening();
                        setActiveQIndex((i) => Math.min(bab.seeghaQuestions.length - 1, i + 1));
                      }}
                      className="maktab-btn-primary px-5 py-2.5 text-xs sm:text-sm cursor-pointer"
                    >
                      <span>اگلا صیغہ دیکھیں</span>
                      <ArrowLeft className="w-4 h-4 shrink-0" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleGradeExam}
                      className="maktab-btn-primary px-5 py-2.5 text-xs sm:text-sm cursor-pointer"
                    >
                      جوابات چیک کریں
                    </button>
                  )}
                </div>
              </div>
            ) : (
              /* Final Checked Result List — Shows every صیغہ (correct vs wrong) and right answers for wrong ones */
              <div className="space-y-4">
                <div
                  className={`rounded-2xl p-4 border flex flex-wrap items-center justify-between gap-3 ${
                    submittedResult.passed
                      ? 'bg-[#E8F2EE] dark:bg-[#132E27] border-[#0B3D2E]/35 text-[#0B3D2E] dark:text-[#A9DFCE]'
                      : 'bg-[#FAF0F0] dark:bg-[#311A1A] border-[#9A3434]/35 text-[#9A3434] dark:text-[#F3B0B0]'
                  }`}
                >
                  <div>
                    <p className="font-bold text-sm sm:text-base">
                      {submittedResult.passed
                        ? `ماشاءاللہ! آپ کامیاب ہو گئے (${submittedResult.percent}%)`
                        : `ابھی 90% مکمل نہیں ہوا (${submittedResult.percent}%)`}
                    </p>
                    <p className="text-sm tabular-nums">
                      درست صیغے:{' '}
                      <strong dir="ltr">
                        {
                          bab.seeghaQuestions.filter((q) =>
                            PARSE_FIELDS.every((f) => submittedResult.details[q.id]?.[f.key]?.matched)
                          ).length
                        }
                        /{bab.seeghaQuestions.length}
                      </strong>{' '}
                      · درست خانے:{' '}
                      <strong dir="ltr">
                        {submittedResult.correctFields}/{submittedResult.totalFields}
                      </strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleResetExam}
                      className="maktab-btn-secondary px-4 py-2 text-xs cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>دوبارہ مشق کریں</span>
                    </button>
                    {submittedResult.passed && nextBab && (
                      <button
                        type="button"
                        onClick={() => selectBab(nextBab.id, babIndex + 1)}
                        className="maktab-btn-primary px-4 py-2 text-xs cursor-pointer"
                      >
                        اگلی گردان ({nextBab.babName}) ←
                      </button>
                    )}
                  </div>
                </div>

                {/* Result List of All صیغے */}
                <div className="space-y-3">
                  {bab.seeghaQuestions.map((q, idx) => {
                    const qDetails = submittedResult.details[q.id] ?? {};
                    const qCorrectCount = PARSE_FIELDS.filter((f) => qDetails[f.key]?.matched).length;
                    const qAllCorrect = qCorrectCount === PARSE_FIELDS.length;
                    const wrongFields = PARSE_FIELDS.filter((f) => !qDetails[f.key]?.matched);
                    const fuzzyFields = PARSE_FIELDS.filter(
                      (f) => qDetails[f.key]?.matched && !qDetails[f.key]?.exact
                    );

                    return (
                      <div
                        key={q.id}
                        className={`rounded-2xl border p-4 space-y-3 ${
                          qAllCorrect
                            ? 'bg-[#E8F2EE]/75 dark:bg-[#132E27]/70 border-[#0B3D2E]/30'
                            : 'bg-[#FAF0F0]/75 dark:bg-[#311A1A]/70 border-[#9A3434]/30'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            {qAllCorrect ? (
                              <CheckCircle2 className="w-5 h-5 text-[#0B3D2E] dark:text-[#6EE7B7] shrink-0" />
                            ) : (
                              <XCircle className="w-5 h-5 text-[#9A3434] dark:text-[#F87171] shrink-0" />
                            )}
                            <span className="text-xs font-bold text-[#52615B] dark:text-[#B5C4BE] tabular-nums">
                              صیغہ {idx + 1}:
                            </span>
                            <span className="font-arabic text-2xl font-bold text-[#0B3D2E] dark:text-[#F2D58C]">
                              {q.word}
                            </span>
                          </div>

                          <span
                            className={`px-2.5 py-1 rounded-xl text-xs font-bold tabular-nums ${
                              qAllCorrect
                                ? 'bg-[#0B3D2E]/15 text-[#0B3D2E] dark:bg-[#193B33] dark:text-[#A9DFCE]'
                                : 'bg-[#9A3434]/15 text-[#9A3434] dark:bg-[#3A1E1E] dark:text-[#F3B0B0]'
                            }`}
                          >
                            {qAllCorrect ? 'درست' : 'غلط'} (<span dir="ltr">{qCorrectCount}/{PARSE_FIELDS.length}</span>)
                          </span>
                        </div>

                        {wrongFields.length > 0 && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[#9A3434]/20">
                            {wrongFields.map((f) => {
                              const userVal = (answers[q.id]?.[f.key] ?? '').trim();
                              const expectedVal = getExpectedFieldValue(q, f.key, bab.root);
                              return (
                                <div
                                  key={f.key}
                                  className="bg-[#FFFDF8] dark:bg-[#13221F] border border-[#9A3434]/25 rounded-xl p-2.5 text-xs space-y-1"
                                >
                                  <p className="font-bold text-[#0B3D2E] dark:text-[#F2D58C]">{f.label}</p>
                                  <p className="text-[#9A3434] dark:text-[#F3B0B0]">
                                    آپ کا جواب: <strong>{userVal || 'خالی چھوڑا گیا'}</strong>
                                  </p>
                                  <p className="text-[#0B3D2E] dark:text-[#A9DFCE]">
                                    درست جواب: <strong>{expectedVal}</strong>
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {fuzzyFields.length > 0 && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                            {fuzzyFields.map((f) => {
                              const expectedVal = getExpectedFieldValue(q, f.key, bab.root);
                              return (
                                <div
                                  key={f.key}
                                  className="bg-[#FAF6EA] dark:bg-[#231B0E] border border-[#C9A227]/45 rounded-xl p-2 text-xs text-[#5C4312] dark:text-[#F2D58C]"
                                >
                                  <strong>{f.label}:</strong> جواب درست ہے — بہتر املا: <strong>{expectedVal}</strong>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
