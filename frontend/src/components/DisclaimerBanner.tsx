import React from 'react';
import { AlertCircle, ShieldCheck } from 'lucide-react';

export function DisclaimerBanner({
  variant = 'ai',
  text,
}: {
  variant?: 'ai' | 'demo' | 'official';
  text: string;
}) {
  const styles =
    variant === 'demo'
      ? 'border-amber-200 bg-amber-50/90 text-amber-900'
      : variant === 'official'
      ? 'border-emerald-200 bg-emerald-50/80 text-emerald-900'
      : 'border-blue-200/80 bg-blue-50/70 text-[#142D50]';

  return (
    <div className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${styles}`}>
      {variant === 'official' ? (
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
      ) : (
        <AlertCircle className={`mt-0.5 h-4 w-4 shrink-0 ${variant === 'demo' ? 'text-[#F59E0B]' : 'text-[#2563EB]'}`} />
      )}
      <span>{text}</span>
    </div>
  );
}
