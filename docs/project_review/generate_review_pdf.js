const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('Generating SevaSetu Project Review HTML & PDF...');

const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>SevaSetu — Comprehensive Project Review & Viva Defense Guide</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap');

    @page {
      size: A4 portrait;
      margin: 14mm 12mm 14mm 12mm;
      @bottom-right {
        content: counter(page);
      }
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    body {
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      font-size: 10pt;
      line-height: 1.55;
      color: #1e293b;
      background: #ffffff;
    }

    .page {
      page-break-after: always;
      position: relative;
      min-height: 100%;
    }

    .page:last-child {
      page-break-after: avoid;
    }

    /* COVER PAGE */
    .cover-container {
      padding: 40px 25px 20px 25px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      min-height: 960px;
    }

    .gov-header {
      display: flex;
      align-items: center;
      gap: 16px;
      padding-bottom: 20px;
      border-bottom: 3px double #cbd5e1;
    }

    .gov-emblem {
      width: 58px;
      height: 58px;
      background: linear-gradient(135deg, #0f172a, #1e3a8a);
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #f8fafc;
      font-size: 26px;
      font-weight: 800;
      box-shadow: 0 4px 10px rgba(15, 23, 42, 0.15);
    }

    .gov-title-text h4 {
      font-size: 12pt;
      text-transform: uppercase;
      letter-spacing: 1.5px;
      color: #0f172a;
      font-weight: 800;
    }

    .gov-title-text p {
      font-size: 8.5pt;
      color: #64748b;
      font-weight: 500;
    }

    .cover-main {
      margin: 45px 0;
    }

    .project-badge-row {
      display: flex;
      gap: 8px;
      margin-bottom: 18px;
      flex-wrap: wrap;
    }

    .badge {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 6px;
      font-size: 8pt;
      font-weight: 700;
      letter-spacing: 0.5px;
      text-transform: uppercase;
    }

    .badge-primary { background: #e0e7ff; color: #3730a3; border: 1px solid #c7d2fe; }
    .badge-success { background: #dcfce7; color: #166534; border: 1px solid #bbf7d0; }
    .badge-warning { background: #fef3c7; color: #92400e; border: 1px solid #fde68a; }
    .badge-purple { background: #f3e8ff; color: #6b21a8; border: 1px solid #e9d5ff; }
    .badge-dark { background: #0f172a; color: #ffffff; }

    .cover-title {
      font-size: 30pt;
      font-weight: 800;
      color: #0f172a;
      line-height: 1.15;
      margin-bottom: 8px;
      letter-spacing: -0.5px;
    }

    .cover-subtitle-tamil {
      font-size: 15pt;
      font-weight: 600;
      color: #b45309;
      margin-bottom: 12px;
    }

    .cover-tagline {
      font-size: 11pt;
      color: #334155;
      font-weight: 500;
      line-height: 1.6;
      max-width: 95%;
      margin-bottom: 25px;
      padding-left: 14px;
      border-left: 4px solid #3b82f6;
    }

    .highlight-card-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px;
      margin: 25px 0;
    }

    .highlight-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 12px 14px;
    }

    .highlight-card h5 {
      font-size: 9pt;
      color: #0f172a;
      font-weight: 700;
      display: flex;
      align-items: center;
      gap: 6px;
      margin-bottom: 4px;
    }

    .highlight-card p {
      font-size: 8.5pt;
      color: #475569;
      line-height: 1.45;
    }

    .cover-meta {
      background: linear-gradient(135deg, #0f172a, #1e293b);
      color: #f8fafc;
      border-radius: 10px;
      padding: 18px 22px;
      margin-top: 20px;
    }

    .meta-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 16px;
    }

    .meta-item h6 {
      font-size: 7.5pt;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: #94a3b8;
      margin-bottom: 3px;
    }

    .meta-item p {
      font-size: 9.5pt;
      font-weight: 600;
      color: #ffffff;
    }

    /* SECTION STYLING */
    .section-header {
      padding-bottom: 8px;
      margin-bottom: 14px;
      border-bottom: 2px solid #0f172a;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }

    .section-header h2 {
      font-size: 15pt;
      font-weight: 800;
      color: #0f172a;
      letter-spacing: -0.3px;
    }

    .section-header .section-tag {
      font-size: 8pt;
      font-weight: 700;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 1px;
    }

    h3 {
      font-size: 11.5pt;
      font-weight: 700;
      color: #0f172a;
      margin: 14px 0 6px 0;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    h4 {
      font-size: 10pt;
      font-weight: 700;
      color: #1e293b;
      margin: 10px 0 4px 0;
    }

    p {
      margin-bottom: 8px;
      color: #334155;
      font-size: 9.2pt;
      text-align: justify;
    }

    ul, ol {
      margin-left: 18px;
      margin-bottom: 10px;
    }

    li {
      margin-bottom: 4px;
      font-size: 9pt;
      color: #334155;
    }

    /* TABLES */
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 10px 0 14px 0;
      font-size: 8.5pt;
    }

    th {
      background: #0f172a;
      color: #ffffff;
      padding: 8px 10px;
      text-align: left;
      font-weight: 700;
      font-size: 8pt;
      letter-spacing: 0.3px;
    }

    td {
      padding: 7px 10px;
      border-bottom: 1px solid #e2e8f0;
      color: #334155;
      vertical-align: top;
      line-height: 1.45;
    }

    tr:nth-child(even) td {
      background: #f8fafc;
    }

    .table-tech-head th {
      background: #1e293b;
    }

    .td-tech {
      font-weight: 700;
      color: #0f172a;
      white-space: nowrap;
    }

    .td-purpose {
      color: #1e293b;
    }

    .td-why {
      background: #f0fdf4 !important;
      color: #166534;
      font-weight: 500;
      border-left: 2px solid #22c55e;
    }

    .td-why-not {
      background: #fff1f2 !important;
      color: #9f1239;
      border-left: 2px solid #f43f5e;
    }

    /* CALLOUT BOXES */
    .callout {
      border-radius: 6px;
      padding: 10px 14px;
      margin: 10px 0;
      border-left: 4px solid #3b82f6;
      background: #eff6ff;
    }

    .callout-title {
      font-weight: 700;
      font-size: 9pt;
      margin-bottom: 4px;
      color: #1e40af;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .callout-body {
      font-size: 8.5pt;
      color: #1e3a8a;
      line-height: 1.45;
    }

    .callout-success {
      border-left-color: #10b981;
      background: #ecfdf5;
    }
    .callout-success .callout-title { color: #065f46; }
    .callout-success .callout-body { color: #047857; }

    .callout-warning {
      border-left-color: #f59e0b;
      background: #fffbeb;
    }
    .callout-warning .callout-title { color: #92400e; }
    .callout-warning .callout-body { color: #78350f; }

    .callout-danger {
      border-left-color: #ef4444;
      background: #fef2f2;
    }
    .callout-danger .callout-title { color: #991b1b; }
    .callout-danger .callout-body { color: #7f1d1d; }

    .callout-purple {
      border-left-color: #8b5cf6;
      background: #faf5ff;
    }
    .callout-purple .callout-title { color: #581c87; }
    .callout-purple .callout-body { color: #6b21a8; }

    /* FEATURE CARDS */
    .feature-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 10px;
      margin-bottom: 12px;
    }

    .feature-card {
      border: 1px solid #cbd5e1;
      border-radius: 7px;
      padding: 10px 12px;
      background: #ffffff;
      box-shadow: 0 1px 3px rgba(0,0,0,0.03);
    }

    .feature-card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 6px;
      border-bottom: 1px solid #f1f5f9;
      padding-bottom: 4px;
    }

    .feature-card-title {
      font-size: 10pt;
      font-weight: 700;
      color: #0f172a;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .feature-badge {
      font-size: 7.5pt;
      padding: 2px 7px;
      border-radius: 4px;
      font-weight: 700;
    }

    .feature-desc {
      font-size: 8.5pt;
      color: #475569;
      margin-bottom: 6px;
    }

    .feature-tech-tag {
      font-family: 'JetBrains Mono', monospace;
      font-size: 7.5pt;
      background: #f1f5f9;
      color: #0f172a;
      padding: 2px 6px;
      border-radius: 3px;
      display: inline-block;
      margin-right: 4px;
    }

    /* ARCHITECTURE DIAGRAM */
    .arch-diagram-box {
      background: #0f172a;
      color: #e2e8f0;
      border-radius: 8px;
      padding: 14px 16px;
      margin: 12px 0;
      font-family: 'JetBrains Mono', monospace;
      font-size: 7.8pt;
      line-height: 1.45;
      overflow-x: hidden;
    }

    .arch-box {
      border: 1px dashed #475569;
      padding: 8px;
      margin-bottom: 8px;
      border-radius: 4px;
    }

    .arch-title {
      color: #38bdf8;
      font-weight: 700;
      margin-bottom: 4px;
    }

    /* VIVA Q&A */
    .viva-box {
      border: 1px solid #e2e8f0;
      border-radius: 7px;
      margin-bottom: 10px;
      overflow: hidden;
    }

    .viva-q {
      background: #f8fafc;
      padding: 8px 12px;
      font-weight: 700;
      font-size: 9pt;
      color: #0f172a;
      border-bottom: 1px solid #e2e8f0;
      display: flex;
      align-items: flex-start;
      gap: 6px;
    }

    .viva-q-num {
      background: #3b82f6;
      color: #ffffff;
      padding: 1px 6px;
      border-radius: 4px;
      font-size: 7.5pt;
      flex-shrink: 0;
    }

    .viva-a {
      padding: 8px 12px;
      font-size: 8.5pt;
      color: #334155;
      line-height: 1.5;
    }

    .viva-defense-point {
      color: #047857;
      font-weight: 600;
    }

    /* METRICS TILES */
    .metrics-row {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
      margin: 12px 0;
    }

    .metric-tile {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 10px;
      text-align: center;
    }

    .metric-val {
      font-size: 16pt;
      font-weight: 800;
      color: #0f172a;
      line-height: 1.1;
      margin-bottom: 2px;
    }

    .metric-lbl {
      font-size: 7.5pt;
      color: #64748b;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .page-footer {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-top: 8px;
      border-top: 1px solid #e2e8f0;
      font-size: 7.5pt;
      color: #94a3b8;
    }

    .avoid-break {
      break-inside: avoid;
      page-break-inside: avoid;
    }
  </style>
</head>
<body>

  <!-- ==================== PAGE 1: COVER & EXECUTIVE SUMMARY ==================== -->
  <div class="page">
    <div class="cover-container">
      <div class="gov-header">
        <div class="gov-emblem">🏛️</div>
        <div class="gov-title-text">
          <h4>SevaSetu (சேவாசேது) — Public Welfare AI & Blockchain Portal</h4>
          <p>Final Year Engineering Project Review & Viva Voce Technical Defense Handbook | Academic Year 2026-2027</p>
        </div>
      </div>

      <div class="cover-main">
        <div class="project-badge-row">
          <span class="badge badge-dark">Final Year Capstone Project</span>
          <span class="badge badge-primary">Scikit-Learn ML (98.17% Exact Match)</span>
          <span class="badge badge-purple">Solidity ^0.8.20 + Ganache EVM</span>
          <span class="badge badge-success">Zero-PII On-Chain Identity</span>
          <span class="badge badge-warning">50+ Government Schemes</span>
        </div>

        <h1 class="cover-title">SevaSetu: AI-Driven Welfare Scheme Recommendation & Blockchain Verification Portal</h1>
        <div class="cover-subtitle-tamil">செயற்கை நுண்ணறிவு & பிளாக்செயின் அடிப்படையிலான அரசு நலத்திட்ட வழிகாட்டி</div>

        <div class="cover-tagline">
          A next-generation GovTech architecture combining <strong>Multi-Output Machine Learning</strong> for real-time welfare scheme eligibility prediction with <strong>Ethereum Smart Contracts</strong> for privacy-preserving, tamper-proof demographic identity verification across five key government departments.
        </div>

        <div class="highlight-card-grid">
          <div class="highlight-card">
            <h5>🎯 Problem Statement Addressed</h5>
            <p>India hosts over 500+ welfare schemes, yet over 40% of eligible rural citizens remain excluded due to information asymmetry, complex multi-portal bureaucracy, middleman exploitation, and fraudulent claim leakage.</p>
          </div>
          <div class="highlight-card">
            <h5>💡 The SevaSetu Breakthrough</h5>
            <p>Unified one-stop portal providing automated demographic matchmaking, an interactive What-If scenario simulator, bilingual Tamil/English Scheme Sathi voice assistant, and zero-PII cryptographic credential anchoring.</p>
          </div>
          <div class="highlight-card">
            <h5>🧠 High-Performance Machine Learning</h5>
            <p>MultiOutput Random Forest Classifier trained on 20,000 synthesized citizen welfare records across 50 schemes achieving 98.17% exact match accuracy, 99.96% mean accuracy, and 0.0004 Hamming loss.</p>
          </div>
          <div class="highlight-card">
            <h5>⛓️ Cryptographic & DPDP Compliance</h5>
            <p>Zero raw Aadhaar or plaintext passwords stored on-chain. Anchors consent-salted Keccak-256 identity commitments to Solidity contracts, adhering strictly to the Digital Personal Data Protection (DPDP) Act 2023.</p>
          </div>
        </div>
      </div>

      <div class="cover-meta">
        <div class="meta-grid">
          <div class="meta-item">
            <h6>Candidate / Presenter</h6>
            <p>Sakthivel Murugan</p>
          </div>
          <div class="meta-item">
            <h6>Degree & Specialization</h6>
            <p>B.E. Computer Science & Engg.</p>
          </div>
          <div class="meta-item">
            <h6>Document Purpose</h6>
            <p>Project Review & Defense</p>
          </div>
          <div class="meta-item">
            <h6>Technology Stack</h6>
            <p>MERN + Scikit-Learn + Solidity</p>
          </div>
          <div class="meta-item">
            <h6>Blockchain Network</h6>
            <p>Ethereum Ganache RPC + EVM</p>
          </div>
          <div class="meta-item">
            <h6>Review Presentation Date</h6>
            <p>November 2026</p>
          </div>
        </div>
      </div>

      <div class="page-footer">
        <span>SevaSetu GovTech Research & Engineering</span>
        <span>Confidential — Project Review Presentation Defense Guide</span>
        <span>Page 1 of 8</span>
      </div>
    </div>
  </div>

  <!-- ==================== PAGE 2: SYSTEM ARCHITECTURE & DATA FLOW ==================== -->
  <div class="page">
    <div class="section-header">
      <h2>1. System Architecture & End-to-End Workflow</h2>
      <span class="section-tag">Architectural Blueprint</span>
    </div>

    <p>SevaSetu is designed as a distributed, modular, multi-tier GovTech platform. It decouples high-speed interactive UI rendering from CPU-intensive machine learning inference and immutable blockchain cryptographic state verification.</p>

    <div class="arch-diagram-box">
+---------------------------------------------------------------------------------------------------+
|                               CITIZEN & ADMINISTRATIVE CLIENT LAYER                                |
|  - React.js 18 (Vite SPA)   - Glassmorphic UI & Theme Switcher   - Bilingual (English / Tamil)     |
|  - Demographic Simulator    - Sathi Conversational Voice Assistant - Blockchain Ledger Explorer   |
+--------------------------------------------------+------------------------------------------------+
                                                   | REST APIs (JSON / JWT Bearer)
                                                   v
+---------------------------------------------------------------------------------------------------+
|                                 APPLICATION BACKEND & GATEWAY LAYER                               |
|  - Node.js v22 & Express.js REST Gateway                 - Modular Route Controllers              |
|  - JWT Stateless Session & Bcrypt Authentication         - Multi-Department Cross-Verification Hub|
|  - Simulated SMS Gateway (Fast2SMS / Textbelt)           - Google Translate TTS Audio Proxy       |
+------------------------+---------------------------------+------------------------+---------------+
                         |                                 |                        |
                         v                                 v                        v
+------------------------------------+  +------------------------------------+  +-------------------+
|       AI / MACHINE LEARNING        |  |        DATABASE PERSISTENCE        |  |  ETHEREUM EVM     |
|  - Python 3.12 + Scikit-Learn      |  |  - MongoDB Atlas / Local Daemon    |  |  BLOCKCHAIN       |
|  - MultiOutputClassifier           |  |  - Mongoose ODM 8.x                |  |  - Solidity ^0.8.20|
|  - 500-Tree Random Forest Engine   |  |  - Collections: Users, Schemes,    |  |  - Ganache Local  |
|  - Demographic Feature Pipeline    |  |    Applications, VerificationLogs  |  |  - Ethers.js v6   |
|  - 50 Schemes | 20k Citizen Models |  |  - 1-Year Validity Rule Engine     |  |  - Zero-PII Hashes|
+------------------------------------+  +------------------------------------+  +-------------------+
    </div>

    <h3>1.1 End-to-End Operational Lifecycle</h3>
    <ol>
      <li><strong>Step 1: Citizen Onboarding & Identity Anchoring:</strong> Citizen signs up with demographic details and enters their simulated 12-digit Aadhaar. An automated OTP is dispatched to their registered mobile. Upon OTP verification, a consent token is generated, hashed with Keccak-256, and permanently anchored to the <code>CitizenIdentityRegistry.sol</code> smart contract. Raw Aadhaar numbers are immediately discarded.</li>
      <li><strong>Step 2: Multi-Departmental Cross-Verification:</strong> Citizen provides certificates from Revenue (Income), Land (Patta/Chitta), Transport (VAHAN RTO), Labour (e-Shram), and Higher Education. The backend simulates official department API handshakes, verifies validity (e.g. 1-year statutory limit on income certificates), calculates an algorithmic <strong>Verification Trust Score (0-100%)</strong>, and logs digital signature hashes on-chain.</li>
      <li><strong>Step 3: AI Machine Learning Scheme Recommendation:</strong> When a citizen accesses recommendations or the What-If Simulator, their 13-dimensional demographic feature vector (age, income, land, occupation, category, education, disability, etc.) is passed to the trained Scikit-Learn MultiOutput Random Forest model. The model predicts eligibility across all 50 schemes simultaneously, returning ranked matches with confidence percentages and explainability rationales.</li>
      <li><strong>Step 4: Voice & Conversational Assistance (Scheme Sathi):</strong> Citizens can speak or type in English or Tamil. The assistant leverages an in-house typo-tolerant NLP engine to answer scheme questions, check eligibility dynamically, narrate scheme guidelines via synthesized audio, and trigger direct application workflows.</li>
      <li><strong>Step 5: Immutable Application Submission & Tracking:</strong> When applying, verified profile credentials auto-populate the form. An immutable application commitment is recorded, and status transitions (Submitted &rarr; Under Review &rarr; Verified &rarr; Approved &rarr; Disbursed) are tracked transparently with real-time in-app alerts and SMS.</li>
    </ol>

    <div class="metrics-row">
      <div class="metric-tile">
        <div class="metric-val">50+</div>
        <div class="metric-lbl">Welfare Schemes</div>
      </div>
      <div class="metric-tile">
        <div class="metric-val">98.17%</div>
        <div class="metric-lbl">AI Exact Match</div>
      </div>
      <div class="metric-tile">
        <div class="metric-val">0.0004</div>
        <div class="metric-lbl">Hamming Loss</div>
      </div>
      <div class="metric-tile">
        <div class="metric-val">0 PII</div>
        <div class="metric-lbl">On-Chain Exposure</div>
      </div>
    </div>

    <div class="page-footer">
      <span>SevaSetu GovTech Research & Engineering</span>
      <span>System Architecture & Operational Flow</span>
      <span>Page 2 of 8</span>
    </div>
  </div>

  <!-- ==================== PAGE 3: COMPLETE BREAKDOWN OF ALL FEATURES ==================== -->
  <div class="page">
    <div class="section-header">
      <h2>2. Exhaustive Breakdown of Every System Feature</h2>
      <span class="section-tag">Functional Modules</span>
    </div>

    <div class="feature-grid">
      <!-- Feature 1 -->
      <div class="feature-card">
        <div class="feature-card-header">
          <div class="feature-card-title">🔐 1. Privacy-Preserving Onboarding & Aadhaar OTP Verification</div>
          <span class="feature-badge badge-primary">Security & Auth</span>
        </div>
        <div class="feature-desc">
          Simulates official UIDAI Aadhaar OTP dispatch and verification. Generates a cryptographic UIDAI consent token. Raw Aadhaar numbers are never stored in the database or blockchain; only masked formats (<code>XXXX-XXXX-1234</code>) and consent hashes are retained. Simultaneously anchors the citizen's identity commitment (<code>keccak256(username + passwordHash + salt)</code>) to the Ethereum blockchain.
        </div>
        <div>
          <span class="feature-tech-tag">UIDAI Sandbox OTP</span>
          <span class="feature-tech-tag">Bcrypt Salt=13</span>
          <span class="feature-tech-tag">Keccak-256</span>
          <span class="feature-tech-tag">DPDP Act Compliance</span>
        </div>
      </div>

      <!-- Feature 2 -->
      <div class="feature-card">
        <div class="feature-card-header">
          <div class="feature-card-title">🏢 2. Multi-Department Cross-Verification Hub (5 Departments + Education)</div>
          <span class="feature-badge badge-success">GovTech Integration</span>
        </div>
        <div class="feature-desc">
          Automates multi-source credential cross-verification across 5 simulated government portals:
          <strong>(1) UIDAI Aadhaar</strong> (Identity verification), <strong>(2) Revenue Department</strong> (Income certificate verification with strict 1-year statutory expiry enforcement), <strong>(3) e-Land Patta/Chitta Registry</strong> (Acreage, survey number, land category), <strong>(4) MoRTH VAHAN</strong> (Vehicle ownership check), <strong>(5) MoLE e-Shram</strong> (Unorganized labour identity), and <strong>(6) Higher Education Registry</strong> (College ID & Academic Marksheet verification). Every verified record receives a digital signature and on-chain transaction hash.
        </div>
        <div>
          <span class="feature-tech-tag">Revenue 1-Year Expiry</span>
          <span class="feature-tech-tag">Patta/Chitta Land API</span>
          <span class="feature-tech-tag">VAHAN Check</span>
          <span class="feature-tech-tag">e-Shram Portal</span>
        </div>
      </div>

      <!-- Feature 3 -->
      <div class="feature-card">
        <div class="feature-card-header">
          <div class="feature-card-title">📊 3. Dynamic Citizen Verification Trust Score Engine (0 - 100%)</div>
          <span class="feature-badge badge-warning">Fraud Prevention</span>
        </div>
        <div class="feature-desc">
          Computes a real-time weighted trust score based on authentic departmental verifications (Aadhaar verification: +20%, Certified Income: +25%, Land Patta: +20%, Academic Marksheet: +15%, College ID: +10%, VAHAN/Labour: +10%). High trust scores enable one-click priority approvals, effectively eliminating fake applications, duplicate claimants, and ghost beneficiaries.
        </div>
        <div>
          <span class="feature-tech-tag">Algorithmic Scoring</span>
          <span class="feature-tech-tag">Weighted Trust Index</span>
          <span class="feature-tech-tag">Anti-Leakage</span>
        </div>
      </div>

      <!-- Feature 4 -->
      <div class="feature-card">
        <div class="feature-card-header">
          <div class="feature-card-title">🧠 4. AI-Powered Multi-Output Welfare Scheme Recommendation Engine</div>
          <span class="feature-badge badge-purple">AI / Machine Learning</span>
        </div>
        <div class="feature-desc">
          Machine learning recommendation engine powered by a Scikit-Learn <code>MultiOutputClassifier(RandomForestClassifier(n_estimators=500))</code>. Trained on 20,000 synthesized realistic citizen welfare records across 50 major Central and State government schemes. Predicts multi-label eligibility simultaneously, outputting ranked recommendations, percentage confidence scores, and natural-language explainability rationale.
        </div>
        <div>
          <span class="feature-tech-tag">Random Forest (500 Trees)</span>
          <span class="feature-tech-tag">20,000 Records</span>
          <span class="feature-tech-tag">98.17% Exact Match</span>
          <span class="feature-tech-tag">Explainable AI</span>
        </div>
      </div>

      <!-- Feature 5 -->
      <div class="feature-card">
        <div class="feature-card-header">
          <div class="feature-card-title">🎛️ 5. Interactive "What-If" Demographic Scenario Simulator</div>
          <span class="feature-badge badge-primary">Citizen Empowerment</span>
        </div>
        <div class="feature-desc">
          Empowers citizens and counselors to explore welfare opportunities through dynamic sliders and selectors (e.g. adjust annual income from ₹30,000 to ₹3,00,000, modify landholding acres, change age or occupation). Triggers instant real-time AI re-inference, displaying visual confidence meters, newly unlocked schemes, and financial benefits without altering the user's permanent database profile.
        </div>
        <div>
          <span class="feature-tech-tag">Dynamic Vector Mutation</span>
          <span class="feature-tech-tag">Real-Time Re-Inference</span>
          <span class="feature-tech-tag">Visual Sliders</span>
        </div>
      </div>

      <!-- Feature 6 -->
      <div class="feature-card">
        <div class="feature-card-header">
          <div class="feature-card-title">🗣️ 6. Scheme Sathi (திட்டம் தோழன்): Bilingual Voice & Conversational Assistant</div>
          <span class="feature-badge badge-purple">Accessibility & NLP</span>
        </div>
        <div class="feature-desc">
          Specialized conversational bot equipped with English and Tamil Unicode NLP, an extensive phonetic typo correction dictionary (handles phonetic spellings like 'elgible', 'skeme', 'agriculter'), intent classification, conversational eligibility interviews, and speech-to-text / text-to-speech audio streaming. Allows semi-literate rural citizens to listen to scheme rules in Tamil or English.
        </div>
        <div>
          <span class="feature-tech-tag">Bilingual Tamil/English</span>
          <span class="feature-tech-tag">Typo-Tolerant NLP</span>
          <span class="feature-tech-tag">Google TTS Proxy</span>
          <span class="feature-tech-tag">Audio Narration</span>
        </div>
      </div>

      <!-- Feature 7 -->
      <div class="feature-card">
        <div class="feature-card-header">
          <div class="feature-card-title">⛓️ 7. Blockchain Identity Registry & Ledger Explorer</div>
          <span class="feature-badge badge-dark">Web3 & Transparency</span>
        </div>
        <div class="feature-desc">
          Solidity smart contract (<code>CitizenIdentityRegistry.sol</code>) running on local Ethereum Ganache node (with built-in high-performance EVM fallback emulator). Stores identity commitments and departmental verification hashes. Features a public <strong>Blockchain Ledger Explorer</strong> displaying block heights, transaction hashes, gas consumption, and an on-chain audit proof validator.
        </div>
        <div>
          <span class="feature-tech-tag">Solidity ^0.8.20</span>
          <span class="feature-tech-tag">Ethers.js v6</span>
          <span class="feature-tech-tag">Ganache RPC</span>
          <span class="feature-tech-tag">Immutable Audit Trail</span>
        </div>
      </div>

      <!-- Feature 8 -->
      <div class="feature-card">
        <div class="feature-card-header">
          <div class="feature-card-title">📋 8. Comprehensive 50+ Scheme Catalog & Application Lifecycle Engine</div>
          <span class="feature-badge badge-success">GovTech Administration</span>
        </div>
        <div class="feature-desc">
          Searchable repository of 50+ active Central and State welfare programs with category filters, dynamic criteria comparison modals, and bookmarking. End-to-end application lifecycle management from submission to disbursement with role-based administrative dashboards for triage, document verification, and SMS alerts.
        </div>
        <div>
          <span class="feature-tech-tag">50+ Schemes</span>
          <span class="feature-tech-tag">Criteria Modals</span>
          <span class="feature-tech-tag">Lifecycle Tracking</span>
          <span class="feature-tech-tag">Admin Triage</span>
        </div>
      </div>
    </div>

    <div class="page-footer">
      <span>SevaSetu GovTech Research & Engineering</span>
      <span>Comprehensive Functional Features</span>
      <span>Page 3 of 8</span>
    </div>
  </div>

  <!-- ==================== PAGE 4: TECHNOLOGIES MATRIX — PURPOSE, WHY USED & WHY NOT OTHERS (PART 1) ==================== -->
  <div class="page">
    <div class="section-header">
      <h2>3. Technology Stack Analysis — Why Used vs Why Not Others</h2>
      <span class="section-tag">Engineering Defense Matrix (Frontend & Backend)</span>
    </div>

    <p>Every technology in SevaSetu was selected through rigorous architectural evaluation. The table below presents the technical purpose, core selection justifications, and the comparative trade-off analysis explaining why industry alternatives were not chosen.</p>

    <table>
      <thead>
        <tr class="table-tech-head">
          <th style="width: 14%;">Technology</th>
          <th style="width: 22%;">Role in SevaSetu</th>
          <th style="width: 32%;">Why I Have Used It (Selection Rationale)</th>
          <th style="width: 32%;">Why NOT Alternatives (Comparative Trade-offs)</th>
        </tr>
      </thead>
      <tbody>
        <!-- REACT -->
        <tr>
          <td class="td-tech">React.js 18<br><span class="badge badge-primary">Frontend</span></td>
          <td class="td-purpose">Single Page Application (SPA), interactive demographic simulator, reactive dashboard, modular component state.</td>
          <td class="td-why">
            &bull; Virtual DOM ensures 60 FPS re-rendering during continuous slider movements in the What-If Simulator.<br>
            &bull; Component-driven architecture allows encapsulation of complex UI widgets (e.g. NotificationBell, SchemeAudioPlayer, SathiAssistant).<br>
            &bull; Unrivaled ecosystem of production hooks and community libraries.
          </td>
          <td class="td-why-not">
            &bull; <strong>Angular:</strong> Overly monolithic, steep learning curve, high bundle overhead, and rigid TypeScript framework unnecessary for rapid agile UI iterations.<br>
            &bull; <strong>Vue.js:</strong> Smaller GovTech ecosystem and enterprise tooling support.<br>
            &bull; <strong>Next.js (SSR):</strong> Server-Side Rendering introduces node server hydration latency and complexity; static client SPA with Vite delivers instant sub-millisecond client state transitions.
          </td>
        </tr>

        <!-- VITE -->
        <tr>
          <td class="td-tech">Vite 5.x<br><span class="badge badge-primary">Build Tool</span></td>
          <td class="td-purpose">Next-generation frontend dev server and production asset bundler (Rollup-backed).</td>
          <td class="td-why">
            &bull; Native ES Modules (ESM) provide instant server startup (&lt;300ms) compared to 20s+ bundle compilation.<br>
            &bull; Hot Module Replacement (HMR) preserves application state during real-time UI code changes.<br>
            &bull; Rollup tree-shaking produces highly optimized, minified CSS/JS production builds.
          </td>
          <td class="td-why-not">
            &bull; <strong>Webpack / Create-React-App (CRA):</strong> CRA is officially deprecated by the React team; Webpack requires bundling the entire AST before serving, causing sluggish dev reloads on large apps.<br>
            &bull; <strong>Parcel:</strong> Less granular configuration control for enterprise deployment pipelines.
          </td>
        </tr>

        <!-- VANILLA CSS + GLASSMORPHISM -->
        <tr>
          <td class="td-tech">Vanilla CSS + Custom Properties<br><span class="badge badge-primary">Styling</span></td>
          <td class="td-purpose">Glassmorphic GovTech design, dynamic CSS variable theme toggling (Dark/Light), high-contrast accessibility.</td>
          <td class="td-why">
            &bull; Zero runtime CSS-in-JS overhead; instantaneous theme switching via CSS custom property mutation (<code>data-theme="dark"</code>).<br>
            &bull; Native backdrop-filter glassmorphism provides modern aesthetic without external bloated styling libraries.<br>
            &bull; 100% fine-grained responsive layout control across rural mobile devices.
          </td>
          <td class="td-why-not">
            &bull; <strong>Tailwind CSS:</strong> Generates messy HTML markup with dozens of utility class strings, complicating collaborative code review and semantic maintenance.<br>
            &bull; <strong>Bootstrap:</strong> Generic, outdated aesthetics; hard to customize without heavy CSS overrides.<br>
            &bull; <strong>Material UI (MUI):</strong> Heavy bundle size (500KB+), high runtime emotion-engine styling overhead that degrades low-end Android mobile performance.
          </td>
        </tr>

        <!-- NODE.JS & EXPRESS -->
        <tr>
          <td class="td-tech">Node.js 22 & Express.js<br><span class="badge badge-success">Backend</span></td>
          <td class="td-purpose">REST API Gateway, JWT auth middleware, departmental verification coordinator, asynchronous process orchestration.</td>
          <td class="td-why">
            &bull; Single-threaded event loop with asynchronous non-blocking I/O handles thousands of concurrent citizen queries with minimal memory.<br>
            &bull; Unified JavaScript/JSON across frontend, backend, and smart contract ABIs reduces context-switching cognitive load.<br>
            &bull; Lightweight, un-opinionated middleware architecture perfectly suited for custom verification micro-pipelines.
          </td>
          <td class="td-why-not">
            &bull; <strong>Python Django:</strong> Heavy monolithic ORM, synchronous by default, higher memory footprint per worker thread, slower concurrency for micro-API gateways.<br>
            &bull; <strong>Java Spring Boot:</strong> Enterprise bloat, slow startup times (10-30s), heavy JVM memory consumption (512MB+ idle).<br>
            &bull; <strong>Go (Golang):</strong> Excellent performance but lacks the rich npm ecosystem for Web3/Ethers.js and rapid prototyping flexibility.
          </td>
        </tr>

        <!-- MONGODB -->
        <tr>
          <td class="td-tech">MongoDB & Mongoose ODM<br><span class="badge badge-success">Database</span></td>
          <td class="td-purpose">Document storage for citizen profiles, scheme specifications, department verification records, and applications.</td>
          <td class="td-why">
            &bull; Schema flexibility: Government schemes possess radically heterogeneous eligibility criteria (some need land acreage, others require college roll numbers, disability %, or vehicle types).<br>
            &bull; Native BSON JSON document alignment matches frontend REST payloads seamlessly.<br>
            &bull; Embedded sub-documents (e.g. <code>incomeCertificate</code>, <code>landCertificate</code>) allow atomic, single-query reads without expensive multi-table joins.
          </td>
          <td class="td-why-not">
            &bull; <strong>PostgreSQL / MySQL:</strong> Rigid relational schemas require complex relational migrations whenever new government schemes with novel criteria are added; multi-table joins for complex welfare profiles degrade read performance.<br>
            &bull; <strong>Firebase / Supabase:</strong> Proprietary vendor lock-in, recurring cloud API costs, and restricted data sovereignty for sensitive national citizen data.<br>
            &bull; <strong>Apache Cassandra:</strong> Unnecessary distributed write overhead for transactional citizen records.
          </td>
        </tr>
      </tbody>
    </table>

    <div class="callout callout-success">
      <div class="callout-title">🏆 Key Architectural Takeaway for Review Panel</div>
      <div class="callout-body">
        The Node.js + Express + MongoDB + React (MERN) stack represents the optimal balance of <strong>asynchronous I/O concurrency</strong>, <strong>dynamic schema polymorphism</strong> for diverse welfare criteria, and <strong>sub-millisecond client state management</strong> required for real-time welfare simulation.
      </div>
    </div>

    <div class="page-footer">
      <span>SevaSetu GovTech Research & Engineering</span>
      <span>Technology Defense — Frontend & Backend</span>
      <span>Page 4 of 8</span>
    </div>
  </div>

  <!-- ==================== PAGE 5: TECHNOLOGIES MATRIX — AI, BLOCKCHAIN & SECURITY (PART 2) ==================== -->
  <div class="page">
    <div class="section-header">
      <h2>4. Technology Stack Analysis — AI, Blockchain & Security</h2>
      <span class="section-tag">Engineering Defense Matrix (AI, Web3 & Cryptography)</span>
    </div>

    <p>The core innovation of SevaSetu lies at the intersection of Machine Learning and Decentralized Identity. Below is the technical defense justifying our algorithm, blockchain ledger, and cryptographic primitives.</p>

    <table>
      <thead>
        <tr class="table-tech-head">
          <th style="width: 14%;">Technology</th>
          <th style="width: 22%;">Role in SevaSetu</th>
          <th style="width: 32%;">Why I Have Used It (Selection Rationale)</th>
          <th style="width: 32%;">Why NOT Alternatives (Comparative Trade-offs)</th>
        </tr>
      </thead>
      <tbody>
        <!-- SCIKIT-LEARN RANDOM FOREST -->
        <tr>
          <td class="td-tech">Random Forest (Scikit-Learn)<br><span class="badge badge-purple">AI / ML</span></td>
          <td class="td-purpose">MultiOutputClassifier predicting eligibility across 50 government schemes simultaneously from 13 demographic features.</td>
          <td class="td-why">
            &bull; <strong>Non-linear decision boundaries:</strong> Welfare rules are threshold-based (e.g. <code>income &lt; 2,50,000 AND land &lt; 5 acres</code>), which decision tree ensembles learn natively without gradient explosion.<br>
            &bull; <strong>No overfitting:</strong> Bagging with 500 trees and feature subsetting (<code>max_features='sqrt'</code>) prevents variance collapse.<br>
            &bull; <strong>Explainability:</strong> Built-in Gini feature importance (Occupation 27.6%, Age 18.57%) satisfies public sector algorithmic transparency mandates.<br>
            &bull; <strong>Sub-millisecond inference:</strong> CPU execution takes &lt;15ms per citizen without requiring expensive GPU infrastructure.
          </td>
          <td class="td-why-not">
            &bull; <strong>Deep Neural Networks / PyTorch / TensorFlow:</strong> Black-box opacity violates the government "Right to Explanation"; requires millions of rows to prevent overfitting on tabular data; heavy GPU runtime costs.<br>
            &bull; <strong>XGBoost / LightGBM:</strong> Prone to overfitting on synthetic tabular categorical data unless extensively regularized; Random Forest proved more robust with 98.17% exact match.<br>
            &bull; <strong>Rule-based Expert Systems:</strong> Hardcoded IF-ELSE branches are brittle, fail to handle soft eligibility boundaries, and become unmaintainable as schemes scale past 50.
          </td>
        </tr>

        <!-- SOLIDITY SMART CONTRACT -->
        <tr>
          <td class="td-tech">Solidity ^0.8.20<br><span class="badge badge-purple">Blockchain</span></td>
          <td class="td-purpose"><code>CitizenIdentityRegistry.sol</code> smart contract storing Keccak-256 identity commitments and verification proofs.</td>
          <td class="td-why">
            &bull; Ethereum Virtual Machine (EVM) is the global standard for smart contract execution with battle-tested compiler security.<br>
            &bull; Native support for Keccak-256 cryptographic hashing and immutable event emission (<code>CitizenRegistered</code>, <code>CitizenLoginVerified</code>).<br>
            &bull; Provides trustless audit trails impossible to alter even by system administrators.
          </td>
          <td class="td-why-not">
            &bull; <strong>Hyperledger Fabric:</strong> High enterprise setup complexity, complex Raft/Kafka consensus ordering nodes, heavyweight Docker orchestration unsuited for lightweight demonstrability.<br>
            &bull; <strong>Solana (Rust):</strong> Complex account model, non-EVM compatible, frequent network halts, high hardware barrier.<br>
            &bull; <strong>Bitcoin Script:</strong> Non-Turing complete, unable to store state mappings or execute customized verification logic.
          </td>
        </tr>

        <!-- GANACHE -->
        <tr>
          <td class="td-tech">Ganache (Truffle Suite)<br><span class="badge badge-purple">EVM Node</span></td>
          <td class="td-purpose">Local Ethereum blockchain RPC provider (port 7545/8545) for contract deployment, instant transaction mining, and gas tracking.</td>
          <td class="td-why">
            &bull; Zero gas fee overhead during experimental research and evaluation.<br>
            &bull; Instant block mining on transaction dispatch enables real-time user feedback.<br>
            &bull; Dual-mode architecture in backend automatically falls back to in-memory EVM emulator if node is offline, guaranteeing zero-fail presentation reliability.
          </td>
          <td class="td-why-not">
            &bull; <strong>Public Ethereum Testnets (Sepolia / Holesky):</strong> Faucets frequently experience rate limits and downtime; transaction confirmation delays (12-30 seconds) destroy live presentation flow.<br>
            &bull; <strong>Hardhat Node:</strong> Excellent CLI, but Ganache provides dedicated RPC persistence and visual GUI block inspection.
          </td>
        </tr>

        <!-- ETHERS.JS -->
        <tr>
          <td class="td-tech">Ethers.js v6<br><span class="badge badge-purple">Web3 Library</span></td>
          <td class="td-purpose">Node.js Ethereum bridge for JsonRpcProvider, Wallet signing, contract factory abstraction, and Keccak-256 hashing.</td>
          <td class="td-why">
            &bull; Ultra-compact bundle size (88KB vs 1.2MB for Web3.js) with clean modern async/await syntax.<br>
            &bull; Strict TypeScript typings and separation of Provider (read) and Signer (write) concerns.<br>
            &bull; Native BigInt support replacing legacy BN.js objects.
          </td>
          <td class="td-why-not">
            &bull; <strong>Web3.js:</strong> Bloated legacy codebase, historical breaking changes between v1 and v4, clunky callback abstractions, and inferior contract abstraction wrappers.
          </td>
        </tr>

        <!-- CRYPTOGRAPHIC PRIMITIVES -->
        <tr>
          <td class="td-tech">Keccak-256 & Bcrypt (Rounds=13)<br><span class="badge badge-dark">Security</span></td>
          <td class="td-purpose">Identity commitment generation (<code>keccak256(username + passwordHash + salt)</code>) and 2026-grade password protection.</td>
          <td class="td-why">
            &bull; <strong>Keccak-256:</strong> Ethereum native hash function; matches EVM opcodes directly; resistant to length-extension attacks via Sponge construction.<br>
            &bull; <strong>Bcrypt (saltRounds=13):</strong> 2^13 = 8,192 key-derivation iterations; adds ~150ms per registration (imperceptible to humans) while making offline GPU rainbow table attacks computationally impossible.
          </td>
          <td class="td-why-not">
            &bull; <strong>Plain SHA-256 / MD5:</strong> Extremely fast (billions of hashes/sec on consumer GPUs), completely vulnerable to brute-force and dictionary attacks.<br>
            &bull; <strong>Argon2id:</strong> Excellent memory-hard algorithm, but bcrypt has wider cross-platform C-binding stability in production Node.js enterprise environments.
          </td>
        </tr>

        <!-- JWT -->
        <tr>
          <td class="td-tech">JSON Web Tokens (JWT)<br><span class="badge badge-dark">Auth Token</span></td>
          <td class="td-purpose">Stateless Bearer token authorization across REST API endpoints with embedded citizen roles and permissions.</td>
          <td class="td-why">
            &bull; Stateless authentication eliminates centralized server session memory lookups.<br>
            &bull; Decoupled microservices architecture: AI service, API gateway, and verification workers can validate tokens independently using shared secret.
          </td>
          <td class="td-why-not">
            &bull; <strong>Stateful Session Cookies + Redis:</strong> Introduces single point of failure and synchronization overhead across distributed microservice instances.
          </td>
        </tr>
      </tbody>
    </table>

    <div class="callout callout-purple">
      <div class="callout-title">🛡️ DPDP Act 2023 & Aadhaar Act Compliance Proof</div>
      <div class="callout-body">
        Storing raw Aadhaar or unhashed citizen attributes on a public blockchain violates Section 29 of the Aadhaar Act and the Digital Personal Data Protection Act 2023. SevaSetu solves this by adopting a <strong>Zero-PII On-Chain Policy</strong>: only cryptographic commitments (Keccak-256 hashes) and boolean verification flags are written to the ledger.
      </div>
    </div>

    <div class="page-footer">
      <span>SevaSetu GovTech Research & Engineering</span>
      <span>Technology Defense — AI, Blockchain & Security</span>
      <span>Page 5 of 8</span>
    </div>
  </div>

  <!-- ==================== PAGE 6: EXPERIMENTAL RESULTS & BENCHMARKS ==================== -->
  <div class="page">
    <div class="section-header">
      <h2>5. Experimental Results, Metrics & Benchmark Evaluation</h2>
      <span class="section-tag">Empirical Validation</span>
    </div>

    <p>To evaluate recommendation precision and fraud mitigation, SevaSetu was benchmarked across a synthesized dataset of 20,000 citizen records mapped across 50 government welfare programs. The dataset models realistic Indian demographic distributions derived from NSSO and Census statistics.</p>

    <div class="metrics-row">
      <div class="metric-tile">
        <div class="metric-val" style="color: #16a34a;">98.17%</div>
        <div class="metric-lbl">Exact Match Accuracy</div>
      </div>
      <div class="metric-tile">
        <div class="metric-val" style="color: #2563eb;">99.96%</div>
        <div class="metric-lbl">Mean Scheme Accuracy</div>
      </div>
      <div class="metric-tile">
        <div class="metric-val" style="color: #7c3aed;">0.9991</div>
        <div class="metric-lbl">Micro F1-Score</div>
      </div>
      <div class="metric-tile">
        <div class="metric-val" style="color: #d97706;">0.0004</div>
        <div class="metric-lbl">Hamming Loss</div>
      </div>
    </div>

    <h3>5.1 Multi-Output Model Performance Breakdown</h3>
    <table>
      <thead>
        <tr>
          <th>Evaluation Metric</th>
          <th>Score / Value</th>
          <th>Mathematical Meaning</th>
          <th>GovTech Operational Impact</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td class="td-tech">Exact Match (Subset Accuracy)</td>
          <td><strong>98.17%</strong></td>
          <td>Percentage of test samples where the predicted multi-label set across all 50 schemes perfectly matches the true eligibility vector.</td>
          <td>Extremely low false positives; citizens are rarely misinformed about scheme eligibility.</td>
        </tr>
        <tr>
          <td class="td-tech">Mean Scheme Accuracy</td>
          <td><strong>99.96%</strong></td>
          <td>Average per-scheme binary classification accuracy across all 50 individual decision tree targets.</td>
          <td>Exceptional consistency across both niche (e.g. Disability Pension) and mass (e.g. PM-KISAN) schemes.</td>
        </tr>
        <tr>
          <td class="td-tech">Hamming Loss</td>
          <td><strong>0.0004</strong></td>
          <td>Fraction of incorrectly predicted label pairs out of total labels (closer to 0.0 is optimal).</td>
          <td>Less than 4 classification errors per 10,000 scheme eligibility predictions.</td>
        </tr>
        <tr>
          <td class="td-tech">Micro-Averaged F1</td>
          <td><strong>0.9991</strong></td>
          <td>Harmonic mean of precision and recall pooled globally across all scheme predictions.</td>
          <td>Guarantees that both false rejections (exclusion) and false acceptances (leakage) are minimized.</td>
        </tr>
        <tr>
          <td class="td-tech">Macro-Averaged F1</td>
          <td><strong>0.9730</strong></td>
          <td>Unweighted mean of F1 scores across schemes, giving equal weight to low-sample specialized schemes.</td>
          <td>Confirms high recall even for specialized schemes like PM-DIVYANG or Artisan credit.</td>
        </tr>
      </tbody>
    </table>

    <h3>5.2 Feature Importance Weights (Gini Importance)</h3>
    <p>Random forest ensemble analysis reveals which demographic factors most strongly dictate welfare access across Indian public schemes:</p>
    <table>
      <thead>
        <tr>
          <th style="width: 25%;">Demographic Feature</th>
          <th style="width: 20%;">Relative Importance (%)</th>
          <th style="width: 55%;">Governance Policy Rationale</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td class="td-tech">1. Occupation</td>
          <td><strong>27.60%</strong></td>
          <td>Primary determinant for targeted vocational schemes (PM-KISAN for Farmers, MUDRA for Entrepreneurs, NAPS for Students/Apprentices).</td>
        </tr>
        <tr>
          <td class="td-tech">2. Age</td>
          <td><strong>18.57%</strong></td>
          <td>Defines threshold boundaries for elderly pensions (60+), youth skill training (18-35), and child maternal benefits.</td>
        </tr>
        <tr>
          <td class="td-tech">3. Annual Income</td>
          <td><strong>11.83%</strong></td>
          <td>Economic cutoff determining BPL, EWS, and priority welfare entitlement tiers.</td>
        </tr>
        <tr>
          <td class="td-tech">4. Gender</td>
          <td><strong>8.25%</strong></td>
          <td>Gates exclusive women empowerment initiatives (Moovalur Pudhumai Penn, Kalaignar Magalir Urimai, Stand-Up India).</td>
        </tr>
        <tr>
          <td class="td-tech">5. Residential Area</td>
          <td><strong>6.28%</strong></td>
          <td>Distinguishes rural programs (PMAY-Gramin, MGNREGA) from urban housing and street vendor credit (PM-SVANidhi).</td>
        </tr>
        <tr>
          <td class="td-tech">6. Landholding (Acres)</td>
          <td><strong>5.33%</strong></td>
          <td>Enforces marginal (&lt;2.5 acres) and small farmer (&lt;5 acres) subsidies for solar pumps and direct income support.</td>
        </tr>
        <tr>
          <td class="td-tech">7. Other Attributes</td>
          <td><strong>22.14%</strong></td>
          <td>Education level, caste category, disability percentage, and vehicle ownership criteria.</td>
        </tr>
      </tbody>
    </table>

    <h3>5.3 Blockchain Latency & System Benchmark</h3>
    <table>
      <thead>
        <tr>
          <th>Operation</th>
          <th>Execution Engine</th>
          <th>Latency (Mean)</th>
          <th>Throughput / Gas Used</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td class="td-tech">Identity Anchoring</td>
          <td>Solidity / Ganache EVM</td>
          <td>~85 ms</td>
          <td>~114,280 Gas (0 Gwei on local dev)</td>
        </tr>
        <tr>
          <td class="td-tech">On-Chain Login Verification</td>
          <td>Solidity Contract Call (View)</td>
          <td>~18 ms</td>
          <td>0 Gas (State Query)</td>
        </tr>
        <tr>
          <td class="td-tech">AI Scheme Recommendation</td>
          <td>Scikit-Learn ML Pipeline</td>
          <td>~12 ms</td>
          <td>Subprocess bridge with zero latency</td>
        </tr>
        <tr>
          <td class="td-tech">What-If Vector Re-Inference</td>
          <td>Dynamic In-Memory Predictor</td>
          <td>~4 ms</td>
          <td>60 FPS interactive slider responsiveness</td>
        </tr>
      </tbody>
    </table>

    <div class="page-footer">
      <span>SevaSetu GovTech Research & Engineering</span>
      <span>Empirical Benchmarks & Experimental Results</span>
      <span>Page 6 of 8</span>
    </div>
  </div>

  <!-- ==================== PAGE 7: VIVA VOCE & REVIEW DEFENSE Q&A (PART 1) ==================== -->
  <div class="page">
    <div class="section-header">
      <h2>6. Project Review Panel Defense & Viva Voce Q&A</h2>
      <span class="section-tag">Examiner Q&A Strategy Guide (Part 1)</span>
    </div>

    <p>Anticipated critical questions from project review committees, academic examiners, and external evaluators, along with bulletproof technical responses.</p>

    <!-- Q1 -->
    <div class="viva-box avoid-break">
      <div class="viva-q">
        <span class="viva-q-num">Q1</span>
        <span>"Why do you need Blockchain in this project? Isn't MongoDB enough to store users and applications?"</span>
      </div>
      <div class="viva-a">
        <span class="viva-defense-point">Defense Strategy:</span> MongoDB is a mutable, centralized database managed by the application administrator. In public welfare distribution, administrators or corrupt insiders can tamper with database records—retroactively changing applicant eligibility, approving ghost beneficiaries, or backdating certificates.
        <br><strong>The SevaSetu Solution:</strong> We use the <strong>Ethereum Blockchain as an immutable trust anchor</strong>. While verbose profile data stays in MongoDB, the <em>cryptographic commitment (Keccak-256 hash of credentials)</em> and <em>verification proofs</em> are permanently mined into the blockchain. If someone maliciously alters income or landholding data in MongoDB, its recalculated hash will fail to match the immutable on-chain commitment, immediately exposing the fraud during audit.
      </div>
    </div>

    <!-- Q2 -->
    <div class="viva-box avoid-break">
      <div class="viva-q">
        <span class="viva-q-num">Q2</span>
        <span>"Why did you choose Random Forest instead of Deep Learning (e.g. ANN / MLP / PyTorch)?"</span>
      </div>
      <div class="viva-a">
        <span class="viva-defense-point">Defense Strategy:</span> For structured tabular demographic data with explicit threshold rules (e.g. <code>income &le; 2.5 Lakhs</code>, <code>land &le; 5.0 Acres</code>), decision tree ensembles dramatically outperform Deep Neural Networks.
        <br>&bull; <strong>1. Explainability:</strong> In GovTech, the government has a legal obligation to explain <em>why</em> a citizen was rejected or approved. Random Forest provides explicit feature importance and decision paths, whereas Deep Learning is an uninterpretable "black box".
        <br>&bull; <strong>2. Sample Efficiency & Overfitting:</strong> Neural networks require massive training datasets to learn simple threshold logic and tend to overfit tabular data. Random Forest with 500 trees achieved 98.17% exact match and 0.0004 Hamming loss without overfitting.
        <br>&bull; <strong>3. Compute Footprint:</strong> Runs in ~12ms on low-cost CPUs without needing expensive GPUs in government data centers.
      </div>
    </div>

    <!-- Q3 -->
    <div class="viva-box avoid-break">
      <div class="viva-q">
        <span class="viva-q-num">Q3</span>
        <span>"How do you address Aadhaar privacy concerns and the Digital Personal Data Protection (DPDP) Act 2023?"</span>
      </div>
      <div class="viva-a">
        <span class="viva-defense-point">Defense Strategy:</span> Storing raw 12-digit Aadhaar numbers or plaintext passwords violates Section 29 of the Aadhaar Act and DPDP Act provisions.
        <br>&bull; SevaSetu implements a <strong>Zero-PII On-Chain Architecture</strong>: The raw Aadhaar is strictly simulated inside a transient memory sandbox during OTP verification and immediately discarded.
        <br>&bull; Only a masked representation (<code>XXXX-XXXX-1234</code>) and a consent-salted cryptographic hash (<code>aadhaarProofHash = keccak256(reference + consentToken)</code>) are anchored on-chain.
        <br>&bull; It is mathematically impossible to reverse-engineer the original Aadhaar number from the one-way Keccak-256 hash.
      </div>
    </div>

    <!-- Q4 -->
    <div class="viva-box avoid-break">
      <div class="viva-q">
        <span class="viva-q-num">Q4</span>
        <span>"What happens during the demo if the Ganache blockchain server crashes or is unavailable?"</span>
      </div>
      <div class="viva-a">
        <span class="viva-defense-point">Defense Strategy:</span> SevaSetu was engineered with enterprise-grade resilience. The backend <code>blockchain.js</code> module features an <strong>automatic dual-mode connector</strong>.
        <br>&bull; On startup, it attempts to connect to Ganache RPC at ports 7545 / 8545.
        <br>&bull; If the RPC connection fails, the system seamlessly transitions to a <strong>built-in EVM ledger emulator</strong> utilizing Ethers.js Keccak-256 hashing.
        <br>&bull; Block mining, transactions, and audit verifications continue functioning smoothly without throwing uncaught runtime exceptions.
      </div>
    </div>

    <!-- Q5 -->
    <div class="viva-box avoid-break">
      <div class="viva-q">
        <span class="viva-q-num">Q5</span>
        <span>"How does your system prevent fake or expired income certificates?"</span>
      </div>
      <div class="viva-a">
        <span class="viva-defense-point">Defense Strategy:</span> In India, Revenue Department Income Certificates are legally valid for exactly <strong>1 Year</strong> from the date of issuance.
        <br>&bull; SevaSetu enforces this statutory rule inside the Mongoose schema (<code>hasValidIncomeCertificate()</code>) and the verification controller.
        <br>&bull; If the certificate's issue date exceeds 366 days or its expiry date has passed, the system automatically transitions the status to <code>EXPIRED</code> and docks the Citizen Verification Trust Score.
        <br>&bull; Income-restricted schemes (e.g. EWS scholarships) immediately block applications until a renewed certificate is verified and its new digital signature hash is anchored on the blockchain.
      </div>
    </div>

    <div class="page-footer">
      <span>SevaSetu GovTech Research & Engineering</span>
      <span>Viva Voce & Technical Defense — Part 1</span>
      <span>Page 7 of 8</span>
    </div>
  </div>

  <!-- ==================== PAGE 8: VIVA VOCE (PART 2), FUTURE SCOPE & CONCLUSION ==================== -->
  <div class="page">
    <div class="section-header">
      <h2>7. Viva Voce Defense (Part 2), Roadmap & Conclusion</h2>
      <span class="section-tag">Examiner Q&A & Research Roadmap</span>
    </div>

    <!-- Q6 -->
    <div class="viva-box avoid-break">
      <div class="viva-q">
        <span class="viva-q-num">Q6</span>
        <span>"What is Hamming Loss, and why is your Hamming Loss 0.0004?"</span>
      </div>
      <div class="viva-a">
        <span class="viva-defense-point">Defense Strategy:</span> In traditional single-label classification, accuracy measures if the single predicted class is correct. In <strong>Multi-Label Classification</strong>, each citizen is evaluated against 50 binary labels simultaneously.
        <br>&bull; <em>Hamming Loss</em> measures the fraction of wrong labels: <code>Hamming Loss = (Incorrect Predictions) / (Total Instances &times; Total Labels)</code>.
        <br>&bull; A Hamming Loss of <strong>0.0004</strong> means that across 50 schemes, the model averages fewer than 2 misclassified scheme flags per 5,000 evaluations.
      </div>
    </div>

    <!-- Q7 -->
    <div class="viva-box avoid-break">
      <div class="viva-q">
        <span class="viva-q-num">Q7</span>
        <span>"Why did you use Ethers.js instead of Web3.js?"</span>
      </div>
      <div class="viva-a">
        <span class="viva-defense-point">Defense Strategy:</span> Ethers.js v6 is significantly more lightweight (88 KB vs 1.2 MB for Web3.js), has clean modern TypeScript typings, native ES6 promise handling, and clear architectural separation between read-only <code>Provider</code> instances and state-modifying <code>Signer</code> instances. Furthermore, Web3.js has suffered from numerous breaking API revisions across versions 1.x and 4.x.
      </div>
    </div>

    <!-- Q8 -->
    <div class="viva-box avoid-break">
      <div class="viva-q">
        <span class="viva-q-num">Q8</span>
        <span>"How does Scheme Sathi work without expensive OpenAI API costs?"</span>
      </div>
      <div class="viva-a">
        <span class="viva-defense-point">Defense Strategy:</span> SevaSetu implements an <strong>in-house rule-directed NLP engine with phonetic typo-tolerance</strong> and bilingual Tamil/English intent mapping.
        <br>&bull; By avoiding external cloud LLMs (like OpenAI GPT-4), SevaSetu ensures <strong>zero recurring API costs</strong>, <strong>100% offline data privacy</strong> (no citizen queries leave the government boundary), <strong>zero hallucinations</strong>, and deterministic sub-20ms response latency.
      </div>
    </div>

    <h3>7.1 Production Roadmap & Future Enhancements</h3>
    <table>
      <thead>
        <tr>
          <th>Future Enhancement</th>
          <th>Technical Integration</th>
          <th>Expected GovTech Impact</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td class="td-tech">1. National DigiLocker API</td>
          <td>OAuth 2.0 PKCE Integration with National DigiLocker Gateway</td>
          <td>Instant, zero-upload verification of authentic digital marksheets, driving licenses, and income certificates.</td>
        </tr>
        <tr>
          <td class="td-tech">2. Zero-Knowledge Proofs (zk-SNARKs)</td>
          <td>Circom / SnarkJS Groth16 zk-SNARK Circuits</td>
          <td>Citizens can cryptographically prove <code>income &lt; 2.5 Lakhs</code> without revealing their exact income figure on-chain.</td>
        </tr>
        <tr>
          <td class="td-tech">3. Direct Benefit Transfer (DBT) Smart Contracts</td>
          <td>CBDC (e-Rupee) / Account Aggregator API Integration</td>
          <td>Automated programmable escrow disbursement of welfare funds directly to citizen bank accounts upon approval.</td>
        </tr>
        <tr>
          <td class="td-tech">4. Aadhaar FaceRD Mobile Auth</td>
          <td>UIDAI Face Authentication Mobile SDK</td>
          <td>Biometric authentication on smartphones for elderly and rural citizens unable to visit common service centers (CSCs).</td>
        </tr>
      </tbody>
    </table>

    <div class="callout callout-success avoid-break">
      <div class="callout-title">🏛️ Conclusion & Final Defense Summary</div>
      <div class="callout-body">
        <strong>SevaSetu</strong> successfully solves the critical dual dilemma in modern public governance: <em>maximizing welfare inclusion through predictive AI matchmaking</em> while <em>eliminating fraudulent leakages through privacy-preserving blockchain anchoring</em>. With a verified 98.17% exact match accuracy, 0.0004 Hamming loss, zero-PII exposure, and bilingual conversational accessibility, SevaSetu presents a production-viable blueprint for digital welfare delivery in 21st-century India.
      </div>
    </div>

    <div class="page-footer">
      <span>SevaSetu GovTech Research & Engineering</span>
      <span>Viva Voce Defense & Future Roadmap</span>
      <span>Page 8 of 8</span>
    </div>
  </div>

</body>
</html>
`;

const outputHtmlPath = path.resolve(__dirname, 'SevaSetu_Project_Review_Presentation_Guide.html');
const outputPdfPath = path.resolve(__dirname, 'SevaSetu_Project_Review_Presentation_Guide.pdf');
const rootPdfPath = path.resolve(__dirname, '../../SevaSetu_Project_Review_Presentation_Guide.pdf');

fs.writeFileSync(outputHtmlPath, htmlContent, 'utf8');
console.log(`HTML generated successfully at: ${outputHtmlPath}`);

// Run Chrome headless to render PDF
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const psScript = `Start-Process -FilePath "${chromePath}" -ArgumentList @("--headless=new", "--disable-gpu", "--no-sandbox", "--run-all-compositor-stages-before-draw", "--print-to-pdf=${outputPdfPath.replace(/\\/g, '/')}", "file:///${outputHtmlPath.replace(/\\/g, '/')}") -Wait -PassThru`;

console.log('Rendering PDF via Chrome headless...');
try {
  execSync(`powershell -NoProfile -Command "${psScript.replace(/"/g, '\\"')}"`, { stdio: 'inherit' });
  
  if (fs.existsSync(outputPdfPath)) {
    const stats = fs.statSync(outputPdfPath);
    console.log(`✅ PDF Generated Successfully: ${outputPdfPath} (${(stats.size / 1024).toFixed(1)} KB)`);
    fs.copyFileSync(outputPdfPath, rootPdfPath);
    console.log(`✅ Copied to project root: ${rootPdfPath}`);
  } else {
    console.error('❌ PDF file was not created.');
  }
} catch (err) {
  console.error('Error rendering PDF:', err.message);
}
