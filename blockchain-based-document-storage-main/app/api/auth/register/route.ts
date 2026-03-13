import { NextResponse } from 'next/server';
import { createUser, generateToken, findUserByEmail, verifyPassword } from '@/lib/auth';
import { isEmailFromCollege } from '@/lib/colleges';
import { verifyOTP } from '@/lib/twilio';

export async function POST(request: Request) {
  try {
    const { email, password, name, role, organization, walletAddress, otp, collegeCode } = await request.json();

    // Validate input
    if (!email || !password || !name || !role) {
      return NextResponse.json(
        { error: 'Email, password, name, and role are required' },
        { status: 400 }
      );
    }

    // Validate role
    const validRoles = ['student', 'issuer', 'recruiter', 'admin'];
    if (!validRoles.includes(role)) {
      return NextResponse.json(
        { error: 'Invalid role' },
        { status: 400 }
      );
    }

    // Block student self-registration
    if (role === 'student') {
      return NextResponse.json(
        { error: 'Student accounts can only be created by your institution. Please contact your college/university for access.' },
        { status: 403 }
      );
    }

    // Special validation for issuer - treat as login instead of signup
    if (role === 'issuer') {
      // Require college code for issuers
      if (!collegeCode) {
        return NextResponse.json(
          { error: 'College code is required for issuer login' },
          { status: 400 }
        );
      }

      // Validate email against college domain
      const validation = isEmailFromCollege(email, collegeCode);
      if (!validation.valid) {
        return NextResponse.json(
          { error: validation.message },
          { status: 403 }
        );
      }

      // Require OTP verification for issuers
      if (!otp) {
        return NextResponse.json(
          { error: 'OTP verification is required for issuer login' },
          { status: 400 }
        );
      }

      // Verify OTP
      const otpVerification = await verifyOTP(email, otp, 'register');
      if (!otpVerification.success) {
        return NextResponse.json(
          { error: otpVerification.message },
          { status: 400 }
        );
      }

      // Check if user exists - LOGIN flow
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

      // Verify password
      const isPasswordValid = verifyPassword(password, existingUser.password);
      if (!isPasswordValid) {
        return NextResponse.json(
          { error: 'Invalid password' },
          { status: 401 }
        );
      }

      // Generate token and login
      const token = generateToken(existingUser);
      const { password: _, ...userWithoutPassword } = existingUser;

      return NextResponse.json({
        success: true,
        token,
        user: userWithoutPassword,
        message: 'Login successful!'
      });
    }

    // Require organization for issuers (fallback)
    if (role === 'issuer' && !organization) {
      return NextResponse.json(
        { error: 'Organization name is required for issuers' },
        { status: 400 }
      );
    }

    // Create user
      const user = await createUser({
      password,
      name,
      role,
      organization,
      walletAddress
    });

    // Generate token
    const token = generateToken(user);

    // Return user data (without password)
    const { password: _, ...userWithoutPassword } = user;

    return NextResponse.json({
      success: true,
      token,
      user: userWithoutPassword,
      message: role === 'issuer' 
        ? 'Registration successful. Your account is pending admin approval.'
        : 'Registration successful!'
    });

  } catch (error: any) {
    console.error('Registration error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}


