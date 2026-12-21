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
  Save,
  Sun,
  User as UserIcon,
} from 'lucide-react';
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
  onUserUpdated,
  onNavigate,
  onOpenChapter,
  onSignOut,
}: ProfileViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Editable Profile fields
  const [nameInput, setNameInput] = useState(user.displayName);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [nameBusy, setNameBusy] = useState(false);

  // Password Change fields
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
      setNotice({ type: 'err', text: 'Please select a valid image file (JPG, PNG, or WebP).' });
      return;
    }

    setPhotoBusy(true);
    setNotice(null);
    try {
      const dataUrl = await compressAvatarImage(file);
      await updateStudentProfile({ uid: user.uid, photoUrl: dataUrl });
      onUserUpdated({ ...user, photoUrl: dataUrl });
      setNotice({ type: 'ok', text: 'Profile photo updated successfully.' });
    } catch {
      setNotice({
        type: 'err',
        text: 'Could not upload profile photo. Please try a smaller image.',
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
      setNotice({ type: 'err', text: 'Display name must be at least 2 characters.' });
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
      setNotice({ type: 'ok', text: 'Your name has been updated successfully.' });
    } catch {
      setNotice({ type: 'err', text: 'Failed to update name. Please try again.' });
    } finally {
      setNameBusy(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbUser || !user.email) return;
    if (newPassword.length < 6) {
      setNotice({ type: 'err', text: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setNotice({ type: 'err', text: 'New passwords do not match.' });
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
      setNotice({ type: 'ok', text: 'Your password has been changed successfully.' });
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        setNotice({ type: 'err', text: 'Current password is incorrect.' });
      } else {
        setNotice({
          type: 'err',
          text: 'Could not update password. You can use the Reset Link option instead.',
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
        text: 'Verification email sent! Please check your inbox and sign out/in after clicking the link.',
      });
    } catch {
      setNotice({
        type: 'err',
        text: 'Could not send verification email right now. Please try again later.',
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
        text: `A password reset link has been sent to ${user.email}.`,
      });
    } catch {
      setNotice({ type: 'err', text: 'Failed to send password reset email.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div dir="ltr" lang="en" className="max-w-5xl mx-auto px-4 sm:px-6 py-10 pb-20 space-y-8 font-ui page-enter">
      {/* Identity Header with Editable Avatar */}
      <div className="bg-white border border-[#DED9CC] rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 flex-1">
          <div className="relative w-20 h-20 shrink-0">
            {user.photoUrl ? (
              <img
                src={user.photoUrl}
                alt={user.displayName}
                className="w-20 h-20 rounded-full object-cover border-2 border-[#0F3D34]"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-[#E7F0ED] text-[#0F3D34] border-2 border-[#0F3D34]/20 flex items-center justify-center">
                <UserIcon className="w-9 h-9" />
              </div>
            )}
            <button
              type="button"
              disabled={photoBusy}
              onClick={() => fileInputRef.current?.click()}
              title="Change Profile Photo"
              className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#0F3D34] hover:bg-[#175246] text-white flex items-center justify-center shadow-sm cursor-pointer disabled:opacity-60"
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
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#525E59]">
              <span className="font-semibold text-[#0F3D34]">
                {isTeacher ? 'Teacher Account' : 'Student Account'}
              </span>
              {user.username && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">@{user.username}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="truncate">{user.email}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-[#1A211F] truncate">
              {user.displayName}
            </h1>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {isVerified ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F3D34]">
                  <CheckCircle2 className="w-4 h-4" />
                  Email Verified
                </span>
              ) : (
                <button
                  onClick={handleResendVerification}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A67C2E] hover:underline cursor-pointer"
                >
                  <Mail className="w-4 h-4" />
                  Resend Verification Email
                </button>
              )}
              <span aria-hidden="true" className="text-[#DED9CC]">|</span>
              <button
                onClick={handleSendPasswordReset}
                disabled={busy}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F3D34] hover:underline cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                Send Reset Link
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            onClick={() => onNavigate('certificate')}
            className="px-4 py-2.5 text-xs font-semibold bg-[#E7F0ED] text-[#0F3D34] hover:bg-[#d8e7e2] rounded-xl transition-colors cursor-pointer"
          >
            Certificate Inbox
          </button>
          <button
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#9A3434] bg-[#FAF0F0] hover:bg-[#f4dfdf] rounded-xl transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`px-4 py-3 rounded-xl border text-sm flex items-center gap-2 ${
            notice.type === 'ok'
              ? 'bg-[#E7F0ED] border-[#0F3D34]/25 text-[#0F3D34]'
              : 'bg-[#FAF0F0] border-[#9A3434]/30 text-[#9A3434]'
          }`}
        >
          {notice.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Account Settings: Name & Password */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleSaveName}
          className="bg-white border border-[#DED9CC] rounded-2xl p-6 space-y-4"
        >
          <h2 className="text-lg font-bold text-[#1A211F]">Edit Display Name</h2>
          <p className="text-xs text-[#525E59]">
            This name appears on your profile, leaderboard, and official certificate.
          </p>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#1A211F]">Full Name</label>
            <input
              type="text"
              required
              maxLength={80}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#DED9CC] rounded-lg bg-[#F6F4EE] focus:bg-white focus:outline-none focus:border-[#0F3D34]"
            />
          </div>
          <button
            type="submit"
            disabled={nameBusy}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0F3D34] hover:bg-[#175246] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold rounded-lg cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{nameBusy ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </form>

        <div className="bg-white border border-[#DED9CC] rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#1A211F]">Change Password</h2>
          {hasPasswordProvider ? (
            <form onSubmit={handleChangePassword} className="space-y-3">
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current password"
                className="w-full px-3.5 py-2.5 text-sm border border-[#DED9CC] rounded-lg bg-[#F6F4EE] focus:bg-white focus:outline-none focus:border-[#0F3D34]"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (min 6)"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DED9CC] rounded-lg bg-[#F6F4EE] focus:bg-white focus:outline-none focus:border-[#0F3D34]"
                />
                <input
                  type="password"
                  required
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DED9CC] rounded-lg bg-[#F6F4EE] focus:bg-white focus:outline-none focus:border-[#0F3D34]"
                />
              </div>
              <button
                type="submit"
                disabled={pwBusy}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0F3D34] hover:bg-[#175246] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold rounded-lg cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
                <span>{pwBusy ? 'Updating...' : 'Update Password'}</span>
              </button>
            </form>
          ) : (
            <div className="space-y-3 text-sm text-[#525E59]">
              <p>
                You signed in with Google. You can also send a password reset link to your email to
                set a password for email sign-in.
              </p>
              <button
                type="button"
                onClick={handleSendPasswordReset}
                disabled={busy}
                className="px-4 py-2 bg-[#E7F0ED] text-[#0F3D34] text-xs font-semibold rounded-lg cursor-pointer"
              >
                Send Password Setup Link
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#DED9CC] rounded-xl p-5">
          <p className="text-xs text-[#525E59] mb-1">Current Rank</p>
          <p className="text-lg font-bold text-[#0F3D34]">{rankInfo.current.title}</p>
        </div>
        <div className="bg-white border border-[#DED9CC] rounded-xl p-5">
          <p className="text-xs text-[#525E59] mb-1">Knowledge Lights</p>
          <p className="text-2xl font-bold text-[#A67C2E] tabular-nums inline-flex items-center gap-1.5">
            <Sun className="w-5 h-5" />
            {user.knowledgeLights}
          </p>
        </div>
        <div className="bg-white border border-[#DED9CC] rounded-xl p-5">
          <p className="text-xs text-[#525E59] mb-1">Earned Seals</p>
          <p className="text-2xl font-bold text-[#0F3D34] tabular-nums inline-flex items-center gap-1.5">
            <Award className="w-5 h-5" />
            {user.earnedSeals?.length ?? 0}
          </p>
        </div>
        <div className="bg-white border border-[#DED9CC] rounded-xl p-5">
          <p className="text-xs text-[#525E59] mb-1">Study Streak</p>
          <p className="text-2xl font-bold text-[#1A211F] tabular-nums inline-flex items-center gap-1.5">
            <Flame className="w-5 h-5" />
            {user.streakDays || 1} days
          </p>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#DED9CC] rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#1A211F]">
            Recent Quiz Results ({attempts.length})
          </h2>
          {attempts.length === 0 ? (
            <p className="text-sm text-[#525E59]">No quiz attempts recorded yet.</p>
          ) : (
            <div className="divide-y divide-[#EFECE4]">
              {attempts.slice(0, 6).map((a) => (
                <button
                  key={a.id}
                  onClick={() => onOpenChapter(a.chapterId)}
                  className="w-full py-3 text-left flex items-center justify-between gap-3 hover:bg-[#F6F4EE]/60 px-2 rounded cursor-pointer"
                >
                  <p className="text-sm font-semibold text-[#1A211F] truncate" dir="auto">
                    {a.chapterTitle}
                  </p>
                  <span className="text-sm font-bold text-[#0F3D34] tabular-nums shrink-0">
                    {a.score}/{a.total || 10}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white border border-[#DED9CC] rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#1A211F]">
            Written Submissions ({submissions.length})
          </h2>
          {submissions.length === 0 ? (
            <p className="text-sm text-[#525E59]">No written or photo exercises submitted yet.</p>
          ) : (
            <div className="divide-y divide-[#EFECE4]">
              {submissions.slice(0, 6).map((s) => (
                <button
                  key={s.id}
                  onClick={() => onOpenChapter(s.chapterId)}
                  className="w-full py-3 text-left flex items-center justify-between gap-3 hover:bg-[#F6F4EE]/60 px-2 rounded cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1A211F] truncate" dir="auto">
                      {s.chapterTitle} — Q{s.questionIndex}
                    </p>
                    <p className="text-xs text-[#525E59]">
                      {s.submissionType === 'photo' ? 'Notebook Photo' : 'Typed Answer'}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold shrink-0 ${
                      s.status === 'approved'
                        ? 'text-[#0F3D34]'
                        : s.status === 'needs_revision'
                          ? 'text-[#9A3434]'
                          : 'text-[#A67C2E]'
                    }`}
                  >
                    {s.status === 'approved'
                      ? `${s.teacherScore}/10`
                      : s.status === 'needs_revision'
                        ? 'Needs Revision'
                        : 'Pending'}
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
