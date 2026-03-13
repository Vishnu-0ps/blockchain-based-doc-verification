import { ethers } from 'ethers';
import { createHash } from 'crypto';

// Contract ABI - Will be populated after deployment
export const CONTRACT_ABI = [
  "function authorizeIssuer(address _issuer, string memory _name) external",
  "function revokeIssuerAuthorization(address _issuer) external",
  "function issueCertificate(bytes32 _certificateHash, string memory _metadataURI) external",
  "function batchIssueCertificates(bytes32[] memory _certificateHashes, string[] memory _metadataURIs) external",
  "function verifyCertificate(bytes32 _certificateHash) external view returns (bool exists, address issuer, string memory issuerName, uint256 issuedAt, bool revoked, string memory metadataURI)",
  "function revokeCertificate(bytes32 _certificateHash) external",
  "function getIssuerStats(address _issuer) external view returns (string memory name, bool isAuthorized, uint256 totalIssued, uint256 totalRevoked)",
  "function isAuthorizedIssuer(address _issuer) external view returns (bool)",
  "function admin() external view returns (address)",
  "function totalCertificates() external view returns (uint256)",
  "function totalIssuers() external view returns (uint256)",
  "event IssuerAuthorized(address indexed issuer, string name, uint256 timestamp)",
  "event CertificateIssued(bytes32 indexed certificateHash, address indexed issuer, uint256 timestamp, string metadataURI)",
  "event CertificateBatchIssued(address indexed issuer, uint256 count, uint256 timestamp)",
  "event CertificateRevoked(bytes32 indexed certificateHash, address indexed issuer, uint256 timestamp)"
];

export const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "";
export const CHAIN_ID = parseInt(process.env.NEXT_PUBLIC_CHAIN_ID || "11155111");

/**
 * Validate and format Ethereum address
 */
export function validateAddress(address: string): string {
  try {
    // This will throw if invalid, and return checksummed address if valid
    return ethers.getAddress(address);
  } catch (error) {
    throw new Error('Invalid Ethereum address format');
  }
}

/**
 * Get the provider (for reading blockchain data)
 */
export async function getProvider() {
  // Always try RPC first for read operations (more reliable)
  const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL || 'http://127.0.0.1:8545';
  try {
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    // Wait for network to be ready
    await provider.getNetwork();
    return provider;
  } catch (error) {
    // Fallback to MetaMask if RPC fails
    if (typeof window !== 'undefined' && window.ethereum) {
      try {
        const provider = new ethers.BrowserProvider(window.ethereum);
        await provider.getNetwork();
        return provider;
      } catch (metamaskError) {
        throw new Error('Unable to connect to blockchain. Please check if the local node is running.');
      }
    }
    throw new Error('No blockchain provider available. Please check if the local node is running.');
  }
}

/**
 * Get signer (for writing to blockchain)
 */
export async function getSigner() {
  if (typeof window === 'undefined' || !window.ethereum) {
    throw new Error('MetaMask not installed');
  }
  
  const provider = new ethers.BrowserProvider(window.ethereum);
  await provider.send("eth_requestAccounts", []);
  return provider.getSigner();
}

/**
 * Get contract instance (read-only)
 */
export async function getContract() {
  const provider = await getProvider();
  return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
}

/**
 * Get contract instance with signer (for transactions)
 */
export async function getContractWithSigner() {
  const signer = await getSigner();
  return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
}

/**
 * Connect to MetaMask wallet
 */
export async function connectWallet() {
  if (typeof window === 'undefined' || !window.ethereum) {
    throw new Error('MetaMask not installed. Please install MetaMask browser extension.');
  }

  try {
    const provider = new ethers.BrowserProvider(window.ethereum);
    await provider.send("eth_requestAccounts", []);
    const signer = await provider.getSigner();
    const address = await signer.getAddress();
    
    // Check if on correct network
    const network = await provider.getNetwork();
    const currentChainId = Number(network.chainId);
    
    if (currentChainId !== CHAIN_ID) {
      // Try to switch network automatically
      try {
        await provider.send('wallet_switchEthereumChain', [
          { chainId: '0x' + CHAIN_ID.toString(16) }
        ]);
      } catch (switchError: any) {
        // If network doesn't exist in MetaMask, add it
        if (switchError.code === 4902 || switchError.code === -32603) {
          if (CHAIN_ID === 1337) {
            // Add Hardhat Local network
            await provider.send('wallet_addEthereumChain', [
              {
                chainId: '0x539', // 1337 in hex
                chainName: 'Hardhat Local',
                nativeCurrency: {
                  name: 'ETH',
                  symbol: 'ETH',
                  decimals: 18
                },
                rpcUrls: ['http://127.0.0.1:8545'],
                blockExplorerUrls: null
              }
            ]);
          } else if (CHAIN_ID === 11155111) {
            // Add Sepolia network (usually already in MetaMask)
            await provider.send('wallet_addEthereumChain', [
              {
                chainId: '0xaa36a7', // 11155111 in hex
                chainName: 'Sepolia Testnet',
                nativeCurrency: {
                  name: 'ETH',
                  symbol: 'ETH',
                  decimals: 18
                },
                rpcUrls: ['https://sepolia.infura.io/v3/'],
                blockExplorerUrls: ['https://sepolia.etherscan.io']
              }
            ]);
          }
        } else {
          throw new Error(`Please switch to the correct network (Chain ID: ${CHAIN_ID})`);
        }
      }
      
      // Refresh provider after network switch
      const newProvider = new ethers.BrowserProvider(window.ethereum);
      const newSigner = await newProvider.getSigner();
      const newAddress = await newSigner.getAddress();
      
      return { address: newAddress, signer: newSigner, provider: newProvider };
    }
    
    return { address, signer, provider };
  } catch (error: any) {
    throw new Error(error.message || 'Failed to connect wallet');
  }
}

