export type AppLanguage = 'ur';

export interface UIStrings {
  dir: 'rtl';
  brand: string;
  navGuide: string;
  navStages: string;
  navBooks: string;
  navConjugator: string;
  navStandings: string;
  navCertificate: string;
  navTeacher: string;
  signIn: string;
  signUp: string;
  signOut: string;
  homeTitle: string;
  homeDesc: string;
  homeStartBtn: string;
  homeBooksBtn: string;
  homeGuideBtn: string;
  homeStagesHeading: string;
  homeStagesSub: string;
  viewAllChapters: string;
  openPage: string;
  submitAnswer: string;
  submitting: string;
  welcomeTitle: string;
  welcomeNote: string;
  welcomeContinue: string;
  duroodLine1: string;
  duroodLine2: string;
  notificationsTitle: string;
  notificationsEmpty: string;
  markAllRead: string;
  booksTitle: string;
  booksSub: string;
  booksSearchPlaceholder: string;
  readOverview: string;
  close: string;
  searchOnlineNote: string;
  teacherScoreLabel: string;
  approvedLabel: string;
  revisionLabel: string;
  pendingLabel: string;
  stageWord: string;
  chapterWord: string;
  backHome: string;
  profileBtn: string;
  teacherDashTitle: string;
  lockedLabel: string;
  unlockedLabel: string;
  passedLabel: string;
  lockRequirementShort: string;
  teacherBypassNote: string;
  faithDuaArabic: string;
  faithDuaMeaning: string;
}

export const TRANSLATIONS: Record<AppLanguage, UIStrings> = {
  ur: {
    dir: 'rtl',
    brand: 'مکتبِ صرف',
    navGuide: 'تعارف و ہدایات',
    navStages: '5 درجات',
    navBooks: 'کتبِ صرف',
    navConjugator: 'گردانی آلہ',
    navStandings: 'درجہ بندی',
    navCertificate: 'سند',
    navTeacher: 'استاد ڈیش بورڈ',
    signIn: 'سائن ان',
    signUp: 'سائن اپ',
    signOut: 'لاگ آؤٹ',
    homeTitle: 'علم الصرف آرام سے، ترتیب اور مشق کے ساتھ سیکھیں',
    homeDesc:
      '5 تدریسی درجات میں ابتدا سے مہارت تک: بنیاد، بنیادی افعال و مشتقات، ابوابِ ثلاثی و رباعی، 81 صرفی قوانین (PDF کے ساتھ) اور آخر میں تعلیلات و غیرِ صحیح کا عملی اجراء۔',
    homeStartBtn: 'پڑھائی شروع کریں',
    homeBooksBtn: 'کتبِ صرف',
    homeGuideBtn: 'تعارف اور طریقہ کار',
    homeStagesHeading: 'تدریسی درجات (5 مراحل)',
    homeStagesSub: 'ہر اگلا درجہ پچھلے درجے کا امتحان 90% سے پاس کرنے پر کھلتا ہے',
    viewAllChapters: 'مکمل فہرست دیکھیں',
    openPage: 'کھولیں',
    submitAnswer: 'اپنا جواب جمع کروائیں',
    submitting: 'جمع ہو رہا ہے...',
    welcomeTitle: 'خوش آمدید',
    welcomeNote:
      'مکتبِ صرف میں آپ کا آنا مبارک ہو۔ نیت خالص رکھ کر روزانہ تھوڑا سا سبق دہرائیں اور مشقی سوالات ضرور حل کریں۔ اللہ تعالیٰ آپ کے علم میں برکت عطا فرمائے۔',
    welcomeContinue: 'سبق جاری رکھیں',
    duroodLine1: 'اَلصَّلٰوۃُ وَالسَّلَامُ عَلَیْکَ یَا رَسُوْلَ اللّٰہِ ﷺ',
    duroodLine2:
      'اَللّٰهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَّعَلَى آلِ مُحَمَّدٍ كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيْمَ وَعَلَى آلِ إِبْرَاهِيْمَ',
    notificationsTitle: 'استاد کے پیغامات اور اسناد',
    notificationsEmpty: 'فی الحال کوئی نیا پیغام موصول نہیں ہوا۔',
    markAllRead: 'سب پڑھے ہوئے نشان زد کریں',
    booksTitle: 'کتبِ صرف (درسی و حوالہ جاتی کتب)',
    booksSub:
      'علم الصرف کی مشہور اور بنیادی کتابوں کا تعارف، اہم مباحث، مطالعے کی رہنمائی اور صرفی قوانین کی PDF۔',
    booksSearchPlaceholder: 'کتاب یا مصنف کا نام تلاش کریں...',
    readOverview: 'خلاصہ و موضوعات پڑھیں',
    close: 'بند کریں',
    searchOnlineNote: 'اس کتاب کو آن لائن تلاش کریں',
    teacherScoreLabel: 'نمبر',
    approvedLabel: 'منظور شدہ',
    revisionLabel: 'اصلاح درکار',
    pendingLabel: 'زیرِ جائزہ',
    stageWord: 'درجہ',
    chapterWord: 'سبق',
    backHome: 'صفحۂ اول پر واپس',
    profileBtn: 'پروفائل',
    teacherDashTitle: 'استاد کا ڈیش بورڈ',
    lockedLabel: 'LOCK 🔒',
    unlockedLabel: 'Unlock',
    passedLabel: 'پاس',
    lockRequirementShort: 'پچھلا درجہ پاس کریں',
    teacherBypassNote: 'بطور استاد آپ تمام 5 درجات اور 81 قوانین براہِ راست دیکھ سکتے ہیں۔',
    faithDuaArabic: 'رَبِّ زِدْنِي عِلْمًا',
    faithDuaMeaning: 'اے میرے رب! میرے علم میں اضافہ فرما۔ (سورہ طٰہٰ: 114)',
  },
};
