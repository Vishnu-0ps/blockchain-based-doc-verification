import nodemailer from 'nodemailer';
import { prisma } from './prisma';

// Gmail SMTP configuration
const gmailUser = process.env.GMAIL_USER;
const gmailAppPassword = process.env.GMAIL_APP_PASSWORD;

// Initialize Nodemailer transporter
let emailTransporter: nodemailer.Transporter | null = null;

if (gmailUser && gmailAppPassword) {
  emailTransporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: gmailUser,
      pass: gmailAppPassword
    }
  });
  console.log('✓ Gmail SMTP initialized');
} else {
  console.warn('⚠ Gmail credentials not configured');
}

// Store registration OTPs in memory (only for users who don't exist yet)
interface TempOTPData {
  otp: string;
  email: string;
  expiresAt: number;
}

const tempOTPStore = new Map<string, TempOTPData>();

// Clean up expired OTPs every 5 minutes
setInterval(() => {
  const now = Date.now();
  tempOTPStore.forEach((data, email) => {
    if (data.expiresAt < now) {
      tempOTPStore.delete(email);
    }
  });
}, 5 * 60 * 1000);

/**
 * Generate a 6-digit OTP
 */
function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Send OTP via email
 */
export async function sendEmailOTP(email: string, purpose: 'register' | 'login'): Promise<{ success: boolean; message: string }> {
  try {
    // Generate OTP
    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes expiry
    
    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (user) {
      // User exists - store in database
      await prisma.oTP.deleteMany({
        where: { userId: user.id }
      });

      await prisma.oTP.create({
        data: {
          userId: user.id,
          code: otp,
          type: 'email',
          expiresAt,
          isUsed: false
        }
      });
      console.log(`✓ OTP stored in database for existing user ${email}`);
    } else {
      // User doesn't exist (registration) - store in memory temporarily
      tempOTPStore.set(email.toLowerCase(), {
        otp,
        email: email.toLowerCase(),
        expiresAt: Date.now() + 10 * 60 * 1000
      });
      console.log(`📧 OTP for ${email} (registration): ${otp}`);
    }
    
    // Send email using Gmail SMTP
    if (emailTransporter) {
      try {
        const mailOptions = {
          from: `"CertChain" <${gmailUser}>`,
          to: email,
          subject: 'Your CertChain Verification Code',
          text: `Your CertChain verification code is: ${otp}\n\nThis code will expire in 10 minutes.\nDo not share this code with anyone.\n\nIf you didn't request this code, please ignore this email.`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
                <h1 style="color: white; margin: 0;">🎓 CertChain</h1>
              </div>
              <div style="background: white; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 10px 10px;">
                <h2 style="color: #1f2937; margin-top: 0;">Verification Code</h2>
                <p style="color: #4b5563; font-size: 16px;">Your verification code is:</p>
                <div style="background: #f3f4f6; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0;">
                  <span style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #4f46e5;">${otp}</span>
                </div>
                <p style="color: #6b7280; font-size: 14px; margin-top: 20px;">⏱ This code will expire in 10 minutes.</p>
                <p style="color: #6b7280; font-size: 14px;">🔒 Do not share this code with anyone.</p>
                <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;">
                <p style="color: #9ca3af; font-size: 12px; text-align: center;">If you didn't request this code, please ignore this email.</p>
              </div>
            </div>
          `
        };
        
        await emailTransporter.sendMail(mailOptions);
        console.log(`✓ OTP email sent to ${email} via Gmail SMTP`);
        
        return { 
          success: true, 
          message: 'OTP sent successfully to your email' 
        };
      } catch (emailError: any) {
        console.error('Gmail SMTP error:', emailError.message);
        
        // Fallback to console logging
        console.log(`\n${'='.repeat(60)}`);
        console.log('📧 OTP CODE (Email failed - showing in console)');
        console.log(`${'='.repeat(60)}`);
        console.log(`To: ${email}`);
        console.log(`OTP Code: ${otp}`);
        console.log(`Error: ${emailError.message}`);
        console.log(`${'='.repeat(60)}\n`);
        
        return { 
          success: true, 
          message: 'Email service temporarily unavailable. Check console for OTP.' 
        };
      }
    }
    
    // No email service configured - log to console
    console.log(`\n${'='.repeat(60)}`);
    console.log('📧 OTP CODE (No email service configured)');
    console.log(`${'='.repeat(60)}`);
    console.log(`To: ${email}`);
    console.log(`OTP Code: ${otp}`);
    console.log(`${'='.repeat(60)}\n`);
    
    return { 
      success: true, 
      message: 'Twilio not configured. Check console for OTP.' 
    };
    
  } catch (error: any) {
    console.error('Error sending OTP:', error);
    return { 
      success: false, 
      message: 'Failed to send OTP. Please try again.' 
    };
  }
}

/**
 * Verify OTP
 */
export async function verifyOTP(email: string, otp: string, purpose: 'register' | 'login'): Promise<{ success: boolean; message: string }> {
  try {
    const emailLower = email.toLowerCase();
    
    // Try finding user first
    const user = await prisma.user.findUnique({
      where: { email: emailLower },
      include: { otps: { where: { isUsed: false }, orderBy: { createdAt: 'desc' }, take: 1 } }
    });

    if (user && user.otps && user.otps.length > 0) {
      // User exists - check database OTP
      const storedOTP = user.otps[0];

      // Check if OTP expired
      if (storedOTP.expiresAt < new Date()) {
        await prisma.oTP.delete({ where: { id: storedOTP.id } });
        return { success: false, message: 'OTP has expired. Please request a new one.' };
      }

      // Verify OTP
      if (storedOTP.code !== otp.trim()) {
        return { success: false, message: 'Invalid OTP. Please try again.' };
      }

      // Mark OTP as used
      await prisma.oTP.update({
        where: { id: storedOTP.id },
        data: { isUsed: true }
      });

      return { success: true, message: 'OTP verified successfully' };
    } else {
      // User doesn't exist - check temporary store (for registration)
      const tempOTP = tempOTPStore.get(emailLower);
      
      if (!tempOTP) {
        return { success: false, message: 'OTP not found or expired. Please request a new one.' };
      }

      // Check if OTP expired
      if (tempOTP.expiresAt < Date.now()) {
        tempOTPStore.delete(emailLower);
        return { success: false, message: 'OTP has expired. Please request a new one.' };
      }

      // Verify OTP
      if (tempOTP.otp !== otp.trim()) {
        return { success: false, message: 'Invalid OTP. Please try again.' };
      }

      // Remove OTP after successful verification
      tempOTPStore.delete(emailLower);
      
      return { success: true, message: 'OTP verified successfully' };
    }
  } catch (error) {
    console.error('OTP verification error:', error);
    return { success: false, message: 'Error verifying OTP. Please try again.' };
  }
}

/**
 * Check if OTP exists for an email
 */
export async function hasActiveOTP(email: string): Promise<boolean> {
  try {
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: {
        otps: {
          where: {
            isUsed: false,
            expiresAt: { gt: new Date() }
          }
        }
      }
    });
    return user !== null && user.otps.length > 0;
  } catch (error) {
    return false;
  }
}

/**
 * Clear OTP for an email
 */
export async function clearOTP(email: string): Promise<void> {
  try {
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });
    if (user) {
      await prisma.oTP.deleteMany({
        where: { userId: user.id }
      });
    }
  } catch (error) {
    console.error('Error clearing OTP:', error);
  }
}
