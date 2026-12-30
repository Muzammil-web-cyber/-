import { lazy, Suspense, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  getAdditionalUserInfo,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lightbulb,
  LightbulbOff,
  Mail,
  User as UserIcon,
} from 'lucide-react';
import { isBrowserOnline } from '../hooks/usePWA';
import { auth, googleProvider } from '../lib/firebase';
import { Logo } from './Logo';
import { OwnerContactLinks } from './WhatsAppButton';
const LampScene3D = lazy(() =>
  import('./LampScene3D').then((m) => ({ default: m.LampScene3D }))
);

type AuthTab = 'signin' | 'signup' | 'reset';

interface AuthViewProps {
  initialTab?: AuthTab;
  hideBack?: boolean;
  onSuccess: (isNewSignup?: boolean) => void;
  onBack: () => void;
  onSignupMeta: (username: string) => void;
}

const OFFLINE_ERROR_EN =
  'You are currently offline. Please connect to the internet to sign in or create an account.';

function passwordStrength(pw: string): { label: string; score: number; color: string } {
  if (pw.length < 6) return { label: 'Too short', score: 30, color: 'bg-[#A63A3A]' };
  if (pw.length < 8) return { label: 'Good', score: 70, color: 'bg-[#1f6b5a]' };
  return { label: 'Strong', score: 100, color: 'bg-[#0F3D34]' };
}

function mapFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'This email is already registered. Please sign in or reset your password.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please check your details and try again.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a moment and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/password sign-in is currently disabled. Please continue with Google.';
    case 'auth/popup-closed-by-user':
      return '';
    default:
      return 'Unable to complete the request. Please check your internet connection and try again.';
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
  const [lampOn, setLampOn] = useState(true);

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
      setError(OFFLINE_ERROR_EN);
      return;
    }
    if (!loginEmail.trim() || !loginPassword) {
      setError('Please enter both your email address and password.');
      return;
    }
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, loginEmail.trim(), loginPassword);
      onSuccess(false);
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
      setError(OFFLINE_ERROR_EN);
      return;
    }

    const cleanUser = username.trim().replace(/[^a-zA-Z0-9_\-.]/g, '');
    if (cleanUser.length < 3) {
      setError('Username must contain at least 3 English letters or numbers.');
      return;
    }
    if (!signupEmail.trim() || !signupEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (signupPassword.length < 6) {
      setError('Password must be at least 6 characters (any letters or numbers).');
      return;
    }
    if (signupPassword !== confirmPassword) {
      setError('Passwords do not match.');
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
      setSuccessMsg('Account created! A verification link has been sent to your email.');
      onSuccess(true);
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
      setError(OFFLINE_ERROR_EN);
      return;
    }
    if (!resetEmail.trim() || !resetEmail.includes('@')) {
      setError('Please enter your registered email address.');
      return;
    }
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, resetEmail.trim());
      setSuccessMsg(
        'A password reset link has been sent to your email. Please check your inbox or spam folder.'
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
      setError(OFFLINE_ERROR_EN);
      return;
    }
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const isNewGoogleUser = Boolean(getAdditionalUserInfo(cred)?.isNewUser);
      onSuccess(isNewGoogleUser);
    } catch (err) {
      const msg = mapFirebaseAuthError(err);
      if (msg) setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const strength = passwordStrength(signupPassword);
  const rulesCheck = [
    { label: 'At least 6 characters (letters or numbers)', ok: signupPassword.length >= 6 },
  ];

  return (
    <div
      dir="ltr"
      lang="en"
      className="relative min-h-[100dvh] w-full overflow-x-hidden font-ui text-[#1A211F] flex flex-col justify-between transition-colors duration-700"
      style={{
        background: lampOn
          ? 'radial-gradient(ellipse 135% 110% at 50% 8%, rgba(255,216,120,0.38) 0%, #245c4b 30%, #10352b 65%, #071915 100%)'
          : 'radial-gradient(ellipse 75% 58% at 50% 18%, #0B201B 0%, #06120F 55%, #030908 100%)',
      }}
    >
      {/* Full-viewport warm golden lamp wash reaching behind the card and footer */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-0 transition-opacity duration-700 ${
          lampOn ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(ellipse 120% 90% at 50% 14%, rgba(255,228,150,0.28) 0%, rgba(255,204,102,0.14) 42%, rgba(212,173,90,0.06) 72%, rgba(0,0,0,0) 100%), linear-gradient(180deg, rgba(255,220,130,0.16) 0%, rgba(255,205,110,0.08) 55%, rgba(255,195,90,0.03) 100%)',
        }}
      />
      {/* Top Header Band — Deep Green & Gold */}
      <header className="relative z-20 w-full bg-gradient-to-r from-[#093326] via-[#0B3D2E] to-[#14532D] border-b-2 border-[#C9A227]/75 shadow-[0_6px_22px_-10px_rgba(0,0,0,0.45)] shrink-0">
        <div className="max-w-5xl mx-auto px-3 sm:px-5 py-1.5 sm:py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {!hideBack && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-2xl text-[11px] sm:text-sm font-medium text-[#F5D77A] border border-[#D4AF37]/45 bg-white/10 hover:bg-white/20 transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span>Back</span>
              </button>
            )}
            <div className="inline-flex items-center gap-2 sm:gap-2.5 min-w-0">
              <Logo
                size={36}
                className="w-7 h-7 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl ring-1 ring-[#D4AF37]/55 shadow-sm shrink-0"
              />
              <div dir="rtl" className="flex flex-col items-start min-w-0 overflow-visible">
                <span className="font-editorial text-[15px] sm:text-[19px] font-bold text-[#F5D77A] leading-[1.45] sm:leading-[1.55] py-0 whitespace-nowrap overflow-visible drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]">
                  مکتبِ صرف
                </span>
                <span className="font-editorial text-[9px] sm:text-[11px] font-medium text-[#D7EAE2] leading-[1.35] sm:leading-[1.45] py-0 whitespace-nowrap overflow-visible">
                  علمِ صرف آسان اردو میں
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setLampOn((v) => !v)}
            aria-pressed={lampOn}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-2xl text-[11px] sm:text-xs font-medium border transition-colors cursor-pointer shrink-0 ${
              lampOn
                ? 'bg-[#D4AF37]/25 border-[#D4AF37]/65 text-[#F7DC88] hover:bg-[#D4AF37]/35'
                : 'bg-white/10 border-white/25 text-white/80 hover:bg-white/15'
            }`}
          >
            {lampOn ? (
              <>
                <Lightbulb className="w-3.5 h-3.5" />
                <span>Lamp On</span>
              </>
            ) : (
              <>
                <LightbulbOff className="w-3.5 h-3.5" />
                <span>Lamp Off</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Compact 3D Hanging Illuminated Lamp Directly Above the Login Card */}
      <div className="relative z-10 w-full flex flex-col items-center justify-center px-3 sm:px-6 pb-1 sm:pb-3 flex-1">
        <div className="relative w-full max-w-xl h-[56px] sm:h-[144px] -mt-1 sm:-mt-3 pointer-events-none">
          <Suspense fallback={null}>
            <LampScene3D lampOn={lampOn} />
          </Suspense>
        </div>

        {/* Soft warm pool of light under the lamp onto the form */}
        <div
          aria-hidden="true"
          className={`w-[240px] sm:w-[440px] h-5 sm:h-10 -mt-5 sm:-mt-9 rounded-full transition-opacity duration-700 pointer-events-none ${
            lampOn ? 'opacity-100' : 'opacity-0'
          }`}
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(255,216,122,0.52) 0%, rgba(255,200,90,0.14) 55%, rgba(0,0,0,0) 80%)',
          }}
        />

        {/* Compact Login / Sign Up Card bathed in warm lamp glow */}
        <div
          className={`relative z-20 w-full max-w-[430px] -mt-2.5 sm:-mt-4 rounded-3xl border-2 p-3 sm:p-6 transition-all duration-700 ${
            lampOn
              ? 'bg-[#FFFDF8] border-[#C9A227]/55 shadow-[0_22px_60px_-14px_rgba(235,190,90,0.34),0_12px_30px_rgba(0,0,0,0.42)]'
              : 'bg-[#12201C] border-white/15 text-[#DDE3E0] shadow-[0_18px_46px_rgba(0,0,0,0.65)]'
          }`}
        >
          {/* Tabs */}
          <div
            className={`grid grid-cols-3 gap-1 p-1 rounded-2xl mb-2 sm:mb-3 ${
              lampOn ? 'bg-[#F2EDE1]' : 'bg-[#0A1411]'
            }`}
          >
            {(
              [
                ['signin', 'Sign In'],
                ['signup', 'Sign Up'],
                ['reset', 'Reset'],
              ] as [AuthTab, string][]
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => switchTab(k)}
                className={`py-1 sm:py-1.5 px-2 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
                  tab === k
                    ? lampOn
                      ? 'bg-[#FFFDF8] text-[#0B3D2E] shadow-xs'
                      : 'bg-[#1F3A33] text-[#F2D58C]'
                    : lampOn
                      ? 'text-[#52615B] hover:text-[#16221E]'
                      : 'text-[#8FA09A] hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="space-y-0.5 mb-2 sm:mb-3">
            <h1
              className={`font-ui text-base sm:text-xl font-bold tracking-tight py-0 leading-snug ${
                lampOn ? 'text-[#0F3D34]' : 'text-[#F0E6CA]'
              }`}
            >
              {tab === 'signin'
                ? 'Sign in to Maktab-e-Sarf'
                : tab === 'signup'
                  ? 'Create your student account'
                  : 'Reset your password'}
            </h1>
            <p
              className={`text-[10.5px] sm:text-xs font-ui leading-snug ${
                lampOn ? 'text-[#525E59]' : 'text-[#9FB0AA]'
              }`}
            >
              {tab === 'signin'
                ? 'Enter your email and password, or continue with Google.'
                : tab === 'signup'
                  ? 'Quick signup — takes less than a minute.'
                  : 'Enter your registered email to receive a reset link.'}
            </p>
          </div>

          {error && (
            <div className="mb-2.5 sm:mb-4 p-2.5 sm:p-3 bg-[#FAF0F0] border border-[#9A3434]/30 rounded-xl text-[11px] sm:text-sm text-[#8F2727] flex items-start gap-2 font-ui leading-snug">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-2.5 sm:mb-4 p-2.5 sm:p-3 bg-[#E7F0ED] border border-[#0F3D34]/30 rounded-xl text-[11px] sm:text-sm text-[#0F3D34] flex items-start gap-2 font-ui leading-snug">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* SIGN IN */}
          {tab === 'signin' && (
            <form onSubmit={handleSignIn} className="space-y-2 sm:space-y-2.5">
              <div className="space-y-0.5 sm:space-y-1">
                <label
                  className={`block text-[10.5px] sm:text-[11px] font-semibold font-ui ${
                    lampOn ? 'text-[#1A211F]' : 'text-[#DCE3E0]'
                  }`}
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-[#6B7672] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="student@example.com"
                    className={`w-full h-9 sm:h-10 pl-9 pr-3 text-xs sm:text-sm font-ui rounded-2xl border focus:outline-none transition-colors ${
                      lampOn
                        ? 'bg-[#F7F4EC] border-[#E2DAC6] focus:bg-white focus:border-[#0B3D2E] text-[#16221E]'
                        : 'bg-[#0A1411] border-white/15 focus:border-[#D4AF37] text-white placeholder:text-white/35'
                    }`}
                  />
                </div>
              </div>

              <div className="space-y-0.5 sm:space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label
                    className={`text-[10.5px] sm:text-[11px] font-semibold font-ui ${
                      lampOn ? 'text-[#1A211F]' : 'text-[#DCE3E0]'
                    }`}
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => switchTab('reset')}
                    className={`text-[10.5px] sm:text-[11px] font-semibold hover:underline cursor-pointer ${
                      lampOn ? 'text-[#0B3D2E]' : 'text-[#E8C872]'
                    }`}
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <KeyRound className="w-3.5 h-3.5 text-[#6B7672] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter password"
                    className={`w-full h-9 sm:h-10 pl-9 pr-10 text-xs sm:text-sm font-ui rounded-2xl border focus:outline-none transition-colors ${
                      lampOn
                        ? 'bg-[#F7F4EC] border-[#E2DAC6] focus:bg-white focus:border-[#0B3D2E] text-[#16221E]'
                        : 'bg-[#0A1411] border-white/15 focus:border-[#D4AF37] text-white placeholder:text-white/35'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="w-8 h-8 sm:w-9 sm:h-9 text-[#6B7672] hover:text-[#1A211F] absolute right-0.5 top-1/2 -translate-y-1/2 cursor-pointer flex items-center justify-center"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-9 sm:h-10 bg-[#0B3D2E] hover:bg-[#14532D] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold rounded-2xl transition-colors cursor-pointer shadow-xs"
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          )}

          {/* SIGN UP (COMPACT, ENGLISH, NO CAPTCHA) */}
          {tab === 'signup' && (
            <form onSubmit={handleSignUp} className="space-y-1.5 sm:space-y-2">
              <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                <div className="space-y-0.5">
                  <label
                    className={`block text-[10.5px] sm:text-[11px] font-semibold font-ui ${
                      lampOn ? 'text-[#1A211F]' : 'text-[#DCE3E0]'
                    }`}
                  >
                    Username
                  </label>
                  <div className="relative">
                    <UserIcon className="w-3.5 h-3.5 text-[#6B7672] absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      required
                      maxLength={40}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="student_01"
                      className={`w-full h-8 sm:h-9 pl-7 sm:pl-8 pr-2 sm:pr-2.5 text-xs sm:text-sm font-ui rounded-xl border focus:outline-none transition-colors ${
                        lampOn
                          ? 'bg-[#F6F4EE] border-[#DED9CC] focus:bg-white focus:border-[#0F3D34] text-[#1A211F]'
                          : 'bg-[#0A1411] border-white/15 focus:border-[#D4AD5A] text-white placeholder:text-white/35'
                      }`}
                    />
                  </div>
                </div>

                <div className="space-y-0.5">
                  <label
                    className={`block text-[10.5px] sm:text-[11px] font-semibold font-ui ${
                      lampOn ? 'text-[#1A211F]' : 'text-[#DCE3E0]'
                    }`}
                  >
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-[#6B7672] absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      required
                      value={signupEmail}
                      onChange={(e) => setSignupEmail(e.target.value)}
                      placeholder="you@email.com"
                      className={`w-full h-8 sm:h-9 pl-7 sm:pl-8 pr-2 sm:pr-2.5 text-xs sm:text-sm font-ui rounded-xl border focus:outline-none transition-colors ${
                        lampOn
                          ? 'bg-[#F6F4EE] border-[#DED9CC] focus:bg-white focus:border-[#0F3D34] text-[#1A211F]'
                          : 'bg-[#0A1411] border-white/15 focus:border-[#D4AD5A] text-white placeholder:text-white/35'
                      }`}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                <div className="space-y-0.5">
                  <label
                    className={`block text-[10.5px] sm:text-[11px] font-semibold font-ui ${
                      lampOn ? 'text-[#1A211F]' : 'text-[#DCE3E0]'
                    }`}
                  >
                    Password
                  </label>
                  <div className="relative">
                    <KeyRound className="w-3.5 h-3.5 text-[#6B7672] absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      placeholder="6+ chars"
                      className={`w-full h-8 sm:h-9 pl-7 sm:pl-8 pr-8 text-xs sm:text-sm font-ui rounded-xl border focus:outline-none transition-colors ${
                        lampOn
                          ? 'bg-[#F6F4EE] border-[#DED9CC] focus:bg-white focus:border-[#0F3D34] text-[#1A211F]'
                          : 'bg-[#0A1411] border-white/15 focus:border-[#D4AD5A] text-white placeholder:text-white/35'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="w-7 h-7 sm:w-8 sm:h-8 text-[#6B7672] hover:text-[#1A211F] absolute right-0.5 top-1/2 -translate-y-1/2 cursor-pointer flex items-center justify-center"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-0.5">
                  <label
                    className={`block text-[10.5px] sm:text-[11px] font-semibold font-ui ${
                      lampOn ? 'text-[#1A211F]' : 'text-[#DCE3E0]'
                    }`}
                  >
                    Confirm password
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter"
                    className={`w-full h-8 sm:h-9 px-2.5 sm:px-3 text-xs sm:text-sm font-ui rounded-xl border focus:outline-none transition-colors ${
                      lampOn
                        ? 'bg-[#F6F4EE] border-[#DED9CC] focus:bg-white focus:border-[#0F3D34] text-[#1A211F]'
                        : 'bg-[#0A1411] border-white/15 focus:border-[#D4AD5A] text-white placeholder:text-white/35'
                    }`}
                  />
                </div>
              </div>

              <ul className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] sm:text-[10.5px]">
                {rulesCheck.map((item, i) => (
                  <li
                    key={i}
                    className={`inline-flex items-center gap-1 font-ui leading-tight ${
                      item.ok
                        ? lampOn
                          ? 'text-[#0F3D34] font-semibold'
                          : 'text-[#84D1B8] font-semibold'
                        : lampOn
                          ? 'text-[#66726E]'
                          : 'text-[#7F8E88]'
                    }`}
                  >
                    <CheckCircle2 className="w-3 h-3 shrink-0" />
                    <span>{item.label}</span>
                  </li>
                ))}
              </ul>

              {signupPassword.length > 0 && (
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 bg-[#DED9CC]/60 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${strength.color}`}
                      style={{ width: `${strength.score}%` }}
                    />
                  </div>
                  <span className={`text-[10px] font-ui ${lampOn ? 'text-[#525E59]' : 'text-[#9FB0AA]'}`}>
                    {strength.label}
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full h-9 sm:h-10 bg-[#0B3D2E] hover:bg-[#14532D] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold rounded-2xl transition-colors cursor-pointer shadow-xs"
              >
                {loading ? 'Creating account...' : 'Create Account'}
              </button>
            </form>
          )}

          {/* PASSWORD RESET */}
          {tab === 'reset' && (
            <form onSubmit={handlePasswordReset} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  className={`block text-xs font-semibold font-ui ${
                    lampOn ? 'text-[#1A211F]' : 'text-[#DCE3E0]'
                  }`}
                >
                  Registered email address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#6B7672] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="student@example.com"
                    className={`w-full h-11 pl-10 pr-4 text-sm font-ui rounded-2xl border focus:outline-none transition-colors ${
                      lampOn
                        ? 'bg-[#F7F4EC] border-[#E2DAC6] focus:bg-white focus:border-[#0B3D2E] text-[#16221E]'
                        : 'bg-[#0A1411] border-white/15 focus:border-[#D4AF37] text-white placeholder:text-white/35'
                    }`}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 bg-[#0B3D2E] hover:bg-[#14532D] disabled:opacity-60 text-white text-sm font-semibold rounded-2xl transition-colors cursor-pointer shadow-xs"
              >
                {loading ? 'Sending link...' : 'Send Reset Link'}
              </button>
            </form>
          )}

          {tab !== 'reset' && (
            <div className="space-y-1.5 sm:space-y-2 pt-2 sm:pt-3 mt-2 sm:mt-3 border-t border-[#DED9CC]/50">
              <div className="flex items-center gap-2.5 text-[10.5px] sm:text-[11px] text-[#6B7672]">
                <div className="flex-1 h-px bg-[#DED9CC]/60" />
                <span>or</span>
                <div className="flex-1 h-px bg-[#DED9CC]/60" />
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className={`w-full h-9 sm:h-10 px-4 border text-xs sm:text-sm font-semibold rounded-2xl transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                  lampOn
                    ? 'border-[#E2DAC6] bg-white hover:bg-[#F7F4EC] text-[#16221E]'
                    : 'border-white/15 bg-white/5 hover:bg-white/10 text-white'
                }`}
              >
                <span className="font-bold text-[#0B3D2E] bg-[#E8F2EE] w-5 h-5 rounded-full inline-flex items-center justify-center text-[11px]">
                  G
                </span>
                <span>Continue with Google</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Compact Contact & Footer Credit */}
      <footer className="relative z-10 pb-1.5 sm:pb-2.5 px-2.5 flex flex-col items-center gap-1 text-center shrink-0">
        <OwnerContactLinks variant="auth" />
        <p className="text-[10px] sm:text-[11px] font-ui text-white/65 leading-tight">
          Developed by{' '}
          <span className="font-semibold text-[#F2D58C]">Muhammad Muzammil Hussain</span>
        </p>
      </footer>
    </div>
  );
}
