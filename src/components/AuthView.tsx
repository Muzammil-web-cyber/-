import { useState } from 'react';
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
import { LampScene3D } from './LampScene3D';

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
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { label: 'Weak', score: 25, color: 'bg-[#A63A3A]' };
  if (score === 2) return { label: 'Fair', score: 55, color: 'bg-[#B3862D]' };
  if (score === 3) return { label: 'Good', score: 80, color: 'bg-[#1f6b5a]' };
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
      return 'Password must be at least 8 characters long.';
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
    const meetsLength = signupPassword.length >= 8;
    const meetsUpper = /[A-Z]/.test(signupPassword);
    const meetsLower = /[a-z]/.test(signupPassword);
    const meetsNumber = /[0-9]/.test(signupPassword);
    const meetsSymbol = /[^A-Za-z0-9]/.test(signupPassword);
    if (!meetsLength || !meetsUpper || !meetsLower || !meetsNumber || !meetsSymbol) {
      setError(
        'Password must be at least 8 characters and include uppercase, lowercase, a number, and a symbol.'
      );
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
    { label: 'At least 8 characters', ok: signupPassword.length >= 8 },
    {
      label: 'Uppercase (A-Z) & lowercase (a-z)',
      ok: /[A-Z]/.test(signupPassword) && /[a-z]/.test(signupPassword),
    },
    { label: 'At least one number (0-9)', ok: /[0-9]/.test(signupPassword) },
    { label: 'At least one symbol (@ # $ !)', ok: /[^A-Za-z0-9]/.test(signupPassword) },
  ];

  return (
    <div
      dir="ltr"
      lang="en"
      className="relative min-h-screen w-full overflow-hidden font-ui text-[#1A211F] flex flex-col justify-between transition-colors duration-700"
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
      {/* Top Bar Controls */}
      <div className="relative z-20 w-full max-w-5xl mx-auto px-4 pt-2.5 flex items-center justify-between gap-3">
        {!hideBack ? (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium text-[#E8E2D2] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
        ) : (
          <span className="text-sm font-semibold tracking-wide text-[#E8C872]">
            Maktab-e-Sarf
          </span>
        )}

        <button
          type="button"
          onClick={() => setLampOn((v) => !v)}
          aria-pressed={lampOn}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
            lampOn
              ? 'bg-[#D4AD5A]/20 border-[#D4AD5A]/55 text-[#F6DF9C] hover:bg-[#D4AD5A]/30'
              : 'bg-white/5 border-white/20 text-white/75 hover:bg-white/10'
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

      {/* Compact 3D Hanging Illuminated Lamp Directly Above the Login Card */}
      <div className="relative z-10 w-full flex flex-col items-center justify-start px-3 sm:px-6 pb-3">
        <div className="relative w-full max-w-xl h-[132px] sm:h-[152px] -mt-3 pointer-events-none">
          <LampScene3D lampOn={lampOn} />
        </div>

        {/* Soft warm pool of light under the lamp onto the form */}
        <div
          aria-hidden="true"
          className={`w-[290px] sm:w-[440px] h-10 -mt-9 rounded-full transition-opacity duration-700 pointer-events-none ${
            lampOn ? 'opacity-100' : 'opacity-0'
          }`}
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(255,216,122,0.52) 0%, rgba(255,200,90,0.14) 55%, rgba(0,0,0,0) 80%)',
          }}
        />

        {/* Compact Login / Sign Up Card bathed in warm lamp glow */}
        <div
          className={`relative z-20 w-full max-w-[430px] -mt-4 rounded-2xl border p-4 sm:p-5 transition-all duration-700 ${
            lampOn
              ? 'bg-[#FCFBF7] border-[#E4CE95]/80 shadow-[0_20px_58px_-14px_rgba(235,190,90,0.32),0_10px_28px_rgba(0,0,0,0.45)]'
              : 'bg-[#12201C] border-white/12 text-[#DDE3E0] shadow-[0_18px_46px_rgba(0,0,0,0.65)]'
          }`}
        >
          {/* Tabs */}
          <div
            className={`grid grid-cols-3 gap-1 p-1 rounded-xl mb-3 ${
              lampOn ? 'bg-[#EFECE4]' : 'bg-[#0A1411]'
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
                className={`py-1.5 px-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  tab === k
                    ? lampOn
                      ? 'bg-white text-[#0F3D34] shadow-xs'
                      : 'bg-[#1F3A33] text-[#F2D58C]'
                    : lampOn
                      ? 'text-[#525E59] hover:text-[#1A211F]'
                      : 'text-[#8FA09A] hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="space-y-0.5 mb-3">
            <h1
              className={`font-ui text-lg sm:text-xl font-bold tracking-tight py-0 leading-snug ${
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
              className={`text-[11px] sm:text-xs font-ui leading-snug ${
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
            <div className="mb-4 p-3 bg-[#FAF0F0] border border-[#9A3434]/30 rounded-xl text-xs sm:text-sm text-[#8F2727] flex items-start gap-2 font-ui leading-snug">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3 bg-[#E7F0ED] border border-[#0F3D34]/30 rounded-xl text-xs sm:text-sm text-[#0F3D34] flex items-start gap-2 font-ui leading-snug">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* SIGN IN */}
          {tab === 'signin' && (
            <form onSubmit={handleSignIn} className="space-y-2.5">
              <div className="space-y-1">
                <label
                  className={`block text-[11px] font-semibold font-ui ${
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
                    className={`w-full h-9 sm:h-10 pl-9 pr-3 text-xs sm:text-sm font-ui rounded-xl border focus:outline-none transition-colors ${
                      lampOn
                        ? 'bg-[#F6F4EE] border-[#DED9CC] focus:bg-white focus:border-[#0F3D34] text-[#1A211F]'
                        : 'bg-[#0A1411] border-white/15 focus:border-[#D4AD5A] text-white placeholder:text-white/35'
                    }`}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label
                    className={`text-[11px] font-semibold font-ui ${
                      lampOn ? 'text-[#1A211F]' : 'text-[#DCE3E0]'
                    }`}
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => switchTab('reset')}
                    className={`text-[11px] font-semibold hover:underline cursor-pointer ${
                      lampOn ? 'text-[#0F3D34]' : 'text-[#E8C872]'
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
                    className={`w-full h-9 sm:h-10 pl-9 pr-10 text-xs sm:text-sm font-ui rounded-xl border focus:outline-none transition-colors ${
                      lampOn
                        ? 'bg-[#F6F4EE] border-[#DED9CC] focus:bg-white focus:border-[#0F3D34] text-[#1A211F]'
                        : 'bg-[#0A1411] border-white/15 focus:border-[#D4AD5A] text-white placeholder:text-white/35'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="w-9 h-9 text-[#6B7672] hover:text-[#1A211F] absolute right-0.5 top-1/2 -translate-y-1/2 cursor-pointer flex items-center justify-center"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-10 bg-[#0F3D34] hover:bg-[#175246] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors cursor-pointer"
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          )}

          {/* SIGN UP (COMPACT, ENGLISH, NO CAPTCHA) */}
          {tab === 'signup' && (
            <form onSubmit={handleSignUp} className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="space-y-0.5">
                  <label
                    className={`block text-[11px] font-semibold font-ui ${
                      lampOn ? 'text-[#1A211F]' : 'text-[#DCE3E0]'
                    }`}
                  >
                    Username
                  </label>
                  <div className="relative">
                    <UserIcon className="w-3.5 h-3.5 text-[#6B7672] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      required
                      maxLength={40}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="student_01"
                      className={`w-full h-9 pl-8 pr-2.5 text-xs sm:text-sm font-ui rounded-xl border focus:outline-none transition-colors ${
                        lampOn
                          ? 'bg-[#F6F4EE] border-[#DED9CC] focus:bg-white focus:border-[#0F3D34] text-[#1A211F]'
                          : 'bg-[#0A1411] border-white/15 focus:border-[#D4AD5A] text-white placeholder:text-white/35'
                      }`}
                    />
                  </div>
                </div>

                <div className="space-y-0.5">
                  <label
                    className={`block text-[11px] font-semibold font-ui ${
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
                      value={signupEmail}
                      onChange={(e) => setSignupEmail(e.target.value)}
                      placeholder="you@email.com"
                      className={`w-full h-9 pl-8 pr-2.5 text-xs sm:text-sm font-ui rounded-xl border focus:outline-none transition-colors ${
                        lampOn
                          ? 'bg-[#F6F4EE] border-[#DED9CC] focus:bg-white focus:border-[#0F3D34] text-[#1A211F]'
                          : 'bg-[#0A1411] border-white/15 focus:border-[#D4AD5A] text-white placeholder:text-white/35'
                      }`}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="space-y-0.5">
                  <label
                    className={`block text-[11px] font-semibold font-ui ${
                      lampOn ? 'text-[#1A211F]' : 'text-[#DCE3E0]'
                    }`}
                  >
                    Password
                  </label>
                  <div className="relative">
                    <KeyRound className="w-3.5 h-3.5 text-[#6B7672] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      placeholder="Strong password"
                      className={`w-full h-9 pl-8 pr-9 text-xs sm:text-sm font-ui rounded-xl border focus:outline-none transition-colors ${
                        lampOn
                          ? 'bg-[#F6F4EE] border-[#DED9CC] focus:bg-white focus:border-[#0F3D34] text-[#1A211F]'
                          : 'bg-[#0A1411] border-white/15 focus:border-[#D4AD5A] text-white placeholder:text-white/35'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="w-8 h-8 text-[#6B7672] hover:text-[#1A211F] absolute right-0.5 top-1/2 -translate-y-1/2 cursor-pointer flex items-center justify-center"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-0.5">
                  <label
                    className={`block text-[11px] font-semibold font-ui ${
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
                    placeholder="Re-enter password"
                    className={`w-full h-9 px-3 text-xs sm:text-sm font-ui rounded-xl border focus:outline-none transition-colors ${
                      lampOn
                        ? 'bg-[#F6F4EE] border-[#DED9CC] focus:bg-white focus:border-[#0F3D34] text-[#1A211F]'
                        : 'bg-[#0A1411] border-white/15 focus:border-[#D4AD5A] text-white placeholder:text-white/35'
                    }`}
                  />
                </div>
              </div>

              <ul className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px] pt-0.5">
                {rulesCheck.map((item, i) => (
                  <li
                    key={i}
                    className={`inline-flex items-center gap-1 font-ui leading-tight truncate ${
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
                    <span className="truncate">{item.label}</span>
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
                className="w-full h-10 bg-[#0F3D34] hover:bg-[#175246] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors cursor-pointer"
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
                    className={`w-full h-11 pl-10 pr-4 text-sm font-ui rounded-xl border focus:outline-none transition-colors ${
                      lampOn
                        ? 'bg-[#F6F4EE] border-[#DED9CC] focus:bg-white focus:border-[#0F3D34] text-[#1A211F]'
                        : 'bg-[#0A1411] border-white/15 focus:border-[#D4AD5A] text-white placeholder:text-white/35'
                    }`}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 bg-[#0F3D34] hover:bg-[#175246] disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer"
              >
                {loading ? 'Sending link...' : 'Send Reset Link'}
              </button>
            </form>
          )}

          {tab !== 'reset' && (
            <div className="space-y-2 pt-3 mt-3 border-t border-[#DED9CC]/50">
              <div className="flex items-center gap-3 text-[11px] text-[#6B7672]">
                <div className="flex-1 h-px bg-[#DED9CC]/60" />
                <span>or</span>
                <div className="flex-1 h-px bg-[#DED9CC]/60" />
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className={`w-full h-10 px-4 border text-xs sm:text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                  lampOn
                    ? 'border-[#DED9CC] bg-white hover:bg-[#F6F4EE] text-[#1A211F]'
                    : 'border-white/15 bg-white/5 hover:bg-white/10 text-white'
                }`}
              >
                <span className="font-bold text-[#0F3D34] bg-[#E7F0ED] w-5 h-5 rounded-full inline-flex items-center justify-center text-[11px]">
                  G
                </span>
                <span>Continue with Google</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Compact Footer Credit */}
      <footer className="relative z-10 pb-2.5 text-center">
        <p className="text-[11px] font-ui text-white/65">
          Developed by{' '}
          <span className="font-semibold text-[#F2D58C]">Muhammad Muzammil Hussain</span>
        </p>
      </footer>
    </div>
  );
}
