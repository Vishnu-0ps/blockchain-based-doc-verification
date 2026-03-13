# 🎓 Blockchain Certificate Verification System

A secure platform for issuing and verifying academic certificates on Ethereum blockchain.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL database
- MetaMask browser extension

### Installation

```bash
# Install dependencies
npm install

# Setup environment variables
cp .env.example .env.local
# Edit .env.local with your values

# Setup database
npm run db:push
npm run db:generate

# Compile smart contracts
npm run compile

# Start development server
npm run dev
```

Visit `http://localhost:3000`

## 📁 Project Structure

- `/app` - Next.js pages and API routes
- `/contracts` - Solidity smart contracts
- `/lib` - Shared utilities (auth, blockchain, database)
- `/prisma` - Database schema
- `/components` - React components
- `/scripts` - Automation scripts
- `/test` - Smart contract tests

## 🔑 Key Features

✅ Multi-role system (Admin, Issuer, Student, Recruiter)
✅ Blockchain-based certificate storage
✅ Batch certificate issuance (100+)
✅ QR code verification
✅ Email OTP authentication
✅ College whitelist validation
✅ Certificate revocation

## 📚 Documentation

See [PROJECT_OVERVIEW.md](./PROJECT_OVERVIEW.md) for complete system documentation including:
- Detailed file descriptions
- API endpoints reference
- User flows
- Database schema
- Deployment guide

## 🛠️ Key Commands

```bash
npm run dev              # Start development server
npm run build            # Build for production
npm run compile          # Compile smart contracts
npm run test             # Run contract tests
npm run db:studio        # Open database GUI
npm run deploy:local     # Deploy to local blockchain
npm run deploy:sepolia   # Deploy to Sepolia testnet
```

## 🔐 Default Admin Login

After setup, create admin user manually in database or use:
- Email: admin@system.com
- Password: (set in database)

## 📧 Support

For detailed information about any file or feature, refer to PROJECT_OVERVIEW.md
