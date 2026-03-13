import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import jwt from 'jsonwebtoken';

export async function POST(request: NextRequest) {
  try {
    // Verify admin token
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    
    if (decoded.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { collegeId, isActive } = await request.json();

    if (!collegeId || typeof isActive !== 'boolean') {
      return NextResponse.json(
        { error: 'Invalid request' },
        { status: 400 }
      );
    }

    // Update college status
    await prisma.college.update({
      where: { id: collegeId },
      data: { isActive }
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error toggling college:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to toggle college' },
      { status: 500 }
    );
  }
}
