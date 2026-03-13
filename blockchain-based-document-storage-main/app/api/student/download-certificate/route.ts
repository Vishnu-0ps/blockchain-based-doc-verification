import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import fs from 'fs';
import path from 'path';

export async function GET(req: NextRequest) {
  try {
    // Verify authentication
    const authHeader = req.headers.get('authorization');
    if (!authHeader) {
      return NextResponse.json({ error: 'No authorization header' }, { status: 401 });
    }

    const token = authHeader.replace('Bearer ', '');
    const decoded = verifyAuth(token);
    
    if (!decoded || decoded.role !== 'STUDENT') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    // Get certificate hash from query params
    const { searchParams } = new URL(req.url);
    const hash = searchParams.get('hash');

    if (!hash) {
      return NextResponse.json({ error: 'Certificate hash is required' }, { status: 400 });
    }

    // Find certificate in database
    const certificate = await prisma.certificate.findUnique({
      where: { certificateHash: hash },
      include: {
        student: true,
        issuer: true,
      },
    });

    if (!certificate) {
      return NextResponse.json({ error: 'Certificate not found' }, { status: 404 });
    }

    // Verify that this certificate belongs to the requesting student
    if (certificate.studentId !== decoded.userId) {
      return NextResponse.json({ error: 'Access denied to this certificate' }, { status: 403 });
    }

    // Check if PDF path exists
    if (!certificate.pdfPath) {
      return NextResponse.json({ 
        error: 'Certificate PDF not available. Please contact your issuer.' 
      }, { status: 404 });
    }

    // Read the PDF file
    const pdfPath = path.join(process.cwd(), 'public', certificate.pdfPath);
    
    if (!fs.existsSync(pdfPath)) {
      return NextResponse.json({ 
        error: 'Certificate file not found on server' 
      }, { status: 404 });
    }

    const pdfBuffer = fs.readFileSync(pdfPath);

    // Return PDF as blob
    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="certificate-${certificate.studentName.replace(/\s+/g, '-')}.pdf"`,
        'Content-Length': pdfBuffer.length.toString(),
      },
    });

  } catch (error: any) {
    console.error('Error downloading certificate:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to download certificate' },
      { status: 500 }
    );
  }
}
