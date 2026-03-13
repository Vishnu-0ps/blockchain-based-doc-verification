# Auto-Sync Blockchain Authorization

## Problem
When you restart the Hardhat local blockchain node (`npm run node`), it creates a fresh blockchain state. This means all previous blockchain authorizations for issuers are lost, even though they remain approved in the database.

## Solution
The system now automatically syncs blockchain authorizations every time you start the dev server.

## How It Works

### 1. Auto-sync on Dev Server Start
When you run `npm run dev`, the system automatically:
- Checks all approved issuers in the database
- Verifies their blockchain authorization status
- Authorizes any issuers that are not authorized on-chain
- Does this silently without blocking the server startup

### 2. Manual Sync (if needed)
You can also manually sync authorizations:

```bash
npm run sync-auth
```

Or run the full authorization script with detailed output:

```bash
node scripts/authorize-issuers.js
```

## Files Involved

### `/scripts/sync-blockchain-auth.js`
- Lightweight script that runs before dev server starts
- Silently syncs authorizations
- Doesn't block startup if blockchain is unavailable

### `/scripts/authorize-issuers.js`
- Full authorization script with detailed output
- Useful for manual authorization and debugging
- Shows transaction hashes and block numbers

### `package.json`
Updated with:
- `predev`: Runs sync script before dev server
- `sync-auth`: Manual sync command

## Workflow

### Normal Development Flow
```bash
# Terminal 1: Start blockchain
npm run node

# Terminal 2: Start dev server (auto-syncs authorizations)
npm run dev
```

The `npm run dev` command now automatically:
1. Checks if blockchain is available
2. Syncs all approved issuers to blockchain
3. Starts the Next.js dev server

### After Restarting Blockchain
When you restart `npm run node` (fresh blockchain):
1. Stop the dev server (Ctrl+C)
2. Restart it: `npm run dev`
3. Authorizations are automatically synced ✅

## What You'll See

### Successful Sync
```
🔄 Syncing authorization for Test College...
✅ Synced 1 issuer authorization(s)
```

### Already Synced
(No output - silent when everything is already authorized)

### Blockchain Not Available
```
⚠️  Blockchain node not available, skipping authorization sync
```
(Dev server continues normally)

## Troubleshooting

### Issue: Still showing "Not Authorized"
1. Check if Hardhat node is running: `ss -ltnp | grep 8545`
2. Manually run sync: `npm run sync-auth`
3. Refresh your browser (hard refresh: Ctrl+Shift+R)

### Issue: Sync script fails
1. Make sure database is accessible
2. Check `.env.local` has correct values:
   - `NEXT_PUBLIC_CONTRACT_ADDRESS`
   - `NEXT_PUBLIC_RPC_URL=http://127.0.0.1:8545`
   - `DATABASE_URL`

### Issue: Need to see detailed output
Run the full authorization script:
```bash
node scripts/authorize-issuers.js
```

## Benefits

✅ **No manual authorization needed** after blockchain restart  
✅ **Automatic sync** on dev server start  
✅ **Silent when not needed** - doesn't slow down startup  
✅ **Resilient** - continues even if blockchain unavailable  
✅ **Easy debugging** - manual scripts available when needed  

## Admin Wallet

The scripts use the first Hardhat account as admin:
- Address: `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266`
- Private Key: Built into Hardhat (development only)

This is the same account used as the contract deployer/admin.
