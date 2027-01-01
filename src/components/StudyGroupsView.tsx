import { useState } from 'react';
import { ArrowLeft, ArrowRight, MessageSquare, Plus, Send, Users } from 'lucide-react';
import type { AppView, UIStrings, UserProfile } from '../types/sarf';
import type { AppLanguage } from '../lib/i18n';

interface StudyGroupsViewProps {
  user: UserProfile | null;
  lang: AppLanguage;
  t: UIStrings;
  onNavigate: (view: AppView) => void;
  onSignIn: () => void;
}

interface DiscussionPost {
  id: string;
  author: string;
  circle: string;
  title: string;
  content: string;
  timeAgo: string;
  repliesCount: number;
}

const INITIAL_POSTS: DiscussionPost[] = [
  {
    id: 'post_1',
    author: 'عبد الله بن محمد',
    circle: 'حلقہ ثلاثی مجرد',
    title: 'باب نصر اور باب ضرب میں فرق کی وضاحت',
    content: 'کیا کوئی دوست بتا سکتا ہے کہ عین الفعل کی حرکت میں فتحہ اور ضمہ کا کیا فرق ہے؟',
    timeAgo: '2 گھنٹے پہلے',
    repliesCount: 4,
  },
  {
    id: 'post_2',
    author: 'فاطمہ زہرا',
    circle: 'حلقہ صرفی قوانین',
    title: 'اعلال اور تعلیلات کے اصول',
    content: 'باب افتعال میں تاء کا طاء میں قلب ہونے کا قاعدہ بہت شاندار ہے!',
    timeAgo: '5 گھنٹے پہلے',
    repliesCount: 7,
  },
  {
    id: 'post_3',
    author: 'محمد احمد',
    circle: 'حلقہ گردان و اجراء',
    title: 'اسم فاعل اور اسم مفعول کے وزن کی مشق',
    content: 'آج ہم نے معتل لام افعال کی گردان میں مشق کی۔ بہت فائدہ ہوا۔',
    timeAgo: '1 دن پہلے',
    repliesCount: 3,
  },
];

