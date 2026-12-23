'use client';

import { useEffect, useState } from 'react';

export function BrandPreloader() {
  const [phase, setPhase] = useState<'loading' | 'leaving' | 'done'>('loading');

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setPhase('leaving');
      const doneTimer = window.setTimeout(() => setPhase('done'), 180);
      return () => window.clearTimeout(doneTimer);
    }

    const leaveTimer = window.setTimeout(() => setPhase('leaving'), 550);
    const doneTimer = window.setTimeout(() => setPhase('done'), 750);
    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  if (phase === 'done') return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[120] flex flex-col items-center justify-center bg-ivory transition-opacity duration-200 ease-out ${
        phase === 'leaving' ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="relative flex w-56 flex-col items-center sm:w-72 md:w-80">
        {/* Soft stone silhouette base + full-color transparent logo sweeping left-to-right */}
        <div className="relative w-full">
          <img
            src="/images/logo-wide-en.png"
            alt=""
            className="invisible block h-auto w-full select-none"
            draggable={false}
          />
          <div
            className="pointer-events-none absolute inset-0 bg-[#D9CEC4]"
            style={{
              WebkitMaskImage: 'url(/images/logo-wide-en-white.png)',
              maskImage: 'url(/images/logo-wide-en-white.png)',
              WebkitMaskSize: 'contain',
              maskSize: 'contain',
              WebkitMaskRepeat: 'no-repeat',
              maskRepeat: 'no-repeat',
              WebkitMaskPosition: 'center',
              maskPosition: 'center',
            }}
          />
          <img
            src="/images/logo-wide-en.png"
            alt="Pachhyauri"
            className="preloader-logo-fill pointer-events-none absolute inset-0 block h-full w-full select-none object-contain"
            draggable={false}
          />
        </div>

        {/* Subtle matching hairline progress bar */}
        <div className="mt-5 h-[2px] w-36 overflow-hidden rounded-full bg-stone-border sm:w-44">
          <div className="preloader-bar-fill h-full w-full origin-left bg-brand" />
        </div>
      </div>
    </div>
  );
}
