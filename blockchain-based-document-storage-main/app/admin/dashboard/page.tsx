'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { connectWallet, getPlatformStats } from '@/lib/blockchain';
import { formatAddress } from '@/lib/utils';

interface PendingIssuer {
  id: string;
  name: string;
  email: string;
  organization: string;
  walletAddress?: string;
  createdAt: string;
}

export default function AdminDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [walletAddress, setWalletAddress] = useState('');
  const [pendingIssuers, setPendingIssuers] = useState<PendingIssuer[]>([]);
  const [platformStats, setPlatformStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [approving, setApproving] = useState<string | null>(null);

  useEffect(() => {
    // Check authentication
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    if (!token || !userData) {
      router.push('/login');
      return;
    }

    const parsedUser = JSON.parse(userData);
    if (parsedUser.role !== 'admin') {
      router.push('/');
      return;
    }

    setUser(parsedUser);
    loadData(token);

    // Load wallet if saved
    if (parsedUser.walletAddress) {
      setWalletAddress(parsedUser.walletAddress);
    }
  }, [router]);

  const loadData = async (token: string) => {
    try {
      // Load pending issuers
      const response = await fetch('/api/admin/pending-issuers', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setPendingIssuers(data.issuers);
      }

      // Load platform stats
      try {
        const stats = await getPlatformStats();
        setPlatformStats(stats);
      } catch (error) {
        console.error('Failed to load platform stats:', error);
      }

    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleConnectWallet = async () => {
    try {
      const { address } = await connectWallet();
      setWalletAddress(address);
      
      // Update user data
      const updatedUser = { ...user, walletAddress: address };
      localStorage.setItem('user', JSON.stringify(updatedUser));
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handleApproveIssuer = async (issuer: PendingIssuer) => {
    if (!walletAddress) {
      alert('Please connect your MetaMask wallet first');
      return;
    }

    if (!issuer.walletAddress) {
      const wallet = prompt(`Enter wallet address for ${issuer.organization}:`);
      if (!wallet) return;
      issuer.walletAddress = wallet;
    }

    setApproving(issuer.id);

    try {
      // Step 1: Approve in database
      const token = localStorage.getItem('token');
      const response = await fetch('/api/admin/approve-issuer', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          userId: issuer.id,
          walletAddress: issuer.walletAddress,
          organizationName: issuer.organization
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to approve issuer');
      }

      // Step 2: Authorize on blockchain (client-side with MetaMask)
      const { authorizeIssuer } = await import('@/lib/blockchain');
      await authorizeIssuer(issuer.walletAddress, issuer.organization);

      alert('Issuer approved and authorized on blockchain!');
      
      // Reload data
      loadData(token!);

    } catch (error: any) {
      alert('Error: ' + error.message);
    } finally {
      setApproving(null);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/');
  };

  if (!user || loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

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
              <span className="ml-4 px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm font-semibold">
                Admin
              </span>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-gray-700">{user.name}</span>
              <button
                onClick={handleLogout}
                className="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
              <p className="text-gray-600 mt-2">Manage the certificate verification platform</p>
            </div>
            <Link
              href="/admin/super"
              className="px-6 py-3 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 transition flex items-center space-x-2"
            >
              <span>🏛️</span>
              <span>Super Admin Panel</span>
            </Link>
          </div>
        </div>

        {/* Wallet Connection */}
        {!walletAddress ? (
          <div className="bg-yellow-50 border-2 border-yellow-200 rounded-lg p-6 mb-8">
            <h3 className="text-lg font-semibold text-yellow-900 mb-3">
              🔐 Connect Your Admin Wallet
            </h3>
            <p className="text-yellow-800 mb-4">
              You need to connect your MetaMask wallet to authorize issuers on the blockchain.
            </p>
            <button
              onClick={handleConnectWallet}
              className="bg-yellow-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-yellow-700 transition"
            >
              Connect MetaMask Wallet
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Admin Wallet</p>
                <p className="text-lg font-mono font-semibold text-gray-900">{formatAddress(walletAddress)}</p>
              </div>
              <span className="px-4 py-2 bg-green-100 text-green-800 rounded-full text-sm font-semibold">
                ✓ Connected
              </span>
            </div>
          </div>
        )}

        {/* Platform Stats */}
        {platformStats && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow-lg p-6">
              <div className="text-3xl font-bold text-indigo-600">{platformStats.totalCertificates}</div>
              <div className="text-gray-600 mt-1">Total Certificates</div>
            </div>
            <div className="bg-white rounded-lg shadow-lg p-6">
              <div className="text-3xl font-bold text-green-600">{platformStats.totalIssuers}</div>
              <div className="text-gray-600 mt-1">Authorized Issuers</div>
            </div>
            <div className="bg-white rounded-lg shadow-lg p-6">
              <div className="text-3xl font-bold text-orange-600">{pendingIssuers.length}</div>
              <div className="text-gray-600 mt-1">Pending Approvals</div>
            </div>
          </div>
        )}

        {/* Pending Issuers */}
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="px-6 py-4 bg-indigo-600">
            <h2 className="text-xl font-bold text-white">Pending Issuer Approvals</h2>
          </div>
          
          <div className="p-6">
            {pendingIssuers.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-5xl mb-4">✅</div>
                <p className="text-gray-600 text-lg">No pending approvals</p>
              </div>
            ) : (
              <div className="space-y-4">
                {pendingIssuers.map((issuer) => (
                  <div key={issuer.id} className="border border-gray-200 rounded-lg p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900">{issuer.organization}</h3>
                        <div className="mt-2 space-y-1 text-sm text-gray-600">
                          <p><span className="font-medium">Name:</span> {issuer.name}</p>
                          <p><span className="font-medium">Email:</span> {issuer.email}</p>
                          {issuer.walletAddress && (
                            <p><span className="font-medium">Wallet:</span> <span className="font-mono">{formatAddress(issuer.walletAddress)}</span></p>
                          )}
                          <p><span className="font-medium">Registered:</span> {new Date(issuer.createdAt).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <div className="ml-4 flex flex-col items-end">
                        <button
                          onClick={() => handleApproveIssuer(issuer)}
                          disabled={approving === issuer.id || !walletAddress}
                          className="bg-green-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition"
                          title={!walletAddress ? 'Connect your wallet first' : ''}
                        >
                          {approving === issuer.id ? 'Approving...' : '✓ Approve & Authorize'}
                        </button>
                        {!walletAddress && (
                          <p className="text-xs text-red-600 mt-1">⚠️ Connect wallet first</p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
