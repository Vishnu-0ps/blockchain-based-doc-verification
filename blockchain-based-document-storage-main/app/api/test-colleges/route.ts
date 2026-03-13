import { NextResponse } from 'next/server';
import { getAllColleges } from '@/lib/colleges';

export async function GET() {
  try {
    const colleges = getAllColleges();
    const first5 = colleges.slice(0, 5);
    
    return NextResponse.json({
      totalCount: colleges.length,
      first5Colleges: first5,
      collegeCodeTypes: first5.map(c => ({
        code: c.collegeCode,
        type: typeof c.collegeCode,
        length: c.collegeCode.length
      }))
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
