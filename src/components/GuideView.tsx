import { ArrowLeft, ArrowRight, BookOpen, Award, CheckCircle2, Lock, PenTool, Bell } from 'lucide-react';
import type { AppLanguage, UIStrings } from '../lib/i18n';
import type { AppView, StageId } from '../types/sarf';

interface GuideViewProps {
  language: AppLanguage;
  t: UIStrings;
  onNavigate: (view: AppView) => void;
  onOpenStage: (stageId: StageId) => void;
}

export function GuideView({ language, t, onNavigate, onOpenStage }: GuideViewProps) {
  const ArrowIcon = t.dir === 'rtl' ? ArrowLeft : ArrowRight;

  if (language === 'en') {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 pb-20 space-y-10 page-enter">
        <div className="bg-gradient-to-l from-[#145259] via-[#1B666E] to-[#0E3D42] text-white rounded-2xl p-7 sm:p-9 shadow-sm space-y-3">
          <h1 className="font-editorial text-4xl font-bold text-white">
            About Maktab-e-Sarf & How It Works
          </h1>
          <p className="text-base text-[#E2F3F4] leading-[2]">
            Assalamu Alaikum. This site was built for students who want to learn Arabic morphology (Ilm-us-Sarf) calmly from the beginning—without confusion, cluttered jargon, or rushing through rules.
          </p>
        </div>

        <section className="space-y-4">
          <h2 className="font-editorial text-2xl font-bold text-[#0F3D34]">How to Study Here Step by Step</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { icon: BookOpen, title: '1. Create Your Account & Start Level 1', body: 'Sign up using your username, email, password, and CAPTCHA. Verify your email from your inbox, then start from the first open level.' },
              { icon: Lock, title: '2. Unlock Next Levels by Passing Exams (80%)', body: 'Each next level stays LOCK 🔒 until you pass all lessons of the previous level (minimum 80% = 4/5 in each objective exam). Once passed, the next level becomes Unlock automatically.' },
              { icon: PenTool, title: '3. One 45-Minute Exam (5 Objective + 15 Written)', body: 'Each lesson includes a single 20-question timed exam: 5 objective MCQs and 15 practical written/photo questions solved within 45 minutes.' },
              { icon: Bell, title: '4. Receive Teacher Comments in Your Inbox', body: 'Your teacher checks submitted work and leaves scores and remarks. You receive instant alerts under the Bell icon at the top of the screen.' },
              { icon: Award, title: '5. Official Certificate After Approval', body: 'Certificates cannot be downloaded directly. Once you complete your exams, submit a Certificate Request. After your teacher approves it, your official English board-style certificate arrives in your Inbox.' },
              { icon: CheckCircle2, title: '6. Daily Gardans & 90% Seegha Unlock', body: 'In the Conjugator, study the Muqaddima of Ilm-us-Sarf and all 22 classical Abwab (6+12+1+3). Type all 6 parsing lines for each of the 5 words and score 90%+ to unlock the next daily Gardan.' },
            ].map((item, i) => (
              <div key={i} className="bg-white border border-[#CFE3E4] rounded-2xl p-5 space-y-2 hover:border-[#145259] transition-colors">
                <item.icon className="w-5 h-5 text-[#145259]" />
                <h3 className="font-bold text-[#123337] text-sm">{item.title}</h3>
                <p className="text-sm text-[#4A6164] leading-[1.9]">{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="bg-[#E7F0ED]/70 border border-[#0F3D34]/20 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="font-arabic text-2xl text-[#0F3D34]">رَبِّ زِدْنِي عِلْمًا</p>
            <p className="text-xs text-[#525E59]">My Lord, increase me in knowledge.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button onClick={() => onOpenStage('foundation')} className="px-5 py-2.5 bg-[#0F3D34] text-white text-sm font-semibold rounded-xl cursor-pointer inline-flex items-center gap-2">
              <span>{t.homeStartBtn}</span>
              <ArrowIcon className="w-4 h-4" />
            </button>
            <button onClick={() => onNavigate('books')} className="px-5 py-2.5 bg-white border border-[#DED9CC] text-[#0F3D34] text-sm font-semibold rounded-xl cursor-pointer">
              {t.navBooks}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 pb-20 space-y-10 page-enter">
      {/* Human, warm introduction */}
      <div className="bg-gradient-to-l from-[#145259] via-[#1B666E] to-[#0E3D42] text-white rounded-2xl p-7 sm:p-9 shadow-sm space-y-4">
        <h1 className="font-editorial text-4xl sm:text-5xl font-bold text-white leading-snug">
          ℹ️ مکتبِ صرف کا تعارف اور استعمال کا مکمل طریقہ
        </h1>
        <p className="text-base sm:text-lg text-[#E2F3F4] leading-[2.2]">
          السلام علیکم ورحمۃ اللہ وبرکاتہ! یہ ویب سائٹ ان طلباء اور طالبات کے لیے بنائی گئی ہے جو
          علم الصرف کو بالکل ابتدا سے، سلیقے اور اطمینان کے ساتھ سیکھنا چاہتے ہیں۔ یہاں کوئی الجھن
          یا فضول چیزیں نہیں رکھی گئیں — مقصد صرف یہ ہے کہ آپ روزانہ تھوڑا سا سبق پڑھیں، مشق کریں،
          استاد سے اصلاح کروائیں اور واقعی عربی صیغوں پر مضبوط گرفت حاصل کریں۔
        </p>
      </div>

      {/* Step-by-step instructions */}
      <section className="space-y-5">
        <h2 className="font-editorial text-3xl font-bold text-[#145259]">
          یہاں پڑھائی کیسے کریں؟ (مرحلہ وار رہنمائی)
        </h2>

        <div className="space-y-4">
          <div className="bg-white border border-[#DED9CC] rounded-2xl p-6 space-y-2">
            <h3 className="font-editorial text-2xl font-bold text-[#1A211F]">
              ۱۔ اکاؤنٹ بنائیں اور ای میل تصدیق کریں
            </h3>
            <p className="text-sm sm:text-base text-[#525E59] leading-[2.1]">
              اوپر <strong>Sign In</strong> پر کلک کریں اور اگر پہلی بار آ رہے ہیں تو{' '}
              <strong>Sign Up</strong> منتخب کر کے یوزر نیم، ای میل، پاسورڈ اور کیپچا کے ساتھ اپنا
              اکاؤنٹ بنا لیں۔ آپ <strong>Profile</strong> میں جا کر کبھی بھی اپنا نام، تصویر یا
              پاسورڈ تبدیل کر سکتے ہیں۔ (سائن ان اور پروفائل کا حصہ انگریزی زبان میں رکھا گیا ہے تاکہ
              استعمال میں آسانی رہے۔)
            </p>
          </div>

          <div className="bg-white border border-[#DED9CC] rounded-2xl p-6 space-y-2">
            <h3 className="font-editorial text-2xl font-bold text-[#1A211F]">
              ۲۔ درجہ بہ درجہ پڑھیں (LOCK 🔒 اور Unlock کا نظام)
            </h3>
            <p className="text-sm sm:text-base text-[#525E59] leading-[2.1]">
              شروع میں پہلا درجہ <strong>Unlock</strong> ہوتا ہے جبکہ اگلے درجات{' '}
              <strong>LOCK 🔒</strong> رہتے ہیں۔ جب آپ پہلے درجے کے تمام اسباق کا معروضی امتحان
              (کم از کم ۴/۵ یعنی ۸۰٪ نمبر) پاس کر لیتے ہیں تو اگلا درجہ خود بخود <strong>Unlock</strong> ہو
              جاتا ہے۔ اس طرح آپ بنیادی باتیں پکی کیے بغیر آگے نہیں بڑھتے۔
            </p>
          </div>

          <div className="bg-white border border-[#DED9CC] rounded-2xl p-6 space-y-2">
            <h3 className="font-editorial text-2xl font-bold text-[#1A211F]">
              ۳۔ ایک وقت میں ۲۰ سوالی امتحان (۵ معروضی + ۱۵ مشقی · ۴۵ منٹ)
            </h3>
            <p className="text-sm sm:text-base text-[#525E59] leading-[2.1]">
              ہر سبق کا امتحان کل ۲۰ سوالات پر مشتمل ہے: ۵ معروضی اور ۱۵ مشقی/تحریری سوالات جنہیں ایک ہی
              وقت میں <strong>۴۵ منٹ</strong> کے اندر حل کرنا ہوتا ہے۔ مشقی سوالات ٹائپ کر کے یا رجسٹر کی
              صاف تصویر کے ساتھ <strong>«اپنا جواب جمع کروائیں»</strong> پر کلک کر کے بھیجے جا سکتے ہیں۔
            </p>
          </div>

          <div className="bg-white border border-[#DED9CC] rounded-2xl p-6 space-y-2">
            <h3 className="font-editorial text-2xl font-bold text-[#1A211F]">
              ۴۔ استاد کے تبصرے اور پیغامات دیکھیں
            </h3>
            <p className="text-sm sm:text-base text-[#525E59] leading-[2.1]">
              جب آپ کا جواب استاد کے پاس پہنچتا ہے اور وہ اسے چیک کر کے نمبر یا اصلاح کا مشورہ لکھتے
              ہیں تو اوپر <strong>🔔 گھنٹی کے نشان (Inbox)</strong> میں آپ کو فوراً نوٹیفیکیشن موصول ہو
              جاتا ہے۔
            </p>
          </div>

          <div className="bg-white border border-[#DED9CC] rounded-2xl p-6 space-y-2">
            <h3 className="font-editorial text-2xl font-bold text-[#1A211F]">
              ۵۔ اعزازی سند حاصل کرنے کا طریقہ
            </h3>
            <p className="text-sm sm:text-base text-[#525E59] leading-[2.1]">
              اعزازی سند براہِ راست ڈاؤنلوڈ نہیں ہوتی۔ پہلے آپ نصاب کے امتحانات مکمل کریں اور{' '}
              <strong>«سند»</strong> کے صفحے سے درخواست جمع کروائیں۔ استاد کی جانچ اور منظوری کے بعد
              آپ کی باقاعدہ امتحانی بورڈ کے معیار کی <strong>انگریزی سند (Official Certificate)</strong>{' '}
              آپ کے <strong>Inbox / سند کے صفحے</strong> میں پہنچ جائے گی جہاں سے آپ اسے پرنٹ یا PDF
              میں محفوظ کر سکیں گے۔
            </p>
          </div>

          <div className="bg-white border border-[#CFE3E4] rounded-2xl p-6 space-y-2">
            <h3 className="font-editorial text-2xl font-bold text-[#123337]">
              ۶۔ کتبِ صرف اور روزانہ گردان (۹۰٪ صیغہ پہچان امتحان)
            </h3>
            <p className="text-sm sm:text-base text-[#4A6164] leading-[2.1]">
              <strong>کتبِ صرف</strong> کے صفحے میں میزان الصرف، منشعب، صرف بھترال، تیسیر ابواب الصرف،
              تعلیلات خادمیہ اور علم الصیغہ کا تعارف موجود ہے۔ جبکہ <strong>گردانی آلے</strong> میں
              پہلے مقدمہ علم الصرف مع اجراء پڑھیں، پھر ۲۲ ابواب (۶ ثلاثی مجرد، ۱۲ مزید فیہ، ۱ رباعی مجرد،
              ۳ رباعی مزید فیہ) میں سے روزانہ ایک گردان یاد کریں اور آخر میں ۵ صیغوں کی ۶ سطری تحریری شناخت
              میں <strong>۹۰٪ نمبر</strong> لے کر اگلی گردان <strong>Unlock</strong> کریں۔
            </p>
          </div>
        </div>
      </section>

      {/* Bottom Dua + Quick Start */}
      <div className="bg-[#E7F0ED]/70 border border-[#0F3D34]/20 rounded-2xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-5">
        <div className="space-y-1">
          <p className="font-arabic text-2xl sm:text-3xl text-[#0F3D34]">
            {t.faithDuaArabic}
          </p>
          <p className="text-xs sm:text-sm text-[#525E59]">{t.faithDuaMeaning}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => onOpenStage('foundation')}
            className="px-6 py-3 bg-[#0F3D34] hover:bg-[#175246] text-white text-sm font-semibold rounded-xl cursor-pointer inline-flex items-center gap-2"
          >
            <span>{t.homeStartBtn}</span>
            <ArrowIcon className="w-4 h-4" />
          </button>
          <button
            onClick={() => onNavigate('books')}
            className="px-5 py-3 bg-white border border-[#DED9CC] hover:border-[#0F3D34] text-[#0F3D34] text-sm font-semibold rounded-xl cursor-pointer"
          >
            {t.navBooks}
          </button>
        </div>
      </div>
    </div>
  );
}
