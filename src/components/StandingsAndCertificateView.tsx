import { useEffect, useState } from 'react';
import { Award, Printer, Sun, Trophy } from 'lucide-react';
import {
  fetchLeaderboard,
  fetchStudentCertificateRequest,
  submitCertificateRequest,
} from '../lib/firestoreService';
import { TOTAL_REQUIRED_MODULES } from '../data/curriculum';
import { getSealLabel, SCHOLAR_RANKS } from '../lib/ranks';
import type {
  AppView,
  CertificateRequest,
  LeaderboardEntry,
  ObjectiveAttempt,
  UserProfile,
  WrittenSubmission,
} from '../types/sarf';

const SEAL_IMG = '/src/assets/images/seal_scholarly_emblem_1797782043697.jpg';

export function StandingsView({
  user,
  onSignIn,
}: {
  user: UserProfile | null;
  onSignIn: () => void;
}) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    fetchLeaderboard()
      .then(setEntries)
      .catch(() => setEntries([]))
      .finally(() => setLoading(false));
  }, [user?.uid]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 pb-20 space-y-10">
      <div className="bg-gradient-to-l from-[#6B4E16] via-[#7E5D1E] to-[#563E10] text-white rounded-2xl p-7 sm:p-9 shadow-sm border border-[#A67C2E]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs text-[#F5E4BE]">سکے یا پوائنٹس کے بجائے علمی محنت کی ترتیب</p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-white">
            🏆 درجہ بندی، انوارِ علم اور مہریں
          </h1>
        </div>
        <div className="w-14 h-14 rounded-2xl bg-white/10 border border-[#F5E4BE]/30 flex items-center justify-center shrink-0">
          <Trophy className="w-7 h-7 text-[#F5E4BE]" strokeWidth={1.6} />
        </div>
      </div>

      {/* Scholarly Ladder */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {SCHOLAR_RANKS.map((r) => {
          const achieved = (user?.knowledgeLights ?? 0) >= r.minLights;
          return (
            <div
              key={r.id}
              className={`rounded-xl p-4 border text-center space-y-1 ${
                achieved
                  ? 'bg-[#E7F0ED] border-[#0F3D34]/40 text-[#0F3D34]'
                  : 'bg-white border-[#DED9CC] text-[#525E59]'
              }`}
            >
              <p className="font-editorial text-lg font-bold">{r.title}</p>
              <p className="text-[11px] tabular-nums">{r.minLights}+ انوار</p>
            </div>
          );
        })}
      </div>

      {/* Earned Seals Gallery */}
      {user && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-[#A67C2E]" />
            <h2 className="font-editorial text-2xl font-bold text-[#1A211F]">
              آپ کی حاصل کردہ مہریں ({user.earnedSeals?.length ?? 0})
            </h2>
          </div>
          {!user.earnedSeals || user.earnedSeals.length === 0 ? (
            <div className="bg-white border border-[#E6DAC0] rounded-xl p-6 text-sm text-[#525E59]">
              کسی بھی باب کا معروضی حصہ (کم از کم <span className="ltr-frac font-bold">5/5 (90%)</span>) مکمل کر کے اپنی پہلی مہرِ زمردی یا مہرِ طلائی حاصل کریں۔
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {user.earnedSeals.map((sid) => {
                const meta = getSealLabel(sid);
                return (
                  <div
                    key={sid}
                    className={`rounded-xl p-4 border text-center space-y-1.5 ${
                      meta.tier === 'gold'
                        ? 'bg-[#F7F1E3] border-[#A67C2E]/50 text-[#7a5a1d]'
                        : 'bg-[#E7F0ED] border-[#0F3D34]/35 text-[#0F3D34]'
                    }`}
                  >
                    <Award className="w-6 h-6 mx-auto" strokeWidth={1.5} />
                    <p className="text-xs font-bold">{meta.title}</p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Live Standings Table */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-[#A67C2E]" />
          <h2 className="font-editorial text-2xl font-bold text-[#1A211F]">
            نمایاں طلباء کی فہرست
          </h2>
        </div>

        {!user ? (
          <div className="bg-white border border-[#DED9CC] rounded-xl p-8 text-center space-y-3">
            <p className="text-sm text-[#525E59]">
              درجہ بندی دیکھنے اور اپنا مقام شامل کرنے کے لیے سائن ان کریں۔
            </p>
            <button
              onClick={onSignIn}
              className="px-5 py-2.5 bg-[#0F3D34] text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              سائن ان کریں
            </button>
          </div>
        ) : loading ? (
          <div className="bg-white border border-[#DED9CC] rounded-xl p-8 text-center text-sm text-[#525E59]">
            فہرست لوڈ ہو رہی ہے...
          </div>
        ) : entries.length === 0 ? (
          <div className="bg-white border border-[#DED9CC] rounded-xl p-8 text-center text-sm text-[#525E59]">
            ابھی کوئی اندراج موجود نہیں۔
          </div>
        ) : (
          <div className="bg-white border border-[#DED9CC] rounded-xl overflow-hidden">
            <div className="scroll-table-wrap">
              <table className="w-full text-sm min-w-[500px]">
                <thead>
                  <tr className="bg-[#F6EEDB] border-b border-[#E3D3AE] text-[#563E10]">
                    <th className="py-3 px-4 text-start font-semibold">درجہ</th>
                    <th className="py-3 px-4 text-start font-semibold">نام</th>
                    <th className="py-3 px-4 text-start font-semibold">علمی مقام</th>
                    <th className="py-3 px-4 text-start font-semibold">مکمل ابواب</th>
                    <th className="py-3 px-4 text-start font-semibold">انوارِ علم</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4]">
                  {entries.map((entry, idx) => (
                    <tr
                      key={entry.uid}
                      className={entry.uid === user.uid ? 'bg-[#E7F0ED]/50' : ''}
                    >
                      <td className="py-3 px-4 font-bold tabular-nums">{idx + 1}</td>
                      <td className="py-3 px-4 font-semibold text-[#1A211F]">
                        {entry.displayName}
                      </td>
                      <td className="py-3 px-4 text-[#0F3D34]">{entry.rankTitle}</td>
                      <td className="py-3 px-4 ltr-frac font-semibold">
                        {entry.chaptersCompleted}/{TOTAL_REQUIRED_MODULES}
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 font-bold text-[#A67C2E] tabular-nums">
                          <Sun className="w-3.5 h-3.5" />
                          {entry.knowledgeLights}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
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
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-[#DED9CC] rounded-2xl p-10 text-center space-y-4">
          <Award className="w-10 h-10 text-[#A67C2E] mx-auto" strokeWidth={1.5} />
          <h1 className="font-editorial text-3xl font-bold text-[#1A211F]">
            📜 Official Examination Certificate
          </h1>
          <p className="text-sm text-[#525E59] max-w-md mx-auto leading-[2]">
            سند براہِ راست ڈاؤنلوڈ نہیں ہوتی۔ پہلے امتحانات مکمل کریں اور سائن ان کر کے استاد کی
            منظوری کی درخواست جمع کروائیں۔
          </p>
          <button
            onClick={onSignIn}
            className="px-6 py-2.5 bg-[#0F3D34] text-white text-sm font-ui font-semibold rounded-lg cursor-pointer"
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
      <div className="max-w-3xl mx-auto px-4 py-20 text-center text-sm text-[#525E59] font-ui">
        Loading certificate status...
      </div>
    );
  }

  // Case 1: Approved by teacher — Render Formal English Examination Board Certificate
  if (certReq && certReq.status === 'approved') {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 pb-20 space-y-6">
        <div
          dir="ltr"
          className="flex flex-wrap items-center justify-between gap-4 no-print font-ui"
        >
          <div>
            <h1 className="text-2xl font-bold text-[#0F3D34]">
              ✅ Official Certificate Approved & Issued
            </h1>
            <p className="text-sm text-[#525E59]">
              Verified Serial No: <strong className="font-mono">{certReq.serialNumber}</strong> ·
              Delivered to your Certificate Inbox
            </p>
          </div>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0F3D34] hover:bg-[#175246] text-white text-sm font-semibold rounded-lg cursor-pointer shadow-sm"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save PDF</span>
          </button>
        </div>

        <div
          dir="ltr"
          lang="en"
          className="print-certificate bg-[#FFFEFA] border-[6px] border-[#0F3D34] rounded-md p-3 sm:p-5 shadow-lg font-ui"
        >
          <div className="border-[2px] border-[#A67C2E] p-1.5 sm:p-2">
            <div className="border border-[#0F3D34]/35 px-6 sm:px-14 py-10 sm:py-14 relative bg-[radial-gradient(circle_at_top,_rgba(166,124,46,0.06),_transparent_55%)]">
              {/* Top Corner Metadata */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs font-mono text-[#525E59] border-b border-[#DED9CC] pb-4 mb-8">
                <span>SERIAL NO: <strong className="text-[#1A211F]">{certReq.serialNumber}</strong></span>
                <span>STATUS: <strong className="text-[#0F3D34]">OFFICIALLY VERIFIED</strong></span>
                <span>DATE OF ISSUE: <strong className="text-[#1A211F]">{certReq.issuedAt}</strong></span>
              </div>

              {/* Board Crest & Header */}
              <div className="text-center space-y-2.5">
                <p className="font-arabic text-xl sm:text-2xl text-[#0F3D34]">
                  بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
                </p>
                <p className="text-xs sm:text-sm font-bold tracking-[0.22em] text-[#A67C2E] uppercase">
                  Board of Arabic Morphology · Maktab-e-Sarf
                </p>
                <h2
                  className="text-3xl sm:text-5xl font-bold text-[#0F3D34] tracking-tight pt-1"
                  style={{ fontFamily: 'Georgia, Cambria, "Times New Roman", serif' }}
                >
                  Certificate of Proficiency
                </h2>
                <p className="text-xs sm:text-sm uppercase tracking-[0.18em] text-[#525E59] pt-1">
                  in Classical Arabic Morphology (Ilm-us-Sarf)
                </p>
              </div>

              {/* Ornamental Divider */}
              <div className="flex items-center justify-center gap-4 my-7">
                <div className="w-24 sm:w-36 h-px bg-[#A67C2E]/60" />
                <Award className="w-6 h-6 text-[#A67C2E]" strokeWidth={1.6} />
                <div className="w-24 sm:w-36 h-px bg-[#A67C2E]/60" />
              </div>

              {/* Candidate Citation */}
              <div className="text-center space-y-4">
                <p className="text-sm sm:text-base text-[#525E59] italic">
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

              {/* Formal Examination Record Table */}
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

              {/* Signatures & Official Seal */}
              <div className="grid grid-cols-1 sm:grid-cols-3 items-end gap-8 mt-12 pt-6 border-t border-[#DED9CC]/70 text-center">
                <div className="space-y-1.5">
                  <div className="w-40 mx-auto border-b border-[#1A211F] pb-1 font-mono text-xs text-[#525E59]">
                    {certReq.issuedAt}
                  </div>
                  <p className="text-[11px] uppercase tracking-wider text-[#525E59]">
                    Date of Conferment
                  </p>
                </div>

                <div className="flex flex-col items-center">
                  {!sealFailed ? (
                    <img
                      src={SEAL_IMG}
                      alt="Official Board Seal"
                      referrerPolicy="no-referrer"
                      onError={() => setSealFailed(true)}
                      className="w-20 h-20 rounded-full object-cover border-2 border-[#A67C2E] shadow-sm"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-full border-2 border-[#A67C2E] bg-[#F7F1E3] flex items-center justify-center text-[#7a5a1d]">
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

  // Case 2: Pending / Rejected / Not Yet Eligible
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 pb-20 space-y-6">
      <div className="bg-white border border-[#DED9CC] rounded-2xl p-8 sm:p-10 text-center space-y-5">
        <div
          className={`w-16 h-16 rounded-full mx-auto flex items-center justify-center ${
            certReq?.status === 'pending'
              ? 'bg-[#F7F1E3] text-[#A67C2E]'
              : certReq?.status === 'rejected'
                ? 'bg-[#FAF0F0] text-[#9A3434]'
                : isEligible
                  ? 'bg-[#E7F0ED] text-[#0F3D34]'
                  : 'bg-[#EFECE4] text-[#525E59]'
          }`}
        >
          <Award className="w-8 h-8" strokeWidth={1.5} />
        </div>

        <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#1A211F]">
          📜 اعزازی سند کی صورتحال
        </h1>

        <p className="text-sm sm:text-base text-[#525E59] max-w-lg mx-auto leading-[2.1]">
          {certReq?.status === 'pending'
            ? '⏳ آپ کی سند کی درخواست استاد کو موصول ہو چکی ہے اور اس وقت جانچ کے مرحلے میں ہے۔ جیسے ہی استاد منظور کریں گے، خوبصورت انگریزی سند آپ کے Inbox (گھنٹی کے نشان) اور اس صفحے پر آ جائے گی۔'
            : certReq?.status === 'rejected'
              ? `استاد کی طرف سے سند کی درخواست پر نظرِ ثانی کا مشورہ ملا ہے۔ ${certReq.teacherNote || ''}`
              : isEligible
                ? '🎉 ماشاءاللہ! آپ نے تمام نصابی امتحانات مکمل کر لیے ہیں۔ اب نیچے بٹن دبا کر سند کی منظوری کے لیے استاد کو درخواست بھیجیں۔'
                : 'سند براہِ راست ڈاؤنلوڈ نہیں ہوتی۔ پہلے تمام درجات کے امتحانات مکمل کریں، اس کے بعد استاد کی منظوری سے باقاعدہ انگریزی سند آپ کے انباکس میں بھیجی جائے گی۔'}
        </p>

        {/* Progress Summary */}
        <div className="max-w-md mx-auto bg-[#F6F4EE] border border-[#DED9CC] rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between text-xs sm:text-sm tabular-nums">
            <span className="text-[#525E59]">مکمل شدہ امتحانات (12 اسباق + درجہ 4 قوانین)</span>
            <strong className="text-[#0F3D34] ltr-frac">
              {completedCount}/{requiredChapters}
            </strong>
          </div>
          <div className="w-full h-2.5 bg-[#DED9CC] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#0F3D34] rounded-full transition-all"
              style={{ width: `${Math.min(100, Math.round((completedCount / requiredChapters) * 100))}%` }}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 pt-2 text-xs text-[#525E59] tabular-nums">
            <span>اوسط اسکور: <strong className="text-[#1A211F]">{avgScore}%</strong></span>
            <span>منظور شدہ مشقیں: <strong className="text-[#1A211F]">{approvedWritten}</strong></span>
          </div>
        </div>

        {message && (
          <div
            className={`max-w-md mx-auto px-4 py-3 rounded-xl text-sm ${
              message.type === 'ok'
                ? 'bg-[#E7F0ED] text-[#0F3D34] border border-[#0F3D34]/20'
                : 'bg-[#FAF0F0] text-[#9A3434] border border-[#9A3434]/30'
            }`}
          >
            {message.text}
          </div>
        )}

        {certReq?.status === 'pending' ? (
          <div className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#F7F1E3] text-[#7a5a1d] text-xs sm:text-sm font-semibold rounded-xl border border-[#A67C2E]/35">
            <span>⏳ زیرِ جائزہ · استاد کی منظوری کا انتظار ہے</span>
          </div>
        ) : isEligible ? (
          <button
            onClick={handleRequestCertificate}
            disabled={submitting}
            className="px-7 py-3 bg-[#0F3D34] hover:bg-[#175246] disabled:opacity-60 text-white text-sm font-semibold rounded-xl cursor-pointer transition-colors"
          >
            {submitting
              ? 'درخواست ارسال ہو رہی ہے...'
              : certReq?.status === 'rejected'
                ? '📤 دوبارہ سند کی درخواست جمع کروائیں'
                : '📤 سند کی منظوری کی درخواست جمع کروائیں'}
          </button>
        ) : (
          onNavigate && (
            <button
              onClick={() => onNavigate('stage')}
              className="px-6 py-2.5 bg-[#0F3D34] hover:bg-[#175246] text-white text-sm font-semibold rounded-xl cursor-pointer"
            >
              🚀 درجات اور امتحانات کی طرف جائیں
            </button>
          )
        )}
      </div>
    </div>
  );
}
