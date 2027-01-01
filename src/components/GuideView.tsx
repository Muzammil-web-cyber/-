import { ArrowLeft, Download } from 'lucide-react';
import { ALL_CHAPTERS } from '../data/curriculum';
import { QAWANIN_PDF_NAME, QAWANIN_PDF_URL } from '../data/sarfiQawanin';
import type { AppLanguage, UIStrings } from '../lib/i18n';
import type { AppView, StageId } from '../types/sarf';

interface GuideViewProps {
  t: UIStrings;
  lang?: AppLanguage;
  onNavigate: (view: AppView) => void;
  onOpenStage: (stageId: StageId) => void;
  onOpenChapter?: (chapterId: string) => void;
}

export function GuideView({
  t,
  lang = 'ur',
  onNavigate,
  onOpenStage,
  onOpenChapter,
}: GuideViewProps) {
  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 py-5 sm:py-8 pb-16 space-y-6 page-enter">
      <div className="maktab-hero p-5 sm:p-7 space-y-3">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2 rounded-2xl border border-[#F2D58C]/20"
        />
        <div className="relative z-10 space-y-2.5">
          <h1 className="font-editorial text-[20px] sm:text-[26px] font-bold text-[#FFF7DC] py-0">
            {lang === 'ur'
              ? 'استعمال کا طریقہ اور مکتبِ صرف کا تعارف'
              : 'How to Use Maktab-e-Sarf'}
          </h1>
          <p className="text-xs sm:text-sm text-[#E2F0EC] leading-[2.05]">
            {lang === 'ur'
              ? 'السلام علیکم ورحمۃ اللہ وبرکاتہ! یہ ویب سائٹ ان طلباء اور طالبات کے لیے بنائی گئی ہے جو علم الصرف کو بالکل ابتدا سے 5 ترتیب وار درجات میں، سلیقے اور اطمینان کے ساتھ سیکھنا چاہتے ہیں۔ ہر سبق کا ایک جیسا انداز ہے: آسان اردو تعریف، عربی مثالیں، آواز، جدول، مشق اور آخر میں امتحان۔'
              : 'Welcome to Maktab-e-Sarf. This platform guides beginners step by step through 5 sequential levels of classical Arabic Morphology with Urdu explanations, Arabic examples, audio, tables, practice drills, and exams.'}
          </p>
        </div>
      </div>

      {/* Beginner 3-Step Quick Start Card */}
      <section className="maktab-card-gold p-4 sm:p-6 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-[11px] sm:text-xs font-bold text-[#8A651E] dark:text-[#E5BC5E]">
              {lang === 'ur' ? 'نئے طالب علم کے لیے رہنمائی' : 'New Student Quick Start'}
            </p>
            <h2 className="font-editorial text-[17px] sm:text-[21px] font-bold text-[#0B3D2E] dark:text-[#F2D58C] py-0">
              {lang === 'ur' ? 'یہاں سے شروع کریں — پہلا سبق' : 'Start Here — Lesson 1'}
            </h2>
          </div>

          <button
            type="button"
            onClick={() =>
              onOpenChapter
                ? onOpenChapter(ALL_CHAPTERS[0].id)
                : onOpenStage('foundation')
            }
            className="touch-btn maktab-btn-primary px-5 py-2 text-xs sm:text-sm shrink-0 cursor-pointer"
          >
            <span>{lang === 'ur' ? 'پہلا سبق کھولیں' : 'Open Lesson 1'}</span>
            <ArrowLeft className="w-4 h-4 shrink-0" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {[
            {
              num: '1',
              title: lang === 'ur' ? 'سبق پڑھیں' : 'Read Lesson 1',
              desc:
                lang === 'ur'
                  ? 'آسان اردو میں بنیادی تعارف اور مثالیں دیکھیں۔'
                  : 'Learn the core concept in simple steps.',
            },
            {
              num: '2',
              title: lang === 'ur' ? 'آواز کے ساتھ سنیں' : 'Listen to Audio',
              desc:
                lang === 'ur'
                  ? 'قاعدہ اور عربی مثال کی درست آواز سنیں۔'
                  : 'Hear the rule and Arabic examples aloud.',
            },
            {
              num: '3',
              title: lang === 'ur' ? 'مختصر مشق کریں' : 'Take Short Quiz',
              desc:
                lang === 'ur'
                  ? 'غلط سوال خود بخود غلطیوں کی بیاض میں جمع ہوگا۔'
                  : 'Missed questions save to your Mistake Notebook.',
            },
          ].map((step) => (
            <div
              key={step.num}
              className="flex items-start gap-2.5 maktab-inset p-3"
            >
              <span className="w-6 h-6 rounded-full bg-[#E8F2EE] dark:bg-[#193B33] text-[#0B3D2E] dark:text-[#F2D58C] border border-[#C9A227]/40 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                {step.num}
              </span>
              <div className="space-y-0.5 min-w-0">
                <p className="text-xs sm:text-sm font-bold text-[#16221E] dark:text-[#F0ECE1] leading-[1.8]">
                  {step.title}
                </p>
                <p className="text-[11px] sm:text-xs text-[#52615B] dark:text-[#A9B8B2] leading-[1.85]">
                  {step.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-editorial text-[19px] sm:text-[23px] font-bold text-[#0B3D2E] dark:text-[#F2D58C] py-0">
          یہاں پڑھائی کیسے کریں؟ (مرحلہ وار رہنمائی)
        </h2>

        <div className="space-y-3.5">
          <div className="maktab-card p-4 sm:p-5 space-y-1.5">
            <h3 className="font-editorial text-[17px] sm:text-[20px] font-bold text-[#0B3D2E] dark:text-[#F0ECE1] py-0">
              1. اکاؤنٹ بنائیں اور پروفائل مکمل کریں
            </h3>
            <p className="text-xs sm:text-sm text-[#52615B] dark:text-[#B5C4BE] leading-[2.05]">
              پہلی بار کھولنے پر یوزر نیم، ای میل اور مضبوط پاسورڈ کے ساتھ اپنا اکاؤنٹ بنا لیں۔
              پروفائل کے صفحے سے آپ اپنا نام، تصویر یا پاسورڈ کبھی بھی تبدیل کر سکتے ہیں۔
            </p>
          </div>

          <div className="maktab-card p-4 sm:p-5 space-y-1.5">
            <h3 className="font-editorial text-[17px] sm:text-[20px] font-bold text-[#0B3D2E] dark:text-[#F0ECE1] py-0">
              2. 5 تدریسی درجات اور 90% امتحان پر اگلا درجہ
            </h3>
            <p className="text-xs sm:text-sm text-[#52615B] dark:text-[#B5C4BE] leading-[2.05]">
              درجہ 1 (بنیاد)، درجہ 2 (بنیادی افعال و مشتقات)، درجہ 3 (ابوابِ ثلاثی و رباعی)، درجہ 4
              (صرفی قوانین) اور درجہ 5 (تعلیلات و غیرِ صحیح)۔ ہر درجے کے آغاز میں مختصر اعادہ موجود
              ہے۔ اگلا درجہ تب کھلتا ہے جب پچھلے درجے کا امتحان <strong>90٪</strong> نمبروں سے پاس
              ہو۔
            </p>
          </div>

          <div className="maktab-card p-4 sm:p-5 space-y-2.5">
            <h3 className="font-editorial text-[17px] sm:text-[20px] font-bold text-[#0B3D2E] dark:text-[#F2D58C] py-0">
              3۔ صرفی قوانین اور نصابی کتابچہ
            </h3>
            <p className="text-xs sm:text-sm text-[#52615B] dark:text-[#B5C4BE] leading-[2.05]">
              درجہ 4 کا پورا مواد 8 ابواب میں ترتیب سے شامل کیا گیا ہے۔ ہر قاعدے کے ساتھ مثال، حکم
              (واجب یا جائز)، مشق اور امتحان موجود ہے۔ ایک باب مکمل ہونے پر اگلا باب کھل جاتا ہے۔
            </p>
            <a
              href={QAWANIN_PDF_URL}
              download={QAWANIN_PDF_NAME}
              className="touch-btn maktab-btn-primary px-4 py-2 text-xs sm:text-sm"
            >
              <Download className="w-4 h-4 text-[#F5D77A] shrink-0" />
              <span>صرفی قوانین PDF ڈاؤنلوڈ کریں</span>
            </a>
          </div>

          <div className="maktab-card p-4 sm:p-5 space-y-1.5">
            <h3 className="font-editorial text-[17px] sm:text-[20px] font-bold text-[#0B3D2E] dark:text-[#F0ECE1] py-0">
              4. 45 منٹ کا امتحان (5 معروضی + 15 مشقی)
            </h3>
            <p className="text-xs sm:text-sm text-[#52615B] dark:text-[#B5C4BE] leading-[2.05]">
              ہر سبق کا امتحان کل 20 سوالات پر مشتمل ہے: 5 معروضی اور 15 مشقی سوالات۔ ایک بار
              معروضی جواب منتخب ہو جائے تو دوبارہ تبدیل نہیں کیا جا سکتا۔ مشقی سوالات ٹائپ کر کے یا
              رجسٹر کی تصویر کے ساتھ بھیج سکتے ہیں۔
            </p>
          </div>

          <div className="maktab-card p-4 sm:p-5 space-y-1.5">
            <h3 className="font-editorial text-[17px] sm:text-[20px] font-bold text-[#0B3D2E] dark:text-[#F0ECE1] py-0">
              5. استاد کے تبصرے، انباکس اور سرکاری سند
            </h3>
            <p className="text-xs sm:text-sm text-[#52615B] dark:text-[#B5C4BE] leading-[2.05]">
              استاد کی جانچ اور تبصرے اوپر گھنٹی کے نشان (انباکس) میں نظر آتے ہیں۔ تمام 5 درجات مکمل
              ہونے کے بعد آپ سند کی درخواست جمع کروا سکتے ہیں اور استاد کی منظوری کے بعد اپنی سند
              پرنٹ یا محفوظ کر سکتے ہیں۔
            </p>
          </div>

          <div className="maktab-card p-4 sm:p-5 space-y-1.5">
            <h3 className="font-editorial text-[17px] sm:text-[20px] font-bold text-[#0B3D2E] dark:text-[#A9DFCE] py-0">
              6. کتبِ صرف اور تمام 22 ابواب کی صیغہ پہچان مشق
            </h3>
            <p className="text-xs sm:text-sm text-[#52615B] dark:text-[#B5C4BE] leading-[2.05]">
              گردان و اجراء میں تمام 22 ابواب (6 ثلاثی مجرد، 12 مزید فیہ، 1 رباعی مجرد، 3 رباعی مزید
              فیہ) کی گردانیں اور 6 سطری صیغہ پہچان کے امتحانات موجود ہیں۔ 90٪ نمبر لے کر اگلی گردان
              کھولیں۔
            </p>
          </div>

          <div className="maktab-card-gold p-4 sm:p-5 space-y-2.5">
            <h3 className="font-editorial text-[17px] sm:text-[20px] font-bold text-[#8A651E] dark:text-[#F2D58C] py-0">
              7۔ آج کے سوالات، کوائن اور ہفتہ وار نمایاں طالب علم
            </h3>
            <p className="text-xs sm:text-sm text-[#16221E] dark:text-[#E5E2D8] leading-[2.05]">
              روزانہ کی صحیح حدیث پڑھنے یا بند کرنے کے بعد <strong>آج کے سوالات</strong> کا پاپ اپ خودکار سامنے آتا ہے۔ ہر روز <strong>5 نئے سوالات</strong> آتے ہیں:
              ہر درست جواب پر <strong>+5 کوائن</strong> ملتے ہیں اور غلط جواب پر <strong>-1 کوائن</strong> کٹ جاتا ہے۔ ایک دن میں ایک طالب علم ایک بار ہی آج کے سوالات مکمل کر سکتا ہے تاکہ مقابلہ منصفانہ رہے۔ ہر ہفتے انہی جمع شدہ کوائن کی بنیاد پر ڈیویلپر کی جانب سے <strong>نمایاں طالب علم (پہلی پوزیشن)</strong> کا اعلان کیا جاتا ہے جو ہفتہ اور اتوار کے دن ڈسپلے پر نمایاں رہتا ہے۔
            </p>
            <button
              type="button"
              onClick={() => onNavigate('dailyQuestions')}
              className="touch-btn maktab-btn-gold px-4 py-2 text-xs sm:text-sm cursor-pointer"
            >
              <span>آج کے سوالات کھولیں</span>
              <ArrowLeft className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </section>

      <div className="bg-[#E8F2EE]/80 dark:bg-[#132924] border border-[#C9A227]/40 dark:border-[#2A4C43] rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="font-arabic text-[22px] sm:text-[26px] text-[#0B3D2E] dark:text-[#F2D58C]">
            {t.faithDuaArabic}
          </p>
          <p className="text-xs sm:text-sm text-[#52615B] dark:text-[#B5C4BE]">{t.faithDuaMeaning}</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => onOpenStage('foundation')}
            className="touch-btn maktab-btn-primary px-5 py-2 text-xs sm:text-sm cursor-pointer"
          >
            <span>{t.homeStartBtn}</span>
            <ArrowLeft className="w-4 h-4 shrink-0" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('books')}
            className="touch-btn maktab-btn-secondary px-4 py-2 text-xs sm:text-sm cursor-pointer"
          >
            {t.navBooks}
          </button>
        </div>
      </div>
    </div>
  );
}
