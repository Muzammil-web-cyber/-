import { Mail } from 'lucide-react';

export const WHATSAPP_URL = 'https://wa.me/923085035128';
export const WHATSAPP_DISPLAY_NUMBER = '03085035128';
export const CONTACT_EMAIL = 'maktabesarf@gmail.com';

export function WhatsAppIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.15 1.59 5.95L.06 24l6.3-1.65a11.9 11.9 0 0 0 5.7 1.45h.01c6.55 0 11.89-5.34 11.89-11.9 0-3.18-1.24-6.17-3.44-8.42ZM12.07 21.8h-.01a9.9 9.9 0 0 1-5.04-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.52-5.27c0-5.46 4.44-9.9 9.91-9.9 2.65 0 5.13 1.03 7 2.9a9.84 9.84 0 0 1 2.9 7c0 5.46-4.44 9.9-9.9 9.9Zm5.43-7.42c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.65.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.47-1.75-1.64-2.05-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.42.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35Z" />
    </svg>
  );
}

export function WhatsAppBadgeIcon({ sizeClass = 'w-5 h-5', iconClass = 'w-3 h-3' }: { sizeClass?: string; iconClass?: string }) {
  return (
    <span
      className={`${sizeClass} rounded-full bg-[#25D366] text-white inline-flex items-center justify-center shrink-0 shadow-xs`}
      aria-hidden="true"
    >
      <WhatsAppIcon className={iconClass} />
    </span>
  );
}

export function FloatingWhatsAppButton() {
  return (
    <a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp"
      title="رابطہ کریں (WhatsApp)"
      className="fixed bottom-5 start-5 z-40 no-print w-13 h-13 rounded-full bg-[#25D366] hover:bg-[#1FB858] text-white shadow-lg hover:shadow-xl transition-all hover:scale-105 flex items-center justify-center"
    >
      <WhatsAppIcon className="w-7 h-7" />
    </a>
  );
}

export function InlineWhatsAppLink({ label = WHATSAPP_DISPLAY_NUMBER }: { label?: string }) {
  return (
    <a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`WhatsApp ${WHATSAPP_DISPLAY_NUMBER}`}
      className="inline-flex items-center gap-1.5 text-[#1A8A45] hover:text-[#156D37] font-semibold transition-colors"
    >
      <WhatsAppBadgeIcon sizeClass="w-4 h-4" iconClass="w-2.5 h-2.5" />
      <span dir="ltr" className="tabular-nums">{label}</span>
    </a>
  );
}

export function OwnerContactLinks({
  variant = 'footer',
  showUrduPrefix = false,
}: {
  variant?: 'auth' | 'footer';
  showUrduPrefix?: boolean;
}) {
  if (variant === 'auth') {
    return (
      <div
        dir="ltr"
        className="inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 px-3.5 py-1.5 rounded-2xl bg-[#0B3D2E]/65 border border-[#C9A227]/35 text-[11.5px] font-ui text-white/90 shadow-xs"
      >
        <a
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`WhatsApp ${WHATSAPP_DISPLAY_NUMBER}`}
          className="inline-flex items-center gap-1.5 font-semibold text-[#A7F3C5] hover:text-white transition-colors tabular-nums"
        >
          <WhatsAppBadgeIcon sizeClass="w-4 h-4" iconClass="w-2.5 h-2.5" />
          <span>{WHATSAPP_DISPLAY_NUMBER}</span>
        </a>
        <span className="text-[#C9A227]/60" aria-hidden="true">·</span>
        <a
          href={`mailto:${CONTACT_EMAIL}`}
          className="inline-flex items-center gap-1.5 font-medium text-[#F5D77A] hover:text-white transition-colors"
        >
          <Mail className="w-3.5 h-3.5 text-[#C9A227] shrink-0" />
          <span>Contact us: {CONTACT_EMAIL}</span>
        </a>
      </div>
    );
  }

  return (
    <div className="inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 px-3 py-1 rounded-2xl bg-[#FFFDF8] dark:bg-[#10201C] border border-[#E2DAC6] dark:border-[#243B35] text-xs font-ui">
      {showUrduPrefix && (
        <span className="font-editorial font-bold text-[#0B3D2E] dark:text-[#F2D58C]">
          برائے رابطہ:
        </span>
      )}
      <a
        href={WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`WhatsApp ${WHATSAPP_DISPLAY_NUMBER}`}
        className="inline-flex items-center gap-1.5 font-semibold text-[#156D37] dark:text-[#84E1A7] hover:underline transition-colors tabular-nums"
      >
        <WhatsAppBadgeIcon sizeClass="w-4 h-4" iconClass="w-2.5 h-2.5" />
        <span dir="ltr">{WHATSAPP_DISPLAY_NUMBER}</span>
      </a>
      <span className="text-[#C9A227]" aria-hidden="true">·</span>
      <a
        href={`mailto:${CONTACT_EMAIL}`}
        dir="ltr"
        className="inline-flex items-center gap-1.5 font-semibold text-[#0B3D2E] dark:text-[#F2D58C] hover:underline transition-colors"
      >
        <Mail className="w-3.5 h-3.5 text-[#9A7418] dark:text-[#C9A227] shrink-0" />
        <span>Contact us: {CONTACT_EMAIL}</span>
      </a>
    </div>
  );
}

