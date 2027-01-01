import { useEffect, useState } from 'react';
import { Award, CalendarDays, Crown, Printer, ShieldCheck, Star, Sun, Trophy } from 'lucide-react';
import {
  fetchFeaturedStudents,
  fetchStudentCertificateRequest,
  isWeekendDisplayDay,
  submitCertificateRequest,
} from '../lib/firestoreService';
import { TOTAL_REQUIRED_MODULES } from '../data/curriculum';
import { NextWeekCountdown } from './NextWeekCountdown';
import type { AppLanguage, UIStrings } from '../lib/i18n';
import { getSealLabel, SCHOLAR_RANKS } from '../lib/ranks';
import type {
  AppView,
  CertificateRequest,
  FeaturedStudent,
  ObjectiveAttempt,
  UserProfile,
  WrittenSubmission,
} from '../types/sarf';

const SEAL_IMG = '/src/assets/images/seal_scholarly_emblem_1797782043697.jpg';

export function StandingsView({
  user,
  isTeacher = false,
  lang = 'ur',
  t,
  onSignIn,
  onNavigate,
}: {
  user: UserProfile | null;
  isTeacher?: boolean;
  lang?: AppLanguage;
  t?: UIStrings;
  onSignIn: () => void;
  onNavigate?: (view: AppView) => void;
}) {
  const [featured, setFeatured] = useState<FeaturedStudent[]>([]);
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    fetchFeaturedStudents()
      .then(setFeatured)
      .catch(() => setFeatured([]))
      .finally(() => setLoading(false));
  }, [user?.uid]);

  const champion = featured.find((f) => f.position === 1) ?? featured[0] ?? null;
  const others = champion ? featured.filter((f) => f.id !== champion.id) : [];
  const weekendLive = isWeekendDisplayDay(now);
  const dir = t?.dir ?? 'rtl';

  return (
    <div dir={dir} className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 pb-20 space-y-8 page-enter">
      {/* Header Banner */}
      <div className="maktab-hero p-6 sm:p-9 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2 rounded-2xl border border-[#F2D58C]/20"
        />
        <div className="relative z-10 space-y-1.5">
          <p className="text-xs text-[#F5D77A] font-semibold">
            {lang === 'ur'
              ? 'استادِ محترم کے نامزد کردہ ہفتہ وار نمایاں طالب علم'
              : 'Weekly featured students nominated by the teacher'}
          </p>
          <h1 className="font-editorial text-2xl sm:text-4xl font-bold text-white">
            {lang === 'ur' ? 'نمایاں طالب علم، انوارِ علم اور مہریں' : 'Top Students, Knowledge Lights & Seals'}
          </h1>
        </div>
        <div className="relative z-10 flex items-center gap-3 shrink-0">
          {isTeacher && onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('teacher')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-white/12 hover:bg-white/22 border border-[#F5D77A]/45 text-xs font-bold text-[#FFF4CE] cursor-pointer transition-colors"
            >
              <ShieldCheck className="w-4 h-4 text-[#F5D77A]" />
              <span>{lang === 'ur' ? 'مکمل فہرست و نامزدگی' : 'Manage'}</span>
            </button>
          )}
          <div className="w-14 h-14 rounded-2xl gold-seal-3d flex items-center justify-center text-[#0B2822] shrink-0">
            <Trophy className="w-7 h-7" strokeWidth={1.8} />
          </div>
        </div>
      </div>

      {/* Live Countdown to Sunday 00:00 Pakistan Time */}
      <NextWeekCountdown now={now} />

      {/* Teacher-Nominated Weekly Top Students Section */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Crown className="w-5 h-5 text-[#C9A227] dark:text-[#E5BC5E]" />
            <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#0B3D2E] dark:text-[#F0ECE1]">
              {lang === 'ur' ? 'اس ہفتے کے نمایاں طالب علم' : 'This Week’s Featured Students'}
            </h2>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold border ${
              weekendLive
                ? 'bg-[#E8F2EE] dark:bg-[#193B33] border-[#0B3D2E]/25 text-[#0B3D2E] dark:text-[#A9DFCE]'
                : 'bg-[#FAF3DC] dark:bg-[#2C2312] border-[#C9A227]/45 text-[#8A651E] dark:text-[#F2D58C]'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5 shrink-0" />
            <span>
              {lang === 'ur'
                ? weekendLive
                  ? 'اتوار 12:00 AM تا اتوار رات (PKT): ڈسپلے پر فعال'
                  : 'اتوار 12:00 AM / ہفتہ رات 12:00 بجے (00:00 PKT) سے ہوم ڈسپلے پر'
                : weekendLive
                  ? 'Sunday Display Active (Sun 00:00 PKT)'
                  : 'Announced Sun 12:00 AM PKT'}
            </span>
          </span>
        </div>

        {!user ? (
          <div className="maktab-card p-8 text-center space-y-3">
            <p className="text-sm text-[#52615B] dark:text-[#C5D1CC]">
              {lang === 'ur'
                ? 'اس ہفتے کے نامزد نمایاں طالب علم دیکھنے کے لیے سائن ان کریں۔'
                : 'Sign in to view this week’s teacher-nominated featured students.'}
            </p>
            <button
              type="button"
              onClick={onSignIn}
              className="maktab-btn-primary px-5 py-2.5 text-xs cursor-pointer"
            >
              {lang === 'ur' ? 'سائن ان کریں' : 'Sign In'}
            </button>
          </div>
        ) : loading ? (
          <div className="maktab-card p-10 text-center text-sm text-[#52615B] dark:text-[#C5D1CC]">
            {lang === 'ur' ? 'نمایاں طالب علم لوڈ ہو رہے ہیں...' : 'Loading featured students...'}
          </div>
        ) : !champion ? (
          <div className="maktab-card p-10 text-center space-y-2.5">
            <Trophy className="w-10 h-10 text-[#C9A227]/80 mx-auto" strokeWidth={1.5} />
            <p className="font-editorial text-xl font-bold text-[#0B3D2E] dark:text-[#F0ECE1]">
              {lang === 'ur'
                ? 'اس ہفتے کا اعلان جلد متوقع ہے'
                : 'No featured students nominated yet'}
            </p>
            <p className="text-sm text-[#52615B] dark:text-[#C5D1CC] max-w-md mx-auto leading-[2]">
              {lang === 'ur'
                ? 'اس ہفتے ابھی استادِ محترم کی طرف سے کوئی نمایاں طالب علم نامزد نہیں کیا گیا۔ محنت جاری رکھیں، شاید اگلی پہلی پوزیشن آپ کی ہو!'
                : 'The teacher has not nominated featured students for this week yet. Keep studying hard!'}
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Ornate 1st Position Celebration Card */}
            <div className="relative rounded-3xl overflow-hidden border-2 border-[#D4AF5A] shadow-xl bg-gradient-to-br from-[#0B352D] via-[#0F3D34] to-[#1B4A3E] text-white p-6 sm:p-10 text-center">
              {/* Decorative inner border frame */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-2.5 sm:inset-3.5 rounded-2xl border border-[#F2D58C]/40"
              />
              {/* Soft radial gold glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-80 h-44 rounded-full bg-[#D4AF5A]/20 blur-3xl"
              />

              <div className="relative z-10 flex flex-col items-center space-y-4">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full gold-seal-3d flex items-center justify-center text-[#0B2822] shadow-lg ring-4 ring-[#F2D58C]/35">
                  <Crown className="w-8 h-8 sm:w-10 sm:h-10" strokeWidth={1.8} />
                </div>

                <div className="space-y-1">
                  <p className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#F5E0A3]">
                    <Star className="w-3.5 h-3.5 fill-[#F5E0A3]" />
                    <span>
                      {lang === 'ur'
                        ? 'اس ہفتے پہلی پوزیشن حاصل کرنے والے'
                        : 'First Position This Week'}
                    </span>
                    <Star className="w-3.5 h-3.5 fill-[#F5E0A3]" />
                  </p>
                  {champion.weekLabel && (
                    <p className="text-[11px] sm:text-xs text-[#C7DDD6]">
                      {champion.weekLabel}
                    </p>
                  )}
                </div>

                <div className="px-6 py-3 sm:px-10 sm:py-4 rounded-2xl bg-gradient-to-l from-[#D4AF5A]/20 via-[#F2D58C]/25 to-[#D4AF5A]/20 border border-[#F2D58C]/50 shadow-inner">
                  <p dir="ltr" className="font-ui text-3xl sm:text-5xl font-bold text-[#FFF4CE] leading-[1.35] tracking-wide">
                    Student · Rank #{champion.position || 1}
                  </p>
                </div>

                {champion.note && (
                  <p className="text-xs sm:text-sm text-[#EAF2EF] max-w-xl leading-[2.05]">
                    «{champion.note}»
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-center gap-3 pt-1 text-xs sm:text-sm">
                  {champion.rankTitle && (
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/10 border border-white/15 text-[#F2D58C] font-bold">
                      <Award className="w-4 h-4" />
                      <span>{champion.rankTitle}</span>
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/10 border border-white/15 text-[#F5E4BE] font-bold tabular-nums">
                    <Sun className="w-4 h-4 text-[#F2D58C]" />
                    <span>
                      {champion.knowledgeLights} {lang === 'ur' ? 'انوارِ علم' : 'Lights'}
                    </span>
                  </span>
                </div>
              </div>
            </div>

            {/* Additional Teacher-Nominated Featured Students */}
            {others.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {others.map((st) => (
                  <div
                    key={st.id}
                    className="maktab-card-gold p-5 flex items-start gap-4"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-[#0B3D2E] text-[#F2D58C] flex flex-col items-center justify-center shrink-0 font-bold shadow-xs">
                      <Trophy className="w-4 h-4 mb-0.5" />
                      <span className="text-[11px] leading-none tabular-nums">
                        {st.position}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p dir="ltr" className="font-ui text-xl font-bold text-[#1A211F] dark:text-[#FFF4D6] leading-snug">
                          Student · Rank #{st.position}
                        </p>
                        <span className="text-xs font-bold text-[#7A5917] dark:text-[#F2D58C] tabular-nums inline-flex items-center gap-1">
                          <Sun className="w-3.5 h-3.5" />
                          {st.knowledgeLights}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-[#0F3D34] dark:text-[#A9DFCE]">
                        {lang === 'ur' ? `پوزیشن ${st.position}` : `Position ${st.position}`}
                        {st.rankTitle ? ` · ${st.rankTitle}` : ''}
                      </p>
                      {st.note && (
                        <p className="text-xs text-[#525E59] dark:text-[#C5D1CC] leading-[1.9]">
                          {st.note}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <p className="text-center text-xs text-[#525E59] dark:text-[#A8B6B0] leading-[1.9]">
              {lang === 'ur'
                ? 'یہ فہرست صرف استادِ محترم کی نامزد کردہ ہے اور ہر ہفتہ و اتوار کو ہوم ڈسپلے پر بھی نمایاں رہتی ہے۔'
                : 'This list displays only teacher-nominated students and is highlighted on the home screen every Saturday and Sunday.'}
            </p>
          </div>
        )}
      </section>

      {/* Scholarly Ladder */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {SCHOLAR_RANKS.map((r) => {
          const achieved = (user?.knowledgeLights ?? 0) >= r.minLights;
          return (
            <div
              key={r.id}
              className={`rounded-2xl p-4 border text-center space-y-1 transition-all ${
                achieved
                  ? 'bg-[#E8F2EE] dark:bg-[#183830] border-[#C9A227]/65 text-[#0B3D2E] dark:text-[#F2D58C] star-pop'
                  : 'maktab-card text-[#52615B] dark:text-[#A8B6B0]'
              }`}
            >
              <p className="font-editorial text-base sm:text-lg font-bold">{r.title}</p>
              <p className="text-[11px] tabular-nums">{r.minLights}+</p>
            </div>
          );
        })}
      </div>

      {/* Interactive Milestone Badges */}
      <section className="space-y-4 pt-2">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-[#C9A227] dark:text-[#E5BC5E]" />
          <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#1A211F] dark:text-[#F0ECE1]">
            {lang === 'ur' ? 'خصوصی تمغے اور تعلیمی بیجز' : 'Milestone Achievement Badges'}
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              id: 'badge_sarf_master',
              title: lang === 'ur' ? 'ماہرِ صرف' : 'Sarf Master',
              desc: lang === 'ur' ? '100+ انوارِ علم مکمل کرنے پر' : 'Achieved 100+ Knowledge Lights',
              unlocked: (user?.knowledgeLights ?? 0) >= 100,
            },
            {
              id: 'badge_rule_guardian',
              title: lang === 'ur' ? 'حافظِ قوانین' : 'Rule Guardian',
              desc: lang === 'ur' ? 'صرفی قوانین کے باب مکمل کرنے پر' : 'Completed Rules Stage',
              unlocked: user?.completedChapters?.includes('rules_level_complete') || (user?.knowledgeLights ?? 0) >= 50,
            },
            {
              id: 'badge_voice_pro',
              title: lang === 'ur' ? 'صوتی قاری' : 'Voice Recitation Pro',
              desc: lang === 'ur' ? 'صوتی مشقیں اور ریکارڈنگ بھیجنے پر' : 'Submitted Audio Practice',
              unlocked: (user?.earnedSeals?.length ?? 0) >= 1,
            },
            {
              id: 'badge_scholar',
              title: lang === 'ur' ? 'ممتاز طالب علم' : 'Distinguished Scholar',
              desc: lang === 'ur' ? 'روزانہ سوالات اور کوئز میں کامیابی پر' : 'Daily Quiz & Quiz Excellence',
              unlocked: (user?.completedChapters?.length ?? 0) >= 3,
            },
          ].map((b) => (
            <div
              key={b.id}
              className={`p-4 rounded-2xl border text-center space-y-1.5 transition-all ${
                b.unlocked
                  ? 'bg-[#E8F2EE] dark:bg-[#183830] border-[#C9A227]/70 text-[#0B3D2E] dark:text-[#F2D58C] shadow-sm'
                  : 'maktab-card opacity-60 text-[#52615B] dark:text-[#A8B6B0]'
              }`}
            >
              <div className="w-10 h-10 rounded-full mx-auto gold-seal-3d flex items-center justify-center text-[#0B2822] text-sm font-bold">
                {b.unlocked ? '★' : '🔒'}
              </div>
              <p className="font-editorial text-base font-bold">{b.title}</p>
              <p className="text-[11px] leading-relaxed">{b.desc}</p>
              <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${b.unlocked ? 'bg-[#0B3D2E] text-[#F2D58C]' : 'bg-[#E2DAC6] text-[#52615B]'}`}>
                {b.unlocked ? (lang === 'ur' ? 'حاصل کر لیا' : 'Unlocked') : (lang === 'ur' ? 'مقفل' : 'Locked')}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Earned Seals Gallery */}
      {user && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-[#A67C2E] dark:text-[#E5BC5E]" />
            <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#1A211F] dark:text-[#F0ECE1]">
              {lang === 'ur'
                ? `آپ کی حاصل کردہ مہریں (${user.earnedSeals?.length ?? 0})`
                : `Your Earned Seals (${user.earnedSeals?.length ?? 0})`}
            </h2>
          </div>
          {!user.earnedSeals || user.earnedSeals.length === 0 ? (
            <div className="glass-card border border-[#E6DAC0] dark:border-[#243B35] rounded-xl p-6 text-sm text-[#525E59] dark:text-[#C5D1CC]">
              {lang === 'ur' ? (
                <>
                  کسی بھی باب کا معروضی حصہ (کم از کم <span className="ltr-frac font-bold">5/5 (90%)</span>) مکمل کر کے اپنی پہلی مہرِ زمردی یا مہرِ طلائی حاصل کریں۔
                </>
              ) : (
                'Complete any chapter objective exam with 90% or higher to earn your first Emerald or Gold seal.'
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {user.earnedSeals.map((sid) => {
                const meta = getSealLabel(sid);
                return (
                  <div
                    key={sid}
                    className={`rounded-xl p-4 border text-center space-y-1.5 seal-stamp ${
                      meta.tier === 'gold'
                        ? 'bg-[#F7F1E3] dark:bg-[#332712] border-[#A67C2E]/50 text-[#7a5a1d] dark:text-[#F2D58C]'
                        : 'bg-[#E7F0ED] dark:bg-[#193B33] border-[#0F3D34]/35 text-[#0F3D34] dark:text-[#A9DFCE]'
                    }`}
                  >
                    <Award className="w-6 h-6 mx-auto" strokeWidth={1.6} />
                    <p className="text-xs font-bold">{meta.title}</p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export function CertificateView({
  user,
  attempts = [],
  submissions = [],
  onSignIn,
  onNavigate,
}: {
  user: UserProfile | null;
  attempts?: ObjectiveAttempt[];
  submissions?: WrittenSubmission[];
  onSignIn: () => void;
  onNavigate?: (view: AppView) => void;
}) {
  const [sealFailed, setSealFailed] = useState(false);
  const [certReq, setCertReq] = useState<CertificateRequest | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    fetchStudentCertificateRequest(user.uid)
      .then(setCertReq)
      .catch(() => setCertReq(null))
      .finally(() => setLoading(false));
  }, [user?.uid]);

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 page-enter">
        <div className="maktab-card p-10 text-center space-y-4">
          <Award className="w-10 h-10 text-[#C9A227] dark:text-[#E5BC5E] mx-auto" strokeWidth={1.5} />
          <h1 className="font-editorial text-3xl font-bold text-[#0B3D2E] dark:text-[#F0ECE1]">
            Official Examination Certificate
          </h1>
          <p className="text-sm text-[#52615B] dark:text-[#C5D1CC] max-w-md mx-auto leading-[2]">
            سند خودکار تیار ہوتی ہے اور استاد کی منظوری کے بعد یہاں شائع ہوتی ہے۔ پہلے امتحانات مکمل کریں اور سائن ان کریں۔
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="maktab-btn-primary px-6 py-2.5 text-sm font-ui cursor-pointer"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  const completedCount = user.completedChapters?.length ?? 0;
  const requiredChapters = TOTAL_REQUIRED_MODULES;
  const isEligible = completedCount >= requiredChapters;

  const totalPossible = attempts.reduce((sum, a) => sum + (a.total || 10), 0);
  const avgScore =
    totalPossible > 0
      ? Math.round((attempts.reduce((sum, a) => sum + a.score, 0) / totalPossible) * 100)
      : 0;
  const approvedWritten = new Set(
    submissions.filter((s) => s.status === 'approved').map((s) => s.questionId)
  ).size;

  const handleRequestCertificate = async () => {
    setSubmitting(true);
    setMessage(null);
    try {
      const saved = await submitCertificateRequest({
        profile: user,
        avgQuizScore: avgScore,
        approvedWritten,
        existingStatus: certReq?.status ?? null,
      });
      setCertReq(saved);
      setMessage({
        type: 'ok',
        text: 'آپ کی سند کی درخواست استاد کو ارسال کر دی گئی ہے۔ منظوری کے بعد انگریزی سند آپ کے Inbox میں موصول ہو جائے گی۔',
      });
    } catch {
      setMessage({
        type: 'err',
        text: 'درخواست جمع نہیں ہو سکی۔ براہِ کرم دوبارہ کوشش کریں۔',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center text-sm text-[#525E59] dark:text-[#C5D1CC] font-ui">
        Loading certificate status...
      </div>
    );
  }

  if (certReq?.status === 'approved') {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 pb-20 space-y-6 page-enter">
        <div className="flex flex-wrap items-center justify-between gap-4 no-print">
          <div className="font-ui text-left" dir="ltr">
            <p className="text-xs text-[#0F3D34] dark:text-[#9CE0C9] font-semibold">
              Verified &amp; Approved Certificate
            </p>
            <h1 className="text-2xl font-bold text-[#1A211F] dark:text-[#F0ECE1]">
              Official Board Certificate
            </h1>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0F3D34] text-white text-sm font-ui font-semibold rounded-lg hover:bg-[#175246] transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save PDF</span>
          </button>
        </div>

        <div
          dir="ltr"
          className="print-certificate bg-[#FFFEFB] text-[#1A211F] border-[3px] border-[#0F3D34] rounded-md p-3 sm:p-5 shadow-md font-ui"
        >
          <div className="border-[1.5px] border-[#A67C2E] p-6 sm:p-12 relative">
            <div className="border border-[#DED9CC] p-6 sm:p-10">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#DED9CC]">
                <div className="text-left">
                  <p className="text-xs uppercase tracking-[0.22em] text-[#A67C2E] font-bold">
                    Official Examination Board
                  </p>
                  <p className="text-2xl sm:text-3xl font-bold text-[#0F3D34] tracking-tight">
                    MAKTAB-E-SARF
                  </p>
                  <p className="text-xs text-[#525E59]">
                    Academy of Classical Arabic Morphology
                  </p>
                </div>
                <div className="text-right font-mono text-xs text-[#525E59]">
                  <p className="uppercase tracking-wider text-[10px]">Serial No.</p>
                  <p className="font-bold text-[#0F3D34] text-sm">{certReq.serialNumber}</p>
                </div>
              </div>

              <div className="text-center space-y-4 py-8">
                <p className="text-xs uppercase tracking-[0.28em] text-[#A67C2E] font-semibold">
                  Certificate of Academic Achievement
                </p>
                <p className="text-sm text-[#525E59] italic">
                  This is to officially certify that
                </p>
                <p
                  className="text-3xl sm:text-5xl font-bold text-[#1A211F] border-b-2 border-[#A67C2E]/60 pb-2 px-8 inline-block"
                  style={{ fontFamily: 'Georgia, Cambria, "Times New Roman", serif' }}
                >
                  {certReq.studentName}
                </p>
                {certReq.username && (
                  <p className="text-xs font-mono text-[#525E59]">
                    Candidate ID: @{certReq.username}
                  </p>
                )}
                <p className="text-sm sm:text-base text-[#343E3B] max-w-2xl mx-auto leading-relaxed pt-2">
                  has successfully completed all prescribed examinations, practical verb conjugations,
                  and written evaluations under the{' '}
                  <strong className="text-[#0F3D34]">Maktab-e-Sarf Examination Board</strong>{' '}
                  and is hereby awarded this certificate with the grade of{' '}
                  <strong className="text-[#0F3D34]">{certReq.grade || 'Passed with Merit'}</strong>.
                </p>
              </div>

              <div className="max-w-2xl mx-auto mt-8 border border-[#DED9CC] rounded-md overflow-hidden">
                <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#DED9CC] text-center bg-[#F9F7F1]">
                  <div className="p-3.5">
                    <p className="text-[10px] uppercase tracking-wider text-[#525E59]">Modules Passed</p>
                    <p className="text-lg font-bold text-[#0F3D34] tabular-nums">{certReq.chaptersCompleted} / {TOTAL_REQUIRED_MODULES}</p>
                  </div>
                  <div className="p-3.5">
                    <p className="text-[10px] uppercase tracking-wider text-[#525E59]">Average Score</p>
                    <p className="text-lg font-bold text-[#0F3D34] tabular-nums">{certReq.avgQuizScore}%</p>
                  </div>
                  <div className="p-3.5">
                    <p className="text-[10px] uppercase tracking-wider text-[#525E59]">Written Verified</p>
                    <p className="text-lg font-bold text-[#0F3D34] tabular-nums">{certReq.approvedWritten}</p>
                  </div>
                  <div className="p-3.5">
                    <p className="text-[10px] uppercase tracking-wider text-[#525E59]">Final Grade</p>
                    <p className="text-sm font-bold text-[#A67C2E] leading-tight pt-1">
                      {certReq.grade || 'Merit'}
                    </p>
                  </div>
                </div>
              </div>

              {certReq.teacherNote && (
                <p className="text-xs text-center text-[#525E59] italic mt-5 max-w-xl mx-auto">
                  Examiner&apos;s Remark: &ldquo;{certReq.teacherNote}&rdquo;
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 items-end gap-8 mt-12 pt-6 border-t border-[#DED9CC]/70 text-center">
                <div className="space-y-1.5">
                  <div className="w-40 mx-auto border-b border-[#1A211F] pb-1 font-mono text-xs text-[#525E59]">
                    {certReq.issuedAt}
                  </div>
                  <p className="text-[11px] uppercase tracking-wider text-[#525E59]">
                    Date of Conferment
                  </p>
                </div>

                <div className="flex flex-col items-center seal-stamp">
                  {!sealFailed ? (
                    <img
                      src={SEAL_IMG}
                      alt="Official Board Seal"
                      referrerPolicy="no-referrer"
                      onError={() => setSealFailed(true)}
                      className="w-20 h-20 rounded-full object-cover border-2 border-[#A67C2E] shadow-md"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-full gold-seal-3d flex items-center justify-center text-[#0B2822]">
                      <Award className="w-9 h-9" />
                    </div>
                  )}
                  <p className="text-[10px] uppercase tracking-widest text-[#A67C2E] font-bold mt-1.5">
                    Official Seal
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div
                    className="w-44 mx-auto border-b border-[#1A211F] pb-1 text-base text-[#0F3D34] italic"
                    style={{ fontFamily: 'Georgia, Cambria, "Times New Roman", serif' }}
                  >
                    Controller of Exams
                  </div>
                  <p className="text-[11px] uppercase tracking-wider text-[#525E59]">
                    Maktab-e-Sarf Board
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 pb-20 space-y-6 page-enter">
      <div className="maktab-card p-8 sm:p-10 text-center space-y-5">
        <div
          className={`w-16 h-16 rounded-full mx-auto flex items-center justify-center ${
            certReq?.status === 'pending'
              ? 'bg-[#FAF3DC] dark:bg-[#332712] text-[#C9A227] dark:text-[#F2D58C]'
              : certReq?.status === 'rejected'
                ? 'bg-[#FAF0F0] dark:bg-[#3A1E1E] text-[#9A3434] dark:text-[#F09A9A]'
                : isEligible
                  ? 'gold-seal-3d text-[#0B2822]'
                  : 'bg-[#F2EDE1] dark:bg-[#192824] text-[#52615B] dark:text-[#A8B6B0]'
          }`}
        >
          <Award className="w-8 h-8" strokeWidth={1.6} />
        </div>

        <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#0B3D2E] dark:text-[#F0ECE1]">
          اعزازی سند کی صورتحال
        </h1>

        <p className="text-sm sm:text-base text-[#52615B] dark:text-[#C5D1CC] max-w-lg mx-auto leading-[2.1]">
          {certReq?.status === 'pending'
            ? 'آپ کی خودکار تیار شدہ سند استاد کو موصول ہو چکی ہے اور منظوری کے مرحلے میں ہے۔ جیسے ہی استاد منظور کریں گے، مہر لگی سند یہاں شائع ہو جائے گی۔'
            : certReq?.status === 'rejected'
              ? `استاد کی طرف سے سند کی درخواست پر نظرِ ثانی کا مشورہ ملا ہے۔ ${certReq.teacherNote || ''}`
              : isEligible
                ? 'ماشاءاللہ! آپ نے تمام نصابی امتحانات مکمل کر لیے ہیں۔ آپ کی سند تیار ہے، نیچے بٹن دبا کر استاد کی منظوری کے لیے ارسال کریں۔'
                : 'سند تمام درجات کے امتحانات مکمل ہونے پر خودکار تیار ہوتی ہے، جسے صرف استاد منظور کرتے ہیں۔'}
        </p>

        <div className="max-w-md mx-auto maktab-inset p-5 space-y-3">
          <div className="flex items-center justify-between text-xs sm:text-sm tabular-nums">
            <span className="text-[#52615B] dark:text-[#A8B6B0]">مکمل شدہ امتحانات</span>
            <strong className="text-[#0B3D2E] dark:text-[#A9DFCE] ltr-frac">
              {completedCount}/{requiredChapters}
            </strong>
          </div>
          <div className="w-full h-2.5 bg-[#E2DAC6] dark:bg-[#243B35] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#0B3D2E] dark:bg-[#E5BC5E] rounded-full transition-all"
              style={{ width: `${Math.min(100, Math.round((completedCount / requiredChapters) * 100))}%` }}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 pt-2 text-xs text-[#52615B] dark:text-[#C5D1CC] tabular-nums">
            <span>
              اوسط اسکور: <strong className="text-[#16221E] dark:text-[#F0ECE1]">{avgScore}%</strong>
            </span>
            <span>
              منظور شدہ مشقیں:{' '}
              <strong className="text-[#16221E] dark:text-[#F0ECE1]">{approvedWritten}</strong>
            </span>
          </div>
        </div>

        {message && (
          <div
            className={`max-w-md mx-auto px-4 py-3 rounded-2xl text-sm ${
              message.type === 'ok'
                ? 'bg-[#E8F2EE] dark:bg-[#193B33] text-[#0B3D2E] dark:text-[#A9DFCE] border border-[#0B3D2E]/20'
                : 'bg-[#FAF0F0] dark:bg-[#3A1E1E] text-[#9A3434] dark:text-[#F09A9A] border border-[#9A3434]/30'
            }`}
          >
            {message.text}
          </div>
        )}

        {certReq?.status === 'pending' ? (
          <div className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#FAF3DC] dark:bg-[#332712] text-[#8A651E] dark:text-[#F2D58C] text-xs sm:text-sm font-semibold rounded-2xl border border-[#C9A227]/40">
            <span>زیرِ جائزہ · استاد کی منظوری کا انتظار ہے</span>
          </div>
        ) : isEligible ? (
          <button
            type="button"
            onClick={handleRequestCertificate}
            disabled={submitting}
            className="maktab-btn-primary px-7 py-3 disabled:opacity-60 text-sm cursor-pointer"
          >
            {submitting
              ? 'درخواست ارسال ہو رہی ہے...'
              : certReq?.status === 'rejected'
                ? 'دوبارہ سند منظوری کے لیے ارسال کریں'
                : 'سند منظوری کے لیے ارسال کریں'}
          </button>
        ) : (
          onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('levels')}
              className="maktab-btn-primary px-6 py-2.5 text-sm cursor-pointer"
            >
              درجات اور امتحانات کی طرف جائیں
            </button>
          )
        )}
      </div>
    </div>
  );
}
