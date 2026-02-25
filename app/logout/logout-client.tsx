'use client';

import { useEffect, useRef } from 'react';
import { logoutAction } from 'app/actions/auth';

export default function LogoutClient() {
  const formRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    formRef.current?.requestSubmit();
  }, []);

  return (
    <div className="min-h-screen bg-black flex items-center justify-center px-4">
      <form ref={formRef} action={logoutAction} className="w-full max-w-sm">
        <div className="rounded-3xl border border-white/10 bg-white/5 backdrop-blur-xl px-6 py-8 text-center">
          <div className="text-white font-heading font-semibold text-lg">Signing out...</div>
          <button type="submit" className="sr-only">
            Sign out
          </button>
        </div>
      </form>
    </div>
  );
}

