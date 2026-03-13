import { NextResponse } from 'next/server';
import { sendEmailOTP } from '@/lib/twilio';
import { isEmailFromCollege } from '@/lib/colleges';
import { findUserByEmail } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const { email, purpose, collegeCode, role } = await request.json();

    // Validate input
    if (!email || !purpose) {
      return NextResponse.json(
        { error: 'Email and purpose are required' },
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

    // For issuer login, require college code for additional validation
    if (purpose === 'login' && role === 'issuer' && !collegeCode) {
      return NextResponse.json(
        { error: 'College code is required for issuer login' },
        { status: 400 }
      );
    }

    // Validate email against college domain for issuer login
    if (purpose === 'login' && role === 'issuer') {
      const validation = isEmailFromCollege(email, collegeCode);
      if (!validation.valid) {
        return NextResponse.json(
          { error: validation.message },
          { status: 403 }
        );
      }
    }

    // For issuer login, check if user exists
    if (purpose === 'login' && role === 'issuer') {
      const existingUser = await findUserByEmail(email);
      if (!existingUser) {
        return NextResponse.json(
          { error: 'No account found with this email. Please contact admin to create your account.' },
          { status: 404 }
        );
      }
      
      // Verify the user is an issuer
      if (existingUser.role !== 'issuer') {
        return NextResponse.json(
          { error: 'This email is not registered as an issuer account.' },
          { status: 403 }
        );
      }
    }
    
    // For non-issuer registration, check if user already exists
    if (purpose === 'register' && role !== 'issuer') {
      const existingUser = await findUserByEmail(email);
      if (existingUser) {
        return NextResponse.json(
          { error: 'User with this email already exists' },
          { status: 409 }
        );
      }
    }

    // For login, check if user exists
    if (purpose === 'login') {
      const user = await findUserByEmail(email);
      if (!user) {
        return NextResponse.json(
          { error: 'User not found' },
          { status: 404 }
        );
      }

      // Only allow OTP for issuers
      if (user.role !== 'issuer') {
        return NextResponse.json(
          { error: 'OTP verification is only available for issuer accounts' },
          { status: 403 }
        );
      }
    }

    // Send OTP
    const result = await sendEmailOTP(email, purpose);

    if (!result.success) {
      return NextResponse.json(
        { error: result.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: result.message
    });

  } catch (error: any) {
    console.error('Error in send-otp:', error);
    return NextResponse.json(
      { error: 'Failed to send OTP' },
      { status: 500 }
    );
  }
}
