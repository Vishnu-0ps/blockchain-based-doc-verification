import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import jwt from 'jsonwebtoken';
import * as XLSX from 'xlsx';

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

    // Parse form data
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    // Read Excel file
    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);

    console.log(`Processing ${data.length} rows from Excel file`);

    let added = 0;
    let skipped = 0;
    const errors: string[] = [];

    // Process each row
    for (const row of data as any[]) {
      try {
        const collegeCode = String(row['College Code'] || row['CollegeCode'] || '').trim().toUpperCase();
        const collegeName = String(row['College Name'] || row['CollegeName'] || '').trim();
        
        if (!collegeCode || !collegeName) {
          skipped++;
          continue;
        }

        // Check if college already exists
        const existing = await prisma.college.findUnique({
          where: { collegeCode }
        });

        if (existing) {
          skipped++;
          continue;
        }

        // Create new college
        await prisma.college.create({
          data: {
            slNo: String(row['Sl.No.'] || row['SlNo'] || ''),
            collegeCode,
            collegeName,
            district: String(row['District'] || '').trim() || null,
            emailId: String(row['Email Id'] || row['EmailId'] || '').trim().toLowerCase() || null,
            mobileNo: String(row['Mobile No.'] || row['MobileNo'] || '').trim() || null,
            isActive: true
          }
        });

        added++;
      } catch (error: any) {
        console.error('Error processing row:', error);
        errors.push(error.message);
        skipped++;
      }
    }

    console.log(`Upload complete: ${added} added, ${skipped} skipped`);

    return NextResponse.json({
      success: true,
      added,
      skipped,
      total: data.length,
      errors: errors.length > 0 ? errors : undefined
    });

  } catch (error: any) {
    console.error('Error uploading colleges:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to upload colleges' },
      { status: 500 }
    );
  }
}
