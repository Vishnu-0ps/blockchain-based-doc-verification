# 🎓 Blockchain Certificate Verification System - Complete Overview

## 📋 Project Summary

A full-stack web application for issuing, managing, and verifying academic certificates using blockchain technology. The system ensures certificates are tamper-proof, permanently stored on Ethereum blockchain, and easily verifiable by anyone.

**Tech Stack:** Next.js 14 + TypeScript + PostgreSQL + Ethereum Smart Contracts + Hardhat

---

## 🏗️ System Architecture

### **Frontend**: Next.js 14 (App Router)
- React-based UI with Server and Client Components
- Tailwind CSS for styling
- Role-based access control (Admin, Issuer, Student, Recruiter)

### **Backend**: Next.js API Routes
- RESTful API endpoints
- JWT authentication
- PostgreSQL database with Prisma ORM
- Email OTP verification for issuers

### **Blockchain**: Ethereum + Solidity
- Smart contract for certificate registry
- Deployed on Sepolia testnet
- Immutable storage of certificate hashes
- MetaMask wallet integration

---

## 📁 File Structure & Responsibilities

### **Root Configuration Files**

| File | Purpose |
|------|---------|
| `package.json` | Dependencies and npm scripts for both Next.js and Hardhat |
| `tsconfig.json` | TypeScript configuration for the entire project |
| `next.config.js` | Next.js framework configuration |
| `tailwind.config.ts` | Tailwind CSS styling configuration |
| `postcss.config.js` | PostCSS configuration for Tailwind |
| `hardhat.config.ts` | Hardhat blockchain development configuration |
| `prisma.config.ts` | Prisma ORM configuration |
| `.env.local` | Environment variables (private keys, database URL, API keys) |
| `.gitignore` | Git ignore patterns |

---

### **📱 `/app` - Next.js Frontend (Pages & UI)**

#### Main Pages
- **`page.tsx`** - Landing page with role selection and registration
- **`layout.tsx`** - Root layout with global styles
- **`globals.css`** - Global CSS styles

#### Role-Based Dashboards
- **`/admin/dashboard/page.tsx`** - Admin panel to approve issuers, view platform stats
- **`/issuer/dashboard/page.tsx`** - Issuer dashboard to issue certificates, manage students
- **`/issuer/pending/page.tsx`** - Pending approval status page for issuers
- **`/student/dashboard/page.tsx`** - Student dashboard to view certificates
- **`/recruiter/dashboard/page.tsx`** - Recruiter dashboard to verify certificates
- **`/verify/page.tsx`** - Public certificate verification page

#### Authentication Pages
- **`/login/page.tsx`** - Login page for all user types
- **`/register/page.tsx`** - Registration page for issuers and students

---

### **🔌 `/app/api` - Backend API Routes**

#### Authentication (`/api/auth/`)
- **`login/route.ts`** - User login with email/password + OTP for issuers
- **`register/route.ts`** - User registration (issuer/student/recruiter)
- **`me/route.ts`** - Get current authenticated user info
- **`verify/route.ts`** - Verify JWT token validity
- **`send-otp/route.ts`** - Send OTP to user email
- **`verify-otp/route.ts`** - Verify OTP code

#### Admin (`/api/admin/`)
- **`pending-issuers/route.ts`** - Get list of issuers pending approval
- **`approve-issuer/route.ts`** - Approve/reject issuer registrations

#### Issuer (`/api/issuer/`)
- **`students/route.ts`** - CRUD operations for managing students
- **`students/add/route.ts`** - Add single student
- **`students/upload/route.ts`** - Bulk upload students from Excel file

#### Student (`/api/student/`)
- **`certificates/route.ts`** - Get student's certificates
- **`update-wallet/route.ts`** - Update student's wallet address

#### Verification (`/api/colleges/`)
- **`search/route.ts`** - Search for valid colleges from whitelist

#### Testing
- **`test-colleges/route.ts`** - Test endpoint for college data

---

### **📚 `/lib` - Shared Libraries & Utilities**

