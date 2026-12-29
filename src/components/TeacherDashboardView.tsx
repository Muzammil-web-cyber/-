import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  Camera,
  CheckCircle2,
  Eye,
  Lock,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Trophy,
  Unlock,
  Users,
  Volume2,
  Mic,
  X,
  AlertTriangle,
  FileText,
  ZoomIn,
} from 'lucide-react';
import { ALL_CHAPTERS, CURRICULUM_STAGES, RULES_LEVEL_COMPLETE_ID } from '../data/curriculum';
import {
  fetchAllCertificateRequests,
  fetchAllFeaturedStudentsForTeacher,
  fetchAllLevelExamRecordingsForTeacher,
  fetchAllTestsForTeacher,
  fetchLeaderboard,
  fetchSubmissionPhoto,
  fetchTeacherObjectiveAttempts,
  fetchTeacherStudents,
  fetchTeacherSubmissions,
  fetchTestSubmissionsForTeacher,
  fetchWeeklyDailyQuizAttemptsForTeacher,
  gradeLevelExamRecording,
  gradeSubmission,
  reviewCertificateRequest,
  saveFileSearchConfig,
  sendDirectTeacherMessage,
  syncWeeklyDailyScoresForTeacher,
  updateStudentLevelAccess,
} from '../lib/firestoreService';
import { auth } from '../lib/firebase';
import { sendTeacherPushBroadcast } from '../lib/webPush';
import { getWeeklyCutoffDateKey, getWeekStartDateKey } from '../lib/dailyQuestions';
import { getRankForLights } from '../lib/ranks';
import { isStudentLevelUnlockedForControlPanel } from '../lib/stageUnlock';
import { formatTimestampUrdu } from '../lib/speech';
import { StudentAvatar } from './StudentAvatar';
import { ViewLoadingFallback } from './ViewLoadingFallback';

const TeacherFeaturedPanel = lazy(() =>
  import('./TeacherFeaturedPanel').then((m) => ({ default: m.TeacherFeaturedPanel }))
);
const TeacherTestsPanel = lazy(() =>
  import('./TeacherTestsPanel').then((m) => ({ default: m.TeacherTestsPanel }))
);
import type {
  CertificateRequest,
  DailyQuizAttempt,
  FeaturedStudent,
  LeaderboardEntry,
  ObjectiveAttempt,
  StageId,
  Test,
  TestSubmission,
  UserProfile,
  WrittenSubmission,
} from '../types/sarf';
import type { LevelExamRecording } from '../types/levels';

interface TeacherDashboardViewProps {
  user: UserProfile | null;
  isTeacher: boolean;
  onSignIn: () => void;
}

type PendingFilterMode = 'all' | 'photo_only' | 'typed_only';
type CheckedFilterMode = 'all' | 'approved' | 'needs_revision' | 'photo_only';

