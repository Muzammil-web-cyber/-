import { useState } from 'react';
import { BookOpen, Download, Search, X, ExternalLink } from 'lucide-react';
import { SARF_BOOKS, type SarfBook } from '../data/booksLibrary';
import { QAWANIN_PDF_NAME, QAWANIN_PDF_URL } from '../data/sarfiQawanin';
import type { UIStrings } from '../lib/i18n';

interface BooksLibraryViewProps {
  t: UIStrings;
}

export function BooksLibraryView({ t }: BooksLibraryViewProps) {
  const [query, setQuery] = useState('');
  const [selectedBook, setSelectedBook] = useState<SarfBook | null>(null);

  const filtered = SARF_BOOKS.filter((b) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      b.title.toLowerCase().includes(q) ||
      b.author.toLowerCase().includes(q) ||
      b.level.toLowerCase().includes(q) ||
      b.summary.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 pb-20 space-y-8 page-enter">
      <div className="bg-gradient-to-l from-[#5B2333] via-[#6E2C3F] to-[#461926] text-white rounded-2xl p-7 sm:p-9 shadow-sm border border-[#7D364B]/40 flex flex-col md:flex-row md:items-end justify-between gap-5">
        <div className="space-y-2">
          <h1 className="font-editorial text-[26px] sm:text-[30px] font-bold text-white flex items-center gap-3">
            <BookOpen className="w-7 h-7 shrink-0" />
            <span>{t.booksTitle}</span>
          </h1>
          <p className="text-[#F7E6EA] max-w-2xl leading-[2.2]">
            {t.booksSub}
          </p>
        </div>

        <div className="relative w-full md:w-72 shrink-0">
          <Search className="w-4 h-4 text-[#7D364B] absolute start-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.booksSearchPlaceholder}
            className="w-full min-h-[48px] ps-10 pe-4 py-2.5 text-base border border-white/30 rounded-xl bg-white text-[#1A211F] placeholder:text-[#7D6B70] focus:outline-none focus:ring-2 focus:ring-[#F1C9D4]"
          />
        </div>
      </div>

      {/* Featured Downloadable PDF: Sarfi Qawanin */}
      <div className="bg-white border-2 border-[#0F3D34]/35 rounded-2xl p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-xs">
        <div className="space-y-2 flex-1">
          <span className="inline-block text-sm font-bold text-[#0F3D34]">
            درجہ 4 کا مکمل نصابی رسالہ (PDF)
          </span>
          <h2 className="font-editorial text-[24px] sm:text-[26px] font-bold text-[#1A211F]">
            صرفی قوانین — 81 قوانین (8 ابواب)
          </h2>
          <p className="text-[#525E59] leading-[2.1]">
            صحیح، مہموز، مضاعف و ادغام، مثال، اجوف، ناقص، لفیف اور اسماء مشتقہ کے تمام 81 قوانین مع
            اعراب والی عربی مثالوں اور واجب/جائز کے واضح احکام کے ساتھ۔
          </p>
        </div>
        <a
          href={QAWANIN_PDF_URL}
          download={QAWANIN_PDF_NAME}
          className="touch-btn inline-flex items-center justify-center gap-2.5 px-6 py-3 bg-[#0F3D34] hover:bg-[#175246] text-white font-bold rounded-xl transition-colors shrink-0"
        >
          <Download className="w-5 h-5 shrink-0" />
          <span>PDF ڈاؤنلوڈ کریں</span>
        </a>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((book) => (
          <div
            key={book.id}
            className="bg-white border border-[#E6D5D9] hover:border-[#5B2333] rounded-2xl p-6 flex flex-col justify-between transition-all hover:shadow-md"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="w-11 h-11 rounded-lg bg-[#F7EBEF] text-[#5B2333] flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5" />
                </div>
                <span className="text-sm text-[#7A545F] font-bold">{book.level}</span>
              </div>

              <div>
                <h2 className="font-editorial text-[24px] font-bold text-[#2D171E]">
                  {book.title}
                </h2>
                <p className="font-arabic text-[22px] text-[#5B2333]">{book.arabicTitle}</p>
                <p className="text-sm text-[#6B545A] mt-1">{book.author}</p>
              </div>

              <p className="text-[#3A2B30] leading-[2.1]">
                {book.summary}
              </p>
            </div>

            <div className="pt-5 mt-5 border-t border-[#F0E4E7] flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setSelectedBook(book)}
                className="touch-btn px-4 py-2 bg-[#5B2333] hover:bg-[#712D41] text-white text-sm font-bold rounded-xl transition-colors cursor-pointer"
              >
                {t.readOverview}
              </button>
              <a
                href={`https://www.google.com/search?q=${encodeURIComponent(book.searchQuery)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="touch-btn inline-flex items-center gap-1.5 px-2 text-sm font-bold text-[#5B2333] hover:underline"
              >
                <span>{t.searchOnlineNote}</span>
                <ExternalLink className="w-4 h-4 shrink-0" />
              </a>
            </div>
          </div>
        ))}
      </div>

      {/* Book Details Reader Modal */}
      {selectedBook && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setSelectedBook(null)}
        >
          <div
            className="max-w-2xl w-full bg-white border border-[#DED9CC] rounded-2xl overflow-hidden shadow-xl max-h-[88vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-5 bg-[#5B2333] text-white flex items-start justify-between gap-4">
              <div>
                <h3 className="font-editorial text-[26px] font-bold text-white">
                  {selectedBook.title}
                </h3>
                <p className="text-sm text-[#F7E6EA] mt-0.5">
                  {selectedBook.author} · {selectedBook.language} · {selectedBook.level}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBook(null)}
                aria-label={t.close}
                className="min-w-[48px] min-h-[48px] p-2 text-white/80 hover:text-white rounded-xl cursor-pointer inline-flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto">
              <p className="text-[#1A211F] leading-[2.2]">
                {selectedBook.summary}
              </p>

              <div className="space-y-2.5">
                <h4 className="font-editorial text-[22px] font-bold text-[#5B2333]">
                  اس کتاب کے اہم موضوعات
                </h4>
                <ul className="space-y-2 text-[#343E3B] list-disc ps-5 leading-[2.1]">
                  {selectedBook.keyTopics.map((topic, i) => (
                    <li key={i}>{topic}</li>
                  ))}
                </ul>
              </div>

              <div className="p-4 bg-[#FAF2F4] border border-[#5B2333]/20 rounded-xl text-[#2D171E] leading-[2.1]">
                <strong className="text-[#5B2333]">مطالعے کا مشورہ: </strong>
                {selectedBook.studyTip}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F0E4E7]">
                <a
                  href={`https://www.google.com/search?q=${encodeURIComponent(selectedBook.searchQuery)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="touch-btn inline-flex items-center gap-2 px-5 py-2.5 bg-[#5B2333] hover:bg-[#712D41] text-white text-sm font-bold rounded-xl"
                >
                  <span>{t.searchOnlineNote}</span>
                  <ExternalLink className="w-4 h-4 shrink-0" />
                </a>
                <button
                  type="button"
                  onClick={() => setSelectedBook(null)}
                  className="touch-btn px-4 py-2 text-sm font-bold text-[#525E59] hover:text-[#1A211F] cursor-pointer"
                >
                  {t.close}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
