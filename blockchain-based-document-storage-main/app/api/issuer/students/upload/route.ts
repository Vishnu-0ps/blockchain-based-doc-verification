import { NextResponse } from 'next/server';
import { verifyToken, createBulkStudents } from '@/lib/auth';
import * as XLSX from 'xlsx';

export async function POST(request: Request) {
  try {
    // Verify authentication
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const decoded = verifyToken(token);

    if (decoded.role !== 'issuer') {
      return NextResponse.json(
        { error: 'Only issuers can upload students' },
        { status: 403 }
      );
    }

    // Parse form data
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    // Read Excel file
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);

    // Validate and format student data
    const studentsData: any[] = [];
    const errors: string[] = [];

    for (let i = 0; i < data.length; i++) {
      const row: any = data[i];
      const rowNum = i + 2; // Excel row number (1 is header)

      // Validate required fields
      if (!row.name || !row.email || !row.studentId || !row.dateOfBirth) {
        errors.push(`Row ${rowNum}: Missing required fields (name, email, studentId, dateOfBirth)`);
        continue;
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(row.email)) {
        errors.push(`Row ${rowNum}: Invalid email format`);
        continue;
      }

      // Format date of birth (accept multiple formats)
      let formattedDOB = '';
      const dobStr = row.dateOfBirth.toString().trim();
      
      // Check if it's an Excel serial number (numeric value > 100)
      const numericValue = parseFloat(dobStr);
      if (!isNaN(numericValue) && numericValue > 100 && !dobStr.includes('-') && !dobStr.includes('/')) {
        // Convert Excel date serial number to actual date
        // Excel stores dates as days since 1900-01-01 (with 1900 being day 1)
        // JavaScript Date uses milliseconds since 1970-01-01
        // Excel's epoch is off by 25569 days (1900-01-01 to 1970-01-01)
        const excelEpoch = 25569; // Days between 1900-01-01 and 1970-01-01
        const millisecondsPerDay = 86400000;
        const date = new Date((numericValue - excelEpoch) * millisecondsPerDay);
        
        // Format as DDMMYYYY
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        formattedDOB = day + month + year;
      }
      // Try to parse different date formats
      else if (dobStr.match(/^\d{8}$/)) {
        // DDMMYYYY format
        formattedDOB = dobStr;
      } else if (dobStr.match(/^\d{1,2}[-\/]\d{1,2}[-\/]\d{4}$/)) {
        // DD-MM-YYYY or DD/MM/YYYY format (with or without leading zeros)
        const parts = dobStr.split(/[-\/]/);
        const day = parts[0].padStart(2, '0');
        const month = parts[1].padStart(2, '0');
        const year = parts[2];
        formattedDOB = day + month + year;
      } else if (dobStr.match(/^\d{4}[-\/]\d{1,2}[-\/]\d{1,2}$/)) {
        // YYYY-MM-DD format
        const parts = dobStr.split(/[-\/]/);
        const day = parts[2].padStart(2, '0');
        const month = parts[1].padStart(2, '0');
        const year = parts[0];
        formattedDOB = day + month + year; // Convert to DDMMYYYY
      } else {
        errors.push(`Row ${rowNum}: Invalid date format "${dobStr}". Use DD-MM-YYYY, DD/MM/YYYY, DDMMYYYY, or ensure Excel dates are properly formatted`);
        continue;
      }

      studentsData.push({
        name: row.name.trim(),
        email: row.email.trim().toLowerCase(),
        studentId: row.studentId.toString().trim(),
        dateOfBirth: formattedDOB,
        course: row.course?.toString().trim() || '',
        enrollmentYear: row.enrollmentYear?.toString().trim() || ''
      });
    }

    if (errors.length > 0) {
      return NextResponse.json(
        { 
          error: 'Validation errors found',
          errors,
          validRows: studentsData.length
        },
        { status: 400 }
      );
    }

    if (studentsData.length === 0) {
      return NextResponse.json(
        { error: 'No valid student data found in Excel file' },
        { status: 400 }
      );
    }

    // Create students in bulk
    const result = await createBulkStudents(studentsData, decoded.id);

    return NextResponse.json({
      success: true,
      message: `Successfully created ${result.created.length} students`,
      created: result.created.length,
      skipped: result.skipped.length,
      skippedEmails: result.skipped,
      students: result.created.map(s => ({
        id: s.id,
        name: s.name,
        email: s.email,
        studentId: s.studentId,
        course: s.course
      }))
    });

  } catch (error: any) {
    console.error('Student upload error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to upload students' },
      { status: 500 }
    );
  }
}
