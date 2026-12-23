import { useState, useRef, useEffect } from 'react';
import { Bot, MessageSquare, Send, Sparkles, X, User, Loader2 } from 'lucide-react';
import type { AppLanguage, UIStrings } from '../lib/i18n';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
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
          ? 'السلام علیکم! میں آپ کا صَرْفی استاد (Ustadh As-Sarf) ہوں۔ علم الصرف، ابواب، گردانیں، یا صیغوں کی پہچان کے بارے میں کوئی بھی سوال پوچھیں!'
          : 'Assalamu Alaikum! I am Ustadh As-Sarf, your AI morphology tutor. Ask me anything about Arabic verb conjugation, abwab, or sarfi qawanin!',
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
      const res = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextMessages }),
      });
      const data = await res.json();
      if (data.reply) {
        setMessages([...nextMessages, { role: 'assistant', content: data.reply }]);
      } else {
        setMessages([
          ...nextMessages,
          {
            role: 'assistant',
            content: lang === 'ur' ? 'معذرت، جواب موصول نہیں ہو سکا۔' : 'Sorry, failed to get a response.',
          },
        ]);
      }
    } catch {
      setMessages([
        ...nextMessages,
        {
          role: 'assistant',
          content: lang === 'ur' ? 'انٹرنیٹ یا سرور میں مسئلہ ہے۔' : 'Network error connecting to AI tutor.',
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
        className="w-full max-w-lg h-[82vh] sm:h-[620px] bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#254039] rounded-2xl shadow-2xl flex flex-col overflow-hidden page-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3.5 bg-gradient-to-l from-[#0F3D34] to-[#175246] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-[#F2D58C]">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-editorial text-base font-bold text-white py-0 leading-tight">
                {lang === 'ur' ? 'Help by AI (صَرْفی استاد)' : 'Help by AI (Morphology Tutor)'}
              </h3>
              <p className="text-[11px] text-[#CFE0D8] leading-tight">
                {lang === 'ur' ? 'Gemini AI سے علمی مدد' : 'Powered by Gemini AI'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 text-white/80 hover:text-white rounded-lg hover:bg-white/10 cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Message Thread */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#F9F8F5] dark:bg-[#0A1412]">
          {messages.map((m, idx) => {
            const isAsst = m.role === 'assistant';
            return (
              <div
                key={idx}
                className={`flex items-start gap-2.5 ${isAsst ? 'flex-row' : 'flex-row-reverse'}`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                    isAsst
                      ? 'bg-[#0F3D34] text-[#F2D58C] border border-[#D4AF5A]/40'
                      : 'bg-[#A67C2E] text-white'
                  }`}
                >
                  {isAsst ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
                </div>
                <div
                  className={`max-w-[82%] px-4 py-3 rounded-2xl text-xs sm:text-sm leading-[2] ${
                    isAsst
                      ? 'bg-white dark:bg-[#142622] border border-[#DED9CC] dark:border-[#243B35] text-[#1A211F] dark:text-[#F0ECE1] shadow-xs'
                      : 'bg-[#0F3D34] text-white shadow-xs'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            );
          })}
          {loading && (
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[#0F3D34] text-[#F2D58C] flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="px-4 py-2.5 rounded-2xl bg-white dark:bg-[#142622] border border-[#DED9CC] dark:border-[#243B35] text-xs text-[#525E59] dark:text-[#A8B6B0] flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0F3D34] dark:text-[#E5BC5E]" />
                <span>{lang === 'ur' ? 'استاذ جواب سوچ رہے ہیں...' : 'Ustadh is typing...'}</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <form
          onSubmit={handleSend}
          className="p-3 bg-white dark:bg-[#13221F] border-t border-[#DED9CC] dark:border-[#254039] flex items-center gap-2 shrink-0"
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
            className="flex-1 min-w-0 h-10 px-3.5 text-xs sm:text-sm rounded-xl border border-[#DED9CC] dark:border-[#243B35] bg-[#F6F4EE] dark:bg-[#0B1412] text-[#1A211F] dark:text-white focus:outline-none focus:border-[#0F3D34] dark:focus:border-[#E5BC5E]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="h-10 px-4 bg-[#0F3D34] hover:bg-[#175246] disabled:opacity-50 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            <span>{lang === 'ur' ? 'بھیجیں' : 'Send'}</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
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
      aria-label="AI Tutor Chat"
      className="fixed bottom-5 end-5 z-[100] w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-gradient-to-br from-[#0F3D34] via-[#175246] to-[#0D352D] hover:scale-105 active:scale-95 text-[#F2D58C] border-2 border-[#D4AF5A]/75 shadow-[0_8px_24px_rgba(15,61,52,0.45)] flex items-center justify-center cursor-pointer transition-all group no-print"
      title={lang === 'ur' ? 'AI صَرْفی استاد سے پوچھیں' : 'Ask AI Sarf Tutor'}
    >
      <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 group-hover:rotate-12 transition-transform" />
    </button>
  );
}
