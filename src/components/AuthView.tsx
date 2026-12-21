import { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  User as UserIcon,
} from 'lucide-react';
import { OFFLINE_ERROR_URDU, isBrowserOnline } from '../hooks/usePWA';
import { auth, googleProvider } from '../lib/firebase';
import { toUrduDigits } from '../lib/numerals';

const HERO_IMG = '/src/assets/images/library_abwab_banner_1797782043563.jpg';

type AuthTab = 'signin' | 'signup' | 'reset';

interface AuthViewProps {
  initialTab?: AuthTab;
  hideBack?: boolean;
  onSuccess: () => void;
  onBack: () => void;
  onSignupMeta: (username: string) => void;
}

function passwordStrength(pw: string): { label: string; score: number; color: string } {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { label: 'کمزور', score: 25, color: 'bg-[#9A3434]' };
  if (score === 2) return { label: 'درمیانہ', score: 55, color: 'bg-[#A67C2E]' };
  if (score === 3) return { label: 'اچھا', score: 80, color: 'bg-[#1f6b5a]' };
  return { label: 'مضبوط', score: 100, color: 'bg-[#0F3D34]' };
}

function mapFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'یہ ای میل پہلے سے رجسٹرڈ ہے۔ براہ کرم سائن ان کریں یا پاسورڈ ری سیٹ کریں۔';
    case 'auth/invalid-email':
      return 'براہ کرم درست ای میل ایڈریس درج کریں۔';
    case 'auth/weak-password':
      return `پاسورڈ کم از کم ${toUrduDigits(8)} حروف کا ہونا چاہیے۔`;
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'ای میل یا پاسورڈ درست نہیں ہے۔ براہ کرم دوبارہ چیک کریں۔';
    case 'auth/too-many-requests':
      return 'کئی بار غلط کوشش کی گئی۔ براہ کرم تھوڑی دیر بعد دوبارہ کوشش کریں۔';
    case 'auth/operation-not-allowed':
      return 'فائر بیس میں ای میل اور پاسورڈ لاگ ان ابھی فعال نہیں ہے۔ براہ کرم فی الحال گوگل اکاؤنٹ سے سائن ان کریں۔';
    case 'auth/popup-closed-by-user':
      return '';
    default:
      return 'عمل مکمل نہیں ہو سکا۔ براہ کرم انٹرنیٹ کنکشن چیک کر کے دوبارہ کوشش کریں۔';
  }
}

