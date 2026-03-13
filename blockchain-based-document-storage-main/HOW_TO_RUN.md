# 🚀 How to Run the Project - Step by Step

## 📋 Prerequisites Check

Before running, ensure you have:
- ✅ Node.js 18+ installed
- ✅ PostgreSQL database running
- ✅ MetaMask extension installed in browser

---

## 🎯 Complete Setup & Run Process

### **STEP 1: Database Setup** (First Time Only)

```bash
# Generate Prisma client
npm run db:generate

# Push database schema to PostgreSQL
npm run db:push
```

**Why?** This creates the necessary database tables (User, Certificate, OTP) in PostgreSQL.

---

### **STEP 2: Compile Smart Contracts** (First Time Only)

```bash
npm run compile
```

**Why?** This compiles your Solidity smart contract into bytecode and generates TypeScript types.

---

### **STEP 3A: Local Blockchain Development** (Recommended for Testing)

**Terminal 1** - Start local blockchain:
```bash
npm run node
```
**Why?** This runs a local Ethereum node (Hardhat Network) on http://127.0.0.1:8545
⚠️ Keep this terminal running!

**Terminal 2** - Deploy smart contract:
```bash
npm run deploy:local
```
**Why?** This deploys your CertificateRegistry.sol contract to the local blockchain and saves the contract address to .env.local

**Terminal 3** - Start Next.js application:
```bash
npm run dev
```
**Why?** This starts your web application on http://localhost:3000

---

### **STEP 3B: Sepolia Testnet Development** (For Real Testing)

If using Sepolia testnet instead of local:

```bash
# Deploy to Sepolia (requires Sepolia ETH in wallet)
npm run deploy:sepolia

# Start application
npm run dev
```

**Why?** This deploys to a real Ethereum test network for more realistic testing.

---

## 🌐 Access Your Application

Once all terminals are running:

1. **Frontend**: http://localhost:3000
2. **Database GUI**: `npm run db:studio` (opens Prisma Studio)

---

## 🔧 Common Commands Explained

### Development Commands

| Command | What It Does | When To Use |
|---------|-------------|-------------|
| `npm run dev` | Starts Next.js development server | Every time you want to run the app |
| `npm run build` | Builds production-ready app | Before deploying to production |
| `npm start` | Runs production build | After `npm run build` |

### Blockchain Commands

| Command | What It Does | When To Use |
|---------|-------------|-------------|
| `npm run node` | Starts local blockchain | Development/testing |
| `npm run compile` | Compiles Solidity contracts | After changing .sol files |
| `npm run test` | Runs smart contract tests | Testing contract logic |
| `npm run deploy:local` | Deploys to local blockchain | After starting local node |
| `npm run deploy:sepolia` | Deploys to Sepolia testnet | Real testing |

### Database Commands

| Command | What It Does | When To Use |
|---------|-------------|-------------|
| `npm run db:generate` | Generates Prisma client | After changing schema.prisma |
| `npm run db:push` | Updates database schema | First setup or schema changes |
| `npm run db:migrate` | Creates migration files | Production database updates |
| `npm run db:studio` | Opens database GUI | View/edit database records |

---

## ❌ Your Error Explained

You ran:
```bash
npm run deployment:local  # ❌ WRONG - doesn't exist
```

**Error:** This script doesn't exist in package.json!

**Correct command:**
```bash
npm run deploy:local  # ✅ CORRECT
```

**But BEFORE running this, you MUST:**
1. Start the local blockchain first: `npm run node` (in another terminal)
2. Then deploy: `npm run deploy:local`
3. Then start app: `npm run dev`

---

## 📝 Typical Development Workflow

### First Time Setup:
```bash
# 1. Install dependencies
npm install

# 2. Setup database
npm run db:push
npm run db:generate

# 3. Compile contracts
npm run compile

# 4. Start local blockchain (Terminal 1)
npm run node

# 5. Deploy contract (Terminal 2)
npm run deploy:local

# 6. Start app (Terminal 3)
npm run dev
```

### Daily Development (After First Setup):
```bash
# Terminal 1: Start blockchain
npm run node

# Terminal 2: Start app (auto-syncs blockchain authorizations)
npm run dev

# ✨ NEW: The dev server now automatically syncs issuer authorizations!
# Your local blockchain is already deployed, no need to redeploy
```

### After Making Contract Changes:
```bash
# 1. Stop everything
# 2. Recompile
npm run compile

# 3. Restart blockchain (Terminal 1)
npm run node

# 4. Redeploy (Terminal 2)
npm run deploy:local

# 5. Restart app (Terminal 3)
npm run dev
```

---

## 🔍 How to Check If Everything is Running

1. **Blockchain**: Terminal shows "Started HTTP and WebSocket JSON-RPC server at http://127.0.0.1:8545/"
2. **App**: Visit http://localhost:3000 - should show your landing page
3. **Database**: Run `npm run db:studio` - opens GUI at http://localhost:5555

---

## 🐛 Quick Troubleshooting

**Problem**: "Cannot connect to database"
- **Solution**: Make sure PostgreSQL is running and DATABASE_URL in .env.local is correct

**Problem**: "MetaMask connection failed"
- **Solution**: Import the local blockchain account to MetaMask using the private key shown when you run `npm run node`

**Problem**: "Contract not deployed"
- **Solution**: Make sure you ran `npm run deploy:local` after starting `npm run node`

**Problem**: Port 3000 already in use
- **Solution**: Kill the process: `lsof -ti:3000 | xargs kill -9` or use `npm run dev -- -p 3001`

**Problem**: Issuer shows "✗ Not Authorized" after restarting blockchain
- **Solution**: This is now automatically fixed! Just restart the dev server: `npm run dev`
- **Manual fix**: Run `npm run sync-auth` or `node scripts/authorize-issuers.js`
- **More info**: See [docs/AUTO_SYNC_BLOCKCHAIN.md](docs/AUTO_SYNC_BLOCKCHAIN.md)

---

## 🎯 Quick Start (TL;DR)

```bash
# Three terminals needed:

# Terminal 1
npm run node

# Terminal 2 (wait for Terminal 1 to start)
npm run deploy:local

# Terminal 3 (wait for Terminal 2 to finish)
npm run dev

# Open browser: http://localhost:3000
```
