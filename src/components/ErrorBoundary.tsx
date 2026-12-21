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
        <div className="min-h-screen flex items-center justify-center bg-[#F6F4EE] p-6" dir="rtl">
          <div className="max-w-md w-full bg-white border border-[#DED9CC] rounded-xl p-8 text-center">
            <AlertCircle className="w-10 h-10 text-[#9A3434] mx-auto mb-4" strokeWidth={1.5} />
            <h2 className="font-editorial text-2xl font-bold text-[#1A211F] mb-2">
              عارضی فنی رکاوٹ
            </h2>
            <p className="text-sm text-[#525E59] leading-relaxed mb-6">{friendly}</p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0F3D34] text-white text-sm font-medium rounded-lg hover:bg-[#175246] transition-colors cursor-pointer"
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
