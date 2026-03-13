const { ethers } = require('ethers');
const { PrismaClient } = require('@prisma/client');
require('dotenv').config({ path: '.env.local' });

const prisma = new PrismaClient();

// Contract ABI - only need authorizeIssuer function
const CONTRACT_ABI = [
  "function authorizeIssuer(address _issuer, string memory _name) external",
  "function isAuthorizedIssuer(address _issuer) external view returns (bool)"
];

async function authorizeIssuers() {
  try {
    console.log('🔐 Authorizing Approved Issuers on Blockchain...\n');

    // Get contract address and RPC URL from env
    const contractAddress = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS;
    const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL;
    
    if (!contractAddress) {
      throw new Error('❌ CONTRACT_ADDRESS not found in .env.local');
    }

    console.log(`📝 Contract: ${contractAddress}`);
    console.log(`🌐 RPC: ${rpcUrl}\n`);

    // Connect to blockchain with admin wallet
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    
    // Use the first Hardhat account (admin)
    const adminPrivateKey = '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80';
    const adminWallet = new ethers.Wallet(adminPrivateKey, provider);
    
    console.log(`👤 Admin Address: ${adminWallet.address}\n`);

    // Connect to contract
    const contract = new ethers.Contract(contractAddress, CONTRACT_ABI, adminWallet);

    // Get all approved issuers from database
    const approvedIssuers = await prisma.user.findMany({
      where: {
        role: 'issuer',
        isApproved: true,
        walletAddress: { not: null }
      }
    });

    console.log(`📋 Found ${approvedIssuers.length} approved issuers with wallets\n`);

    if (approvedIssuers.length === 0) {
      console.log('⚠️  No approved issuers found with wallet addresses.');
      console.log('   Make sure issuers have wallet addresses set in database.\n');
      return;
    }

    // Authorize each issuer
    for (const issuer of approvedIssuers) {
      try {
        console.log(`🔄 Authorizing: ${issuer.name}`);
        console.log(`   Email: ${issuer.email}`);
        console.log(`   Wallet: ${issuer.walletAddress}`);

        // Check if already authorized
        const isAuthorized = await contract.isAuthorizedIssuer(issuer.walletAddress);
        
        if (isAuthorized) {
          console.log(`   ✅ Already authorized on blockchain\n`);
          continue;
        }

        // Authorize on blockchain
        const tx = await contract.authorizeIssuer(
          issuer.walletAddress,
          issuer.organization || issuer.name
        );
        
        console.log(`   ⏳ Transaction sent: ${tx.hash}`);
        
        const receipt = await tx.wait();
        
        console.log(`   ✅ Authorized! Block: ${receipt.blockNumber}\n`);
        
      } catch (error) {
        console.error(`   ❌ Error authorizing ${issuer.email}:`, error.message, '\n');
      }
    }

    console.log('═'.repeat(60));
    console.log('✨ Blockchain Authorization Complete!');
    console.log('═'.repeat(60));
    console.log('\n🎯 Next Steps:');
    console.log('   1. Refresh your admin dashboard');
    console.log('   2. You should now see authorized issuers');
    console.log('   3. Issuers can now issue certificates\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

authorizeIssuers();
