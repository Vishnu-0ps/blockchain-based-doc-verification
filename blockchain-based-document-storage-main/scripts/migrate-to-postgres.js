#!/usr/bin/env node

/**
 * Migration script to transfer data from users.json to PostgreSQL
 * Run this after setting up the database and running migrations
 */

const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();
const USERS_FILE = path.join(__dirname, '..', 'data', 'users.json');

async function migrateUsers() {
  try {
    console.log('🔄 Starting migration from users.json to PostgreSQL...\n');

    // Check if users.json exists
    if (!fs.existsSync(USERS_FILE)) {
      console.log('❌ users.json not found at:', USERS_FILE);
      console.log('Creating default admin user in database...\n');
      
      // Create default admin
      await createDefaultAdmin();
      return;
    }

    // Read existing users
    const usersData = fs.readFileSync(USERS_FILE, 'utf-8');
    const users = JSON.parse(usersData);

    console.log(`📋 Found ${users.length} users in users.json\n`);

    let migrated = 0;
    let skipped = 0;

    for (const user of users) {
      try {
        // Check if user already exists
        const existingUser = await prisma.user.findUnique({
          where: { email: user.email.toLowerCase() }
        });

        if (existingUser) {
          console.log(`⏭️  Skipping ${user.email} (already exists)`);
          skipped++;
          continue;
        }

        // Create user in database
        await prisma.user.create({
          data: {
            email: user.email.toLowerCase(),
            password: user.password,
            name: user.name,
            role: user.role,
            walletAddress: user.walletAddress || null,
            organization: user.organization || null,
            isApproved: user.isApproved !== undefined ? user.isApproved : true,
            dateOfBirth: user.dateOfBirth || null,
            studentId: user.studentId || null,
            course: user.course || null,
            enrollmentYear: user.enrollmentYear || null,
            issuerId: user.issuerId || null,
            createdAt: user.createdAt ? new Date(user.createdAt) : new Date(),
          }
        });

        console.log(`✅ Migrated ${user.email} (${user.role})`);
        migrated++;
      } catch (error) {
        console.error(`❌ Error migrating ${user.email}:`, error.message);
        skipped++;
      }
    }

    console.log(`\n📊 Migration Summary:`);
    console.log(`   ✅ Successfully migrated: ${migrated}`);
    console.log(`   ⏭️  Skipped: ${skipped}`);
    console.log(`   📝 Total users in database: ${migrated + skipped}\n`);

    // Optionally backup users.json
    const backupFile = USERS_FILE.replace('.json', '.backup.json');
    fs.copyFileSync(USERS_FILE, backupFile);
    console.log(`💾 Backup created: ${backupFile}\n`);

    console.log('✨ Migration completed successfully!\n');

  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

async function createDefaultAdmin() {
  const bcrypt = require('bcryptjs');
  
  try {
    const adminPassword = bcrypt.hashSync('admin123', 10);
    
    const admin = await prisma.user.create({
      data: {
        email: 'admin@certchain.com',
        password: adminPassword,
        name: 'Admin User',
        role: 'admin',
        isApproved: true,
      }
    });

    console.log('✅ Created default admin user:');
    console.log('   Email: admin@certchain.com');
    console.log('   Password: admin123');
    console.log('\n⚠️  Please change this password after first login!\n');
  } catch (error) {
    if (error.code === 'P2002') {
      console.log('ℹ️  Admin user already exists\n');
    } else {
      throw error;
    }
  }
}

// Run migration
if (require.main === module) {
  migrateUsers()
    .catch((error) => {
      console.error('Fatal error:', error);
      process.exit(1);
    });
}

module.exports = { migrateUsers };
