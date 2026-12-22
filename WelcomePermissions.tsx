import { useState } from 'react';
import { Bell, MapPin, Camera, ShieldCheck, ArrowLeft } from 'lucide-react';
import { ensureNotificationPermission } from '@/lib/geo';

export function WelcomePermissions({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);
  const [granted, setGranted] = useState<Record<string, boolean>>({});

  const steps = [
    {
      icon: Bell,
      title: 'الإشعارات',
      body: 'نستخدم الإشعارات لإبلاغك بتأكيد حجزك والعروض الجديدة وتنبيهك عند اقترابك من الاستيديو. يمكنك رفضها والاستمرار بحرية.',
      action: async () => {
        const ok = await ensureNotificationPermission();
        setGranted((g) => ({ ...g, notifications: ok }));
      },
    },
    {
      icon: MapPin,
      title: 'الموقع',
      body: 'نطلب إذن الموقع لتسهيل اختيار عنوان التصوير الخارجي وتنبيهك عند وصولك لمسافة 100 متر من الاستيديو. رفض الإذن لا يمنعك من أي وظيفة أساسية.',
      action: async () => {
        setGranted((g) => ({ ...g, location: true }));
        if ('geolocation' in navigator) {
          navigator.geolocation.getCurrentPosition(
            () => setGranted((g) => ({ ...g, location: true })),
            () => setGranted((g) => ({ ...g, location: false })),
            { timeout: 8000 }
          );
        }
      },
    },
    {
      icon: Camera,
      title: 'الكاميرا',
      body: 'تحتاج قراءة بطاقة العميل QR إلى إذن الكاميرا. يمكنك رفضه وإدخال اسمك ورقم هاتفك يدويًا بدلًا من ذلك.',
      action: async () => {
        setGranted((g) => ({ ...g, camera: true }));
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: true });
          stream.getTracks().forEach((t) => t.stop());
        } catch {
          setGranted((g) => ({ ...g, camera: false }));
        }
      },
    },
  ];

  const StepIcon = steps[step].icon;
  const isLast = step === steps.length - 1;

  const finish = () => {
    localStorage.setItem('playfocus_welcome_done', '1');
    onDone();
  };

  return (
    <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-[#0a0118] px-6 text-center">
      <div className="flex items-center gap-2 mb-8">
        <ShieldCheck size={22} className="text-fuchsia-400" />
        <p className="text-sm font-bold text-violet-200">أذونات التطبيق</p>
      </div>

      <div className="card w-full max-w-sm space-y-4 p-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-fuchsia-600 to-violet-600">
          <StepIcon size={30} className="text-white" />
        </div>
        <h2 className="text-xl font-black text-white">{steps[step].title}</h2>
        <p className="text-sm leading-relaxed text-violet-200">{steps[step].body}</p>

        <div className="flex justify-center gap-1.5">
          {steps.map((_, i) => (
            <span key={i} className={`h-2 rounded-full transition-all ${i === step ? 'w-6 bg-fuchsia-500' : 'w-2 bg-white/20'}`} />
          ))}
        </div>

        <div className="flex gap-2">
          <button
            onClick={async () => {
              await steps[step].action();
              if (isLast) finish();
              else setStep(step + 1);
            }}
            className="btn-primary flex flex-1 items-center justify-center gap-1 text-sm"
          >
            {isLast ? 'بدء الاستخدام' : 'أوافق'}
            {isLast && <ArrowLeft size={15} />}
          </button>
          {step < steps.length - 1 && (
            <button onClick={() => setStep(step + 1)} className="btn-ghost text-sm">رفض وتخطي</button>
          )}
        </div>
        <button onClick={finish} className="text-[11px] text-violet-400 underline">
          تخطي الكل ودخول التطبيق
        </button>
      </div>
    </div>
  );
}
