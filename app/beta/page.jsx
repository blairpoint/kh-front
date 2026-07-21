'use client';

import { useEffect } from 'react';

export default function BetaPage() {
  useEffect(() => {
    // Perform redirection to Spotlight's beta registration form
    window.location.href = 'https://dev.spotlightnz.com/?form=beta';
  }, []);

  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center text-slate-400">
      <div className="text-center space-y-4">
        <div className="w-12 h-12 border-2 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
        <p className="font-mono text-sm">Redirecting you to Beta Test Registration...</p>
      </div>
    </div>
  );
}
