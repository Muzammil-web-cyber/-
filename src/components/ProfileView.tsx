import { useRef, useState } from 'react';
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  updatePassword,
  updateProfile,
} from 'firebase/auth';
import {
  AlertTriangle,
  Award,
  Camera,
  CheckCircle2,
  Flame,
  KeyRound,
  LogOut,
  Mail,
  Moon,
  Palette,
  Save,
  Sun,
  Type,
  User as UserIcon,
} from 'lucide-react';
import type { AccentTheme, AppFont, ThemeMode } from '../hooks/useTheme';
import { auth } from '../lib/firebase';
import { updateStudentProfile } from '../lib/firestoreService';
import { compressAvatarImage } from '../lib/imageUtils';
import { getNextRank } from '../lib/ranks';
import type {
  AppView,
  ObjectiveAttempt,
  UserProfile,
  WrittenSubmission,
} from '../types/sarf';

interface ProfileViewProps {
  user: UserProfile;
  isTeacher: boolean;
  attempts: ObjectiveAttempt[];
  submissions: WrittenSubmission[];
  theme: ThemeMode;
  onToggleTheme: () => void;
  accent: AccentTheme;
  onSelectAccent: (accent: AccentTheme) => void;
  fontFamily: AppFont;
  onSelectFont: (font: AppFont) => void;
  onUserUpdated: (next: UserProfile) => void;
  onNavigate: (view: AppView) => void;
  onOpenChapter: (chapterId: string) => void;
  onSignOut: () => void;
}

