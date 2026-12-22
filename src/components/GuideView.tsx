import { ArrowLeft, Download } from 'lucide-react';
import { QAWANIN_PDF_NAME, QAWANIN_PDF_URL } from '../data/sarfiQawanin';
import type { UIStrings } from '../lib/i18n';
import type { AppView, StageId } from '../types/sarf';

interface GuideViewProps {
  t: UIStrings;
  onNavigate: (view: AppView) => void;
  onOpenStage: (stageId: StageId) => void;
}

export function GuideView({ t, onNavigate, onOpenStage }: GuideViewProps) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 pb-20 space-y-10 page-enter">
      <div className="bg-gradient-to-l from-[#145259] via-[#1B666E] to-[#0E3D42] text-white rounded-2xl p-7 sm:p-9 shadow-sm space-y-4">
        <h1 className="font-editorial text-[26px] sm:text-[30px] font-bold text-white">
          مکتبِ صرف کا تعارف اور استعمال کا مکمل طریقہ
        </h1>
        <p className="text-[#E2F3F4] leading-[2.2]">
          السلام علیکم ورحمۃ اللہ وبرکاتہ! یہ ویب سائٹ ان طلباء اور طالبات کے لیے بنائی گئی ہے جو
          علم الصرف کو بالکل ابتدا سے 5 ترتیب وار درجات میں، سلیقے اور اطمینان کے ساتھ سیکھنا چاہتے
          ہیں۔ ہر سبق کا ایک جیسا انداز ہے: آسان اردو تعریف، عربی مثالیں، جدول، مشق اور آخر میں
          امتحان۔
        </p>
      </div>

      <section className="space-y-5">
        <h2 className="font-editorial text-[26px] font-bold text-[#145259]">
          یہاں پڑھائی کیسے کریں؟ (مرحلہ وار رہنمائی)
        </h2>

        <div className="space-y-4">
          <div className="bg-white border border-[#DED9CC] rounded-2xl p-6 space-y-2">
            <h3 className="font-editorial text-[24px] font-bold text-[#1A211F]">
              1. اکاؤنٹ بنائیں اور پروفائل مکمل کریں
            </h3>
            <p className="text-[#525E59] leading-[2.2]">
              پہلی بار کھولنے پر یوزر نیم، ای میل اور مضبوط پاسورڈ کے ساتھ اپنا اکاؤنٹ بنا لیں۔
              پروفائل کے صفحے سے آپ اپنا نام، تصویر یا پاسورڈ کبھی بھی تبدیل کر سکتے ہیں۔
            </p>
          </div>

          <div className="bg-white border border-[#DED9CC] rounded-2xl p-6 space-y-2">
            <h3 className="font-editorial text-[24px] font-bold text-[#1A211F]">
              2. 5 تدریسی درجات اور 90% امتحان پر اگلا درجہ
            </h3>
            <p className="text-[#525E59] leading-[2.2]">
              درجہ ۱ (بنیاد)، درجہ ۲ (بنیادی افعال و مشتقات)، درجہ ۳ (ابوابِ ثلاثی و رباعی)، درجہ ۴
              (صرفی قوانین) اور درجہ ۵ (تعلیلات و غیرِ صحیح)۔ ہر درجے کے آغاز میں مختصر اعادہ موجود
              ہے۔ اگلا درجہ تب کھلتا ہے جب پچھلے درجے کا امتحان <strong>۹۰٪</strong> نمبروں سے پاس
              ہو۔
            </p>
          </div>

          <div className="bg-white border border-[#DED9CC] rounded-2xl p-6 space-y-3">
            <h3 className="font-editorial text-[24px] font-bold text-[#5B2333]">
              ۳۔ صرفی قوانین اور نصابی کتابچہ
            </h3>
            <p className="text-[#525E59] leading-[2.2]">
              درجہ ۴ کا پورا مواد ۸ ابواب میں ترتیب سے شامل کیا گیا ہے۔ ہر قاعدے کے ساتھ مثال، حکم
              (واجب یا جائز)، مشق اور امتحان موجود ہے۔ ایک باب مکمل ہونے پر اگلا باب کھل جاتا ہے۔
            </p>
            <a
              href={QAWANIN_PDF_URL}
              download={QAWANIN_PDF_NAME}
              className="touch-btn inline-flex items-center gap-2 px-5 py-2.5 bg-[#5B2333] hover:bg-[#712D41] text-white text-sm font-bold rounded-xl"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>صرفی قوانین PDF ڈاؤنلوڈ کریں</span>
            </a>
          </div>

          <div className="bg-white border border-[#DED9CC] rounded-2xl p-6 space-y-2">
            <h3 className="font-editorial text-[24px] font-bold text-[#1A211F]">
              4. 45 منٹ کا امتحان (5 معروضی + 15 مشقی)
            </h3>
            <p className="text-[#525E59] leading-[2.2]">
              ہر سبق کا امتحان کل 20 سوالات پر مشتمل ہے: 5 معروضی اور 15 مشقی سوالات۔ ایک بار
              معروضی جواب منتخب ہو جائے تو دوبارہ تبدیل نہیں کیا جا سکتا۔ مشقی سوالات ٹائپ کر کے یا
              رجسٹر کی تصویر کے ساتھ بھیج سکتے ہیں۔
            </p>
          </div>

          <div className="bg-white border border-[#DED9CC] rounded-2xl p-6 space-y-2">
            <h3 className="font-editorial text-[24px] font-bold text-[#1A211F]">
              5. استاد کے تبصرے، انباکس اور سرکاری سند
            </h3>
            <p className="text-[#525E59] leading-[2.2]">
              استاد کی جانچ اور تبصرے اوپر گھنٹی کے نشان (انباکس) میں نظر آتے ہیں۔ تمام ۵ درجات مکمل
              ہونے کے بعد آپ سند کی درخواست جمع کروا سکتے ہیں اور استاد کی منظوری کے بعد اپنی سند
              پرنٹ یا محفوظ کر سکتے ہیں۔
            </p>
          </div>

          <div className="bg-white border border-[#CFE3E4] rounded-2xl p-6 space-y-2">
            <h3 className="font-editorial text-[24px] font-bold text-[#123337]">
              6. کتبِ صرف اور تمام 22 ابواب کی صیغہ پہچان مشق
            </h3>
            <p className="text-[#4A6164] leading-[2.2]">
              گردان و اجراء میں تمام ۲۲ ابواب (۶ ثلاثی مجرد، ۱۲ مزید فیہ، ۱ رباعی مجرد، ۳ رباعی مزید
              فیہ) کی گردانیں اور ۶ سطری صیغہ پہچان کے امتحانات موجود ہیں۔ ۹۰٪ نمبر لے کر اگلی گردان
              کھولیں۔
            </p>
          </div>
        </div>
      </section>

      <div className="bg-[#E7F0ED]/70 border border-[#0F3D34]/20 rounded-2xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-5">
        <div className="space-y-1">
          <p className="font-arabic text-[24px] sm:text-[28px] text-[#0F3D34]">
            {t.faithDuaArabic}
          </p>
          <p className="text-sm text-[#525E59]">{t.faithDuaMeaning}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onOpenStage('foundation')}
            className="touch-btn px-6 py-3 bg-[#0F3D34] hover:bg-[#175246] text-white text-sm font-bold rounded-xl cursor-pointer inline-flex items-center gap-2"
          >
            <span>{t.homeStartBtn}</span>
            <ArrowLeft className="w-4 h-4 shrink-0" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('books')}
            className="touch-btn px-5 py-3 bg-white border border-[#DED9CC] hover:border-[#0F3D34] text-[#0F3D34] text-sm font-bold rounded-xl cursor-pointer"
          >
            {t.navBooks}
          </button>
        </div>
      </div>
    </div>
  );
}
