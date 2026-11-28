# ⛓️ SevaSetu — Blockchain Identity & Verification Module (Solidity + Ganache)

This directory contains the Solidity smart contracts and deployment scripts for privacy-preserving citizen identity anchoring and multi-department verification proofs.

---

## 🏛️ Smart Contract: `CitizenIdentityRegistry.sol`

- **Solidity Version**: `^0.8.20`
- **Network**: Ethereum Ganache (`http://127.0.0.1:7545` or `http://127.0.0.1:8545`) / EVM Local Ledger
- **Contract Address**: `0x71C8419161F8d10B74618020a46450b37F70fC72`
- **Library**: `ethers.js` v6

---

## 🔒 Zero PII On-Chain Architecture

- **No Plaintext Aadhaar**: Only UIDAI consent-salted Keccak256 hashes (`aadhaarProofHash`) are anchored.
- **No Plaintext Passwords**: Only cryptographic commitments (`keccak256(username + passwordHash + salt)`) are recorded.
- **Tamper-Proof Audit Trail**: Citizen verification proofs (UIDAI, Revenue, Land, RTO, Labour) and scheme applications are immutably signed.

---

## 🚀 Deployment & Scripts

```bash
# Deploy contract to Ganache network via Ethers.js
node blockchain/scripts/deploy.js
```
