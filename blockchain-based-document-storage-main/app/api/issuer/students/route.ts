import { NextResponse } from 'next/server';
import { verifyToken, getStudentsByIssuer } from '@/lib/auth';

export async function GET(request: Request) {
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
        { error: 'Only issuers can view students' },
        { status: 403 }
      );
    }

    // Get students for this issuer
    const students = await getStudentsByIssuer(decoded.id);
    console.log(`[GET /api/issuer/students] Issuer ID: ${decoded.id}, Found ${students.length} students`);

    // Return students without passwords
    const studentsData = students.map(s => ({
      id: s.id,
      name: s.name,
      email: s.email,
      studentId: s.studentId,
      dateOfBirth: s.dateOfBirth,
      course: s.course,
      enrollmentYear: s.enrollmentYear,
      walletAddress: s.walletAddress,
      createdAt: s.createdAt
    }));

    return NextResponse.json({
      success: true,
      count: studentsData.length,
      students: studentsData
    });

  } catch (error: any) {
    console.error('Fetch students error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch students' },
      { status: 500 }
    );
  }
}
