import { NextResponse } from 'next/server';
import { searchColleges, findCollegeByCode } from '@/lib/colleges';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') || '';
    const code = searchParams.get('code');

    console.log('College search API - code param:', code);

    // If code is provided, return specific college
    if (code) {
      const college = findCollegeByCode(code);
      console.log('College lookup result for code', code, ':', college ? 'FOUND' : 'NOT FOUND');
      if (!college) {
        return NextResponse.json(
          { error: 'College not found' },
          { status: 404 }
        );
      }
      return NextResponse.json({ college });
    }

    // Otherwise, search colleges
    const colleges = searchColleges(query);
    
    return NextResponse.json({ 
      colleges,
      count: colleges.length 
    });

  } catch (error: any) {
    console.error('Error searching colleges:', error);
    return NextResponse.json(
      { error: 'Failed to search colleges' },
      { status: 500 }
    );
  }
}
