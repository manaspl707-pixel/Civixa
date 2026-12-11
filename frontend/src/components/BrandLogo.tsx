import React from 'react';

export function BrandLogo({ darkText = true, size = 'md' }: { darkText?: boolean; size?: 'sm' | 'md' | 'lg' }) {
  const iconSize = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconSize} relative flex items-center justify-center rounded-xl bg-[#142D50] shadow-sm ring-1 ring-white/10`}
      >
        <svg viewBox="0 0 36 36" className="h-5 w-5" fill="none" aria-hidden="true">
          <path
            d="M18 4L30 10V18C30 25.18 24.84 31.42 18 33C11.16 31.42 6 25.18 6 18V10L18 4Z"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="17" r="4.5" fill="#2563EB" stroke="#FFFFFF" strokeWidth="1.8" />
          <path d="M18 8.5V12.5M25.5 17H22.5M10.5 17H13.5" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#F59E0B] ring-2 ring-white" />
      </div>
      <div className="flex flex-col leading-none">
        <span className={`${textSize} font-extrabold tracking-tight ${darkText ? 'text-[#142D50]' : 'text-white'}`}>
          CIVIXA <span className="text-[#2563EB]">AI</span>
        </span>
        <span className={`text-[10px] font-medium tracking-wide ${darkText ? 'text-[#64748B]' : 'text-slate-300'}`}>
          DIGITAL CITIZEN GUIDE
        </span>
      </div>
    </div>
  );
}
