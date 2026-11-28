const User = require('../models/User');
const Scheme = require('../models/Scheme');
const Application = require('../models/Application');
const VerificationRecord = require('../models/VerificationRecord');
const CertificateRegistry = require('../models/CertificateRegistry');
const { hashData, registerCitizenOnChain } = require('../config/blockchain');

/**
 * Seed initial administrative accounts and sample application pipelines
 */
const seedAdminAndDemonstrationData = async () => {
  try {
    // 1. Ensure Chief Administrator Account exists
    const existingAdmin = await User.findOne({
      $or: [{ username: 'admin' }, { email: 'admin@sevasetu.gov.in' }],
    });

    if (!existingAdmin) {
      console.log('[Auto-Seed] Creating Chief Administrator account...');
      const adminUser = new User({
        name: 'Chief Scheme Administrator',
        username: 'admin',
        email: 'admin@sevasetu.gov.in',
        password: 'admin123', // Mongoose pre-save hook hashes password
        mobileNumber: '9876543210',
        phone: '9876543210',
        dob: '1985-05-15',
        age: 41,
        citizenId: 'CIT-ADMIN-001',
        role: 'admin',
        gender: 'Male',
        state: 'Tamil Nadu',
        district: 'Chennai',
        pincode: '600001',
        occupation: 'Salaried Employee',
        annualIncome: 1200000,
        aadhaarMasked: 'XXXX-XXXX-0001',
        aadhaarReferenceHash: hashData('AADHAAR_REF:567812340001'),
        isAadhaarVerified: true,
        isProfileVerified: true,
        isProfileComplete: true,
      });

      await adminUser.save();
      console.log('[Auto-Seed] ✅ Chief Admin account ready (admin / admin123)');
    }

    // 2. Ensure sample citizen accounts with varied verification & expired certificates exist
    const demoCitizens = [
      {
        name: 'Sakthivel Murugan (Farmer)',
        username: 'farmer_sakthi',
        email: 'sakthivel.farmer@gmail.com',
        password: 'password123',
        mobileNumber: '9840123456',
        dob: '1988-06-12',
        age: 38,
        citizenId: 'CIT-9840-1234',
        aadhaarMasked: 'XXXX-XXXX-1234',
        aadhaarReferenceHash: hashData('AADHAAR_REF:567812341234'),
        gender: 'Male',
        category: 'OBC',
        maritalStatus: 'Married',
        annualIncome: 180000,
        occupation: 'Farmer',
        employmentStatus: 'Self-Employed',
        educationLevel: 'Secondary School (10th)',
        landOwnership: true,
        landAreaAcres: 2.4,
        residentialArea: 'Rural',
        state: 'Tamil Nadu',
        district: 'Coimbatore',
        pincode: '641001',
        isAadhaarVerified: true,
        isProfileVerified: true,
        isProfileComplete: true,
        incomeCertificate: {
          certificateNumber: 'TN-REV-INC-2026-89412',
          certifiedAnnualIncome: 180000,
          issuingAuthority: 'Tahsildar & Executive Magistrate, Coimbatore North Taluk',
          district: 'Coimbatore',
          taluk: 'Coimbatore North',
          issueDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
          expiryDate: new Date(Date.now() + 335 * 24 * 60 * 60 * 1000), // Valid for 335 days
          verificationStatus: 'VERIFIED',
          aadhaarLinked: true,
          authSource: 'REGISTRY_MATCH',
          digitalSignatureHash: '0x8f2d9c12b4e87a98d356c9a72e41fa8b54901cb3',
          remarks: 'Income verified under 1-year validity rule & linked to Aadhaar.',
        },
        landCertificate: {
          pattaNumber: 'TN-PATTA-849201',
          surveyNumber: '142/3A',
          district: 'Coimbatore',
          taluk: 'Coimbatore North',
          village: 'Saravanampatti',
          landAreaAcres: 2.4,
          landCategory: 'Marginal Farmer (< 2.5 Acres)',
          verificationStatus: 'VERIFIED',
          aadhaarLinked: true,
          authSource: 'REGISTRY_MATCH',
          digitalSignatureHash: '0x7a3e9b11cf402d84719a86b3e0c19284fa7b8921',
          remarks: 'Patta land holding verified & linked to Aadhaar.',
        },
      },
      {
        name: 'Priya Sakthivel (Student)',
        username: 'student_sakthi',
        email: 'priya.sakthi@student.edu',
        password: 'password123',
        mobileNumber: '9789123450',
        dob: '2004-03-20',
        age: 22,
        citizenId: 'CIT-9789-3450',
        aadhaarMasked: 'XXXX-XXXX-3450',
        aadhaarReferenceHash: hashData('AADHAAR_REF:567812343450'),
        gender: 'Female',
        category: 'SC',
        maritalStatus: 'Single',
        annualIncome: 120000,
        occupation: 'Student',
        employmentStatus: 'Student',
        educationLevel: 'Undergraduate (Bachelor)',
        landOwnership: false,
        landAreaAcres: 0,
        residentialArea: 'Urban',
        state: 'Tamil Nadu',
        district: 'Chennai',
        pincode: '600028',
        isAadhaarVerified: true,
        isProfileVerified: true,
        isProfileComplete: true,
        incomeCertificate: {
          certificateNumber: 'TN-REV-INC-2026-11029',
          certifiedAnnualIncome: 120000,
          issuingAuthority: 'Tahsildar & Executive Magistrate, Mylapore Taluk, Chennai',
          district: 'Chennai',
          taluk: 'Mylapore',
          issueDate: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000),
          expiryDate: new Date(Date.now() + 305 * 24 * 60 * 60 * 1000),
          verificationStatus: 'VERIFIED',
          aadhaarLinked: true,
          authSource: 'REGISTRY_MATCH',
          digitalSignatureHash: '0x3c99a814fe0018a93bc712954a70de489cb01174',
          remarks: 'Eligible for Post-Matric Scholarship.',
        },
        collegeIdCard: {
          idCardNumber: 'CLG-TN-2024-3450',
          institutionName: 'College of Engineering Guindy, Anna University',
          institutionCode: 'AU-CEG-01',
          rollNumber: '23CS3450',
          registerNumber: '2023103450',
          course: 'B.E. Computer Science & Engineering',
          degreeLevel: 'Undergraduate (Bachelor)',
          department: 'Computer Science & Engineering',
          admissionYear: 2023,
          academicYear: '2023-2027',
          validUptoYear: 2027,
          idCardStatus: 'ACTIVE',
          verificationStatus: 'VERIFIED',
          aadhaarLinked: true,
          authSource: 'REGISTRY_MATCH',
          digitalSignatureHash: '0x4b12d890fa12c4098e7765a31c9082de7140ab12',
          verifiedAt: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000),
          remarks: 'Active bonafide student ID verified & linked to Aadhaar.',
        },
        marksheetCertificate: {
          marksheetNumber: 'MS-TN-2025-3450',
          registerNumber: '2023103450',
          examinationBoardOrUniversity: 'Anna University, Chennai',
          examinationName: 'Semester End Examination',
          courseOrStandard: 'B.E. Computer Science & Engineering',
          passingYear: 2025,
          totalMaximumMarks: 1000,
          marksObtained: 885,
          percentage: 88.5,
          cgpa: 8.85,
          passingStatus: 'PASS',
          resultGrade: 'FIRST CLASS WITH DISTINCTION',
          verificationStatus: 'VERIFIED',
          aadhaarLinked: true,
          authSource: 'REGISTRY_MATCH',
          digitalSignatureHash: '0x9e71b230cd8912fa44109a38ce712904fa11bc34',
          verifiedAt: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000),
          remarks: 'Academic marksheet authenticated with NAD / University records.',
        },
      },
      {
        name: 'Kandasamy R (Expired Certificate)',
        username: 'kandasamy_elder',
        email: 'kandasamy.elder@yahoo.com',
        password: 'password123',
        mobileNumber: '9443198765',
        dob: '1956-08-10',
        age: 70,
        citizenId: 'CIT-9443-8765',
        aadhaarMasked: 'XXXX-XXXX-8765',
        aadhaarReferenceHash: hashData('AADHAAR_REF:567812348765'),
        gender: 'Male',
        category: 'General',
        maritalStatus: 'Married',
        annualIncome: 95000,
        occupation: 'Retired',
        employmentStatus: 'Retired',
        educationLevel: 'Primary School (1-5)',
        landOwnership: false,
        landAreaAcres: 0,
        residentialArea: 'Rural',
        state: 'Tamil Nadu',
        district: 'Salem',
        pincode: '636001',
        isAadhaarVerified: true,
        isProfileVerified: false,
        isProfileComplete: true,
        incomeCertificate: {
          certificateNumber: 'TN-REV-INC-2024-99881',
          certifiedAnnualIncome: 95000,
          issuingAuthority: 'Tahsildar Office, Salem Rural',
          district: 'Salem',
          taluk: 'Salem Rural',
          issueDate: new Date(Date.now() - 420 * 24 * 60 * 60 * 1000), // 420 days ago (Expired!)
          expiryDate: new Date(Date.now() - 55 * 24 * 60 * 60 * 1000), // Expired 55 days ago
          verificationStatus: 'EXPIRED',
          aadhaarLinked: true,
          authSource: 'REGISTRY_MATCH',
          digitalSignatureHash: '0x11ab8872cd993410ea821bb4901fc88492019ab3',
          remarks: 'OUTDATED CERTIFICATE. 1-year validity exceeded by 55 days. Renewal mandatory.',
        },
      },
      {
        name: 'Arun Kumar (Unverified Citizen)',
        username: 'arun_weaver',
        email: 'arun.weaver@gmail.com',
        password: 'password123',
        mobileNumber: '9655187654',
        dob: '1995-11-25',
        age: 31,
        citizenId: 'CIT-9655-7654',
        aadhaarMasked: 'XXXX-XXXX-7654',
        aadhaarReferenceHash: hashData('AADHAAR_REF:567812347654'),
        gender: 'Male',
        category: 'OBC',
        maritalStatus: 'Married',
        annualIncome: 220000,
        occupation: 'Artisan / Weaver',
        employmentStatus: 'Self-Employed',
        educationLevel: 'Secondary School (10th)',
        landOwnership: false,
        landAreaAcres: 0,
        residentialArea: 'Semi-Urban',
        state: 'Tamil Nadu',
        district: 'Kanchipuram',
        pincode: '631501',
        isAadhaarVerified: false,
        isProfileVerified: false,
        isProfileComplete: false,
        incomeCertificate: {
          certificateNumber: '',
          verificationStatus: 'NOT_UPLOADED',
        },
      },
    ];

    for (const demo of demoCitizens) {
      const exists = await User.findOne({ username: demo.username });
      if (!exists) {
        const u = new User(demo);
        await u.save();
        console.log(`[Auto-Seed] Sample citizen @${demo.username} created.`);
      } else {
        let modified = false;
        if (!exists.aadhaarReferenceHash || exists.aadhaarMasked !== demo.aadhaarMasked) {
          exists.aadhaarMasked = demo.aadhaarMasked;
          exists.aadhaarReferenceHash = demo.aadhaarReferenceHash;
          modified = true;
        }
        if (demo.incomeCertificate?.certificateNumber && !exists.incomeCertificate?.certificateNumber) {
          exists.incomeCertificate = demo.incomeCertificate;
          modified = true;
        } else if (demo.incomeCertificate?.aadhaarLinked && exists.incomeCertificate?.certificateNumber === demo.incomeCertificate.certificateNumber && !exists.incomeCertificate.aadhaarLinked) {
          exists.incomeCertificate.aadhaarLinked = true;
          exists.incomeCertificate.authSource = 'REGISTRY_MATCH';
          modified = true;
        }
        if (demo.landCertificate && !exists.landCertificate?.pattaNumber) {
          exists.landCertificate = demo.landCertificate;
          modified = true;
        } else if (demo.landCertificate?.aadhaarLinked && exists.landCertificate?.pattaNumber === demo.landCertificate.pattaNumber && !exists.landCertificate.aadhaarLinked) {
          exists.landCertificate.aadhaarLinked = true;
          exists.landCertificate.authSource = 'REGISTRY_MATCH';
          modified = true;
        }
        if (demo.collegeIdCard && !exists.collegeIdCard?.idCardNumber) {
          exists.collegeIdCard = demo.collegeIdCard;
          modified = true;
        }
        if (demo.marksheetCertificate && !exists.marksheetCertificate?.marksheetNumber) {
          exists.marksheetCertificate = demo.marksheetCertificate;
          modified = true;
        }
        if (demo.landOwnership !== undefined && exists.landOwnership !== demo.landOwnership && demo.landOwnership) {
          exists.landOwnership = demo.landOwnership;
          exists.landAreaAcres = demo.landAreaAcres;
          modified = true;
        }
        if (modified) {
          await exists.save();
          console.log(`[Auto-Seed] Updated sample citizen @${demo.username} with synced Aadhaar & certificates.`);
        }
      }
    }

    // 2B. Upsert official CertificateRegistry records for demo citizens so Aadhaar-authenticated verification passes
    const demoRegistryRecords = [
      {
        certificateNumber: 'TN-REV-INC-2026-89412',
        certType: 'INCOME_CERTIFICATE',
        aadhaarMasked: 'XXXX-XXXX-1234',
        aadhaarReferenceHash: hashData('AADHAAR_REF:567812341234'),
        holderName: 'Sakthivel Murugan (Farmer)',
        issuingAuthority: 'Tahsildar & Executive Magistrate, Coimbatore North Taluk',
        issueDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        expiryDate: new Date(Date.now() + 335 * 24 * 60 * 60 * 1000),
        status: 'VERIFIED',
        digitalSignatureHash: '0x8f2d9c12b4e87a98d356c9a72e41fa8b54901cb3',
        metadata: {
          certifiedAnnualIncome: 180000,
          district: 'Coimbatore',
          taluk: 'Coimbatore North',
        },
      },
      {
        certificateNumber: 'TN-PATTA-849201',
        certType: 'LAND_PATTA',
        aadhaarMasked: 'XXXX-XXXX-1234',
        aadhaarReferenceHash: hashData('AADHAAR_REF:567812341234'),
        holderName: 'Sakthivel Murugan (Farmer)',
        issuingAuthority: 'Revenue Department - Taluk Office, Coimbatore North',
        issueDate: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000),
        expiryDate: null,
        status: 'VERIFIED',
        digitalSignatureHash: '0x7a3e9b11cf402d84719a86b3e0c19284fa7b8921',
        metadata: {
          surveyNumber: '142/3A',
          district: 'Coimbatore',
          taluk: 'Coimbatore North',
          village: 'Saravanampatti',
          landAreaAcres: 2.4,
          landCategory: 'Marginal Farmer (< 2.5 Acres)',
        },
      },
      {
        certificateNumber: 'TN-REV-INC-2026-11029',
        certType: 'INCOME_CERTIFICATE',
        aadhaarMasked: 'XXXX-XXXX-3450',
        aadhaarReferenceHash: hashData('AADHAAR_REF:567812343450'),
        holderName: 'Priya Sakthivel (Student)',
        issuingAuthority: 'Tahsildar & Executive Magistrate, Mylapore Taluk, Chennai',
        issueDate: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000),
        expiryDate: new Date(Date.now() + 305 * 24 * 60 * 60 * 1000),
        status: 'VERIFIED',
        digitalSignatureHash: '0x3c99a814fe0018a93bc712954a70de489cb01174',
        metadata: {
          certifiedAnnualIncome: 120000,
          district: 'Chennai',
          taluk: 'Mylapore',
        },
      },
      {
        certificateNumber: 'CLG-TN-2024-3450',
        certType: 'COLLEGE_ID_CARD',
        aadhaarMasked: 'XXXX-XXXX-3450',
        aadhaarReferenceHash: hashData('AADHAAR_REF:567812343450'),
        holderName: 'Priya Sakthivel (Student)',
        issuingAuthority: 'Registrar, Anna University Chennai',
        issueDate: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000),
        expiryDate: null,
        status: 'VERIFIED',
        digitalSignatureHash: '0x4b12d890fa12c4098e7765a31c9082de7140ab12',
        metadata: {
          institutionName: 'College of Engineering Guindy, Anna University',
          institutionCode: 'AU-CEG-01',
          rollNumber: '23CS3450',
          registerNumber: '2023103450',
          course: 'B.E. Computer Science & Engineering',
          degreeLevel: 'Undergraduate (Bachelor)',
          admissionYear: 2023,
          academicYear: '2023-2027',
          validUptoYear: 2027,
          idCardStatus: 'ACTIVE',
        },
      },
      {
        certificateNumber: 'MS-TN-2025-3450',
        certType: 'MARKSHEET_CERTIFICATE',
        aadhaarMasked: 'XXXX-XXXX-3450',
        aadhaarReferenceHash: hashData('AADHAAR_REF:567812343450'),
        holderName: 'Priya Sakthivel (Student)',
        issuingAuthority: 'Controller of Examinations, Anna University Chennai',
        issueDate: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000),
        expiryDate: null,
        status: 'VERIFIED',
        digitalSignatureHash: '0x9e71b230cd8912fa44109a38ce712904fa11bc34',
        metadata: {
          registerNumber: '2023103450',
          examinationBoardOrUniversity: 'Anna University, Chennai',
          examinationName: 'Semester End Examination',
          courseOrStandard: 'B.E. Computer Science & Engineering',
          passingYear: 2025,
          totalMaximumMarks: 1000,
          marksObtained: 885,
          percentage: 88.5,
          cgpa: 8.85,
          passingStatus: 'PASS',
          resultGrade: 'FIRST CLASS WITH DISTINCTION',
        },
      },
      {
        certificateNumber: 'TN-REV-INC-2024-99881',
        certType: 'INCOME_CERTIFICATE',
        aadhaarMasked: 'XXXX-XXXX-8765',
        aadhaarReferenceHash: hashData('AADHAAR_REF:567812348765'),
        holderName: 'Kandasamy R (Expired Certificate)',
        issuingAuthority: 'Tahsildar Office, Salem Rural',
        issueDate: new Date(Date.now() - 420 * 24 * 60 * 60 * 1000),
        expiryDate: new Date(Date.now() - 55 * 24 * 60 * 60 * 1000),
        status: 'EXPIRED',
        digitalSignatureHash: '0x11ab8872cd993410ea821bb4901fc88492019ab3',
        metadata: {
          certifiedAnnualIncome: 95000,
          district: 'Salem',
          taluk: 'Salem Rural',
        },
      },
      {
        certificateNumber: 'TN-REV-INC-2026-76540',
        certType: 'INCOME_CERTIFICATE',
        aadhaarMasked: 'XXXX-XXXX-7654',
        aadhaarReferenceHash: hashData('AADHAAR_REF:567812347654'),
        holderName: 'Arun Kumar (Unverified Citizen)',
        issuingAuthority: 'Tahsildar & Executive Magistrate, Kanchipuram Taluk',
        issueDate: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000),
        expiryDate: new Date(Date.now() + 345 * 24 * 60 * 60 * 1000),
        status: 'VERIFIED',
        digitalSignatureHash: hashData('REG-INC-76540'),
        metadata: {
          certifiedAnnualIncome: 220000,
          district: 'Kanchipuram',
          taluk: 'Kanchipuram',
        },
      },
    ];

    for (const rec of demoRegistryRecords) {
      await CertificateRegistry.findOneAndUpdate(
        { certificateNumber: rec.certificateNumber },
        { $setOnInsert: rec },
        { upsert: true, new: true }
      );
    }

    // 3. Ensure sample applications in varied workflow stages exist
    const appCount = await Application.countDocuments();
    if (appCount === 0) {
      const pmKisan = await Scheme.findOne({ schemeCode: 'PM-KISAN' });
      const scholarship = await Scheme.findOne({ schemeCode: 'POST-MATRIC-SCHOLARSHIP' });
      const mudra = await Scheme.findOne({ schemeCode: 'PMMY-MUDRA' });
      const farmer = await User.findOne({ username: 'farmer_sakthi' });
      const student = await User.findOne({ username: 'student_sakthi' });

      if (pmKisan && farmer) {
        await Application.create({
          applicationNumber: 'APP-2026-001092',
          citizen: farmer._id,
          scheme: pmKisan._id,
          status: 'Under_Review',
          submissionNotes: 'Applied for PM-Kisan installment support with 2.4 acres agricultural landholding.',
          aiMatchScore: 98,
          uploadedDocuments: [
            { docType: 'INCOME_CERTIFICATE', documentName: 'TN-REV-INC-2026-89412.pdf', verified: true },
            { docType: 'LAND_PATTA', documentName: 'TN-PATTA-849201.pdf', verified: true },
          ],
        });
      }

      if (scholarship && student) {
        await Application.create({
          applicationNumber: 'APP-2026-003814',
          citizen: student._id,
          scheme: scholarship._id,
          status: 'Department_Verified',
          submissionNotes: 'Applied for undergraduate final year tuition reimbursement and books stipend.',
          aiMatchScore: 100,
          uploadedDocuments: [
            { docType: 'INCOME_CERTIFICATE', documentName: 'TN-REV-INC-2026-11029.pdf', verified: true },
            { docType: 'COLLEGE_BONAFIDE', documentName: 'College_ID_Card.pdf', verified: true },
          ],
        });
      }

      if (mudra && farmer) {
        await Application.create({
          applicationNumber: 'APP-2026-007721',
          citizen: farmer._id,
          scheme: mudra._id,
          status: 'Approved',
          submissionNotes: 'Mudra loan application for organic drip irrigation equipment.',
          aiMatchScore: 85,
          uploadedDocuments: [
            { docType: 'BUSINESS_PROPOSAL', documentName: 'Farm_Upgrade_Plan.pdf', verified: true },
            { docType: 'BANK_PASSBOOK', documentName: 'SBI_Passbook.pdf', verified: true },
          ],
          verifierRemarks: 'Approved by District Rural Development Agency after Patta verification.',
          verificationRecordHash: '0x5e8c7190fa2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d',
          blockchainTxHash: '0x99a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0',
        });
      }

      console.log('[Auto-Seed] ✅ Sample demonstration applications initialized in workflow pipeline.');
    }
  } catch (err) {
    console.warn('[Auto-Seed Warning]', err.message);
  }
};

module.exports = { seedAdminAndDemonstrationData };
