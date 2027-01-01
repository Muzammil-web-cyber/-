import { useState, useRef, useEffect } from 'react';
import { Bot, Send, Sparkles, X, User, Loader2 } from 'lucide-react';
import type { AppLanguage, UIStrings } from '../lib/i18n';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  isError?: boolean;
}

interface AIChatModalProps {
  open: boolean;
  onClose: () => void;
  lang: AppLanguage;
  t: UIStrings;
}

export function AIChatModal({ open, onClose, lang }: AIChatModalProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        lang === 'ur'
          ? 'السلام علیکم! میں Maktab-e-sarf ہوں۔ علم الصرف، ابواب، گردانیں، صیغوں کی پہچان یا تعلیل کے بارے میں کوئی بھی سوال پوچھیں!'
          : 'Assalamu Alaikum! I am Maktab-e-sarf. Ask me anything about Arabic morphology, verb conjugations, abwab, seegha parsing, or sarfi qawanin!',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  const handleParseText = (arabicText: string) => {
    setInput(`براہ کرم اس عربی متن کا تفصیلی نحو اور صرفی تجزیہ (مادہ، باب، وزن، صیغہ، ترکیب) پیش کریں:\n\n"${arabicText}"`);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = { role: 'user', content: text };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const payloadMessages = nextMessages
        .filter((m) => !m.isError)
        .map(({ role, content }) => ({ role, content }));

      const res = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: payloadMessages, lang }),
      });

      const contentType = res.headers.get('content-type') || '';
      const data = contentType.includes('application/json') ? await res.json() : null;

      if (!res.ok) {
        const errText =
          data?.error ||
          (lang === 'ur'
            ? `سرور سے جواب موصول نہیں ہوا (کوڈ: ${res.status})۔`
            : `Failed to reach Maktab-e-sarf (status ${res.status}).`);
        setMessages([
          ...nextMessages,
          { role: 'assistant', content: errText, isError: true },
        ]);
        return;
      }

      if (data?.reply) {
        setMessages([...nextMessages, { role: 'assistant', content: String(data.reply) }]);
      } else {
        setMessages([
          ...nextMessages,
          {
            role: 'assistant',
            content:
              lang === 'ur'
                ? 'معذرت، جواب موصول نہیں ہو سکا۔ دوبارہ کوشش کریں۔'
                : 'Sorry, failed to get a response. Please try again.',
            isError: true,
          },
        ]);
      }
    } catch {
      setMessages([
        ...nextMessages,
        {
          role: 'assistant',
          content:
            lang === 'ur'
              ? 'انٹرنیٹ یا سرور سے رابطہ نہیں ہو سکا۔ براہ کرم دوبارہ کوشش کریں۔'
              : 'Network error connecting to Maktab-e-sarf. Please try again.',
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div
      dir={lang === 'ur' ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-[150] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg h-[82vh] sm:h-[620px] bg-[#FFFDF8] dark:bg-[#13221F] border-2 border-[#C9A227]/55 dark:border-[#254039] rounded-3xl shadow-2xl flex flex-col overflow-hidden page-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3.5 bg-gradient-to-l from-[#093326] via-[#0B3D2E] to-[#14532D] border-b border-[#C9A227]/50 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-white/15 border border-[#D4AF37]/50 flex items-center justify-center text-[#F5D77A] shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h3 dir="ltr" className="font-ui text-sm sm:text-base font-bold text-[#F5D77A] leading-snug">
                Help by Maktab-e-sarf AI
              </h3>
              <p className="text-[11px] text-[#D7EAE2] leading-[1.8]">
                {lang === 'ur' ? 'علم الصرف میں فوری مدد' : 'Arabic Morphology'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 text-white/80 hover:text-white rounded-xl hover:bg-white/10 cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Message Thread */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#FAF6EA]/70 dark:bg-[#0A1412]">
          {messages.map((m, idx) => {
            const isAsst = m.role === 'assistant';
            return (
              <div
                key={idx}
                className={`flex items-start gap-2.5 ${isAsst ? 'flex-row' : 'flex-row-reverse'}`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                    m.isError
                      ? 'bg-[#9A3434] text-white'
                      : isAsst
                        ? 'bg-[#0B3D2E] text-[#F5D77A] border border-[#C9A227]/50'
                        : 'bg-[#9A711D] text-white'
                  }`}
                >
                  {isAsst ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
                </div>
                <div
                  className={`max-w-[82%] px-4 py-3 rounded-2xl text-xs sm:text-sm leading-[2.25] whitespace-pre-wrap break-words ${
                    m.isError
                      ? 'bg-[#FAF0F0] dark:bg-[#3A1E1E] border border-[#9A3434]/35 text-[#9A3434] dark:text-[#F5B5B5]'
                      : isAsst
                        ? 'bg-[#FFFDF8] dark:bg-[#142622] border border-[#E2DAC6] dark:border-[#243B35] text-[#16221E] dark:text-[#F0ECE1] shadow-xs'
                        : 'bg-[#0B3D2E] text-white shadow-xs'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            );
          })}
          {loading && (
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[#0B3D2E] text-[#F5D77A] flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="px-4 py-2.5 rounded-2xl bg-[#FFFDF8] dark:bg-[#142622] border border-[#E2DAC6] dark:border-[#243B35] text-xs text-[#52615B] dark:text-[#A8B6B0] flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0B3D2E] dark:text-[#E5BC5E]" />
                <span>{lang === 'ur' ? 'جواب تیار ہو رہا ہے...' : 'Thinking...'}</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <form
          onSubmit={handleSend}
          className="p-3 bg-[#FFFDF8] dark:bg-[#13221F] border-t border-[#E2DAC6] dark:border-[#254039] flex items-center gap-2 shrink-0"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              lang === 'ur'
                ? 'علم الصرف یا صیغہ کے بارے میں سوال پوچھیں...'
                : 'Ask a question about Arabic morphology...'
            }
            className="flex-1 min-w-0 min-h-[42px] px-3.5 py-1.5 text-xs sm:text-sm rounded-2xl border border-[#E2DAC6] dark:border-[#243B35] bg-[#F7F4EC] dark:bg-[#0B1412] text-[#16221E] dark:text-white focus:outline-none focus:border-[#0B3D2E] dark:focus:border-[#E5BC5E]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="min-h-[42px] px-4 bg-[#0B3D2E] hover:bg-[#14532D] disabled:opacity-50 text-white text-xs font-bold rounded-2xl flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 shadow-xs"
          >
            <span>{lang === 'ur' ? 'بھیجیں' : 'Send'}</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>

        <div className="px-4 py-2 bg-[#FAF6EA] dark:bg-[#0D1816] border-t border-[#E2DAC6] dark:border-[#243B35] flex flex-wrap gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => handleParseText('نَصَرَ اللهُ الْمُؤْمِنِينَ')}
            className="px-2.5 py-1 rounded-xl bg-[#E8F2EE] dark:bg-[#193B33] text-[#0B3D2E] dark:text-[#A9DFCE] font-bold hover:opacity-85 cursor-pointer"
          >
            🔍 تجزیہ: نَصَرَ اللهُ...
          </button>
          <button
            type="button"
            onClick={() => handleParseText('فَاصْبِرْ صَبْرًا جَمِيلًا')}
            className="px-2.5 py-1 rounded-xl bg-[#FAF3DC] dark:bg-[#2E2411] text-[#8B6B16] dark:text-[#F2D58C] font-bold hover:opacity-85 cursor-pointer"
          >
            🔍 تجزیہ: فَاصْبِرْ صَبْرًا...
          </button>
        </div>
      </div>
    </div>
  );
}

interface AIChatFloatingButtonProps {
  onClick: () => void;
  lang: AppLanguage;
}

export function AIChatFloatingButton({ onClick, lang }: AIChatFloatingButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Help by Maktab-e-sarf AI"
      title="Help by Maktab-e-sarf AI"
      className="fixed bottom-12 end-14 sm:bottom-14 sm:end-[72px] z-[100] flex flex-col items-center gap-1 cursor-pointer group no-print"
    >
      <span
        dir="ltr"
        className="px-2 py-0.5 rounded-full bg-[#0B3D2E]/95 border border-[#C9A227]/80 text-[#F5D77A] font-ui text-[9px] sm:text-[10px] font-bold tracking-tight whitespace-nowrap shadow-md"
      >
        Help by Maktab-e-sarf AI
      </span>
      <span className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-gradient-to-br from-[#093326] via-[#0B3D2E] to-[#14532D] group-hover:scale-105 group-active:scale-95 text-[#F5D77A] border-2 border-[#C9A227]/80 shadow-[0_8px_24px_rgba(11,61,46,0.45)] flex items-center justify-center transition-all">
        <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 group-hover:rotate-12 transition-transform" />
      </span>
    </button>
  );
}
