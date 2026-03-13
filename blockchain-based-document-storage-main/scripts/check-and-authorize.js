const { PrismaClient } = require('@prisma/client');
const { ethers } = require('ethers');
require('dotenv').config({ path: '.env.local' });

const prisma = new PrismaClient();

const CONTRACT_ABI = [
  "function authorizeIssuer(address _issuer, string memory _name) external",
  "function isAuthorizedIssuer(address _issuer) external view returns (bool)"
];

async function main() {
  try {
    console.log('🔍 Checking Issuers...\n');

    // Get all issuers
    const issuers = await prisma.user.findMany({
      where: { role: 'issuer' },
      select: {
        id: true,
        email: true,
        name: true,
        organization: true,
        walletAddress: true,
        isApproved: true
      }
    });

    console.log(`Found ${issuers.length} issuer(s):\n`);
    
    issuers.forEach((issuer, idx) => {
      console.log(`${idx + 1}. ${issuer.name} (${issuer.email})`);
      console.log(`   Organization: ${issuer.organization || 'N/A'}`);
      console.log(`   Wallet: ${issuer.walletAddress || 'NOT SET'}`);
      console.log(`   DB Approved: ${issuer.isApproved ? '✅' : '❌'}`);
      console.log('');
    });

    // Check blockchain authorization
    const contractAddress = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS;
    const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL;

    if (contractAddress && rpcUrl) {
      console.log('\n📡 Checking Blockchain Authorization...\n');
      const provider = new ethers.JsonRpcProvider(rpcUrl);
      const contract = new ethers.Contract(contractAddress, CONTRACT_ABI, provider);

      for (const issuer of issuers) {
        if (issuer.walletAddress) {
          try {
            const isAuthorized = await contract.isAuthorizedIssuer(issuer.walletAddress);
            console.log(`${issuer.name}: Blockchain ${isAuthorized ? '✅ AUTHORIZED' : '❌ NOT AUTHORIZED'}`);
          } catch (error) {
            console.log(`${issuer.name}: Error checking blockchain`);
          }
        }
      }
    }

    console.log('\n' + '='.repeat(60));
    console.log('To authorize issuers:');
    console.log('1. Approve in DB: Set isApproved = true');
    console.log('2. Add wallet address');
    console.log('3. Run: node scripts/authorize-issuers.js');
    console.log('='.repeat(60));

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