| File | Purpose |
|------|---------|
| **`auth.ts`** | JWT token generation/verification, user CRUD operations |
| **`blockchain.ts`** | Ethereum smart contract interactions (issue, verify, revoke certificates) |
| **`prisma.ts`** | Prisma database client singleton |
| **`qrcode.ts`** | QR code generation for certificates |
| **`colleges.ts`** | College whitelist validation from Excel |
| **`college-emails.ts`** | Email domain validation for colleges |
| **`twilio.ts`** | OTP generation and verification via email |
| **`utils.ts`** | General utility functions |
| **`utils/`** | Additional utility modules |

---

### **⛓️ `/contracts` - Smart Contracts**

| File | Purpose |
|------|---------|
| **`CertificateRegistry.sol`** | Main smart contract with functions:<br>- `authorizeIssuer()` - Admin authorizes colleges<br>- `issueCertificate()` - Issue single certificate<br>- `batchIssueCertificates()` - Bulk issue certificates<br>- `verifyCertificate()` - Verify certificate validity<br>- `revokeCertificate()` - Revoke a certificate<br>- Emits events for tracking |

---

### **🗄️ `/prisma` - Database Schema**

| File | Purpose |
|------|---------|
| **`schema.prisma`** | PostgreSQL database schema with models:<br>- **User** (students, issuers, recruiters, admins)<br>- **Certificate** (issued certificates)<br>- **OTP** (email verification codes) |

---

### **🚀 `/ignition` - Smart Contract Deployment**

| Path | Purpose |
|------|---------|
| **`modules/CertificateRegistry.ts`** | Hardhat Ignition deployment script |
| **`deployments/chain-1337/`** | Deployment artifacts (contract address, ABI) |

---

### **🔧 `/scripts` - Automation Scripts**

| File | Purpose |
|------|---------|
| **`setup-after-deploy.js`** | Post-deployment setup (save contract address to .env) |
| **`migrate-to-postgres.js`** | Migrate data from JSON to PostgreSQL |

---

### **🧪 `/test` - Smart Contract Tests**

| File | Purpose |
|------|---------|
| **`CertificateRegistry.test.ts`** | Unit tests for smart contract functions |

---

### **🎨 `/components` - Reusable React Components**

| File | Purpose |
|------|---------|
| **`QRCodeDisplay.tsx`** | QR code display component for certificates |

---

### **📦 `/bulk-certificates` - Batch Processing**

| File | Purpose |
|------|---------|
| **`students-template.csv`** | Template for bulk student upload |
| **`batch-metadata.csv`** | Batch certificate metadata |
| **`certificate-*.html`** | Generated certificate HTML files |

---

### **🖼️ `/public` - Static Assets**

| Path | Purpose |
|------|---------|
| **`certificates/`** | Stored PDF certificates with QR codes |

---

### **📊 `/data` - Application Data**

| File | Purpose |
|------|---------|
| **`users.json`** | Legacy user data (before PostgreSQL migration) |

---

### **📖 `/docs` - Documentation**

| File | Purpose |
|------|---------|
| **`STUDENT_MANAGEMENT.md`** | Student management feature documentation |

---

### **🔨 Generated/Build Files** (Auto-generated - Don't Edit)

| Path | Purpose |
|------|---------|
| **`/artifacts`** | Hardhat compiled contract artifacts |
| **`/cache`** | Hardhat compilation cache |
| **`/typechain-types`** | TypeScript types for smart contracts |
| **`.next/`** | Next.js build output |
| **`node_modules/`** | npm dependencies |

---

## 🔄 User Flows

### **1. Issuer (College/Institution)**
1. Register with college code + email verification
2. Wait for admin approval
3. Connect MetaMask wallet
4. Add students (single or bulk upload via Excel)
5. Issue certificates to students (stores hash on blockchain)
6. View analytics (issued, revoked, gas costs)

### **2. Student**
1. Register with email or receive account from issuer
2. Login to dashboard
3. View all issued certificates
4. Download certificate PDFs with QR codes
5. Share verification links with employers

### **3. Recruiter/Verifier**
1. Register/Login (no approval needed)
2. Upload certificate PDF OR scan QR code OR enter hash
3. System verifies against blockchain
4. Get result: ✅ Verified | ❌ Not Found | 🚫 Revoked
5. Bulk verification supported (100+ certificates)

