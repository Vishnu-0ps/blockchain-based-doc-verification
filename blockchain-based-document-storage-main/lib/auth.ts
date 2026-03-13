import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { prisma } from './prisma';
import { User, Role } from '@prisma/client';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

export interface UserResponse {
  id: string;
  email: string;
  name: string;
  role: Role;
  walletAddress?: string | null;
  organization?: string | null;
  isApproved: boolean;
  createdAt: Date;
  // Student-specific fields
  dateOfBirth?: string | null;
  studentId?: string | null;
  course?: string | null;
  enrollmentYear?: string | null;
  issuerId?: string | null;
}

// Get all users
export async function getAllUsers(): Promise<User[]> {
  return await prisma.user.findMany({
    orderBy: {
      createdAt: 'desc'
    }
  });
}

// Find user by email
export async function findUserByEmail(email: string): Promise<User | null> {
  return await prisma.user.findUnique({
    where: {
      email: email.toLowerCase()
    }
  });
}

// Find user by ID
export async function findUserById(id: string): Promise<User | null> {
  return await prisma.user.findUnique({
    where: { id }
  });
}

// Create new user
export async function createUser(userData: {
  email: string;
  password: string;
  name: string;
  role: Role;
  walletAddress?: string;
  organization?: string;
  dateOfBirth?: string;
  studentId?: string;
  course?: string;
  enrollmentYear?: string;
  issuerId?: string;
}): Promise<User> {
  // Check if user already exists
  const existingUser = await findUserByEmail(userData.email);
  if (existingUser) {
    throw new Error('User with this email already exists');
  }

  // Hash password
  const hashedPassword = bcrypt.hashSync(userData.password, 10);

  // Determine if user should be auto-approved
  const isAutoApproved = userData.role === 'admin' || userData.role === 'student' || userData.role === 'recruiter';

  const newUser = await prisma.user.create({
    data: {
      email: userData.email.toLowerCase(),
      password: hashedPassword,
      name: userData.name,
      role: userData.role,
      walletAddress: userData.walletAddress,
      organization: userData.organization,
      isApproved: isAutoApproved,
      dateOfBirth: userData.dateOfBirth,
      studentId: userData.studentId,
      course: userData.course,
      enrollmentYear: userData.enrollmentYear,
      issuerId: userData.issuerId,
    }
  });

  return newUser;
}

// Generate JWT token
export function generateToken(user: User): string {
  return jwt.sign(
    { 
      id: user.id, 
      email: user.email, 
      role: user.role,
      walletAddress: user.walletAddress
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

// Verify JWT token
export function verifyToken(token: string): any {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    throw new Error('Invalid or expired token');
  }
}

// Approve issuer
export async function approveIssuer(userId: string, walletAddress?: string): Promise<User> {
  const user = await findUserById(userId);
  
  if (!user) {
    throw new Error('User not found');
  }

  if (user.role !== 'issuer') {
    throw new Error('Only issuers can be approved');
  }

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: {
      isApproved: true,
      walletAddress: walletAddress || user.walletAddress
    }
  });

  return updatedUser;
}

// Get pending issuers
export async function getPendingIssuers(): Promise<User[]> {
  return await prisma.user.findMany({
    where: {
      role: 'issuer',
      isApproved: false
    },
    orderBy: {
      createdAt: 'desc'
    }
  });
}

// Update user wallet address
export async function updateUserWallet(userId: string, walletAddress: string): Promise<User> {
  const user = await findUserById(userId);
  
  if (!user) {
    throw new Error('User not found');
  }

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: { walletAddress }
  });

  return updatedUser;
}

// Verify password
export function verifyPassword(plainPassword: string, hashedPassword: string): boolean {
  return bcrypt.compareSync(plainPassword, hashedPassword);
}

// Create bulk students from Excel data
export async function createBulkStudents(
  studentsData: Array<{
    email: string;
    name: string;
    studentId: string;
    dateOfBirth: string;
    course: string;
    enrollmentYear: string;
  }>,
  issuerId: string
): Promise<{ created: User[], skipped: string[] }> {
  const created: User[] = [];
  const skipped: string[] = [];
  
  for (const studentData of studentsData) {
    // Check if student already exists
    const existingUser = await findUserByEmail(studentData.email);
    if (existingUser) {
      skipped.push(studentData.email);
      continue;
    }

    // Format date of birth as password (DDMMYYYY)
    const dobPassword = studentData.dateOfBirth.replace(/[-\/]/g, ''); // Remove separators
    const hashedPassword = bcrypt.hashSync(dobPassword, 10);

    try {
      const newStudent = await prisma.user.create({
        data: {
          email: studentData.email.toLowerCase(),
          password: hashedPassword,
          name: studentData.name,
          role: 'student',
          studentId: studentData.studentId,
          dateOfBirth: studentData.dateOfBirth,
          course: studentData.course,
          enrollmentYear: studentData.enrollmentYear,
          issuerId: issuerId,
          isApproved: true,
        }
      });

      created.push(newStudent);
    } catch (error) {
      skipped.push(studentData.email);
    }
  }

  return { created, skipped };
}

// Get students by issuer
export async function getStudentsByIssuer(issuerId: string): Promise<User[]> {
  return await prisma.user.findMany({
    where: {
      role: 'student',
      issuerId: issuerId
    },
    orderBy: {
      createdAt: 'desc'
    }
  });
}

// Find student by student ID
export async function findStudentByStudentId(studentId: string, issuerId: string): Promise<User | null> {
  return await prisma.user.findFirst({
    where: {
      role: 'student',
      studentId: studentId,
      issuerId: issuerId
    }
  });
}
