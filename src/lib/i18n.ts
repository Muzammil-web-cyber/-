export type AppLanguage = 'ur' | 'en';

const LANG_STORAGE_KEY = 'maktab-sarf-lang';

export function getSavedLanguage(): AppLanguage {
  if (typeof window === 'undefined') return 'ur';
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'ur') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'ur';
}

export function saveLanguage(lang: AppLanguage): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage errors
  }
}

export interface UIStrings {
  dir: 'rtl' | 'ltr';
  brand: string;
  navGuide: string;
  navStages: string;
  navBooks: string;
  navConjugator: string;
  navMistakes: string;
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
  darkModeLabel: string;
  lightModeLabel: string;
  langSwitchLabel: string;
  dailyRuleTitle: string;
  dailySeeghaTitle: string;
  listenAudio: string;
  enableDailyReminder: string;
  dailyReminderOn: string;
  dailyReminderUnsupported: string;
  mistakesTitle: string;
  mistakesSub: string;
  mistakesEmpty: string;
  hubLevelsTitle: string;
  hubLevelsDesc: string;
  hubConjTitle: string;
  hubConjDesc: string;
  hubBooksTitle: string;
  hubBooksDesc: string;
  hubGuideTitle: string;
  hubGuideDesc: string;
  hubMistakesTitle: string;
  hubMistakesDesc: string;
  hubStandingsTitle: string;
  hubStandingsDesc: string;
  hubCertTitle: string;
  hubCertDesc: string;
  hubTeacherTitle: string;
  hubTeacherDesc: string;
  weeklyTab: string;
  allTimeTab: string;
  weeklyChampion: string;
  teacherMsgLabel: string;
}

