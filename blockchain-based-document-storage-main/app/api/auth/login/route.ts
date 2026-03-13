import { NextResponse } from 'next/server';
import { findUserByEmail, verifyPassword, generateToken } from '@/lib/auth';
import { verifyOTP } from '@/lib/twilio';

export async function POST(request: Request) {
  try {
    const { email, password, otp } = await request.json();

    // Validate input
    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    // Find user
    const user = await findUserByEmail(email);
    if (!user) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Verify password
    const isValidPassword = verifyPassword(password, user.password);
    if (!isValidPassword) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Require OTP verification for issuers only
    if (user.role === 'issuer') {
      if (!otp) {
        return NextResponse.json(
          { error: 'OTP verification is required for issuer login', requiresOTP: true },
          { status: 400 }
        );
      }

      // Verify OTP
      const otpVerification = await verifyOTP(email, otp, 'login');
      if (!otpVerification.success) {
        return NextResponse.json(
          { error: otpVerification.message },
          { status: 400 }
        );
      }
    }

    // Generate token
    const token = generateToken(user);

    // Return user data (without password)
    const { password: _, ...userWithoutPassword } = user;

    return NextResponse.json({
      success: true,
      token,
      user: userWithoutPassword
    });

  } catch (error: any) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

