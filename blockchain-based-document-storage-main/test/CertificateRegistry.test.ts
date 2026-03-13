import { expect } from "chai";
import hre from "hardhat";
import { CertificateRegistry } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

const { ethers } = hre;

describe("CertificateRegistry", function () {
  let certificateRegistry: CertificateRegistry;
  let admin: SignerWithAddress;
  let issuer1: SignerWithAddress;
  let issuer2: SignerWithAddress;
  let student: SignerWithAddress;

  beforeEach(async function () {
    [admin, issuer1, issuer2, student] = await ethers.getSigners();

    const CertificateRegistryFactory = await ethers.getContractFactory("CertificateRegistry");
    certificateRegistry = await CertificateRegistryFactory.deploy();
    await certificateRegistry.waitForDeployment();
  });

  describe("Deployment", function () {
    it("Should set the correct admin", async function () {
      expect(await certificateRegistry.admin()).to.equal(admin.address);
    });

    it("Should initialize with zero certificates", async function () {
      expect(await certificateRegistry.totalCertificates()).to.equal(0);
    });
  });

  describe("Issuer Management", function () {
    it("Should allow admin to authorize an issuer", async function () {
      await certificateRegistry.authorizeIssuer(issuer1.address, "MIT");
      
      expect(await certificateRegistry.authorizedIssuers(issuer1.address)).to.be.true;
      expect(await certificateRegistry.totalIssuers()).to.equal(1);
    });

    it("Should not allow non-admin to authorize issuer", async function () {
      await expect(
        certificateRegistry.connect(issuer1).authorizeIssuer(issuer2.address, "Harvard")
      ).to.be.revertedWith("Only admin can perform this action");
    });

    it("Should emit IssuerAuthorized event", async function () {
      await expect(certificateRegistry.authorizeIssuer(issuer1.address, "MIT"))
        .to.emit(certificateRegistry, "IssuerAuthorized");
    });
  });

  describe("Certificate Issuance", function () {
    beforeEach(async function () {
      await certificateRegistry.authorizeIssuer(issuer1.address, "MIT");
    });

    it("Should allow authorized issuer to issue certificate", async function () {
      const certHash = ethers.keccak256(ethers.toUtf8Bytes("certificate123"));
      
      await expect(
        certificateRegistry.connect(issuer1).issueCertificate(certHash, "ipfs://test")
      )
        .to.emit(certificateRegistry, "CertificateIssued");

      expect(await certificateRegistry.totalCertificates()).to.equal(1);
    });

    it("Should not allow unauthorized issuer to issue certificate", async function () {
      const certHash = ethers.keccak256(ethers.toUtf8Bytes("certificate123"));
      
      await expect(
        certificateRegistry.connect(issuer2).issueCertificate(certHash, "ipfs://test")
      ).to.be.revertedWith("Not an authorized issuer");
    });

    it("Should not allow duplicate certificate hash", async function () {
      const certHash = ethers.keccak256(ethers.toUtf8Bytes("certificate123"));
      
      await certificateRegistry.connect(issuer1).issueCertificate(certHash, "ipfs://test");
      
      await expect(
        certificateRegistry.connect(issuer1).issueCertificate(certHash, "ipfs://test")
      ).to.be.revertedWith("Certificate already issued");
    });
  });

  describe("Batch Certificate Issuance", function () {
    beforeEach(async function () {
      await certificateRegistry.authorizeIssuer(issuer1.address, "MIT");
    });

    it("Should allow batch issuance of certificates", async function () {
      const hashes = [
        ethers.keccak256(ethers.toUtf8Bytes("cert1")),
        ethers.keccak256(ethers.toUtf8Bytes("cert2")),
        ethers.keccak256(ethers.toUtf8Bytes("cert3")),
      ];
      const metadataURIs = ["ipfs://1", "ipfs://2", "ipfs://3"];

      await expect(
        certificateRegistry.connect(issuer1).batchIssueCertificates(hashes, metadataURIs)
      )
        .to.emit(certificateRegistry, "CertificateBatchIssued");

      expect(await certificateRegistry.totalCertificates()).to.equal(3);
    });

    it("Should reject batch with mismatched array lengths", async function () {
      const hashes = [ethers.keccak256(ethers.toUtf8Bytes("cert1"))];
      const metadataURIs = ["ipfs://1", "ipfs://2"];

      await expect(
        certificateRegistry.connect(issuer1).batchIssueCertificates(hashes, metadataURIs)
      ).to.be.revertedWith("Arrays length mismatch");
    });
  });

  describe("Certificate Verification", function () {
    let certHash: string;

    beforeEach(async function () {
      await certificateRegistry.authorizeIssuer(issuer1.address, "MIT");
      certHash = ethers.keccak256(ethers.toUtf8Bytes("certificate123"));
      await certificateRegistry.connect(issuer1).issueCertificate(certHash, "ipfs://metadata");
    });

    it("Should verify an existing certificate", async function () {
      const [exists, issuer, issuerName, issuedAt, revoked, metadataURI] =
        await certificateRegistry.verifyCertificate(certHash);

      expect(exists).to.be.true;
      expect(issuer).to.equal(issuer1.address);
      expect(issuerName).to.equal("MIT");
      expect(revoked).to.be.false;
      expect(metadataURI).to.equal("ipfs://metadata");
    });

    it("Should return false for non-existent certificate", async function () {
      const fakeCertHash = ethers.keccak256(ethers.toUtf8Bytes("fakecert"));
      const [exists] = await certificateRegistry.verifyCertificate(fakeCertHash);

      expect(exists).to.be.false;
    });
  });

  describe("Certificate Revocation", function () {
    let certHash: string;

    beforeEach(async function () {
      await certificateRegistry.authorizeIssuer(issuer1.address, "MIT");
      await certificateRegistry.authorizeIssuer(issuer2.address, "Harvard");
      certHash = ethers.keccak256(ethers.toUtf8Bytes("certificate123"));
      await certificateRegistry.connect(issuer1).issueCertificate(certHash, "ipfs://metadata");
    });

    it("Should allow issuer to revoke their certificate", async function () {
      await expect(certificateRegistry.connect(issuer1).revokeCertificate(certHash))
        .to.emit(certificateRegistry, "CertificateRevoked");

      const [, , , , revoked] = await certificateRegistry.verifyCertificate(certHash);
      expect(revoked).to.be.true;
    });

    it("Should not allow other issuer to revoke certificate", async function () {
      await expect(
        certificateRegistry.connect(issuer2).revokeCertificate(certHash)
      ).to.be.revertedWith("Only issuer can revoke their certificates");
    });

    it("Should not allow double revocation", async function () {
      await certificateRegistry.connect(issuer1).revokeCertificate(certHash);
      
      await expect(
        certificateRegistry.connect(issuer1).revokeCertificate(certHash)
      ).to.be.revertedWith("Already revoked");
    });
  });

  describe("Issuer Statistics", function () {
    beforeEach(async function () {
      await certificateRegistry.authorizeIssuer(issuer1.address, "MIT");
    });

    it("Should track issuer statistics correctly", async function () {
      const cert1 = ethers.keccak256(ethers.toUtf8Bytes("cert1"));
      const cert2 = ethers.keccak256(ethers.toUtf8Bytes("cert2"));

      await certificateRegistry.connect(issuer1).issueCertificate(cert1, "ipfs://1");
      await certificateRegistry.connect(issuer1).issueCertificate(cert2, "ipfs://2");
      await certificateRegistry.connect(issuer1).revokeCertificate(cert1);

      const [name, isAuthorized, totalIssued, totalRevoked] =
        await certificateRegistry.getIssuerStats(issuer1.address);

      expect(name).to.equal("MIT");
      expect(isAuthorized).to.be.true;
      expect(totalIssued).to.equal(2);
      expect(totalRevoked).to.equal(1);
    });
  });
});
