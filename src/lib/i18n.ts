export type AppLanguage = 'ur' | 'en' | 'ar';

export interface UIStrings {
  dir: 'rtl' | 'ltr';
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
    brand: '📖 مکتبِ صرف',
    navGuide: 'ℹ️ تعارف و ہدایات',
    navStages: '🎓 درجات',
    navBooks: '📚 کتبِ صرف',
    navConjugator: '🧩 گردانی آلہ',
    navStandings: '🏆 درجہ بندی',
    navCertificate: '📜 سند',
    navTeacher: '👨‍🏫 استاد ڈیش بورڈ',
    signIn: 'Sign In',
    signUp: 'Sign Up',
    signOut: 'Sign Out',
    homeTitle: 'علم الصرف آرام سے، ترتیب اور مشق کے ساتھ سیکھیں',
    homeDesc:
      'اگر آپ بالکل ابتدا سے عربی گردان اور صیغے سیکھنا چاہتے ہیں تو یہ جگہ آپ کے لیے بنائی گئی ہے۔ پہلے سبق پڑھیں، پھر مشق حل کریں اور اپنا جواب ٹائپ کر کے یا کاپی کی تصویر لے کر بھیج دیں۔',
    homeStartBtn: '🚀 پڑھائی شروع کریں',
    homeBooksBtn: '📚 کتبِ صرف',
    homeGuideBtn: 'ℹ️ تعارف اور طریقہ کار',
    homeStagesHeading: 'تدریسی درجات',
    homeStagesSub: 'ہر اگلا درجہ پچھلے درجے کا امتحان پاس کرنے پر Unlock ہوتا ہے',
    viewAllChapters: 'مکمل فہرست دیکھیں',
    openPage: 'کھولیں',
    submitAnswer: '📤 اپنا جواب جمع کروائیں',
    submitting: 'جمع ہو رہا ہے...',
    welcomeTitle: 'خوش آمدید',
    welcomeNote:
      '🤲 مکتبِ صرف میں آپ کا آنا مبارک ہو۔ نیت خالص رکھ کر روزانہ تھوڑا سا سبق دہرائیں اور مشقی سوالات ضرور حل کریں۔ اللہ تعالیٰ آپ کے علم میں برکت عطا فرمائے۔',
    welcomeContinue: '📖 سبق جاری رکھیں',
    duroodLine1: 'اَلصَّلٰوۃُ وَالسَّلَامُ عَلَیْکَ یَا رَسُوْلَ اللّٰہِ ﷺ',
    duroodLine2: 'اَللّٰهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَّعَلَى آلِ مُحَمَّدٍ كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيْمَ وَعَلَى آلِ إِبْرَاهِيْمَ',
    notificationsTitle: '🔔 استاد کے پیغامات اور اسناد',
    notificationsEmpty: 'فی الحال کوئی نیا پیغام موصول نہیں ہوا۔',
    markAllRead: 'سب پڑھے ہوئے نشان زد کریں',
    booksTitle: '📚 کتبِ صرف (درسی و حوالہ جاتی کتب)',
    booksSub:
      'علم الصرف کی مشہور اور بنیادی کتابوں کا تعارف، اہم مباحث اور مطالعہ کی رہنمائی۔',
    booksSearchPlaceholder: 'کتاب یا مصنف کا نام تلاش کریں...',
    readOverview: 'خلاصہ و موضوعات پڑھیں',
    close: 'بند کریں',
    searchOnlineNote: 'اس کتاب کو آن لائن تلاش کریں',
    teacherScoreLabel: 'نمبر',
    approvedLabel: '✅ منظور شدہ',
    revisionLabel: '✍️ اصلاح درکار',
    pendingLabel: '⏳ زیرِ جائزہ',
    stageWord: 'درجہ',
    chapterWord: 'سبق',
    backHome: 'صفحۂ اول پر واپس',
    profileBtn: 'Profile',
    teacherDashTitle: '👨‍🏫 استاد کا ڈیش بورڈ',
    lockedLabel: 'LOCK 🔒',
    unlockedLabel: 'Unlock',
    passedLabel: '✅ پاس',
    lockRequirementShort: 'پچھلا درجہ پاس کریں',
    teacherBypassNote: '👨‍🏫 بطور استاد آپ تمام درجات براہِ راست دیکھ سکتے ہیں۔',
    faithDuaArabic: 'رَبِّ زِدْنِي عِلْمًا',
    faithDuaMeaning: 'اے میرے رب! میرے علم میں اضافہ فرما۔ (سورہ طٰہٰ: ۱۱۴)',
  },
  en: {
    dir: 'ltr',
    brand: '📖 Maktab-e-Sarf',
    navGuide: 'ℹ️ Guide',
    navStages: '🎓 Levels',
    navBooks: '📚 Sarf Books',
    navConjugator: '🧩 Conjugator',
    navStandings: '🏆 Standings',
    navCertificate: '📜 Certificate',
    navTeacher: '👨‍🏫 Teacher Panel',
    signIn: 'Sign In',
    signUp: 'Sign Up',
    signOut: 'Sign Out',
    homeTitle: 'Learn Arabic Morphology Step by Step, at Your Own Pace',
    homeDesc:
      'Built for students starting from the ground up. Read each lesson calmly, test your understanding, and send typed answers or notebook photos for teacher review.',
    homeStartBtn: '🚀 Start Learning',
    homeBooksBtn: '📚 Sarf Books',
    homeGuideBtn: 'ℹ️ Introduction & Guide',
    homeStagesHeading: 'Study Levels',
    homeStagesSub: 'Each next level opens after you pass the exams of the previous level',
    viewAllChapters: 'View full syllabus',
    openPage: 'Open',
    submitAnswer: '📤 Submit Your Answer',
    submitting: 'Submitting...',
    welcomeTitle: 'Welcome',
    welcomeNote:
      '🤲 Welcome to Maktab-e-Sarf. Study consistently with a sincere intention, review your conjugations daily, and practice the written exercises.',
    welcomeContinue: '📖 Continue Learning',
    duroodLine1: 'اَلصَّلٰوۃُ وَالسَّلَامُ عَلَیْکَ یَا رَسُوْلَ اللّٰہِ ﷺ',
    duroodLine2: 'Peace and blessings be upon Prophet Muhammad ﷺ and his noble family.',
    notificationsTitle: '🔔 Teacher Inbox & Certificates',
    notificationsEmpty: 'No new messages yet.',
    markAllRead: 'Mark all as read',
    booksTitle: '📚 Ilm-us-Sarf Books Library',
    booksSub:
      'Key classical and syllabus books of Arabic morphology with summaries and topics covered.',
    booksSearchPlaceholder: 'Search by book or author...',
    readOverview: 'Read Summary & Topics',
    close: 'Close',
    searchOnlineNote: 'Search this book online',
    teacherScoreLabel: 'Score',
    approvedLabel: '✅ Approved',
    revisionLabel: '✍️ Needs Revision',
    pendingLabel: '⏳ Pending Review',
    stageWord: 'Level',
    chapterWord: 'Lesson',
    backHome: 'Back to Home',
    profileBtn: 'Profile',
    teacherDashTitle: '👨‍🏫 Teacher Dashboard',
    lockedLabel: 'LOCK 🔒',
    unlockedLabel: 'Unlock',
    passedLabel: '✅ Passed',
    lockRequirementShort: 'Pass previous level',
    teacherBypassNote: '👨‍🏫 As the teacher, you can view all levels directly.',
    faithDuaArabic: 'رَبِّ زِدْنِي عِلْمًا',
    faithDuaMeaning: 'My Lord, increase me in knowledge. (Surah Taha: 114)',
  },
  ar: {
    dir: 'rtl',
    brand: '📖 مكتب الصرف',
    navGuide: 'ℹ️ دليل الموقع',
    navStages: '🎓 المستويات',
    navBooks: '📚 كتب الصرف',
    navConjugator: '🧩 المصرّف',
    navStandings: '🏆 الترتيب',
    navCertificate: '📜 الشهادة',
    navTeacher: '👨‍🏫 لوحة المعلم',
    signIn: 'Sign In',
    signUp: 'Sign Up',
    signOut: 'Sign Out',
    homeTitle: 'تعلّم علم الصرف بهدوء وتدرّج وممارسة عملية',
    homeDesc:
      'أُعدّ هذا الموقع ليكون دليلاً عملياً للمبتدئين ومن يريد مراجعة الصرف. اقرأ الدرس ثم أجب عن الأسئلة وأرسل إجابتك كتابةً أو عبر صورة الدفتر.',
    homeStartBtn: '🚀 ابدأ التعلّم',
    homeBooksBtn: '📚 كتب الصرف',
    homeGuideBtn: 'ℹ️ التعريف وطريقة الاستخدام',
    homeStagesHeading: 'المستويات الدراسية',
    homeStagesSub: 'كل مستوى يُفتح تلقائياً بعد اجتياز امتحانات المستوى السابق',
    viewAllChapters: 'عرض الفهرس الكامل',
    openPage: 'فتح',
    submitAnswer: '📤 إرسال الإجابة',
    submitting: 'جارٍ الإرسال...',
    welcomeTitle: 'أهلاً وسهلاً',
    welcomeNote:
      '🤲 مرحباً بك في مكتب الصرف. اجعل نيتك خالصة وواظب على المراجعة اليومية وحل التمارين. وفقك الله في طلب العلم.',
    welcomeContinue: '📖 متابعة التعلم',
    duroodLine1: 'اَلصَّلٰوۃُ وَالسَّلَامُ عَلَیْکَ یَا رَسُوْلَ اللّٰہِ ﷺ',
    duroodLine2: 'اَللّٰهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَّعَلَى آلِ مُحَمَّدٍ كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيْمَ وَعَلَى آلِ إِبْرَاهِيْمَ',
    notificationsTitle: '🔔 رسائل المعلم والشهادات',
    notificationsEmpty: 'لا توجد رسائل جديدة حالياً.',
    markAllRead: 'تحديد الكل كمقروء',
    booksTitle: '📚 مكتبة كتب الصرف',
    booksSub:
      'التعريف بأهم كتب علم الصرف الدراسية والمرجعية مع ملخصات وموضوعات كل كتاب.',
    booksSearchPlaceholder: 'ابحث باسم الكتاب أو المؤلف...',
    readOverview: 'قراءة الملخص والموضوعات',
    close: 'إغلاق',
    searchOnlineNote: 'ابحث عن هذا الكتاب',
    teacherScoreLabel: 'الدرجة',
    approvedLabel: '✅ مقبول',
    revisionLabel: '✍️ يحتاج تعديلاً',
    pendingLabel: '⏳ قيد المراجعة',
    stageWord: 'المستوى',
    chapterWord: 'الدرس',
    backHome: 'العودة للرئيسية',
    profileBtn: 'Profile',
    teacherDashTitle: '👨‍🏫 لوحة المعلم',
    lockedLabel: 'LOCK 🔒',
    unlockedLabel: 'Unlock',
    passedLabel: '✅ ناجح',
    lockRequirementShort: 'اجتز المستوى السابق',
    teacherBypassNote: '👨‍🏫 بصفتك معلماً يمكنك تصفح جميع المستويات مباشرة.',
    faithDuaArabic: 'رَبِّ زِدْنِي عِلْمًا',
    faithDuaMeaning: 'ربِّ زدني علماً (سورة طه: ١١٤)',
  },
};
