import { NextRequest, NextResponse } from 'next/server';
import { getContract } from '@/lib/blockchain';
import { ethers } from 'ethers';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    // Verify JWT token
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    
    if (decoded.role !== 'student') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Get student info from database - use 'id' from JWT
    const student = await prisma.user.findUnique({
      where: { id: decoded.id }
    });

    if (!student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    // Get contract and fetch all certificate events
    const contract = await getContract();
    const filter = contract.filters.CertificateIssued();
    const events = await contract.queryFilter(filter, 0, 'latest');
    
    console.log(`[Student Certificates] Total events: ${events.length}`);
    console.log(`[Student Certificates] Looking for student: ${student.email} or ID: ${student.studentId}`);
    
    // Filter certificates that belong to this student based on metadata
    const studentCertificates: any[] = [];
    
    for (const event of events) {
      const certHash = event.args?.[0];
      const issuer = event.args?.[1];
      const metadataURI = event.args?.[3];
      
      console.log(`[Student Certificates] Checking cert: ${certHash}, metadata: ${metadataURI}`);
      
      // Check if metadata contains student ID or email
      if (metadataURI && student.studentId) {
        const metadataLower = metadataURI.toLowerCase();
        const studentIdLower = student.studentId.toLowerCase();
        const emailLower = student.email.toLowerCase();
        
        if (metadataLower.includes(studentIdLower) || 
            metadataLower.includes(emailLower)) {
          
          // Verify the certificate to get full details
          const [exists, , issuerName, issuedAt, revoked] = 
            await contract.verifyCertificate(certHash);
          
          if (exists) {
            studentCertificates.push({
              hash: certHash,
              issuer,
              issuerName,
              issuedAt: Number(issuedAt),
              revoked,
              metadataURI
            });
          }
        }
      }
    }
    
    console.log(`[Student Certificates] Found ${studentCertificates.length} certificates for student`);
    
    return NextResponse.json({ certificates: studentCertificates });
  } catch (error: any) {
    console.error('Error fetching certificates:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch certificates' },
      { status: 500 }
    );
  }
}
