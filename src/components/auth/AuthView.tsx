import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

interface AuthViewProps {
  onAuthSuccess: () => void;
}

export const AuthView: React.FC<AuthViewProps> = ({ onAuthSuccess }) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const searchParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const authError =
      searchParams.get('error_description') ||
      hashParams.get('error_description') ||
      searchParams.get('error') ||
      hashParams.get('error');
    return authError ? decodeURIComponent(authError.replace(/\+/g, ' ')) : null;
  });
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  // Clean auth error query/hash parameters from the URL bar once captured
  useEffect(() => {
    if (errorMessage && (window.location.search.includes('error') || window.location.hash.includes('error'))) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [errorMessage]);

  const handleGoogleSignIn = async () => {
    if (!supabase) {
      setErrorMessage('Supabase is not configured. Check environment credentials.');
      return;
    }

    setGoogleLoading(true);
    setErrorMessage(null);
    setInfoMessage(null);

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin
        }
      });

      if (error) {
        throw error;
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Google sign-in failed. Verify Google OAuth is enabled in Supabase.');
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) {
      setErrorMessage('Supabase is not configured. Check environment credentials.');
      return;
    }

    if (!email.trim() || !password.trim()) {
      setErrorMessage('Please provide both email and password.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    setInfoMessage(null);

    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password: password.trim(),
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              display_name: displayName.trim() || 'Trader'
            }
          }
        });

        if (error) {
          throw error;
        }

        if (data.user) {
          // Create initial user profile record in public.profiles
          await supabase.from('profiles').upsert({
            id: data.user.id,
            email: data.user.email,
            display_name: displayName.trim() || 'Trader',
            total_capital: 0,
            default_risk_percentage: 1.5,
            brokerage_type: 'FIXED',
            brokerage_value: 20
          });

          if (data.session) {
            onAuthSuccess();
          } else {
            setInfoMessage('Account created! If confirmation is required, please check your email or proceed to sign in.');
            setMode('signin');
          }
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: password.trim()
        });

        if (error) {
          throw error;
        }

        if (data.session) {
          onAuthSuccess();
        }
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col justify-center items-center px-4 font-mono select-none">
      <div className="w-full max-w-md bg-black border border-neutral-800 p-6 sm:p-8 shadow-2xl relative">
        {/* Brand Banner */}
        <div className="border-b border-neutral-900 pb-4 mb-6">
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 bg-turbo inline-block animate-pulse shadow-[0_0_10px_#00E5FF]" />
            <h1 className="text-sm font-bold tracking-widest text-white uppercase">
              GTF SWING OS // <span className="text-turbo">AUTH TERMINAL</span>
            </h1>
          </div>
          <p className="text-[11px] text-neutral-500 uppercase tracking-wider mt-1">
            Personal Indian Equity Swing Journal &amp; Zone Execution System
          </p>
        </div>

        {/* Tab Toggle: Sign In vs Sign Up */}
        <div className="grid grid-cols-2 gap-1 mb-6 border border-neutral-900 bg-neutral-950 p-1 text-xs">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setErrorMessage(null);
              setInfoMessage(null);
            }}
            className={`py-1.5 font-bold transition cursor-pointer text-center ${
              mode === 'signin'
                ? 'bg-turbo text-black shadow-[0_0_10px_rgba(0,229,255,0.25)]'
                : 'text-neutral-400 hover:text-turbo'
            }`}
          >
            [SIGN IN]
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setErrorMessage(null);
              setInfoMessage(null);
            }}
            className={`py-1.5 font-bold transition cursor-pointer text-center ${
              mode === 'signup'
                ? 'bg-turbo text-black shadow-[0_0_10px_rgba(0,229,255,0.25)]'
                : 'text-neutral-400 hover:text-turbo'
            }`}
          >
            [CREATE ACCOUNT]
          </button>
        </div>

        {/* Status / Error Alerts */}
        {errorMessage && (
          <div className="border border-red-900/60 bg-red-950/30 text-red-400 p-3 text-xs mb-4">
            <span className="font-bold">[ERROR]:</span> {errorMessage}
          </div>
        )}

        {infoMessage && (
          <div className="border border-neutral-700 bg-neutral-950 text-white p-3 text-xs mb-4">
            <span className="font-bold">[NOTICE]:</span> {infoMessage}
          </div>
        )}

        {/* Auth Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {mode === 'signup' && (
            <div>
              <label className="block text-neutral-400 uppercase text-[10px] tracking-wider mb-1">
                TRADER NAME
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Yash"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 focus:border-turbo px-3 py-2 text-white outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-neutral-400 uppercase text-[10px] tracking-wider mb-1">
              EMAIL ADDRESS
            </label>
            <input
              type="email"
              required
              placeholder="trader@domain.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-800 focus:border-turbo px-3 py-2 text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-neutral-400 uppercase text-[10px] tracking-wider mb-1">
              PASSWORD
            </label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-800 focus:border-turbo px-3 py-2 text-white outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="w-full py-2.5 bg-turbo text-black hover:bg-turbo-neon font-bold uppercase tracking-wider text-xs transition cursor-pointer mt-2 disabled:opacity-50 shadow-[0_0_15px_rgba(0,229,255,0.35)]"
          >
            {loading
              ? '[AUTHENTICATING...]'
              : mode === 'signin'
              ? 'ACCESS TERMINAL'
              : 'REGISTER NEW USER'}
          </button>
        </form>

        {/* OAuth Divider */}
        <div className="my-5 flex items-center">
          <div className="flex-1 border-t border-neutral-900" />
          <span className="px-3 text-[10px] text-neutral-600 uppercase tracking-widest">OR</span>
          <div className="flex-1 border-t border-neutral-900" />
        </div>

        {/* Google OAuth Button */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading || googleLoading}
          className="w-full py-2.5 bg-neutral-950 text-white border border-neutral-800 hover:border-turbo hover:text-turbo font-bold uppercase tracking-wider text-xs transition cursor-pointer disabled:opacity-50 flex items-center justify-center space-x-2.5"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M12 5.04c1.94 0 3.51.68 4.75 1.81l3.48-3.48C18.08 1.49 15.27.36 12 .36 7.36.36 3.36 3.01 1.41 6.89l4.06 3.15C6.43 7.12 8.99 5.04 12 5.04z"
            />
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.79-.07-1.55-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.73 2.9c2.18-2.01 3.69-4.97 3.69-8.72z"
            />
            <path
              fill="#FBBC05"
              d="M5.47 14.04c-.24-.71-.38-1.47-.38-2.25s.14-1.54.38-2.25L1.41 6.39C.51 8.18 0 10.2 0 12.29s.51 4.11 1.41 5.9l4.06-4.15z"
            />
            <path
              fill="#34A853"
              d="M12 23.64c3.24 0 5.95-1.07 7.93-2.9l-3.73-2.9c-1.07.72-2.45 1.15-4.2 1.15-3.01 0-5.57-2.08-6.53-4.95l-4.06 3.15C3.36 21.01 7.36 23.64 12 23.64z"
            />
          </svg>
          <span>{googleLoading ? '[REDIRECTING TO GOOGLE...]' : 'CONTINUE WITH GOOGLE'}</span>
        </button>

        {/* Footer info */}
        <div className="mt-6 pt-4 border-t border-neutral-900 text-[10px] text-neutral-600 flex items-center justify-between">
          <span>SUPABASE CLOUD POSTGRESQL</span>
          <span>BLANK DATA STATE</span>
        </div>
      </div>
    </div>
  );
};
