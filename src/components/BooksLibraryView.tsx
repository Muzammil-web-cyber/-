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
      <div className="maktab-hero p-7 sm:p-9 flex flex-col md:flex-row md:items-end justify-between gap-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2 rounded-2xl border border-[#F2D58C]/20"
        />
        <div className="relative z-10 space-y-2">
          <h1 className="font-editorial text-[26px] sm:text-[30px] font-bold text-[#FFF7DC] flex items-center gap-3">
            <BookOpen className="w-7 h-7 text-[#F5D77A] shrink-0" />
            <span>{t.booksTitle}</span>
          </h1>
          <p className="text-[#E2F0EC] max-w-2xl leading-[2.2]">
            {t.booksSub}
          </p>
        </div>

        <div className="relative z-10 w-full md:w-72 shrink-0">
          <Search className="w-4 h-4 text-[#0B3D2E] dark:text-[#C9A227] absolute start-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.booksSearchPlaceholder}
            className="w-full min-h-[48px] ps-10 pe-4 py-2.5 text-base border border-[#C9A227]/60 rounded-2xl bg-[#FFFDF8] dark:bg-[#0D1A17] text-[#16221E] dark:text-[#F0ECE1] placeholder:text-[#52615B] dark:placeholder:text-[#9CB0A8] focus:outline-none focus:ring-2 focus:ring-[#F5D77A]"
          />
        </div>
      </div>

      {/* Featured Downloadable PDF: Sarfi Qawanin */}
      <div className="maktab-card-gold p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-2 flex-1">
          <span className="inline-block text-sm font-bold text-[#8A651E] dark:text-[#F2D58C]">
            درجہ 4 کا نصابی رسالہ
          </span>
          <h2 className="font-editorial text-[24px] sm:text-[26px] font-bold text-[#0B3D2E] dark:text-[#FFF7DC]">
            صرفی قوانین
          </h2>
          <p className="text-[#52615B] dark:text-[#C5D1CC] leading-[2.1]">
            اہم صرفی قواعد، عربی مثالیں اور واجب و جائز کے احکام ایک ہی کتابچے میں۔
          </p>
        </div>
        <a
          href={QAWANIN_PDF_URL}
          download={QAWANIN_PDF_NAME}
          className="touch-btn maktab-btn-primary px-6 py-3 shrink-0"
        >
          <Download className="w-5 h-5 text-[#F5D77A] shrink-0" />
          <span>PDF ڈاؤنلوڈ کریں</span>
        </a>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((book) => (
          <div
            key={book.id}
            className="maktab-card-interactive p-6 flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#E8F2EE] dark:bg-[#193B33] border border-[#C9A227]/35 text-[#0B3D2E] dark:text-[#F2D58C] flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5" />
                </div>
                <span className="text-sm text-[#8A651E] dark:text-[#F2D58C] font-bold">
                  {book.level}
                </span>
              </div>

              <div>
                <h2 className="font-editorial text-[24px] font-bold text-[#0B3D2E] dark:text-[#FFF7DC]">
                  {book.title}
                </h2>
                <p className="font-arabic text-[22px] text-[#8A651E] dark:text-[#E5BC5E]">
                  {book.arabicTitle}
                </p>
                <p className="text-sm text-[#52615B] dark:text-[#A8B6B0] mt-1">{book.author}</p>
              </div>

              <p className="text-[#16221E] dark:text-[#D9E2DE] leading-[2.1]">
                {book.summary}
              </p>
            </div>

            <div className="pt-5 mt-5 border-t border-[#E2DAC6] dark:border-[#243B35] flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setSelectedBook(book)}
                className="touch-btn maktab-btn-primary px-4 py-2 text-sm cursor-pointer"
              >
                {t.readOverview}
              </button>
              <a
                href={`https://www.google.com/search?q=${encodeURIComponent(book.searchQuery)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="touch-btn inline-flex items-center gap-1.5 px-2 text-sm font-bold text-[#0B3D2E] dark:text-[#F2D58C] hover:underline"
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
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setSelectedBook(null)}
        >
          <div
            className="max-w-2xl w-full maktab-card border-2 border-[#C9A227]/60 overflow-hidden shadow-2xl max-h-[88vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-5 bg-gradient-to-l from-[#093326] via-[#0B3D2E] to-[#14532D] border-b border-[#C9A227]/45 text-white flex items-start justify-between gap-4">
              <div>
                <h3 className="font-editorial text-[26px] font-bold text-[#FFF7DC]">
                  {selectedBook.title}
                </h3>
                <p className="text-sm text-[#D7EAE4] mt-0.5">
                  {selectedBook.author} · {selectedBook.language} · {selectedBook.level}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBook(null)}
                aria-label={t.close}
                className="min-w-[48px] min-h-[48px] p-2 text-white/80 hover:text-[#F5D77A] rounded-xl cursor-pointer inline-flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto">
              <p className="text-[#16221E] dark:text-[#F0ECE1] leading-[2.2]">
                {selectedBook.summary}
              </p>

              <div className="space-y-2.5">
                <h4 className="font-editorial text-[22px] font-bold text-[#0B3D2E] dark:text-[#F2D58C]">
                  اس کتاب کے اہم موضوعات
                </h4>
                <ul className="space-y-2 text-[#16221E] dark:text-[#D9E2DE] list-disc ps-5 leading-[2.1]">
                  {selectedBook.keyTopics.map((topic, i) => (
                    <li key={i}>{topic}</li>
                  ))}
                </ul>
              </div>

              <div className="p-4 maktab-inset border-[#C9A227]/45 text-[#16221E] dark:text-[#F0ECE1] leading-[2.1]">
                <strong className="text-[#0B3D2E] dark:text-[#F2D58C]">مطالعے کا مشورہ: </strong>
                {selectedBook.studyTip}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2DAC6] dark:border-[#243B35]">
                <a
                  href={`https://www.google.com/search?q=${encodeURIComponent(selectedBook.searchQuery)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="touch-btn maktab-btn-primary px-5 py-2.5 text-sm"
                >
                  <span>{t.searchOnlineNote}</span>
                  <ExternalLink className="w-4 h-4 shrink-0" />
                </a>
                <button
                  type="button"
                  onClick={() => setSelectedBook(null)}
                  className="touch-btn maktab-btn-secondary px-4 py-2 text-sm cursor-pointer"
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
