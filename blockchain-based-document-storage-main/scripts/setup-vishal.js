const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function updateVishal() {
  try {
    console.log('🔧 Setting up Vishal account for demo...\n');
    
    const user = await prisma.user.findUnique({
      where: { email: 'gopuvishal7575@gmail.com' }
    });
    
    if (user) {
      await prisma.user.update({
        where: { email: 'gopuvishal7575@gmail.com' },
        data: {
          walletAddress: '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC',
          isApproved: true
        }
      });
      
      console.log('✅ Account Updated Successfully!\n');
      console.log('═'.repeat(60));
      console.log('YOUR DEMO ACCOUNT');
      console.log('═'.repeat(60));
      console.log('Email:    gopuvishal7575@gmail.com');
      console.log('Password: (your registration password)');
      console.log('Role:     ISSUER (Approved)');
      console.log('Wallet:   0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC');
      console.log('═'.repeat(60));
    } else {
      console.log('❌ User not found. Please register first.');
    }
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

updateVishal();