export const TRANSLATIONS: Record<AppLanguage, UIStrings> = {
  ur: {
    dir: 'rtl',
    brand: 'Maktab-e-Sarf',
    navGuide: 'تعارف و ہدایات',
    navStages: 'درجات',
    navBooks: 'کتبِ صرف',
    navConjugator: 'گردان و اجراء',
    navMistakes: 'غلطیوں کی بیاض',
    navStandings: 'نمایاں طالب علم',
    navCertificate: 'سند',
    navTeacher: 'استاد ڈیش بورڈ',
    signIn: 'سائن ان',
    signUp: 'سائن اپ',
    signOut: 'لاگ آؤٹ',
    homeTitle: 'علم الصرف آرام سے، ترتیب اور مشق کے ساتھ سیکھیں',
    homeDesc:
      'تدریسی درجات میں ابتدا سے مہارت تک: بنیاد، افعال و مشتقات، ابواب، صرفی قوانین اور تعلیلات کا عملی اجراء۔',
    homeStartBtn: 'پڑھائی شروع کریں',
    homeBooksBtn: 'کتبِ صرف',
    homeGuideBtn: 'تعارف اور طریقہ کار',
    homeStagesHeading: 'مکتب کے اہم صفحات',
    homeStagesSub: 'ہر صفحے پر کلک کر کے اس کے متعلقہ اسباق اور آپشنز کھولیں',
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
    profileBtn: 'Profile',
    teacherDashTitle: 'استاد کا ڈیش بورڈ',
    lockedLabel: 'بند ہے',
    unlockedLabel: 'کھلا ہوا',
    passedLabel: 'پاس',
    lockRequirementShort: 'پچھلا درجہ مکمل کریں',
    teacherBypassNote: 'بطور استاد آپ تمام درجات براہِ راست دیکھ سکتے ہیں۔',
    faithDuaArabic: 'رَبِّ زِدْنِي عِلْمًا',
    faithDuaMeaning: 'اے میرے رب! میرے علم میں اضافہ فرما۔ (سورہ طٰہٰ: 114)',
    darkModeLabel: 'تاریک موڈ',
    lightModeLabel: 'روشن موڈ',
    langSwitchLabel: 'English',
    dailyRuleTitle: 'آج کا صرفی قاعدہ',
    dailySeeghaTitle: 'آج کا صیغہ',
    listenAudio: 'سنیں',
    enableDailyReminder: 'روزانہ یاد دہانی',
    dailyReminderOn: 'یاد دہانی آن ہے',
    dailyReminderUnsupported: 'اس براؤزر میں نوٹیفکیشن دستیاب نہیں۔',
    mistakesTitle: 'غلطیوں کی بیاض',
    mistakesSub: 'اسباق، صرفی قوانین اور گردان کے جن سوالات میں غلطی ہو، وہ یہاں دوبارہ مشق کے لیے محفوظ رہتے ہیں۔',
    mistakesEmpty: 'ما شاء اللہ! فی الحال کوئی غلط سوال محفوظ نہیں۔',
    hubLevelsTitle: 'تدریسی درجات',
    hubLevelsDesc: 'درجہ 1 سے درجہ 5 تک تمام اسباق، صرفی قوانین اور ترتیب وار امتحانات۔',
    hubConjTitle: 'گردان و اجراء',
    hubConjDesc: 'ماضی کی 6 اقسام، تمام 22 ابواب کی گردانیں اور صیغے حل کرنے کی آواز و تحریری مشق۔',
    hubBooksTitle: 'کتبِ صرف',
    hubBooksDesc: 'علم الصرف کی بنیادی درسی و حوالہ جاتی کتب اور صرفی قوانین کی پی ڈی ایف۔',
    hubGuideTitle: 'تعارف و ہدایات',
    hubGuideDesc: 'مکتبِ صرف کے استعمال کا مکمل طریقہ، امتحان کے اصول اور رہنمائی۔',
    hubMistakesTitle: 'غلطیوں کی بیاض',
    hubMistakesDesc: 'غلط ہونے والے سوالات کو دوبارہ حل کریں اور اپنی کمزوریاں دور کریں۔',
    hubStandingsTitle: 'نمایاں طالب علم',
    hubStandingsDesc: 'طلباء کی علمی ترقی، ہفتہ وار مقابلہ اور نمایاں کارکردگی کی فہرست۔',
    hubCertTitle: 'اعزازی سند',
    hubCertDesc: 'نصاب مکمل کرنے کے بعد خودکار سند اور استاد کی منظوری کا حصول۔',
    hubTeacherTitle: 'استاد ڈیش بورڈ',
    hubTeacherDesc: 'طلباء کے درجات، امتحانات، زیرِ جائزہ کاپیاں اور براہِ راست پیغام رسانی۔',
    weeklyTab: 'ہفتہ وار مقابلہ',
    allTimeTab: 'مجموعی نمایاں طالب علم',
    weeklyChampion: 'اس ہفتے کے سرفہرست طالب علم',
    teacherMsgLabel: 'استاد کا پیغام',
  },
  en: {
    dir: 'ltr',
    brand: 'Maktab-e-Sarf',
    navGuide: 'Guide',
    navStages: 'Levels',
    navBooks: 'Books',
    navConjugator: 'Conjugation',
    navMistakes: 'Mistake Book',
    navStandings: 'Top Students',
    navCertificate: 'Certificate',
    navTeacher: 'Teacher',
    signIn: 'Sign In',
    signUp: 'Sign Up',
    signOut: 'Sign Out',
    homeTitle: 'Learn Classical Arabic Morphology step by step',
    homeDesc:
      'Five sequential levels from foundations to mastery: verbs, derivatives, 22 Abwab, Sarfi rules, and applied morphology practice.',
    homeStartBtn: 'Start Learning',
    homeBooksBtn: 'Sarf Books',
    homeGuideBtn: 'Academy Guide',
    homeStagesHeading: 'Explore Maktab Pages',
    homeStagesSub: 'Open any section below to view its lessons, drills, and tools',
    viewAllChapters: 'View Full Syllabus',
    openPage: 'Open',
    submitAnswer: 'Submit Answer',
    submitting: 'Submitting...',
    welcomeTitle: 'Welcome',
    welcomeNote:
      'Welcome to Maktab-e-Sarf. Keep your intention sincere, review a small lesson daily, and practice the exercises consistently. May Allah bless your knowledge.',
    welcomeContinue: 'Continue Learning',
    duroodLine1: 'اَلصَّلٰوۃُ وَالسَّلَامُ عَلَیْکَ یَا رَسُوْلَ اللّٰہِ ﷺ',
    duroodLine2:
      'اَللّٰهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَّعَلَى آلِ مُحَمَّدٍ كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيْمَ وَعَلَى آلِ إِبْرَاهِيْمَ',
    notificationsTitle: 'Teacher Messages & Certificates',
    notificationsEmpty: 'No new messages right now.',
    markAllRead: 'Mark all read',
    booksTitle: 'Classical Sarf Books',
    booksSub:
      'Core textbooks and reference guides for Arabic Morphology along with the downloadable Sarfi rules PDF.',
    booksSearchPlaceholder: 'Search by book or author...',
    readOverview: 'Read Overview',
    close: 'Close',
    searchOnlineNote: 'Search this book online',
    teacherScoreLabel: 'Score',
    approvedLabel: 'Approved',
    revisionLabel: 'Needs Revision',
    pendingLabel: 'Pending Review',
    stageWord: 'Level',
    chapterWord: 'Lesson',
    backHome: 'Back to Home',
    profileBtn: 'Profile',
    teacherDashTitle: 'Teacher Dashboard',
    lockedLabel: 'Locked',
    unlockedLabel: 'Unlocked',
    passedLabel: 'Completed',
    lockRequirementShort: 'Complete previous level',
    teacherBypassNote: 'As a teacher, you can access all levels directly.',
    faithDuaArabic: 'رَبِّ زِدْنِي عِلْمًا',
    faithDuaMeaning: 'My Lord, increase me in knowledge. (Surah Ta-Ha: 114)',
    darkModeLabel: 'Dark Mode',
    lightModeLabel: 'Light Mode',
    langSwitchLabel: 'اردو',
    dailyRuleTitle: 'Daily Sarfi Rule',
    dailySeeghaTitle: 'Daily Sigha',
    listenAudio: 'Listen',
    enableDailyReminder: 'Daily Reminder',
    dailyReminderOn: 'Reminder On',
    dailyReminderUnsupported: 'Notifications are not supported in this browser.',
    mistakesTitle: 'Mistake Notebook',
    mistakesSub: 'Questions you missed in lessons, rules, or conjugation drills are saved here for focused re-practice.',
    mistakesEmpty: 'No saved mistakes right now. Keep up the great work!',
    hubLevelsTitle: '5 Study Levels',
    hubLevelsDesc: 'All lessons, Sarfi rules, and sequential exams from Level 1 through Level 5.',
    hubConjTitle: 'Conjugation & Practice',
    hubConjDesc: 'Six past tenses, all 22 Abwab tables, and voice or typed sigha identification drills.',
    hubBooksTitle: 'Sarf Books',
    hubBooksDesc: 'Essential classical Sarf textbooks and the downloadable Sarfi rules PDF.',
    hubGuideTitle: 'Guide & Instructions',
    hubGuideDesc: 'Step-by-step instructions on how to study, take exams, and use Maktab-e-Sarf.',
    hubMistakesTitle: 'Mistake Notebook',
    hubMistakesDesc: 'Review and re-practice questions you previously missed until mastered.',
    hubStandingsTitle: 'Leaderboard',
    hubStandingsDesc: 'Student progress, weekly competition standings, and top performers.',
    hubCertTitle: 'Certificate',
    hubCertDesc: 'Auto-generated completion certificate awaiting teacher approval and print.',
    hubTeacherTitle: 'Teacher Dashboard',
    hubTeacherDesc: 'Monitor student levels, exam attempts, pending notebooks, and send direct messages.',
    weeklyTab: 'Weekly Competition',
    allTimeTab: 'All-Time Standings',
    weeklyChampion: 'Top Scholar This Week',
    teacherMsgLabel: 'Teacher Message',
  },
};
