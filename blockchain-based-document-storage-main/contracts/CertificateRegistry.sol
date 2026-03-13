// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title CertificateRegistry
 * @dev Blockchain-Based Certificate Verification System
 * @notice Stores certificate hashes with issuer verification and revocation support
 */
contract CertificateRegistry {
    
    // Certificate structure
    struct Certificate {
        bytes32 certificateHash;
        address issuer;
        uint256 issuedAt;
        bool revoked;
        uint256 revokedAt;
        string metadataURI; // IPFS CID or metadata link (optional)
    }
    
    // Issuer structure
    struct Issuer {
        address issuerAddress;
        string name;
        bool isAuthorized;
        uint256 authorizedAt;
        uint256 totalIssued;
        uint256 totalRevoked;
    }
    
    // State variables
    address public admin;
    uint256 public totalCertificates;
    uint256 public totalIssuers;
    
    // Mappings
    mapping(bytes32 => Certificate) public certificates;
    mapping(address => Issuer) public issuers;
    mapping(address => bool) public authorizedIssuers;
    
    // Events
    event IssuerAuthorized(address indexed issuer, string name, uint256 timestamp);
    event IssuerRevoked(address indexed issuer, uint256 timestamp);
    event CertificateIssued(
        bytes32 indexed certificateHash,
        address indexed issuer,
        uint256 timestamp,
        string metadataURI
    );
    event CertificateBatchIssued(
        address indexed issuer,
        uint256 count,
        uint256 timestamp
    );
    event CertificateRevoked(
        bytes32 indexed certificateHash,
        address indexed issuer,
        uint256 timestamp
    );
    
    // Modifiers
    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin can perform this action");
        _;
    }
    
    modifier onlyAuthorizedIssuer() {
        require(authorizedIssuers[msg.sender], "Not an authorized issuer");
        _;
    }
    
    modifier certificateExists(bytes32 _hash) {
        require(certificates[_hash].issuedAt > 0, "Certificate does not exist");
        _;
    }
    
    constructor() {
        admin = msg.sender;
    }
    
    /**
     * @dev Authorize an issuer (college/institution)
     * @param _issuer Address of the issuer
     * @param _name Name of the institution
     */
    function authorizeIssuer(address _issuer, string memory _name) external onlyAdmin {
        require(_issuer != address(0), "Invalid issuer address");
        require(!authorizedIssuers[_issuer], "Issuer already authorized");
        
        issuers[_issuer] = Issuer({
            issuerAddress: _issuer,
            name: _name,
            isAuthorized: true,
            authorizedAt: block.timestamp,
            totalIssued: 0,
            totalRevoked: 0
        });
        
        authorizedIssuers[_issuer] = true;
        totalIssuers++;
        
        emit IssuerAuthorized(_issuer, _name, block.timestamp);
    }
    
    /**
     * @dev Revoke issuer authorization
     * @param _issuer Address of the issuer
     */
    function revokeIssuerAuthorization(address _issuer) external onlyAdmin {
        require(authorizedIssuers[_issuer], "Issuer not authorized");
        
        authorizedIssuers[_issuer] = false;
        issuers[_issuer].isAuthorized = false;
        
        emit IssuerRevoked(_issuer, block.timestamp);
    }
    
    /**
     * @dev Issue a single certificate
     * @param _certificateHash SHA-256 hash of the certificate
     * @param _metadataURI Optional IPFS CID or metadata link
     */
    function issueCertificate(
        bytes32 _certificateHash,
        string memory _metadataURI
    ) external onlyAuthorizedIssuer {
        require(_certificateHash != bytes32(0), "Invalid certificate hash");
        require(certificates[_certificateHash].issuedAt == 0, "Certificate already issued");
        
        certificates[_certificateHash] = Certificate({
            certificateHash: _certificateHash,
            issuer: msg.sender,
            issuedAt: block.timestamp,
            revoked: false,
            revokedAt: 0,
            metadataURI: _metadataURI
        });
        
        issuers[msg.sender].totalIssued++;
        totalCertificates++;
        
        emit CertificateIssued(_certificateHash, msg.sender, block.timestamp, _metadataURI);
    }
    
    /**
     * @dev Batch issue certificates (GAS EFFICIENT)
     * @param _certificateHashes Array of certificate hashes
     * @param _metadataURIs Array of metadata URIs (same length as hashes)
     */
    function batchIssueCertificates(
        bytes32[] memory _certificateHashes,
        string[] memory _metadataURIs
    ) external onlyAuthorizedIssuer {
        require(_certificateHashes.length > 0, "Empty certificate array");
        require(
            _certificateHashes.length == _metadataURIs.length,
            "Arrays length mismatch"
        );
        require(_certificateHashes.length <= 100, "Maximum 100 certificates per batch");
        
        for (uint256 i = 0; i < _certificateHashes.length; i++) {
            bytes32 certHash = _certificateHashes[i];
            
            // Skip if already issued
            if (certificates[certHash].issuedAt > 0) continue;
            
            certificates[certHash] = Certificate({
                certificateHash: certHash,
                issuer: msg.sender,
                issuedAt: block.timestamp,
                revoked: false,
                revokedAt: 0,
                metadataURI: _metadataURIs[i]
            });
            
            totalCertificates++;
            
            // Emit individual event for each certificate
            emit CertificateIssued(certHash, msg.sender, block.timestamp, _metadataURIs[i]);
        }
        
        issuers[msg.sender].totalIssued += _certificateHashes.length;
        
        emit CertificateBatchIssued(msg.sender, _certificateHashes.length, block.timestamp);
    }
    
    /**
     * @dev Verify a certificate
     * @param _certificateHash Hash to verify
     * @return exists Whether certificate exists
     * @return issuer Address of issuer
     * @return issuerName Name of issuing institution
     * @return issuedAt Timestamp of issuance
     * @return revoked Whether certificate is revoked
     * @return metadataURI Metadata URI
     */
    function verifyCertificate(bytes32 _certificateHash)
        external
        view
        returns (
            bool exists,
            address issuer,
            string memory issuerName,
            uint256 issuedAt,
            bool revoked,
            string memory metadataURI
        )
    {
        Certificate memory cert = certificates[_certificateHash];
        
        if (cert.issuedAt == 0) {
            return (false, address(0), "", 0, false, "");
        }
        
        return (
            true,
            cert.issuer,
            issuers[cert.issuer].name,
            cert.issuedAt,
            cert.revoked,
            cert.metadataURI
        );
    }
    
    /**
     * @dev Revoke a certificate
     * @param _certificateHash Hash of certificate to revoke
     */
    function revokeCertificate(bytes32 _certificateHash)
        external
        onlyAuthorizedIssuer
        certificateExists(_certificateHash)
    {
        require(
            certificates[_certificateHash].issuer == msg.sender,
            "Only issuer can revoke their certificates"
        );
        require(!certificates[_certificateHash].revoked, "Already revoked");
        
        certificates[_certificateHash].revoked = true;
        certificates[_certificateHash].revokedAt = block.timestamp;
        
        issuers[msg.sender].totalRevoked++;
        
        emit CertificateRevoked(_certificateHash, msg.sender, block.timestamp);
    }
    
    /**
     * @dev Get issuer statistics
     * @param _issuer Address of issuer
     */
    function getIssuerStats(address _issuer)
        external
        view
        returns (
            string memory name,
            bool isAuthorized,
            uint256 totalIssued,
            uint256 totalRevoked
        )
    {
        Issuer memory issuer = issuers[_issuer];
        return (issuer.name, issuer.isAuthorized, issuer.totalIssued, issuer.totalRevoked);
    }
    
    /**
     * @dev Check if an address is an authorized issuer
     * @param _issuer Address to check
     */
    function isAuthorizedIssuer(address _issuer) external view returns (bool) {
        return authorizedIssuers[_issuer];
    }
    
    /**
     * @dev Transfer admin rights (only current admin)
     * @param _newAdmin Address of new admin
     */
    function transferAdmin(address _newAdmin) external onlyAdmin {
        require(_newAdmin != address(0), "Invalid admin address");
        admin = _newAdmin;
    }
}