/**
 * Generate certificate hash from PDF buffer
 */
export function generateCertificateHash(pdfBuffer: Buffer): string {
  const hash = createHash('sha256').update(pdfBuffer).digest('hex');
  return '0x' + hash;
}

/**
 * Issue a single certificate
 */
export async function issueCertificate(certHash: string, metadataURI: string = "") {
  try {
    const contract = await getContractWithSigner();
    const tx = await contract.issueCertificate(certHash, metadataURI);
    const receipt = await tx.wait();
    return {
      success: true,
      transactionHash: receipt.hash,
      blockNumber: receipt.blockNumber
    };
  } catch (error: any) {
    throw new Error(error.reason || error.message || 'Failed to issue certificate');
  }
}

/**
 * Batch issue certificates
 */
export async function batchIssueCertificates(certHashes: string[], metadataURIs: string[]) {
  try {
    const contract = await getContractWithSigner();
    const tx = await contract.batchIssueCertificates(certHashes, metadataURIs);
    const receipt = await tx.wait();
    return {
      success: true,
      transactionHash: receipt.hash,
      blockNumber: receipt.blockNumber,
      count: certHashes.length
    };
  } catch (error: any) {
    throw new Error(error.reason || error.message || 'Failed to batch issue certificates');
  }
}

/**
 * Verify a certificate
 */
export async function verifyCertificate(certHash: string) {
  try {
    const contract = await getContract();
    const [exists, issuer, issuerName, issuedAt, revoked, metadataURI] = 
      await contract.verifyCertificate(certHash);
    
    return {
      exists,
      issuer,
      issuerName,
      issuedAt: Number(issuedAt),
      revoked,
      metadataURI
    };
  } catch (error: any) {
    throw new Error(error.message || 'Failed to verify certificate');
  }
}

/**
 * Revoke a certificate
 */
export async function revokeCertificate(certHash: string) {
  try {
    const contract = await getContractWithSigner();
    const tx = await contract.revokeCertificate(certHash);
    const receipt = await tx.wait();
    return {
      success: true,
      transactionHash: receipt.hash
    };
  } catch (error: any) {
    throw new Error(error.reason || error.message || 'Failed to revoke certificate');
  }
}

/**
 * Authorize an issuer (admin only)
 */
export async function authorizeIssuer(issuerAddress: string, issuerName: string) {
  try {
    // Validate and checksum the address
    const validAddress = validateAddress(issuerAddress);
    
    const contract = await getContractWithSigner();
    const tx = await contract.authorizeIssuer(validAddress, issuerName);
    const receipt = await tx.wait();
    return {
      success: true,
      transactionHash: receipt.hash
    };
  } catch (error: any) {
    throw new Error(error.reason || error.message || 'Failed to authorize issuer');
  }
}

/**
 * Get issuer statistics
 */
export async function getIssuerStats(issuerAddress: string) {
  try {
    const contract = await getContract();
    const [name, isAuthorized, totalIssued, totalRevoked] = 
      await contract.getIssuerStats(issuerAddress);
    
    return {
      name,
      isAuthorized,
      totalIssued: Number(totalIssued),
      totalRevoked: Number(totalRevoked)
    };
  } catch (error: any) {
    throw new Error(error.message || 'Failed to get issuer stats');
  }
}

/**
 * Check if address is authorized issuer
 */
