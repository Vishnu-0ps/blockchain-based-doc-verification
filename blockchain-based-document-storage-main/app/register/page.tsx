'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function RegisterPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'student',
    organization: '',
    walletAddress: '',
    otp: '',
    collegeCode: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [collegeInfo, setCollegeInfo] = useState<any>(null);

  const handleCollegeCodeChange = async (code: string) => {
    setFormData({ ...formData, collegeCode: code });
    
    if (code.trim().length >= 3) {
      try {
        const response = await fetch(`/api/colleges/search?code=${encodeURIComponent(code)}`);
        if (response.ok) {
          const data = await response.json();
          setCollegeInfo(data.college);
          if (data.college) {
            setFormData(prev => ({ ...prev, organization: data.college.collegeName }));
          }
        } else {
          setCollegeInfo(null);
        }
      } catch (err) {
        console.error('Error fetching college:', err);
        setCollegeInfo(null);
      }
    } else {
      setCollegeInfo(null);
    }
  };

  const handleSendOTP = async () => {
    if (!formData.email) {
      setError('Please enter your email address');
      return;
    }

    if (!formData.collegeCode) {
      setError('Please enter your college code');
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
          purpose: 'register',
          collegeCode: formData.collegeCode
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to send OTP');
      }

      setOtpSent(true);
      setSuccess(data.message);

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
    setSuccess('');

    // Validate passwords match
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    // Validate password strength
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      setLoading(false);
      return;
    }

    // Validate OTP for issuers
    if (formData.role === 'issuer' && !formData.otp) {
      setError('Please enter the OTP sent to your email');
      setLoading(false);
      return;
    }

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          password: formData.password,
          role: formData.role,
          organization: formData.organization || undefined,
          walletAddress: formData.walletAddress || undefined,
          otp: formData.role === 'issuer' ? formData.otp : undefined,
          collegeCode: formData.role === 'issuer' ? formData.collegeCode : undefined
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Registration failed');
      }

      // Store token and user data
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));

      setSuccess(data.message);

      // Redirect after 2 seconds
      setTimeout(() => {
        if (data.user.role === 'issuer') {
          // Check if issuer is approved
          if (data.user.isApproved) {
            router.push('/issuer/dashboard');
          } else {
            router.push('/issuer/pending');
          }
        } else {
          // Redirect based on role
          switch (data.user.role) {
            case 'admin':
              router.push('/admin/dashboard');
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
        }
      }, 2000);

    } catch (err: any) {
      const errorMessage = err.message || 'Registration failed';
      setError(errorMessage);
      
      // Check if the error indicates user should login
      if (errorMessage.includes('already exists') || errorMessage.includes('login instead')) {
        // Show error for 2 seconds then redirect to login
        setTimeout(() => {
          router.push('/login');
        }, 2000);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Logo and Title */}
        <div className="text-center mb-8">
          <Link href="/" className="text-4xl font-bold text-indigo-600 inline-block mb-4">
            🎓 CertChain
          </Link>
          <h2 className="text-2xl font-bold text-gray-900">
            {formData.role === 'issuer' ? 'Issuer Login' : 'Create Your Account'}
          </h2>
          <p className="text-gray-600 mt-2">
            {formData.role === 'issuer' 
              ? 'Login with your institutional email' 
              : 'Join the blockchain certificate revolution'}
          </p>
        </div>

        {/* Registration Form */}
        <div className="bg-white rounded-lg shadow-xl p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Full Name *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="John Doe"
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email Address *
              </label>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="you@example.com"
                />
                {formData.role === 'issuer' && (
                  <button
                    type="button"
                    onClick={handleSendOTP}
                    disabled={sendingOtp || !formData.email || otpSent}
                    className="px-4 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition whitespace-nowrap"
                  >
                    {sendingOtp ? 'Sending...' : otpSent ? '✓ Sent' : 'Send OTP'}
                  </button>
                )}
              </div>
              {formData.role === 'issuer' && (
                <p className="text-xs text-gray-500 mt-1">
                  📧 Email domain must match your college's official email domain
                  {collegeInfo && ` (${collegeInfo.emailId.split('@')[1]})`}
                </p>
              )}
            </div>

            {/* OTP Input for Issuers */}
            {formData.role === 'issuer' && otpSent && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Enter OTP *
                </label>
                <input
                  type="text"
                  value={formData.otp}
                  onChange={(e) => setFormData({ ...formData, otp: e.target.value })}
                  required
                  maxLength={6}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent font-mono text-center text-2xl tracking-widest"
                  placeholder="000000"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Enter the 6-digit code sent to your email (check console for testing)
                </p>
              </div>
            )}

            {/* Role */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                I am a *
              </label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              >
                <option value="student">👨‍🎓 Student</option>
                <option value="issuer">🏫 Institution/College (Issuer)</option>
                <option value="recruiter">💼 Recruiter/Verifier</option>
              </select>
            </div>

            {/* Organization (for issuers) */}
            {formData.role === 'issuer' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    College Code *
                  </label>
                  <input
                    type="text"
                    value={formData.collegeCode}
                    onChange={(e) => handleCollegeCodeChange(e.target.value.toUpperCase())}
                    required
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent uppercase"
                    placeholder="e.g., 1401, AMJD"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Enter your college code from the approved list
                  </p>
                  {collegeInfo && (
                    <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                      <p className="text-sm font-semibold text-green-800">
                        ✓ {collegeInfo.collegeName}
                      </p>
                      <p className="text-xs text-green-600">
                        {collegeInfo.district} • {collegeInfo.emailId}
                      </p>
                    </div>
                  )}
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Institution/Organization Name *
                  </label>
                  <input
                    type="text"
                    value={formData.organization}
                    onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                    required
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="Auto-filled from college code"
                    disabled={!!collegeInfo}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Auto-filled based on college code
                  </p>
                </div>
              </>
            )}

            {/* Wallet Address (optional) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Ethereum Wallet Address (Optional)
              </label>
              <input
                type="text"
                value={formData.walletAddress}
                onChange={(e) => setFormData({ ...formData, walletAddress: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent font-mono text-sm"
                placeholder="0x..."
              />
              <p className="text-xs text-gray-500 mt-1">
                You can connect your MetaMask wallet later
              </p>
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Password *
              </label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="••••••••"
              />
              <p className="text-xs text-gray-500 mt-1">
                Minimum 6 characters
              </p>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Confirm Password *
              </label>
              <input
                type="password"
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="••••••••"
              />
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-800 text-sm">⚠️ {error}</p>
              </div>
            )}

            {/* Success Message */}
            {success && (
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-green-800 text-sm">✅ {success}</p>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition"
            >
              {loading 
                ? (formData.role === 'issuer' ? 'Logging in...' : 'Creating Account...') 
                : (formData.role === 'issuer' ? 'Login' : 'Create Account')}
            </button>
          </form>

          {/* Login Link */}
          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600">
              Already have an account?{' '}
              <Link href="/login" className="text-indigo-600 hover:text-indigo-800 font-semibold">
                Sign in here
              </Link>
            </p>
          </div>

          {/* Back to Home */}
          <div className="mt-4 text-center">
            <Link href="/" className="text-sm text-gray-500 hover:text-gray-700">
              ← Back to Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
