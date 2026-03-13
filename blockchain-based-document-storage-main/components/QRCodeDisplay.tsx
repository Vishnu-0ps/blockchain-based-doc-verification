'use client';

import { useState, useEffect } from 'react';
import { generateQRCode, downloadQRCode, getVerificationUrl } from '@/lib/qrcode';

interface QRCodeDisplayProps {
  certificateHash: string;
  size?: number;
  showDownload?: boolean;
  showUrl?: boolean;
}

export default function QRCodeDisplay({
  certificateHash,
  size = 300,
  showDownload = true,
  showUrl = true
}: QRCodeDisplayProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    generateQR();
  }, [certificateHash]);

  const generateQR = async () => {
    try {
      setLoading(true);
      setError('');
      const verificationUrl = getVerificationUrl(certificateHash);
      const dataUrl = await generateQRCode(verificationUrl);
      setQrDataUrl(dataUrl);
    } catch (err) {
      setError('Failed to generate QR code');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    try {
      await downloadQRCode(certificateHash, `certificate-${certificateHash.substring(0, 10)}`);
    } catch (err) {
      alert('Failed to download QR code');
    }
  };

  const handleCopyUrl = () => {
    const url = getVerificationUrl(certificateHash);
    navigator.clipboard.writeText(url);
    alert('Verification URL copied to clipboard!');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center" style={{ width: size, height: size }}>
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center bg-red-50 rounded-lg p-4" style={{ width: size, height: size }}>
        <p className="text-red-600 text-sm">{error}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center space-y-4">
      {/* QR Code Image */}
      <div className="bg-white p-4 rounded-lg shadow-lg border-2 border-gray-200">
        <img 
          src={qrDataUrl} 
          alt="Certificate QR Code" 
          style={{ width: size, height: size }}
          className="rounded"
        />
      </div>

      {/* Verification URL */}
      {showUrl && (
        <div className="w-full">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Verification URL
          </label>
          <div className="flex space-x-2">
            <input
              type="text"
              value={getVerificationUrl(certificateHash)}
              readOnly
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-sm font-mono"
            />
            <button
              onClick={handleCopyUrl}
              className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 text-sm font-medium"
            >
              📋 Copy
            </button>
          </div>
        </div>
      )}

      {/* Download Button */}
      {showDownload && (
        <button
          onClick={handleDownload}
          className="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium transition-colors"
        >
          📥 Download QR Code
        </button>
      )}

      {/* Instructions */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800 max-w-md">
        <p className="font-semibold mb-1">How to use:</p>
        <ol className="list-decimal ml-4 space-y-1">
          <li>Scan QR code with any smartphone camera</li>
          <li>Opens verification page automatically</li>
          <li>Instant certificate validation</li>
        </ol>
      </div>
    </div>
  );
}
