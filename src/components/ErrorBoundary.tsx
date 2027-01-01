import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'ایپلیکیشن میں غیر متوقع فنی خرابی پیش آئی۔',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'ڈیٹا لوڈ کرنے میں مسئلہ پیش آیا۔ براہ کرم صفحہ دوبارہ لوڈ کریں۔';
      if (this.state.message.includes('Quota exceeded')) {
        friendly = 'آج کا ڈیٹا بیس کوٹہ مکمل ہو چکا ہے، کل دوبارہ بحال ہو جائے گا۔';
      } else if (this.state.message.includes('Missing or insufficient permissions')) {
        friendly = 'اس عمل کے لیے آپ کے اکاؤنٹ کو اجازت حاصل نہیں ہے۔';
      }
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F7F4EC] dark:bg-[#0D1715] p-6" dir="rtl">
          <div className="max-w-md w-full maktab-card-gold p-8 text-center">
            <AlertCircle className="w-10 h-10 text-[#9A3434] dark:text-[#F3B0B0] mx-auto mb-4" strokeWidth={1.5} />
            <h2 className="font-editorial text-2xl font-bold text-[#0B3D2E] dark:text-[#F2D58C] mb-2">
              عارضی فنی رکاوٹ
            </h2>
            <p className="text-sm text-[#52615B] dark:text-[#B5C4BE] leading-relaxed mb-6">{friendly}</p>
            <button
              onClick={() => window.location.reload()}
              className="maktab-btn-primary px-5 py-2.5 text-sm cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>صفحہ دوبارہ لوڈ کریں</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
