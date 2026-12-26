'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getPublicApiBase } from '@/lib/api';
import { ADMIN_TOKEN_KEY } from '@/lib/admin-api';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${getPublicApiBase()}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as {
        accessToken?: string;
        message?: string;
      };
      if (!res.ok || !data.accessToken) {
        throw new Error(data.message || 'Invalid credentials');
      }
      localStorage.setItem(ADMIN_TOKEN_KEY, data.accessToken);
      router.push('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-espresso px-4 py-12 text-ivory">
      <div className="w-full max-w-md border border-gold/25 bg-espresso-deep p-8 shadow-2xl">
        <div className="text-center">
          <div className="mx-auto mb-5 flex items-center justify-center">
            <img
              src="/images/logo-wide-en-white.png"
              alt="Pachhyauri"
              className="h-12 w-auto max-w-[240px] object-contain"
            />
          </div>
          <h1 className="font-serif text-4xl font-normal text-ivory">
            Admin Sign In
          </h1>
        </div>

        <form onSubmit={handleLogin} className="mt-8 space-y-4">
          <div>
            <label className="text-[10px] uppercase tracking-[0.18em] text-ivory/60">
              Email Address
            </label>
            <input
              type="email"
              required
              placeholder="Enter admin email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full border border-ivory/20 bg-espresso px-3.5 py-2.5 text-sm text-ivory placeholder:text-ivory/35 focus:border-gold focus:outline-none"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-[0.18em] text-ivory/60">
              Password
            </label>
            <input
              type="password"
              required
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full border border-ivory/20 bg-espresso px-3.5 py-2.5 text-sm text-ivory placeholder:text-ivory/35 focus:border-gold focus:outline-none"
            />
          </div>

          {error ? (
            <p className="border border-red-400/40 bg-red-950/40 px-3 py-2 text-xs text-red-200">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-brand px-4 py-3 text-xs font-medium uppercase tracking-[0.16em] text-ivory transition hover:bg-brand-light disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Sign In to Dashboard'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link href="/" className="text-xs text-gold-soft hover:underline">
            &larr; Return to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