### **4. Admin**
1. Login with admin credentials
2. View pending issuer registrations
3. Verify against college whitelist (Colleges_List.xlsx)
4. Approve/reject issuers
5. Monitor platform stats

---

## 🔐 Security Features

- **Blockchain Immutability**: Certificates stored as cryptographic hashes on Ethereum
- **Role-Based Access Control**: JWT authentication with role checks
- **OTP Verification**: Email OTP for sensitive issuer operations
- **Password Hashing**: bcrypt for secure password storage
- **Whitelist Validation**: Only approved colleges can register
- **MetaMask Integration**: Secure wallet-based transactions
- **Certificate Hashing**: SHA-256 hashing of certificate data

---

## 🌐 Blockchain Integration

### Certificate Issuance Flow
1. Issuer fills certificate details in UI
2. System generates PDF with QR code
3. Certificate data hashed (SHA-256)
4. Hash sent to smart contract via MetaMask
5. Transaction confirmed on blockchain
6. Certificate stored in PostgreSQL with blockchain tx hash
7. Student receives certificate

### Verification Flow
1. Verifier uploads certificate or scans QR code
2. System extracts certificate data
3. Regenerates hash from certificate data
4. Queries blockchain smart contract with hash
5. Smart contract returns: exists, issuer, timestamp, revoked status
6. UI displays verification result

---

## 🗃️ Database Models

### **User**
- Stores all user types (student, issuer, recruiter, admin)
- Fields: email, password, name, role, walletAddress, organization
- Student fields: dateOfBirth, studentId, course, enrollmentYear
- Issuer approval status: isApproved

### **Certificate**
- Links to student (User)
- Fields: certificateHash, blockchainTxHash, qrCodeData
- Metadata: course, issueDate, issuedBy

### **OTP**
- Links to user
- Fields: code, type (email/phone), expiresAt, isUsed
- Used for email verification

---

## 📝 Key Commands

```bash
# Development
npm run dev                 # Start Next.js dev server
npm run compile            # Compile smart contracts
npm run test               # Run smart contract tests

# Blockchain
npm run node               # Start local Hardhat node
npm run deploy:local       # Deploy to local network
npm run deploy:sepolia     # Deploy to Sepolia testnet

# Database
npm run db:generate        # Generate Prisma client
npm run db:migrate         # Run database migrations
npm run db:push            # Push schema to database
npm run db:studio          # Open Prisma Studio GUI

# Production
npm run build              # Build for production
npm start                  # Start production server
```

---

## 🔗 Key Dependencies

**Frontend:**
- next (14.2.23) - React framework
- react (18.3.1) - UI library
- tailwindcss - Styling

**Blockchain:**
- ethers (6.13.4) - Ethereum library
- hardhat - Smart contract development
- @nomicfoundation/hardhat-toolbox - Testing tools

**Backend:**
- @prisma/client - Database ORM
- jsonwebtoken - JWT auth
- bcryptjs - Password hashing
- nodemailer - Email sending

**File Processing:**
- pdf-lib - PDF generation
- qrcode - QR code generation
- xlsx - Excel file processing
- qr-scanner - QR code scanning

---

## 🌟 Key Features Implemented

✅ Multi-role authentication system
✅ College whitelist validation
✅ Email OTP verification for issuers
✅ MetaMask wallet integration
✅ Single certificate issuance
✅ Batch certificate issuance (100+)
✅ Bulk student upload via Excel
✅ QR code generation on certificates
✅ PDF certificate generation
✅ Blockchain-based verification
✅ Certificate revocation
✅ Public verification page
✅ Admin approval system
✅ Analytics dashboards
✅ Gas cost tracking

---

## 🚀 Deployment

**Smart Contract**: Deployed on Ethereum Sepolia Testnet
**Frontend/Backend**: Can be deployed to Vercel, Netlify, or any Node.js host
**Database**: PostgreSQL (can use Railway, Supabase, or any Postgres provider)

---

## 📧 Contact & Support

For questions about specific files or features, refer to this overview document to understand the system architecture and data flow.
