import { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, GitBranch, Search, Volume2 } from 'lucide-react';
import { speakArabic } from '../lib/speech';
import type { AppView, UIStrings } from '../types/sarf';
import type { AppLanguage } from '../lib/i18n';

interface RootTreeExplorerViewProps {
  lang: AppLanguage;
  t: UIStrings;
  onNavigate: (view: AppView) => void;
}

interface RootEntry {
  root: string;
  lemma: string;
  meaning: string;
  bab: string;
  derivatives: {
    title: string;
    arabic: string;
    wazn: string;
    definition: string;
  }[];
}

const SAMPLE_ROOTS: RootEntry[] = [
  {
    root: 'ن ص ر',
    lemma: 'نَصَرَ - يَنْصُرُ',
    meaning: 'مدد کرنا (To help, assist)',
    bab: 'باب نصر ينصر (فتح وضم)',
    derivatives: [
      { title: 'اسم فاعل', arabic: 'نَاصِرٌ', wazn: 'فَاعِلٌ', definition: 'مدد کرنے والا (Helper)' },
      { title: 'اسم مفعول', arabic: 'مَنْصُورٌ', wazn: 'مَفْعُولٌ', definition: 'جس کی مدد کی گئی (Helped)' },
      { title: 'اسم آلہ', arabic: 'مِنْصَرَةٌ', wazn: 'مِفْعَلَةٌ', definition: 'مدد کرنے کا آلہ' },
      { title: 'اسم ظرف', arabic: 'مَنْصَرٌ', wazn: 'مَفْعَلٌ', definition: 'مدد کرنے کی جگہ یا وقت' },
      { title: 'مبالغہ', arabic: 'نَصَّارٌ', wazn: 'فَعَّالٌ', definition: 'بہت زیادہ مدد کرنے والا' },
    ],
  },
  {
    root: 'ع ل م',
    lemma: 'عَلِمَ - يَعْلَمُ',
    meaning: 'جاننا، علم حاصل کرنا (To know)',
    bab: 'باب علم يعلم (كسر وفتح)',
    derivatives: [
      { title: 'اسم فاعل', arabic: 'عَالِمٌ', wazn: 'فَاعِلٌ', definition: 'جاننے والا، عالم (Scholar)' },
      { title: 'اسم مفعول', arabic: 'مَعْلُومٌ', wazn: 'مَفْعُولٌ', definition: 'معلوم شدہ بات (Known)' },
      { title: 'صفت مشبہ', arabic: 'عَلِيمٌ', wazn: 'فَعِيلٌ', definition: 'بہت جاننے والا (All-Knowing)' },
      { title: 'اسم ظرف', arabic: 'مَعْلَمٌ', wazn: 'مَفْعَلٌ', definition: 'تعلیم گاہ یا علامت (Landmark)' },
    ],
  },
  {
    root: 'ك ت ب',
    lemma: 'كَتَبَ - يَكْتُبُ',
    meaning: 'لکھنا (To write)',
    bab: 'باب نصر ينصر',
    derivatives: [
      { title: 'اسم فاعل', arabic: 'كَاتِبٌ', wazn: 'فَاعِلٌ', definition: 'لکھنے والا (Writer)' },
      { title: 'اسم مفعول', arabic: 'مَكْتُوبٌ', wazn: 'مَفْعُولٌ', definition: 'لکھا ہوا (Written)' },
      { title: 'اسم آلہ', arabic: 'مِكْتَبَةٌ', wazn: 'مِفْعَلَةٌ', definition: 'لکھنے کی جگہ، لائبریری' },
      { title: 'اسم ظرف', arabic: 'مَكْتَبٌ', wazn: 'مَفْعَلٌ', definition: 'دفتر، میز (Desk/Office)' },
    ],
  },
  {
    root: 'ف ت ح',
    lemma: 'فَتَحَ - يَفْتَحُ',
    meaning: 'کھولنا، فتح کرنا (To open/conquer)',
    bab: 'باب فتح يفتح',
    derivatives: [
      { title: 'اسم فاعل', arabic: 'فَاتِحٌ', wazn: 'فَاعِلٌ', definition: 'فتح کرنے والا (Conqueror)' },
      { title: 'اسم مفعول', arabic: 'مَفْتُوحٌ', wazn: 'مَفْعُولٌ', definition: 'کھلا ہوا (Opened)' },
      { title: 'اسم آلہ', arabic: 'مِفْتَاحٌ', wazn: 'مِفْعَالٌ', definition: 'چابی (Key)' },
      { title: 'اسم ظرف', arabic: 'مَفْتَحٌ', wazn: 'مَفْعَلٌ', definition: 'کھلنے کی جگہ' },
    ],
  },
];

