import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  FolderOpen,
  Search,
  Volume2,
  X,
} from 'lucide-react';
import { ALL_TAYSEER_VERBS, TAYSEER_CATEGORIES } from '../data/tayseerAbwab';
import {
  buildTayseerTables,
  type TayseerCategoryId,
  type TayseerForm,
  type TayseerTable,
  type TayseerVerbSpec,
} from '../lib/tayseerEngine';
import { toUrduDigits } from '../lib/numerals';
import { speakArabic } from '../lib/speech';
import { VoiceRecorderField, type VoiceRecordingPayload } from './VoiceRecorderField';

interface TayseerGardanViewProps {
  initialVerbId?: string;
  onOpenIjra?: () => void;
}

type GroupFilter = 'all' | 'maadi' | 'mudari' | 'amr_nahi' | 'mushtaq';

const GROUP_TABS: { id: GroupFilter; label: string }[] = [
  { id: 'all', label: 'تمام گردانیں' },
  { id: 'maadi', label: 'ماضی' },
  { id: 'mudari', label: 'مضارع' },
  { id: 'amr_nahi', label: 'امر و نہی' },
  { id: 'mushtaq', label: 'اسماء مشتقہ' },
];

export function TayseerGardanView({
  initialVerbId,
  onOpenIjra,
}: TayseerGardanViewProps) {
  const [selectedVerbId, setSelectedVerbId] = useState<string | null>(
    initialVerbId ?? null
  );

  useEffect(() => {
    setSelectedVerbId(initialVerbId ?? null);
  }, [initialVerbId]);
  const [categoryFilter, setCategoryFilter] = useState<TayseerCategoryId | 'all' | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<GroupFilter>('all');
  const [recordingPayload, setRecordingPayload] = useState<VoiceRecordingPayload | null>(null);
  const [activeSeegha, setActiveSeegha] = useState<{
    tableTitle: string;
    form: TayseerForm;
  } | null>(null);

  const selectedVerb: TayseerVerbSpec | null = useMemo(() => {
    if (!selectedVerbId) return null;
    return ALL_TAYSEER_VERBS.find((v) => v.id === selectedVerbId) ?? null;
  }, [selectedVerbId]);

  const filteredVerbs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_TAYSEER_VERBS.filter((v) => {
      if (!q && categoryFilter && categoryFilter !== 'all' && v.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        v.babName.toLowerCase().includes(q) ||
        v.verbTitle.toLowerCase().includes(q) ||
        v.root.toLowerCase().includes(q) ||
        v.wazn.toLowerCase().includes(q) ||
        v.meaning.toLowerCase().includes(q) ||
        v.categoryTitle.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, searchQuery]);

  const showFolderHub = !searchQuery.trim() && categoryFilter === null;

  const tables: TayseerTable[] = useMemo(() => {
    if (!selectedVerb) return [];
    const all = buildTayseerTables(selectedVerb);
    if (groupFilter === 'all') return all;
    return all.filter((tb) => tb.group === groupFilter);
  }, [selectedVerb, groupFilter]);

  const handleTapSeegha = (tableTitle: string, form: TayseerForm) => {
    setActiveSeegha({ tableTitle, form });
    // Only play pronunciation from fully voweled Arabic
    if (form.arabic && /[\u064B-\u0652]/.test(form.arabic)) {
      speakArabic(form.arabic);
    }
  };

  // ——— Dedicated Bab Page ———
  if (selectedVerb) {
    return (
      <div
        dir="rtl"
        className="max-w-5xl mx-auto px-2.5 sm:px-5 py-4 sm:py-6 pb-16 space-y-4 page-enter"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedVerbId(null);
              setGroupFilter('all');
              setActiveSeegha(null);
            }}
            className="maktab-btn-secondary touch-btn px-3.5 py-2 text-xs cursor-pointer"
          >
            <ArrowRight className="w-4 h-4 shrink-0" />
            <span>تمام ابواب پر واپس</span>
          </button>

          {onOpenIjra && (
            <button
              type="button"
              onClick={onOpenIjra}
              className="touch-btn px-3.5 py-2 rounded-2xl bg-[#E8F2EE] dark:bg-[#193B33] border border-[#0B3D2E]/20 dark:border-[#C9A227]/35 text-[#0B3D2E] dark:text-[#A9DFCE] text-xs font-bold cursor-pointer"
            >
              اجراء کی مشق کھولیں
            </button>
          )}
        </div>

        {/* Bab Header Card */}
        <section className="maktab-card-gold p-4 sm:p-5 space-y-2.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-1">
              <span className="text-[11px] font-bold text-[#9A711D] dark:text-[#E5BC5E]">
                {selectedVerb.categoryTitle} · مادہ: {selectedVerb.root}
              </span>
              <h1 className="font-editorial text-[19px] sm:text-[23px] font-bold text-[#0B3D2E] dark:text-[#F2D58C] py-0">
                {selectedVerb.babName}
              </h1>
            </div>
            <div className="text-end bg-[#FAF6EA] dark:bg-[#0E1A17] border border-[#E2DAC6] dark:border-[#243B35] rounded-2xl px-3.5 py-2">
              <p lang="ar" className="font-arabic text-[18px] sm:text-[21px] font-bold text-[#0B3D2E] dark:text-[#F2D58C] leading-[1.7]">
                {selectedVerb.verbTitle}
              </p>
              <p lang="ar" className="font-arabic text-[13px] text-[#52615B] dark:text-[#B5C4BE] leading-[1.5]">
                وزن: {selectedVerb.wazn}
              </p>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-[#2A3330] dark:text-[#DCE3E0] leading-[2]">
            <strong className="text-[#0B3D2E] dark:text-[#A9DFCE]">معنی:</strong>{' '}
            {selectedVerb.meaning} &nbsp;|&nbsp;{' '}
            <strong className="text-[#0B3D2E] dark:text-[#A9DFCE]">مصدر:</strong>{' '}
            <span lang="ar" className="font-arabic text-[16px] font-bold">
              {selectedVerb.masdar}
            </span>
          </p>

          <p className="text-xs text-[#52615B] dark:text-[#B5C4BE] leading-[2] pt-1 border-t border-[#E2DAC6] dark:border-[#243B35]">
            <strong className="text-[#9A711D] dark:text-[#E5BC5E]">خاصیت:</strong>{' '}
            {selectedVerb.khasiyatUr}
          </p>
        </section>

        {/* Voice Recitation Recording & AI Feedback for this Gardan */}
        <div className="maktab-card p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-editorial text-base sm:text-lg font-bold text-[#0B3D2E] dark:text-[#F2D58C]">
                🎙️ صوتی گردان ریکارڈنگ اور AI کوچنگ
              </h2>
              <p className="text-xs text-[#52615B] dark:text-[#B5C4BE]">
                اس باب کی گردان بلند آواز سے پڑھ کر ریکارڈ کریں اور فوری AI تلفظ و مخرج کا تجزیہ حاصل کریں۔
              </p>
            </div>
          </div>
          <VoiceRecorderField
            value={recordingPayload}
            onChange={setRecordingPayload}
          />
        </div>

        {/* Tense Group Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {GROUP_TABS.map((gt) => (
            <button
              key={gt.id}
              type="button"
              onClick={() => setGroupFilter(gt.id)}
              className={`touch-btn px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                groupFilter === gt.id
                  ? 'bg-[#0B3D2E] text-white border-[#0B3D2E]'
                  : 'bg-[#FFFDF8] dark:bg-[#13221F] text-[#52615B] dark:text-[#B5C4BE] border-[#E2DAC6] dark:border-[#243B35] hover:border-[#C9A227]'
              }`}
            >
              {gt.label}
            </button>
          ))}
        </div>

        {/* Selected Seegha Meaning & Audio Strip */}
        {activeSeegha && (
          <div className="sticky top-[56px] z-30 bg-[#0B3D2E] text-white border border-[#C9A227]/65 rounded-2xl px-3.5 py-2.5 shadow-lg flex items-center justify-between gap-3">
            <div className="min-w-0 flex flex-wrap items-center gap-x-3 gap-y-0.5">
              <span
                lang="ar"
                className="font-arabic text-[19px] font-bold text-[#F8E2A6] leading-[1.6]"
              >
                {activeSeegha.form.arabic}
              </span>
              <span className="text-xs font-bold text-[#E7F0ED]">
                {activeSeegha.form.label}
              </span>
              {activeSeegha.form.meaningHint && (
                <span className="text-[11px] text-[#CFE0D8]">
                  ({activeSeegha.form.meaningHint})
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => speakArabic(activeSeegha.form.arabic)}
                aria-label="سنیں"
                className="w-8 h-8 rounded-lg bg-[#D4AF5A] text-[#0F3D34] flex items-center justify-center cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setActiveSeegha(null)}
                aria-label="بند کریں"
                className="w-8 h-8 rounded-lg bg-white/10 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* All Verified Tables in تيسير أبواب الصرف Order */}
        <div className="space-y-4">
          {tables.map((tb) => (
            <div
              key={tb.id}
              className="maktab-card overflow-hidden"
            >
              <div className="px-3.5 py-2.5 bg-[#E8F2EE]/80 dark:bg-[#162E28] border-b border-[#D2DFDA] dark:border-[#243B35] flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-editorial text-[15px] sm:text-[17px] font-bold text-[#0B3D2E] dark:text-[#F2D58C] py-0">
                  {tb.number}. {tb.title}
                </h2>
                {tb.forms.length > 0 && (
                  <span className="text-[10.5px] font-bold text-[#525E59] dark:text-[#B5C4BE]">
                    {toUrduDigits(tb.forms.length)} صیغے — ٹیپ کر کے آواز سنیں
                  </span>
                )}
              </div>

              {tb.note && (
                <p className="px-3.5 py-2 bg-[#FAF8F2] dark:bg-[#101D1A] border-b border-[#E6E0D3] dark:border-[#243B35] text-[11px] sm:text-xs text-[#7A5917] dark:text-[#E5BC5E] leading-[1.9]">
                  {tb.note}
                </p>
              )}

              {tb.forms.length > 0 && (
                <div className="scroll-table-wrap">
                  <table className="w-full min-w-[420px] text-right">
                    <thead>
                      <tr className="border-b border-[#EFECE4] dark:border-[#243B35] text-[11px] text-[#525E59] dark:text-[#A9B8B2] bg-[#FCFBF7] dark:bg-[#0D1816]">
                        <th className="py-1.5 px-3 font-bold w-10">#</th>
                        <th className="py-1.5 px-3 font-bold">عربی صیغہ</th>
                        <th className="py-1.5 px-3 font-bold">نام صیغہ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFECE4] dark:divide-[#20332F]">
                      {tb.forms.map((form, idx) => (
                        <tr
                          key={`${tb.id}-${idx}`}
                          onClick={() => handleTapSeegha(tb.title, form)}
                          className="hover:bg-[#E7F0ED]/50 dark:hover:bg-[#1A332D] transition-colors cursor-pointer"
                        >
                          <td className="py-1.5 px-3 text-[11px] text-[#525E59] dark:text-[#A9B8B2] font-bold">
                            {toUrduDigits(idx + 1)}
                          </td>
                          <td
                            lang="ar"
                            className="py-1.5 px-3 font-arabic text-[18px] sm:text-[21px] font-bold text-[#0F3D34] dark:text-[#F2D58C] leading-[1.85]"
                          >
                            {form.arabic}
                          </td>
                          <td className="py-1.5 px-3 text-[11.5px] sm:text-xs text-[#2A3330] dark:text-[#DCE3E0] leading-[1.9]">
                            {form.label}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ——— Main Abwab Directory Page ———
  return (
    <div
      dir="rtl"
      className="max-w-5xl mx-auto px-2.5 sm:px-5 py-4 sm:py-6 pb-16 space-y-4 page-enter"
    >
      <div className="maktab-card-gold p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-editorial text-[19px] sm:text-[23px] font-bold text-[#0B3D2E] dark:text-[#F2D58C] py-0">
              گردانیں (تيسير أبواب الصرف)
            </h1>
            <p className="text-xs text-[#52615B] dark:text-[#B5C4BE] leading-[1.9]">
              ثلاثی مجرد، مزید فیہ، رباعی، ملحق برباعی اور غیر صحیح ابواب کی مکمل مستند 37 گردانیں بمع مکمل اعراب۔
            </p>
          </div>
          {onOpenIjra && (
            <button
              type="button"
              onClick={onOpenIjra}
              className="maktab-btn-primary touch-btn px-4 py-2 text-xs cursor-pointer shrink-0"
            >
              اجراء والے فولڈر پر جائیں
            </button>
          )}
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#6B7672] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="باب، فعل، مادہ یا معنی تلاش کریں (مثلاً: نصر، اکرم، قال، اجوف)..."
            className="maktab-input w-full h-10 pr-9 pl-3 text-xs sm:text-sm"
          />
        </div>

        {/* Category Folder Filter Bar */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter(null)}
            className={`px-3 py-1 rounded-xl text-[11px] font-bold border cursor-pointer transition-colors ${
              categoryFilter === null
                ? 'bg-[#0B3D2E] text-white border-[#0B3D2E]'
                : 'bg-[#FFFDF8] dark:bg-[#101D1A] text-[#52615B] dark:text-[#B5C4BE] border-[#E2DAC6] dark:border-[#243B35] hover:border-[#C9A227]'
            }`}
          >
            فولڈرز ({toUrduDigits(TAYSEER_CATEGORIES.length)})
          </button>
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-3 py-1 rounded-xl text-[11px] font-bold border cursor-pointer transition-colors ${
              categoryFilter === 'all'
                ? 'bg-[#0B3D2E] text-white border-[#0B3D2E]'
                : 'bg-[#FFFDF8] dark:bg-[#101D1A] text-[#52615B] dark:text-[#B5C4BE] border-[#E2DAC6] dark:border-[#243B35] hover:border-[#C9A227]'
            }`}
          >
            تمام گردانیں ({toUrduDigits(ALL_TAYSEER_VERBS.length)})
          </button>
          {TAYSEER_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-3 py-1 rounded-xl text-[11px] font-bold border cursor-pointer transition-colors ${
                categoryFilter === cat.id
                  ? 'bg-[#0B3D2E] text-white border-[#0B3D2E]'
                  : 'bg-[#FFFDF8] dark:bg-[#101D1A] text-[#52615B] dark:text-[#B5C4BE] border-[#E2DAC6] dark:border-[#243B35] hover:border-[#C9A227]'
              }`}
            >
              {cat.title}
            </button>
          ))}
        </div>
      </div>

      {/* Folder Hub View: Organized by category (ثلاثی مجرد contains نصر، ضرب، سمع، فتح، کرم، حسب) */}
      {showFolderHub ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {TAYSEER_CATEGORIES.map((cat) => {
            const catVerbs = ALL_TAYSEER_VERBS.filter((v) => v.category === cat.id);
            const previewNames = catVerbs
              .slice(0, 4)
              .map((v) => v.verbTitle.split(' ')[0])
              .join('، ');
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className="maktab-card-interactive p-4 sm:p-5 text-start flex flex-col justify-between gap-3 hover:-translate-y-0.5 cursor-pointer group overflow-visible"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <span className="text-[11px] font-bold text-[#9A711D] dark:text-[#E5BC5E]">
                      {toUrduDigits(catVerbs.length)} گردانیں
                    </span>
                    <h2 className="font-editorial text-[16px] sm:text-[18px] font-bold text-[#0B3D2E] dark:text-[#F2D58C] py-0.5 leading-[2.15] overflow-visible">
                      {cat.title.replace(/\s*\([^)]*\)/, '')}
                    </h2>
                  </div>
                  <span className="w-10 h-10 rounded-2xl bg-[#E8F2EE] dark:bg-[#193B33] text-[#0B3D2E] dark:text-[#A9DFCE] flex items-center justify-center shrink-0">
                    <FolderOpen className="w-5 h-5" />
                  </span>
                </div>
                <p
                  lang="ar"
                  className="font-arabic text-[15px] sm:text-[16px] text-[#343E3B] dark:text-[#C5D1CC] leading-[2] pt-2 border-t border-[#EFECE4] dark:border-[#20332F]"
                >
                  {previewNames}
                  {catVerbs.length > 4 ? ' ...' : ''}
                </p>
              </button>
            );
          })}
        </div>
      ) : filteredVerbs.length === 0 ? (
        <div className="maktab-card p-8 text-center text-xs sm:text-sm text-[#52615B] dark:text-[#B5C4BE]">
          کوئی باب یا فعل نہیں ملا۔ دوسرا لفظ آزمائیں۔
        </div>
      ) : (
        <div className="space-y-3">
          {categoryFilter && categoryFilter !== 'all' && !searchQuery.trim() && (
            <div className="flex items-center justify-between gap-2 px-1">
              <button
                type="button"
                onClick={() => setCategoryFilter(null)}
                className="maktab-btn-secondary touch-btn px-3 py-1.5 text-xs cursor-pointer"
              >
                <ArrowRight className="w-4 h-4 shrink-0" />
                <span>تمام فولڈرز پر واپس</span>
              </button>
              <span className="text-xs font-bold text-[#52615B] dark:text-[#B5C4BE]">
                {TAYSEER_CATEGORIES.find((c) => c.id === categoryFilter)?.title}
              </span>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
            {filteredVerbs.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setSelectedVerbId(v.id)}
                className="maktab-card-interactive p-3.5 text-start flex flex-col justify-between gap-2 hover:-translate-y-0.5 cursor-pointer group overflow-visible"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[10.5px] font-bold text-[#9A711D] dark:text-[#E5BC5E]">
                      {v.categoryTitle}
                    </span>
                    <h3 className="font-editorial text-[14.5px] sm:text-[16px] font-bold text-[#16221E] dark:text-[#F0ECE1] group-hover:text-[#0B3D2E] dark:group-hover:text-[#F2D58C] py-0.5 leading-[2.1] overflow-visible">
                      {v.babName}
                    </h3>
                  </div>
                  <span className="w-8 h-8 rounded-xl bg-[#E8F2EE] dark:bg-[#193B33] text-[#0B3D2E] dark:text-[#A9DFCE] flex items-center justify-center shrink-0">
                    <BookOpen className="w-4 h-4" />
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EFECE4] dark:border-[#20332F]">
                  <span
                    lang="ar"
                    className="font-arabic text-[16px] sm:text-[18px] font-bold text-[#0F3D34] dark:text-[#F2D58C] leading-[1.8]"
                  >
                    {v.verbTitle}
                  </span>
                  <span className="text-[11px] font-bold text-[#525E59] dark:text-[#B5C4BE]">
                    {v.meaning}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