export async function checkIsAuthorizedIssuer(address: string): Promise<boolean> {
  try {
    const contract = await getContract();
    const result = await contract.isAuthorizedIssuer(address);
    console.log(`[checkIsAuthorizedIssuer] Address ${address}: ${result}`);
    return result;
  } catch (error: any) {
    console.error('[checkIsAuthorizedIssuer] Error checking authorization:', error.message || error);
    // Try with explicit RPC provider as fallback
    try {
      const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL || 'http://127.0.0.1:8545';
      const provider = new ethers.JsonRpcProvider(rpcUrl);
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
      const result = await contract.isAuthorizedIssuer(address);
      console.log(`[checkIsAuthorizedIssuer] Fallback RPC result for ${address}: ${result}`);
      return result;
    } catch (fallbackError: any) {
      console.error('[checkIsAuthorizedIssuer] Fallback also failed:', fallbackError.message || fallbackError);
      return false;
    }
  }
}

/**
 * Get all certificates issued by a specific issuer
 */
export async function getIssuerCertificates(issuerAddress: string) {
  try {
    const contract = await getContract();
    
    console.log(`[getIssuerCertificates] Querying for issuer: ${issuerAddress}`);
    
    // Query CertificateIssued events
    const issueFilter = contract.filters.CertificateIssued(null, issuerAddress);
    const issueEvents = await contract.queryFilter(issueFilter, 0, 'latest');
    console.log(`[getIssuerCertificates] Found ${issueEvents.length} individual issue events`);
    
    // Query CertificateBatchIssued events
    const batchFilter = contract.filters.CertificateBatchIssued(issuerAddress);
    const batchEvents = await contract.queryFilter(batchFilter, 0, 'latest');
    console.log(`[getIssuerCertificates] Found ${batchEvents.length} batch issue events`);
    
    // Get revoked certificates
    const revokeFilter = contract.filters.CertificateRevoked(null, issuerAddress);
    const revokeEvents = await contract.queryFilter(revokeFilter, 0, 'latest');
    console.log(`[getIssuerCertificates] Found ${revokeEvents.length} revoke events`);
    
    const revokedHashes = new Set(
      revokeEvents.map((event: any) => event.args.certificateHash)
    );
    
    // Process individual issue events
    const certificates = await Promise.all(
      issueEvents.map(async (event: any) => {
        const certHash = event.args.certificateHash;
        const [exists, issuer, issuerName, issuedAt, revoked, metadataURI] = 
          await contract.verifyCertificate(certHash);
        
        return {
          hash: certHash,
          issuer,
          issuerName,
          issuedAt: Number(issuedAt),
          revoked,
          revokedAt: revoked ? 0 : null, // Will be populated from revoke events
          metadataURI,
          timestamp: event.args.timestamp ? Number(event.args.timestamp) : Number(issuedAt),
          transactionHash: event.transactionHash
        };
      })
    );
    
    // Update revoked timestamps
    revokeEvents.forEach((event: any) => {
      const cert = certificates.find((c: any) => c.hash === event.args.certificateHash);
      if (cert) {
        cert.revokedAt = Number(event.args.timestamp);
      }
    });
    
    // Sort by timestamp descending (newest first)
    certificates.sort((a, b) => b.timestamp - a.timestamp);
    
    return {
      total: certificates.length,
      active: certificates.filter(c => !c.revoked).length,
      revoked: certificates.filter(c => c.revoked).length,
      certificates
    };
  } catch (error: any) {
    console.error('Error fetching issuer certificates:', error);
    throw new Error(error.message || 'Failed to fetch certificates');
  }
}

/**
 * Get only revoked certificates for a specific issuer
 */
export async function getIssuerRevokedCertificates(issuerAddress: string) {
  try {
    const result = await getIssuerCertificates(issuerAddress);
    return {
      total: result.revoked,
      certificates: result.certificates.filter(c => c.revoked)
    };
  } catch (error: any) {
    throw new Error(error.message || 'Failed to fetch revoked certificates');
  }
}

/**
 * Get platform statistics
 */
export async function getPlatformStats() {
  try {
    const contract = await getContract();
    const [totalCertificates, totalIssuers] = await Promise.all([
      contract.totalCertificates(),
      contract.totalIssuers()
    ]);
    
    return {
      totalCertificates: Number(totalCertificates),
      totalIssuers: Number(totalIssuers)
    };
  } catch (error: any) {
    console.error('Error fetching platform stats:', error);
    // Return default values if contract not deployed yet
    return {
      totalCertificates: 0,
      totalIssuers: 0
    };
  }
}

/**
 * Format Ethereum address for display
 */
export function formatAddress(address: string): string {
  return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
}

/**
 * Get Etherscan link
 */
export function getEtherscanLink(type: 'tx' | 'address', hash: string): string {
  const baseUrl = CHAIN_ID === 11155111 
    ? 'https://sepolia.etherscan.io' 
    : 'https://etherscan.io';
  
  return `${baseUrl}/${type}/${hash}`;
}

// Type definitions for window.ethereum
declare global {
  interface Window {
    ethereum?: any;
  }
}
