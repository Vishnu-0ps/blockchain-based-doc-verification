'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'institution' | 'student' | 'recruiter'>('institution');
  
  // Institution state
  const [institutionData, setInstitutionData] = useState({
    collegeCode: '',
    email: '',
    name: '',
    password: '',
    otp: ''
  });
  const [collegeInfo, setCollegeInfo] = useState<any>(null);
  const [institutionStep, setInstitutionStep] = useState<'form' | 'otp'>('form');
  const [institutionLoading, setInstitutionLoading] = useState(false);
  const [institutionError, setInstitutionError] = useState('');

  // Student state
  const [studentData, setStudentData] = useState({
    emailOrId: '',
    password: ''
  });
  const [studentLoading, setStudentLoading] = useState(false);
  const [studentError, setStudentError] = useState('');

  // Recruiter state
  const [recruiterMode, setRecruiterMode] = useState<'login' | 'register'>('login');
  const [recruiterData, setRecruiterData] = useState({
    email: '',
    password: '',
    name: ''
  });
  const [recruiterLoading, setRecruiterLoading] = useState(false);
  const [recruiterError, setRecruiterError] = useState('');

  // Institution handlers
  const handleCollegeCodeChange = (code: string) => {
    setInstitutionData({ ...institutionData, collegeCode: code });
    // Clear college info when code changes
    if (collegeInfo) {
      setCollegeInfo(null);
    }
  };

  const handleVerifyCollege = async () => {
    const code = institutionData.collegeCode.trim();
    if (!code) {
      setInstitutionError('Please enter a college code');
      return;
    }
    
    setInstitutionError('');
    setInstitutionLoading(true);
    
    try {
      const response = await fetch(`/api/colleges/search?code=${encodeURIComponent(code)}`);
      if (response.ok) {
        const data = await response.json();
        setCollegeInfo(data.college);
      } else {
        setCollegeInfo(null);
        setInstitutionError('College not found. Please check the code.');
      }
    } catch (err) {
      setCollegeInfo(null);
      setInstitutionError('Failed to verify college code.');
    } finally {
      setInstitutionLoading(false);
    }
  };

  const handleInstitutionSendOTP = async () => {
    setInstitutionError('');
    setInstitutionLoading(true);

    try {
      const response = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: institutionData.email,
          purpose: 'register',
          collegeCode: institutionData.collegeCode,
          role: 'issuer'
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setInstitutionStep('otp');
    } catch (err: any) {
      setInstitutionError(err.message);
    } finally {
      setInstitutionLoading(false);
    }
  };

  const handleInstitutionSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setInstitutionError('');
    setInstitutionLoading(true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: institutionData.email,
          password: institutionData.password,
          name: institutionData.name,
          role: 'issuer',
          collegeCode: institutionData.collegeCode,
          organization: collegeInfo?.collegeName,
          otp: institutionData.otp
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      router.push('/issuer/pending');
    } catch (err: any) {
      setInstitutionError(err.message);
    } finally {
      setInstitutionLoading(false);
    }
  };

  // Student handlers
  const handleStudentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setStudentError('');
    setStudentLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: studentData.emailOrId,
          password: studentData.password
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      router.push('/student/dashboard');
    } catch (err: any) {
      setStudentError(err.message);
    } finally {
      setStudentLoading(false);
    }
  };

  // Recruiter handlers
  const handleRecruiterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecruiterError('');
    setRecruiterLoading(true);

    try {
      const endpoint = recruiterMode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const body = recruiterMode === 'register' 
        ? {
            email: recruiterData.email,
            password: recruiterData.password,
            name: recruiterData.name,
            role: 'recruiter'
          }
        : {
            email: recruiterData.email,
            password: recruiterData.password
          };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      router.push('/verify');
    } catch (err: any) {
      setRecruiterError(err.message);
    } finally {
      setRecruiterLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Navigation */}
      <nav className="bg-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <span className="text-2xl font-bold text-indigo-600">🎓 CertChain</span>
            </div>
            <div className="flex items-center space-x-4">
              <Link href="/verify" className="text-gray-700 hover:text-indigo-600 px-3 py-2 rounded-md text-sm font-medium">
                Verify Certificate
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl">
            Blockchain-Based
            <span className="text-indigo-600"> Certificate Verification</span>
          </h1>
          <p className="mt-4 text-lg text-gray-600 max-w-3xl mx-auto">
            Secure, transparent, and tamper-proof certificate management
          </p>
        </div>

        {/* Three Authentication Boxes */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Institution Box */}
          <div className={`bg-white p-6 rounded-lg shadow-xl transition-all ${activeTab === 'institution' ? 'ring-4 ring-indigo-500' : ''}`}>
            <div className="text-center mb-6">
              <div className="text-5xl mb-3">🏫</div>
              <h3 className="text-2xl font-bold text-gray-900">Institutions</h3>
              <p className="text-sm text-gray-600 mt-2">Sign up with college code</p>
            </div>

            {institutionStep === 'form' ? (
              <form onSubmit={handleInstitutionSendOTP} className="space-y-4">
                <div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={institutionData.collegeCode}
                      onChange={(e) => handleCollegeCodeChange(e.target.value.toUpperCase())}
                      placeholder="College Code"
                      required
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm uppercase"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyCollege}
                      disabled={institutionLoading || !institutionData.collegeCode.trim()}
                      className="px-4 py-2 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 disabled:bg-gray-100 disabled:text-gray-400 text-sm font-medium"
                    >
                      Verify
                    </button>
                  </div>
                  {collegeInfo && (
                    <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded text-xs">
                      <p className="font-semibold text-green-800">✓ {collegeInfo.collegeName}</p>
                    </div>
                  )}
                </div>

                <input
                  type="text"
                  value={institutionData.name}
                  onChange={(e) => setInstitutionData({ ...institutionData, name: e.target.value })}
                  placeholder="Your Full Name"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm"
                />

                <input
                  type="email"
                  value={institutionData.email}
                  onChange={(e) => setInstitutionData({ ...institutionData, email: e.target.value })}
                  placeholder="Official College Email"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm"
                />

                <input
                  type="password"
                  value={institutionData.password}
                  onChange={(e) => setInstitutionData({ ...institutionData, password: e.target.value })}
                  placeholder="Create Password"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm"
                />

                {institutionError && (
                  <p className="text-xs text-red-600">{institutionError}</p>
                )}

                <button
                  type="button"
                  onClick={handleInstitutionSendOTP}
                  disabled={institutionLoading || !collegeInfo}
                  className="w-full bg-indigo-600 text-white py-2 rounded-lg font-semibold hover:bg-indigo-700 disabled:bg-gray-300 text-sm"
                >
                  {institutionLoading ? 'Sending...' : 'Send OTP'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleInstitutionSignup} className="space-y-4">
                <div>
                  <input
                    type="text"
                    value={institutionData.otp}
                    onChange={(e) => setInstitutionData({ ...institutionData, otp: e.target.value })}
                    placeholder="Enter 6-digit OTP"
                    maxLength={6}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 text-center text-lg tracking-widest"
                  />
                  <p className="text-xs text-gray-500 mt-1 text-center">Check your email for OTP</p>
                </div>

                {institutionError && (
                  <p className="text-xs text-red-600">{institutionError}</p>
                )}

                <div className="space-y-2">
                  <button
                    type="submit"
                    disabled={institutionLoading}
                    className="w-full bg-indigo-600 text-white py-2 rounded-lg font-semibold hover:bg-indigo-700 disabled:bg-gray-300 text-sm"
                  >
                    {institutionLoading ? 'Verifying...' : 'Sign Up'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setInstitutionStep('form')}
                    className="w-full text-gray-600 text-xs hover:text-indigo-600"
                  >
                    ← Back
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Student Box */}
          <div className={`bg-white p-6 rounded-lg shadow-xl transition-all ${activeTab === 'student' ? 'ring-4 ring-green-500' : ''}`}>
            <div className="text-center mb-6">
              <div className="text-5xl mb-3">👨‍🎓</div>
              <h3 className="text-2xl font-bold text-gray-900">Students</h3>
              <p className="text-sm text-gray-600 mt-2">Login to your account</p>
            </div>

            <form onSubmit={handleStudentLogin} className="space-y-4">
              <input
                type="text"
                value={studentData.emailOrId}
                onChange={(e) => setStudentData({ ...studentData, emailOrId: e.target.value })}
                placeholder="Email or Student ID"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 text-sm"
              />

              <input
                type="password"
                value={studentData.password}
                onChange={(e) => setStudentData({ ...studentData, password: e.target.value })}
                placeholder="Password"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 text-sm"
              />

              {studentError && (
                <p className="text-xs text-red-600">{studentError}</p>
              )}

              <button
                type="submit"
                disabled={studentLoading}
                className="w-full bg-green-600 text-white py-2 rounded-lg font-semibold hover:bg-green-700 disabled:bg-gray-300 text-sm"
              >
                {studentLoading ? 'Logging in...' : 'Login'}
              </button>

              <p className="text-xs text-center text-gray-500">
                No account? Contact your institution
              </p>
            </form>
          </div>

          {/* Recruiter Box */}
          <div className={`bg-white p-6 rounded-lg shadow-xl transition-all ${activeTab === 'recruiter' ? 'ring-4 ring-purple-500' : ''}`}>
            <div className="text-center mb-6">
              <div className="text-5xl mb-3">💼</div>
              <h3 className="text-2xl font-bold text-gray-900">Recruiters</h3>
              <div className="flex justify-center gap-2 mt-3">
                <button
                  onClick={() => {
                    setRecruiterMode('login');
                    setRecruiterError('');
                  }}
                  className={`px-3 py-1 rounded text-xs font-semibold ${recruiterMode === 'login' ? 'bg-purple-600 text-white' : 'bg-gray-200 text-gray-700'}`}
                >
                  Login
                </button>
                <button
                  onClick={() => {
                    setRecruiterMode('register');
                    setRecruiterError('');
                  }}
                  className={`px-3 py-1 rounded text-xs font-semibold ${recruiterMode === 'register' ? 'bg-purple-600 text-white' : 'bg-gray-200 text-gray-700'}`}
                >
                  Register
                </button>
              </div>
            </div>

            <form onSubmit={handleRecruiterSubmit} className="space-y-4">
              {recruiterMode === 'register' && (
                <input
                  type="text"
                  value={recruiterData.name}
                  onChange={(e) => setRecruiterData({ ...recruiterData, name: e.target.value })}
                  placeholder="Full Name"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 text-sm"
                />
              )}

              <input
                type="email"
                value={recruiterData.email}
                onChange={(e) => setRecruiterData({ ...recruiterData, email: e.target.value })}
                placeholder="Email Address"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 text-sm"
              />

              <input
                type="password"
                value={recruiterData.password}
                onChange={(e) => setRecruiterData({ ...recruiterData, password: e.target.value })}
                placeholder="Password"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 text-sm"
              />

              {recruiterError && (
                <p className="text-xs text-red-600">{recruiterError}</p>
              )}

              <button
                type="submit"
                disabled={recruiterLoading}
                className="w-full bg-purple-600 text-white py-2 rounded-lg font-semibold hover:bg-purple-700 disabled:bg-gray-300 text-sm"
              >
                {recruiterLoading ? (recruiterMode === 'register' ? 'Signing up...' : 'Logging in...') : (recruiterMode === 'register' ? 'Sign Up' : 'Login')}
              </button>
            </form>
          </div>
        </div>

        {/* Features */}
        <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white p-6 rounded-lg shadow-lg">
            <div className="text-4xl mb-4">🏫</div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">For Institutions</h3>
            <p className="text-gray-600">
              Issue certificates in bulk, manage revocations, and maintain complete transparency 
              with blockchain-backed authenticity.
            </p>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow-lg">
            <div className="text-4xl mb-4">👨‍🎓</div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">For Students</h3>
            <p className="text-gray-600">
              Access your verified certificates anytime, share them instantly with QR codes, 
              and prove authenticity to recruiters.
            </p>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow-lg">
            <div className="text-4xl mb-4">💼</div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">For Recruiters</h3>
            <p className="text-gray-600">
              Verify certificates in seconds, detect forgeries instantly, and perform 
              bulk verification for hundreds of candidates.
            </p>
          </div>
        </div>

        {/* Stats */}
        <div className="mt-20 bg-white rounded-lg shadow-lg p-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-4xl font-bold text-indigo-600">100%</div>
              <div className="text-gray-600 mt-2">Tamper-Proof</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-indigo-600">&lt;2s</div>
              <div className="text-gray-600 mt-2">Verification Time</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-indigo-600">∞</div>
              <div className="text-gray-600 mt-2">Lifetime Validity</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-indigo-600">🔗</div>
              <div className="text-gray-600 mt-2">Blockchain Secured</div>
            </div>
          </div>
        </div>

        {/* How It Works */}
        <div className="mt-20">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">How It Works</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="bg-indigo-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-indigo-600">1</span>
              </div>
              <h4 className="font-semibold text-gray-900 mb-2">Institution Registers</h4>
              <p className="text-gray-600 text-sm">Admin verifies and approves institutions from whitelist</p>
            </div>
            
            <div className="text-center">
              <div className="bg-indigo-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-indigo-600">2</span>
              </div>
              <h4 className="font-semibold text-gray-900 mb-2">Issue Certificates</h4>
              <p className="text-gray-600 text-sm">Upload PDF, generate hash, store on blockchain</p>
            </div>
            
            <div className="text-center">
              <div className="bg-indigo-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-indigo-600">3</span>
              </div>
              <h4 className="font-semibold text-gray-900 mb-2">Student Receives</h4>
              <p className="text-gray-600 text-sm">Get certificate with embedded QR code for verification</p>
            </div>
            
            <div className="text-center">
              <div className="bg-indigo-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-indigo-600">4</span>
              </div>
              <h4 className="font-semibold text-gray-900 mb-2">Instant Verification</h4>
              <p className="text-gray-600 text-sm">Anyone can verify authenticity in under 2 seconds</p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-gray-900 text-white mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center">
            <p className="text-gray-400">
              © 2026 CertChain - Blockchain Certificate Verification System
            </p>
            <p className="text-gray-500 text-sm mt-2">
              Powered by Ethereum • Built for Hackathon Excellence
            </p>
          </div>
        </div>
      </footer>
    </main>
  );
}
