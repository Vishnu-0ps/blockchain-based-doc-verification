import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, updateUserWallet } from '@/lib/auth';
import { ethers } from 'ethers';

export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.split(' ')[1];
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const { walletAddress } = await request.json();

    if (!walletAddress) {
      return NextResponse.json(
        { error: 'Wallet address is required' },
        { status: 400 }
      );
    }

    // Validate address format
    if (!ethers.isAddress(walletAddress)) {
      return NextResponse.json(
        { error: 'Invalid wallet address format' },
        { status: 400 }
      );
    }

    // Update user's wallet address in database
    const updatedUser = await updateUserWallet(payload.id, walletAddress);

    return NextResponse.json({ 
      success: true,
      message: 'Wallet address updated successfully',
      walletAddress 
    });
  } catch (error: any) {
    console.error('Update wallet error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update wallet address' },
      { status: 500 }
    );
  }
}
