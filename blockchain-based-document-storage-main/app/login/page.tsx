'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    otp: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [requiresOTP, setRequiresOTP] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [otpSent, setOtpSent] = useState(false);

  const handleSendOTP = async () => {
    if (!formData.email) {
      setError('Please enter your email address');
      return;
    }

    setSendingOtp(true);
    setError('');

    try {
      const response = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.email,
          purpose: 'login'
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to send OTP');
      }

      setOtpSent(true);
      setError('');
      alert(data.message);

    } catch (err: any) {
      setError(err.message || 'Failed to send OTP');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
          otp: formData.otp || undefined
        })
      });

      const data = await response.json();

      if (!response.ok) {
        // Check if OTP is required
        if (data.requiresOTP) {
          setRequiresOTP(true);
          setError('OTP verification required. Please click "Send OTP" button.');
          setLoading(false);
          return;
        }
        throw new Error(data.error || 'Login failed');
      }

      // Store token and user data
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));

      // Redirect based on role
      switch (data.user.role) {
        case 'admin':
          router.push('/admin/dashboard');
          break;
        case 'issuer':
          router.push('/issuer/dashboard');
          break;
        case 'student':
          router.push('/student/dashboard');
          break;
        case 'recruiter':
          router.push('/verify');
          break;
        default:
          router.push('/');
      }

    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 relative overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-float"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-float" style={{animationDelay: '1s'}}></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-float" style={{animationDelay: '2s'}}></div>
      </div>

      <div className="max-w-md w-full relative z-10">
        {/* Logo and Title */}
        <div className="text-center mb-8 animate-fade-in">
          <Link href="/" className="inline-flex items-center space-x-3 group mb-6">
            <span className="text-5xl transform transition-transform group-hover:scale-110">🎓</span>
            <span className="text-4xl font-bold gradient-text">CertChain</span>
          </Link>
          <h2 className="text-3xl font-bold text-white mb-2">Welcome Back</h2>
          <p className="text-white/80">Sign in to your account</p>
        </div>

        {/* Login Form */}
        <div className="glass rounded-2xl shadow-2xl p-8 animate-scale-in">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Email */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">
                Email Address
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
                className="input"
                placeholder="you@example.com"
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">
                Password
              </label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required
                className="input"
                placeholder="••••••••"
              />
            </div>

            {/* OTP Section for Issuers */}
            {requiresOTP && (
              <>
                <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-xl animate-scale-in">
                  <p className="text-blue-900 text-sm mb-3 font-semibold flex items-center gap-2">
                    <span className="text-xl">🔐</span> Two-factor authentication required
                  </p>
                  <button
                    type="button"
                    onClick={handleSendOTP}
                    disabled={sendingOtp || otpSent}
                    className="btn btn-primary w-full"
                  >
                    {sendingOtp ? 'Sending OTP...' : otpSent ? '✓ OTP Sent' : 'Send OTP to Email'}
                  </button>
                </div>

                {otpSent && (
                  <div className="animate-slide-up">
                    <label className="block text-sm font-bold text-gray-700 mb-2">
                      Enter OTP
                    </label>
                    <input
                      type="text"
                      value={formData.otp}
                      onChange={(e) => setFormData({ ...formData, otp: e.target.value })}
                      required
                      maxLength={6}
                      className="input font-mono text-center text-3xl tracking-[0.5em]"
                      placeholder="000000"
                    />
                    <p className="text-xs text-gray-600 mt-2 text-center">
                      Enter the 6-digit code sent to your email
                    </p>
                  </div>
                )}
              </>
            )}

            {/* Error Message */}
            {error && (
              <div className="p-4 bg-red-50 border-2 border-red-200 rounded-xl animate-scale-in">
                <p className="text-red-800 text-sm font-semibold flex items-center gap-2">
                  <span>⚠️</span> {error}
                </p>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary w-full text-lg"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="animate-spin">⏳</span> Signing in...
                </span>
              ) : 'Sign In'}
            </button>
          </form>

          {/* Demo Credentials */}
          <div className="mt-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-100">
            <p className="text-sm font-bold text-blue-900 mb-2">🎯 Demo Credentials:</p>
            <p className="text-xs text-blue-700 font-mono bg-white px-3 py-2 rounded">
              Admin: admin@certchain.com / admin123
            </p>
          </div>

          {/* Register Link */}
          <div className="mt-6 text-center">
            <p className="text-sm text-gray-700">
              Don't have an account?{' '}
              <Link href="/register" className="font-bold gradient-text hover:underline">
                Register here
              </Link>
            </p>
          </div>

          {/* Quick Links */}
          <div className="mt-6 pt-6 border-t-2 border-gray-100">
            <p className="text-xs text-gray-600 text-center mb-3 font-semibold">Quick Access:</p>
            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/verify"
                className="text-center py-3 px-4 bg-gradient-to-r from-purple-100 to-blue-100 text-gray-800 rounded-lg hover:from-purple-200 hover:to-blue-200 text-sm font-semibold transition-all transform hover:scale-105"
              >
                Verify Certificate
              </Link>
              <Link
                href="/"
                className="text-center py-3 px-4 bg-gradient-to-r from-purple-100 to-blue-100 text-gray-800 rounded-lg hover:from-purple-200 hover:to-blue-200 text-sm font-semibold transition-all transform hover:scale-105"
              >
                Back to Home
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
