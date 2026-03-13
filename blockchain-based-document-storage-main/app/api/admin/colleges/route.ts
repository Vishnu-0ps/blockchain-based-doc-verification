import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import jwt from 'jsonwebtoken';

export async function GET(request: NextRequest) {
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

    // Get all colleges
    const colleges = await prisma.college.findMany({
      orderBy: { collegeName: 'asc' }
    });

    return NextResponse.json({ success: true, colleges });
  } catch (error: any) {
    console.error('Error fetching colleges:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch colleges' },
      { status: 500 }
    );
  }
}
