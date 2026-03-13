'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { verifyCertificate, generateCertificateHash } from '@/lib/blockchain';

interface VerificationResult {
  hash: string;
  fileName: string;
  exists: boolean;
  issuer?: string;
  issuerName?: string;
  issuedAt?: number;
  revoked?: boolean;
  status: 'valid' | 'invalid' | 'revoked';
  timestamp: number;
}

export default function RecruiterDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [verificationHistory, setVerificationHistory] = useState<VerificationResult[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<FileList | null>(null);
  const [bulkResults, setBulkResults] = useState<VerificationResult[]>([]);

  useEffect(() => {
    checkAuth();
    loadVerificationHistory();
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
      if (data.user.role !== 'recruiter') {
        router.push('/');
        return;
      }

      setUser(data.user);
    } catch (error) {
      console.error('Auth error:', error);
      localStorage.removeItem('token');
      router.push('/login');
    } finally {
      setLoading(false);
    }
  };

  const loadVerificationHistory = () => {
    const history = localStorage.getItem('verificationHistory');
    if (history) {
      setVerificationHistory(JSON.parse(history));
    }
  };

  const saveVerificationHistory = (results: VerificationResult[]) => {
    const updated = [...results, ...verificationHistory].slice(0, 50); // Keep last 50
    setVerificationHistory(updated);
    localStorage.setItem('verificationHistory', JSON.stringify(updated));
  };

  const handleBulkVerification = async () => {
    if (!selectedFiles || selectedFiles.length === 0) {
      alert('Please select PDF files to verify');
      return;
    }

    setVerifying(true);
    const results: VerificationResult[] = [];

    try {
      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        const buffer = await file.arrayBuffer();
        const hash = generateCertificateHash(Buffer.from(buffer));

        try {
          const result = await verifyCertificate(hash);
          
          let status: 'valid' | 'invalid' | 'revoked' = 'invalid';
          if (result.exists) {
            status = result.revoked ? 'revoked' : 'valid';
          }

          results.push({
            hash,
            fileName: file.name,
            exists: result.exists,
            issuer: result.issuer,
            issuerName: result.issuerName,
            issuedAt: result.issuedAt,
            revoked: result.revoked,
            status,
            timestamp: Date.now()
          });
        } catch (error) {
          results.push({
            hash,
            fileName: file.name,
            exists: false,
            status: 'invalid',
            timestamp: Date.now()
          });
        }
      }

      setBulkResults(results);
      saveVerificationHistory(results);
    } catch (error) {
      console.error('Bulk verification error:', error);
      alert('Error during bulk verification: ' + (error as Error).message);
    } finally {
      setVerifying(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    router.push('/');
  };

  const exportResults = () => {
    const csv = [
      ['File Name', 'Hash', 'Status', 'Issuer', 'Issued At', 'Revoked'],
      ...bulkResults.map(r => [
        r.fileName,
        r.hash,
        r.status,
        r.issuerName || 'N/A',
        r.issuedAt ? new Date(r.issuedAt * 1000).toISOString() : 'N/A',
        r.revoked ? 'Yes' : 'No'
      ])
    ];

    const csvContent = csv.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `verification-results-${Date.now()}.csv`;
    a.click();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  const validCount = bulkResults.filter(r => r.status === 'valid').length;
  const invalidCount = bulkResults.filter(r => r.status === 'invalid').length;
  const revokedCount = bulkResults.filter(r => r.status === 'revoked').length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <nav className="bg-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link href="/" className="flex items-center">
                <span className="text-2xl font-bold text-indigo-600">🎓 CertChain</span>
              </Link>
              <span className="ml-4 text-gray-600">Recruiter Dashboard</span>
            </div>
            <div className="flex items-center space-x-4">
              <Link
                href="/verify"
                className="px-4 py-2 text-sm text-gray-700 hover:text-gray-900"
              >
                Single Verify
              </Link>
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
        {/* Header */}
        <div className="px-4 py-6 sm:px-0">
          <h1 className="text-3xl font-bold text-gray-900">Bulk Certificate Verification</h1>
          <p className="mt-2 text-sm text-gray-600">
            Upload multiple certificates for instant verification
          </p>
        </div>

        {/* Bulk Verification Section */}
        <div className="px-4 py-6 sm:px-0">
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Upload Certificates</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select PDF Files (Multiple)
                </label>
                <input
                  type="file"
                  accept=".pdf"
                  multiple
                  onChange={(e) => setSelectedFiles(e.target.files)}
                  className="block w-full text-sm text-gray-500
                    file:mr-4 file:py-2 file:px-4
                    file:rounded-md file:border-0
                    file:text-sm file:font-semibold
                    file:bg-indigo-50 file:text-indigo-700
                    hover:file:bg-indigo-100"
                />
                <p className="mt-2 text-sm text-gray-500">
                  Selected: {selectedFiles?.length || 0} file(s)
                </p>
              </div>
              <button
                onClick={handleBulkVerification}
                disabled={!selectedFiles || verifying}
                className="w-full px-6 py-3 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                {verifying ? 'Verifying...' : 'Verify All Certificates'}
              </button>
            </div>
          </div>
        </div>

        {/* Results Statistics */}
        {bulkResults.length > 0 && (
          <div className="px-4 py-6 sm:px-0">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-4">
              <div className="bg-white overflow-hidden shadow rounded-lg">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <span className="text-2xl">📊</span>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">Total</dt>
                        <dd className="text-3xl font-semibold text-gray-900">
                          {bulkResults.length}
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
                        <dt className="text-sm font-medium text-gray-500 truncate">Valid</dt>
                        <dd className="text-3xl font-semibold text-green-600">
                          {validCount}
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
                      <span className="text-2xl">❌</span>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">Invalid</dt>
                        <dd className="text-3xl font-semibold text-red-600">
                          {invalidCount}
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
                      <span className="text-2xl">🚫</span>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">Revoked</dt>
                        <dd className="text-3xl font-semibold text-orange-600">
                          {revokedCount}
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4">
              <button
                onClick={exportResults}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                📥 Export Results (CSV)
              </button>
            </div>
          </div>
        )}

        {/* Results Table */}
        {bulkResults.length > 0 && (
          <div className="px-4 py-6 sm:px-0">
            <div className="bg-white shadow overflow-hidden sm:rounded-lg">
              <div className="px-4 py-5 sm:px-6">
                <h3 className="text-lg leading-6 font-medium text-gray-900">
                  Verification Results
                </h3>
              </div>
              <div className="border-t border-gray-200">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        File Name
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Issuer
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Issued Date
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Hash
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {bulkResults.map((result, index) => (
                      <tr key={index}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {result.fileName}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {result.status === 'valid' && (
                            <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                              ✅ Valid
                            </span>
                          )}
                          {result.status === 'invalid' && (
                            <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">
                              ❌ Invalid
                            </span>
                          )}
                          {result.status === 'revoked' && (
                            <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-orange-100 text-orange-800">
                              🚫 Revoked
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {result.issuerName || 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {result.issuedAt 
                            ? new Date(result.issuedAt * 1000).toLocaleDateString()
                            : 'N/A'}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500 font-mono">
                          {result.hash.substring(0, 20)}...
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Verification History */}
        {verificationHistory.length > 0 && bulkResults.length === 0 && (
          <div className="px-4 py-6 sm:px-0">
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-xl font-semibold mb-4">Recent Verifications</h2>
              <div className="space-y-2">
                {verificationHistory.slice(0, 10).map((item, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                    <span className="text-sm text-gray-600">{item.fileName}</span>
                    <span className={`text-sm font-semibold ${
                      item.status === 'valid' ? 'text-green-600' : 
                      item.status === 'revoked' ? 'text-orange-600' : 'text-red-600'
                    }`}>
                      {item.status.toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
