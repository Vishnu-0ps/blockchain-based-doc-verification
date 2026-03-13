const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("🚀 Post-deployment setup starting...\n");
  
  // Get contract address from deployment
  const deploymentPath = path.join(__dirname, "../ignition/deployments/chain-1337/deployed_addresses.json");
  const deployment = JSON.parse(fs.readFileSync(deploymentPath, "utf8"));
  const contractAddress = deployment["CertificateRegistryModule#CertificateRegistry"];
  
  console.log(`Contract: ${contractAddress}\n`);
  
  // Get admin signer
  const [admin] = await ethers.getSigners();
  console.log(`Admin: ${admin.address}\n`);
  
  // Get contract
  const contract = await ethers.getContractAt("CertificateRegistry", contractAddress);
  
  // Read users.json to find issuers
  const usersPath = path.join(__dirname, "../data/users.json");
  let issuers = [];
  
  if (fs.existsSync(usersPath)) {
    const users = JSON.parse(fs.readFileSync(usersPath, "utf8"));
    issuers = users.filter(u => u.role === "issuer" && u.isApproved && u.walletAddress);
    console.log(`Found ${issuers.length} approved issuer(s) to authorize\n`);
  } else {
    console.log("No users.json found, skipping issuer authorization\n");
    return;
  }
  
  // Authorize each issuer
  for (const issuer of issuers) {
    try {
      const isAuth = await contract.isAuthorizedIssuer(issuer.walletAddress);
      
      if (isAuth) {
        console.log(`✅ ${issuer.organization} already authorized`);
        continue;
      }
      
      console.log(`Authorizing ${issuer.organization}...`);
      const tx = await contract.authorizeIssuer(issuer.walletAddress, issuer.organization);
      await tx.wait();
      console.log(`✅ ${issuer.organization} authorized! (${issuer.walletAddress})\n`);
      
    } catch (error) {
      console.error(`❌ Failed to authorize ${issuer.organization}:`, error.message);
    }
  }
  
  console.log("\n🎉 Setup complete! All issuers authorized.\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
