#!/usr/bin/env node
/**
 * Auto-sync script to ensure all approved issuers are authorized on blockchain
 * This script runs silently and only authorizes if needed
 */

const { ethers } = require('ethers');
const { PrismaClient } = require('@prisma/client');
require('dotenv').config({ path: '.env.local' });

const prisma = new PrismaClient();

const CONTRACT_ABI = [
  "function authorizeIssuer(address _issuer, string memory _name) external",
  "function isAuthorizedIssuer(address _issuer) external view returns (bool)"
];

async function syncAuth() {
  try {
    const contractAddress = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS;
    const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL;
    
    if (!contractAddress || !rpcUrl) {
      console.log('⚠️  Blockchain config missing, skipping authorization sync');
      return;
    }

    // Check if blockchain is available
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    try {
      await provider.getBlockNumber();
    } catch (error) {
      console.log('⚠️  Blockchain node not available, skipping authorization sync');
      return;
    }

    // Use admin wallet
    const adminPrivateKey = '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80';
    const adminWallet = new ethers.Wallet(adminPrivateKey, provider);
    const contract = new ethers.Contract(contractAddress, CONTRACT_ABI, adminWallet);

    // Get approved issuers
    const approvedIssuers = await prisma.user.findMany({
      where: {
        role: 'issuer',
        isApproved: true,
        walletAddress: { not: null }
      }
    });

    if (approvedIssuers.length === 0) {
      return;
    }

    let syncCount = 0;
    
    for (const issuer of approvedIssuers) {
      try {
        const isAuthorized = await contract.isAuthorizedIssuer(issuer.walletAddress);
        
        if (!isAuthorized) {
          console.log(`🔄 Syncing authorization for ${issuer.name}...`);
          const tx = await contract.authorizeIssuer(
            issuer.walletAddress,
            issuer.organization || issuer.name
          );
          await tx.wait();
          syncCount++;
        }
      } catch (error) {
        // Silently skip errors
      }
    }

    if (syncCount > 0) {
      console.log(`✅ Synced ${syncCount} issuer authorization(s)`);
    }

  } catch (error) {
    // Silently fail - don't block app startup
  } finally {
    await prisma.$disconnect();
  }
}

syncAuth();
