import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, UtensilsCrossed } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LoadingSpinner } from '../components/LoadingSpinner';

export function AuthCallbackPage() {
  const { handleGoogleAuthCallback } = useApp();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      const res = await handleGoogleAuthCallback();
      if (!active) return;
      if (res.status === 'AUTHENTICATED') {
        navigate('/', { replace: true });
      } else if (res.status === 'NEEDS_REGISTRATION') {
        navigate('/register?google=1', { replace: true });
      } else {
        setError(res.message || 'Could not complete Google authentication.');
      }
    })();
    return () => {
      active = false;
    };
  }, [handleGoogleAuthCallback, navigate]);

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl border border-gray-100 bg-white p-8 text-center shadow-xl">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-swiggy-orange text-white shadow">
          <UtensilsCrossed className="h-6 w-6" />
        </div>

        {error ? (
          <div className="mt-5 space-y-4">
            <div className="flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <Link
              to="/login"
              className="inline-block rounded-xl bg-swiggy-orange px-5 py-2.5 text-xs font-bold text-white"
            >
              Back to Login
            </Link>
          </div>
        ) : (
          <div className="mt-4">
            <h1 className="text-lg font-extrabold text-swiggy-dark">
              Verifying Google Account...
            </h1>
            <p className="mt-1 text-xs text-swiggy-muted">
              Checking your campus student profile with Supabase Auth.
            </p>
            <LoadingSpinner label="Completing sign-in..." />
          </div>
        )}
      </div>
    </div>
  );
}
