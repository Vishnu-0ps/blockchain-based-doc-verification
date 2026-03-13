'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  connectWallet, 
  issueCertificate, 
  getIssuerStats,
  checkIsAuthorizedIssuer,
  getIssuerCertificates,
  getIssuerRevokedCertificates,
  revokeCertificate
} from '@/lib/blockchain';
import { generatePDFHash, formatAddress } from '@/lib/utils';

export default function IssuerDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [walletAddress, setWalletAddress] = useState('');
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'issue' | 'batch' | 'view' | 'revoked' | 'students'>('issue');
  
  // Issue form state
  const [file, setFile] = useState<File | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [metadata, setMetadata] = useState({
    studentName: '',
    course: '',
    grade: '',
    metadataURI: ''
  });
  const [issuing, setIssuing] = useState(false);
  const [issueSuccess, setIssueSuccess] = useState('');
  const [issueError, setIssueError] = useState('');

  // Batch issue state
  const [batchFiles, setBatchFiles] = useState<FileList | null>(null);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [batchIssuing, setBatchIssuing] = useState(false);
  const [batchProgress, setBatchProgress] = useState(0);
  const [batchResults, setBatchResults] = useState<any[]>([]);

  // View certificates state
  const [certificates, setCertificates] = useState<any[]>([]);
  const [loadingCertificates, setLoadingCertificates] = useState(false);
  const [revokedCertificates, setRevokedCertificates] = useState<any[]>([]);
  const [loadingRevoked, setLoadingRevoked] = useState(false);
  const [revokingHash, setRevokingHash] = useState<string | null>(null);

  // Students management state
  const [students, setStudents] = useState<any[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [uploadingStudents, setUploadingStudents] = useState(false);
  const [uploadResult, setUploadResult] = useState<any>(null);
  
  // Single student add state
  const [singleStudent, setSingleStudent] = useState({
    name: '',
    email: '',
    studentId: '',
    dateOfBirth: '',
    course: '',
    enrollmentYear: ''
  });
  const [addingStudent, setAddingStudent] = useState(false);

  useEffect(() => {
    // Check authentication
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    if (!token || !userData) {
      router.push('/login');
      return;
    }

    const parsedUser = JSON.parse(userData);
    if (parsedUser.role !== 'issuer') {
      router.push('/');
      return;
    }

    setUser(parsedUser);

    // Check if approved
    if (!parsedUser.isApproved) {
      router.push('/issuer/pending');
      return;
    }

    // Load wallet if saved
    if (parsedUser.walletAddress) {
      setWalletAddress(parsedUser.walletAddress);
      checkAuthorization(parsedUser.walletAddress);
      loadStats(parsedUser.walletAddress);
    } else {
      // Auto-prompt for wallet connection if not connected
      setTimeout(() => {
        if (typeof window !== 'undefined' && window.ethereum) {
          handleConnectWallet().catch(console.error);
        }
      }, 1000);
    }

    // Load students
    loadStudents();
  }, [router]);

  // Auto-load data when switching to relevant tabs
  useEffect(() => {
    if (!walletAddress) return;

    if (activeTab === 'view') {
      loadCertificates();
    } else if (activeTab === 'revoked') {
      loadRevokedCertificates();
    }
  }, [activeTab, walletAddress]);

  const checkAuthorization = async (address: string) => {
    try {
      const authorized = await checkIsAuthorizedIssuer(address);
      setIsAuthorized(authorized);
    } catch (error) {
      console.error('Failed to check authorization:', error);
    }
  };

  const loadStats = async (address: string) => {
    try {
      const issuerStats = await getIssuerStats(address);
      setStats(issuerStats);
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const handleConnectWallet = async () => {
    try {
      const { address } = await connectWallet();
      setWalletAddress(address);
      
      // Update user data
      const updatedUser = { ...user, walletAddress: address };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      
      await checkAuthorization(address);
      await loadStats(address);
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.type !== 'application/pdf') {
        setIssueError('Please upload a PDF file');
        return;
      }
      setFile(selectedFile);
      setIssueError('');
    }
  };

  const handleIssueCertificate = async () => {
    if (!file) {
      setIssueError('Please upload a certificate PDF');
      return;
    }

    if (!selectedStudentId) {
      setIssueError('Please select a student');
      return;
    }

    if (!walletAddress) {
      setIssueError('Please connect your MetaMask wallet');
      return;
    }

    if (!isAuthorized) {
      setIssueError('Your wallet is not authorized. Please contact admin.');
      return;
    }

    setIssuing(true);
    setIssueError('');
    setIssueSuccess('');

    try {
      // Generate hash from PDF
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const certHash = generatePDFHash(buffer);

      // Get selected student info
      const student = students.find(s => s.id === selectedStudentId);
      const metadataURI = metadata.metadataURI || `student:${student?.studentId}`;

      // Issue to blockchain
      const result = await issueCertificate(certHash, metadataURI);

      setIssueSuccess(`Certificate issued successfully to ${student?.name}! Transaction: ${result.transactionHash}`);
      
      // Reset form
      setFile(null);
      setSelectedStudentId('');
      setMetadata({ studentName: '', course: '', grade: '', metadataURI: '' });
      
      // Reload stats
      await loadStats(walletAddress);

    } catch (error: any) {
      setIssueError(error.message || 'Failed to issue certificate');
    } finally {
      setIssuing(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/');
  };

  const handleBatchIssue = async () => {
    if (!batchFiles || batchFiles.length === 0) {
      alert('Please select PDF files');
      return;
    }

    if (batchFiles.length > 100) {
      alert('Maximum 100 certificates per batch');
      return;
    }

    if (!isAuthorized) {
      alert('Your wallet is not authorized');
      return;
    }

    setBatchIssuing(true);
    setBatchProgress(0);
    const results: any[] = [];

    try {
      // Generate hashes from all PDFs
      const hashes: string[] = [];
      const metadataURIs: string[] = [];

      for (let i = 0; i < batchFiles.length; i++) {
        const file = batchFiles[i];
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const hash = generatePDFHash(buffer);
        
        // Try to match filename with student ID
        // Expected format: certificate-{studentId}.pdf or {studentId}.pdf
        const fileName = file.name.replace('.pdf', '');
        let metadataURI = '';
        
        // Try to extract student ID from filename
        const studentIdMatch = fileName.match(/[Ss]?(\d+)/);
        if (studentIdMatch) {
          const possibleStudentId = studentIdMatch[0];
          const student = students.find(s => 
            s.studentId.toLowerCase() === possibleStudentId.toLowerCase() ||
            s.studentId.toLowerCase().includes(possibleStudentId.toLowerCase())
          );
          if (student) {
            metadataURI = `student:${student.studentId}|${student.name}`;
          }
        }
        
        hashes.push(hash);
        metadataURIs.push(metadataURI);
        
        setBatchProgress(Math.round(((i + 1) / batchFiles.length) * 50));
      }

      // Call batchIssueCertificates
      const { batchIssueCertificates } = await import('@/lib/blockchain');
      const result = await batchIssueCertificates(hashes, metadataURIs);

      setBatchProgress(100);
      
      for (let i = 0; i < batchFiles.length; i++) {
        results.push({
          fileName: batchFiles[i].name,
          hash: hashes[i],
          metadata: metadataURIs[i] || 'No student matched',
          status: 'success'
        });
      }

      setBatchResults(results);
      alert(`Successfully issued ${hashes.length} certificates! Tx: ${result.transactionHash}`);
      
      // Reload stats
      await loadStats(walletAddress);
    } catch (error: any) {
      alert('Batch issuance failed: ' + error.message);
      console.error(error);
    } finally {
      setBatchIssuing(false);
    }
  };

  const parseCsvData = async (csvContent: string) => {
    const lines = csvContent.trim().split('\n');
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    
    const data: any[] = [];
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',');
      const row: any = {};
      headers.forEach((header, index) => {
        row[header] = values[index]?.trim() || '';
      });
      data.push(row);
    }
    return data;
  };

  // Helper to parse student info from metadata
  const parseMetadata = (metadataURI: string) => {
    if (!metadataURI) return null;
    
    // Format: "student:123|John Doe" or "student:123"
    if (metadataURI.startsWith('student:')) {
      const parts = metadataURI.substring(8).split('|');
      return {
        studentId: parts[0],
        studentName: parts[1] || null
      };
    }
    return null;
  };

  const loadCertificates = async () => {
    if (!walletAddress) return;
    
    setLoadingCertificates(true);
    try {
      const result = await getIssuerCertificates(walletAddress);
      setCertificates(result.certificates);
    } catch (error: any) {
      console.error('Failed to load certificates:', error);
      alert('Failed to load certificates: ' + error.message);
    } finally {
      setLoadingCertificates(false);
    }
  };

  const loadRevokedCertificates = async () => {
    if (!walletAddress) return;
    
    setLoadingRevoked(true);
    try {
      const result = await getIssuerRevokedCertificates(walletAddress);
      setRevokedCertificates(result.certificates);
    } catch (error: any) {
      console.error('Failed to load revoked certificates:', error);
      alert('Failed to load revoked certificates: ' + error.message);
    } finally {
      setLoadingRevoked(false);
    }
  };

  const handleRevokeCertificate = async (certHash: string) => {
    if (!confirm('Are you sure you want to revoke this certificate? This action cannot be undone.')) {
      return;
    }

    setRevokingHash(certHash);
    
    try {
      console.log('[Revoke] Starting revocation for:', certHash);
      
      if (!walletAddress) {
        throw new Error('Wallet not connected. Please connect your wallet first.');
      }

      const result = await revokeCertificate(certHash);
      console.log('[Revoke] Success:', result);
      
      alert(`✅ Certificate revoked successfully!\n\nTransaction: ${result.transactionHash}\n\nThe certificate is now permanently revoked on the blockchain.`);
      
      // Reload data to reflect changes
      await Promise.all([
        loadStats(walletAddress),
        loadCertificates(),
        loadRevokedCertificates()
      ]);
      
    } catch (error: any) {
      console.error('[Revoke] Error:', error);
      alert('❌ Failed to revoke certificate:\n\n' + (error.message || 'Unknown error'));
    } finally {
      setRevokingHash(null);
    }
  };

  // Student management functions
  const loadStudents = async () => {
    setLoadingStudents(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/issuer/students', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Loaded students:', data);
        setStudents(data.students || []);
      } else {
        console.error('Failed to load students:', response.status, await response.text());
      }
    } catch (error: any) {
      console.error('Failed to load students:', error);
    } finally {
      setLoadingStudents(false);
    }
  };

  const handleExcelUpload = async () => {
    if (!excelFile) {
      alert('Please select an Excel file');
      return;
    }

    setUploadingStudents(true);
    setUploadResult(null);

    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('file', excelFile);

      const response = await fetch('/api/issuer/students/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        // Show validation errors if available
        if (data.errors && data.errors.length > 0) {
          const errorList = data.errors.join('\n');
          alert(`Upload failed with validation errors:\n\n${errorList}\n\nPlease fix these errors and try again.`);
        } else {
          alert('Upload failed: ' + (data.error || 'Unknown error'));
        }
        return;
      }

      setUploadResult(data);
      setExcelFile(null);
      await loadStudents();
      
      alert(`Successfully created ${data.created} students!${data.skipped > 0 ? ` (${data.skipped} skipped - already exist)` : ''}`);
    } catch (error: any) {
      alert('Upload failed: ' + error.message);
    } finally {
      setUploadingStudents(false);
    }
  };

  const handleAddSingleStudent = async () => {
    if (!singleStudent.name || !singleStudent.email || !singleStudent.studentId || !singleStudent.dateOfBirth) {
      alert('Please fill in all required fields (name, email, student ID, date of birth)');
      return;
    }

    setAddingStudent(true);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/issuer/students/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(singleStudent)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to add student');
      }

      alert(`Student ${singleStudent.name} added successfully!`);
      
      // Reset form
      setSingleStudent({
        name: '',
        email: '',
        studentId: '',
        dateOfBirth: '',
        course: '',
        enrollmentYear: ''
      });
      
      await loadStudents();
    } catch (error: any) {
      alert('Failed to add student: ' + error.message);
    } finally {
      setAddingStudent(false);
    }
  };

  const downloadExcelTemplate = () => {
    const template = `name,email,studentId,dateOfBirth,course,enrollmentYear
John Doe,john@example.com,S001,01-01-2000,Computer Science,2020
Jane Smith,jane@example.com,S002,15-05-1999,Mathematics,2020`;
    
    const blob = new Blob([template], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'students-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Load certificates when switching to view tabs
  useEffect(() => {
    if (activeTab === 'view' && walletAddress) {
      loadCertificates();
    } else if (activeTab === 'revoked' && walletAddress) {
      loadRevokedCertificates();
    } else if (activeTab === 'students') {
      loadStudents();
    }
  }, [activeTab, walletAddress]);

  if (!user) {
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
              <span className="ml-4 px-3 py-1 bg-indigo-100 text-indigo-800 rounded-full text-sm font-semibold">
                Issuer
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
          <h1 className="text-3xl font-bold text-gray-900">Issuer Dashboard</h1>
          <p className="text-gray-600 mt-2">{user.organization}</p>
        </div>

        {/* Wallet Connection */}
        {!walletAddress ? (
          <div className="bg-yellow-50 border-2 border-yellow-200 rounded-lg p-6 mb-8">
            <h3 className="text-lg font-semibold text-yellow-900 mb-3">
              🔐 Connect Your Wallet
            </h3>
            <p className="text-yellow-800 mb-4">
              You need to connect your MetaMask wallet to issue certificates on the blockchain.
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
                <p className="text-sm text-gray-600">Connected Wallet</p>
                <p className="text-lg font-mono font-semibold text-gray-900">{formatAddress(walletAddress)}</p>
              </div>
              <div>
                {isAuthorized ? (
                  <span className="px-4 py-2 bg-green-100 text-green-800 rounded-full text-sm font-semibold">
                    ✓ Authorized
                  </span>
                ) : (
                  <span className="px-4 py-2 bg-red-100 text-red-800 rounded-full text-sm font-semibold">
                    ✗ Not Authorized
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow-lg p-6">
              <div className="text-3xl font-bold text-indigo-600">{stats.totalIssued}</div>
              <div className="text-gray-600 mt-1">Total Issued</div>
            </div>
            <div className="bg-white rounded-lg shadow-lg p-6">
              <div className="text-3xl font-bold text-green-600">
                {stats.totalIssued - stats.totalRevoked}
              </div>
              <div className="text-gray-600 mt-1">Active</div>
            </div>
            <div className="bg-white rounded-lg shadow-lg p-6">
              <div className="text-3xl font-bold text-red-600">{stats.totalRevoked}</div>
              <div className="text-gray-600 mt-1">Revoked</div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="flex border-b">
            <button
              onClick={() => setActiveTab('issue')}
              className={`flex-1 px-6 py-4 font-semibold ${
                activeTab === 'issue'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              📝 Issue Single
            </button>
            <button
              onClick={() => setActiveTab('batch')}
              className={`flex-1 px-6 py-4 font-semibold ${
                activeTab === 'batch'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              📦 Batch Issue
            </button>
            <button
              onClick={() => setActiveTab('view')}
              className={`flex-1 px-6 py-4 font-semibold ${
                activeTab === 'view'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              📋 View Issued
            </button>
            <button
              onClick={() => setActiveTab('revoked')}
              className={`flex-1 px-6 py-4 font-semibold ${
                activeTab === 'revoked'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              🚫 View Revoked
            </button>
            <button
              onClick={() => setActiveTab('students')}
              className={`flex-1 px-6 py-4 font-semibold ${
                activeTab === 'students'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              👥 Manage Students
            </button>
          </div>

          {/* Issue Tab */}
          {activeTab === 'issue' && (
            <div className="p-8">
              <h3 className="text-xl font-bold text-gray-900 mb-6">Issue Single Certificate</h3>
              
              <div className="space-y-6">
                {/* File Upload */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Certificate PDF *
                  </label>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-indigo-500 transition">
                    <input
                      type="file"
                      accept=".pdf"
                      onChange={handleFileUpload}
                      className="hidden"
                      id="cert-upload"
                    />
                    <label htmlFor="cert-upload" className="cursor-pointer">
                      <div className="text-4xl mb-2">📄</div>
                      <p className="text-sm font-semibold text-gray-700">
                        {file ? file.name : 'Click to upload certificate PDF'}
                      </p>
                    </label>
                  </div>
                </div>

                {/* Student Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select Student *
                  </label>
                  {students.length === 0 ? (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                      <p className="text-yellow-800 text-sm">
                        ⚠️ No students found. Please go to <strong>Manage Students</strong> tab to upload student records first.
                      </p>
                    </div>
                  ) : (
                    <select
                      value={selectedStudentId}
                      onChange={(e) => {
                        setSelectedStudentId(e.target.value);
                        const student = students.find(s => s.id === e.target.value);
                        if (student) {
                          setMetadata({
                            ...metadata,
                            studentName: student.name,
                            course: student.course || ''
                          });
                        }
                      }}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    >
                      <option value="">-- Select Student --</option>
                      {students.map(student => (
                        <option key={student.id} value={student.id}>
                          {student.studentId} - {student.name} ({student.course || 'No course'})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Grade */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Grade/Division (Optional)
                  </label>
                  <input
                    type="text"
                    value={metadata.grade}
                    onChange={(e) => setMetadata({ ...metadata, grade: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="First Class, GPA 3.8"
                  />
                </div>

                {/* Metadata URI */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Metadata URI (Optional)
                  </label>
                  <input
                    type="text"
                    value={metadata.metadataURI}
                    onChange={(e) => setMetadata({ ...metadata, metadataURI: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="ipfs://..."
                  />
                </div>

                {/* Success Message */}
                {issueSuccess && (
                  <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                    <p className="text-green-800 text-sm">✅ {issueSuccess}</p>
                  </div>
                )}

                {/* Error Message */}
                {issueError && (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-red-800 text-sm">⚠️ {issueError}</p>
                  </div>
                )}

                {/* Issue Button */}
                <button
                  onClick={handleIssueCertificate}
                  disabled={issuing || !file || !walletAddress || !isAuthorized}
                  className="w-full bg-indigo-600 text-white py-4 rounded-lg font-bold text-lg hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition"
                >
                  {issuing ? 'Issuing to Blockchain...' : '🚀 Issue Certificate'}
                </button>
              </div>
            </div>
          )}

          {/* Batch Issue Tab */}
          {activeTab === 'batch' && (
            <div className="p-8">
              <h3 className="text-xl font-bold text-gray-900 mb-6">Batch Issue Certificates</h3>
              <p className="text-gray-600 mb-6">
                Upload multiple certificate PDFs to issue them all in one blockchain transaction. 
                Maximum 100 certificates per batch.
              </p>
              
              <div className="space-y-6">
                {/* PDF Files Upload */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select Certificate PDFs (Max 100)
                  </label>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-indigo-500 transition">
                    <input
                      type="file"
                      accept=".pdf"
                      multiple
                      onChange={(e) => setBatchFiles(e.target.files)}
                      className="hidden"
                      id="batch-upload"
                    />
                    <label htmlFor="batch-upload" className="cursor-pointer">
                      <div className="text-4xl mb-2">📚</div>
                      <p className="text-sm font-semibold text-gray-700">
                        {batchFiles ? `${batchFiles.length} files selected` : 'Click to select multiple PDFs'}
                      </p>
                    </label>
                  </div>
                </div>

                {/* Student Matching Info */}
                <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
                  <p className="text-sm font-semibold text-indigo-900 mb-2">
                    💡 Automatic Student Matching:
                  </p>
                  <p className="text-xs text-indigo-800 mb-2">
                    Name your PDF files with student IDs to automatically link certificates to students.
                  </p>
                  <div className="text-xs text-indigo-700 space-y-1">
                    <p>✅ <strong>certificate-S2020001.pdf</strong> → Matches student S2020001</p>
                    <p>✅ <strong>S2020001.pdf</strong> → Matches student S2020001</p>
                    <p>✅ <strong>john-doe-001.pdf</strong> → Matches student with ID containing "001"</p>
                    <p className="mt-2 text-indigo-600">Students: {students.length} registered | Ready for batch issuance</p>
                  </div>
                </div>

                {/* CSV Upload (Optional) */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    CSV Metadata (Optional - Legacy)
                  </label>
                  <p className="text-xs text-gray-500 mb-2">
                    Upload a CSV with columns: filename, studentName, course, grade, metadataURI
                  </p>
                  <input
                    type="file"
                    accept=".csv"
                    onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
                    className="block w-full text-sm text-gray-500
                      file:mr-4 file:py-2 file:px-4
                      file:rounded-md file:border-0
                      file:text-sm file:font-semibold
                      file:bg-indigo-50 file:text-indigo-700
                      hover:file:bg-indigo-100"
                  />
                </div>

                {/* CSV Template Download */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-sm text-blue-800 mb-2">
                    <strong>CSV Template Format:</strong>
                  </p>
                  <code className="text-xs bg-white p-2 rounded block text-blue-900">
                    filename,studentName,course,grade,metadataURI<br/>
                    cert1.pdf,John Doe,Computer Science,First Class,ipfs://...<br/>
                    cert2.pdf,Jane Smith,Mathematics,Second Class,ipfs://...
                  </code>
                  <button
                    onClick={() => {
                      const template = 'filename,studentName,course,grade,metadataURI\ncert1.pdf,John Doe,Computer Science,First Class,ipfs://example1\ncert2.pdf,Jane Smith,Mathematics,Second Class,ipfs://example2';
                      const blob = new Blob([template], { type: 'text/csv' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = 'batch-template.csv';
                      a.click();
                    }}
                    className="mt-2 text-sm text-blue-600 hover:text-blue-800 underline"
                  >
                    Download CSV Template
                  </button>
                </div>

                {/* Progress Bar */}
                {batchIssuing && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm text-gray-600">
                      <span>Processing...</span>
                      <span>{batchProgress}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-4">
                      <div
                        className="bg-indigo-600 h-4 rounded-full transition-all duration-300"
                        style={{ width: `${batchProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Batch Results */}
                {batchResults.length > 0 && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4 max-h-60 overflow-y-auto">
                    <h4 className="font-semibold text-green-900 mb-2">
                      ✅ Batch Issuance Complete
                    </h4>
                    <ul className="space-y-1">
                      {batchResults.map((result, index) => (
                        <li key={index} className="text-sm text-green-800">
                          <strong>{result.fileName}</strong>: {result.hash.substring(0, 16)}...
                          {result.metadata && (
                            <span className="ml-2 text-green-600">
                              ({result.metadata})
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Batch Issue Button */}
                <button
                  onClick={handleBatchIssue}
                  disabled={batchIssuing || !batchFiles || !isAuthorized}
                  className="w-full bg-indigo-600 text-white py-4 rounded-lg font-bold text-lg hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition"
                >
                  {batchIssuing ? `Processing (${batchProgress}%)...` : '🚀 Issue Batch'}
                </button>

                {/* Info Box */}
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <p className="text-sm text-yellow-800">
                    <strong>💡 Benefits of Batch Issuance:</strong>
                  </p>
                  <ul className="text-sm text-yellow-800 ml-4 mt-2 space-y-1">
                    <li>• 95% cheaper gas fees (1 transaction instead of 100)</li>
                    <li>• 99% faster processing (15 seconds vs 25 minutes)</li>
                    <li>• Perfect for graduation ceremonies</li>
                    <li>• All certificates verified on blockchain instantly</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* View Tab */}
          {activeTab === 'view' && (
            <div className="p-8">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="text-xl font-bold text-gray-900">All Issued Certificates</h3>
                  <p className="text-gray-600 text-sm mt-1">
                    Total: {certificates.length} | Active: {certificates.filter(c => !c.revoked).length}
                  </p>
                </div>
                <button
                  onClick={loadCertificates}
                  disabled={loadingCertificates}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-gray-300"
                >
                  {loadingCertificates ? '⏳ Loading...' : '🔄 Refresh'}
                </button>
              </div>

              {loadingCertificates ? (
                <div className="text-center py-12">
                  <div className="text-4xl mb-4">⏳</div>
                  <p className="text-gray-600">Loading certificates from blockchain...</p>
                </div>
              ) : certificates.length === 0 ? (
                <div className="text-center py-12">
                  <div className="text-6xl mb-4">📜</div>
                  <p className="text-gray-600 text-lg">No certificates issued yet</p>
                  <p className="text-gray-500 text-sm mt-2">
                    Start by issuing your first certificate using the Issue Single tab
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Certificate Hash
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Student Info
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Issued Date
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {certificates.map((cert, index) => {
                        const studentInfo = parseMetadata(cert.metadataURI);
                        return (
                        <tr key={index} className={cert.revoked ? 'bg-red-50' : ''}>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-mono text-gray-900">
                              {cert.hash.substring(0, 10)}...{cert.hash.substring(cert.hash.length - 8)}
                            </div>
                            <div className="text-xs text-gray-500">
                              <a 
                                href={`/verify?hash=${cert.hash}`} 
                                target="_blank"
                                className="text-indigo-600 hover:text-indigo-800"
                              >
                                View Certificate →
                              </a>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            {studentInfo ? (
                              <div>
                                <div className="text-sm font-medium text-gray-900">
                                  {studentInfo.studentName || 'Unknown'}
                                </div>
                                <div className="text-xs text-gray-500">
                                  ID: {studentInfo.studentId}
                                </div>
                              </div>
                            ) : (
                              <span className="text-sm text-gray-400">No student info</span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {cert.revoked ? (
                              <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">
                                ❌ Revoked
                              </span>
                            ) : (
                              <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                                ✅ Active
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {new Date(cert.issuedAt * 1000).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            {!cert.revoked && (
                              <button
                                onClick={() => handleRevokeCertificate(cert.hash)}
                                disabled={revokingHash === cert.hash}
                                className="text-red-600 hover:text-red-900 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                {revokingHash === cert.hash ? '⏳ Revoking...' : 'Revoke'}
                              </button>
                            )}
                          </td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* View Revoked Tab */}
          {activeTab === 'revoked' && (
            <div className="p-8">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="text-xl font-bold text-gray-900">Revoked Certificates</h3>
                  <p className="text-gray-600 text-sm mt-1">
                    Total Revoked: {revokedCertificates.length}
                  </p>
                </div>
                <button
                  onClick={loadRevokedCertificates}
                  disabled={loadingRevoked}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-gray-300"
                >
                  {loadingRevoked ? '⏳ Loading...' : '🔄 Refresh'}
                </button>
              </div>

              {loadingRevoked ? (
                <div className="text-center py-12">
                  <div className="text-4xl mb-4">⏳</div>
                  <p className="text-gray-600">Loading revoked certificates...</p>
                </div>
              ) : revokedCertificates.length === 0 ? (
                <div className="text-center py-12">
                  <div className="text-6xl mb-4">✅</div>
                  <p className="text-gray-600 text-lg">No revoked certificates</p>
                  <p className="text-gray-500 text-sm mt-2">
                    All your issued certificates are currently active
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-red-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-red-900 uppercase tracking-wider">
                          Certificate Hash
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-red-900 uppercase tracking-wider">
                          Student Info
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-red-900 uppercase tracking-wider">
                          Issued Date
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-red-900 uppercase tracking-wider">
                          Revoked Date
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-red-900 uppercase tracking-wider">
                          View
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {revokedCertificates.map((cert, index) => {
                        const studentInfo = parseMetadata(cert.metadataURI);
                        return (
                        <tr key={index} className="bg-red-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-mono text-gray-900">
                              {cert.hash.substring(0, 10)}...{cert.hash.substring(cert.hash.length - 8)}
                            </div>
                            <div className="text-xs text-gray-500">
                              <a 
                                href={`/verify?hash=${cert.hash}`} 
                                target="_blank"
                                className="text-red-600 hover:text-red-800"
                              >
                                View Certificate →
                              </a>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            {studentInfo ? (
                              <div>
                                <div className="text-sm font-medium text-gray-900">
                                  {studentInfo.studentName || 'Unknown'}
                                </div>
                                <div className="text-xs text-gray-500">
                                  ID: {studentInfo.studentId}
                                </div>
                              </div>
                            ) : (
                              <span className="text-sm text-gray-400">No student info</span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                            {new Date(cert.issuedAt * 1000).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric'
                            })}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-red-700 font-semibold">
                            {cert.revokedAt ? new Date(cert.revokedAt * 1000).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            }) : 'N/A'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <a
                              href={`/verify?hash=${cert.hash}`}
                              target="_blank"
                              className="text-indigo-600 hover:text-indigo-900"
                            >
                              View Details →
                            </a>
                          </td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Manage Students Tab */}
          {activeTab === 'students' && (
            <div className="p-8">
              <div className="mb-8">
                <h3 className="text-xl font-bold text-gray-900 mb-2">Manage Students</h3>
                <p className="text-gray-600">
                  Upload Excel file to create student accounts. Students can login with their email and date of birth (DDMMYYYY) as password.
                </p>
              </div>

              {/* Upload Excel Section */}
              <div className="bg-indigo-50 border-2 border-indigo-200 rounded-lg p-6 mb-8">
                <h4 className="font-semibold text-indigo-900 mb-4">📤 Upload Student Records</h4>
                
                <div className="space-y-4">
                  {/* Excel File Upload */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Select Excel/CSV File
                    </label>
                    <input
                      type="file"
                      accept=".xlsx,.xls,.csv"
                      onChange={(e) => setExcelFile(e.target.files?.[0] || null)}
                      className="block w-full text-sm text-gray-500
                        file:mr-4 file:py-2 file:px-4
                        file:rounded-md file:border-0
                        file:text-sm file:font-semibold
                        file:bg-indigo-600 file:text-white
                        hover:file:bg-indigo-700
                        cursor-pointer"
                    />
                    {excelFile && (
                      <p className="mt-2 text-sm text-indigo-700">
                        Selected: {excelFile.name}
                      </p>
                    )}
                  </div>

                  {/* Template Info */}
                  <div className="bg-white border border-indigo-200 rounded-lg p-4">
                    <p className="text-sm font-semibold text-gray-900 mb-2">
                      📋 Required Excel Columns:
                    </p>
                    <div className="text-xs font-mono bg-gray-50 p-3 rounded">
                      <div className="grid grid-cols-2 gap-2">
                        <div><strong>name</strong> - Full name (required)</div>
                        <div><strong>email</strong> - Email address (required)</div>
                        <div><strong>studentId</strong> - Student ID (required)</div>
                        <div><strong>dateOfBirth</strong> - DD-MM-YYYY (required)</div>
                        <div><strong>course</strong> - Course name (optional)</div>
                        <div><strong>enrollmentYear</strong> - Year (optional)</div>
                      </div>
                    </div>
                    <button
                      onClick={downloadExcelTemplate}
                      className="mt-3 text-sm text-indigo-600 hover:text-indigo-800 underline font-semibold"
                    >
                      📥 Download Excel Template
                    </button>
                  </div>

                  {/* Upload Button */}
                  <button
                    onClick={handleExcelUpload}
                    disabled={!excelFile || uploadingStudents}
                    className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition"
                  >
                    {uploadingStudents ? '⏳ Uploading...' : '🚀 Upload & Create Students'}
                  </button>

                  {/* Upload Result */}
                  {uploadResult && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <p className="text-green-800 font-semibold mb-2">
                        ✅ Upload Complete!
                      </p>
                      <div className="text-sm text-green-700 space-y-1">
                        <p>• Created: {uploadResult.created} students</p>
                        {uploadResult.skipped > 0 && (
                          <p>• Skipped: {uploadResult.skipped} (already exist)</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Add Single Student Section */}
              <div className="bg-green-50 border-2 border-green-200 rounded-lg p-6 mb-8">
                <h4 className="font-semibold text-green-900 mb-4">➕ Add Single Student</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={singleStudent.name}
                      onChange={(e) => setSingleStudent({...singleStudent, name: e.target.value})}
                      placeholder="John Doe"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      value={singleStudent.email}
                      onChange={(e) => setSingleStudent({...singleStudent, email: e.target.value})}
                      placeholder="john@example.com"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Student ID <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={singleStudent.studentId}
                      onChange={(e) => setSingleStudent({...singleStudent, studentId: e.target.value})}
                      placeholder="S2020001"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Date of Birth <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={singleStudent.dateOfBirth}
                      onChange={(e) => setSingleStudent({...singleStudent, dateOfBirth: e.target.value})}
                      placeholder="DD-MM-YYYY (e.g., 01-01-2000)"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Course (Optional)
                    </label>
                    <input
                      type="text"
                      value={singleStudent.course}
                      onChange={(e) => setSingleStudent({...singleStudent, course: e.target.value})}
                      placeholder="Computer Science"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Enrollment Year (Optional)
                    </label>
                    <input
                      type="text"
                      value={singleStudent.enrollmentYear}
                      onChange={(e) => setSingleStudent({...singleStudent, enrollmentYear: e.target.value})}
                      placeholder="2020"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <button
                  onClick={handleAddSingleStudent}
                  disabled={addingStudent || !singleStudent.name || !singleStudent.email || !singleStudent.studentId || !singleStudent.dateOfBirth}
                  className="w-full mt-4 bg-green-600 text-white py-3 rounded-lg font-semibold hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition"
                >
                  {addingStudent ? '⏳ Adding Student...' : '✅ Add Student'}
                </button>

                <p className="text-xs text-green-700 mt-2">
                  💡 Password will be the date of birth in DDMMYYYY format (e.g., 01012000)
                </p>
              </div>

              {/* Students List */}
              <div>
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-lg font-bold text-gray-900">
                    Student Records ({students.length})
                  </h4>
                  <button
                    onClick={loadStudents}
                    disabled={loadingStudents}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-gray-300 text-sm"
                  >
                    {loadingStudents ? '⏳' : '🔄 Refresh'}
                  </button>
                </div>

                {loadingStudents ? (
                  <div className="text-center py-12">
                    <div className="text-4xl mb-4">⏳</div>
                    <p className="text-gray-600">Loading students...</p>
                  </div>
                ) : students.length === 0 ? (
                  <div className="text-center py-12 bg-gray-50 rounded-lg">
                    <div className="text-6xl mb-4">👥</div>
                    <p className="text-gray-600 text-lg">No students yet</p>
                    <p className="text-gray-500 text-sm mt-2">
                      Upload an Excel file to create student accounts
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            Student ID
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            Name
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            Email
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            Course
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            Enrollment Year
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            Date of Birth
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {students.map((student, index) => (
                          <tr key={index} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                              {student.studentId}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {student.name}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                              {student.email}
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-600">
                              {student.course || '-'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                              {student.enrollmentYear || '-'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                              {student.dateOfBirth || '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Important Info */}
              <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <p className="text-sm font-semibold text-yellow-900 mb-2">
                  ℹ️ Important Information:
                </p>
                <ul className="text-sm text-yellow-800 space-y-1 ml-4">
                  <li>• Students login with their <strong>email</strong> and date of birth as password</li>
                  <li>• Password format: <strong>DDMMYYYY</strong> (e.g., 01012000 for 1st Jan 2000)</li>
                  <li>• Students cannot self-register - only issuers can create accounts</li>
                  <li>• Each student is linked to your institution</li>
                  <li>• Duplicate emails will be skipped during upload</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
