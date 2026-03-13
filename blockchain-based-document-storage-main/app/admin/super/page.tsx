'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface College {
  id: string;
  slNo?: string;
  collegeCode: string;
  collegeName: string;
  district?: string;
  emailId?: string;
  mobileNo?: string;
  isActive: boolean;
  createdAt: string;
}

export default function SuperAdminPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [colleges, setColleges] = useState<College[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [uploadResult, setUploadResult] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'colleges' | 'users' | 'stats'>('colleges');

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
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
    await loadColleges(token);
  };

  const loadColleges = async (token: string) => {
    try {
      const response = await fetch('/api/admin/colleges', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setColleges(data.colleges);
      }
    } catch (error) {
      console.error('Failed to load colleges:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async () => {
    if (!file) {
      alert('Please select a file');
      return;
    }

    setUploading(true);
    setUploadResult(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const token = localStorage.getItem('token');
      const response = await fetch('/api/admin/colleges/upload', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });

      const data = await response.json();
      setUploadResult(data);

      if (data.success) {
        alert(`Successfully uploaded ${data.added} colleges!`);
        await loadColleges(token!);
        setFile(null);
      } else {
        alert('Upload failed: ' + data.error);
      }
    } catch (error: any) {
      alert('Upload failed: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleToggleCollege = async (collegeId: string, currentStatus: boolean) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/admin/colleges/toggle', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ collegeId, isActive: !currentStatus })
      });

      const data = await response.json();
      if (data.success) {
        await loadColleges(token!);
      }
    } catch (error) {
      console.error('Failed to toggle college:', error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/');
  };

  const filteredColleges = colleges.filter(college =>
    college.collegeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    college.collegeCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
    college.emailId?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100 flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100">
      {/* Header */}
      <div className="bg-white shadow-md">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link href="/admin/dashboard" className="text-2xl font-bold text-indigo-600">
                🏛️ CertChain
              </Link>
              <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm font-semibold">
                SUPER ADMIN
              </span>
            </div>
            <div className="flex items-center space-x-4">
              <Link
                href="/admin/dashboard"
                className="text-gray-600 hover:text-gray-900 font-medium"
              >
                ← Back to Dashboard
              </Link>
              <span className="text-gray-600">{user?.email}</span>
              <button
                onClick={handleLogout}
                className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Super Admin Panel</h1>
          <p className="text-gray-600">Manage colleges, users, and system settings</p>
        </div>

        {/* Tabs */}
        <div className="mb-6 border-b border-gray-200">
          <div className="flex space-x-8">
            <button
              onClick={() => setActiveTab('colleges')}
              className={`pb-4 px-2 font-semibold transition ${
                activeTab === 'colleges'
                  ? 'border-b-2 border-indigo-600 text-indigo-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              🏫 College Management
            </button>
            <button
              onClick={() => setActiveTab('users')}
              className={`pb-4 px-2 font-semibold transition ${
                activeTab === 'users'
                  ? 'border-b-2 border-indigo-600 text-indigo-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              👥 User Management
            </button>
            <button
              onClick={() => setActiveTab('stats')}
              className={`pb-4 px-2 font-semibold transition ${
                activeTab === 'stats'
                  ? 'border-b-2 border-indigo-600 text-indigo-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              📊 Statistics
            </button>
          </div>
        </div>

        {/* College Management Tab */}
        {activeTab === 'colleges' && (
          <div className="space-y-6">
            {/* Upload Section */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">📤 Upload College List</h2>
              <p className="text-gray-600 mb-4">
                Upload an Excel file (.xlsx) with college information. Required columns: College Code, College Name, Email Id, District, Mobile No.
              </p>
              
              <div className="flex items-center space-x-4">
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="flex-1 border border-gray-300 rounded-lg p-2"
                />
                <button
                  onClick={handleFileUpload}
                  disabled={!file || uploading}
                  className={`px-6 py-2 rounded-lg font-semibold ${
                    !file || uploading
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      : 'bg-indigo-600 text-white hover:bg-indigo-700'
                  }`}
                >
                  {uploading ? 'Uploading...' : 'Upload'}
                </button>
              </div>

              {uploadResult && (
                <div className={`mt-4 p-4 rounded-lg ${
                  uploadResult.success ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
                }`}>
                  <p className={uploadResult.success ? 'text-green-800' : 'text-red-800'}>
                    {uploadResult.success
                      ? `✅ Successfully added ${uploadResult.added} colleges, skipped ${uploadResult.skipped} duplicates`
                      : `❌ ${uploadResult.error}`}
                  </p>
                </div>
              )}
            </div>

            {/* College List */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold text-gray-900">📋 Registered Colleges</h2>
                <div className="flex items-center space-x-4">
                  <span className="text-gray-600">Total: {colleges.length}</span>
                  <input
                    type="text"
                    placeholder="Search colleges..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Code</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">College Name</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">District</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Email</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Mobile</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Status</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {filteredColleges.map((college) => (
                      <tr key={college.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm font-mono">{college.collegeCode}</td>
                        <td className="px-4 py-3 text-sm font-medium">{college.collegeName}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{college.district || '-'}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{college.emailId || '-'}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{college.mobileNo || '-'}</td>
                        <td className="px-4 py-3 text-sm">
                          <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                            college.isActive
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {college.isActive ? '✓ Active' : '✗ Inactive'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm">
                          <button
                            onClick={() => handleToggleCollege(college.id, college.isActive)}
                            className={`px-3 py-1 rounded text-xs font-semibold ${
                              college.isActive
                                ? 'bg-red-100 text-red-700 hover:bg-red-200'
                                : 'bg-green-100 text-green-700 hover:bg-green-200'
                            }`}
                          >
                            {college.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {filteredColleges.length === 0 && (
                  <div className="text-center py-12 text-gray-500">
                    {searchTerm ? 'No colleges found matching your search' : 'No colleges registered yet'}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* User Management Tab */}
        {activeTab === 'users' && (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">👥 User Management</h2>
            <p className="text-gray-600">Coming soon...</p>
          </div>
        )}

        {/* Statistics Tab */}
        {activeTab === 'stats' && (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">📊 System Statistics</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 bg-indigo-50 rounded-lg">
                <div className="text-3xl font-bold text-indigo-600">{colleges.length}</div>
                <div className="text-gray-600 mt-1">Total Colleges</div>
              </div>
              <div className="p-6 bg-green-50 rounded-lg">
                <div className="text-3xl font-bold text-green-600">
                  {colleges.filter(c => c.isActive).length}
                </div>
                <div className="text-gray-600 mt-1">Active Colleges</div>
              </div>
              <div className="p-6 bg-red-50 rounded-lg">
                <div className="text-3xl font-bold text-red-600">
                  {colleges.filter(c => !c.isActive).length}
                </div>
                <div className="text-gray-600 mt-1">Inactive Colleges</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
