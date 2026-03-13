import { NextResponse } from 'next/server';
import { verifyOTP } from '@/lib/twilio';

export async function POST(request: Request) {
  try {
    const { email, otp, purpose } = await request.json();

    // Validate input
    if (!email || !otp || !purpose) {
      return NextResponse.json(
        { error: 'Email, OTP, and purpose are required' },
        { status: 400 }
      );
    }

    // Validate purpose
    if (purpose !== 'register' && purpose !== 'login') {
      return NextResponse.json(
        { error: 'Invalid purpose. Must be "register" or "login"' },
        { status: 400 }
      );
    }

    // Verify OTP
    const result = verifyOTP(email, otp, purpose);

    if (!result.success) {
      return NextResponse.json(
        { error: result.message },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: result.message
    });

  } catch (error: any) {
    console.error('Error in verify-otp:', error);
    return NextResponse.json(
      { error: 'Failed to verify OTP' },
      { status: 500 }
    );
  }
}