export function StudyGroupsView({ user, lang, t, onNavigate, onSignIn }: StudyGroupsViewProps) {
  const [posts, setPosts] = useState<DiscussionPost[]>(INITIAL_POSTS);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [selectedCircle, setSelectedCircle] = useState('حلقہ ثلاثی مجرد');
  const [posting, setPosting] = useState(false);

  const BackIcon = t.dir === 'rtl' ? ArrowRight : ArrowLeft;

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newTitle.trim() || !newContent.trim()) return;
    setPosting(true);
    const post: DiscussionPost = {
      id: `post_${Date.now()}`,
      author: user.displayName || 'طالب علم',
      circle: selectedCircle,
      title: newTitle.trim(),
      content: newContent.trim(),
      timeAgo: 'ابھی ابھی',
      repliesCount: 0,
    };
    setPosts([post, ...posts]);
    setNewTitle('');
    setNewContent('');
    setPosting(false);
  };

  return (
    <div dir={t.dir} className="max-w-4xl mx-auto px-3 sm:px-6 py-6 sm:py-10 pb-20 space-y-6 page-enter">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="touch-btn inline-flex items-center gap-2 px-2 text-sm font-bold text-[#0B3D2E] dark:text-[#A9DFCE] hover:underline cursor-pointer"
        >
          <BackIcon className="w-4 h-4 shrink-0" />
          <span>{t.backHome}</span>
        </button>
      </div>

      <div className="maktab-hero p-6 sm:p-8 space-y-2 text-center">
        <div className="w-14 h-14 rounded-full gold-seal-3d flex items-center justify-center text-[#0B2822] mx-auto shadow-md">
          <Users className="w-7 h-7" />
        </div>
        <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-white">
          {lang === 'ur' ? 'طلبا کے مطالعاتی حلقے اور مباحثہ بورڈ' : 'Study Circles & Peer Discussion Boards'}
        </h1>
        <p className="text-xs sm:text-sm text-[#EAF2EE] max-w-lg mx-auto leading-[2.1]">
          {lang === 'ur'
            ? 'ساتھی طلباء کے ساتھ صفی مباحث میں حصہ لیں، سوالات پوچھیں اور اپنے علمی خیالات کا تبادلہ کریں۔'
            : 'Collaborate with fellow students, discuss morphological rules, and ask questions.'}
        </p>
      </div>

      {!user ? (
        <div className="maktab-card p-10 text-center space-y-4">
          <Users className="w-10 h-10 text-[#C9A227] mx-auto" />
          <p className="text-sm text-[#52615B] dark:text-[#C5D1CC]">
            مباحثہ بورڈ اور مطالعاتی حلقوں میں شامل ہونے کے لیے سائن ان کریں۔
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="maktab-btn-primary px-6 py-2.5 text-sm cursor-pointer"
          >
            سائن ان کریں
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Create Post Card */}
          <form onSubmit={handleCreatePost} className="maktab-card p-5 sm:p-6 space-y-4">
            <h2 className="font-editorial text-xl font-bold text-[#0B3D2E] dark:text-[#F2D58C] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#C9A227]" />
              <span>نئی بحث یا سوال شروع کریں</span>
            </h2>

            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#16221E] dark:text-[#F0ECE1]">حلقہ منتخب کریں</label>
                  <select
                    value={selectedCircle}
                    onChange={(e) => setSelectedCircle(e.target.value)}
                    className="maktab-input w-full px-3 py-2 text-xs sm:text-sm mt-1"
                  >
                    <option value="حلقہ ثلاثی مجرد">حلقہ ثلاثی مجرد</option>
                    <option value="حلقہ صرفی قوانین">حلقہ صرفی قوانین</option>
                    <option value="حلقہ گردان و اجراء">حلقہ گردان و اجراء</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-[#16221E] dark:text-[#F0ECE1]">عنوان</label>
                  <input
                    type="text"
                    required
                    maxLength={140}
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="موضوع کا عنوان..."
                    className="maktab-input w-full px-3 py-2 text-xs sm:text-sm mt-1"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#16221E] dark:text-[#F0ECE1]">تفصیل یا سوال</label>
                <textarea
                  rows={3}
                  required
                  maxLength={1000}
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder="اپنا سوال یا نکتہ یہاں تحریر کریں..."
                  className="maktab-input w-full px-3 py-2 text-xs sm:text-sm mt-1 leading-[2]"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={posting}
                  className="maktab-btn-primary px-5 py-2.5 text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>بحث پوسٹ کریں</span>
                </button>
              </div>
            </div>
          </form>

          {/* Discussion Posts Feed */}
          <div className="space-y-4">
            <h3 className="font-editorial text-xl font-bold text-[#16221E] dark:text-[#F0ECE1]">
              فعال مباحث ({posts.length})
            </h3>

            {posts.map((p) => (
              <article key={p.id} className="maktab-card p-5 sm:p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="px-2.5 py-0.5 rounded-lg bg-[#E8F2EE] dark:bg-[#193B33] text-[#0B3D2E] dark:text-[#A9DFCE] font-bold">
                    {p.circle}
                  </span>
                  <span className="text-[#52615B] dark:text-[#A8B6B0]">{p.timeAgo}</span>
                </div>

                <h4 className="font-editorial text-lg sm:text-xl font-bold text-[#16221E] dark:text-[#F0ECE1]">
                  {p.title}
                </h4>

                <p className="text-sm text-[#343E3B] dark:text-[#DCE4E0] leading-[2.1]">
                  {p.content}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2DAC6] dark:border-[#243B35] text-xs text-[#52615B] dark:text-[#A8B6B0]">
                  <span className="font-bold text-[#0B3D2E] dark:text-[#F2D58C]">
                    از: {p.author}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare className="w-3.5 h-3.5 text-[#C9A227]" />
                    <span>{p.repliesCount} تبصرے</span>
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
