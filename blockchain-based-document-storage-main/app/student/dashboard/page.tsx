'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { downloadQRCode } from '@/lib/qrcode';

const QRCodeDisplay = dynamic(() => import('@/components/QRCodeDisplay'), {
  ssr: false,
  loading: () => <div className="text-sm">Loading QR...</div>
});

interface Certificate {
  hash: string;
  issuer: string;
  issuerName: string;
  issuedAt: number;
  revoked: boolean;
  metadataURI: string;
}

export default function StudentDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCert, setSelectedCert] = useState<Certificate | null>(null);
  const [showQRModal, setShowQRModal] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }

    try {
      const response = await fetch('/api/auth/me', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Unauthorized');
      }

      const data = await response.json();
      if (data.user.role !== 'student') {
        router.push('/');
        return;
      }

      setUser(data.user);
      
      // Load certificates directly using student email/ID
      await loadCertificates(data.user.email);
    } catch (error) {
      console.error('Auth error:', error);
      localStorage.removeItem('token');
      router.push('/login');
    } finally {
      setLoading(false);
    }
  };

  const loadCertificates = async (email: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/student/certificates`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setCertificates(data.certificates || []);
      }
    } catch (error) {
      console.error('Error loading certificates:', error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    router.push('/');
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Copied to clipboard!');
  };

  const downloadQRCodeHandler = async (hash: string) => {
    try {
      await downloadQRCode(hash, `certificate-${hash.substring(0, 10)}`);
    } catch (error) {
      alert('Failed to download QR code');
    }
  };

  const downloadCertificatePDF = async (certificateHash: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/student/download-certificate?hash=${certificateHash}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Certificate not found or not available for download');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `certificate-${certificateHash.substring(0, 10)}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error: any) {
      alert(error.message || 'Failed to download certificate');
    }
  };

  const showQRCodeModalHandler = (cert: Certificate) => {
    setSelectedCert(cert);
    setShowQRModal(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <nav className="bg-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link href="/" className="flex items-center">
                <span className="text-2xl font-bold text-indigo-600">🎓 CertChain</span>
              </Link>
              <span className="ml-4 text-gray-600">Student Dashboard</span>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">{user?.name}</span>
              <button
                onClick={handleLogout}
                className="px-4 py-2 text-sm text-gray-700 hover:text-gray-900"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <h1 className="text-3xl font-bold text-gray-900">My Certificates</h1>
          <p className="mt-2 text-sm text-gray-600">
            View and manage your blockchain-verified certificates
          </p>
        </div>

        <div className="px-4 py-6 sm:px-0">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              <div className="bg-white overflow-hidden shadow rounded-lg">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <span className="text-2xl">📜</span>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">
                          Total Certificates
                        </dt>
                        <dd className="text-3xl font-semibold text-gray-900">
                          {certificates.length}
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white overflow-hidden shadow rounded-lg">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <span className="text-2xl">✅</span>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">
                          Active Certificates
                        </dt>
                        <dd className="text-3xl font-semibold text-gray-900">
                          {certificates.filter(c => !c.revoked).length}
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white overflow-hidden shadow rounded-lg">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <span className="text-2xl">🏛️</span>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">
                          Institutions
                        </dt>
                        <dd className="text-3xl font-semibold text-gray-900">
                          {new Set(certificates.map(c => c.issuerName)).size}
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

        <div className="px-4 py-6 sm:px-0">
          {certificates.length === 0 ? (
            <div className="bg-white shadow rounded-lg p-12 text-center">
              <span className="text-6xl mb-4 block">📭</span>
              <h3 className="text-xl font-medium text-gray-900 mb-2">No Certificates Found</h3>
              <p className="text-gray-600">
                No certificates have been issued to this wallet address yet.
              </p>
            </div>
          ) : (
            <div className="bg-white shadow overflow-hidden sm:rounded-md">
              <ul className="divide-y divide-gray-200">
                {certificates.map((cert, index) => (
                  <li key={index}>
                    <div className="px-4 py-4 sm:px-6 hover:bg-gray-50">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <p className="text-lg font-medium text-indigo-600 truncate">
                              {cert.issuerName}
                            </p>
                            <div className="ml-2 flex-shrink-0 flex">
                              {cert.revoked ? (
                                <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">
                                  Revoked
                                </span>
                              ) : (
                                <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                                  Active
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="mt-2 sm:flex sm:justify-between">
                            <div className="sm:flex">
                              <p className="flex items-center text-sm text-gray-500">
                                <span className="mr-2">🔗</span>
                                Certificate Hash: {cert.hash.substring(0, 20)}...
                              </p>
                            </div>
                            <div className="mt-2 flex items-center text-sm text-gray-500 sm:mt-0">
                              <span className="mr-2">📅</span>
                              Issued: {new Date(cert.issuedAt * 1000).toLocaleDateString()}
                            </div>
                          </div>
                          {cert.metadataURI && (
                            <p className="mt-2 text-sm text-gray-500">
                              <span className="mr-2">📄</span>
                              Metadata: {cert.metadataURI}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          onClick={() => copyToClipboard(cert.hash)}
                          className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                        >
                          📋 Copy Hash
                        </button>
                        <button
                          onClick={() => showQRCodeModalHandler(cert)}
                          className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                        >
                          📱 View QR
                        </button>
                        <button
                          onClick={() => downloadQRCodeHandler(cert.hash)}
                          className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                        >
                          📥 Download QR
                        </button>
                        <button
                          onClick={() => downloadCertificatePDF(cert.hash)}
                          className="inline-flex items-center px-3 py-2 border border-indigo-600 shadow-sm text-sm leading-4 font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                        >
                          📄 Download Certificate
                        </button>
                        <Link
                          href={`/verify?hash=${cert.hash}`}
                          className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                        >
                          🔍 Verify
                        </Link>
                        <Link
                          href={`/verify?hash=${cert.hash}`}
                          target="_blank"
                          className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                        >
                          🔗 Share Link
                        </Link>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {showQRModal && selectedCert && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-2xl font-bold text-gray-900">Certificate QR Code</h3>
                  <button
                    onClick={() => setShowQRModal(false)}
                    className="text-gray-400 hover:text-gray-600 text-2xl"
                  >
                    ×
                  </button>
                </div>
                <div className="mb-4">
                  <p className="text-sm text-gray-600">
                    <strong>Issuer:</strong> {selectedCert.issuerName}
                  </p>
                  <p className="text-sm text-gray-600">
                    <strong>Issued:</strong> {new Date(selectedCert.issuedAt * 1000).toLocaleDateString()}
                  </p>
                </div>
                <QRCodeDisplay 
                  certificateHash={selectedCert.hash}
                  size={300}
                  showDownload={true}
                  showUrl={true}
                />
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