export function AuthView({
  initialTab = 'signin',
  hideBack = false,
  onSuccess,
  onBack,
  onSignupMeta,
}: AuthViewProps) {
  const [tab, setTab] = useState<AuthTab>(initialTab);
  const [showPassword, setShowPassword] = useState(false);

  // Sign In fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Sign Up fields
  const [username, setUsername] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Reset Password field
  const [resetEmail, setResetEmail] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const switchTab = (next: AuthTab) => {
    setTab(next);
    setError(null);
    setSuccessMsg(null);
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!isBrowserOnline()) {
      setError(OFFLINE_ERROR_URDU);
      return;
    }
    if (!loginEmail.trim() || !loginPassword) {
      setError('براہ کرم ای میل اور پاسورڈ دونوں درج کریں۔');
      return;
    }
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, loginEmail.trim(), loginPassword);
      onSuccess();
    } catch (err) {
      const msg = mapFirebaseAuthError(err);
      if (msg) setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!isBrowserOnline()) {
      setError(OFFLINE_ERROR_URDU);
      return;
    }

    const cleanUser = username.trim().replace(/[^a-zA-Z0-9_\-.]/g, '');
    if (cleanUser.length < 3) {
      setError(`یوزر نیم کم از کم ${toUrduDigits(3)} انگریزی حروف یا نمبروں پر مشتمل ہونا چاہیے۔`);
      return;
    }
    if (!signupEmail.trim() || !signupEmail.includes('@')) {
      setError('براہ کرم درست ای میل ایڈریس درج کریں۔');
      return;
    }
    const meetsLength = signupPassword.length >= 8;
    const meetsUpper = /[A-Z]/.test(signupPassword);
    const meetsLower = /[a-z]/.test(signupPassword);
    const meetsNumber = /[0-9]/.test(signupPassword);
    const meetsSymbol = /[^A-Za-z0-9]/.test(signupPassword);
    if (!meetsLength || !meetsUpper || !meetsLower || !meetsNumber || !meetsSymbol) {
      setError(
        `مضبوط پاسورڈ کے لیے کم از کم ${toUrduDigits(8)} حروف، بڑا اور چھوٹا انگریزی حرف، ایک عدد اور ایک خاص علامت (@ # $ وغیرہ) ضروری ہے۔`
      );
      return;
    }
    if (signupPassword !== confirmPassword) {
      setError('پاسورڈ اور تصدیقی پاسورڈ آپس میں نہیں ملتے۔');
      return;
    }

    setLoading(true);
    try {
      onSignupMeta(cleanUser);
      const cred = await createUserWithEmailAndPassword(
        auth,
        signupEmail.trim(),
        signupPassword
      );
      await updateProfile(cred.user, { displayName: cleanUser });
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // Non-fatal if throttled
      }
      setSuccessMsg(
        'اکاؤنٹ کامیابی سے بن گیا! تصدیق کا لنک آپ کی ای میل پر بھیج دیا گیا ہے۔'
      );
      onSuccess();
    } catch (err) {
      const msg = mapFirebaseAuthError(err);
      if (msg) setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!isBrowserOnline()) {
      setError(OFFLINE_ERROR_URDU);
      return;
    }

    if (!resetEmail.trim() || !resetEmail.includes('@')) {
      setError('براہ کرم اپنا رجسٹرڈ ای میل ایڈریس درج کریں۔');
      return;
    }

    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, resetEmail.trim());
      setSuccessMsg(
        'پاسورڈ تبدیل کرنے کا لنک آپ کی ای میل پر بھیج دیا گیا ہے۔ (نہ ملے تو اسپیم فولڈر چیک کریں۔)'
      );
    } catch (err) {
      const msg = mapFirebaseAuthError(err);
      if (msg) setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    if (!isBrowserOnline()) {
      setError(OFFLINE_ERROR_URDU);
      return;
    }
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onSuccess();
    } catch (err) {
      const msg = mapFirebaseAuthError(err);
      if (msg) setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const strength = passwordStrength(signupPassword);
  const rulesCheck = [
    { label: `کم از کم ${toUrduDigits(8)} حروف`, ok: signupPassword.length >= 8 },
    {
      label: 'ایک بڑا (A-Z) اور ایک چھوٹا (a-z) حرف',
      ok: /[A-Z]/.test(signupPassword) && /[a-z]/.test(signupPassword),
    },
    { label: `کم از کم ایک عدد (${toUrduDigits(0)}-${toUrduDigits(9)})`, ok: /[0-9]/.test(signupPassword) },
    { label: 'کم از کم ایک علامت (@ # $ ! وغیرہ)', ok: /[^A-Za-z0-9]/.test(signupPassword) },
  ];

  return (
    <div dir="rtl" lang="ur" className="max-w-5xl mx-auto px-3 sm:px-6 py-6 sm:py-10 pb-16 page-enter">
      {!hideBack && (
        <button
          type="button"
          onClick={onBack}
          className="touch-btn inline-flex items-center gap-2 text-sm font-bold text-[#0F3D34] hover:underline mb-5 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4 shrink-0" />
          <span>صفحۂ اول پر واپس</span>
        </button>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 bg-white border border-[#DED9CC] rounded-2xl overflow-hidden shadow-sm">
        {/* Side Panel */}
        <div className="hidden lg:flex lg:col-span-5 relative bg-[#0F3D34] text-white flex-col justify-between p-10">
          <img
            src={HERO_IMG}
            alt="مکتبِ صرف"
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F3D34] via-[#0F3D34]/75 to-[#0F3D34]/55" />

          <div className="relative z-10 space-y-3">
            <p className="font-editorial text-[32px] font-bold leading-[2] py-2 overflow-visible">
              مکتبِ صرف
            </p>
            <p className="text-white/90 leading-[2.2]">
              علم الصرف کی ترتیب وار، آسان اور مشق پر مبنی درسگاہ
            </p>
          </div>

          <div className="relative z-10 space-y-4">
            <p dir="rtl" lang="ar" className="font-arabic text-2xl leading-[2.2]">
              رَبِّ زِدْنِي عِلْمًا
            </p>
            <div className="text-sm text-white/90 space-y-2 border-t border-white/20 pt-4 leading-[2.2]">
              <p>• {toUrduDigits(5)} تدریسی درجات اور {toUrduDigits(90)}% امتحان پر اگلا درجہ</p>
              <p>• {toUrduDigits(81)} صرفی قوانین مع ڈاؤنلوڈ پی ڈی ایف</p>
              <p>• تحریری جواب، کاپی کی تصویر اور اعزازی سند</p>
            </div>
          </div>
        </div>

        {/* Form Area */}
        <div className="lg:col-span-7 p-5 sm:p-9 space-y-5">
          {/* Mobile Brand Header */}
          <div className="lg:hidden text-center pb-2 border-b border-[#EFECE4]">
            <p className="font-editorial text-[26px] font-bold text-[#0F3D34] leading-[2] py-1">
              مکتبِ صرف
            </p>
          </div>

          {/* Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#EFECE4] rounded-xl w-full sm:w-fit">
            {(
              [
                ['signin', 'سائن ان'],
                ['signup', 'سائن اپ'],
                ['reset', 'پاسورڈ ری سیٹ'],
              ] as [AuthTab, string][]
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => switchTab(k)}
                className={`touch-btn flex-1 sm:flex-initial px-4 py-2 text-xs sm:text-sm font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === k
                    ? 'bg-white text-[#0F3D34] shadow-sm'
                    : 'text-[#525E59] hover:text-[#1A211F]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            <h1 className="font-editorial text-[22px] sm:text-[28px] font-bold text-[#1A211F] leading-[2]">
              {tab === 'signin'
                ? 'اپنے اکاؤنٹ میں داخل ہوں'
                : tab === 'signup'
                  ? 'نیا طالب علم اکاؤنٹ بنائیں'
                  : 'پاسورڈ دوبارہ ترتیب دیں'}
            </h1>
            <p className="text-xs sm:text-sm text-[#525E59] leading-[2.2]">
              {tab === 'signin'
                ? 'اپنا ای میل اور پاسورڈ درج کریں، یا گوگل اکاؤنٹ سے جاری رکھیں۔'
                : tab === 'signup'
                  ? 'یوزر نیم، ای میل اور مضبوط پاسورڈ کے ساتھ رجسٹریشن مکمل کریں۔'
                  : 'پاسورڈ ری سیٹ لنک حاصل کرنے کے لیے اپنا رجسٹرڈ ای میل درج کریں۔'}
            </p>
          </div>

          {error && (
            <div className="p-4 bg-[#FAF0F0] border border-[#9A3434]/30 rounded-xl text-xs sm:text-sm text-[#9A3434] flex items-start gap-2.5 leading-[2.2]">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-1" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-4 bg-[#E7F0ED] border border-[#0F3D34]/30 rounded-xl text-xs sm:text-sm text-[#0F3D34] flex items-start gap-2.5 leading-[2.2]">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-1" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* SIGN IN */}
          {tab === 'signin' && (
            <form onSubmit={handleSignIn} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-sm font-bold text-[#1A211F] leading-[2.2]">
                  ای میل ایڈریس
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#525E59] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    dir="ltr"
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="student@example.com"
                    className="w-full min-h-[48px] ps-11 pe-4 py-2.5 text-base font-ui border border-[#DED9CC] rounded-xl bg-[#F6F4EE] focus:bg-white focus:outline-none focus:border-[#0F3D34] text-left"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-sm font-bold text-[#1A211F] leading-[2.2]">پاسورڈ</label>
                  <button
                    type="button"
                    onClick={() => switchTab('reset')}
                    className="text-xs sm:text-sm font-bold text-[#0F3D34] hover:underline cursor-pointer min-h-[40px] px-1 leading-[2.2]"
                  >
                    پاسورڈ بھول گئے؟
                  </button>
                </div>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#525E59] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    dir="ltr"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="پاسورڈ لکھیں"
                    className="w-full min-h-[48px] pl-11 pr-14 py-2.5 text-base font-ui border border-[#DED9CC] rounded-xl bg-[#F6F4EE] focus:bg-white focus:outline-none focus:border-[#0F3D34]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="min-w-[44px] min-h-[44px] p-1.5 text-[#525E59] hover:text-[#1A211F] absolute right-1 top-1/2 -translate-y-1/2 cursor-pointer flex items-center justify-center"
                    aria-label={showPassword ? 'پاسورڈ چھپائیں' : 'پاسورڈ دکھائیں'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="touch-btn w-full py-3 bg-[#0F3D34] hover:bg-[#175246] disabled:opacity-60 text-white font-bold rounded-xl transition-colors cursor-pointer"
              >
                {loading ? 'داخل ہو رہے ہیں...' : 'سائن ان کریں'}
              </button>
            </form>
          )}

          {/* SIGN UP (NO CAPTCHA) */}
          {tab === 'signup' && (
            <form onSubmit={handleSignUp} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-sm font-bold text-[#1A211F] leading-[2.2]">
                    یوزر نیم
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-[#525E59] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      dir="ltr"
                      type="text"
                      required
                      maxLength={40}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="student_01"
                      className="w-full min-h-[48px] pl-10 pr-3.5 py-2.5 text-base font-ui border border-[#DED9CC] rounded-xl bg-[#F6F4EE] focus:bg-white focus:outline-none focus:border-[#0F3D34]"
                    />
                  </div>
                  <p className="text-xs text-[#525E59] leading-[2.2]">
                    کم از کم {toUrduDigits(3)} انگریزی حروف یا نمبر
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-sm font-bold text-[#1A211F] leading-[2.2]">
                    ای میل ایڈریس
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#525E59] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      dir="ltr"
                      type="email"
                      required
                      value={signupEmail}
                      onChange={(e) => setSignupEmail(e.target.value)}
                      placeholder="student@example.com"
                      className="w-full min-h-[48px] pl-10 pr-3.5 py-2.5 text-base font-ui border border-[#DED9CC] rounded-xl bg-[#F6F4EE] focus:bg-white focus:outline-none focus:border-[#0F3D34]"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-sm font-bold text-[#1A211F] leading-[2.2]">
                    پاسورڈ
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-[#525E59] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      dir="ltr"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      placeholder="مضبوط پاسورڈ"
                      className="w-full min-h-[48px] pl-11 pr-14 py-2.5 text-base font-ui border border-[#DED9CC] rounded-xl bg-[#F6F4EE] focus:bg-white focus:outline-none focus:border-[#0F3D34]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="min-w-[44px] min-h-[44px] p-1.5 text-[#525E59] hover:text-[#1A211F] absolute right-1 top-1/2 -translate-y-1/2 cursor-pointer flex items-center justify-center"
                      aria-label={showPassword ? 'پاسورڈ چھپائیں' : 'پاسورڈ دکھائیں'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-sm font-bold text-[#1A211F] leading-[2.2]">
                    پاسورڈ کی تصدیق
                  </label>
                  <input
                    dir="ltr"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="دوبارہ لکھیں"
                    className="w-full min-h-[48px] px-4 py-2.5 text-base font-ui border border-[#DED9CC] rounded-xl bg-[#F6F4EE] focus:bg-white focus:outline-none focus:border-[#0F3D34]"
                  />
                </div>
              </div>

              {/* Password Rules Box */}
              <div className="bg-[#F6F4EE] border border-[#DED9CC] rounded-xl p-4 space-y-2">
                <p className="text-xs sm:text-sm font-bold text-[#1A211F] leading-[2.2]">
                  پاسورڈ کے قواعد:
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                  {rulesCheck.map((item, i) => (
                    <li
                      key={i}
                      className={`inline-flex items-center gap-1.5 leading-[2.2] ${
                        item.ok ? 'text-[#0F3D34] font-bold' : 'text-[#525E59]'
                      }`}
                    >
                      <CheckCircle2
                        className={`w-3.5 h-3.5 shrink-0 ${item.ok ? 'text-[#0F3D34]' : 'text-[#B2B7B4]'}`}
                      />
                      <span>{item.label}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {signupPassword.length > 0 && (
                <div className="space-y-1">
                  <div className="w-full h-2 bg-[#EFECE4] rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${strength.color}`}
                      style={{ width: `${strength.score}%` }}
                    />
                  </div>
                  <p className="text-xs text-[#525E59] leading-[2.2]">
                    پاسورڈ کی مضبوطی: <strong>{strength.label}</strong>
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="touch-btn w-full py-3 bg-[#0F3D34] hover:bg-[#175246] disabled:opacity-60 text-white font-bold rounded-xl transition-colors cursor-pointer"
              >
                {loading ? 'اکاؤنٹ بن رہا ہے...' : 'اکاؤنٹ بنائیں'}
              </button>
            </form>
          )}

          {/* PASSWORD RESET */}
          {tab === 'reset' && (
            <form onSubmit={handlePasswordReset} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-sm font-bold text-[#1A211F] leading-[2.2]">
                  رجسٹرڈ ای میل ایڈریس
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#525E59] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    dir="ltr"
                    type="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="student@example.com"
                    className="w-full min-h-[48px] pl-10 pr-4 py-2.5 text-base font-ui border border-[#DED9CC] rounded-xl bg-[#F6F4EE] focus:bg-white focus:outline-none focus:border-[#0F3D34]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="touch-btn w-full py-3 bg-[#0F3D34] hover:bg-[#175246] disabled:opacity-60 text-white font-bold rounded-xl transition-colors cursor-pointer"
              >
                {loading ? 'لنک بھیجا جا رہا ہے...' : 'پاسورڈ ری سیٹ لنک بھیجیں'}
              </button>
            </form>
          )}

          {tab !== 'reset' && (
            <div className="space-y-4 pt-2">
              <div className="flex items-center gap-3 text-sm text-[#525E59] leading-[2.2]">
                <div className="flex-1 h-px bg-[#DED9CC]" />
                <span>یا</span>
                <div className="flex-1 h-px bg-[#DED9CC]" />
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="touch-btn w-full py-3 px-4 border border-[#DED9CC] bg-white hover:bg-[#F6F4EE] text-[#1A211F] font-bold rounded-xl transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <span className="font-ui font-bold text-[#0F3D34]">G</span>
                <span>گوگل اکاؤنٹ کے ساتھ جاری رکھیں</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <p dir="ltr" className="text-center text-xs font-ui text-[#525E59] mt-6">
        Developed by <span className="font-semibold text-[#0F3D34]">Muhammad Muzammil Hussain</span>
      </p>
    </div>
  );
}
