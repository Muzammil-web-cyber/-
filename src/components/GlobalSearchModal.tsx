import { useMemo, useState } from 'react';
import { BookOpen, Compass, Layers, Repeat2, Search, X } from 'lucide-react';
import { ALL_CHAPTERS } from '../data/curriculum';
import { ALL_TAYSEER_VERBS } from '../data/tayseerAbwab';
import { ALL_SARFI_QAWANIN } from '../data/sarfiQawanin';
import type { AppView } from '../types/sarf';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (view: AppView) => void;
  onOpenChapter: (chapterId: string) => void;
  onOpenGardanVerb: (verbId: string) => void;
}

interface SearchHit {
  id: string;
  type: 'folder' | 'gardan' | 'lesson' | 'rule';
  title: string;
  subtitle: string;
  action: () => void;
}

export function GlobalSearchModal({
  open,
  onClose,
  onNavigate,
  onOpenChapter,
  onOpenGardanVerb,
}: GlobalSearchModalProps) {
  const [query, setQuery] = useState('');

  const allItems = useMemo<SearchHit[]>(() => {
    const folders: SearchHit[] = [
      { id: 'f-guide', type: 'folder', title: 'استعمال کا طریقہ', subtitle: 'فولڈر', action: () => onNavigate('guide') },
      { id: 'f-levels', type: 'folder', title: '۵ درجات', subtitle: 'اسباق و امتحانات', action: () => onNavigate('levels') },
      { id: 'f-gardans', type: 'folder', title: 'گردانیں', subtitle: 'تيسير أبواب الصرف', action: () => onNavigate('gardans') },
      { id: 'f-ijra', type: 'folder', title: 'اجراء', subtitle: 'صیغہ پہچان مشق', action: () => onNavigate('ijra') },
      { id: 'f-quiz', type: 'folder', title: 'Quiz', subtitle: 'سوالات و Coins', action: () => onNavigate('quiz') },
      { id: 'f-books', type: 'folder', title: 'کتبِ صرف', subtitle: 'PDF کتب', action: () => onNavigate('books') },
      { id: 'f-mistakes', type: 'folder', title: 'غلطیوں کی بیاض', subtitle: 'دہرائی', action: () => onNavigate('mistakes') },
      { id: 'f-standings', type: 'folder', title: 'Leaderboard', subtitle: 'ہفتہ وار نمایاں طالب علم', action: () => onNavigate('standings') },
      { id: 'f-cert', type: 'folder', title: 'Certificate', subtitle: 'سرکاری سند', action: () => onNavigate('certificate') },
    ];

    const verbs: SearchHit[] = ALL_TAYSEER_VERBS.map((v) => ({
      id: `v-${v.id}`,
      type: 'gardan',
      title: `${v.babName} — ${v.verbTitle}`,
      subtitle: `${v.categoryTitle} · ${v.meaning}`,
      action: () => onOpenGardanVerb(v.id),
    }));

    const lessons: SearchHit[] = ALL_CHAPTERS.map((c) => ({
      id: `c-${c.id}`,
      type: 'lesson',
      title: c.title,
      subtitle: c.stageTitle,
      action: () => onOpenChapter(c.id),
    }));

    const rules: SearchHit[] = ALL_SARFI_QAWANIN.slice(0, 81).map((r) => ({
      id: `r-${r.id}`,
      type: 'rule',
      title: `قانون ${r.id}: ${r.example}`,
      subtitle: r.ruleText.slice(0, 60),
      action: () => onNavigate('levels'),
    }));

    return [...folders, ...verbs, ...lessons, ...rules];
  }, [onNavigate, onOpenChapter, onOpenGardanVerb]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 12);
    return allItems
      .filter(
        (it) =>
          it.title.toLowerCase().includes(q) || it.subtitle.toLowerCase().includes(q)
      )
      .slice(0, 24);
  }, [query, allItems]);

  if (!open) return null;

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-[2px] flex items-start justify-center pt-12 sm:pt-20 px-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#2B4840] rounded-2xl shadow-2xl overflow-hidden page-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-3 border-b border-[#EFECE4] dark:border-[#243B35] flex items-center gap-2">
          <Search className="w-4 h-4 text-[#0F3D34] dark:text-[#E5BC5E] shrink-0" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search lessons, abwab, verbs, rules, or folders..."
            dir="ltr"
            className="flex-1 bg-transparent font-ui text-xs sm:text-sm text-[#1A211F] dark:text-[#F0ECE1] focus:outline-none py-1 text-start"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="بند کریں"
            className="p-1.5 rounded-lg text-[#525E59] hover:text-[#1A211F] dark:text-[#A8B6B0] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto divide-y divide-[#EFECE4] dark:divide-[#20332F]">
          {results.length === 0 ? (
            <p className="p-6 text-center text-xs sm:text-sm text-[#525E59] dark:text-[#A8B6B0]">
              کوئی نتیجہ نہیں ملا۔
            </p>
          ) : (
            results.map((hit) => (
              <button
                key={hit.id}
                type="button"
                onClick={() => {
                  hit.action();
                  setQuery('');
                  onClose();
                }}
                className="w-full px-4 py-2.5 text-start flex items-center gap-3 hover:bg-[#E7F0ED]/60 dark:hover:bg-[#19332D] transition-colors cursor-pointer"
              >
                <span className="w-8 h-8 rounded-lg bg-[#E7F0ED] dark:bg-[#193B33] text-[#0F3D34] dark:text-[#E5BC5E] flex items-center justify-center shrink-0">
                  {hit.type === 'gardan' ? (
                    <Repeat2 className="w-4 h-4" />
                  ) : hit.type === 'lesson' ? (
                    <BookOpen className="w-4 h-4" />
                  ) : hit.type === 'rule' ? (
                    <Layers className="w-4 h-4" />
                  ) : (
                    <Compass className="w-4 h-4" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-[#1A211F] dark:text-[#F0ECE1] leading-[1.8]">
                    {hit.title}
                  </p>
                  <p className="text-[10.5px] text-[#525E59] dark:text-[#A8B6B0] leading-[1.6]">
                    {hit.subtitle}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
