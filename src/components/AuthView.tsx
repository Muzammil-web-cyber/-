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
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  User as UserIcon,
} from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';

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
  if (score <= 1) return { label: 'Weak', score: 25, color: 'bg-[#9A3434]' };
  if (score === 2) return { label: 'Medium', score: 55, color: 'bg-[#A67C2E]' };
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
      return 'Invalid email or password. Please check and try again.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a moment and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method → Email/Password). Please use Google Sign-In for now.';
    case 'auth/popup-closed-by-user':
      return '';
    default:
      return 'Could not complete sign in. Please check your internet connection and try again.';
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
    if (!loginEmail.trim() || !loginPassword) {
      setError('Please enter both your email address and password.');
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

    const cleanUser = username.trim().replace(/[^a-zA-Z0-9_\-.]/g, '');
    if (cleanUser.length < 3) {
      setError('Username must be at least 3 letters or numbers.');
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
        'Please use a strong password with at least 8 characters, uppercase and lowercase letters, a number, and a special symbol (e.g. @ # $).'
      );
      return;
    }
    if (signupPassword !== confirmPassword) {
      setError('Password and confirm password do not match.');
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
        'Account created successfully! A verification link has been sent to your email.'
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

    if (!resetEmail.trim() || !resetEmail.includes('@')) {
      setError('Please enter your registered email address.');
      return;
    }

    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, resetEmail.trim());
      setSuccessMsg(
        'A password reset link has been sent to your email. Please check your Spam folder if you do not see it.'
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
    { label: 'At least 8 characters', ok: signupPassword.length >= 8 },
    {
      label: 'Uppercase (A-Z) & lowercase (a-z)',
      ok: /[A-Z]/.test(signupPassword) && /[a-z]/.test(signupPassword),
    },
    { label: 'At least one number (0-9)', ok: /[0-9]/.test(signupPassword) },
    { label: 'At least one symbol (@ # $ ! etc.)', ok: /[^A-Za-z0-9]/.test(signupPassword) },
  ];

  return (
    <div dir="ltr" lang="en" className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 pb-20 font-ui page-enter">
      {!hideBack && (
        <button
          type="button"
          onClick={onBack}
          className="touch-btn inline-flex items-center gap-2 text-sm font-semibold text-[#0F3D34] hover:underline mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Back to Home</span>
        </button>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 bg-white border border-[#DED9CC] rounded-2xl overflow-hidden shadow-sm">
        {/* Side Panel */}
        <div className="hidden lg:flex lg:col-span-5 relative bg-[#0F3D34] text-white flex-col justify-between p-10">
          <img
            src={HERO_IMG}
            alt="Maktab-e-Sarf"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F3D34] via-[#0F3D34]/75 to-[#0F3D34]/55" />

          <div className="relative z-10 space-y-2">
            <p className="text-3xl font-bold tracking-tight">Maktab-e-Sarf</p>
            <p dir="rtl" lang="ur" className="font-editorial text-xl text-white/95 leading-[2]">
              مکتبِ صرف
            </p>
            <p className="text-sm text-white/85 leading-relaxed pt-1">
              Structured, step-by-step Arabic morphology learning built for clarity and mastery.
            </p>
          </div>

          <div className="relative z-10 space-y-4">
            <p dir="rtl" lang="ar" className="font-arabic text-2xl leading-[2.2] text-right">
              رَبِّ زِدْنِي عِلْمًا
            </p>
            <div className="text-sm text-white/90 space-y-2 border-t border-white/20 pt-4">
              <p>• 5 structured levels with 90% pass unlocking</p>
              <p>• 81 Sarf rules with downloadable PDF</p>
              <p>• Written exams, notebook photos & certificate</p>
            </div>
          </div>
        </div>

        {/* Form Area */}
        <div className="lg:col-span-7 p-6 sm:p-10 space-y-6">
          {/* Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#EFECE4] rounded-xl w-fit">
            {(
              [
                ['signin', 'Sign In'],
                ['signup', 'Sign Up'],
                ['reset', 'Reset Password'],
              ] as [AuthTab, string][]
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => switchTab(k)}
                className={`min-h-[44px] px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
            <h1 className="text-2xl sm:text-3xl font-bold text-[#1A211F] leading-snug">
              {tab === 'signin'
                ? 'Sign in to your account'
                : tab === 'signup'
                  ? 'Create a new student account'
                  : 'Reset your password'}
            </h1>
            <p className="text-sm text-[#525E59] leading-relaxed">
              {tab === 'signin'
                ? 'Enter your email and password, or continue with your Google account.'
                : tab === 'signup'
                  ? 'Register with your username, email address, and a strong password.'
                  : 'Enter your registered email address to receive a password reset link.'}
            </p>
          </div>

          {error && (
            <div className="p-4 bg-[#FAF0F0] border border-[#9A3434]/30 rounded-xl text-sm text-[#9A3434] flex items-start gap-2.5 leading-relaxed">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-4 bg-[#E7F0ED] border border-[#0F3D34]/30 rounded-xl text-sm text-[#0F3D34] flex items-start gap-2.5 leading-relaxed">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* SIGN IN */}
          {tab === 'signin' && (
            <form onSubmit={handleSignIn} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-[#1A211F]">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#525E59] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="student@example.com"
                    className="w-full min-h-[48px] pl-10 pr-4 py-2.5 text-base font-ui border border-[#DED9CC] rounded-xl bg-[#F6F4EE] focus:bg-white focus:outline-none focus:border-[#0F3D34]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-sm font-semibold text-[#1A211F]">Password</label>
                  <button
                    type="button"
                    onClick={() => switchTab('reset')}
                    className="text-sm font-semibold text-[#0F3D34] hover:underline cursor-pointer min-h-[36px] px-1"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#525E59] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full min-h-[48px] pl-10 pr-11 py-2.5 text-base font-ui border border-[#DED9CC] rounded-xl bg-[#F6F4EE] focus:bg-white focus:outline-none focus:border-[#0F3D34]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="min-w-[40px] min-h-[40px] p-1 text-[#525E59] hover:text-[#1A211F] absolute right-1 top-1/2 -translate-y-1/2 cursor-pointer flex items-center justify-center"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] py-3 bg-[#0F3D34] hover:bg-[#175246] disabled:opacity-60 text-white font-semibold rounded-xl transition-colors cursor-pointer"
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          )}

          {/* SIGN UP */}
          {tab === 'signup' && (
            <form onSubmit={handleSignUp} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-[#1A211F]">Username</label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-[#525E59] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      maxLength={40}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="e.g. student_01"
                      className="w-full min-h-[48px] pl-10 pr-3 py-2.5 text-base font-ui border border-[#DED9CC] rounded-xl bg-[#F6F4EE] focus:bg-white focus:outline-none focus:border-[#0F3D34]"
                    />
                  </div>
                  <p className="text-xs text-[#525E59]">
                    At least 3 letters or numbers (Example: student_01)
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-[#1A211F]">Email Address</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#525E59] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={signupEmail}
                      onChange={(e) => setSignupEmail(e.target.value)}
                      placeholder="student@example.com"
                      className="w-full min-h-[48px] pl-10 pr-3 py-2.5 text-base font-ui border border-[#DED9CC] rounded-xl bg-[#F6F4EE] focus:bg-white focus:outline-none focus:border-[#0F3D34]"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-[#1A211F]">Password</label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-[#525E59] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      placeholder="Create a strong password"
                      className="w-full min-h-[48px] pl-10 pr-11 py-2.5 text-base font-ui border border-[#DED9CC] rounded-xl bg-[#F6F4EE] focus:bg-white focus:outline-none focus:border-[#0F3D34]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="min-w-[40px] min-h-[40px] p-1 text-[#525E59] hover:text-[#1A211F] absolute right-1 top-1/2 -translate-y-1/2 cursor-pointer flex items-center justify-center"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-[#1A211F]">Confirm Password</label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full min-h-[48px] px-3.5 py-2.5 text-base font-ui border border-[#DED9CC] rounded-xl bg-[#F6F4EE] focus:bg-white focus:outline-none focus:border-[#0F3D34]"
                  />
                </div>
              </div>

              {/* Password Rules Box */}
              <div className="bg-[#F6F4EE] border border-[#DED9CC] rounded-xl p-4 space-y-2">
                <p className="text-xs font-semibold text-[#1A211F]">Password requirements:</p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                  {rulesCheck.map((item, i) => (
                    <li
                      key={i}
                      className={`inline-flex items-center gap-1.5 leading-snug ${
                        item.ok ? 'text-[#0F3D34] font-semibold' : 'text-[#525E59]'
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
                  <p className="text-xs text-[#525E59]">
                    Password strength: <strong>{strength.label}</strong>
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] py-3 bg-[#0F3D34] hover:bg-[#175246] disabled:opacity-60 text-white font-semibold rounded-xl transition-colors cursor-pointer"
              >
                {loading ? 'Creating account...' : 'Create Account'}
              </button>
            </form>
          )}

          {/* PASSWORD RESET */}
          {tab === 'reset' && (
            <form onSubmit={handlePasswordReset} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-[#1A211F]">Registered Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#525E59] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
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
                className="w-full min-h-[48px] py-3 bg-[#0F3D34] hover:bg-[#175246] disabled:opacity-60 text-white font-semibold rounded-xl transition-colors cursor-pointer"
              >
                {loading ? 'Sending reset link...' : 'Send Password Reset Link'}
              </button>
            </form>
          )}

          {tab !== 'reset' && (
            <div className="space-y-4 pt-2">
              <div className="flex items-center gap-3 text-sm text-[#525E59]">
                <div className="flex-1 h-px bg-[#DED9CC]" />
                <span>or</span>
                <div className="flex-1 h-px bg-[#DED9CC]" />
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full min-h-[48px] py-3 px-4 border border-[#DED9CC] bg-white hover:bg-[#F6F4EE] text-[#1A211F] font-semibold rounded-xl transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <span className="font-ui font-bold text-[#0F3D34]">G</span>
                <span>Continue with Google</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <p className="text-center text-xs font-ui text-[#525E59] mt-6">
        Developed by <span className="font-semibold text-[#0F3D34]">Muhammad Muzammil Hussain</span>
      </p>
    </div>
  );
}