export function RootTreeExplorerView({ lang, t, onNavigate }: RootTreeExplorerViewProps) {
  const [query, setQuery] = useState('');
  const [selectedRoot, setSelectedRoot] = useState<RootEntry>(SAMPLE_ROOTS[0]);

  const BackIcon = t.dir === 'rtl' ? ArrowRight : ArrowLeft;

  const filtered = SAMPLE_ROOTS.filter(
    (r) =>
      r.root.includes(query) ||
      r.lemma.toLowerCase().includes(query.toLowerCase()) ||
      r.meaning.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div dir={t.dir} className="max-w-4xl mx-auto px-3 sm:px-6 py-6 sm:py-10 pb-20 space-y-6 page-enter">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="touch-btn inline-flex items-center gap-2 px-2 text-sm font-bold text-[#0B3D2E] dark:text-[#A9DFCE] hover:underline cursor-pointer"
        >
          <BackIcon className="w-4 h-4 shrink-0" />
          <span>{t.backHome}</span>
        </button>
      </div>

      <div className="maktab-hero p-6 sm:p-8 space-y-2 text-center">
        <div className="w-14 h-14 rounded-full gold-seal-3d flex items-center justify-center text-[#0B2822] mx-auto shadow-md">
          <GitBranch className="w-7 h-7" />
        </div>
        <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-white">
          {lang === 'ur' ? 'شجرۂ مادہ اور اشتقاقاتی ایکسپلورر' : 'Root Word Tree & Derivative Explorer'}
        </h1>
        <p className="text-xs sm:text-sm text-[#EAF2EE] max-w-lg mx-auto leading-[2.1]">
          {lang === 'ur'
            ? 'عربی الفاظ کے تین حرفی و چہار حرفی مادہ (Roots) سے اسمِ فاعل، اسمِ مفعول، اسمِ آلہ اور تمام مشتقات کا شجرہ مشاہدہ کریں۔'
            : 'Explore derivational branches of Arabic root words including participles, instruments, and nouns.'}
        </p>
      </div>

      {/* Root Search & Quick Pills */}
      <div className="maktab-card p-4 sm:p-5 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#52615B] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={lang === 'ur' ? 'مادہ تلاش کریں (مثلاً: ن ص ر، ع ل م)...' : 'Search root...'}
            className="maktab-input w-full h-10 pr-9 pl-3 text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          {filtered.map((item) => (
            <button
              key={item.root}
              type="button"
              onClick={() => setSelectedRoot(item)}
              className={`touch-btn px-4 py-2 rounded-2xl border text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                selectedRoot.root === item.root
                  ? 'bg-[#0B3D2E] text-white border-[#0B3D2E]'
                  : 'bg-[#FFFDF8] dark:bg-[#14221F] text-[#16221E] dark:text-[#F0ECE1] border-[#E2DAC6] dark:border-[#243B35] hover:border-[#C9A227]'
              }`}
            >
              <span dir="ltr" className="font-arabic text-base ml-2">{item.root}</span>
              <span>{item.meaning.split(' ')[0]}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Selected Root Derivative Tree Display */}
      <div className="maktab-card p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E2DAC6] dark:border-[#243B35]">
          <div className="space-y-1">
            <span className="text-xs font-bold text-[#C9A227]">{selectedRoot.bab}</span>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#0B3D2E] dark:text-[#F2D58C]">
              مادہ: <span dir="ltr" className="font-arabic text-3xl">{selectedRoot.root}</span>
            </h2>
            <p className="text-xs sm:text-sm text-[#52615B] dark:text-[#C5D1CC]">
              {selectedRoot.lemma} · {selectedRoot.meaning}
            </p>
          </div>
          <button
            type="button"
            onClick={() => speakArabic(selectedRoot.lemma.split(' ')[0])}
            className="maktab-btn-secondary p-3 rounded-2xl cursor-pointer"
            title="مادہ سنیں"
          >
            <Volume2 className="w-5 h-5 text-[#0B3D2E] dark:text-[#F2D58C]" />
          </button>
        </div>

        <div className="space-y-3">
          <h3 className="font-editorial text-lg font-bold text-[#16221E] dark:text-[#F0ECE1] flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#C9A227]" />
            <span>مشتقات اور شاخیں (Derivatives & Branches)</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {selectedRoot.derivatives.map((d, idx) => (
              <div
                key={idx}
                className="maktab-inset p-4 space-y-2 border border-[#E2DAC6] dark:border-[#243B35] rounded-2xl"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-lg bg-[#E8F2EE] dark:bg-[#193B33] text-[#0B3D2E] dark:text-[#A9DFCE] text-xs font-bold">
                    {d.title} ({d.wazn})
                  </span>
                  <button
                    type="button"
                    onClick={() => speakArabic(d.arabic)}
                    className="p-1 text-[#0B3D2E] dark:text-[#A9DFCE] hover:opacity-80 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
                <p dir="rtl" className="font-arabic text-2xl font-bold text-[#0B3D2E] dark:text-[#F2D58C]">
                  {d.arabic}
                </p>
                <p className="text-xs sm:text-sm text-[#52615B] dark:text-[#C5D1CC]">
                  {d.definition}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
