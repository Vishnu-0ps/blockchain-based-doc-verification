'use client';

import { useState, useEffect, useRef } from 'react';
import { verifyCertificate } from '@/lib/blockchain';
import { generatePDFHash, isValidHash, formatDate } from '@/lib/utils';
import Link from 'next/link';

export default function VerifyPage() {
  const [verificationMethod, setVerificationMethod] = useState<'upload' | 'hash' | 'qr'>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [hashInput, setHashInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');
  const [scanning, setScanning] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const qrScannerRef = useRef<any>(null);

  useEffect(() => {
    // Check if hash is provided in URL query params
    const urlParams = new URLSearchParams(window.location.search);
    const hashParam = urlParams.get('hash');
    if (hashParam) {
      setHashInput(hashParam);
      setVerificationMethod('hash');
      // Auto-verify if hash is provided
      setTimeout(() => {
        verifyByHashDirect(hashParam);
      }, 500);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (qrScannerRef.current) {
        qrScannerRef.current.stop();
      }
    };
  }, []);

  const verifyByHashDirect = async (hash: string) => {
    if (!isValidHash(hash)) {
      setError('Invalid hash format');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const verification = await verifyCertificate(hash);
      setResult({ ...verification, certHash: hash });
    } catch (err: any) {
      setError(err.message || 'Failed to verify certificate');
    } finally {
      setLoading(false);
    }
  };

  const startQRScanner = async () => {
    if (!videoRef.current) return;

    try {
      setScanning(true);
      setError('');

      const QrScannerLib = (await import('qr-scanner')).default;
      
      const scanner = new QrScannerLib(
        videoRef.current,
        (result) => {
          // Extract hash from URL or use as-is
          let detectedHash = result.data;
          
          // If it's a full URL, extract the hash parameter
          if (detectedHash.includes('/verify?hash=')) {
            const url = new URL(detectedHash);
            detectedHash = url.searchParams.get('hash') || detectedHash;
          }

          setHashInput(detectedHash);
          setVerificationMethod('hash');
          scanner.stop();
          setScanning(false);
          
          // Auto-verify
          verifyByHashDirect(detectedHash);
        },
        {
          returnDetailedScanResult: true,
          highlightScanRegion: true,
          highlightCodeOutline: true,
        }
      );

      qrScannerRef.current = scanner;
      await scanner.start();
    } catch (err: any) {
      setError('Failed to start QR scanner: ' + err.message);
      setScanning(false);
    }
  };

  const stopQRScanner = () => {
    if (qrScannerRef.current) {
      qrScannerRef.current.stop();
      setScanning(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.type !== 'application/pdf') {
        setError('Please upload a PDF file');
        return;
      }
      setFile(selectedFile);
      setError('');
      setResult(null);
    }
  };

  const handleVerifyByUpload = async () => {
    if (!file) {
      setError('Please upload a certificate PDF');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Read file and generate hash
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const certHash = generatePDFHash(buffer);

      // Verify on blockchain
      const verification = await verifyCertificate(certHash);
      setResult({ ...verification, certHash });
    } catch (err: any) {
      setError(err.message || 'Failed to verify certificate');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyByHash = async () => {
    if (!hashInput.trim()) {
      setError('Please enter a certificate hash');
      return;
    }

    if (!isValidHash(hashInput)) {
      setError('Invalid hash format. Hash should start with 0x followed by 64 hexadecimal characters');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const verification = await verifyCertificate(hashInput);
      setResult({ ...verification, certHash: hashInput });
    } catch (err: any) {
      setError(err.message || 'Failed to verify certificate');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = () => {
    if (verificationMethod === 'upload') {
      handleVerifyByUpload();
    } else {
      handleVerifyByHash();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Navigation */}
      <nav className="bg-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link href="/" className="text-2xl font-bold text-indigo-600">
                🎓 CertChain
              </Link>
            </div>
            <div className="flex items-center space-x-4">
              <Link href="/" className="text-gray-700 hover:text-indigo-600 px-3 py-2 rounded-md text-sm font-medium">
                Home
              </Link>
              <Link href="/login" className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700">
                Login
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Verify Certificate
          </h1>
          <p className="text-lg text-gray-600">
            Verify the authenticity of any certificate on the blockchain in seconds
          </p>
        </div>

        {/* Verification Method Selector */}
        <div className="bg-white rounded-lg shadow-lg p-8 mb-6">
          <div className="flex justify-center space-x-4 mb-6">
            <button
              onClick={() => {
                setVerificationMethod('upload');
                stopQRScanner();
                setResult(null);
                setError('');
              }}
              className={`px-6 py-3 rounded-lg font-semibold transition ${
                verificationMethod === 'upload'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              📄 Upload PDF
            </button>
            <button
              onClick={() => {
                setVerificationMethod('hash');
                stopQRScanner();
                setResult(null);
                setError('');
              }}
              className={`px-6 py-3 rounded-lg font-semibold transition ${
                verificationMethod === 'hash'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              🔗 Enter Hash
            </button>
            <button
              onClick={() => {
                setVerificationMethod('qr');
                setResult(null);
                setError('');
              }}
              className={`px-6 py-3 rounded-lg font-semibold transition ${
                verificationMethod === 'qr'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              📱 Scan QR
            </button>
          </div>

          {/* Upload Method */}
          {verificationMethod === 'upload' && (
            <div className="space-y-4">
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-indigo-500 transition">
                <input
                  type="file"
                  accept=".pdf"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="file-upload"
                />
                <label htmlFor="file-upload" className="cursor-pointer">
                  <div className="text-5xl mb-4">📁</div>
                  <p className="text-lg font-semibold text-gray-700 mb-2">
                    {file ? file.name : 'Click to upload certificate PDF'}
                  </p>
                  <p className="text-sm text-gray-500">
                    PDF files only • Max 10MB
                  </p>
                </label>
              </div>
            </div>
          )}

          {/* Hash Method */}
          {verificationMethod === 'hash' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Certificate Hash
                </label>
                <input
                  type="text"
                  value={hashInput}
                  onChange={(e) => setHashInput(e.target.value)}
                  placeholder="0x..."
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent font-mono text-sm"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Enter the certificate hash (starts with 0x)
                </p>
              </div>
            </div>
          )}

          {/* QR Scanner Method */}
          {verificationMethod === 'qr' && (
            <div className="space-y-4">
              <div className="text-center">
                {!scanning ? (
                  <div className="space-y-4">
                    <div className="text-5xl mb-4">📱</div>
                    <p className="text-lg font-semibold text-gray-700 mb-2">
                      Scan Certificate QR Code
                    </p>
                    <p className="text-sm text-gray-500 mb-4">
                      Point your camera at the QR code on the certificate
                    </p>
                    <button
                      onClick={startQRScanner}
                      className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-semibold"
                    >
                      📷 Start Camera
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="relative bg-black rounded-lg overflow-hidden" style={{ maxWidth: '500px', margin: '0 auto' }}>
                      <video
                        ref={videoRef}
                        className="w-full"
                        style={{ maxHeight: '400px' }}
                      />
                    </div>
                    <p className="text-sm text-gray-600">
                      Position the QR code within the frame
                    </p>
                    <button
                      onClick={stopQRScanner}
                      className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 font-semibold"
                    >
                      Stop Scanner
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-800 text-sm">⚠️ {error}</p>
            </div>
          )}

          {/* Verify Button */}
          {verificationMethod !== 'qr' && (
            <button
              onClick={handleVerify}
              disabled={loading || (verificationMethod === 'upload' && !file) || (verificationMethod === 'hash' && !hashInput)}
              className="w-full mt-6 bg-indigo-600 text-white py-4 rounded-lg font-bold text-lg hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition"
            >
            {loading ? (
              <span className="flex items-center justify-center">
                <svg className="animate-spin h-5 w-5 mr-3" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Verifying on Blockchain...
              </span>
            ) : (
              '🔍 Verify Certificate'
            )}
          </button>
          )}
        </div>

        {/* Verification Result */}
        {result && (
          <div className="bg-white rounded-lg shadow-lg p-8">
            {result.exists ? (
              result.revoked ? (
                // Revoked Certificate
                <div className="text-center">
                  <div className="text-6xl mb-4">🚫</div>
                  <h2 className="text-3xl font-bold text-red-600 mb-4">
                    Certificate Revoked
                  </h2>
                  <div className="bg-red-50 border-2 border-red-200 rounded-lg p-6 text-left space-y-3">
                    <div>
                      <span className="font-semibold text-gray-700">Status:</span>
                      <span className="ml-2 text-red-600 font-bold">REVOKED</span>
                    </div>
                    <div>
                      <span className="font-semibold text-gray-700">Issuer:</span>
                      <span className="ml-2 text-gray-900">{result.issuerName || 'Unknown'}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-gray-700">Issuer Address:</span>
                      <span className="ml-2 text-gray-600 font-mono text-sm">{result.issuer}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-gray-700">Issued On:</span>
                      <span className="ml-2 text-gray-900">{formatDate(result.issuedAt)}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-gray-700">Certificate Hash:</span>
                      <div className="mt-1 p-2 bg-gray-100 rounded font-mono text-xs break-all">
                        {result.certHash}
                      </div>
                    </div>
                  </div>
                  <p className="mt-4 text-gray-600">
                    This certificate has been revoked by the issuing institution. Please contact them for more information.
                  </p>
                </div>
              ) : (
                // Valid Certificate
                <div className="text-center">
                  <div className="text-6xl mb-4">✅</div>
                  <h2 className="text-3xl font-bold text-green-600 mb-4">
                    Certificate Verified!
                  </h2>
                  <div className="bg-green-50 border-2 border-green-200 rounded-lg p-6 text-left space-y-3">
                    <div>
                      <span className="font-semibold text-gray-700">Status:</span>
                      <span className="ml-2 text-green-600 font-bold">✓ VERIFIED & ACTIVE</span>
                    </div>
                    <div>
                      <span className="font-semibold text-gray-700">Issuer:</span>
                      <span className="ml-2 text-gray-900 font-semibold">{result.issuerName || 'Unknown'}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-gray-700">Issuer Address:</span>
                      <span className="ml-2 text-gray-600 font-mono text-sm">{result.issuer}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-gray-700">Issued On:</span>
                      <span className="ml-2 text-gray-900">{formatDate(result.issuedAt)}</span>
                    </div>
                    {result.metadataURI && (
                      <div>
                        <span className="font-semibold text-gray-700">Metadata:</span>
                        <span className="ml-2 text-blue-600">{result.metadataURI}</span>
                      </div>
                    )}
                    <div>
                      <span className="font-semibold text-gray-700">Certificate Hash:</span>
                      <div className="mt-1 p-2 bg-gray-100 rounded font-mono text-xs break-all">
                        {result.certHash}
                      </div>
                    </div>
                  </div>
                  <div className="mt-6 flex justify-center space-x-4">
                    <a
                      href={`https://sepolia.etherscan.io/address/${result.issuer}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-indigo-600 hover:text-indigo-800 font-semibold"
                    >
                      🔗 View Issuer on Etherscan
                    </a>
                  </div>
                </div>
              )
            ) : (
              // Certificate Not Found
              <div className="text-center">
                <div className="text-6xl mb-4">❌</div>
                <h2 className="text-3xl font-bold text-gray-900 mb-4">
                  Certificate Not Found
                </h2>
                <div className="bg-yellow-50 border-2 border-yellow-200 rounded-lg p-6">
                  <p className="text-gray-700 mb-4">
                    This certificate was not found on the blockchain. This could mean:
                  </p>
                  <ul className="text-left text-gray-600 space-y-2 max-w-md mx-auto">
                    <li>⚠️ The certificate may be forged or fake</li>
                    <li>⚠️ The certificate was not issued through this system</li>
                    <li>⚠️ The file may have been modified after issuance</li>
                  </ul>
                </div>
                <p className="mt-6 text-gray-600">
                  Please contact the issuing institution directly to verify authenticity.
                </p>
              </div>
            )}

            {/* Verify Another Button */}
            <button
              onClick={() => {
                setResult(null);
                setFile(null);
                setHashInput('');
                setError('');
              }}
              className="w-full mt-8 bg-gray-600 text-white py-3 rounded-lg font-semibold hover:bg-gray-700 transition"
            >
              ← Verify Another Certificate
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
