import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Volume2,
  XCircle,
} from 'lucide-react';
import { ALL_TAYSEER_VERBS } from '../data/tayseerAbwab';
import { buildTayseerTables, type TayseerTable } from '../lib/tayseerEngine';
import { speakArabic, speakUrdu } from '../lib/speech';
import type { LevelLesson, LevelTable } from '../types/levels';

interface LevelLessonViewProps {
  lesson: LevelLesson;
  totalLessonsInLevel: number;
  isCompleted: boolean;
  hasPrev: boolean;
  hasNext: boolean;
  onBack: () => void;
  onPrev: () => void;
  onNext: () => void;
  onComplete: () => void;
  onOpenExam: () => void;
}

function renderStandardTable(table: LevelTable, keyPrefix: string) {
  return (
    <div key={keyPrefix} className="space-y-2">
      {table.title && (
        <h4 className="font-bold text-sm sm:text-base text-[#0F3D34] dark:text-[#F2D58C]">
          {table.title}
        </h4>
      )}
      <div className="scroll-table-wrap border border-[#DED9CC] dark:border-[#243B35] rounded-xl overflow-hidden bg-white dark:bg-[#101C19]">
        <table className="w-full text-sm border-collapse min-w-[460px]">
          <thead>
            <tr className="bg-[#EFECE4] dark:bg-[#19302A] border-b border-[#DED9CC] dark:border-[#243B35]">
              {table.headers.map((h, i) => (
                <th
                  key={i}
                  className="py-2.5 px-3 text-right font-bold text-xs sm:text-sm text-[#1A211F] dark:text-[#F0ECE1]"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFECE4] dark:divide-[#1E332E]">
            {table.rows.map((row, rIdx) => (
              <tr key={rIdx}>
                {row.map((cell, cIdx) => (
                  <td
                    key={cIdx}
                    className={`py-2.5 px-3 ${
                      /[\u064B-\u0652]/.test(cell)
                        ? 'font-arabic text-lg sm:text-xl text-[#0F3D34] dark:text-[#F2D58C]'
                        : 'text-xs sm:text-sm text-[#1A211F] dark:text-[#E6EFEA]'
                    }`}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TayseerVerbCard({ verbId, compact = false }: { verbId: string; compact?: boolean }) {
  const spec = useMemo(() => ALL_TAYSEER_VERBS.find((v) => v.id === verbId), [verbId]);
  const tables = useMemo<TayseerTable[]>(() => (spec ? buildTayseerTables(spec) : []), [spec]);
  const [tableIdx, setTableIdx] = useState(0);

  useEffect(() => {
    setTableIdx(0);
  }, [verbId]);

  if (!spec || tables.length === 0) return null;
  const visibleTables = compact ? tables.slice(0, 4) : tables;
  const activeTable = visibleTables[tableIdx] ?? visibleTables[0];

  return (
    <div className="bg-[#FAF9F5] dark:bg-[#12211D] border border-[#DED9CC] dark:border-[#263F38] rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-bold text-[#6E521E] dark:text-[#E5BC5E]">
            {spec.babName} · {spec.wazn}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="font-arabic text-2xl sm:text-3xl font-bold text-[#0F3D34] dark:text-[#F2D58C]">
              {spec.verbTitle}
            </h4>
            <button
              type="button"
              onClick={() => speakArabic(spec.verbTitle)}
              className="p-1.5 rounded-lg bg-[#E7F0ED] dark:bg-[#1B3A32] text-[#0F3D34] dark:text-[#A9DFCE] cursor-pointer"
              aria-label="سنیں"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs sm:text-sm text-[#525E59] dark:text-[#B5C4BE]">
            مصدر: <span className="font-arabic text-base text-[#1A211F] dark:text-[#F0ECE1]">{spec.masdar}</span> · معنی: {spec.meaning}
          </p>
        </div>
      </div>

      {spec.khasiyatUr && (
        <p className="text-xs sm:text-sm text-[#343E3B] dark:text-[#D5DFDB] bg-white dark:bg-[#162722] border border-[#E6DFCF] dark:border-[#243B35] rounded-xl px-3.5 py-2.5 leading-[2]">
          {spec.khasiyatUr}
        </p>
      )}

      {/* Sub-table selector */}
      <div className="flex flex-wrap gap-1.5">
        {visibleTables.map((tb, idx) => (
          <button
            key={tb.id}
            type="button"
            onClick={() => setTableIdx(idx)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors border ${
              idx === tableIdx
                ? 'bg-[#0E5A4C] text-white border-[#0E5A4C]'
                : 'bg-[#FFFEF9] dark:bg-[#162722] text-[#4C625B] dark:text-[#B5C4BE] border-[#DFCFAF] dark:border-[#263F38] hover:border-[#B08D57]'
            }`}
          >
            {tb.title}
          </button>
        ))}
      </div>

      {activeTable && (
        <div className="scroll-table-wrap border border-[#DED9CC] dark:border-[#243B35] rounded-xl overflow-hidden bg-white dark:bg-[#101C19]">
          <table className="w-full text-sm border-collapse min-w-[420px]">
            <thead>
              <tr className="bg-[#EFECE4] dark:bg-[#19302A] border-b border-[#DED9CC] dark:border-[#243B35]">
                <th className="py-2 px-3 text-right text-xs font-bold text-[#1A211F] dark:text-[#F0ECE1]">نمبر</th>
                <th className="py-2 px-3 text-right text-xs font-bold text-[#1A211F] dark:text-[#F0ECE1]">صیغہ</th>
                <th className="py-2 px-3 text-right text-xs font-bold text-[#1A211F] dark:text-[#F0ECE1]">عربی</th>
                <th className="py-2 px-3 text-right text-xs font-bold text-[#1A211F] dark:text-[#F0ECE1]">آواز</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE4] dark:divide-[#1E332E]">
              {activeTable.forms.map((f, fIdx) => (
                <tr key={fIdx}>
                  <td className="py-2 px-3 text-xs tabular-nums text-[#525E59] dark:text-[#A8B6B0]">{fIdx + 1}</td>
                  <td className="py-2 px-3 text-xs sm:text-sm text-[#1A211F] dark:text-[#E6EFEA]">{f.label}</td>
                  <td className="py-2 px-3 font-arabic text-xl text-[#0F3D34] dark:text-[#F2D58C]">{f.arabic}</td>
                  <td className="py-2 px-3">
                    <button
                      type="button"
                      onClick={() => speakArabic(f.arabic)}
                      className="p-1 rounded-md hover:bg-[#E7F0ED] dark:hover:bg-[#1B3A32] text-[#0F3D34] dark:text-[#A9DFCE] cursor-pointer"
                      aria-label="سنیں"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function LevelLessonView({
  lesson,
  totalLessonsInLevel,
  isCompleted,
  hasPrev,
  hasNext,
  onBack,
  onPrev,
  onNext,
  onComplete,
  onOpenExam,
}: LevelLessonViewProps) {
  const [selectedOpts, setSelectedOpts] = useState<Record<string, number>>({});
  const [selectedVerbTab, setSelectedVerbTab] = useState(0);

  useEffect(() => {
    setSelectedOpts({});
    setSelectedVerbTab(0);
  }, [lesson.id]);

  const activeTayseerId = lesson.tayseerVerbIds?.[selectedVerbTab];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-20 space-y-6 page-enter">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="touch-btn inline-flex items-center gap-1.5 text-sm font-bold text-[#0F3D34] dark:text-[#A9DFCE] hover:underline cursor-pointer"
        >
          <ArrowRight className="w-4 h-4 shrink-0" />
          <span>درجہ {lesson.levelNumber} پر واپس</span>
        </button>

        <span className="text-xs sm:text-sm font-bold text-[#525E59] dark:text-[#B5C4BE] tabular-nums">
          سبق {lesson.order} / {totalLessonsInLevel}
        </span>
      </div>

      {/* Lesson Header Card */}
      <div className="bg-[#FFFDF8] dark:bg-[#14221F] border border-[#E2DAC6] dark:border-[#243B35] rounded-3xl p-5 sm:p-7 space-y-3 shadow-[0_10px_28px_-16px_rgba(11,61,46,0.16)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-bold text-[#0B3D2E] dark:text-[#E5BC5E]">
            درجہ {lesson.levelNumber} · سبق {lesson.order}
          </span>
          {isCompleted && (
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#0B3D2E] dark:text-[#A9DFCE]">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#C9A227]" />
              <span>مکمل</span>
            </span>
          )}
        </div>

        <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[#16221E] dark:text-[#F0ECE1]">
          {lesson.title}
        </h1>
        <p className="text-sm text-[#52615B] dark:text-[#B5C4BE] leading-[2]">
          {lesson.summary}
        </p>

        <div className="flex flex-wrap items-start justify-between gap-3 pt-2 border-t border-[#EFECE4] dark:border-[#203530]">
          <p className="text-sm sm:text-base text-[#343E3B] dark:text-[#DCE4E0] leading-[2.15] flex-1 min-w-[220px]">
            {lesson.explanation}
          </p>
          <button
            type="button"
            onClick={() => speakUrdu(`${lesson.title}. ${lesson.explanation}`)}
            className="touch-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-[#E8F2EE] dark:bg-[#193B33] text-[#0B3D2E] dark:text-[#A9DFCE] border border-[#0B3D2E]/15 text-xs font-bold cursor-pointer shrink-0"
          >
            <Volume2 className="w-4 h-4 shrink-0" />
            <span>سنیں</span>
          </button>
        </div>
      </div>

      {/* Lesson Blocks (e.g. تعریف/موضوع/غرض, اجتماع ساکنین علیٰ حدہ و غیر علیٰ حدہ) */}
      {lesson.blocks && lesson.blocks.length > 0 && (
        <div className="space-y-4">
          {lesson.blocks.map((block, bIdx) => (
            <div
              key={bIdx}
              className="bg-[#FFFDF8] dark:bg-[#14221F] border border-[#E2DAC6] dark:border-[#243B35] rounded-3xl p-5 sm:p-6 space-y-3 shadow-[0_8px_22px_-14px_rgba(11,61,46,0.14)]"
            >
              <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#0F3D34] dark:text-[#F2D58C]">
                {block.heading}
              </h2>
              <p className="text-sm sm:text-base text-[#343E3B] dark:text-[#DCE4E0] leading-[2.1]">
                {block.body}
              </p>
              {block.examples && block.examples.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {block.examples.map((ex, eIdx) => (
                    <div
                      key={eIdx}
                      className="bg-[#FAF9F5] dark:bg-[#101C19] border border-[#DED9CC] dark:border-[#243B35] rounded-xl p-3.5 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-arabic text-xl text-[#0F3D34] dark:text-[#F2D58C]">{ex.arabic}</p>
                        <button
                          type="button"
                          onClick={() => speakArabic(ex.arabic.replace(/[←/()]/g, ' '))}
                          className="p-1.5 text-[#0F3D34] dark:text-[#A9DFCE] hover:bg-white dark:hover:bg-[#19302A] rounded-lg cursor-pointer"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs sm:text-sm text-[#1A211F] dark:text-[#E6EFEA]">{ex.meaning}</p>
                      {ex.note && <p className="text-xs text-[#525E59] dark:text-[#A8B6B0]">{ex.note}</p>}
                    </div>
                  ))}
                </div>
              )}
              {block.tables?.map((tb, tIdx) => renderStandardTable(tb, `b-${bIdx}-t-${tIdx}`))}
            </div>
          ))}
        </div>
      )}

      {/* Levels 4 & 5 Strict Order: 1. Mujarrad Gardan -> 2. Mazeed Gardan -> 3. Rules -> 4. Talilat */}
      {lesson.gardanPair && (
        <div className="space-y-5">
          {(lesson.gardanPair.mujarradVerbId || lesson.gardanPair.mujarradTable) && (
            <div className="bg-white dark:bg-[#14221F] border border-[#DED9CC] dark:border-[#243B35] rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
              {lesson.gardanPair.mujarradTitle && (
                <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#0F3D34] dark:text-[#F2D58C]">
                  {lesson.gardanPair.mujarradTitle}
                </h2>
              )}
              {lesson.gardanPair.mujarradVerbId && (
                <TayseerVerbCard verbId={lesson.gardanPair.mujarradVerbId} compact />
              )}
              {lesson.gardanPair.mujarradTable &&
                renderStandardTable(lesson.gardanPair.mujarradTable, 'pair-mujarrad')}
            </div>
          )}

          {lesson.gardanPair.mazeedTable && (
            <div className="bg-white dark:bg-[#14221F] border border-[#DED9CC] dark:border-[#243B35] rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
              {lesson.gardanPair.mazeedTitle && (
                <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#5B2333] dark:text-[#F2BAC9]">
                  {lesson.gardanPair.mazeedTitle}
                </h2>
              )}
              {renderStandardTable(lesson.gardanPair.mazeedTable, 'pair-mazeed')}
            </div>
          )}
        </div>
      )}

      {/* Level 3 Taysir Abwab al-Sarf Full Traditional Gardanein Selector */}
      {lesson.tayseerVerbIds && lesson.tayseerVerbIds.length > 0 && (
        <div className="bg-white dark:bg-[#14221F] border border-[#DED9CC] dark:border-[#243B35] rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
          <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#0F3D34] dark:text-[#F2D58C]">
            مکمل گردانیں
          </h2>
          <div className="flex flex-wrap gap-2">
            {lesson.tayseerVerbIds.map((id, idx) => {
              const v = ALL_TAYSEER_VERBS.find((item) => item.id === id);
              if (!v) return null;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSelectedVerbTab(idx)}
                  className={`touch-btn px-4 py-2 rounded-xl font-arabic text-lg font-bold border cursor-pointer transition-colors ${
                    idx === selectedVerbTab
                      ? 'bg-[#0F3D34] text-white border-[#0F3D34]'
                      : 'bg-[#FAF9F5] dark:bg-[#101C19] text-[#1A211F] dark:text-[#F0ECE1] border-[#DED9CC] dark:border-[#243B35] hover:border-[#0F3D34]'
                  }`}
                >
                  {v.verbTitle}
                </button>
              );
            })}
          </div>
          {activeTayseerId && <TayseerVerbCard verbId={activeTayseerId} />}
        </div>
      )}

      {/* Standard Tables */}
      {lesson.tables && lesson.tables.length > 0 && (
        <div className="bg-white dark:bg-[#14221F] border border-[#DED9CC] dark:border-[#243B35] rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs">
          {lesson.tables.map((tb, idx) => renderStandardTable(tb, `tb-${idx}`))}
        </div>
      )}

      {/* Rules (with واجب / جائز markings) */}
      {lesson.rules && lesson.rules.length > 0 && (
        <div className="bg-white dark:bg-[#14221F] border border-[#DED9CC] dark:border-[#243B35] rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
          <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#0F3D34] dark:text-[#F2D58C]">
            صرفی قواعد
          </h2>
          <div className="space-y-3">
            {lesson.rules.map((r, rIdx) => {
              const badgeCls =
                r.ruling === 'wajib'
                  ? 'bg-[#FAF0F0] border-[#9A3434]/35 text-[#7F2424]'
                  : r.ruling === 'jaiz'
                    ? 'bg-[#F7F1E3] border-[#A67C2E]/40 text-[#6B4E16]'
                    : 'bg-[#E7F0ED] border-[#0F3D34]/30 text-[#0F3D34]';
              return (
                <div
                  key={rIdx}
                  className="bg-[#FAF9F5] dark:bg-[#101C19] border border-[#DED9CC] dark:border-[#243B35] rounded-xl p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#525E59] dark:text-[#A8B6B0] tabular-nums">
                      قاعدہ {rIdx + 1}
                    </span>
                    <span className={`px-3 py-0.5 rounded-lg border text-xs font-bold ${badgeCls}`}>
                      {r.rulingLabel}
                    </span>
                  </div>
                  <p className="text-sm sm:text-base font-bold text-[#1A211F] dark:text-[#F0ECE1] leading-[2]">
                    {r.text}
                  </p>
                  <div className="flex items-center justify-between gap-2 bg-white dark:bg-[#162722] border border-[#E6DFCF] dark:border-[#243B35] rounded-lg px-3.5 py-2">
                    <p className="font-arabic text-xl text-[#0F3D34] dark:text-[#F2D58C]">{r.example}</p>
                    <button
                      type="button"
                      onClick={() => speakArabic(r.example.replace(/[←،/]/g, ' '))}
                      className="p-1.5 text-[#0F3D34] dark:text-[#A9DFCE] cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Talilat (2-3 from the same gardan) */}
      {lesson.talilat && lesson.talilat.length > 0 && (
        <div className="bg-white dark:bg-[#14221F] border border-[#DED9CC] dark:border-[#243B35] rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
          <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#0F3D34] dark:text-[#F2D58C]">
            تعلیلات
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {lesson.talilat.map((t, tIdx) => (
              <div
                key={tIdx}
                className="bg-[#FAF9F5] dark:bg-[#101C19] border border-[#DED9CC] dark:border-[#243B35] rounded-xl p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-arabic text-2xl font-bold text-[#0F3D34] dark:text-[#F2D58C]">
                    {t.word}
                  </span>
                  <span className="text-xs font-bold text-[#525E59] dark:text-[#B5C4BE]">
                    اصل: <span className="font-arabic text-lg text-[#5B2333] dark:text-[#F2BAC9]">{t.original}</span>
                  </span>
                </div>
                <ol className="space-y-1.5 list-decimal list-inside text-xs sm:text-sm text-[#343E3B] dark:text-[#DCE4E0] leading-[2]">
                  {t.steps.map((st, sIdx) => (
                    <li key={sIdx}>{st}</li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Standalone Examples */}
      {lesson.examples && lesson.examples.length > 0 && (
        <div className="bg-white dark:bg-[#14221F] border border-[#DED9CC] dark:border-[#243B35] rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
          <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#0F3D34] dark:text-[#F2D58C]">
            مثالیں
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {lesson.examples.map((ex, idx) => (
              <div
                key={idx}
                className="bg-[#FAF9F5] dark:bg-[#101C19] border border-[#DED9CC] dark:border-[#243B35] rounded-xl p-3.5 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-arabic text-xl text-[#0F3D34] dark:text-[#F2D58C]">{ex.arabic}</p>
                  <button
                    type="button"
                    onClick={() => speakArabic(ex.arabic.replace(/[←/()]/g, ' '))}
                    className="p-1.5 text-[#0F3D34] dark:text-[#A9DFCE] hover:bg-white dark:hover:bg-[#19302A] rounded-lg cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs sm:text-sm text-[#1A211F] dark:text-[#E6EFEA]">{ex.meaning}</p>
                {ex.note && <p className="text-xs text-[#525E59] dark:text-[#A8B6B0]">{ex.note}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Practice Questions (NO marks shown in lessons!) */}
      {lesson.practiceQuestions.length > 0 && (
        <div className="bg-white dark:bg-[#14221F] border border-[#0F3D34]/25 dark:border-[#2C5C50] rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
          <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#0F3D34] dark:text-[#F2D58C]">
            مشقی سوالات
          </h2>
          <div className="space-y-4">
            {lesson.practiceQuestions.map((q, qIdx) => {
              const picked = selectedOpts[q.id];
              const locked = picked !== undefined;
              return (
                <div
                  key={q.id}
                  className="bg-[#FAF9F5] dark:bg-[#101C19] border border-[#DED9CC] dark:border-[#243B35] rounded-xl p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0F3D34] dark:text-[#A9DFCE] tabular-nums">
                      سوال {qIdx + 1}
                    </span>
                    {q.arabicPrompt && (
                      <span className="font-arabic text-xl text-[#0F3D34] dark:text-[#F2D58C]">
                        {q.arabicPrompt}
                      </span>
                    )}
                  </div>
                  <p className="font-bold text-sm sm:text-base text-[#1A211F] dark:text-[#F0ECE1] leading-[2]">
                    {q.question}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt, oIdx) => {
                      const chosen = picked === oIdx;
                      const isCorrect = oIdx === q.correctIndex;
                      let cls =
                        'bg-white dark:bg-[#162722] border-[#DED9CC] dark:border-[#243B35] text-[#1A211F] dark:text-[#F0ECE1] hover:border-[#0F3D34]';
                      if (locked) {
                        if (isCorrect) {
                          cls = 'bg-[#E7F0ED] border-[#0F3D34] text-[#0F3D34] font-bold';
                        } else if (chosen) {
                          cls = 'bg-[#FAF0F0] border-[#9A3434] text-[#9A3434] font-bold';
                        } else {
                          cls = 'bg-[#F4F3EF] dark:bg-[#101C19] border-[#E3DFD4] dark:border-[#1E332E] text-[#7D8582] opacity-75';
                        }
                      }
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={locked}
                          onClick={() =>
                            setSelectedOpts((prev) => ({
                              ...prev,
                              [q.id]: oIdx,
                            }))
                          }
                          className={`touch-btn px-4 py-2.5 rounded-xl border text-start flex items-center justify-between gap-2 cursor-pointer disabled:cursor-not-allowed ${cls}`}
                        >
                          <span className="text-sm">{opt}</span>
                          {locked && isCorrect && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                          {locked && chosen && !isCorrect && <XCircle className="w-4 h-4 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                  {locked && (
                    <p className="text-xs sm:text-sm text-[#343E3B] dark:text-[#DCE4E0] pt-2 border-t border-[#DED9CC] dark:border-[#243B35] leading-[2]">
                      <strong>وضاحت:</strong> {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Action Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#DFCFAF] dark:border-[#243B35]">
        <button
          type="button"
          disabled={!hasPrev}
          onClick={onPrev}
          className="touch-btn inline-flex items-center gap-2 px-5 py-2.5 bg-[#FFFEF9] dark:bg-[#14221F] border border-[#B08D57]/45 dark:border-[#243B35] hover:border-[#B08D57] rounded-2xl text-sm font-bold text-[#132A24] dark:text-[#F0ECE1] disabled:opacity-40 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4 shrink-0" />
          <span>پچھلا سبق</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isCompleted && (
            <button
              type="button"
              onClick={onComplete}
              className="touch-btn inline-flex items-center gap-2 px-5 py-2.5 bg-[#0E5A4C] hover:bg-[#B08D57] text-white text-sm font-bold rounded-2xl cursor-pointer shadow-xs transition-colors"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#F5D77A]" />
              <span>سبق مکمل کریں</span>
            </button>
          )}

          {hasNext ? (
            <button
              type="button"
              onClick={() => {
                if (!isCompleted) onComplete();
                onNext();
              }}
              className="touch-btn inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B4F42] hover:bg-[#B08D57] text-white text-sm font-bold rounded-2xl cursor-pointer shadow-xs transition-colors"
            >
              <span>اگلا سبق</span>
              <ArrowLeft className="w-4 h-4 shrink-0" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (!isCompleted) onComplete();
                onOpenExam();
              }}
              className="touch-btn inline-flex items-center gap-2 px-6 py-2.5 bg-[#5B2333] hover:bg-[#712D41] text-white text-sm font-bold rounded-2xl cursor-pointer shadow-xs transition-colors"
            >
              <ClipboardCheck className="w-4 h-4 shrink-0 text-[#F5D77A]" />
              <span>درجہ {lesson.levelNumber} کا امتحان دیں</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
