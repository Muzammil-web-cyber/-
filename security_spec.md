# Security Specification — Maktab-e-Sarf (علم الصرف)

## 1. Data Invariants
1. **Owner & Teacher Isolation**: A student's `users/{userId}` document (which stores `email` PII) can only be read by that student or an authorized teacher (`isTeacher()`).
2. **No Self-Assigned Teacher Role**: Only the verified bootstrapped admin (`hussainmuzamml5@gmail.com` with `email_verified == true`) can write to `teachers/{teacherId}` or assign `role: 'teacher'` on profile creation.
3. **Leaderboard PII Separation**: `leaderboard/{userId}` contains only `displayName`, `rankTitle`, `knowledgeLights`, `sealsCount`, `chaptersCompleted`, and `updatedAt` — never `email`, `phone`, or private credentials.
4. **Photo Integrity**: Every `submissionPhotos/{submissionId}` document must correspond to an existing or atomically created `writtenSubmissions/{submissionId}` owned by the same `studentId`. Photos are never readable by other students.
5. **Grading Integrity**: Only `isTeacher()` can update `status`, `teacherScore`, `teacherFeedback`, `reviewedBy`, or `lightsAwarded` on `writtenSubmissions`. Students can only create with `status: 'pending'`, `teacherScore: 0`, `lightsAwarded: 0`, or resubmit a `needs_revision` entry back to `pending`.
6. **Temporal Integrity**: All `createdAt`, `updatedAt`, and `completedAt` fields must equal `request.time`.
7. **Immutable Identity**: `uid`, `studentId`, `userId`, `id`, and `createdAt` can never change on update.
8. **Web Push Subscription Isolation**: `pushSubscriptions/{userId}` endpoints and encryption keys (`p256dh`, `auth`) are strictly accessible by the owning student (`isOwner(userId)`) only, with client `list` denied (`allow list: if false`).

## 2. The Dirty Dozen Adversarial Payloads (All MUST Return `PERMISSION_DENIED`)
1. **Identity Spoofing on Submission**: Student A submits `writtenSubmissions/sub1` with `studentId: "studentB"`.
2. **Self-Role Escalation**: Student A registers `users/studentA` with `role: "teacher"`.
3. **Email Spoofing Admin Bypass**: Attacker with `email: "hussainmuzamml5@gmail.com"` and `email_verified: false` tries to list all `writtenSubmissions`.
4. **Shadow Field Injection**: Student A creates `writtenSubmissions/sub2` with extra key `"isVerified": true`.
5. **Student Self-Grading**: Student A updates `writtenSubmissions/sub1` to set `status: "approved"`, `teacherScore: 10`.
6. **PII Leak Attempt**: Student B attempts `get` on `users/studentA` (containing email).
7. **Orphaned Photo Upload**: Student A creates `submissionPhotos/fakeId` without matching `writtenSubmissions/fakeId`.
8. **Cross-Student Photo Read**: Student B reads `submissionPhotos/sub1` owned by Student A.
9. **ID Poisoning Attack**: Attacker creates `bookmarks/<150-char string with spaces/symbols>`.
10. **Blanket List Scraping**: Student B runs un-scoped `list` on `writtenSubmissions` without `where('studentId', '==', uid)`.
11. **Oversized Payload Attack**: Student A submits `typedAnswer` with 50,000 characters or `dataUrl` exceeding 450,000 characters.
12. **Client Timestamp Forgery**: Student A creates `objectiveAttempts/att1` with a past client-forged `completedAt` instead of `serverTimestamp()`.
