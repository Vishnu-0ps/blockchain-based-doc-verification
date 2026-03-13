# 🎯 DEMO GUIDE FOR JUDGES

## 🔐 YOUR MAIN DEMO ACCOUNT

**Email:** `gopuvishal7575@gmail.com`  
**Password:** (the password you used during registration)  
**Role:** ISSUER (College/Institution) - APPROVED ✅  
**Wallet Address:** `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC`  
**Organization:** Test College

---

## 🦊 METAMASK SETUP (CRITICAL!)

### Import Your Wallet to MetaMask:

1. **Open MetaMask Extension**
2. **Click Account Icon** → "Import Account"
3. **Paste Private Key:**
   ```
   0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a
   ```
4. **Your Address Will Show:**
   ```
   0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC
   ```

### Add Hardhat Local Network:

1. **MetaMask** → Settings → Networks → Add Network
2. **Fill in:**
   - Network Name: `Hardhat Local`
   - RPC URL: `http://127.0.0.1:8545`
   - Chain ID: `1337`
   - Currency Symbol: `ETH`
3. **Save** → Switch to Hardhat Local Network

---

## 🚀 DEMO FLOW (Step by Step)

### **BEFORE JUDGES ARRIVE:**

**Terminal 1:** Start Blockchain
```bash
cd "Blockchain-Based Certificate Verification System"
npm run node
```
✅ Wait for "Started HTTP and WebSocket JSON-RPC server"

**Terminal 2:** Deploy Contract (if needed)
```bash
npm run deploy:local
```
✅ Note the contract address

**Terminal 3:** Start Application
```bash
npm run dev
```
✅ Open http://localhost:3000

---

### **DEMO SCRIPT:**

#### **1. SHOW ADMIN DASHBOARD** (2 min)
- Login: `admin@certchain.com` / `admin123`
- Show pending issuers
- Approve "Dean NewCollege" issuer
- Show platform statistics

#### **2. LOGIN AS YOUR ISSUER** (1 min)
- Logout admin
- Login: `gopuvishal7575@gmail.com` / (your password)
- Show issuer dashboard
- Connect MetaMask wallet

#### **3. MANAGE STUDENTS** (3 min)
- Show existing students list
- **Add New Student:**
  - Name: "Demo Student"
  - Email: `demo@student.testcollege.edu`
  - Student ID: `TC2024999`
  - Course: "Bachelor of Computer Science"
  - Date of Birth: `2002-01-15`
  - Enrollment Year: `2024`
- Click "Add Student"

#### **4. ISSUE CERTIFICATE** (3 min)
- Select student: "Demo Student"
- Click "Issue Certificate"
- **MetaMask will popup:**
  - Confirm transaction
  - Wait for blockchain confirmation
- **Show Certificate:**
  - View issued certificate
  - Show QR code
  - Download PDF

#### **5. VERIFY CERTIFICATE** (2 min)
- Open new tab or logout
- Go to `/verify` or click "Verify Certificate"
- **Option A:** Upload the PDF you just downloaded
- **Option B:** Scan QR code
- **Show Results:**
  - ✅ Certificate Verified
  - Issuer: Test College
  - Student: Demo Student
  - Issue Date
  - Blockchain Transaction Hash

#### **6. RECRUITER VIEW** (1 min)
- Login: `hr@company.com` / `recruiter123`
- Show bulk verification feature
- Demonstrate instant verification

---

## 📋 ALL TEST ACCOUNTS

### 🔐 **Admin:**
- Email: `admin@certchain.com`
- Password: `admin123`
- Wallet: `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266`

### 🏫 **Your Account (Main Demo):**
- Email: `gopuvishal7575@gmail.com`
- Password: (your password)
- Wallet: `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC`
- Private Key: `0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a`

### 🏫 **Approved Issuer (Backup):**
- Email: `principal@testcollege.edu`
- Password: `issuer123`
- Wallet: `0x70997970C51812dc3A010C7d01b50e0d17dc79C8`

### 👨‍🎓 **Students (All: student123):**
- `john.doe@student.testcollege.edu`
- `jane.smith@student.testcollege.edu`
- `mike.johnson@student.testcollege.edu`

### 💼 **Recruiter:**
- Email: `hr@company.com`
- Password: `recruiter123`

### ⏳ **Pending Issuer (for approval demo):**
- Email: `dean@newcollege.edu`
- Password: `pending123`

---

## 🎤 KEY TALKING POINTS

### **Problem We Solve:**
- ❌ Certificate forgery
- ❌ Manual verification takes days
- ❌ No permanent record
- ❌ International verification difficult

### **Our Solution:**
- ✅ Blockchain immutability
- ✅ Instant verification (seconds)
- ✅ QR code scanning
- ✅ Tamper-proof certificates
- ✅ Decentralized trust

### **Technical Highlights:**
- **Frontend:** Next.js 14 + TypeScript
- **Blockchain:** Ethereum Smart Contracts (Solidity)
- **Database:** PostgreSQL + Prisma ORM
- **Auth:** JWT + Email OTP for issuers
- **Wallet:** MetaMask integration

### **Features:**
- Multi-role system (Admin, Issuer, Student, Recruiter)
- College whitelist validation
- Batch certificate issuance (100+ at once)
- Email OTP verification
- QR code generation
- PDF certificates with blockchain proof
- Real-time blockchain verification

---

## 🔧 TROUBLESHOOTING

**❌ MetaMask not connecting?**
- Make sure you're on Hardhat Local network (Chain ID 1337)
- Refresh page and try again

**❌ Transaction failing?**
- Check if blockchain is running: Terminal 1
- Ensure contract is deployed
- Check MetaMask has ETH (it should have 10000 ETH on local)

**❌ OTP not working?**
- Check Gmail inbox: gopuvishal7575@gmail.com
- OTP also printed in Terminal 3 console

**❌ "Not approved" error?**
- Login as admin and approve your issuer account
- Or I already approved it - try logout/login

---

## ✨ DEMO SUCCESS CHECKLIST

Before judges:
- [ ] Blockchain running (Terminal 1)
- [ ] Contract deployed
- [ ] App running on localhost:3000 (Terminal 3)
- [ ] MetaMask installed and logged in
- [ ] Wallet imported with correct address
- [ ] Network set to Hardhat Local (1337)
- [ ] Logged in as gopuvishal7575@gmail.com
- [ ] Wallet connected in app

During demo:
- [ ] Admin approval flow shown
- [ ] Student management shown
- [ ] Certificate issued successfully
- [ ] MetaMask transaction confirmed
- [ ] Certificate verified
- [ ] QR code scanned
- [ ] Blockchain explorer shown (optional)

---

## 🎯 QUICK COMMANDS

```bash
# Start everything
cd "Blockchain-Based Certificate Verification System"

# Terminal 1: Blockchain
npm run node

# Terminal 2: Deploy (one time)
npm run deploy:local

# Terminal 3: App
npm run dev
```

---

## 🌟 GOOD LUCK WITH YOUR DEMO!

**Your account is ready. Everything is approved. Just login and show them the future of certificate verification!**

🔗 **App:** http://localhost:3000  
🔗 **Database:** http://localhost:5555 (Prisma Studio)

---

**Need help? All accounts are seeded and ready. Your wallet is configured. Just follow the demo flow above!**
