import { NextResponse } from 'next/server';
import { verifyToken, approveIssuer } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get('authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'No token provided' },
        { status: 401 }
      );
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);

    if (decoded.role !== 'admin') {
      return NextResponse.json(
        { error: 'Unauthorized - Admin only' },
        { status: 403 }
      );
    }

    const { userId, walletAddress, organizationName } = await request.json();

    if (!userId || !walletAddress || !organizationName) {
      return NextResponse.json(
        { error: 'userId, walletAddress, and organizationName are required' },
        { status: 400 }
      );
    }

    // Approve in database and store wallet info
    const user = await approveIssuer(userId, walletAddress);

    // Return success - blockchain authorization will happen on the client side
    return NextResponse.json({
      success: true,
      message: 'Issuer approved - ready for blockchain authorization',
      user: { ...user, password: undefined },
      walletAddress,
      organizationName
    });

  } catch (error: any) {
    console.error('Approval error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
