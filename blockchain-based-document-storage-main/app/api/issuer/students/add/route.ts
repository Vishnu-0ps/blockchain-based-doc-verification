import { NextResponse } from 'next/server';
import { verifyToken, createBulkStudents } from '@/lib/auth';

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
        { error: 'Only issuers can add students' },
        { status: 403 }
      );
    }

    // Parse request body
    const body = await request.json();
    const { name, email, studentId, dateOfBirth, course, enrollmentYear } = body;

    // Validate required fields
    if (!name || !email || !studentId || !dateOfBirth) {
      return NextResponse.json(
        { error: 'Missing required fields: name, email, studentId, dateOfBirth' },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 }
      );
    }

    // Format date of birth
    let formattedDOB = '';
    const dobStr = dateOfBirth.toString().trim();
    
    // Check if it's an Excel serial number
    const numericValue = parseFloat(dobStr);
    if (!isNaN(numericValue) && numericValue > 100 && !dobStr.includes('-') && !dobStr.includes('/')) {
      const excelEpoch = 25569;
      const millisecondsPerDay = 86400000;
      const date = new Date((numericValue - excelEpoch) * millisecondsPerDay);
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      formattedDOB = day + month + year;
    } else if (dobStr.match(/^\d{8}$/)) {
      formattedDOB = dobStr;
    } else if (dobStr.match(/^\d{1,2}[-\/]\d{1,2}[-\/]\d{4}$/)) {
      const parts = dobStr.split(/[-\/]/);
      const day = parts[0].padStart(2, '0');
      const month = parts[1].padStart(2, '0');
      const year = parts[2];
      formattedDOB = day + month + year;
    } else if (dobStr.match(/^\d{4}[-\/]\d{1,2}[-\/]\d{1,2}$/)) {
      const parts = dobStr.split(/[-\/]/);
      const day = parts[2].padStart(2, '0');
      const month = parts[1].padStart(2, '0');
      const year = parts[0];
      formattedDOB = day + month + year;
    } else {
      return NextResponse.json(
        { error: `Invalid date format "${dobStr}". Use DD-MM-YYYY, DD/MM/YYYY, YYYY-MM-DD, or DDMMYYYY` },
        { status: 400 }
      );
    }

    // Create student
    const studentData = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      studentId: studentId.toString().trim(),
      dateOfBirth: formattedDOB,
      course: course?.toString().trim() || '',
      enrollmentYear: enrollmentYear?.toString().trim() || ''
    };

    const result = await createBulkStudents([studentData], decoded.id);

    if (result.skipped.length > 0) {
      return NextResponse.json(
        { error: `Student with email ${email} already exists` },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Student created successfully',
      student: {
        id: result.created[0].id,
        name: result.created[0].name,
        email: result.created[0].email,
        studentId: result.created[0].studentId,
        course: result.created[0].course
      }
    });

  } catch (error: any) {
    console.error('Add student error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to add student' },
      { status: 500 }
    );
  }
}
