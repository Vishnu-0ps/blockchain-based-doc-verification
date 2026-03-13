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
          purpose: 'login',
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

  const handleInstitutionLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setInstitutionError('');
    setInstitutionLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: institutionData.email,
          password: institutionData.password,
          otp: institutionData.otp,
          requireOTP: true
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      
      // Redirect based on approval status
      if (data.user.isApproved) {
        router.push('/issuer/dashboard');
      } else {
        router.push('/issuer/pending');
      }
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
    <main className="min-h-screen">
      {/* Hero Section with Animated Background */}
      <div className="relative overflow-hidden">
        {/* Animated Background Shapes */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-float"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-float" style={{animationDelay: '1s'}}></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-float" style={{animationDelay: '2s'}}></div>
        </div>

        {/* Navigation */}
        <nav className="relative glass">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-20">
              <Link href="/" className="flex items-center space-x-3 group">
                <div className="text-4xl transform transition-transform group-hover:scale-110">🎓</div>
                <span className="text-3xl font-bold gradient-text">CertChain</span>
              </Link>
              <div className="flex items-center space-x-6">
                <Link href="/verify" className="text-gray-700 hover:text-purple-600 px-4 py-2 rounded-lg text-sm font-semibold transition-all hover:bg-white/50">
                  Verify Certificate
                </Link>
                <Link href="/login" className="btn btn-primary text-sm">
                  Sign In
                </Link>
              </div>
            </div>
          </div>
        </nav>

        {/* Hero Content */}
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center animate-fade-in">
            <h1 className="text-6xl font-extrabold text-white sm:text-7xl md:text-8xl mb-6">
              Blockchain-Powered
              <span className="block bg-white text-transparent bg-clip-text">Certificate Verification</span>
            </h1>
            <p className="mt-6 text-xl text-white/90 max-w-3xl mx-auto leading-relaxed">
              Secure, transparent, and tamper-proof certificate management powered by Ethereum blockchain
            </p>
            <div className="mt-10 flex justify-center gap-4">
              <a href="#get-started" className="btn btn-primary text-lg px-8">
                Get Started
              </a>
              <Link href="/verify" className="btn btn-secondary text-lg px-8">
                Verify Now
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="py-20 bg-white/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16 animate-slide-up">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Why Choose CertChain?</h2>
            <p className="text-xl text-gray-600">The future of credential verification is here</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="card card-hover animate-scale-in">
              <div className="text-5xl mb-4">🔒</div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3">Tamper-Proof</h3>
              <p className="text-gray-600 leading-relaxed">
                Every certificate is cryptographically secured on the blockchain, making forgery impossible
              </p>
            </div>
            
            <div className="card card-hover animate-scale-in" style={{animationDelay: '0.1s'}}>
              <div className="text-5xl mb-4">⚡</div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3">Instant Verification</h3>
              <p className="text-gray-600 leading-relaxed">
                Verify any certificate in under 2 seconds with QR code or PDF hash
              </p>
            </div>
            
            <div className="card card-hover animate-scale-in" style={{animationDelay: '0.2s'}}>
              <div className="text-5xl mb-4">♾️</div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3">Lifetime Access</h3>
              <p className="text-gray-600 leading-relaxed">
                Once issued, certificates remain verifiable forever on the blockchain
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Get Started Section */}
      <div id="get-started" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-white mb-4">Get Started Today</h2>
            <p className="text-xl text-white/80">Choose your role to begin</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Institution Box */}
            <div className="glass rounded-2xl p-8 card-hover">
              <div className="text-center mb-6">
                <div className="text-6xl mb-4 animate-float">🏫</div>
                <h3 className="text-3xl font-bold text-gray-900 mb-2">Institutions</h3>
                <p className="text-gray-600">Sign in with college code</p>
              </div>

              {institutionStep === 'form' ? (
                <form onSubmit={(e) => { e.preventDefault(); handleInstitutionSendOTP(); }} className="space-y-4">
                  <div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={institutionData.collegeCode}
                        onChange={(e) => handleCollegeCodeChange(e.target.value.toUpperCase())}
                        placeholder="College Code"
                        required
                        className="input flex-1 uppercase"
                      />
                      <button
                        type="button"
                        onClick={handleVerifyCollege}
                        disabled={institutionLoading || !institutionData.collegeCode.trim()}
                        className="px-5 py-3 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 disabled:bg-gray-100 disabled:text-gray-400 font-semibold transition-all"
                      >
                        Verify
                      </button>
                    </div>
                    {collegeInfo && (
                      <div className="mt-3 p-3 bg-green-50 border-2 border-green-200 rounded-lg animate-scale-in">
                        <p className="font-semibold text-green-800 flex items-center gap-2">
                          <span className="text-xl">✓</span> {collegeInfo.collegeName}
                        </p>
                      </div>
                    )}
                  </div>

                  <input
                    type="text"
                    value={institutionData.name}
                    onChange={(e) => setInstitutionData({ ...institutionData, name: e.target.value })}
                    placeholder="Your Full Name"
                    required
                    className="input"
                  />

                  <input
                    type="email"
                    value={institutionData.email}
                    onChange={(e) => setInstitutionData({ ...institutionData, email: e.target.value })}
                    placeholder="Official College Email"
                    required
                    className="input"
                  />

                  <input
                    type="password"
                    value={institutionData.password}
                    onChange={(e) => setInstitutionData({ ...institutionData, password: e.target.value })}
                    placeholder="Create Password"
                    required
                    className="input"
                  />

                  {institutionError && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-sm text-red-600">{institutionError}</p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={institutionLoading || !collegeInfo}
                    className="btn btn-primary w-full"
                  >
                    {institutionLoading ? 'Sending OTP...' : 'Send OTP'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleInstitutionLogin} className="space-y-4">
                  <div>
                    <input
                      type="text"
                      value={institutionData.otp}
                      onChange={(e) => setInstitutionData({ ...institutionData, otp: e.target.value })}
                      placeholder="Enter 6-digit OTP"
                      maxLength={6}
                      required
                      className="input text-center text-2xl tracking-[0.5em] font-bold"
                    />
                    <p className="text-sm text-gray-600 mt-2 text-center">Check your email for OTP</p>
                  </div>

                  {institutionError && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-sm text-red-600">{institutionError}</p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={institutionLoading}
                    className="btn btn-primary w-full"
                  >
                    {institutionLoading ? 'Verifying...' : 'Complete Sign In'}
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => setInstitutionStep('form')}
                    className="w-full text-gray-600 text-sm hover:text-purple-600 font-semibold"
                  >
                    ← Back to form
                  </button>
                </form>
              )}
            </div>

            {/* Student Box */}
            <div className="glass rounded-2xl p-8 card-hover">
              <div className="text-center mb-6">
                <div className="text-6xl mb-4 animate-float" style={{animationDelay: '0.5s'}}>👨‍🎓</div>
                <h3 className="text-3xl font-bold text-gray-900 mb-2">Students</h3>
                <p className="text-gray-600">Login to your account</p>
              </div>

              <form onSubmit={handleStudentLogin} className="space-y-4">
                <input
                  type="text"
                  value={studentData.emailOrId}
                  onChange={(e) => setStudentData({ ...studentData, emailOrId: e.target.value })}
                  placeholder="Email or Student ID"
                  required
                  className="input"
                />

                <input
                  type="password"
                  value={studentData.password}
                  onChange={(e) => setStudentData({ ...studentData, password: e.target.value })}
                  placeholder="Password"
                  required
                  className="input"
                />

                {studentError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-sm text-red-600">{studentError}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={studentLoading}
                  className="btn btn-success w-full"
                >
                  {studentLoading ? 'Logging in...' : 'Login'}
                </button>

                <p className="text-sm text-center text-gray-600">
                  No account? Contact your institution
                </p>
              </form>
            </div>

            {/* Recruiter Box */}
            <div className="glass rounded-2xl p-8 card-hover">
              <div className="text-center mb-6">
                <div className="text-6xl mb-4 animate-float" style={{animationDelay: '1s'}}>💼</div>
                <h3 className="text-3xl font-bold text-gray-900 mb-2">Recruiters</h3>
                <div className="flex justify-center gap-2 mt-4">
                  <button
                    onClick={() => {
                      setRecruiterMode('login');
                      setRecruiterError('');
                    }}
                    className={`px-5 py-2 rounded-lg font-semibold transition-all ${recruiterMode === 'login' ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
                  >
                    Login
                  </button>
                  <button
                    onClick={() => {
                      setRecruiterMode('register');
                      setRecruiterError('');
                    }}
                    className={`px-5 py-2 rounded-lg font-semibold transition-all ${recruiterMode === 'register' ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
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
                    className="input"
                  />
                )}

                <input
                  type="email"
                  value={recruiterData.email}
                  onChange={(e) => setRecruiterData({ ...recruiterData, email: e.target.value })}
                  placeholder="Email Address"
                  required
                  className="input"
                />

                <input
                  type="password"
                  value={recruiterData.password}
                  onChange={(e) => setRecruiterData({ ...recruiterData, password: e.target.value })}
                  placeholder="Password"
                  required
                  className="input"
                />

                {recruiterError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-sm text-red-600">{recruiterError}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={recruiterLoading}
                  className="btn w-full"
                  style={{background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white'}}
                >
                  {recruiterLoading ? (recruiterMode === 'register' ? 'Signing up...' : 'Logging in...') : (recruiterMode === 'register' ? 'Sign Up' : 'Login')}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Section */}
      <div className="py-20 bg-white/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="glass rounded-3xl p-12">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
              <div className="animate-scale-in">
                <div className="text-6xl font-bold gradient-text mb-2">100%</div>
                <div className="text-gray-700 font-semibold">Tamper-Proof</div>
              </div>
              <div className="animate-scale-in" style={{animationDelay: '0.1s'}}>
                <div className="text-6xl font-bold gradient-text mb-2">&lt;2s</div>
                <div className="text-gray-700 font-semibold">Verification Time</div>
              </div>
              <div className="animate-scale-in" style={{animationDelay: '0.2s'}}>
                <div className="text-6xl font-bold gradient-text mb-2">♾️</div>
                <div className="text-gray-700 font-semibold">Lifetime Validity</div>
              </div>
              <div className="animate-scale-in" style={{animationDelay: '0.3s'}}>
                <div className="text-6xl mb-2">🔗</div>
                <div className="text-gray-700 font-semibold">Blockchain Secured</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* How It Works */}
      <div className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-5xl font-bold text-white mb-4">How It Works</h2>
            <p className="text-xl text-white/80">Simple, secure, and seamless</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {[
              { num: 1, title: "Institution Registers", desc: "Admin verifies and approves institutions from whitelist", delay: 0 },
              { num: 2, title: "Issue Certificates", desc: "Upload PDF, generate hash, store on blockchain", delay: 0.1 },
              { num: 3, title: "Student Receives", desc: "Get certificate with embedded QR code for verification", delay: 0.2 },
              { num: 4, title: "Instant Verification", desc: "Anyone can verify authenticity in under 2 seconds", delay: 0.3 }
            ].map((step) => (
              <div key={step.num} className="text-center glass rounded-2xl p-8 card-hover animate-slide-up" style={{animationDelay: `${step.delay}s`}}>
                <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-6 shadow-xl">
                  <span className="text-3xl font-bold text-white">{step.num}</span>
                </div>
                <h4 className="text-xl font-bold text-gray-900 mb-3">{step.title}</h4>
                <p className="text-gray-600">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="py-20 bg-white/50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-5xl font-bold text-gray-900 mb-6">Ready to Get Started?</h2>
          <p className="text-xl text-gray-600 mb-10">Join thousands of institutions and students already using CertChain</p>
          <div className="flex justify-center gap-4">
            <a href="#get-started" className="btn btn-primary text-lg px-10">
              Sign Up Now
            </a>
            <Link href="/verify" className="btn btn-secondary text-lg px-10">
              Try Verification
            </Link>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="glass-dark text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <span className="text-4xl">🎓</span>
                <span className="text-2xl font-bold">CertChain</span>
              </div>
              <p className="text-white/70">
                Blockchain-powered certificate verification for the modern world
              </p>
            </div>
            <div>
              <h3 className="font-bold text-lg mb-4">Quick Links</h3>
              <ul className="space-y-2 text-white/70">
                <li><Link href="/verify" className="hover:text-white transition-colors">Verify Certificate</Link></li>
                <li><Link href="/login" className="hover:text-white transition-colors">Sign In</Link></li>
                <li><a href="#get-started" className="hover:text-white transition-colors">Get Started</a></li>
              </ul>
            </div>
            <div>
              <h3 className="font-bold text-lg mb-4">Technology</h3>
              <ul className="space-y-2 text-white/70">
                <li>Ethereum Blockchain</li>
                <li>Smart Contracts</li>
                <li>Cryptographic Hashing</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-white/20 pt-8 text-center text-white/60">
            <p>© 2026 CertChain - Blockchain Certificate Verification System</p>
            <p className="text-sm mt-2">Built for Hackathon Excellence 🚀</p>
          </div>
        </div>
      </footer>
    </main>
  );
}
