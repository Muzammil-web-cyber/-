export interface DailyHadith {
  id: number;
  arabic: string;
  urdu: string;
  english: string;
  sourceUr: string;
  sourceEn: string;
}

/**
 * Curated collection of authentic Sahih Hadiths on seeking knowledge,
 * sincerity of intention, the Quran, patience, and good character.
 */
export const DAILY_HADITHS: DailyHadith[] = [
  {
    id: 1,
    arabic: 'مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا، سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ',
    urdu: 'جو شخص کسی ایسے راستے پر چلے جس میں وہ علم تلاش کرے، اللہ تعالیٰ اس کے بدلے اس کے لیے جنت کا راستہ آسان فرما دیتا ہے۔',
    english: 'Whoever treads a path in search of knowledge, Allah makes easy for him a path to Paradise.',
    sourceUr: 'صحیح مسلم: 2699',
    sourceEn: 'Sahih Muslim 2699',
  },
  {
    id: 2,
    arabic: 'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ',
    urdu: 'تم میں سے سب سے بہتر وہ ہے جو قرآن سیکھے اور اسے دوسروں کو سکھائے۔',
    english: 'The best among you are those who learn the Quran and teach it.',
    sourceUr: 'صحیح البخاری: 5027',
    sourceEn: 'Sahih al-Bukhari 5027',
  },
  {
    id: 3,
    arabic: 'مَنْ يُرِدِ اللَّهُ بِهِ خَيْرًا يُفَقِّهْهُ فِي الدِّينِ',
    urdu: 'اللہ تعالیٰ جس کے ساتھ بھلائی کا ارادہ فرماتا ہے، اسے دین کی سمجھ عطا فرما دیتا ہے۔',
    english: 'When Allah wills good for a person, He grants him deep understanding of the religion.',
    sourceUr: 'صحیح البخاری: 71 · صحیح مسلم: 1037',
    sourceEn: 'Sahih al-Bukhari 71, Sahih Muslim 1037',
  },
  {
    id: 4,
    arabic: 'إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى',
    urdu: 'اعمال کا دارومدار نیتوں پر ہے، اور ہر شخص کو وہی ملتا ہے جس کی اس نے نیت کی۔',
    english: 'Actions are judged only by intentions, and every person will have what they intended.',
    sourceUr: 'صحیح البخاری: 1 · صحیح مسلم: 1907',
    sourceEn: 'Sahih al-Bukhari 1, Sahih Muslim 1907',
  },
  {
    id: 5,
    arabic: 'إِذَا مَاتَ الْإِنْسَانُ انْقَطَعَ عَنْهُ عَمَلُهُ إِلَّا مِنْ ثَلَاثَةٍ: ... أَوْ عِلْمٍ يُنْتَفَعُ بِهِ',
    urdu: 'جب انسان وفات پا جاتا ہے تو اس کے عمل منقطع ہو جاتے ہیں سوائے تین چیزوں کے: صدقہ جاریہ، نفع بخش علم، یا نیک اولاد جو اس کے لیے دعا کرے۔',
    english: 'When a person passes away, their deeds end except for three: ongoing charity, beneficial knowledge, or a righteous child who prays for them.',
    sourceUr: 'صحیح مسلم: 1631',
    sourceEn: 'Sahih Muslim 1631',
  },
  {
    id: 6,
    arabic: 'الدُّنْيَا مَلْعُونَةٌ... إِلَّا ذِكْرَ اللَّهِ وَمَا وَالَاهُ، وَعَالِمًا أَوْ مُتَعَلِّمًا',
    urdu: 'دنیا کی چیزیں بے وقعت ہیں سوائے اللہ کے ذکر اور اس سے وابستہ نیکی کے، اور عالم یا طالب علم کے۔',
    english: 'Nothing of this world holds true worth except remembrance of Allah, what aligns with it, a scholar, or a seeker of knowledge.',
    sourceUr: 'جامع الترمذی: 2322 (صحیح/حسن)',
    sourceEn: 'Jami at-Tirmidhi 2322',
  },
  {
    id: 7,
    arabic: 'أَحَبُّ الْأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ',
    urdu: 'اللہ تعالیٰ کو وہ عمل سب سے زیادہ پسند ہے جس پر ہمیشگی کی جائے، خواہ وہ تھوڑا ہی کیوں نہ ہو۔',
    english: 'The most beloved deed to Allah is the most consistent one, even if it is small.',
    sourceUr: 'صحیح البخاری: 6464 · صحیح مسلم: 782',
    sourceEn: 'Sahih al-Bukhari 6464, Sahih Muslim 782',
  },
  {
    id: 8,
    arabic: 'مَنْ دَلَّ عَلَى خَيْرٍ فَلَهُ مِثْلُ أَجْرِ فَاعِلِهِ',
    urdu: 'جو شخص کسی نیکی کی رہنمائی کرے، اسے اس نیکی کرنے والے کے برابر اجر ملتا ہے۔',
    english: 'Whoever guides someone to goodness will have a reward similar to the one who does it.',
    sourceUr: 'صحیح مسلم: 1893',
    sourceEn: 'Sahih Muslim 1893',
  },
  {
    id: 9,
    arabic: 'الْمُؤْمِنُ الْقَوِيُّ خَيْرٌ وَأَحَبُّ إِلَى اللَّهِ مِنَ الْمُؤْمِنِ الضَّعِيفِ، وَفِي كُلٍّ خَيْرٌ، احْرِصْ عَلَى مَا يَنْفَعُكَ',
    urdu: 'مضبوط ایمان والا کمزور سے بہتر اور اللہ کو زیادہ محبوب ہے، اور دونوں میں خیر ہے۔ جو چیز تمہیں نفع دے اس کی حرص رکھو اور اللہ سے مدد مانگو۔',
    english: 'The strong believer is better and more beloved to Allah than the weak believer, though there is good in both. Strive for what benefits you and seek Allah’s help.',
    sourceUr: 'صحیح مسلم: 2664',
    sourceEn: 'Sahih Muslim 2664',
  },
  {
    id: 10,
    arabic: 'بَلِّغُوا عَنِّي وَلَوْ آيَةً',
    urdu: 'میری طرف سے لوگوں تک پہنچاؤ، خواہ ایک ہی آیت کیوں نہ ہو۔',
    english: 'Convey from me, even if it is just one verse.',
    sourceUr: 'صحیح البخاری: 3461',
    sourceEn: 'Sahih al-Bukhari 3461',
  },
  {
    id: 11,
    arabic: 'إِنَّ اللَّهَ رَفِيقٌ يُحِبُّ الرِّفْقَ فِي الْأَمْرِ كُلِّهِ',
    urdu: 'بے شک اللہ تعالیٰ نرمی کرنے والا ہے اور ہر معاملے میں نرمی کو پسند فرماتا ہے۔',
    english: 'Indeed, Allah is gentle and loves gentleness in all matters.',
    sourceUr: 'صحیح البخاری: 6927 · صحیح مسلم: 2165',
    sourceEn: 'Sahih al-Bukhari 6927, Sahih Muslim 2165',
  },
  {
    id: 12,
    arabic: 'لَا حَسَدَ إِلَّا فِي اثْنَتَيْنِ: رَجُلٌ آتَاهُ اللَّهُ مَالًا... وَرَجُلٌ آتَاهُ اللَّهُ الْحِكْمَةَ فَهُوَ يَقْضِي بِهَا وَيُعَلِّمُهَا',
    urdu: 'رشک صرف دو چیزوں میں جائز ہے: ایک وہ جسے اللہ نے مال دیا اور وہ حق میں خرچ کرے، اور دوسرا وہ جسے اللہ نے علم و حکمت دی، وہ اس کے مطابق فیصلہ کرے اور دوسروں کو سکھائے۔',
    english: 'Envy is only praiseworthy in two cases: one given wealth who spends it rightly, and one given wisdom/knowledge who lives by it and teaches it.',
    sourceUr: 'صحیح البخاری: 73 · صحیح مسلم: 816',
    sourceEn: 'Sahih al-Bukhari 73, Sahih Muslim 816',
  },
  {
    id: 13,
    arabic: 'يَسِّرُوا وَلَا تُعَسِّرُوا، وَبَشِّرُوا وَلَا تُنَفِّرُوا',
    urdu: 'آسانی پیدا کرو اور تنگی نہ ڈالو، خوشخبری سناؤ اور نفرت نہ دلاؤ۔',
    english: 'Make things easy and do not make them difficult; give glad tidings and do not drive people away.',
    sourceUr: 'صحیح البخاری: 69 · صحیح مسلم: 1734',
    sourceEn: 'Sahih al-Bukhari 69, Sahih Muslim 1734',
  },
  {
    id: 14,
    arabic: 'إِنَّ مِنْ أَحَبِّكُمْ إِلَيَّ وَأَقْرَبِكُمْ مِنِّي مَجْلِسًا يَوْمَ الْقِيَامَةِ أَحَاسِنَكُمْ أَخْلَاقًا',
    urdu: 'قیامت کے دن تم میں سے میرے نزدیک سب سے محبوب اور میرے سب سے قریب بیٹھنے والے وہ ہوں گے جن کے اخلاق سب سے اچھے ہوں گے۔',
    english: 'The most beloved to me and the closest to me in seating on the Day of Resurrection are those of you with the best character.',
    sourceUr: 'جامع الترمذی: 2018 (صحیح)',
    sourceEn: 'Jami at-Tirmidhi 2018',
  },
];

export function getTodayHadith(): DailyHadith {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((now.getTime() - start.getTime()) / 86400000);
  return DAILY_HADITHS[Math.abs(dayOfYear) % DAILY_HADITHS.length];
}
