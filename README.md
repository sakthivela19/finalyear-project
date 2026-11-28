# 🏛️ SevaSetu — AI + Blockchain Government Scheme Recommendation & Verification Portal

[![Node.js](https://img.shields.io/badge/Backend-Node.js%20%26%20Express-green)](https://nodejs.org/)
[![React.js](https://img.shields.io/badge/Frontend-React.js%20(Vite)-blue)](https://react.dev/)
[![MongoDB](https://img.shields.io/badge/Database-MongoDB%20(Mongoose)-brightgreen)](https://www.mongodb.com/)
[![Scikit-Learn](https://img.shields.io/badge/AI%2FML-Python%20(Scikit--learn)-orange)](https://scikit-learn.org/)
[![Solidity](https://img.shields.io/badge/Blockchain-Solidity%20%2B%20Ganache-purple)](https://soliditylang.org/)
[![Ethers.js](https://img.shields.io/badge/Web3-Ethers.js-blueviolet)](https://docs.ethers.org/)
[![Postman](https://img.shields.io/badge/API%20Testing-Postman-red)](https://www.postman.com/)

An AI-driven Public Welfare Recommendation & Blockchain Verification Portal built for Indian citizens to automatically identify, verify, and apply for government schemes with privacy-preserving cryptographic identity anchoring.

---

## 🏛️ System Architecture

```mermaid
graph TD
    A[Citizen / User] -->|Browses, Simulates, Applies| B[React Frontend UI - Vite]
    B -->|REST APIs with JWT| C[Node.js / Express Backend Gateway]
    C -->|Stores Profiles, Schemes, Applications, Proofs| D[(MongoDB Database)]
    C -->|Sends Demographic Feature Vector| E[Python / Scikit-learn AI Engine]
    E -->|Returns Multi-Output Ranked Matches & Explainability| C
    C -->|Anchors Keccak256 Identity Commitments & Proofs| F[Solidity Smart Contract / Ganache Network]
    B -->|Cross-Verifies 5 Departments| G[UIDAI, Revenue, Land, RTO, Labour Hub]
```

---

## 🛠️ Software Technologies & Hardware Specifications

### 💻 Software Technologies Matrix
| Component / Layer | Technology | Details |
|---|---|---|
| **Frontend** | React.js (Vite) + Vanilla CSS | Modern GovTech glassmorphic UI, responsive layouts, Lucide icons, interactive What-If demographic simulator |
| **Backend** | Node.js & Express.js | Modular REST API gateway, JWT auth, Mongoose ORM, error handlers |
| **Database** | MongoDB | Collections: `Users`, `Schemes`, `Applications`, `VerificationRecords` |
| **AI / Machine Learning** | Python 3.12 (Scikit-Learn) | Demographic feature pipeline, MultiOutput Random Forest (93.5% accuracy, 0.984 F1) |
| **Blockchain** | Solidity (`^0.8.20`) | `CitizenIdentityRegistry.sol` smart contract for privacy-preserving Keccak256 commitments |
| **Ethereum Network** | Ganache | Local RPC (`http://127.0.0.1:7545` / `8545`) with EVM emulation fallback |
| **Blockchain Library** | Web3.js / Ethers.js | `ethers` v6 provider, wallet signer, contract factory, and event log queries |
| **IDE** | Visual Studio Code | Preconfigured `.vscode/settings.json`, `.vscode/launch.json`, `.vscode/extensions.json` |
| **API Testing** | Postman | Automated Postman collection (`docs/postman/SevaSetu_API_Collection.postman_collection.json`) |
| **Version Control** | Git & GitHub | Modular `.gitignore` configurations and repository structure |

### 🖥️ Hardware Requirements
- **Processor**: Intel Core i3 / i5 or above (AMD Ryzen 3/5 or above)
- **RAM**: 8 GB RAM (Minimum)
- **Storage**: 256 GB SSD or above
- **Internet Connection**: Active broadband for package repositories
- **Operating System**: Windows 10/11 or Linux
- **Device Type**: Laptop / Desktop

---

## 📊 Datasets & Experimental Setup

### 1. Simulated Government Citizen Dataset (1,000 Sample Records)
- **Location**: `ai/dataset/simulated_citizen_dataset_1000.csv` and `ai/dataset/simulated_citizen_dataset_1000.json`
- **Demographic & Welfare Fields**:
  - **Aadhaar Details**: 12-digit simulated UIDAI format & Keccak256 hashes (`XXXX-XXXX-1234`)
  - **Income Details**: Annual family income (₹20,000 to ₹12,00,000)
  - **Land Details**: Agricultural land ownership (Boolean) and landholding area (0.0 to 12.5 Acres)
  - **RTO Details**: Vehicle category (`None`, `Two-Wheeler`, `Four-Wheeler`, `Commercial / Tractor`) and state RTO codes
  - **Occupation Details**: `Farmer`, `Student`, `Daily Wage Worker`, `Small Business / Entrepreneur`, `Salaried Employee`, `Self-Employed`, `Artisan / Weaver`, `Unemployed`
  - **Additional Demographic Attributes**: Age (18-75), Date of Birth, Gender, Social Category (`General`, `OBC`, `SC`, `ST`, `EWS`, `Minority`), Education Level, Disability Status (%), Residential Area (`Rural`, `Urban`, `Semi-Urban`), State & District.
  - **Multi-Label Targets**: Binary ground-truth eligibility columns for 12 major government programs.

### 2. Experimental Setup Workflow
1. **Aadhaar Registration & OTP**:
   - Simulated UIDAI Sandbox OTP dispatch (`POST /api/auth/send-aadhaar-otp`) and verification (`POST /api/auth/verify-aadhaar-otp`).
   - Generates privacy-preserving UIDAI proof tokens without exposing raw Aadhaar.
2. **Multi-Department Profile Verification**:
   - Cross-verifies credentials across 5 simulated state departments:
     - 🆔 **UIDAI Aadhaar** (Consent + OTP validated)
     - 💰 **Revenue Department Income Certificate** (Verified income tier)
     - 🌾 **e-Land & Patta/Chitta Registry** (Landholding acreage validated)
     - 🚗 **Ministry of Road Transport VAHAN** (Vehicle class validated)
     - 👷 **Ministry of Labour e-Shram** (Occupation credential validated)
   - Computes a central **Citizen Verification Trust Score (100%)** and anchors cryptographic proofs to the blockchain.
3. **AI-Based Scheme Recommendation**:
   - Scikit-Learn Multi-Output Random Forest model trained on the 1,000 citizen records dataset.
   - Interactive **"What-If" Demographic Scenario Simulator** for testing real-time eligibility predictions with confidence meters and explainability rationale.
4. **Blockchain-Based Secure Storage**:
   - Solidity smart contract deployed to Ganache using Ethers.js.
   - Zero PII on-chain ledger storing Keccak256 identity commitments, verification logs, and application hashes.
   - Built-in **Blockchain Ledger Explorer** for auditing blocks, transactions, and gas usage.

---

## 🚀 Quick Start Guide

### 1. Python AI Setup & Model Training
```bash
# Generate 1,000 citizen dataset records
py ai/scripts/generate_dataset.py

# Train Scikit-learn model & evaluate metrics
py ai/scripts/train_model.py

# Run AI recommendation test
py ai/scripts/predict.py --test
```

### 2. Start Backend API Server
```bash
cd backend
npm install
npm run dev
# Server running at: http://localhost:5000
# Health check: http://localhost:5000/api/health
```

### 3. Start React Frontend UI
```bash
cd frontend
npm install
npm run dev
# Vite UI running at: http://localhost:5173
```

### 4. (Optional) Ganache Smart Contract Deployment
```bash
# Start Ganache GUI or CLI on port 7545, then run:
node blockchain/scripts/deploy.js
```

---

## 📋 Seeded Government Schemes (14 Active Programs)

1. **PM-KISAN**: PM-Kisan Samman Nidhi Yojana (Agriculture — ₹6,000/yr DBT)
2. **PMMY-MUDRA**: Pradhan Mantri Mudra Yojana (MSME & Business Credit up to ₹10 Lakhs)
3. **POST-MATRIC-SCHOLARSHIP**: Higher Education Scholarship (Tuition + Maintenance)
4. **PM-AB-PMJAY**: Ayushman Bharat Health Assurance Cover (₹5 Lakhs Hospitalization)
5. **STANDUP-INDIA-WOMEN**: Stand-Up India Scheme for Women Entrepreneurs (₹10L – ₹1Cr)
6. **PMAY-GRAMIN**: Pradhan Mantri Awaas Yojana - Rural Housing Assistance (₹1.32 Lakhs)
7. **PM-SVANIDHI**: Street Vendor Micro-Credit Working Capital Loans (₹10K – ₹50K)
8. **PM-DIVYANG-PENSION**: National Disability Pension Scheme
9. **PMKVY-SKILL**: Pradhan Mantri Kaushal Vikas Yojana 4.0 (Skill Certification & Stipend)
10. **TN-MOOVALUR-PUDHUMAI**: Pudhumai Penn Scheme (Higher Education for Female Students)
11. **PM-KUSUM-SOLAR**: Solar Agriculture Pump Subsidy Scheme (up to ₹2.5 Lakhs)
12. **NAPS-APPRENTICE**: National Apprenticeship Promotion Scheme
13. **TN-CHIEF-MINISTER-HEALTH**: Chief Minister's Comprehensive Health Insurance Scheme
14. **NATIONAL-FELLOWSHIP-OBC**: National Fellowship for Other Backward Classes

---

## 🤖 ARIVU AI (அறிவு AI) — Bilingual Voice & Governance Assistant

SevaSetu includes an intelligent, bilingual (**English & Tamil**) AI Assistant specialized across two operational modes:

### 1. Citizen Portal Mode (`role: 'citizen'`)
* **Personalized Scheme Navigator**: Tailors recommendations to the citizen's category (Farmer, Student, Artisan/Weaver, PwD, Senior Citizen).
* **Category-Conditional Document Rules**: Informs citizens why specific certificates are required or exempted (e.g., Land Patta is mandatory for farmers applying for PM-KISAN, but strictly exempted for students and artisans).
* **Direct Voice Application**: Citizens can command *"Apply 1"*, *"Scheme 1"*, or *"Apply for PM-Kisan"* to submit official applications directly with voice recognition.
* **Ineligibility Diagnostics**: Explains rejection causes (e.g., income ceiling exceeded, expired income certificate, or missing educational merit cutoff).

### 2. Admin Portal Mode (`role: 'admin'`)
* **Executive Governance Copilot**: Acts as an operational copilot for Chief Administrators and Revenue Officers.
* **Strict Citizen Entitlement Isolation**: Administrators are barred from receiving personal welfare cards (`matchedSchemes = []`); personal scheme inquiries trigger administrative notices.
* **Live Demographics Telemetry**: Answers statistical inquiries with live database counts across Farmers, Students, Artisans, and pending applications.
* **Workflow Navigation**: Directs administrators to pending applications (`/admin?tab=applications`), the certificate verification hub (`/admin?tab=certificates`), scheme manager (`/admin?tab=schemes`), and cryptographic audit ledgers (`/admin?tab=tamper`).

---

## 📄 Category-Conditional Certificate Verification & Anti-Forgery Protection

To prevent fraudulent claims while maintaining seamless citizen access, SevaSetu enforces strict category-conditional validation:

| Citizen Category | Mandatory Certificates | Exempted Certificates | Validation Standards |
|---|---|---|---|
| **🌾 Farmer** | e-Land Records & Patta/Chitta, Income Certificate | College Student ID, Higher Education Marksheet | Landholding area verified against State Land Registry; 1-year income validity ceiling. |
| **🎓 Student** | College Student ID Card, Semester Marksheet, Income Certificate | e-Land Patta / Chitta | Active enrollment bona fide proof; merit cutoff check ($\ge$ 60% or 70%). |
| **🧵 Artisan / Weaver** | Artisan / Handloom Board ID, Income Certificate | e-Land Patta, College Student ID, Marksheets | Direct access to Mudra and handloom grants without land requirements. |
| **♿ Person with Disability**| UDID / Swavlamban Disability Certificate | e-Land Patta, Student IDs (unless studying) | $\ge$ 40% certified disability standard. |

### 🔐 Aadhaar Anti-Forgery Protection & Registry Matching
* Every certificate number submitted is cryptographically validated against the citizen's verified **Aadhaar Number**.
* Attempting to claim another citizen's certificate triggers a `REGISTRY_AADHAAR_MISMATCH` block.
* Unrecognized certificate numbers without proof documents are rejected; certificates submitted with genuine proof URLs enter the `MANUAL_PENDING` queue for revenue officer review.
* Income certificates issued more than 365 days ago are automatically flagged as **EXPIRED**.

---

## 🔒 Portal Role Isolation & Security

* **Strict Boundary Enforcement**: Citizen credentials attempting to access the Administrative Dashboard receive an immediate `403 UNAUTHORIZED_PORTAL_ACCESS` error.
* **Admin Redirect Guard**: Administrator credentials attempting to access citizen-specific application tabs are safely directed to their dedicated governance console.
* **Zero PII on Blockchain**: Raw Aadhaar numbers, phone numbers, and plaintext credentials are never written to the public ledger. Only irreversible SHA-256 and Keccak256 commitment proofs are notarized to Solidity smart contracts.

---

## 📡 REST API Reference

| Endpoint | Method | Description |
|---|---|---|
| `/api/health` | `GET` | System health check & gateway status |
| `/api/arivu/chat` | `POST` | Bilingual ARIVU AI Conversational & Voice Assistant (`sender: 'ARIVU'`) |
| `/api/sathi/chat` | `POST` | Backward-compatible alias forwarding to ARIVU AI |
| `/api/auth/send-aadhaar-otp` | `POST` | Simulate UIDAI Aadhaar OTP dispatch |
| `/api/auth/verify-aadhaar-otp` | `POST` | Verify UIDAI Aadhaar 6-digit OTP |
| `/api/auth/register` | `POST` | Register citizen with on-chain identity commitment |
| `/api/auth/login` | `POST` | Authenticate citizen against blockchain smart contract |
| `/api/auth/me` | `GET` | Get authenticated citizen profile & completeness |
| `/api/profile` | `GET` / `PUT` | View and update demographic parameters |
| `/api/verification/status` | `GET` | Multi-department verification status (5 departments) |
| `/api/verification/tailored-samples` | `GET` | Dynamic individual-tailored registry samples (Fits Requirement vs Expired) |
| `/api/verification/authenticate-land` | `POST` | e-Land Patta verification against state registry with Aadhaar cross-check |
| `/api/verification/authenticate-student` | `POST` | College Student ID active enrollment verification |
| `/api/verification/authenticate-marksheet` | `POST` | Higher education marksheet merit verification (60%/70% cutoff) |
| `/api/verification/authenticate-disability`| `POST` | UDID disability percentage validation |
| `/api/ai/recommend` | `GET` | Scikit-learn AI scheme recommendations for citizen profile |
| `/api/ai/predict` | `POST` | "What-If" demographic vector predictor |
| `/api/ai/metadata` | `GET` | AI Model architecture & evaluation metrics |
| `/api/schemes` | `GET` | Catalog with search (`?search=`) and category filters |
| `/api/schemes/eligible/me` | `GET` | Rule-based eligibility baseline match |
| `/api/applications` | `POST` / `GET` | Submit scheme application & view application history |
| `/api/blockchain/ledger` | `GET` | Ganache block explorer & ledger summary |
| `/api/blockchain/audit/:username`| `GET` | Query on-chain cryptographic commitment proof |
| `/api/admin/*` | `*` | Chief Administrator routes (schemes, applications, certifications, tamper) |

---

## 🧪 Comprehensive Automated Test Suites

Run the built-in end-to-end automated test suites:

```bash
# 1. Run End-to-End Verification, Gatekeeper & Role Isolation Test (32 Assertions)
node backend/test_features.js

# 2. Run ARIVU AI Role-Based Intelligence & Rebranding Test (16 Assertions)
node backend/test_arivu_ai.js
```

---

## 🧪 Postman API Testing

Import the provided files in `docs/postman/` into Postman:
1. Collection: `docs/postman/SevaSetu_API_Collection.postman_collection.json`
2. Environment: `docs/postman/SevaSetu_Local_Environment.postman_environment.json`

---

## 🔒 Security & Privacy (Zero PII on Blockchain)
- Raw Aadhaar numbers and plaintext passwords are never recorded on the blockchain.
- Only consent-salted Keccak256 hashes and cryptographic commitments are anchored to Solidity smart contracts on Ganache.