export function ProfileView({
  user,
  isTeacher,
  attempts,
  submissions,
  theme,
  onToggleTheme,
  accent,
  onSelectAccent,
  fontFamily,
  onSelectFont,
  onUserUpdated,
  onNavigate,
  onOpenChapter,
  onSignOut,
}: ProfileViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [nameInput, setNameInput] = useState(user.displayName);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [nameBusy, setNameBusy] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [pwBusy, setPwBusy] = useState(false);

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const rankInfo = getNextRank(user.knowledgeLights);
  const fbUser = auth.currentUser;
  const isVerified = Boolean(fbUser?.emailVerified);
  const hasPasswordProvider = Boolean(
    fbUser?.providerData.some((p) => p.providerId === 'password')
  );

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setNotice({ type: 'err', text: 'براہ کرم درست تصویر منتخب کریں (JPG، PNG یا WebP)۔' });
      return;
    }

    setPhotoBusy(true);
    setNotice(null);
    try {
      const dataUrl = await compressAvatarImage(file);
      await updateStudentProfile({ uid: user.uid, photoUrl: dataUrl });
      onUserUpdated({ ...user, photoUrl: dataUrl });
      setNotice({ type: 'ok', text: 'پروفائل تصویر کامیابی سے تبدیل ہو گئی۔' });
    } catch {
      setNotice({
        type: 'err',
        text: 'تصویر اپلوڈ نہیں ہو سکی۔ براہ کرم نسبتاً چھوٹی تصویر منتخب کریں۔',
      });
    } finally {
      setPhotoBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = nameInput.trim();
    if (clean.length < 2) {
      setNotice({ type: 'err', text: 'نام کم از کم 2 حروف کا ہونا چاہیے۔' });
      return;
    }
    setNameBusy(true);
    setNotice(null);
    try {
      await updateStudentProfile({ uid: user.uid, displayName: clean });
      if (fbUser) {
        await updateProfile(fbUser, { displayName: clean });
      }
      onUserUpdated({ ...user, displayName: clean });
      setNotice({ type: 'ok', text: 'آپ کا نام کامیابی سے محفوظ ہو گیا۔' });
    } catch {
      setNotice({ type: 'err', text: 'نام محفوظ نہیں ہو سکا۔ دوبارہ کوشش کریں۔' });
    } finally {
      setNameBusy(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbUser || !user.email) return;
    if (newPassword.length < 8) {
      setNotice({ type: 'err', text: 'نیا پاسورڈ کم از کم 8 حروف کا ہونا چاہیے۔' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setNotice({ type: 'err', text: 'نیا پاسورڈ اور تصدیقی پاسورڈ آپس میں نہیں ملتے۔' });
      return;
    }
    setPwBusy(true);
    setNotice(null);
    try {
      const cred = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(fbUser, cred);
      await updatePassword(fbUser, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setNotice({ type: 'ok', text: 'آپ کا پاسورڈ کامیابی سے تبدیل ہو گیا۔' });
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        setNotice({ type: 'err', text: 'موجودہ پاسورڈ درست نہیں ہے۔' });
      } else {
        setNotice({
          type: 'err',
          text: 'پاسورڈ تبدیل نہیں ہو سکا۔ آپ ری سیٹ لنک بھی استعمال کر سکتے ہیں۔',
        });
      }
    } finally {
      setPwBusy(false);
    }
  };

  const handleResendVerification = async () => {
    if (!fbUser) return;
    setBusy(true);
    setNotice(null);
    try {
      await sendEmailVerification(fbUser);
      setNotice({
        type: 'ok',
        text: 'تصدیقی ای میل بھیج دی گئی ہے۔ لنک پر کلک کرنے کے بعد لاگ آؤٹ کر کے دوبارہ داخل ہوں۔',
      });
    } catch {
      setNotice({
        type: 'err',
        text: 'اس وقت تصدیقی ای میل نہیں بھیجی جا سکی۔ تھوڑی دیر بعد کوشش کریں۔',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSendPasswordReset = async () => {
    if (!user.email) return;
    setBusy(true);
    setNotice(null);
    try {
      await sendPasswordResetEmail(auth, user.email);
      setNotice({
        type: 'ok',
        text: `پاسورڈ ری سیٹ لنک ${user.email} پر بھیج دیا گیا ہے۔`,
      });
    } catch {
      setNotice({ type: 'err', text: 'پاسورڈ ری سیٹ ای میل نہیں بھیجی جا سکی۔' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div dir="rtl" lang="ur" className="max-w-5xl mx-auto px-4 sm:px-6 py-10 pb-20 space-y-8 page-enter">
      {/* Identity Header with Editable Avatar */}
      <div className="maktab-card-gold p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 flex-1">
          <div className="relative w-20 h-20 shrink-0">
            {user.photoUrl ? (
              <img
                src={user.photoUrl}
                alt={user.displayName}
                className="w-20 h-20 rounded-full object-cover border-2 border-[#0B3D2E] dark:border-[#C9A227]"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-[#E8F2EE] dark:bg-[#193B33] text-[#0B3D2E] dark:text-[#F2D58C] border-2 border-[#C9A227]/60 flex items-center justify-center">
                <UserIcon className="w-9 h-9" />
              </div>
            )}
            <button
              type="button"
              disabled={photoBusy}
              onClick={() => fileInputRef.current?.click()}
              title="پروفائل تصویر تبدیل کریں"
              className="absolute bottom-0 left-0 w-9 h-9 rounded-full bg-[#0B3D2E] hover:bg-[#14532D] border border-[#C9A227]/60 text-white flex items-center justify-center shadow-sm cursor-pointer disabled:opacity-60"
            >
              <Camera className="w-4 h-4" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />
          </div>

          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-sm text-[#52615B] dark:text-[#B5C4BE]">
              <span className="font-bold text-[#0B3D2E] dark:text-[#F2D58C]">
                {isTeacher ? 'استاد کا اکاؤنٹ' : 'طالب علم اکاؤنٹ'}
              </span>
              {user.username && (
                <>
                  <span aria-hidden="true">·</span>
                  <span dir="ltr" className="font-mono">@{user.username}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span dir="ltr" className="truncate font-ui">{user.email}</span>
            </div>

            <h1 className="font-editorial text-[26px] sm:text-[30px] font-bold text-[#0B3D2E] dark:text-[#F2D58C] truncate">
              {user.displayName}
            </h1>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {isVerified ? (
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0B3D2E] dark:text-[#A9DFCE]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>ای میل تصدیق شدہ</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={busy}
                  className="touch-btn inline-flex items-center gap-1.5 px-2 text-sm font-bold text-[#9A711D] dark:text-[#E5BC5E] hover:underline cursor-pointer"
                >
                  <Mail className="w-4 h-4 shrink-0" />
                  <span>تصدیقی ای میل دوبارہ بھیجیں</span>
                </button>
              )}
              <span aria-hidden="true" className="text-[#E2DAC6] dark:text-[#243B35]">|</span>
              <button
                type="button"
                onClick={handleSendPasswordReset}
                disabled={busy}
                className="touch-btn inline-flex items-center gap-1.5 px-2 text-sm font-bold text-[#0B3D2E] dark:text-[#F2D58C] hover:underline cursor-pointer"
              >
                <KeyRound className="w-4 h-4 shrink-0" />
                <span>ری سیٹ لنک بھیجیں</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('certificate')}
            className="maktab-btn-secondary touch-btn px-5 py-2.5 text-sm cursor-pointer"
          >
            اسناد اور انباکس
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="touch-btn inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-[#9A3434] dark:text-[#F3B0B0] bg-[#FAF0F0] dark:bg-[#311A1A] border border-[#9A3434]/30 hover:bg-[#f4dfdf] dark:hover:bg-[#3E2222] rounded-2xl transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>لاگ آؤٹ</span>
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`px-4 py-3 rounded-2xl border text-sm flex items-center gap-2.5 leading-[2.1] ${
            notice.type === 'ok'
              ? 'bg-[#E8F2EE] dark:bg-[#132E27] border-[#0B3D2E]/25 text-[#0B3D2E] dark:text-[#A9DFCE]'
              : 'bg-[#FAF0F0] dark:bg-[#311A1A] border-[#9A3434]/30 text-[#9A3434] dark:text-[#F3B0B0]'
          }`}
        >
          {notice.type === 'ok' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0" />
          ) : (
            <AlertTriangle className="w-5 h-5 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Display Settings Folder: Font Selector + Accent Theme + Light/Dark Mode */}
      <section className="maktab-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE4] dark:border-[#243B35] pb-3">
          <div className="space-y-0.5">
            <h2 className="font-editorial text-[20px] sm:text-[22px] font-bold text-[#0B3D2E] dark:text-[#F2D58C] inline-flex items-center gap-2 py-0">
              <Type className="w-5 h-5 shrink-0" />
              <span>Settings</span>
            </h2>
            <p className="text-xs sm:text-sm text-[#52615B] dark:text-[#B5C4BE]">
              اپنی پسند کا اردو/عربی خط اور ویب سائٹ کا رنگ یہاں سے تبدیل کریں۔
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="maktab-btn-secondary touch-btn px-4 py-2 text-xs sm:text-sm cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span>{theme === 'dark' ? 'روشنی موڈ (Light)' : 'تاریک موڈ (Dark)'}</span>
          </button>
        </div>

        {/* Font Selector Cards */}
        <div className="space-y-2.5">
          <p className="text-xs sm:text-sm font-bold text-[#16221E] dark:text-[#F0ECE1] inline-flex items-center gap-1.5">
            <Type className="w-4 h-4 text-[#0B3D2E] dark:text-[#E5BC5E]" />
            <span>فونٹ (خط) تبدیل کریں</span>
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {(
              [
                {
                  id: 'nastaliq' as AppFont,
                  title: 'نستعلیق',
                  sample: 'مکتبِ صرف',
                  previewFont: '"Jameel Noori Nastaleeq", "Noto Nastaliq Urdu", serif',
                },
                {
                  id: 'naskh' as AppFont,
                  title: 'نسخ (Naskh)',
                  sample: 'مکتبِ صرف',
                  previewFont: '"Noto Naskh Arabic", "Amiri", serif',
                },
                {
                  id: 'amiri' as AppFont,
                  title: 'امیری (Amiri)',
                  sample: 'مَكْتَبُ الصَّرْفِ',
                  previewFont: '"Amiri", serif',
                },
                {
                  id: 'cairo' as AppFont,
                  title: 'قاہرہ (Cairo)',
                  sample: 'مکتبِ صرف',
                  previewFont: '"Cairo", system-ui, sans-serif',
                },
                {
                  id: 'system' as AppFont,
                  title: 'سادہ (System)',
                  sample: 'مکتبِ صرف',
                  previewFont: 'system-ui, -apple-system, sans-serif',
                },
              ]
            ).map((opt) => {
              const active = fontFamily === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectFont(opt.id)}
                  className={`rounded-2xl border p-3 text-center transition-all cursor-pointer space-y-1 overflow-visible ${
                    active
                      ? 'bg-[#E8F2EE] dark:bg-[#193B33] border-[#0B3D2E] dark:border-[#C9A227] shadow-xs'
                      : 'bg-[#FAF6EA] dark:bg-[#0E1A18] border-[#E2DAC6] dark:border-[#243B35] hover:border-[#C9A227]'
                  }`}
                >
                  <p
                    style={{ fontFamily: opt.previewFont }}
                    className="text-base sm:text-lg font-bold text-[#0B3D2E] dark:text-[#F2D58C] leading-[2.2] py-1 overflow-visible"
                  >
                    {opt.sample}
                  </p>
                  <p className="text-xs font-bold text-[#52615B] dark:text-[#C5D1CC]">
                    {opt.title} {active ? '✓' : ''}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Accent Theme Selector */}
        <div className="space-y-2.5 pt-2 border-t border-[#EFECE4] dark:border-[#243B35]">
          <p className="text-xs sm:text-sm font-bold text-[#16221E] dark:text-[#F0ECE1] inline-flex items-center gap-1.5">
            <Palette className="w-4 h-4 text-[#9A711D] dark:text-[#E5BC5E]" />
            <span>ویب سائٹ کا رنگ (Theme)</span>
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {(
              [
                {
                  id: 'parchment' as AccentTheme,
                  title: 'کلاسک کاغذی (Parchment)',
                  swatch: 'bg-[#F6F4EE] border-[#E2DAC6]',
                },
                {
                  id: 'emerald' as AccentTheme,
                  title: 'زمردی سبز (Emerald)',
                  swatch: 'bg-[#0B3D2E] border-[#093326]',
                },
                {
                  id: 'gold' as AccentTheme,
                  title: 'شاہی سنہری (Royal Gold)',
                  swatch: 'bg-[#C9A227] border-[#9A711D]',
                },
              ]
            ).map((th) => {
              const active = accent === th.id;
              return (
                <button
                  key={th.id}
                  type="button"
                  onClick={() => onSelectAccent(th.id)}
                  className={`touch-btn rounded-2xl border px-3.5 py-2.5 flex items-center gap-2.5 text-start transition-all cursor-pointer ${
                    active
                      ? 'bg-[#E8F2EE] dark:bg-[#193B33] border-[#0B3D2E] dark:border-[#C9A227]'
                      : 'bg-[#FAF6EA] dark:bg-[#0E1A18] border-[#E2DAC6] dark:border-[#243B35] hover:border-[#C9A227]'
                  }`}
                >
                  <span className={`w-6 h-6 rounded-full border shrink-0 ${th.swatch}`} />
                  <span className="text-xs sm:text-sm font-bold text-[#16221E] dark:text-[#F0ECE1]">
                    {th.title} {active ? '✓' : ''}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Account Settings: Name & Password */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleSaveName}
          className="maktab-card p-6 space-y-4"
        >
          <h2 className="font-editorial text-[24px] font-bold text-[#0B3D2E] dark:text-[#F2D58C]">نام تبدیل کریں</h2>
          <p className="text-sm text-[#52615B] dark:text-[#B5C4BE] leading-[2.1]">
            یہ نام آپ کی Profile، نمایاں طالب علم کی فہرست اور سرکاری سند پر دکھایا جائے گا۔
          </p>
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-[#16221E] dark:text-[#F0ECE1]">پورا نام</label>
            <input
              type="text"
              required
              maxLength={80}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="maktab-input w-full min-h-[48px] px-4 py-2.5 text-base"
            />
          </div>
          <button
            type="submit"
            disabled={nameBusy}
            className="maktab-btn-primary touch-btn px-5 py-2.5 disabled:opacity-60 text-sm cursor-pointer"
          >
            <Save className="w-4 h-4 shrink-0" />
            <span>{nameBusy ? 'محفوظ ہو رہا ہے...' : 'تبدیلیاں محفوظ کریں'}</span>
          </button>
        </form>

        <div className="maktab-card p-6 space-y-4">
          <h2 className="font-editorial text-[24px] font-bold text-[#0B3D2E] dark:text-[#F2D58C]">پاسورڈ تبدیل کریں</h2>
          <p className="text-sm text-[#52615B] dark:text-[#B5C4BE] leading-[2]">
            قواعد: کم از کم 8 حروف، بڑا اور چھوٹا حرف، ایک عدد اور ایک خاص علامت (@ # $) شامل ہو۔
          </p>
          {hasPasswordProvider ? (
            <form onSubmit={handleChangePassword} className="space-y-3">
              <input
                dir="ltr"
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current password"
                className="maktab-input w-full min-h-[48px] px-4 py-2.5 text-base font-ui"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  dir="ltr"
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (min 8)"
                  className="maktab-input w-full min-h-[48px] px-4 py-2.5 text-base font-ui"
                />
                <input
                  dir="ltr"
                  type="password"
                  required
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="maktab-input w-full min-h-[48px] px-4 py-2.5 text-base font-ui"
                />
              </div>
              <button
                type="submit"
                disabled={pwBusy}
                className="maktab-btn-primary touch-btn px-5 py-2.5 disabled:opacity-60 text-sm cursor-pointer"
              >
                <KeyRound className="w-4 h-4 shrink-0" />
                <span>{pwBusy ? 'تبدیل ہو رہا ہے...' : 'پاسورڈ اپڈیٹ کریں'}</span>
              </button>
            </form>
          ) : (
            <div className="space-y-3 text-sm text-[#52615B] dark:text-[#B5C4BE] leading-[2.1]">
              <p>
                آپ نے Google اکاؤنٹ سے سائن ان کیا ہے۔ ای میل کے ساتھ پاسورڈ بنانے کے لیے نیچے
                بٹن دبا کر ری سیٹ لنک منگوائیں۔
              </p>
              <button
                type="button"
                onClick={handleSendPasswordReset}
                disabled={busy}
                className="maktab-btn-secondary touch-btn px-5 py-2.5 text-sm cursor-pointer"
              >
                پاسورڈ سیٹ اپ لنک بھیجیں
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="maktab-card p-5">
          <p className="text-sm text-[#52615B] dark:text-[#B5C4BE] mb-1">موجودہ درجہ</p>
          <p className="text-lg font-bold text-[#0B3D2E] dark:text-[#F2D58C]">{rankInfo.current.title}</p>
        </div>
        <div className="maktab-card p-5">
          <p className="text-sm text-[#52615B] dark:text-[#B5C4BE] mb-1">انوارِ علم</p>
          <p className="text-2xl font-bold text-[#9A711D] dark:text-[#E5BC5E] tabular-nums inline-flex items-center gap-1.5">
            <Sun className="w-5 h-5 shrink-0" />
            <span>{user.knowledgeLights}</span>
          </p>
        </div>
        <div className="maktab-card p-5">
          <p className="text-sm text-[#52615B] dark:text-[#B5C4BE] mb-1">حاصل کردہ مہریں</p>
          <p className="text-2xl font-bold text-[#0B3D2E] dark:text-[#A9DFCE] tabular-nums inline-flex items-center gap-1.5">
            <Award className="w-5 h-5 shrink-0" />
            <span>{user.earnedSeals?.length ?? 0}</span>
          </p>
        </div>
        <div className="maktab-card p-5">
          <p className="text-sm text-[#52615B] dark:text-[#B5C4BE] mb-1">تسلسل (اسٹریک)</p>
          <p className="text-2xl font-bold text-[#16221E] dark:text-[#F0ECE1] tabular-nums inline-flex items-center gap-1.5">
            <Flame className="w-5 h-5 shrink-0 text-[#C9A227]" />
            <span>{user.streakDays || 1} دن</span>
          </p>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="maktab-card p-6 space-y-4">
          <h2 className="font-editorial text-[24px] font-bold text-[#0B3D2E] dark:text-[#F2D58C]">
            حالیہ معروضی نتائج ({attempts.length})
          </h2>
          {attempts.length === 0 ? (
            <p className="text-sm text-[#52615B] dark:text-[#B5C4BE]">ابھی کوئی معروضی امتحان درج نہیں ہوا۔</p>
          ) : (
            <div className="divide-y divide-[#EFECE4] dark:divide-[#243B35]">
              {attempts.slice(0, 6).map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => onOpenChapter(a.chapterId)}
                  className="touch-btn w-full py-3 text-start flex items-center justify-between gap-3 hover:bg-[#FAF6EA]/60 dark:hover:bg-[#193B33]/40 px-2 rounded-xl cursor-pointer transition-colors"
                >
                  <p className="text-sm font-bold text-[#16221E] dark:text-[#F0ECE1] truncate">
                    {a.chapterTitle}
                  </p>
                  <span className="ltr-frac text-sm font-bold text-[#0B3D2E] dark:text-[#A9DFCE] shrink-0">
                    {a.score}/{a.total || 10}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="maktab-card p-6 space-y-4">
          <h2 className="font-editorial text-[24px] font-bold text-[#0B3D2E] dark:text-[#F2D58C]">
            تحریری و تصویری مشقیں ({submissions.length})
          </h2>
          {submissions.length === 0 ? (
            <p className="text-sm text-[#52615B] dark:text-[#B5C4BE]">ابھی کوئی مشقی جواب جمع نہیں کروایا گیا۔</p>
          ) : (
            <div className="divide-y divide-[#EFECE4] dark:divide-[#243B35]">
              {submissions.slice(0, 6).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onOpenChapter(s.chapterId)}
                  className="touch-btn w-full py-3 text-start flex items-center justify-between gap-3 hover:bg-[#FAF6EA]/60 dark:hover:bg-[#193B33]/40 px-2 rounded-xl cursor-pointer transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#16221E] dark:text-[#F0ECE1] truncate">
                      {s.chapterTitle} — سوال {s.questionIndex}
                    </p>
                    <p className="text-xs text-[#52615B] dark:text-[#B5C4BE]">
                      {s.submissionType === 'photo' ? 'رجسٹر کی تصویر' : 'ٹائپ شدہ جواب'}
                    </p>
                  </div>
                  <span
                    className={`text-sm font-bold shrink-0 ${
                      s.status === 'approved'
                        ? 'text-[#0B3D2E] dark:text-[#A9DFCE]'
                        : s.status === 'needs_revision'
                          ? 'text-[#9A3434] dark:text-[#F3B0B0]'
                          : 'text-[#9A711D] dark:text-[#E5BC5E]'
                    }`}
                  >
                    {s.status === 'approved' ? (
                      <span className="ltr-frac">{s.teacherScore}/10</span>
                    ) : s.status === 'needs_revision' ? (
                      'اصلاح درکار'
                    ) : (
                      'زیرِ جائزہ'
                    )}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
