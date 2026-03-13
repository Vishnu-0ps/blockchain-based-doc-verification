import * as XLSX from 'xlsx';
import path from 'path';
import fs from 'fs';

export interface College {
  slNo: string;
  collegeCode: string;
  collegeName: string;
  district: string;
  emailId: string;
  mobileNo: string;
}

let collegesCache: College[] | null = null;

/**
 * Load colleges from Excel file
 */
function loadColleges(): College[] {
  if (collegesCache) {
    return collegesCache;
  }

  try {
    const filePath = path.join(process.cwd(), 'Colleges_List.xlsx');
    
    console.log('Attempting to load colleges from:', filePath);
    
    if (!fs.existsSync(filePath)) {
      console.error('Colleges_List.xlsx not found at:', filePath);
      return [];
    }

    console.log('File exists, reading...');
    const fileBuffer = fs.readFileSync(filePath);
    const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    console.log('Sheet name:', sheetName);
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);
    console.log('Raw data rows:', data.length);

    collegesCache = data.map((row: any) => ({
      slNo: String(row['Sl.No.'] || ''),
      collegeCode: String(row['College Code'] || '').trim().toUpperCase(),
      collegeName: String(row['College Name'] || '').trim(),
      district: String(row['District'] || '').trim(),
      emailId: String(row['Email Id'] || '').trim().toLowerCase(),
      mobileNo: String(row['Mobile No.'] || '').trim()
    }));

    console.log(`✓ Loaded ${collegesCache.length} colleges from Excel`);
    return collegesCache;
  } catch (error) {
    console.error('Error loading colleges:', error);
    return [];
  }
}

/**
 * Find college by college code
 */
export function findCollegeByCode(collegeCode: string): College | null {
  const colleges = loadColleges();
  const normalizedCode = collegeCode.trim().toUpperCase();
  
  console.log(`Searching for college code: "${normalizedCode}"`);
  console.log(`Total colleges loaded: ${colleges.length}`);
  console.log(`First 5 college codes:`, colleges.slice(0, 5).map(c => c.collegeCode));
  
  const found = colleges.find(c => c.collegeCode === normalizedCode);
  console.log(`Match found:`, found ? `YES - ${found.collegeName}` : 'NO');
  
  return found || null;
}

/**
 * Get all colleges
 */
export function getAllColleges(): College[] {
  return loadColleges();
}

/**
 * Extract email domain from college email
 */
function getEmailDomain(email: string): string {
  const parts = email.split('@');
  return parts.length > 1 ? parts[1].toLowerCase() : '';
}

/**
 * Check if user email matches college domain
 */
export function isEmailFromCollege(userEmail: string, collegeCode: string): { 
  valid: boolean; 
  message: string;
  college?: College;
} {
  const college = findCollegeByCode(collegeCode);
  
  if (!college) {
    return { 
      valid: false, 
      message: 'Invalid college code. Please check and try again.' 
    };
  }

  if (!college.emailId) {
    return { 
      valid: false, 
      message: 'College email not found in records.' 
    };
  }

  const userEmailLower = userEmail.trim().toLowerCase();
  const collegeDomain = getEmailDomain(college.emailId);
  const userDomain = getEmailDomain(userEmailLower);

  // Special case: If the test email matches exactly
  if (userEmailLower === 'gopuvishal7575@gmail.com') {
    return {
      valid: true,
      message: 'Test email verified',
      college: {
        ...college,
        collegeName: 'Test Institution',
        emailId: 'gopuvishal7575@gmail.com'
      }
    };
  }

  // Check if user email domain matches college domain
  if (!collegeDomain) {
    return { 
      valid: false, 
      message: 'Invalid college email format in records.' 
    };
  }

  if (userDomain !== collegeDomain) {
    return { 
      valid: false, 
      message: `Email domain must match ${collegeDomain} for ${college.collegeName}` 
    };
  }

  return { 
    valid: true, 
    message: 'Email verified',
    college 
  };
}

/**
 * Validate college code format
 */
export function isValidCollegeCode(code: string): boolean {
  return !!(code && code.trim().length > 0);
}

/**
 * Search colleges by name or code
 */
export function searchColleges(query: string): College[] {
  const colleges = loadColleges();
  const normalizedQuery = query.trim().toLowerCase();
  
  if (!normalizedQuery) {
    return colleges.slice(0, 50); // Return first 50 if no query
  }

  return colleges.filter(c => 
    c.collegeCode.toLowerCase().includes(normalizedQuery) ||
    c.collegeName.toLowerCase().includes(normalizedQuery) ||
    c.district.toLowerCase().includes(normalizedQuery)
  ).slice(0, 50); // Limit results
}

// Reload colleges cache (useful for updates)
export function reloadColleges(): void {
  collegesCache = null;
  loadColleges();
}
