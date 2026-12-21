import type { ObjectiveQuestion, SarfChapter, WrittenQuestion } from '../types/sarf';

export interface ChapterExam20 {
  objective5: ObjectiveQuestion[]; // 5 Objective MCQs
  written15: WrittenQuestion[];    // 15 Written/Practice questions
  totalCount: number;              // Always 20
  durationSeconds: number;         // 45 minutes = 2700 seconds
  objectivePassScore: number;      // 5 / 5 = 100% (90%+)
}

export const EXAM_DURATION_SECONDS = 45 * 60; // 45 minutes

export function buildChapterExam20(chapter: SarfChapter): ChapterExam20 {
  // First 5 objective MCQs stay as objective
  const objective5 = chapter.objectiveQuestions.slice(0, 5);

  // Written 1..5: original chapter written questions
  const baseWritten: WrittenQuestion[] = chapter.writtenQuestions.map((q, idx) => ({
    ...q,
    index: idx + 1,
  }));

  // Written 6..10: convert objective questions 6..10 into open-ended written practice
  const convertedWritten: WrittenQuestion[] = chapter.objectiveQuestions
    .slice(5, 10)
    .map((oq, idx) => ({
      id: `${chapter.id}_conv_${idx + 6}`,
      index: idx + 6,
      prompt: oq.question,
      arabicReference: oq.arabicPrompt,
      rubricHint: `اپنے الفاظ میں درست جواب اور دلیل تحریر کریں یا کاپی پر لکھ کر تصویر اپلوڈ کریں۔`,
      sampleAnswerPreview: `${oq.options[oq.correctIndex]} — ${oq.explanation}`,
    }));

  // Gather real examples from chapter sections for Written 11..15
  const poolExamples: { arabic: string; meaning: string; pattern?: string }[] = [];
  for (const sec of chapter.sections) {
    if (sec.examples) {
      for (const ex of sec.examples) {
        poolExamples.push(ex);
      }
    }
  }

  const practiceTemplates: {
    prompt: string;
    arabicReference?: string;
    rubricHint: string;
    sampleAnswerPreview: string;
  }[] = [
    {
      prompt: `مندرجہ ذیل مثال کا وزن، معنیٰ اور صرفی پہچان تحریر کریں:`,
      arabicReference: poolExamples[0]?.arabic || chapter.title,
      rubricHint: 'مادہ، وزن اور استعمال مختصر طور پر بیان کریں۔',
      sampleAnswerPreview: poolExamples[0]
        ? `${poolExamples[0].meaning}${poolExamples[0].pattern ? ` (${poolExamples[0].pattern})` : ''}`
        : chapter.summaryPoints[0] || '',
    },
    {
      prompt: `اس باب کے قاعدے کے مطابق مندرجہ ذیل مثال کی وضاحت کریں اور اس جیسی دو نئی مثالیں خود لکھیں:`,
      arabicReference: poolExamples[1]?.arabic || poolExamples[0]?.arabic,
      rubricHint: 'اصل قاعدے سے ربط اور دو درست مثالیں شامل ہوں۔',
      sampleAnswerPreview: poolExamples[1]
        ? `${poolExamples[1].meaning}${poolExamples[1].pattern ? ` (${poolExamples[1].pattern})` : ''}`
        : chapter.summaryPoints[1] || chapter.summaryPoints[0] || '',
    },
    {
      prompt: `«${chapter.title}» کے مرکزی خلاصے میں سے تین اہم نکات اپنے الفاظ میں لکھیں اور ہر ایک کے ساتھ ایک عربی مثال دیں۔`,
      arabicReference: poolExamples[2]?.arabic,
      rubricHint: 'کم از کم تین نکات مع عربی مثال تحریر کریں۔',
      sampleAnswerPreview: chapter.summaryPoints.slice(0, 3).join(' · '),
    },
    {
      prompt: `اس کلمے کا مادہ (حروفِ اصلیہ) نکالیں اور بتائیں کہ یہ کس صیغے یا قسم سے تعلق رکھتا ہے:`,
      arabicReference: poolExamples[3]?.arabic || poolExamples[1]?.arabic || poolExamples[0]?.arabic,
      rubricHint: 'تین یا چار حروفِ اصلیہ الگ الگ لکھیں اور قسم بیان کریں۔',
      sampleAnswerPreview: poolExamples[3]
        ? `${poolExamples[3].meaning}${poolExamples[3].pattern ? ` (${poolExamples[3].pattern})` : ''}`
        : chapter.subtitle,
    },
    {
      prompt: `آج کے سبق («${chapter.title}») پر مبنی ایک مختصر جدولی مشق یا گردان اپنے رجسٹر پر خوش خط لکھ کر اس کی صاف تصویر اپلوڈ کریں یا یہاں ٹائپ کریں۔`,
      arabicReference: poolExamples[4]?.arabic || poolExamples[2]?.arabic,
      rubricHint: 'صفحہ صاف، اعراب واضح اور ترتیب درست ہونی چاہیے۔',
      sampleAnswerPreview: poolExamples[4]
        ? `${poolExamples[4].meaning}${poolExamples[4].pattern ? ` (${poolExamples[4].pattern})` : ''}`
        : chapter.summaryPoints[chapter.summaryPoints.length - 1] || '',
    },
  ];

  const extraWritten: WrittenQuestion[] = practiceTemplates.map((tpl, idx) => ({
    id: `${chapter.id}_prac_${idx + 11}`,
    index: idx + 11,
    prompt: tpl.prompt,
    arabicReference: tpl.arabicReference,
    rubricHint: tpl.rubricHint,
    sampleAnswerPreview: tpl.sampleAnswerPreview,
  }));

  const written15 = [...baseWritten, ...convertedWritten, ...extraWritten];

  return {
    objective5,
    written15,
    totalCount: objective5.length + written15.length,
    durationSeconds: EXAM_DURATION_SECONDS,
    objectivePassScore: 5, // 90% required (5/5)
  };
}