export function TeacherDashboardView({
  user,
  isTeacher,
  onSignIn,
}: TeacherDashboardViewProps) {
  const [tab, setTab] = useState<'submissions' | 'checked' | 'objectives' | 'students' | 'standings' | 'certificates' | 'tests' | 'voice_exams'>('submissions');
  const [submissions, setSubmissions] = useState<WrittenSubmission[]>([]);
  const [objectiveAttempts, setObjectiveAttempts] = useState<ObjectiveAttempt[]>([]);
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [featuredStudents, setFeaturedStudents] = useState<FeaturedStudent[]>([]);
  const [weeklyDailyAttempts, setWeeklyDailyAttempts] = useState<DailyQuizAttempt[]>([]);
  const [certRequests, setCertRequests] = useState<CertificateRequest[]>([]);
  const [tests, setTests] = useState<Test[]>([]);
  const [testSubmissions, setTestSubmissions] = useState<TestSubmission[]>([]);
  const [levelExamRecordings, setLevelExamRecordings] = useState<LevelExamRecording[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [filterMode, setFilterMode] = useState<PendingFilterMode>('all');
  const [chapterFilter, setChapterFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [checkedFilter, setCheckedFilter] = useState<CheckedFilterMode>('all');
  const [checkedChapterFilter, setCheckedChapterFilter] = useState<string>('all');
  const [checkedSearchTerm, setCheckedSearchTerm] = useState('');
  const [movedNotice, setMovedNotice] = useState<string | null>(null);
  const [objChapterFilter, setObjChapterFilter] = useState<string>('all');
  const [objSearchTerm, setObjSearchTerm] = useState('');
  const [expandedAttemptId, setExpandedAttemptId] = useState<string | null>(null);
  const [voiceExamFilter, setVoiceExamFilter] = useState<'all' | 'pending' | StageId>('all');
  const [voiceMarksDrafts, setVoiceMarksDrafts] = useState<Record<string, string>>({});
  const [savingVoiceRecId, setSavingVoiceRecId] = useState<string | null>(null);
  const [voiceGradingMsg, setVoiceGradingMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Photo lightbox
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [lightboxCaption, setLightboxCaption] = useState<string>('');

  // Direct message modal
  const [msgTarget, setMsgTarget] = useState<UserProfile | null>(null);
  const [msgSubject, setMsgSubject] = useState('استاد کا پیغام');
  const [msgBody, setMsgBody] = useState('');
  const [msgSending, setMsgSending] = useState(false);
  const [msgStatus, setMsgStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Per-student Level 1-5 unlock/lock controls
  const [savingLevelKey, setSavingLevelKey] = useState<string | null>(null);
  const [levelAccessMsg, setLevelAccessMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // File Search book upload (teacher only: Bhutral + Khadimiya)
  const bookFileInputRef = useRef<HTMLInputElement>(null);
  const [bookDialogOpen, setBookDialogOpen] = useState(false);
  const [uploadTargetBook, setUploadTargetBook] = useState<'bhutral' | 'khadimiya'>('bhutral');
  const [selectedBookFile, setSelectedBookFile] = useState<File | null>(null);
  const [bookUploading, setBookUploading] = useState(false);
  const [bookProgress, setBookProgress] = useState('');
  const [bookStatus, setBookStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Teacher Web Push Broadcast (OneSignal via server API)
  const [pushModalOpen, setPushModalOpen] = useState(false);
  const [pushTitle, setPushTitle] = useState('آج کے نئے سوال آ گئے ہیں — مکتبِ صرف کھولیں');
  const [pushBody, setPushBody] = useState('آج کے نئے سوال آ گئے ہیں — مکتبِ صرف کھولیں');
  const [pushSending, setPushSending] = useState(false);
  const [pushStatus, setPushStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const openPushBroadcastModal = () => {
    setPushStatus(null);
    setPushModalOpen(true);
  };

  const handleSendAllStudentsPush = async () => {
    if (!isTeacher || pushSending) return;
    setPushSending(true);
    setPushStatus(null);
    try {
      const idToken = await auth.currentUser?.getIdToken();
      if (!idToken) {
        setPushStatus({
          type: 'err',
          text: 'نوٹیفکیشن بھیجنے کے لیے استاد اکاؤنٹ سے سائن ان ضروری ہے۔',
        });
        return;
      }

      const res = await sendTeacherPushBroadcast({
        idToken,
        title: pushTitle.trim() || 'آج کے نئے سوال آ گئے ہیں — مکتبِ صرف کھولیں',
        body: pushBody.trim() || 'آج کے نئے سوال آ گئے ہیں — مکتبِ صرف کھولیں',
        url: 'https://maktab-e-sarf.vercel.app',
      });

      if (!res.ok) {
        setPushStatus({
          type: 'err',
          text:
            res.data?.error ||
            'نوٹیفکیشن بھیجنے میں مسئلہ پیش آیا۔ براہ کرم سرور کی ترتیبات چیک کریں۔',
        });
        return;
      }

      const sentCount =
        typeof res.data?.recipients === 'number'
          ? res.data.recipients
          : typeof res.data?.sent === 'number'
            ? res.data.sent
            : 0;
      if (sentCount === 0 && res.data?.message) {
        setPushStatus({
          type: 'ok',
          text: res.data.message,
        });
      } else if (sentCount > 0) {
        setPushStatus({
          type: 'ok',
          text: `${sentCount} طلباء کو نوٹیفکیشن کامیابی سے بھیج دیا گیا۔`,
        });
      } else {
        setPushStatus({
          type: 'ok',
          text: 'تمام سبسکرائب طلباء کو نوٹیفکیشن کامیابی سے بھیج دیا گیا۔',
        });
      }
    } catch {
      setPushStatus({
        type: 'err',
        text: 'نوٹیفکیشن بھیجنے میں نیٹ ورک یا سرور کا مسئلہ پیش آیا۔',
      });
    } finally {
      setPushSending(false);
    }
  };

  const openBookUploadDialog = (target: 'bhutral' | 'khadimiya') => {
    if (bookUploading) return;
    setUploadTargetBook(target);
    setSelectedBookFile(null);
    setBookStatus(null);
    if (bookFileInputRef.current) {
      bookFileInputRef.current.value = '';
    }
    setBookDialogOpen(true);
  };

  const formatBookFileSize = (bytes: number): string => {
    const mb = (bytes / (1024 * 1024)).toFixed(2);
    return `${mb} MB (${bytes.toLocaleString('en-US')} bytes)`;
  };

  const resolveBookFileMeta = (file: File): { kind: 'pdf' | 'txt' | 'md'; mimeType: string } | null => {
    const lowerName = file.name.trim().toLowerCase();
    const lowerMime = (file.type || '').split(';')[0].trim().toLowerCase();
    if (lowerName.endsWith('.pdf')) return { kind: 'pdf', mimeType: 'application/pdf' };
    if (lowerName.endsWith('.md') || lowerName.endsWith('.markdown')) return { kind: 'md', mimeType: 'text/markdown' };
    if (lowerName.endsWith('.txt')) return { kind: 'txt', mimeType: 'text/plain' };
    if (lowerMime === 'application/pdf') return { kind: 'pdf', mimeType: 'application/pdf' };
    if (lowerMime === 'text/markdown' || lowerMime === 'text/x-markdown') return { kind: 'md', mimeType: 'text/markdown' };
    if (lowerMime === 'text/plain') return { kind: 'txt', mimeType: 'text/plain' };
    return null;
  };

  const handleBookFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setSelectedBookFile(null);
      return;
    }
    if (!user || !isTeacher || bookUploading) return;

    setBookStatus(null);
    const meta = resolveBookFileMeta(file);
    if (!meta) {
      setSelectedBookFile(null);
      e.target.value = '';
      setBookStatus({ type: 'err', text: 'صرف PDF، TXT یا MD فائل منتخب کریں۔ (کوڈ: INVALID_FILE_TYPE)' });
      return;
    }

    const MAX_BOOK_BYTES = 100 * 1024 * 1024;
    if (file.size <= 0 || file.size > MAX_BOOK_BYTES) {
      setSelectedBookFile(null);
      e.target.value = '';
      setBookStatus({ type: 'err', text: 'فائل کا حجم 1 byte سے 100 MB کے درمیان ہونا چاہیے۔ (کوڈ: FILE_TOO_LARGE)' });
      return;
    }

    try {
      if (meta.kind === 'pdf') {
        // Validate PDF magic header locally before enabling upload
        const headerBytes = new Uint8Array(await file.slice(0, 5).arrayBuffer());
        const headerText = String.fromCharCode(...headerBytes);
        if (headerText !== '%PDF-') {
          setSelectedBookFile(null);
          e.target.value = '';
          setBookStatus({ type: 'err', text: 'منتخب فائل درست PDF نہیں ہے۔ (کوڈ: INVALID_PDF_HEADER)' });
          return;
        }
      } else {
        // Reject obvious binary files renamed to .txt or .md
        const probeBytes = new Uint8Array(await file.slice(0, Math.min(file.size, 4096)).arrayBuffer());
        if (probeBytes.includes(0)) {
          setSelectedBookFile(null);
          e.target.value = '';
          setBookStatus({
            type: 'err',
            text: 'منتخب ٹیکسٹ/مارک ڈاؤن فائل درست نہیں ہے۔ براہ کرم UTF-8 فائل منتخب کریں۔ (کوڈ: INVALID_TEXT_FILE)',
          });
          return;
        }
      }
    } catch {
      setSelectedBookFile(null);
      e.target.value = '';
      setBookStatus({ type: 'err', text: 'منتخب فائل پڑھی نہیں جا سکی۔ (کوڈ: FILE_READ_ERROR)' });
      return;
    }

    setSelectedBookFile(file);
  };

  const startBookUpload = async () => {
    const file = selectedBookFile;
    const targetBook = uploadTargetBook;
    if (!file || !user || !isTeacher || bookUploading) return;

    setBookUploading(true);
    setBookProgress('کتاب اپلوڈ کی تیاری ہو رہی ہے...');
    setBookStatus(null);
    try {
      let idToken = await auth.currentUser?.getIdToken(true);
      if (!idToken) {
        setBookStatus({ type: 'err', text: 'دوبارہ لاگ ان کر کے کوشش کریں۔ (کوڈ: AUTH_REQUIRED)' });
        return;
      }

      const selectedMeta = resolveBookFileMeta(file);
      if (!selectedMeta) {
        setBookStatus({ type: 'err', text: 'صرف PDF، TXT یا MD فائل منتخب کریں۔ (کوڈ: INVALID_FILE_TYPE)' });
        return;
      }

      // Step 1: Initialize resumable upload session server-side (creates an isolated store per book; API key stays strictly on server)
      const initRes = await fetch('/api/gemini/upload-book/init', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fileName: file.name,
          fileSize: file.size,
          mimeType: selectedMeta.mimeType,
          book: targetBook,
        }),
      });
      const initCt = initRes.headers.get('content-type') || '';
      const initData = initCt.includes('application/json') ? await initRes.json() : null;

      if (!initRes.ok || !initData?.sessionToken || !initData?.storeName || !initData?.uploadUrl) {
        const code = initData?.code ? String(initData.code) : `INIT_${initRes.status}`;
        setBookStatus({
          type: 'err',
          text: initData?.error || `کتاب شامل کرنے کا سیشن شروع نہیں ہو سکا۔ (کوڈ: ${code})`,
        });
        return;
      }

      const uploadUrl = String(initData.uploadUrl);
      const sessionToken = String(initData.sessionToken);
      const storeName = String(initData.storeName);
      const previousStoreName = typeof initData.previousStoreName === 'string' ? initData.previousStoreName : '';
      const uploadMimeType = String(initData.mimeType || selectedMeta.mimeType);
      const savedFileName = String(initData.fileName || file.name);
      const savedBookTitle = String(
        initData.bookTitle || (targetBook === 'khadimiya' ? 'تعلیلات خادمیہ' : 'مترجم صرف بھترال')
      );

      // Gemini File Search requires exact 8388608-byte (8 MB) chunks for every non-final chunk
      const GEMINI_CHUNK_GRANULARITY = 8 * 1024 * 1024;
      const chunkSize =
        typeof initData.chunkSize === 'number' &&
        initData.chunkSize >= GEMINI_CHUNK_GRANULARITY &&
        initData.chunkSize % GEMINI_CHUNK_GRANULARITY === 0
          ? initData.chunkSize
          : GEMINI_CHUNK_GRANULARITY;

      const checkServerStatus = async (opName: string) => {
        const refreshed = await auth.currentUser?.getIdToken(false);
        if (refreshed) idToken = refreshed;

        const statusRes = await fetch('/api/gemini/upload-book/status', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${idToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            operationName: opName || undefined,
            sessionToken,
            storeName,
            fileName: savedFileName,
            book: targetBook,
          }),
        });
        const statusCt = statusRes.headers.get('content-type') || '';
        const statusJson = statusCt.includes('application/json') ? await statusRes.json() : null;
        return { statusRes, statusJson };
      };

      // Step 2: Upload directly to Google's single-use resumable URL in 8 MB chunks
      // (Bypasses Vercel 4.5 MB serverless body limit; no API key in uploadUrl)
      let offset = 0;
      let operationName = '';
      let isDone = false;
      let finalizeSent = false;

      while (offset < file.size) {
        const end = Math.min(offset + chunkSize, file.size);
        const isFinal = end >= file.size;
        const chunkBlob = file.slice(offset, end);
        const pct = Math.min(99, Math.round((offset / file.size) * 100));
        setBookProgress(`کتاب اپلوڈ ہو رہی ہے... ${pct}%`);

        let chunkOk = false;
        let lastErrText = '';

        for (let attempt = 0; attempt < 3; attempt += 1) {
          try {
            if (attempt > 0) {
              await new Promise((resolve) => setTimeout(resolve, 1200 * attempt));
            }

            const uploadRes = await fetch(uploadUrl, {
              method: 'POST',
              headers: {
                'Content-Type': uploadMimeType,
                'X-Goog-Upload-Offset': String(offset),
                'X-Goog-Upload-Command': isFinal ? 'upload, finalize' : 'upload',
              },
              body: chunkBlob,
            });

            if (uploadRes.ok) {
              const uploadStatus = (uploadRes.headers.get('x-goog-upload-status') || '').toLowerCase();
              if (isFinal) {
                finalizeSent = true;
                const finJson = await uploadRes.json().catch(() => null);
                if (finJson?.error) {
                  lastErrText = 'کتاب کی انڈیکسنگ مکمل نہیں ہو سکی۔ (کوڈ: INDEXING_FAILED)';
                  break;
                }
                if (typeof finJson?.name === 'string') {
                  operationName = finJson.name;
                }
                if (finJson?.done) {
                  isDone = true;
                }
              } else if (uploadStatus === 'cancelled') {
                lastErrText = 'اپلوڈ منسوخ ہو گیا۔ براہ کرم دوبارہ کوشش کریں۔ (کوڈ: UPLOAD_CANCELLED)';
                break;
              }
              chunkOk = true;
              break;
            }

            const errBody = await uploadRes.text().catch(() => '');
            if (errBody.includes('chunk granularity') || errBody.includes('8388608')) {
              lastErrText = 'فائل کے حصے کا سائز Gemini کی حد (8 MB) کے مطابق نہیں ہے۔ (کوڈ: CHUNK_GRANULARITY_ERROR)';
              break;
            }
            lastErrText = `کتاب کا حصہ اپلوڈ نہیں ہو سکا۔ (کوڈ: UPLOAD_${uploadRes.status})`;
            if (uploadRes.status >= 400 && uploadRes.status < 500 && uploadRes.status !== 429) {
              break;
            }
          } catch {
            // Note: Google's UploadServer omits Access-Control-Allow-Origin on the final
            // `upload, finalize` response even when all bytes are received & finalized.
            // Verify server-side via X-Goog-Upload-Command: query before treating as an error.
            const { statusRes, statusJson } = await checkServerStatus('');
            if (statusRes.ok && statusJson) {
              if (statusJson.done) {
                chunkOk = true;
                finalizeSent = true;
                isDone = true;
                break;
              }
              if (statusJson.uploadStatus === 'final') {
                chunkOk = true;
                finalizeSent = true;
                break;
              }
              if (
                typeof statusJson.bytesReceived === 'number' &&
                statusJson.bytesReceived >= end
              ) {
                chunkOk = true;
                break;
              }
              if (
                typeof statusJson.bytesReceived === 'number' &&
                statusJson.bytesReceived > offset &&
                statusJson.bytesReceived < end
              ) {
                offset = statusJson.bytesReceived;
                lastErrText = 'اپلوڈ درمیان میں رک گیا، دوبارہ کوشش کی جا رہی ہے... (کوڈ: UPLOAD_INTERRUPTED)';
                continue;
              }
            }
            lastErrText = 'نیٹ ورک کنکشن میں مسئلہ آیا۔ دوبارہ کوشش کریں۔ (کوڈ: NETWORK_ERROR)';
          }
        }

        if (!chunkOk) {
          setBookStatus({
            type: 'err',
            text: lastErrText || 'کتاب اپلوڈ کرنے میں مسئلہ پیش آیا۔ دوبارہ کوشش کریں۔ (کوڈ: UPLOAD_FAILED)',
          });
          return;
        }

        if (finalizeSent || isDone) {
          offset = file.size;
          break;
        }

        offset = end;
      }

      // Step 3: Poll server-side until Gemini finishes indexing the PDF into the store
      if (!isDone) {
        setBookProgress('کتاب کی انڈیکسنگ جاری ہے...');
        const maxPolls = 80;
        for (let i = 0; i < maxPolls && !isDone; i += 1) {
          const { statusRes, statusJson } = await checkServerStatus(operationName);

          if (!statusRes.ok) {
            if (statusRes.status >= 500 && i < maxPolls - 1) {
              await new Promise((resolve) => setTimeout(resolve, 3000));
              continue;
            }
            const code = statusJson?.code ? String(statusJson.code) : `STATUS_${statusRes.status}`;
            setBookStatus({
              type: 'err',
              text: statusJson?.error || `کتاب کی انڈیکسنگ کی تصدیق نہیں ہو سکی۔ (کوڈ: ${code})`,
            });
            return;
          }

          if (statusJson?.done) {
            isDone = true;
            break;
          }

          if (statusJson?.uploadStatus === 'cancelled') {
            setBookStatus({
              type: 'err',
              text: statusJson?.error || 'اپلوڈ منسوخ ہو گیا۔ (کوڈ: UPLOAD_CANCELLED)',
            });
            return;
          }

          await new Promise((resolve) => setTimeout(resolve, 3000));
        }
      }

      if (!isDone) {
        setBookStatus({
          type: 'err',
          text: 'کتاب اپلوڈ ہو گئی ہے لیکن انڈیکسنگ میں زیادہ وقت لگ رہا ہے۔ چند منٹ بعد دوبارہ چیک کریں۔ (کوڈ: INDEXING_TIMEOUT)',
        });
        return;
      }

      // Step 4: Save active File Search store pointer in Firestore (teacher-only rule)
      try {
        await saveFileSearchConfig({
          storeName,
          bookTitle: savedBookTitle,
          fileName: savedFileName,
          teacherUid: user.uid,
          book: targetBook,
        });
      } catch (fsErr: unknown) {
        const rawMsg = fsErr instanceof Error ? fsErr.message : String(fsErr);
        const lower = rawMsg.toLowerCase();
        const fsCode = lower.includes('permission') ? 'FIRESTORE_PERMISSION_DENIED' : 'FIRESTORE_SAVE_FAILED';
        setBookStatus({
          type: 'err',
          text: `کتاب انڈیکس ہو گئی ہے لیکن ترتیبات Firestore میں محفوظ نہیں ہو سکیں۔ (کوڈ: ${fsCode})`,
        });
        return;
      }

      // Step 5: Best-effort cleanup of ONLY this book's previous File Search store now that Firestore points to the fresh store
      let replacedOld = false;
      if (previousStoreName && previousStoreName !== storeName) {
        try {
          const refreshed = await auth.currentUser?.getIdToken(false);
          if (refreshed) idToken = refreshed;
          const cleanupRes = await fetch('/api/gemini/upload-book/status', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${idToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              cleanupPrevious: true,
              sessionToken,
              storeName,
              fileName: savedFileName,
              book: targetBook,
            }),
          });
          if (cleanupRes.ok) {
            const cleanupJson = await cleanupRes.json().catch(() => null);
            replacedOld = Boolean(cleanupJson?.cleanedUp);
          }
        } catch {
          // Non-fatal: the fresh store is already active and saved in Firestore
        }
      }

      setBookStatus({
        type: 'ok',
        text:
          targetBook === 'khadimiya'
            ? replacedOld
              ? 'تعلیلات خادمیہ کامیابی سے اپ لوڈ ہو گئی اور پرانی تعلیلات خادمیہ فائل ہٹا دی گئی ہے۔'
              : 'تعلیلات خادمیہ کامیابی سے اپ لوڈ ہو گئی۔'
            : replacedOld
              ? 'نئی کتاب «مترجم صرف بھترال» کامیابی سے شامل ہو گئی اور پرانی کتاب ہٹا دی گئی ہے۔'
              : 'کتاب «مترجم صرف بھترال» کامیابی سے شامل اور محفوظ کر دی گئی ہے۔',
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      const code = msg.toLowerCase().includes('network') ? 'NETWORK_ERROR' : 'CLIENT_UPLOAD_ERROR';
      setBookStatus({
        type: 'err',
        text: `کتاب اپلوڈ کرنے میں مسئلہ پیش آیا۔ انٹرنیٹ چیک کر کے دوبارہ کوشش کریں۔ (کوڈ: ${code})`,
      });
    } finally {
      setBookUploading(false);
      setBookProgress('');
    }
  };

  const getStudentCurrentLevel = (completed: string[] = []): string => {
    for (let i = 0; i < CURRICULUM_STAGES.length; i++) {
      const stage = CURRICULUM_STAGES[i];
      if (stage.isRulesLevel) {
        if (!completed.includes(RULES_LEVEL_COMPLETE_ID)) {
          return `درجہ ${i + 1}`;
        }
      } else {
        const chs = ALL_CHAPTERS.filter((c) => c.stage === stage.id);
        if (chs.some((c) => !completed.includes(c.id))) {
          return `درجہ ${i + 1}`;
        }
      }
    }
    return 'مکمل (5/5)';
  };

  const handleSendDirectMessage = async () => {
    if (!msgTarget || !msgBody.trim() || msgSending) return;
    setMsgSending(true);
    setMsgStatus(null);
    try {
      await sendDirectTeacherMessage({
        studentId: msgTarget.uid,
        subject: msgSubject.trim() || 'استاد کا پیغام',
        message: msgBody.trim(),
      });
      setMsgStatus({ type: 'ok', text: `پیغام ${msgTarget.displayName} کو ارسال کر دیا گیا۔` });
      setMsgBody('');
    } catch {
      setMsgStatus({ type: 'err', text: 'پیغام ارسال نہیں ہو سکا۔ دوبارہ کوشش کریں۔' });
    } finally {
      setMsgSending(false);
    }
  };

  const handleToggleStudentLevel = async (student: UserProfile, stageId: StageId) => {
    const key = `${student.uid}:${stageId}`;
    if (savingLevelKey) return;
    const currentlyUnlocked = isStudentLevelUnlockedForControlPanel(
      stageId,
      student.completedChapters ?? [],
      student.teacherUnlockedLevels
    );
    const nextUnlocked = !currentlyUnlocked;
    const nextMap: Partial<Record<StageId, boolean>> = {
      ...(student.teacherUnlockedLevels ?? {}),
      [stageId]: nextUnlocked,
    };

    setSavingLevelKey(key);
    setLevelAccessMsg(null);
    try {
      const savedMap = await updateStudentLevelAccess({
        studentId: student.uid,
        teacherUnlockedLevels: nextMap,
      });
      setStudents((prev) =>
        prev.map((s) =>
          s.uid === student.uid ? { ...s, teacherUnlockedLevels: savedMap } : s
        )
      );
      const levelNum = CURRICULUM_STAGES.find((st) => st.id === stageId)?.levelNumber ?? '';
      setLevelAccessMsg({
        type: 'ok',
        text: nextUnlocked
          ? `${student.displayName} کے لیے Level ${levelNum} کھول دیا گیا ہے۔`
          : `${student.displayName} کے لیے Level ${levelNum} بند کر دیا گیا ہے (سابقہ کارکردگی اور کوائن محفوظ ہیں)۔`,
      });
    } catch {
      setLevelAccessMsg({
        type: 'err',
        text: 'درجے کی اجازت محفوظ نہیں ہو سکی۔ براہ کرم انٹرنیٹ یا اجازت چیک کریں۔',
      });
    } finally {
      setSavingLevelKey(null);
    }
  };

  const handleSaveVoiceMarks = async (rec: LevelExamRecording) => {
    if (!user || savingVoiceRecId) return;
    const rawDraft = (voiceMarksDrafts[rec.id] ?? '').trim();
    const parsed = Number(rawDraft);
    if (
      rawDraft === '' ||
      !Number.isFinite(parsed) ||
      !Number.isInteger(parsed) ||
      parsed < 0 ||
      parsed > rec.maxMarks
    ) {
      setVoiceGradingMsg({
        type: 'err',
        text: `براہ کرم 0 سے ${rec.maxMarks} کے درمیان درست عدد درج کریں۔`,
      });
      return;
    }

    setSavingVoiceRecId(rec.id);
    setVoiceGradingMsg(null);
    try {
      const { updatedRecording, updatedVoiceMarks } = await gradeLevelExamRecording({
        recording: rec,
        teacherUid: user.uid,
        score: parsed,
      });

      setLevelExamRecordings((prev) =>
        prev.map((item) => (item.id === updatedRecording.id ? updatedRecording : item))
      );
      setStudents((prev) =>
        prev.map((st) =>
          st.uid === rec.studentId
            ? {
                ...st,
                levelExamVoiceMarks:
                  Object.keys(updatedVoiceMarks).length > 0
                    ? updatedVoiceMarks
                    : {
                        ...(st.levelExamVoiceMarks ?? {}),
                        [rec.questionId]: updatedRecording.teacherScore,
                      },
              }
            : st
        )
      );
      setVoiceMarksDrafts((prev) => ({
        ...prev,
        [rec.id]: String(updatedRecording.teacherScore),
      }));
      const kindTitle = rec.questionKind === 'sarf_sagheer' ? 'صرفِ صغیر' : 'صرفِ کبیر';
      setVoiceGradingMsg({
        type: 'ok',
        text: `${rec.studentName} (درجہ ${rec.levelNumber} · ${kindTitle}) کے ${updatedRecording.teacherScore}/${rec.maxMarks} نمبر طالب علم کے ریکارڈ میں محفوظ ہو گئے۔`,
      });
    } catch {
      setVoiceGradingMsg({
        type: 'err',
        text: 'نمبر محفوظ نہیں ہو سکے۔ براہ کرم انٹرنیٹ یا اجازت چیک کر کے دوبارہ کوشش کریں۔',
      });
    } finally {
      setSavingVoiceRecId(null);
    }
  };

  const loadData = async () => {
    if (!user || !isTeacher) return;
    setLoading(true);
    setError(null);
    const errors: string[] = [];

    const [subsRes, objRes, stdsRes, certsRes, testsRes, testSubsRes, lbRes, featRes, dailyRes, voiceRes] = await Promise.allSettled([
      fetchTeacherSubmissions(),
      fetchTeacherObjectiveAttempts(),
      fetchTeacherStudents(),
      fetchAllCertificateRequests(),
      fetchAllTestsForTeacher(),
      fetchTestSubmissionsForTeacher(),
      fetchLeaderboard(),
      fetchAllFeaturedStudentsForTeacher(),
      fetchWeeklyDailyQuizAttemptsForTeacher(getWeeklyCutoffDateKey(7)),
      fetchAllLevelExamRecordingsForTeacher(),
    ]);

    if (subsRes.status === 'fulfilled') {
      setSubmissions(subsRes.value);
    } else {
      errors.push('تحریری جوابات لوڈ نہیں ہو سکے');
    }

    if (objRes.status === 'fulfilled') {
      setObjectiveAttempts(objRes.value);
    } else {
      errors.push('معروضی نتائج لوڈ نہیں ہو سکے');
    }

    if (stdsRes.status === 'fulfilled') {
      setStudents(stdsRes.value);
    } else {
      errors.push('طلباء کا ریکارڈ لوڈ نہیں ہو سکا');
    }

    if (certsRes.status === 'fulfilled') {
      setCertRequests(certsRes.value);
    } else {
      errors.push('اسناد کی درخواستیں لوڈ نہیں ہو سکیں');
    }

    if (testsRes.status === 'fulfilled') {
      setTests(testsRes.value);
    } else {
      errors.push('امتحانات لوڈ نہیں ہو سکے');
    }

    if (testSubsRes.status === 'fulfilled') {
      setTestSubmissions(testSubsRes.value);
    } else {
      errors.push('امتحانی جوابات لوڈ نہیں ہو سکے');
    }

    if (lbRes.status === 'fulfilled') {
      setLeaderboard(lbRes.value);
    }

    if (featRes.status === 'fulfilled') {
      setFeaturedStudents(featRes.value);
    }

    if (dailyRes.status === 'fulfilled') {
      setWeeklyDailyAttempts(dailyRes.value);
      void syncWeeklyDailyScoresForTeacher(dailyRes.value, getWeekStartDateKey()).catch(() => {});
    }

    if (voiceRes.status === 'fulfilled') {
      setLevelExamRecordings(voiceRes.value);
      setVoiceMarksDrafts((prev) => {
        const next = { ...prev };
        for (const rec of voiceRes.value) {
          if (next[rec.id] === undefined) {
            next[rec.id] = rec.graded && rec.teacherScore >= 0 ? String(rec.teacherScore) : '';
          }
        }
        return next;
      });
    } else {
      errors.push('صوتی امتحانات لوڈ نہیں ہو سکے');
    }

    if (errors.length > 0) {
      setError(`${errors.join(' · ')}۔ براہ کرم تازہ کریں یا دوبارہ کوشش کریں۔`);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void loadData();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [user?.uid, isTeacher]);

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-[#DED9CC] rounded-xl p-10 text-center space-y-5">
          <ShieldCheck className="w-10 h-10 text-[#0F3D34] mx-auto" strokeWidth={1.5} />
          <h1 className="font-editorial text-3xl font-bold text-[#1A211F]">
            استاد کا ڈیش بورڈ
          </h1>
          <p className="text-sm sm:text-base text-[#525E59] max-w-md mx-auto leading-relaxed">
            طلباء کی اپلوڈ کردہ رجسٹر تصاویر، ٹائپ شدہ جوابات، نمبر دینے اور تبصرہ تحریر کرنے کے
            لیے اپنے تصدیق شدہ استاد اکاؤنٹ سے سائن ان کریں۔
          </p>
          <button
            onClick={onSignIn}
            className="px-6 py-3 bg-[#0F3D34] text-white text-sm font-semibold rounded-lg hover:bg-[#175246] transition-colors cursor-pointer"
          >
            گوگل سائن ان کریں
          </button>
        </div>
      </div>
    );
  }

  if (!isTeacher) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-[#DED9CC] rounded-xl p-10 text-center space-y-4">
          <ShieldCheck className="w-10 h-10 text-[#A67C2E] mx-auto" strokeWidth={1.5} />
          <h1 className="font-editorial text-3xl font-bold text-[#1A211F]">
            مخصوص برائے اساتذہ
          </h1>
          <p className="text-sm sm:text-base text-[#525E59] max-w-lg mx-auto leading-relaxed">
            آپ اس وقت بطور طالبِ علم ({user.email}) لاگ ان ہیں۔ آپ کے تمام جمع شدہ تحریری جوابات
            اور رجسٹر کی تصاویر محفوظ طریقے سے استاد کے ڈیش بورڈ میں دکھائی دیتی ہیں۔ یہ صفحہ صرف
            منظور شدہ استاد اکاؤنٹ کے لیے کھلتا ہے۔
          </p>
        </div>
      </div>
    );
  }

  const isSubmissionChecked = (s: WrittenSubmission) =>
    s.status === 'approved' || s.status === 'needs_revision';

  const pendingSubs = submissions.filter((s) => !isSubmissionChecked(s));
  const checkedSubs = submissions.filter(isSubmissionChecked);

  const pendingCount = pendingSubs.length;
  const pendingPhotoCount = pendingSubs.filter((s) => s.hasPhoto).length;
  const pendingTypedCount = pendingSubs.filter((s) => !s.hasPhoto).length;
  const approvedCount = checkedSubs.filter((s) => s.status === 'approved').length;
  const needsRevisionCount = checkedSubs.filter((s) => s.status === 'needs_revision').length;
  const checkedPhotoCount = checkedSubs.filter((s) => s.hasPhoto).length;
  const photoCount = submissions.filter((s) => s.hasPhoto).length;
  const studentPhotoMap = new Map<string, string | undefined>(
    students.map((s) => [s.uid, s.photoUrl])
  );
  const openStudentAvatarLightbox = (url: string, name: string) => {
    setLightboxUrl(url);
    setLightboxCaption(`طالب علم کی تصویر: ${name}`);
  };

  const filteredObjectives = objectiveAttempts.filter((att) => {
    if (objChapterFilter !== 'all' && att.chapterId !== objChapterFilter) return false;
    if (objSearchTerm.trim()) {
      const q = objSearchTerm.trim().toLowerCase();
      return (
        att.studentName.toLowerCase().includes(q) ||
        att.chapterTitle.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredSubs = pendingSubs.filter((sub) => {
    if (filterMode === 'photo_only' && !sub.hasPhoto) return false;
    if (filterMode === 'typed_only' && sub.hasPhoto) return false;
    if (chapterFilter !== 'all' && sub.chapterId !== chapterFilter) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      return (
        sub.studentName.toLowerCase().includes(q) ||
        sub.questionText.toLowerCase().includes(q) ||
        sub.typedAnswer.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredCheckedSubs = checkedSubs.filter((sub) => {
    if (checkedFilter === 'photo_only' && !sub.hasPhoto) return false;
    if (
      (checkedFilter === 'approved' || checkedFilter === 'needs_revision') &&
      sub.status !== checkedFilter
    ) {
      return false;
    }
    if (checkedChapterFilter !== 'all' && sub.chapterId !== checkedChapterFilter) return false;
    if (checkedSearchTerm.trim()) {
      const q = checkedSearchTerm.trim().toLowerCase();
      return (
        sub.studentName.toLowerCase().includes(q) ||
        sub.questionText.toLowerCase().includes(q) ||
        sub.typedAnswer.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 pb-20 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2DAC6] pb-6">
        <div>
          <p className="text-xs text-[#52615B] mb-1">
            استادِ محترم: {user.displayName} · براہِ راست جانچ و اصلاح
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#0B3D2E]">
            استاد کا ڈیش بورڈ
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setTab('tests')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold bg-[#0B3D2E] hover:bg-[#14532D] text-white rounded-2xl transition-colors cursor-pointer shadow-xs"
          >
            <FileText className="w-3.5 h-3.5 text-[#F5D77A]" />
            <span>ٹیسٹ / نیا ٹیسٹ بنائیں</span>
          </button>
          <button
            type="button"
            onClick={() => openBookUploadDialog('bhutral')}
            disabled={bookUploading}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold bg-[#0B3D2E] hover:bg-[#14532D] disabled:opacity-60 text-white rounded-2xl transition-colors cursor-pointer shadow-xs"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#F5D77A]" />
            <span>
              {bookUploading && uploadTargetBook === 'bhutral'
                ? bookProgress || 'کتاب اپلوڈ ہو رہی ہے...'
                : 'صرف بھترال کتاب شامل کریں'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => openBookUploadDialog('khadimiya')}
            disabled={bookUploading}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold bg-[#6B4E16] hover:bg-[#7F5E1D] disabled:opacity-60 text-white rounded-2xl transition-colors cursor-pointer shadow-xs"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#F5D77A]" />
            <span>
              {bookUploading && uploadTargetBook === 'khadimiya'
                ? bookProgress || 'تعلیلات خادمیہ اپلوڈ ہو رہی ہے...'
                : 'تعلیلات خادمیہ کتاب شامل کریں'}
            </span>
          </button>
          <button
            type="button"
            onClick={openPushBroadcastModal}
            disabled={pushSending}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold bg-[#1E3A5F] hover:bg-[#274B7A] disabled:opacity-60 text-white rounded-2xl transition-colors cursor-pointer shadow-xs"
          >
            <Bell className="w-3.5 h-3.5 text-[#F5D77A]" />
            <span>تمام طلباء کو نوٹیفکیشن بھیجیں</span>
          </button>
          <button
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#FFFDF8] border border-[#E2DAC6] hover:border-[#C9A227] text-[#0B3D2E] rounded-2xl transition-colors cursor-pointer shadow-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>تازہ کریں</span>
          </button>
        </div>
      </div>

      {bookStatus && (
        <div
          className={`p-3.5 rounded-2xl border text-xs sm:text-sm font-semibold ${
            bookStatus.type === 'ok'
              ? 'bg-[#E8F2EE] border-[#0B3D2E]/25 text-[#0B3D2E]'
              : 'bg-[#FAF0F0] border-[#9A3434]/30 text-[#9A3434]'
          }`}
        >
          {bookStatus.text}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-[#FFFDF8] border border-[#E2DAC6] rounded-3xl p-5 shadow-[0_6px_18px_-12px_rgba(11,61,46,0.14)]">
          <p className="text-xs text-[#52615B] mb-1">زیرِ جائزہ مشقیں</p>
          <p className="text-3xl font-bold text-[#9A7418] tabular-nums">{pendingCount}</p>
        </div>
        <div className="bg-[#FFFDF8] border border-[#E2DAC6] rounded-3xl p-5 shadow-[0_6px_18px_-12px_rgba(11,61,46,0.14)]">
          <p className="text-xs text-[#52615B] mb-1">منظور شدہ جوابات</p>
          <p className="text-3xl font-bold text-[#0B3D2E] tabular-nums">{approvedCount}</p>
        </div>
        <div className="bg-[#FFFDF8] border border-[#E2DAC6] rounded-3xl p-5 shadow-[0_6px_18px_-12px_rgba(11,61,46,0.14)]">
          <p className="text-xs text-[#52615B] mb-1">رجسٹر کی تصاویر</p>
          <p className="text-3xl font-bold text-[#16221E] tabular-nums">{photoCount}</p>
        </div>
        <button
          type="button"
          onClick={() => setTab('objectives')}
          className="bg-[#FFFDF8] border border-[#E2DAC6] hover:border-[#C9A227] rounded-3xl p-5 text-right transition-colors cursor-pointer shadow-[0_6px_18px_-12px_rgba(11,61,46,0.14)]"
        >
          <p className="text-xs text-[#52615B] mb-1">معروضی امتحانات</p>
          <p className="text-3xl font-bold text-[#1E3A5F] tabular-nums">{objectiveAttempts.length}</p>
        </button>
        <div className="bg-[#FFFDF8] border border-[#E2DAC6] rounded-3xl p-5 shadow-[0_6px_18px_-12px_rgba(11,61,46,0.14)]">
          <p className="text-xs text-[#52615B] mb-1">رجسٹرڈ طلباء</p>
          <p className="text-3xl font-bold text-[#16221E] tabular-nums">{students.length}</p>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-[#FAF0F0] border border-[#9A3434]/30 rounded-2xl text-sm text-[#9A3434] flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Primary View Switch */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-[#F2EDE1] rounded-2xl w-fit border border-[#E2DAC6]/70">
        <button
          onClick={() => setTab('submissions')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl cursor-pointer transition-colors ${
            tab === 'submissions'
              ? 'bg-[#FFFDF8] text-[#0B3D2E] shadow-xs border border-[#C9A227]/35'
              : 'text-[#52615B] hover:text-[#16221E]'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span className="tabular-nums">تحریری و تصویری جوابات ({pendingCount})</span>
        </button>
        <button
          onClick={() => setTab('checked')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl cursor-pointer transition-colors ${
            tab === 'checked'
              ? 'bg-[#FFFDF8] text-[#0B3D2E] shadow-xs border border-[#C9A227]/35'
              : 'text-[#52615B] hover:text-[#16221E]'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span className="tabular-nums">چیک شدہ سوالات ({checkedSubs.length})</span>
        </button>
        <button
          onClick={() => setTab('objectives')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl cursor-pointer transition-colors ${
            tab === 'objectives'
              ? 'bg-[#FFFDF8] text-[#0B3D2E] shadow-xs border border-[#C9A227]/35'
              : 'text-[#52615B] hover:text-[#16221E]'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>معروضی نتائج ({objectiveAttempts.length})</span>
        </button>
        <button
          onClick={() => setTab('certificates')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl cursor-pointer transition-colors ${
            tab === 'certificates'
              ? 'bg-[#FFFDF8] text-[#0B3D2E] shadow-xs border border-[#C9A227]/35'
              : 'text-[#52615B] hover:text-[#16221E]'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>
            📜 اسناد ({certRequests.filter((r) => r.status === 'pending').length})
          </span>
        </button>
        <button
          onClick={() => setTab('tests')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl cursor-pointer transition-colors ${
            tab === 'tests'
              ? 'bg-[#FFFDF8] text-[#0B3D2E] shadow-xs border border-[#C9A227]/35'
              : 'text-[#52615B] hover:text-[#16221E]'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>امتحانات و ٹیسٹ ({tests.length})</span>
        </button>
        <button
          onClick={() => setTab('voice_exams')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl cursor-pointer transition-colors ${
            tab === 'voice_exams'
              ? 'bg-[#FFFDF8] text-[#0B3D2E] shadow-xs border border-[#C9A227]/35'
              : 'text-[#52615B] hover:text-[#16221E]'
          }`}
        >
          <Volume2 className="w-4 h-4" />
          <span className="tabular-nums">
            صوتی امتحانات ({levelExamRecordings.filter((r) => !r.graded).length}/{levelExamRecordings.length})
          </span>
        </button>
        <button
          onClick={() => setTab('students')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl cursor-pointer transition-colors ${
            tab === 'students'
              ? 'bg-[#FFFDF8] text-[#0B3D2E] shadow-xs border border-[#C9A227]/35'
              : 'text-[#52615B] hover:text-[#16221E]'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>طلباء کا ریکارڈ ({students.length})</span>
        </button>
        <button
          onClick={() => setTab('standings')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl cursor-pointer transition-colors ${
            tab === 'standings'
              ? 'bg-[#6B4E16] text-white shadow-xs'
              : 'text-[#6B4E16] hover:text-[#16221E]'
          }`}
        >
          <Trophy className="w-4 h-4" />
          <span>نمایاں طالب علم ({featuredStudents.filter((f) => f.isActive).length})</span>
        </button>
      </div>

      {tab === 'submissions' && (
        <div className="space-y-6">
          {/* Filter Controls */}
          <div className="bg-[#FFFDF8] border border-[#E2DAC6] rounded-3xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ['all', `زیرِ جائزہ (${pendingCount})`],
                  ['photo_only', `تصویری سوالات (${pendingPhotoCount})`],
                  ['typed_only', `تحریری سوالات (${pendingTypedCount})`],
                ] as [PendingFilterMode, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setFilterMode(key)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-colors cursor-pointer tabular-nums ${
                    filterMode === key
                      ? 'bg-[#0B3D2E] text-white'
                      : 'bg-[#F7F4EC] text-[#52615B] hover:text-[#16221E]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                value={chapterFilter}
                onChange={(e) => setChapterFilter(e.target.value)}
                className="px-3 py-1.5 text-xs border border-[#E2DAC6] rounded-2xl bg-[#F7F4EC] text-[#16221E] focus:outline-none focus:border-[#0B3D2E]"
              >
                <option value="all">تمام ابواب</option>
                {ALL_CHAPTERS.map((c) => (
                  <option key={c.id} value={c.id}>
                    باب {c.number}: {c.title.split(':')[1]?.trim() || c.title}
                  </option>
                ))}
              </select>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#525E59] absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="طالب علم یا سوال تلاش..."
                  className="pr-8 pl-3 py-1.5 text-xs border border-[#DED9CC] rounded-lg bg-[#F6F4EE] focus:bg-white focus:outline-none focus:border-[#0F3D34] w-48"
                />
              </div>
            </div>
          </div>

          {movedNotice && (
            <div className="px-4 py-3 rounded-2xl bg-[#E8F2EE] border border-[#0B3D2E]/25 text-xs sm:text-sm font-semibold text-[#0B3D2E] flex flex-wrap items-center justify-between gap-3">
              <span>{movedNotice}</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setTab('checked')}
                  className="px-3 py-1 rounded-xl bg-[#0B3D2E] text-white text-xs font-bold hover:bg-[#14532D] cursor-pointer"
                >
                  چیک شدہ سوالات کھولیں
                </button>
                <button
                  type="button"
                  onClick={() => setMovedNotice(null)}
                  className="text-xs font-bold hover:underline cursor-pointer"
                >
                  بند کریں
                </button>
              </div>
            </div>
          )}

          {loading ? (
            <div className="bg-white border border-[#DED9CC] rounded-xl p-12 text-center text-sm text-[#525E59]">
              طلباء کے جوابات لوڈ ہو رہے ہیں...
            </div>
          ) : filteredSubs.length === 0 ? (
            <div className="bg-white border border-[#DED9CC] rounded-xl p-12 text-center space-y-2">
              <p className="font-editorial text-xl font-bold text-[#1A211F]">
                اس فلٹر میں کوئی زیرِ جائزہ جواب موجود نہیں
              </p>
              <p className="text-sm text-[#525E59]">
                {pendingCount === 0 && checkedSubs.length > 0
                  ? 'تمام موصول شدہ سوالات چیک ہو چکے ہیں اور «چیک شدہ سوالات» میں منتقل ہو چکے ہیں۔'
                  : 'جب طلباء تحریری جواب یا رجسٹر کی تصویر اپلوڈ کریں گے تو وہ سوال سمیت یہاں ظاہر ہوگی۔'}
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {filteredSubs.map((sub) => (
                <TeacherSubmissionCard
                  key={sub.id}
                  submission={sub}
                  studentPhotoUrl={studentPhotoMap.get(sub.studentId)}
                  teacherUid={user.uid}
                  onOpenLightbox={(url, caption) => {
                    setLightboxUrl(url);
                    setLightboxCaption(caption);
                  }}
                  onGraded={(updated) => {
                    setSubmissions((prev) =>
                      prev.map((item) => (item.id === updated.id ? updated : item))
                    );
                    setMovedNotice(
                      `${updated.studentName} کا سوال چیک ہو کر «چیک شدہ سوالات» میں منتقل کر دیا گیا (${updated.teacherScore}/10)۔`
                    );
                  }}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'checked' && (
        <div className="space-y-6">
          {/* Filter Controls */}
          <div className="bg-[#FFFDF8] border border-[#E2DAC6] rounded-3xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ['all', `تمام چیک شدہ (${checkedSubs.length})`],
                  ['approved', `منظور شدہ (${approvedCount})`],
                  ['needs_revision', `اصلاح درکار (${needsRevisionCount})`],
                  ['photo_only', `صرف تصاویر (${checkedPhotoCount})`],
                ] as [CheckedFilterMode, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setCheckedFilter(key)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-colors cursor-pointer tabular-nums ${
                    checkedFilter === key
                      ? 'bg-[#0B3D2E] text-white'
                      : 'bg-[#F7F4EC] text-[#52615B] hover:text-[#16221E]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                value={checkedChapterFilter}
                onChange={(e) => setCheckedChapterFilter(e.target.value)}
                className="px-3 py-1.5 text-xs border border-[#E2DAC6] rounded-2xl bg-[#F7F4EC] text-[#16221E] focus:outline-none focus:border-[#0B3D2E]"
              >
                <option value="all">تمام ابواب</option>
                {ALL_CHAPTERS.map((c) => (
                  <option key={c.id} value={c.id}>
                    باب {c.number}: {c.title.split(':')[1]?.trim() || c.title}
                  </option>
                ))}
              </select>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#525E59] absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={checkedSearchTerm}
                  onChange={(e) => setCheckedSearchTerm(e.target.value)}
                  placeholder="طالب علم یا سوال تلاش..."
                  className="pr-8 pl-3 py-1.5 text-xs border border-[#DED9CC] rounded-lg bg-[#F6F4EE] focus:bg-white focus:outline-none focus:border-[#0F3D34] w-48"
                />
              </div>
            </div>
          </div>

          {loading ? (
            <div className="bg-white border border-[#DED9CC] rounded-xl p-12 text-center text-sm text-[#525E59]">
              چیک شدہ سوالات لوڈ ہو رہے ہیں...
            </div>
          ) : filteredCheckedSubs.length === 0 ? (
            <div className="bg-white border border-[#DED9CC] rounded-xl p-12 text-center space-y-2">
              <p className="font-editorial text-xl font-bold text-[#1A211F]">
                اس فلٹر میں کوئی چیک شدہ سوال موجود نہیں
              </p>
              <p className="text-sm text-[#525E59]">
                جب آپ زیرِ جائزہ سوالات میں کسی طالب علم کا جواب چیک کر کے نمبر دیں گے تو وہ خودکار یہاں «چیک شدہ سوالات» میں محفوظ ہو جائے گا۔
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {filteredCheckedSubs.map((sub) => (
                <CheckedSubmissionCard
                  key={sub.id}
                  submission={sub}
                  studentPhotoUrl={studentPhotoMap.get(sub.studentId)}
                  teacherUid={user.uid}
                  onOpenLightbox={(url, caption) => {
                    setLightboxUrl(url);
                    setLightboxCaption(caption);
                  }}
                  onGraded={(updated) =>
                    setSubmissions((prev) =>
                      prev.map((item) => (item.id === updated.id ? updated : item))
                    )
                  }
                />
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'objectives' && (
        <div className="space-y-5">
          <div className="bg-white border border-[#DED9CC] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs sm:text-sm font-semibold text-[#1A211F]">
              طلباء کے جمع شدہ تمام معروضی امتحانات ({filteredObjectives.length})
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={objChapterFilter}
                onChange={(e) => setObjChapterFilter(e.target.value)}
                className="px-3 py-1.5 text-xs border border-[#DED9CC] rounded-lg bg-[#F6F4EE] text-[#1A211F] focus:outline-none focus:border-[#0F3D34]"
              >
                <option value="all">تمام ابواب</option>
                {ALL_CHAPTERS.map((c) => (
                  <option key={c.id} value={c.id}>
                    باب {c.number}: {c.title.split(':')[1]?.trim() || c.title}
                  </option>
                ))}
              </select>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#525E59] absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={objSearchTerm}
                  onChange={(e) => setObjSearchTerm(e.target.value)}
                  placeholder="طالب علم یا باب تلاش..."
                  className="pr-8 pl-3 py-1.5 text-xs border border-[#DED9CC] rounded-lg bg-[#F6F4EE] focus:bg-white focus:outline-none focus:border-[#0F3D34] w-48"
                />
              </div>
            </div>
          </div>

          {loading ? (
            <div className="bg-white border border-[#DED9CC] rounded-xl p-12 text-center text-sm text-[#525E59]">
              معروضی نتائج لوڈ ہو رہے ہیں...
            </div>
          ) : filteredObjectives.length === 0 ? (
            <div className="bg-white border border-[#DED9CC] rounded-xl p-12 text-center space-y-2">
              <p className="font-editorial text-xl font-bold text-[#1A211F]">
                ابھی تک کوئی معروضی نتیجہ موجود نہیں
              </p>
              <p className="text-sm text-[#525E59]">
                جب کوئی طالب علم معروضی سوالات یا باب کا امتحان جمع کروائے گا تو اس کا نتیجہ اور منتخب جوابات فوراً یہاں نظر آئیں گے۔
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredObjectives.map((att) => {
                const total = att.total || 10;
                const pct = Math.round((att.score / total) * 100);
                const passed = att.score >= Math.ceil(total * 0.9);
                const isExpanded = expandedAttemptId === att.id;
                const chapter = ALL_CHAPTERS.find((c) => c.id === att.chapterId);

                return (
                  <div
                    key={att.id}
                    className="bg-white border border-[#DED9CC] rounded-xl p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#525E59]">
                          <StudentAvatar
                            name={att.studentName}
                            photoUrl={studentPhotoMap.get(att.studentId)}
                            size="sm"
                            onZoom={openStudentAvatarLightbox}
                          />
                          <span className="text-sm font-bold text-[#1A211F]">{att.studentName}</span>
                          <span aria-hidden="true">·</span>
                          <span>{att.chapterTitle}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatTimestampUrdu(att.completedAt)}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
                          <span className="font-bold text-[#0F3D34]">
                            اسکور:{' '}
                            <span className="ltr-frac">
                              {att.score}/{total} ({pct}%)
                            </span>
                          </span>
                          <span className="text-[#A67C2E]">+{att.lightsEarned} انوارِ علم</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs font-semibold px-3 py-1 rounded-md ${
                            passed
                              ? 'bg-[#E7F0ED] text-[#0F3D34]'
                              : 'bg-[#FAF0F0] text-[#9A3434]'
                          }`}
                        >
                          {passed ? 'کامیاب (90%+)' : 'دوبارہ کوشش درکار'}
                        </span>
                        {chapter && (
                          <button
                            type="button"
                            onClick={() => setExpandedAttemptId(isExpanded ? null : att.id)}
                            className="px-3 py-1.5 text-xs font-semibold border border-[#DED9CC] hover:border-[#0F3D34] rounded-lg text-[#0F3D34] cursor-pointer"
                          >
                            {isExpanded ? 'تفصیل بند کریں' : 'جوابات دیکھیں'}
                          </button>
                        )}
                      </div>
                    </div>

                    {isExpanded && chapter && (
                      <div className="pt-3 border-t border-[#EFECE4] space-y-2">
                        {att.answers.map((pickedIdx, idx) => {
                          const q = chapter.objectiveQuestions[idx];
                          if (!q) return null;
                          const isCorrect = pickedIdx === q.correctIndex;
                          const pickedText =
                            pickedIdx >= 0 && pickedIdx < q.options.length
                              ? q.options[pickedIdx]
                              : 'جواب منتخب نہیں کیا گیا';
                          return (
                            <div
                              key={q.id}
                              className={`p-3 rounded-lg border text-xs space-y-1 ${
                                isCorrect
                                  ? 'bg-[#E7F0ED]/50 border-[#0F3D34]/20'
                                  : 'bg-[#FAF0F0]/70 border-[#9A3434]/20'
                              }`}
                            >
                              <p className="font-semibold text-[#1A211F]">
                                سوال {idx + 1}: {q.question}
                              </p>
                              <p className={isCorrect ? 'text-[#0F3D34]' : 'text-[#9A3434]'}>
                                طالب علم کا جواب: <strong>{pickedText}</strong>{' '}
                                {isCorrect ? '✓' : '✗'}
                              </p>
                              {!isCorrect && (
                                <p className="text-[#0F3D34]">
                                  درست جواب: <strong>{q.options[q.correctIndex]}</strong>
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'students' && (
        <div className="space-y-3">
          {levelAccessMsg && (
            <div
              className={`px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-between gap-3 ${
                levelAccessMsg.type === 'ok'
                  ? 'bg-[#E7F0ED] dark:bg-[#193B33] border-[#0F3D34]/25 text-[#0F3D34] dark:text-[#A9DFCE]'
                  : 'bg-[#FAF0F0] dark:bg-[#2B1717] border-[#9A3434]/30 text-[#9A3434] dark:text-[#F09A9A]'
              }`}
            >
              <span>{levelAccessMsg.text}</span>
              <button
                type="button"
                onClick={() => setLevelAccessMsg(null)}
                className="text-xs font-bold hover:underline cursor-pointer shrink-0"
              >
                بند کریں
              </button>
            </div>
          )}

          <div className="bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#243B35] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[1120px]">
                <thead>
                  <tr className="bg-[#EFECE4] dark:bg-[#192A26] border-b border-[#DED9CC] dark:border-[#243B35]">
                    <th className="py-3 px-4 text-right font-semibold">طالب علم</th>
                    <th className="py-3 px-4 text-right font-semibold">موجودہ درجہ</th>
                    <th className="py-3 px-4 text-right font-semibold">علمی مقام</th>
                    <th className="py-3 px-4 text-right font-semibold">امتحانات</th>
                    <th className="py-3 px-4 text-right font-semibold">زیرِ جائزہ کاپیاں</th>
                    <th className="py-3 px-4 text-right font-semibold">انوارِ علم</th>
                    <th className="py-3 px-4 text-right font-semibold">مکمل اسباق</th>
                    <th className="py-3 px-4 text-right font-semibold">درجات کی اجازت (Level 1–5)</th>
                    <th className="py-3 px-4 text-right font-semibold">پیغام</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4] dark:divide-[#20332F]">
                  {students.map((st) => {
                    const objCount = objectiveAttempts.filter((a) => a.studentId === st.uid).length;
                    const studentPending = submissions.filter(
                      (s) => s.studentId === st.uid && s.status === 'pending'
                    ).length;
                    const levelLabel = getStudentCurrentLevel(st.completedChapters ?? []);
                    return (
                      <tr key={st.uid} className="hover:bg-[#F6F4EE]/60 dark:hover:bg-[#192E29]/60">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <StudentAvatar
                              name={st.displayName}
                              photoUrl={st.photoUrl}
                              size="md"
                              onZoom={openStudentAvatarLightbox}
                            />
                            <div className="min-w-0">
                              <p className="font-semibold text-[#1A211F] dark:text-[#F0ECE1]">
                                {st.displayName}
                              </p>
                              <p className="text-[11px] text-[#525E59] dark:text-[#A8B6B0]" dir="ltr">
                                {st.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="inline-flex px-2.5 py-0.5 rounded-lg bg-[#E7F0ED] dark:bg-[#193B33] text-[#0F3D34] dark:text-[#A9DFCE] text-xs font-bold">
                            {levelLabel}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[#0F3D34] dark:text-[#C5D1CC] font-medium">
                          {getRankForLights(st.knowledgeLights).title}
                        </td>
                        <td className="py-3 px-4 tabular-nums text-[#1E3A5F] dark:text-[#98C2F0] font-semibold">
                          {objCount}
                        </td>
                        <td className="py-3 px-4 tabular-nums font-semibold">
                          {studentPending > 0 ? (
                            <span className="text-[#9A3434] dark:text-[#F09A9A] font-bold">
                              {studentPending} منتظر
                            </span>
                          ) : (
                            <span className="text-[#0F3D34] dark:text-[#9CE0C9]">0</span>
                          )}
                        </td>
                        <td className="py-3 px-4 tabular-nums font-bold text-[#A67C2E] dark:text-[#F2D58C]">
                          {st.knowledgeLights}
                        </td>
                        <td className="py-3 px-4 tabular-nums">
                          {st.completedChapters?.length ?? 0} / 12
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-wrap items-center gap-1.5" dir="ltr">
                            {CURRICULUM_STAGES.map((stage) => {
                              const unlocked = isStudentLevelUnlockedForControlPanel(
                                stage.id,
                                st.completedChapters ?? [],
                                st.teacherUnlockedLevels
                              );
                              const cellKey = `${st.uid}:${stage.id}`;
                              const isSaving = savingLevelKey === cellKey;
                              return (
                                <button
                                  key={stage.id}
                                  type="button"
                                  disabled={Boolean(savingLevelKey)}
                                  onClick={() => handleToggleStudentLevel(st, stage.id)}
                                  title={`Level ${stage.levelNumber}: ${unlocked ? 'Unlocked (click to lock)' : 'Locked (click to unlock)'}`}
                                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-60 ${
                                    unlocked
                                      ? 'bg-[#E7F0ED] dark:bg-[#193B33] border-[#0F3D34]/30 dark:border-[#2C6B5B] text-[#0F3D34] dark:text-[#A9DFCE] hover:bg-[#D7E8E2] dark:hover:bg-[#214D43]'
                                      : 'bg-[#FAF0F0] dark:bg-[#2B1717] border-[#9A3434]/30 dark:border-[#7B3333] text-[#9A3434] dark:text-[#F09A9A] hover:bg-[#F4DFDF] dark:hover:bg-[#3A2020]'
                                  }`}
                                >
                                  {unlocked ? (
                                    <Unlock className="w-3 h-3 shrink-0" />
                                  ) : (
                                    <Lock className="w-3 h-3 shrink-0" />
                                  )}
                                  <span>L{stage.levelNumber}</span>
                                  <span className="text-[10px] opacity-80">
                                    {isSaving ? '...' : unlocked ? 'Open' : 'Lock'}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => {
                              setMsgTarget(st);
                              setMsgSubject('استاد کا پیغام');
                              setMsgBody('');
                              setMsgStatus(null);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F3D34] hover:bg-[#175246] text-white text-xs font-bold cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>پیغام</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'certificates' && (
        <div className="space-y-4">
          {certRequests.length === 0 ? (
            <div className="bg-white border border-[#DED9CC] rounded-xl p-10 text-center text-sm text-[#525E59]">
              ابھی تک کسی طالب علم نے سند کی درخواست جمع نہیں کروائی۔
            </div>
          ) : (
            certRequests.map((req) => (
              <CertificateRequestCard
                key={req.studentId}
                request={req}
                studentPhotoUrl={studentPhotoMap.get(req.studentId)}
                teacherUid={user.uid}
                onOpenLightbox={openStudentAvatarLightbox}
                onUpdated={(updated) =>
                  setCertRequests((prev) =>
                    prev.map((r) => (r.studentId === updated.studentId ? updated : r))
                  )
                }
              />
            ))
          )}
        </div>
      )}

      {tab === 'tests' && (
        <Suspense fallback={<ViewLoadingFallback compact />}>
          <TeacherTestsPanel
            teacherUid={user.uid}
            tests={tests}
            testSubmissions={testSubmissions}
            students={students}
            onRefresh={loadData}
            onTestsChanged={setTests}
            onSubmissionsChanged={setTestSubmissions}
            onOpenLightbox={(url, caption) => {
              setLightboxUrl(url);
              setLightboxCaption(caption);
            }}
          />
        </Suspense>
      )}

      {tab === 'voice_exams' && (() => {
        const filteredVoiceRecs = levelExamRecordings.filter((rec) => {
          if (voiceExamFilter === 'pending') return !rec.graded;
          if (voiceExamFilter !== 'all') return rec.stageId === voiceExamFilter;
          return true;
        });

        const groupedMap = new Map<
          string,
          {
            key: string;
            studentId: string;
            studentName: string;
            stageId: StageId;
            levelNumber: number;
            dateKey: string;
            recordings: LevelExamRecording[];
          }
        >();

        for (const rec of filteredVoiceRecs) {
          const groupKey = `${rec.studentId}__${rec.stageId}__${rec.submissionId}`;
          const existingGroup = groupedMap.get(groupKey);
          if (!existingGroup) {
            groupedMap.set(groupKey, {
              key: groupKey,
              studentId: rec.studentId,
              studentName: rec.studentName,
              stageId: rec.stageId,
              levelNumber: rec.levelNumber,
              dateKey: rec.dateKey,
              recordings: [rec],
            });
          } else {
            existingGroup.recordings.push(rec);
          }
        }

        const groups = Array.from(groupedMap.values());
        for (const grp of groups) {
          grp.recordings.sort((a, b) => a.questionId.localeCompare(b.questionId));
        }

        return (
          <div className="space-y-5">
            <div className="bg-white border border-[#DED9CC] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setVoiceExamFilter('all')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer tabular-nums ${
                    voiceExamFilter === 'all'
                      ? 'bg-[#0F3D34] text-white'
                      : 'bg-[#F6F4EE] text-[#525E59] hover:text-[#1A211F]'
                  }`}
                >
                  تمام ({levelExamRecordings.length})
                </button>
                <button
                  type="button"
                  onClick={() => setVoiceExamFilter('pending')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer tabular-nums ${
                    voiceExamFilter === 'pending'
                      ? 'bg-[#5B2333] text-white'
                      : 'bg-[#F6F4EE] text-[#525E59] hover:text-[#1A211F]'
                  }`}
                >
                  زیرِ جائزہ ({levelExamRecordings.filter((r) => !r.graded).length})
                </button>
                {CURRICULUM_STAGES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setVoiceExamFilter(st.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer tabular-nums ${
                      voiceExamFilter === st.id
                        ? 'bg-[#0F3D34] text-white'
                        : 'bg-[#F6F4EE] text-[#525E59] hover:text-[#1A211F]'
                    }`}
                  >
                    درجہ {st.levelNumber}
                  </button>
                ))}
              </div>
              <span className="text-xs text-[#525E59] font-semibold">
                صرفِ صغیر: 0–5 نمبرز · صرفِ کبیر: 0–2 نمبرز
              </span>
            </div>

            {voiceGradingMsg && (
              <div
                className={`px-4 py-3 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-between gap-3 ${
                  voiceGradingMsg.type === 'ok'
                    ? 'bg-[#E7F0ED] border-[#0F3D34]/25 text-[#0F3D34]'
                    : 'bg-[#FAF0F0] border-[#9A3434]/30 text-[#9A3434]'
                }`}
              >
                <span>{voiceGradingMsg.text}</span>
                <button
                  type="button"
                  onClick={() => setVoiceGradingMsg(null)}
                  className="text-xs font-bold hover:underline cursor-pointer shrink-0"
                >
                  بند کریں
                </button>
              </div>
            )}

            {loading ? (
              <div className="bg-white border border-[#DED9CC] rounded-xl p-12 text-center text-sm text-[#525E59]">
                طلباء کی صوتی گردانیں لوڈ ہو رہی ہیں...
              </div>
            ) : groups.length === 0 ? (
              <div className="bg-white border border-[#DED9CC] rounded-xl p-12 text-center space-y-2">
                <Mic className="w-8 h-8 text-[#525E59] mx-auto" />
                <p className="font-editorial text-xl font-bold text-[#1A211F]">
                  اس فلٹر میں کوئی صوتی امتحانی ریکارڈنگ موجود نہیں
                </p>
                <p className="text-sm text-[#525E59]">
                  جب طلباء درجات 1 تا 5 کے امتحان میں گردان ریکارڈ کر کے جمع کروائیں گے تو وہ سننے اور نمبر دینے کے لیے یہاں ظاہر ہوں گی۔
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {groups.map((grp) => {
                  const stageTitle =
                    CURRICULUM_STAGES.find((s) => s.id === grp.stageId)?.title ??
                    `درجہ ${grp.levelNumber}`;
                  return (
                    <div
                      key={grp.key}
                      className="bg-white border border-[#DED9CC] rounded-2xl p-5 sm:p-6 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE4] pb-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <StudentAvatar
                            name={grp.studentName}
                            photoUrl={studentPhotoMap.get(grp.studentId)}
                            size="md"
                            onZoom={openStudentAvatarLightbox}
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-base text-[#1A211F] truncate">
                              {grp.studentName}
                            </p>
                            <p className="text-xs text-[#525E59] tabular-nums" dir="ltr">
                              ID: {grp.studentId} · {grp.dateKey}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-3 py-1 rounded-lg bg-[#E7F0ED] text-[#0F3D34] text-xs font-bold tabular-nums">
                            {stageTitle}
                          </span>
                          <span className="px-3 py-1 rounded-lg bg-[#FAF6EA] border border-[#DEC98A] text-[#6B4E16] text-xs font-bold tabular-nums">
                            {grp.recordings.length} ریکارڈنگز
                          </span>
                        </div>
                      </div>

                      <div className="space-y-4">
                        {grp.recordings.map((rec) => {
                          const audioSrc =
                            rec.storageType === 'storage' ? rec.downloadUrl : rec.audioDataUrl;
                          const kindLabel =
                            rec.questionKind === 'sarf_sagheer' ? 'صرفِ صغیر' : 'صرفِ کبیر';
                          const draftVal = voiceMarksDrafts[rec.id] ?? '';
                          const isSaving = savingVoiceRecId === rec.id;

                          return (
                            <div
                              key={rec.id}
                              className="bg-[#FAF9F5] border border-[#DED9CC] rounded-xl p-4 space-y-3"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                                  <span className="font-bold text-[#5B2333] inline-flex items-center gap-1">
                                    <Mic className="w-3.5 h-3.5 shrink-0" />
                                    <span>{kindLabel}</span>
                                  </span>
                                  <span className="text-[#525E59] tabular-nums">
                                    · کل نمبر: {rec.maxMarks}
                                  </span>
                                  <span className="text-[#525E59] tabular-nums">
                                    · دورانیہ: {rec.durationSec}s
                                  </span>
                                  <span className="text-[#525E59] tabular-nums">
                                    · {rec.dateKey}
                                  </span>
                                </div>

                                <span
                                  className={`px-2.5 py-1 rounded-lg text-xs font-bold tabular-nums ${
                                    rec.graded
                                      ? 'bg-[#E7F0ED] text-[#0F3D34]'
                                      : 'bg-[#F7F1E3] text-[#7a5a1d]'
                                  }`}
                                >
                                  {rec.graded
                                    ? `محفوظ شدہ: ${rec.teacherScore}/${rec.maxMarks}`
                                    : 'زیرِ جائزہ'}
                                </span>
                              </div>

                              <p className="text-sm font-semibold text-[#1A211F] leading-[1.9]">
                                {rec.questionPrompt}
                              </p>

                              {audioSrc ? (
                                <audio
                                  controls
                                  preload="metadata"
                                  src={audioSrc}
                                  className="w-full h-10"
                                />
                              ) : (
                                <p className="text-xs text-[#9A3434] font-semibold">
                                  آڈیو فائل دستیاب نہیں ہے۔
                                </p>
                              )}

                              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                                <div className="flex items-center gap-2" dir="ltr">
                                  <label
                                    htmlFor={`voice-score-${rec.id}`}
                                    className="text-xs font-bold text-[#1A211F]"
                                  >
                                    Marks (0-{rec.maxMarks}):
                                  </label>
                                  <input
                                    id={`voice-score-${rec.id}`}
                                    type="number"
                                    min={0}
                                    max={rec.maxMarks}
                                    step={1}
                                    value={draftVal}
                                    onChange={(e) =>
                                      setVoiceMarksDrafts((prev) => ({
                                        ...prev,
                                        [rec.id]: e.target.value,
                                      }))
                                    }
                                    placeholder={`0-${rec.maxMarks}`}
                                    className="w-20 px-2.5 py-1.5 text-sm font-bold text-center border border-[#DED9CC] rounded-lg bg-white focus:outline-none focus:border-[#0F3D34] tabular-nums"
                                  />
                                  <span className="text-xs font-bold text-[#525E59] tabular-nums">
                                    / {rec.maxMarks}
                                  </span>
                                </div>

                                <button
                                  type="button"
                                  disabled={isSaving}
                                  onClick={() => void handleSaveVoiceMarks(rec)}
                                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0F3D34] hover:bg-[#175246] disabled:opacity-60 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                  <span>{isSaving ? 'محفوظ ہو رہا ہے...' : 'نمبر محفوظ کریں'}</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {tab === 'standings' && (
        <Suspense fallback={<ViewLoadingFallback compact />}>
          <TeacherFeaturedPanel
            teacherUid={user.uid}
            students={students}
            leaderboard={leaderboard}
            featured={featuredStudents}
            weeklyDailyAttempts={weeklyDailyAttempts}
            onFeaturedChanged={setFeaturedStudents}
            onOpenLightbox={openStudentAvatarLightbox}
          />
        </Suspense>
      )}

      {/* Fullscreen Image Zoom Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <div
            className="max-w-4xl w-full bg-white rounded-xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 px-5 py-3 border-b border-[#DED9CC] bg-[#F6F4EE]">
              <p className="text-sm font-semibold text-[#1A211F] truncate">
                {lightboxCaption}
              </p>
              <button
                onClick={() => setLightboxUrl(null)}
                className="p-1.5 text-[#525E59] hover:text-[#1A211F] rounded cursor-pointer"
                aria-label="بند کریں"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 bg-[#1A211F] flex items-center justify-center max-h-[78vh] overflow-auto">
              <img
                src={lightboxUrl}
                alt={lightboxCaption}
                className="max-w-full max-h-[74vh] object-contain rounded"
              />
            </div>
          </div>
        </div>
      )}

      {/* Sarf Bhutral PDF Upload Dialog (Teacher Only) */}
      {isTeacher && bookDialogOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
          onClick={() => {
            if (!bookUploading) setBookDialogOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="sarf-bhutral-upload-title"
            className="w-full max-w-lg bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#243B35] rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-[#F6F4EE] dark:bg-[#0D1816] border-b border-[#DED9CC] dark:border-[#243B35] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <BookOpen className="w-4 h-4 text-[#0F3D34] dark:text-[#F2D58C] shrink-0" />
                <p
                  id="sarf-bhutral-upload-title"
                  className="font-bold text-[#0F3D34] dark:text-[#F2D58C] text-sm sm:text-base truncate"
                >
                  {uploadTargetBook === 'khadimiya'
                    ? 'تعلیلات خادمیہ کتاب شامل کریں'
                    : 'صرف بھترال کتاب شامل کریں'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBookDialogOpen(false)}
                disabled={bookUploading}
                className="p-1.5 text-[#525E59] hover:text-[#1A211F] disabled:opacity-40 rounded cursor-pointer"
                aria-label="بند کریں"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="space-y-2">
                <label
                  htmlFor={uploadTargetBook === 'khadimiya' ? 'sarf-khadimiya-file-input' : 'sarf-bhutral-pdf-input'}
                  className="block text-xs sm:text-sm font-bold text-[#1A211F] dark:text-[#F0ECE1]"
                >
                  {uploadTargetBook === 'khadimiya'
                    ? 'تعلیلات خادمیہ فائل منتخب کریں (PDF, TXT, MD)'
                    : 'مترجم صرف بھترال فائل منتخب کریں (PDF, TXT, MD)'}
                </label>
                <input
                  id={uploadTargetBook === 'khadimiya' ? 'sarf-khadimiya-file-input' : 'sarf-bhutral-pdf-input'}
                  ref={bookFileInputRef}
                  type="file"
                  accept="application/pdf,.pdf,text/plain,.txt,text/markdown,.md"
                  aria-label={
                    uploadTargetBook === 'khadimiya'
                      ? 'تعلیلات خادمیہ فائل منتخب کریں (PDF, TXT, MD)'
                      : 'مترجم صرف بھترال فائل منتخب کریں (PDF, TXT, MD)'
                  }
                  disabled={bookUploading}
                  onChange={handleBookFileSelected}
                  className="block w-full text-xs sm:text-sm text-[#1A211F] dark:text-[#F0ECE1] bg-[#F6F4EE] dark:bg-[#0E1A18] border border-[#DED9CC] dark:border-[#243B35] rounded-xl p-2.5 cursor-pointer disabled:opacity-60 file:ml-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#0F3D34] file:text-white hover:file:bg-[#175246] file:cursor-pointer"
                />
                <p className="text-[11px] text-[#525E59] dark:text-[#C5D1CC]">
                  {uploadTargetBook === 'khadimiya'
                    ? 'PDF، TXT یا MD فائل (زیادہ سے زیادہ 100 MB)۔ یہ صرف «تعلیلات خادمیہ» کے علیحدہ سٹور میں شامل ہوگی (صرف بھترال محفوظ رہے گی)۔'
                    : 'PDF، TXT یا MD فائل (زیادہ سے زیادہ 100 MB)۔ نئی فائل پرانی کتاب کی جگہ شامل ہوگی۔'}
                </p>
              </div>

              {selectedBookFile && (
                <div className="p-3.5 rounded-xl bg-[#F6F4EE] dark:bg-[#0E1A18] border border-[#DED9CC] dark:border-[#243B35] space-y-1 text-xs sm:text-sm">
                  <p className="font-bold text-[#1A211F] dark:text-[#F0ECE1] break-all">
                    فائل: {selectedBookFile.name}
                  </p>
                  <p className="text-[#0F3D34] dark:text-[#F2D58C] font-semibold">
                    فائل کا سائز: <span className="tabular-nums">{formatBookFileSize(selectedBookFile.size)}</span>
                  </p>
                </div>
              )}

              {bookUploading && (
                <div className="p-3.5 rounded-xl bg-[#E7F0ED] border border-[#0F3D34]/25 text-[#0F3D34] text-xs sm:text-sm font-semibold">
                  {bookProgress || 'کتاب اپلوڈ ہو رہی ہے...'}
                </div>
              )}

              {bookStatus && (
                <div
                  role="status"
                  className={`p-3.5 rounded-xl border text-xs sm:text-sm font-semibold ${
                    bookStatus.type === 'ok'
                      ? 'bg-[#E7F0ED] border-[#0F3D34]/25 text-[#0F3D34]'
                      : 'bg-[#FAF0F0] border-[#9A3434]/30 text-[#9A3434]'
                  }`}
                >
                  {bookStatus.text}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBookDialogOpen(false)}
                  disabled={bookUploading}
                  className="px-4 py-2 text-xs font-semibold bg-white border border-[#DED9CC] hover:border-[#0F3D34] disabled:opacity-50 text-[#0F3D34] rounded-lg transition-colors cursor-pointer"
                >
                  بند کریں
                </button>
                <button
                  type="button"
                  onClick={startBookUpload}
                  disabled={!selectedBookFile || bookUploading}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold bg-[#0F3D34] hover:bg-[#175246] disabled:opacity-50 text-white rounded-lg transition-colors cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{bookUploading ? 'اپلوڈ جاری ہے...' : 'اپلوڈ اور شامل کریں'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Direct Teacher Message Modal */}
      {msgTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
          onClick={() => setMsgTarget(null)}
        >
          <div
            className="w-full max-w-lg bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#243B35] rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-[#F6F4EE] dark:bg-[#0D1816] border-b border-[#DED9CC] dark:border-[#243B35] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <StudentAvatar
                  name={msgTarget.displayName}
                  photoUrl={msgTarget.photoUrl}
                  size="sm"
                  onZoom={openStudentAvatarLightbox}
                />
                <p className="font-bold text-[#0F3D34] dark:text-[#F2D58C] text-sm sm:text-base truncate">
                  طالب علم کو پیغام: {msgTarget.displayName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMsgTarget(null)}
                className="p-1.5 text-[#525E59] hover:text-[#1A211F] rounded cursor-pointer"
                aria-label="بند کریں"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-[#525E59] dark:text-[#C5D1CC]">
                  عنوان
                </label>
                <input
                  type="text"
                  value={msgSubject}
                  onChange={(e) => setMsgSubject(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F4EE] dark:bg-[#0E1A18] border border-[#DED9CC] dark:border-[#243B35] text-sm text-[#1A211F] dark:text-[#F0ECE1] focus:outline-none focus:border-[#0F3D34]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-[#525E59] dark:text-[#C5D1CC]">
                  پیغام / رہنمائی
                </label>
                <textarea
                  rows={4}
                  value={msgBody}
                  onChange={(e) => setMsgBody(e.target.value)}
                  placeholder="طالب علم کے لیے اپنا پیغام یا اصلاحی تبصرہ لکھیں..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F4EE] dark:bg-[#0E1A18] border border-[#DED9CC] dark:border-[#243B35] text-sm text-[#1A211F] dark:text-[#F0ECE1] focus:outline-none focus:border-[#0F3D34] leading-[2]"
                />
              </div>
              {msgStatus && (
                <p
                  className={`text-xs sm:text-sm font-bold ${
                    msgStatus.type === 'ok'
                      ? 'text-[#0F3D34] dark:text-[#9CE0C9]'
                      : 'text-[#9A3434] dark:text-[#F09A9A]'
                  }`}
                >
                  {msgStatus.text}
                </p>
              )}
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMsgTarget(null)}
                  className="px-4 py-2 rounded-xl border border-[#DED9CC] dark:border-[#243B35] text-xs font-bold text-[#525E59] dark:text-[#C5D1CC] cursor-pointer"
                >
                  بند کریں
                </button>
                <button
                  type="button"
                  disabled={msgSending || !msgBody.trim()}
                  onClick={handleSendDirectMessage}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#0F3D34] hover:bg-[#175246] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{msgSending ? 'بھیجا جا رہا ہے...' : 'پیغام ارسال کریں'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Teacher Broadcast Web Push Modal */}
      {isTeacher && pushModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
          onClick={() => {
            if (!pushSending) setPushModalOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="teacher-push-broadcast-title"
            className="w-full max-w-lg bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#243B35] rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-[#F6F4EE] dark:bg-[#0D1816] border-b border-[#DED9CC] dark:border-[#243B35] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Bell className="w-4 h-4 text-[#0F3D34] dark:text-[#F2D58C] shrink-0" />
                <p
                  id="teacher-push-broadcast-title"
                  className="font-bold text-[#0F3D34] dark:text-[#F2D58C] text-sm sm:text-base truncate"
                >
                  تمام طلباء کو نوٹیفکیشن بھیجیں
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPushModalOpen(false)}
                disabled={pushSending}
                className="p-1.5 text-[#525E59] hover:text-[#1A211F] disabled:opacity-40 rounded cursor-pointer"
                aria-label="بند کریں"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-[#525E59] dark:text-[#C5D1CC]">
                  نوٹیفکیشن کا عنوان
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={pushTitle}
                  onChange={(e) => setPushTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F4EE] dark:bg-[#0E1A18] border border-[#DED9CC] dark:border-[#243B35] text-sm text-[#1A211F] dark:text-[#F0ECE1] focus:outline-none focus:border-[#0F3D34]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-[#525E59] dark:text-[#C5D1CC]">
                  نوٹیفکیشن کا پیغام
                </label>
                <textarea
                  rows={3}
                  maxLength={300}
                  value={pushBody}
                  onChange={(e) => setPushBody(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F4EE] dark:bg-[#0E1A18] border border-[#DED9CC] dark:border-[#243B35] text-sm text-[#1A211F] dark:text-[#F0ECE1] focus:outline-none focus:border-[#0F3D34] leading-[2]"
                />
              </div>

              {pushStatus && (
                <div
                  role="status"
                  className={`p-3 rounded-xl border text-xs sm:text-sm font-semibold ${
                    pushStatus.type === 'ok'
                      ? 'bg-[#E7F0ED] border-[#0F3D34]/25 text-[#0F3D34]'
                      : 'bg-[#FAF0F0] border-[#9A3434]/30 text-[#9A3434]'
                  }`}
                >
                  {pushStatus.text}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPushModalOpen(false)}
                  disabled={pushSending}
                  className="px-4 py-2 rounded-xl border border-[#DED9CC] dark:border-[#243B35] text-xs font-bold text-[#525E59] dark:text-[#C5D1CC] cursor-pointer"
                >
                  بند کریں
                </button>
                <button
                  type="button"
                  onClick={handleSendAllStudentsPush}
                  disabled={pushSending || !pushTitle.trim() || !pushBody.trim()}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#0F3D34] hover:bg-[#175246] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{pushSending ? 'بھیجا جا رہا ہے...' : 'ابھی بھیجیں'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TeacherSubmissionCard({
  submission,
  studentPhotoUrl,
  teacherUid,
  onOpenLightbox,
  onGraded,
}: {
  submission: WrittenSubmission;
  studentPhotoUrl?: string;
  teacherUid: string;
  onOpenLightbox: (url: string, caption: string) => void;
  onGraded: (updated: WrittenSubmission) => void;
}) {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [loadingPhoto, setLoadingPhoto] = useState(false);
  const [score, setScore] = useState<number>(
    submission.teacherScore || 8
  );
  const [feedback, setFeedback] = useState(submission.teacherFeedback || '');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const loadPhoto = async () => {
    if (!submission.hasPhoto || photoUrl) return;
    setLoadingPhoto(true);
    try {
      const p = await fetchSubmissionPhoto(submission.id);
      if (p?.dataUrl) setPhotoUrl(p.dataUrl);
    } catch {
      setMsg('تصویر لوڈ کرنے میں مسئلہ پیش آیا۔');
    } finally {
      setLoadingPhoto(false);
    }
  };

  useEffect(() => {
    if (submission.hasPhoto) {
      loadPhoto();
    }
  }, [submission.id]);

  const handleGrade = async (status: 'approved' | 'needs_revision') => {
    setSaving(true);
    setMsg(null);
    const awardedScore = status === 'approved' ? score : Math.min(score, 5);
    try {
      await gradeSubmission({
        submission,
        teacherUid,
        status,
        teacherScore: awardedScore,
        teacherFeedback: feedback,
      });
      const nowSeconds = Math.floor(Date.now() / 1000);
      onGraded({
        ...submission,
        status,
        teacherScore: awardedScore,
        teacherFeedback: feedback.trim(),
        reviewedBy: teacherUid,
        lightsAwarded: 0,
        updatedAt: { seconds: nowSeconds, nanoseconds: 0 },
      });
      setMsg(
        status === 'approved'
          ? `منظور شدہ! طالب علم کو ${awardedScore}/10 نمبر دیے گئے۔`
          : 'اصلاح کا پیغام طالب علم کو ارسال کر دیا گیا۔'
      );
    } catch {
      setMsg('محفوظ کرنے میں ناکامی۔ دوبارہ کوشش کریں۔');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white border border-[#DED9CC] rounded-xl p-6 space-y-5">
      {/* Top Meta Line */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE4] pb-3">
        <div className="text-xs text-[#525E59] flex flex-wrap items-center gap-2">
          <StudentAvatar
            name={submission.studentName}
            photoUrl={studentPhotoUrl}
            size="sm"
            onZoom={(url, name) => onOpenLightbox(url, `طالب علم کی تصویر: ${name}`)}
          />
          <span className="text-sm font-bold text-[#1A211F]">{submission.studentName}</span>
          <span aria-hidden="true">·</span>
          <span>{submission.chapterTitle}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">سوال {submission.questionIndex}</span>
          <span aria-hidden="true">·</span>
          <span>{formatTimestampUrdu(submission.updatedAt)}</span>
        </div>

        <span
          className={`text-xs font-semibold ${
            submission.status === 'approved'
              ? 'text-[#0F3D34]'
              : submission.status === 'needs_revision'
                ? 'text-[#9A3434]'
                : 'text-[#A67C2E]'
          }`}
        >
          {submission.status === 'approved'
            ? `منظور شدہ (${submission.teacherScore}/10)`
            : submission.status === 'needs_revision'
              ? 'اصلاح درکار'
              : 'زیرِ جائزہ'}
        </span>
      </div>

      {/* Question Shown Alongside Student Answer & Photo */}
      <div className="p-4 bg-[#F6F4EE] border border-[#DED9CC] rounded-lg space-y-1">
        <p className="text-xs font-semibold text-[#0F3D34]">مشقی سوال:</p>
        <p className="text-sm sm:text-base font-medium text-[#1A211F] leading-relaxed">
          {submission.questionText}
        </p>
      </div>

      {/* Student Answer Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className={submission.hasPhoto ? 'lg:col-span-6 space-y-3' : 'lg:col-span-12 space-y-3'}>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#525E59]">
            {submission.submissionType === 'photo' ? (
              <Camera className="w-3.5 h-3.5 text-[#0F3D34]" />
            ) : (
              <FileText className="w-3.5 h-3.5 text-[#0F3D34]" />
            )}
            <span>
              {submission.submissionType === 'photo'
                ? 'رجسٹر کی تصویر کے ساتھ نوٹ:'
                : 'طالب علم کا ٹائپ شدہ جواب:'}
            </span>
          </div>

          {submission.typedAnswer ? (
            <div className="p-4 bg-white border border-[#DED9CC] rounded-lg font-arabic text-xl leading-[2] whitespace-pre-wrap text-[#1A211F]">
              {submission.typedAnswer}
            </div>
          ) : (
            <p className="text-xs text-[#525E59] italic">کوئی اضافی تحریر نہیں لکھی گئی۔</p>
          )}
        </div>

        {submission.hasPhoto && (
          <div className="lg:col-span-6 space-y-2">
            <div className="flex items-center justify-between text-xs text-[#525E59]">
              <span className="font-semibold">اپلوڈ شدہ رجسٹر تصویر</span>
              {photoUrl && (
                <button
                  onClick={() =>
                    onOpenLightbox(
                      photoUrl,
                      `${submission.studentName} — ${submission.chapterTitle} (سوال ${submission.questionIndex})`
                    )
                  }
                  className="inline-flex items-center gap-1 text-[#0F3D34] font-semibold hover:underline cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                  <span>بڑا کر کے دیکھیں</span>
                </button>
              )}
            </div>

            {photoUrl ? (
              <button
                onClick={() =>
                  onOpenLightbox(
                    photoUrl,
                    `${submission.studentName} — ${submission.chapterTitle} (سوال ${submission.questionIndex})`
                  )
                }
                className="w-full bg-[#F6F4EE] border border-[#DED9CC] hover:border-[#0F3D34] rounded-lg overflow-hidden p-2 flex justify-center cursor-zoom-in transition-colors"
              >
                <img
                  src={photoUrl}
                  alt={`رجسٹر تصویر از ${submission.studentName}`}
                  className="max-h-72 object-contain rounded"
                />
              </button>
            ) : (
              <button
                onClick={loadPhoto}
                disabled={loadingPhoto}
                className="w-full py-10 bg-[#F6F4EE] border border-[#DED9CC] rounded-lg flex flex-col items-center gap-2 text-xs text-[#525E59] cursor-pointer"
              >
                <Eye className="w-5 h-5" />
                <span>{loadingPhoto ? 'تصویر لوڈ ہو رہی ہے...' : 'تصویر دیکھنے کے لیے کلک کریں'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Grading & Feedback Form */}
      <div className="pt-4 border-t border-[#EFECE4] space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex items-center gap-2 shrink-0">
            <label className="text-xs font-semibold text-[#1A211F]">نمبر (از 10):</label>
            <input
              type="range"
              min={0}
              max={10}
              value={score}
              onChange={(e) => setScore(Number(e.target.value))}
              className="w-28 accent-[#0F3D34]"
            />
            <span className="text-sm font-bold text-[#0F3D34] tabular-nums w-10">
              {score}/10
            </span>
          </div>

          <input
            type="text"
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            maxLength={1500}
            placeholder="استاد کا رہنما تبصرہ یا اصلاحی نوٹ تحریر کریں..."
            className="flex-1 px-3.5 py-2 text-sm border border-[#DED9CC] rounded-lg bg-[#F6F4EE] focus:bg-white focus:outline-none focus:border-[#0F3D34]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {msg ? (
            <span className="text-xs text-[#0F3D34] font-medium flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{msg}</span>
            </span>
          ) : (
            <span className="text-xs text-[#525E59]">
              منظوری یا اصلاح پر صرف نمبرز اور تبصرہ محفوظ ہوں گے۔
            </span>
          )}

          <div className="flex items-center gap-2">
            <button
              onClick={() => handleGrade('needs_revision')}
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold text-[#9A3434] bg-[#FAF0F0] hover:bg-[#f4dfdf] border border-[#9A3434]/20 rounded-lg transition-colors cursor-pointer"
            >
              اصلاح کے لیے واپس
            </button>
            <button
              onClick={() => handleGrade('approved')}
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#0F3D34] hover:bg-[#175246] rounded-lg transition-colors cursor-pointer"
            >
              {saving ? 'محفوظ ہو رہا ہے...' : 'منظور کریں اور نمبر دیں'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CheckedSubmissionCard({
  submission,
  studentPhotoUrl,
  teacherUid,
  onOpenLightbox,
  onGraded,
}: {
  submission: WrittenSubmission;
  studentPhotoUrl?: string;
  teacherUid: string;
  onOpenLightbox: (url: string, caption: string) => void;
  onGraded: (updated: WrittenSubmission) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [loadingPhoto, setLoadingPhoto] = useState(false);
  const [score, setScore] = useState<number>(submission.teacherScore ?? 0);
  const [feedback, setFeedback] = useState(submission.teacherFeedback || '');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const loadPhoto = async () => {
    if (!submission.hasPhoto || photoUrl) return;
    setLoadingPhoto(true);
    try {
      const p = await fetchSubmissionPhoto(submission.id);
      if (p?.dataUrl) setPhotoUrl(p.dataUrl);
    } catch {
      setMsg('تصویر لوڈ کرنے میں مسئلہ پیش آیا۔');
    } finally {
      setLoadingPhoto(false);
    }
  };

  useEffect(() => {
    if (submission.hasPhoto) {
      loadPhoto();
    }
  }, [submission.id]);

  useEffect(() => {
    setScore(submission.teacherScore ?? 0);
    setFeedback(submission.teacherFeedback || '');
  }, [submission.teacherScore, submission.teacherFeedback]);

  const handleUpdateGrade = async (status: 'approved' | 'needs_revision') => {
    setSaving(true);
    setMsg(null);
    const awardedScore = status === 'approved' ? score : Math.min(score, 5);
    try {
      await gradeSubmission({
        submission,
        teacherUid,
        status,
        teacherScore: awardedScore,
        teacherFeedback: feedback,
      });
      const nowSeconds = Math.floor(Date.now() / 1000);
      onGraded({
        ...submission,
        status,
        teacherScore: awardedScore,
        teacherFeedback: feedback.trim(),
        reviewedBy: teacherUid,
        lightsAwarded: 0,
        updatedAt: { seconds: nowSeconds, nanoseconds: 0 },
      });
      setEditing(false);
      setMsg(`تبدیلی محفوظ ہو گئی (${awardedScore}/10)۔`);
    } catch {
      setMsg('محفوظ کرنے میں ناکامی۔ دوبارہ کوشش کریں۔');
    } finally {
      setSaving(false);
    }
  };

  const checkedDateLabel = formatTimestampUrdu(submission.updatedAt || submission.createdAt);
  const submittedDateLabel = submission.createdAt
    ? formatTimestampUrdu(submission.createdAt)
    : null;

  return (
    <div className="bg-[#FFFDF8] border border-[#E2DAC6] rounded-2xl p-6 space-y-4 shadow-xs">
      {/* Top Meta Line: Student Name, Marks Given, Date */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE4] pb-3">
        <div className="text-xs text-[#525E59] flex flex-wrap items-center gap-2">
          <StudentAvatar
            name={submission.studentName}
            photoUrl={studentPhotoUrl}
            size="sm"
            onZoom={(url, name) => onOpenLightbox(url, `طالب علم کی تصویر: ${name}`)}
          />
          <span className="text-sm font-bold text-[#1A211F]">{submission.studentName}</span>
          <span aria-hidden="true">·</span>
          <span>{submission.chapterTitle}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">سوال {submission.questionIndex}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums font-semibold text-[#0B3D2E]">
            چیک کی تاریخ: {checkedDateLabel}
          </span>
          {submittedDateLabel && submittedDateLabel !== checkedDateLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">جمع: {submittedDateLabel}</span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`px-3 py-1 rounded-xl text-xs font-bold tabular-nums ${
              submission.status === 'approved'
                ? 'bg-[#E7F0ED] text-[#0F3D34]'
                : 'bg-[#FAF0F0] text-[#9A3434]'
            }`}
          >
            {submission.status === 'approved' ? 'منظور شدہ' : 'اصلاح درکار'} · دیے گئے نمبر: {submission.teacherScore}/10
          </span>
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="px-3 py-1 text-xs font-semibold border border-[#DED9CC] hover:border-[#0B3D2E] rounded-xl text-[#0B3D2E] bg-white cursor-pointer"
          >
            {editing ? 'بند کریں' : 'نمبر تبدیل کریں'}
          </button>
        </div>
      </div>

      {/* Question */}
      <div className="p-4 bg-[#F6F4EE] border border-[#DED9CC] rounded-xl space-y-1">
        <p className="text-xs font-semibold text-[#0F3D34]">مشقی سوال:</p>
        <p className="text-sm sm:text-base font-medium text-[#1A211F] leading-relaxed">
          {submission.questionText}
        </p>
      </div>

      {/* Student Answer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className={submission.hasPhoto ? 'lg:col-span-6 space-y-2' : 'lg:col-span-12 space-y-2'}>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#525E59]">
            {submission.submissionType === 'photo' ? (
              <Camera className="w-3.5 h-3.5 text-[#0F3D34]" />
            ) : (
              <FileText className="w-3.5 h-3.5 text-[#0F3D34]" />
            )}
            <span>
              {submission.submissionType === 'photo'
                ? 'رجسٹر کی تصویر کے ساتھ نوٹ:'
                : 'طالب علم کا جواب:'}
            </span>
          </div>

          {submission.typedAnswer ? (
            <div className="p-4 bg-white border border-[#DED9CC] rounded-xl font-arabic text-xl leading-[2] whitespace-pre-wrap text-[#1A211F]">
              {submission.typedAnswer}
            </div>
          ) : (
            <p className="text-xs text-[#525E59] italic">کوئی تحریری متن شامل نہیں۔</p>
          )}
        </div>

        {submission.hasPhoto && (
          <div className="lg:col-span-6 space-y-2">
            <div className="flex items-center justify-between text-xs text-[#525E59]">
              <span className="font-semibold">اپلوڈ شدہ رجسٹر تصویر</span>
              {photoUrl && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenLightbox(
                      photoUrl,
                      `${submission.studentName} — ${submission.chapterTitle} (سوال ${submission.questionIndex})`
                    )
                  }
                  className="inline-flex items-center gap-1 text-[#0F3D34] font-semibold hover:underline cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                  <span>بڑا کر کے دیکھیں</span>
                </button>
              )}
            </div>

            {photoUrl ? (
              <button
                type="button"
                onClick={() =>
                  onOpenLightbox(
                    photoUrl,
                    `${submission.studentName} — ${submission.chapterTitle} (سوال ${submission.questionIndex})`
                  )
                }
                className="w-full bg-[#F6F4EE] border border-[#DED9CC] hover:border-[#0F3D34] rounded-xl overflow-hidden p-2 flex justify-center cursor-zoom-in transition-colors"
              >
                <img
                  src={photoUrl}
                  alt={`رجسٹر تصویر از ${submission.studentName}`}
                  className="max-h-64 object-contain rounded"
                />
              </button>
            ) : (
              <button
                type="button"
                onClick={loadPhoto}
                disabled={loadingPhoto}
                className="w-full py-8 bg-[#F6F4EE] border border-[#DED9CC] rounded-xl flex flex-col items-center gap-2 text-xs text-[#525E59] cursor-pointer"
              >
                <Eye className="w-5 h-5" />
                <span>{loadingPhoto ? 'تصویر لوڈ ہو رہی ہے...' : 'تصویر دیکھنے کے لیے کلک کریں'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Saved Teacher Feedback */}
      {submission.teacherFeedback && !editing && (
        <div className="p-3.5 rounded-xl bg-[#E8F2EE]/70 border border-[#0B3D2E]/20 text-xs sm:text-sm text-[#0B3D2E]">
          <span className="font-bold">استاد کا تبصرہ: </span>
          <span>{submission.teacherFeedback}</span>
        </div>
      )}

      {msg && !editing && (
        <p className="text-xs text-[#0F3D34] font-semibold">{msg}</p>
      )}

      {/* Optional Re-grade Form */}
      {editing && (
        <div className="pt-4 border-t border-[#EFECE4] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex items-center gap-2 shrink-0">
              <label className="text-xs font-semibold text-[#1A211F]">نمبر (از 10):</label>
              <input
                type="range"
                min={0}
                max={10}
                value={score}
                onChange={(e) => setScore(Number(e.target.value))}
                className="w-28 accent-[#0F3D34]"
              />
              <span className="text-sm font-bold text-[#0F3D34] tabular-nums w-10">
                {score}/10
              </span>
            </div>

            <input
              type="text"
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              maxLength={1500}
              placeholder="استاد کا رہنما تبصرہ یا اصلاحی نوٹ تحریر کریں..."
              className="flex-1 px-3.5 py-2 text-sm border border-[#DED9CC] rounded-lg bg-[#F6F4EE] focus:bg-white focus:outline-none focus:border-[#0F3D34]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#525E59]">
              منظوری یا اصلاح پر صرف نمبرز اور تبصرہ محفوظ ہوں گے۔
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleUpdateGrade('needs_revision')}
                disabled={saving}
                className="px-4 py-2 text-xs font-semibold text-[#9A3434] bg-[#FAF0F0] hover:bg-[#f4dfdf] border border-[#9A3434]/20 rounded-lg transition-colors cursor-pointer"
              >
                اصلاح کے لیے واپس
              </button>
              <button
                type="button"
                onClick={() => handleUpdateGrade('approved')}
                disabled={saving}
                className="px-5 py-2 text-xs font-semibold text-white bg-[#0F3D34] hover:bg-[#175246] rounded-lg transition-colors cursor-pointer"
              >
                {saving ? 'محفوظ ہو رہا ہے...' : 'نمبر محفوظ کریں'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CertificateRequestCard({
  request,
  studentPhotoUrl,
  teacherUid,
  onOpenLightbox,
  onUpdated,
}: {
  request: CertificateRequest;
  studentPhotoUrl?: string;
  teacherUid: string;
  onOpenLightbox: (url: string, caption: string) => void;
  onUpdated: (next: CertificateRequest) => void;
}) {
  const defaultSerial =
    request.serialNumber ||
    `MS-${new Date().getFullYear()}-${String(
      Math.abs(request.studentId.split('').reduce((a, c) => a + c.charCodeAt(0), 1000)) % 9000 + 1000
    )}`;

  const [serialNumber, setSerialNumber] = useState(defaultSerial);
  const [grade, setGrade] = useState(
    request.grade ||
      (request.avgQuizScore >= 90
        ? 'A+ (With Distinction)'
        : request.avgQuizScore >= 80
          ? 'A (Merit)'
          : request.avgQuizScore >= 70
            ? 'B+ (Very Good)'
            : 'Pass')
  );
  const [note, setNote] = useState(request.teacherNote || '');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleDecision = async (decision: 'approved' | 'rejected') => {
    setSaving(true);
    setStatusMsg(null);
    try {
      const updated = await reviewCertificateRequest({
        request,
        teacherUid,
        decision,
        serialNumber,
        grade,
        teacherNote: note,
      });
      onUpdated(updated);
      setStatusMsg(
        decision === 'approved'
          ? 'سند منظور ہو کر طالب علم کے انباکس میں بھیج دی گئی ہے۔'
          : 'درخواست نوٹ کے ساتھ واپس بھیج دی گئی۔'
      );
    } catch {
      setStatusMsg('کارروائی مکمل نہیں ہو سکی، دوبارہ کوشش کریں۔');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white border border-[#DED9CC] rounded-2xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE4] pb-3">
        <div className="flex items-center gap-3 min-w-0">
          <StudentAvatar
            name={request.studentName}
            photoUrl={studentPhotoUrl}
            size="md"
            onZoom={onOpenLightbox}
          />
          <div className="min-w-0">
            <p className="text-lg font-bold text-[#1A211F] font-ui">{request.studentName}</p>
            <p className="text-xs text-[#525E59] font-ui">
              {request.username ? `@${request.username} · ` : ''}
              {request.email}
            </p>
          </div>
        </div>
        <span
          className={`text-xs font-semibold px-3 py-1 rounded-md ${
            request.status === 'approved'
              ? 'bg-[#E7F0ED] text-[#0F3D34]'
              : request.status === 'rejected'
                ? 'bg-[#FAF0F0] text-[#9A3434]'
                : 'bg-[#F7F1E3] text-[#7a5a1d]'
          }`}
        >
          {request.status === 'approved'
            ? `جاری شدہ (${request.serialNumber})`
            : request.status === 'rejected'
              ? 'واپس بھیجی گئی'
              : 'منظوری کی منتظر'}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-[#F6F4EE] border border-[#DED9CC] rounded-xl p-4 tabular-nums">
        <div>مکمل ابواب: <strong className="text-[#0F3D34]">{request.chaptersCompleted}/12</strong></div>
        <div>اوسط اسکور: <strong className="text-[#0F3D34]">{request.avgQuizScore}%</strong></div>
        <div>منظور مشقیں: <strong className="text-[#0F3D34]">{request.approvedWritten}</strong></div>
        <div>انوارِ علم: <strong className="text-[#A67C2E]">{request.knowledgeLights}</strong></div>
      </div>

      <div dir="ltr" className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-ui">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-[#1A211F]">Serial Number</label>
          <input
            type="text"
            value={serialNumber}
            onChange={(e) => setSerialNumber(e.target.value)}
            maxLength={40}
            className="w-full px-3 py-2 text-xs font-mono border border-[#DED9CC] rounded-lg bg-[#F6F4EE] focus:bg-white focus:outline-none focus:border-[#0F3D34]"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-[#1A211F]">Award Grade</label>
          <select
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-[#DED9CC] rounded-lg bg-[#F6F4EE] focus:bg-white focus:outline-none focus:border-[#0F3D34]"
          >
            <option value="A+ (With Distinction)">A+ (With Distinction)</option>
            <option value="A (Merit)">A (Merit)</option>
            <option value="B+ (Very Good)">B+ (Very Good)</option>
            <option value="B (Good)">B (Good)</option>
            <option value="Pass">Pass</option>
          </select>
        </div>
      </div>

      <input
        type="text"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Optional examiner note (English or Urdu)..."
        maxLength={1000}
        className="w-full px-3.5 py-2 text-xs sm:text-sm border border-[#DED9CC] rounded-lg bg-[#F6F4EE] focus:bg-white focus:outline-none focus:border-[#0F3D34]"
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-[#0F3D34] font-medium">{statusMsg || ''}</span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleDecision('rejected')}
            disabled={saving}
            className="px-4 py-2 text-xs font-semibold text-[#9A3434] bg-[#FAF0F0] hover:bg-[#f4dfdf] border border-[#9A3434]/20 rounded-lg cursor-pointer"
          >
            واپس بھیجیں
          </button>
          <button
            onClick={() => handleDecision('approved')}
            disabled={saving}
            className="px-5 py-2 text-xs font-semibold text-white bg-[#0F3D34] hover:bg-[#175246] rounded-lg cursor-pointer"
          >
            {saving ? 'جاری ہو رہی ہے...' : 'منظور کریں اور انباکس میں سند بھیجیں'}
          </button>
        </div>
      </div>
    </div>
  );
}
