#!/usr/bin/env node

/**
 * Database Seed Script
 * Creates initial admin user and sample data for testing
 */

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function seed() {
  console.log('🌱 Starting database seed...\n');

  try {
    // 1. Create Admin User
    console.log('👤 Creating admin user...');
    const adminEmail = 'admin@certchain.com';
    const existingAdmin = await prisma.user.findUnique({
      where: { email: adminEmail }
    });

    if (!existingAdmin) {
      const adminPassword = bcrypt.hashSync('admin123', 10);
      await prisma.user.create({
        data: {
          email: adminEmail,
          password: adminPassword,
          name: 'System Administrator',
          role: 'admin',
          organization: 'CertChain Platform',
          isApproved: true,
          walletAddress: null
        }
      });
      console.log('✅ Admin user created');
      console.log('   Email: admin@certchain.com');
      console.log('   Password: admin123\n');
    } else {
      console.log('⏭️  Admin user already exists\n');
    }

    // 2. Create Sample Approved Issuer (College)
    console.log('🏫 Creating sample issuer...');
    const issuerEmail = 'principal@testcollege.edu';
    const existingIssuer = await prisma.user.findUnique({
      where: { email: issuerEmail }
    });

    let issuerId;
    if (!existingIssuer) {
      const issuerPassword = bcrypt.hashSync('issuer123', 10);
      const issuer = await prisma.user.create({
        data: {
          email: issuerEmail,
          password: issuerPassword,
          name: 'Dr. Principal TestCollege',
          role: 'issuer',
          organization: 'Test College',
          isApproved: true,
          walletAddress: '0x70997970C51812dc3A010C7d01b50e0d17dc79C8' // Sample wallet
        }
      });
      issuerId = issuer.id;
      console.log('✅ Issuer created');
      console.log('   Email: principal@testcollege.edu');
      console.log('   Password: issuer123\n');
    } else {
      issuerId = existingIssuer.id;
      console.log('⏭️  Issuer already exists\n');
    }

    // 3. Create Sample Students
    console.log('👨‍🎓 Creating sample students...');
    const students = [
      {
        email: 'john.doe@student.testcollege.edu',
        name: 'John Doe',
        dateOfBirth: '2000-05-15',
        studentId: 'TC2020001',
        course: 'Bachelor of Computer Science',
        enrollmentYear: '2020'
      },
      {
        email: 'jane.smith@student.testcollege.edu',
        name: 'Jane Smith',
        dateOfBirth: '2001-08-22',
        studentId: 'TC2021002',
        course: 'Bachelor of Information Technology',
        enrollmentYear: '2021'
      },
      {
        email: 'mike.johnson@student.testcollege.edu',
        name: 'Mike Johnson',
        dateOfBirth: '1999-12-10',
        studentId: 'TC2019003',
        course: 'Bachelor of Data Science',
        enrollmentYear: '2019'
      }
    ];

    let studentsCreated = 0;
    for (const studentData of students) {
      const existingStudent = await prisma.user.findUnique({
        where: { email: studentData.email }
      });

      if (!existingStudent) {
        const studentPassword = bcrypt.hashSync('student123', 10);
        await prisma.user.create({
          data: {
            email: studentData.email,
            password: studentPassword,
            name: studentData.name,
            role: 'student',
            organization: 'Test College',
            isApproved: true,
            dateOfBirth: studentData.dateOfBirth,
            studentId: studentData.studentId,
            course: studentData.course,
            enrollmentYear: studentData.enrollmentYear,
            issuerId: issuerId,
            walletAddress: null
          }
        });
        studentsCreated++;
        console.log(`   ✅ Created: ${studentData.name} (${studentData.studentId})`);
      }
    }
    if (studentsCreated === 0) {
      console.log('   ⏭️  All students already exist');
    }
    console.log('');

    // 4. Create Sample Recruiter
    console.log('💼 Creating sample recruiter...');
    const recruiterEmail = 'hr@company.com';
    const existingRecruiter = await prisma.user.findUnique({
      where: { email: recruiterEmail }
    });

    if (!existingRecruiter) {
      const recruiterPassword = bcrypt.hashSync('recruiter123', 10);
      await prisma.user.create({
        data: {
          email: recruiterEmail,
          password: recruiterPassword,
          name: 'Sarah Williams',
          role: 'recruiter',
          organization: 'Tech Company Inc.',
          isApproved: true,
          walletAddress: null
        }
      });
      console.log('✅ Recruiter created');
      console.log('   Email: hr@company.com');
      console.log('   Password: recruiter123\n');
    } else {
      console.log('⏭️  Recruiter already exists\n');
    }

    // 5. Create Pending Issuer (for testing approval flow)
    console.log('⏳ Creating pending issuer (for approval testing)...');
    const pendingEmail = 'dean@newcollege.edu';
    const existingPending = await prisma.user.findUnique({
      where: { email: pendingEmail }
    });

    if (!existingPending) {
      const pendingPassword = bcrypt.hashSync('pending123', 10);
      await prisma.user.create({
        data: {
          email: pendingEmail,
          password: pendingPassword,
          name: 'Dr. Dean NewCollege',
          role: 'issuer',
          organization: 'New College',
          isApproved: false, // Pending approval
          walletAddress: null
        }
      });
      console.log('✅ Pending issuer created');
      console.log('   Email: dean@newcollege.edu');
      console.log('   Password: pending123');
      console.log('   Status: Pending admin approval\n');
    } else {
      console.log('⏭️  Pending issuer already exists\n');
    }

    // Summary
    console.log('═'.repeat(60));
    console.log('✨ Database seeded successfully!\n');
    console.log('📋 Login Credentials Summary:');
    console.log('═'.repeat(60));
    console.log('');
    console.log('🔐 ADMIN:');
    console.log('   Email:    admin@certchain.com');
    console.log('   Password: admin123');
    console.log('');
    console.log('🏫 ISSUER (Approved):');
    console.log('   Email:    principal@testcollege.edu');
    console.log('   Password: issuer123');
    console.log('');
    console.log('👨‍🎓 STUDENTS (All password: student123):');
    console.log('   - john.doe@student.testcollege.edu');
    console.log('   - jane.smith@student.testcollege.edu');
    console.log('   - mike.johnson@student.testcollege.edu');
    console.log('');
    console.log('💼 RECRUITER:');
    console.log('   Email:    hr@company.com');
    console.log('   Password: recruiter123');
    console.log('');
    console.log('⏳ PENDING ISSUER (Needs Approval):');
    console.log('   Email:    dean@newcollege.edu');
    console.log('   Password: pending123');
    console.log('');
    console.log('═'.repeat(60));
    console.log('');
    console.log('🚀 You can now:');
    console.log('   1. Login as admin to approve pending issuers');
    console.log('   2. Login as issuer to issue certificates');
    console.log('   3. Login as student to view certificates');
    console.log('   4. Login as recruiter to verify certificates');
    console.log('');

  } catch (error) {
    console.error('❌ Error seeding database:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run seed
seed()
  .catch((error) => {
    console.error('Failed to seed database:', error);
    process.exit(1);
  });
