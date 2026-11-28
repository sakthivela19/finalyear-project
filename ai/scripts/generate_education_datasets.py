import sys
import os
import json
import random
import hashlib
from datetime import datetime, timedelta
import pandas as pd
import numpy as np

if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass

# Seed for absolute reproducibility
random.seed(42)
np.random.seed(42)

DATASET_DIR = os.path.join(os.path.dirname(__file__), "..", "dataset")
CITIZEN_DATASET_PATH = os.path.join(DATASET_DIR, "simulated_citizen_dataset_1000.json")

if not os.path.exists(CITIZEN_DATASET_PATH):
    raise FileNotFoundError(f"Citizen ground truth dataset not found at: {CITIZEN_DATASET_PATH}")

with open(CITIZEN_DATASET_PATH, "r", encoding="utf-8") as f:
    citizens = json.load(f)

print(f"Loaded {len(citizens)} citizens from ground truth dataset.")

# Institution catalog by State and District
INSTITUTIONS_BY_REGION = {
    "Tamil Nadu": {
        "Coimbatore": [
            {"name": "PSG College of Technology, Coimbatore", "code": "PSG-CBE-01"},
            {"name": "Coimbatore Institute of Technology (CIT), Coimbatore", "code": "CIT-CBE-02"},
            {"name": "Government Arts College (Autonomous), Coimbatore", "code": "GAC-CBE-03"},
            {"name": "Sri Krishna College of Engineering and Technology, Coimbatore", "code": "SKCET-CBE-04"},
            {"name": "Kumaraguru College of Technology, Coimbatore", "code": "KCT-CBE-05"}
        ],
        "Chennai": [
            {"name": "Anna University, College of Engineering Guindy (CEG), Chennai", "code": "AU-CEG-01"},
            {"name": "Loyola College (Autonomous), Chennai", "code": "LOY-CHE-02"},
            {"name": "Madras Christian College (MCC), Chennai", "code": "MCC-CHE-03"},
            {"name": "Presidency College (Autonomous), Chennai", "code": "PRE-CHE-04"},
            {"name": "Madras Institute of Technology (MIT), Chromepet, Chennai", "code": "MIT-CHE-05"}
        ],
        "Madurai": [
            {"name": "Thiagarajar College of Engineering, Madurai", "code": "TCE-MDU-01"},
            {"name": "The American College, Madurai", "code": "AMC-MDU-02"},
            {"name": "Madurai Kamaraj University Constituent College, Madurai", "code": "MKU-MDU-03"},
            {"name": "Lady Doak College, Madurai", "code": "LDC-MDU-04"}
        ],
        "Salem": [
            {"name": "Government College of Engineering (GCE), Salem", "code": "GCE-SLM-01"},
            {"name": "Periyar University Department of Science, Salem", "code": "PU-SLM-02"},
            {"name": "Sona College of Technology, Salem", "code": "SCT-SLM-03"}
        ],
        "Tiruchirappalli": [
            {"name": "National Institute of Technology (NIT Trichy), Tiruchirappalli", "code": "NIT-TRY-01"},
            {"name": "St. Joseph's College (Autonomous), Tiruchirappalli", "code": "SJC-TRY-02"},
            {"name": "Bishop Heber College, Tiruchirappalli", "code": "BHC-TRY-03"},
            {"name": "Jamal Mohamed College, Tiruchirappalli", "code": "JMC-TRY-04"}
        ],
        "Tirunelveli": [
            {"name": "Government College of Engineering, Tirunelveli", "code": "GCE-TNV-01"},
            {"name": "St. Xavier's College (Autonomous), Palayamkottai", "code": "SXC-TNV-02"},
            {"name": "Manonmaniam Sundaranar University Campus, Tirunelveli", "code": "MSU-TNV-03"}
        ],
        "Erode": [
            {"name": "Kongu Engineering College, Perundurai, Erode", "code": "KEC-ERD-01"},
            {"name": "Erode Arts and Science College, Erode", "code": "EASC-ERD-02"},
            {"name": "Vellalar College for Women, Erode", "code": "VCW-ERD-03"}
        ]
    },
    "Karnataka": {
        "Bengaluru": [
            {"name": "BMS College of Engineering, Bengaluru", "code": "BMS-BLR-01"},
            {"name": "RV College of Engineering, Bengaluru", "code": "RVC-BLR-02"},
            {"name": "Bangalore University Central Campus, Bengaluru", "code": "BU-BLR-03"},
            {"name": "Christ University (Deemed), Bengaluru", "code": "CU-BLR-04"}
        ],
        "Mysuru": [
            {"name": "University of Mysore Manasagangotri Campus, Mysuru", "code": "UOM-MYS-01"},
            {"name": "The National Institute of Engineering (NIE), Mysuru", "code": "NIE-MYS-02"}
        ],
        "Mangaluru": [
            {"name": "National Institute of Technology Karnataka (NITK Surathkal)", "code": "NITK-SUR-01"},
            {"name": "St. Aloysius College (Autonomous), Mangaluru", "code": "SAC-MNG-02"}
        ]
    },
    "Maharashtra": {
        "Pune": [
            {"name": "COEP Technological University, Pune", "code": "COEP-PUN-01"},
            {"name": "Fergusson College (Autonomous), Pune", "code": "FC-PUN-02"},
            {"name": "Savitribai Phule Pune University, Pune", "code": "SPPU-PUN-03"}
        ],
        "Nagpur": [
            {"name": "Visvesvaraya National Institute of Technology (VNIT), Nagpur", "code": "VNIT-NAG-01"},
            {"name": "RTM Nagpur University Campus, Nagpur", "code": "RTMNU-NAG-02"}
        ],
        "Thane": [
            {"name": "University of Mumbai Sub-Centre, Thane", "code": "UOM-THN-01"},
            {"name": "VPM Maharshi Parshuram College, Thane", "code": "VPM-THN-02"}
        ]
    },
    "Kerala": {
        "Thiruvananthapuram": [
            {"name": "College of Engineering Trivandrum (CET), Thiruvananthapuram", "code": "CET-TVM-01"},
            {"name": "University College, Thiruvananthapuram", "code": "UCT-TVM-02"}
        ],
        "Kochi": [
            {"name": "Cochin University of Science and Technology (CUSAT), Kochi", "code": "CUSAT-COK-01"},
            {"name": "Sacred Heart College (Autonomous), Thevara, Kochi", "code": "SHC-COK-02"}
        ]
    },
    "Andhra Pradesh": {
        "Visakhapatnam": [
            {"name": "Andhra University College of Engineering (AUCE), Visakhapatnam", "code": "AUCE-VSK-01"},
            {"name": "GITAM Deemed University, Visakhapatnam", "code": "GIT-VSK-02"}
        ],
        "Vijayawada": [
            {"name": "Andhra Loyola College (Autonomous), Vijayawada", "code": "ALC-BZA-01"},
            {"name": "P.B. Siddhartha College of Arts & Science, Vijayawada", "code": "PBS-BZA-02"}
        ]
    }
}

COURSES_BY_LEVEL = {
    "Undergraduate (Bachelor)": [
        ("B.E. Computer Science & Engineering", "Department of Computer Science & Engineering", "UG-ENG-CS"),
        ("B.Tech Artificial Intelligence & Data Science", "Department of Artificial Intelligence", "UG-ENG-AI"),
        ("B.E. Electronics & Communication Engineering", "Department of Electronics Engineering", "UG-ENG-EC"),
        ("B.E. Mechanical Engineering", "Department of Mechanical Engineering", "UG-ENG-ME"),
        ("B.Sc Mathematics & Statistics", "Department of Mathematical Sciences", "UG-SCI-MA"),
        ("B.Sc Physics", "Department of Physical Sciences", "UG-SCI-PH"),
        ("B.Com Professional Accounting & Finance", "Department of Commerce", "UG-COM-AF"),
        ("B.A. English Literature & Public Policy", "Department of Humanities", "UG-ART-EN"),
        ("B.B.A. Business Administration & Analytics", "Department of Management Studies", "UG-MGT-BA")
    ],
    "Postgraduate (Master)": [
        ("M.E. Computer Science & Engineering", "Department of Computer Science & Engineering", "PG-ENG-CS"),
        ("M.Tech Cyber Security & Trust Systems", "Department of Information Security", "PG-ENG-CY"),
        ("M.Sc Data Science & Analytics", "Department of Mathematical Sciences", "PG-SCI-DS"),
        ("M.Com International Banking & Finance", "Department of Commerce", "PG-COM-IB"),
        ("M.B.A. Technology Management", "Department of Management Studies", "PG-MGT-TM")
    ],
    "Diploma / ITI": [
        ("Diploma in Mechanical Engineering", "Department of Mechanical Technology", "DIP-MEC-01"),
        ("Diploma in Electrical & Electronics Engineering", "Department of Electrical Technology", "DIP-EEE-02"),
        ("Diploma in Civil Engineering & Surveying", "Department of Civil Engineering", "DIP-CIV-03"),
        ("Diploma in Computer Engineering", "Department of Computer Applications", "DIP-CSE-04")
    ],
    "Higher Secondary (12th)": [
        ("Higher Secondary Certificate (HSC) - Bio-Maths Stream", "Department of Higher Secondary Education", "HSC-SCI-01"),
        ("Higher Secondary Certificate (HSC) - Computer Science Stream", "Department of Higher Secondary Education", "HSC-CSE-02"),
        ("Higher Secondary Certificate (HSC) - Commerce & Accountancy Stream", "Department of Higher Secondary Education", "HSC-COM-03")
    ]
}

BOARDS_BY_STATE = {
    "Tamil Nadu": {
        "school": "State Board of Higher Secondary Education, Directorate of Government Examinations (DGE) Tamil Nadu",
        "university": "Anna University & Directorate of Technical Education (DoTE) Tamil Nadu",
        "arts_sci": "University of Madras / Bharathiar University Examination Syndicate"
    },
    "Karnataka": {
        "school": "Karnataka School Examination and Assessment Board (KSEAB), Bengaluru",
        "university": "Visvesvaraya Technological University (VTU) Belagavi",
        "arts_sci": "Bangalore University Examinations Branch"
    },
    "Maharashtra": {
        "school": "Maharashtra State Board of Secondary and Higher Secondary Education (MSBSHSE), Pune",
        "university": "Directorate of Technical Education (DTE) Maharashtra & SPPU Pune",
        "arts_sci": "Savitribai Phule Pune University Board of Examinations"
    },
    "Kerala": {
        "school": "Board of Higher Secondary Examination (DHSE) Kerala, Thiruvananthapuram",
        "university": "APJ Abdul Kalam Technological University (KTU), Thiruvananthapuram",
        "arts_sci": "University of Kerala Controller of Examinations"
    },
    "Andhra Pradesh": {
        "school": "Board of Intermediate Education Andhra Pradesh (BIEAP), Vijayawada",
        "university": "Jawaharlal Nehru Technological University (JNTU) & Andhra University",
        "arts_sci": "Andhra University Examinations Wing, Visakhapatnam"
    }
}

college_id_records = []
marksheet_records = []

for idx, citizen in enumerate(citizens, start=1):
    citizen_id = citizen.get("citizen_id", f"CIT-2026-{idx:04d}-1000")
    name = citizen.get("name", "Student")
    aadhaar_masked = citizen.get("aadhaar_masked", "XXXX-XXXX-0000")
    gender = citizen.get("gender", "Male")
    dob = citizen.get("dob", "2004-06-15")
    age = citizen.get("age", 21)
    state = citizen.get("state", "Tamil Nadu")
    district = citizen.get("district", "Chennai")
    occupation = citizen.get("occupation", "Student")
    raw_edu = citizen.get("education_level", "Undergraduate (Bachelor)")

    # Resolve active degree level based on education_level or student age
    if raw_edu in COURSES_BY_LEVEL:
        degree_level = raw_edu
    elif age <= 18:
        degree_level = "Higher Secondary (12th)"
    elif age <= 21:
        degree_level = "Undergraduate (Bachelor)"
    elif age <= 25 and random.random() < 0.35:
        degree_level = "Postgraduate (Master)"
    elif random.random() < 0.25:
        degree_level = "Diploma / ITI"
    else:
        degree_level = "Undergraduate (Bachelor)"

    # Pick regional institution
    state_insts = INSTITUTIONS_BY_REGION.get(state, INSTITUTIONS_BY_REGION["Tamil Nadu"])
    dist_insts = state_insts.get(district, state_insts[list(state_insts.keys())[0]])
    inst_choice = random.choice(dist_insts)
    institution_name = inst_choice["name"]
    institution_code = inst_choice["code"]

    # Pick course
    course_list = COURSES_BY_LEVEL[degree_level]
    course_name, dept_name, course_code = random.choice(course_list)

    # Roll & Register Numbers
    # Format e.g.: 24BCS042 or 23BCS108
    suffix_no = int(aadhaar_masked[-4:]) % 180 + 1
    adm_year = 2026 - random.randint(1, 3)
    roll_number = f"{str(adm_year)[-2:]}{course_code.split('-')[-1]}{suffix_no:03d}"
    inst_code_prefix = institution_code.replace('-', '')[:6]
    register_number = f"{inst_code_prefix}{adm_year}{suffix_no:03d}"

    # College ID Card details
    college_id_card_number = f"CLG-{state[:2].upper()}-{adm_year}-{suffix_no:04d}"
    valid_upto_year = adm_year + (2 if "Diploma" in degree_level else 4 if "Bachelor" in degree_level or "B.E." in course_name else 2)
    
    # 92% active, 8% expired (to allow realistic test verification flows)
    is_id_expired = random.random() < 0.08
    id_card_status = "EXPIRED" if is_id_expired else "ACTIVE"
    id_valid_currently = 0 if is_id_expired else 1

    current_semester = f"Semester {min(8, (2026 - adm_year) * 2)}" if "Bachelor" in degree_level else f"Semester {min(4, (2026 - adm_year) * 2)}"

    # Cryptographic Hash for College ID (Keccak-style SHA-256 representation)
    id_payload = f"GOV_COLLEGE_ID:{college_id_card_number}:{citizen_id}:{roll_number}:{institution_code}:{adm_year}:{valid_upto_year}:{id_card_status}"
    id_digital_signature_hash = "0x" + hashlib.sha256(id_payload.encode('utf-8')).hexdigest()

    college_id_record = {
        "record_id": f"REC-CLG-{idx:04d}",
        "citizen_id": citizen_id,
        "college_id_card_number": college_id_card_number,
        "student_name": name,
        "aadhaar_masked": aadhaar_masked,
        "dob": dob,
        "age": age,
        "gender": gender,
        "state": state,
        "district": district,
        "institution_name": institution_name,
        "institution_code": institution_code,
        "degree_level": degree_level,
        "course_degree": course_name,
        "department": dept_name,
        "roll_number": roll_number,
        "register_number": register_number,
        "admission_year": adm_year,
        "academic_year": f"{adm_year}-{adm_year + 1}",
        "current_semester": current_semester,
        "valid_upto_year": valid_upto_year,
        "id_card_status": id_card_status,
        "is_valid_currently": id_valid_currently,
        "verification_status": "EXPIRED" if is_id_expired else "VERIFIED",
        "issuing_authority": f"Office of the Principal & Academic Registrar, {institution_name}",
        "digital_signature_hash": id_digital_signature_hash,
        "blockchain_network": "Sepolia / Polygon Central Education Ledger",
        "smart_contract_standard": "ERC-4337 Soulbound Student Credential",
        "qr_verification_code": f"https://nad.digilocker.gov.in/verify/id/{college_id_card_number}"
    }
    college_id_records.append(college_id_record)

    # -------------------------------------------------------------
    # Marksheet Certificate details
    # -------------------------------------------------------------
    state_boards = BOARDS_BY_STATE.get(state, BOARDS_BY_STATE["Tamil Nadu"])
    if "Higher Secondary" in degree_level:
        exam_board = state_boards["school"]
        exam_name = "Higher Secondary Certificate (HSC) Class 12 Public Examination"
        total_max_marks = 600
        pass_cutoff = 210 # 35%
    elif "Diploma" in degree_level:
        exam_board = f"State Board of Technical Education and Training, {state}"
        exam_name = "State Diploma Board Examination in Engineering & Technology"
        total_max_marks = 700
        pass_cutoff = 280 # 40%
    else:
        exam_board = state_boards["university"] if "B.E." in course_name or "B.Tech" in course_name or "M.E." in course_name else state_boards["arts_sci"]
        exam_name = f"University Semester Degree Examination - {course_name}"
        total_max_marks = 1000
        pass_cutoff = 400 # 40%

    passing_year = 2025 if adm_year < 2025 else 2026
    marksheet_number = f"MS-{state[:2].upper()}-{passing_year}-{suffix_no:04d}"

    # 93% pass, 7% fail (to verify restriction on failed applicants)
    is_failed = random.random() < 0.07
    if is_failed:
        marks_obtained = random.randint(int(pass_cutoff * 0.6), pass_cutoff - 5)
        passing_status = "FAIL"
        result_grade = "FAILED / REAPPEAR"
        marksheet_valid = 0
        ms_verification_status = "REJECTED"
    else:
        # Realistic scoring distribution
        score_bracket = random.random()
        if score_bracket < 0.25: # Distinction (>75%)
            marks_obtained = int(total_max_marks * random.uniform(0.76, 0.96))
            result_grade = "FIRST CLASS WITH DISTINCTION"
        elif score_bracket < 0.75: # First Class (60-75%)
            marks_obtained = int(total_max_marks * random.uniform(0.61, 0.749))
            result_grade = "FIRST CLASS"
        else: # Second Class (50-60%)
            marks_obtained = int(total_max_marks * random.uniform(0.50, 0.60))
            result_grade = "SECOND CLASS"
        passing_status = "PASS"
        marksheet_valid = 1
        ms_verification_status = "VERIFIED"

    percentage = round((marks_obtained / total_max_marks) * 100, 2)
    cgpa = round(min(10.0, (percentage / 9.5)), 2)

    # Marksheet Digital Hash
    ms_payload = f"GOV_MARKSHEET:{marksheet_number}:{citizen_id}:{register_number}:{exam_board}:{total_max_marks}:{marks_obtained}:{passing_status}"
    ms_digital_signature_hash = "0x" + hashlib.sha256(ms_payload.encode('utf-8')).hexdigest()

    marksheet_record = {
        "record_id": f"REC-MS-{idx:04d}",
        "citizen_id": citizen_id,
        "marksheet_number": marksheet_number,
        "student_name": name,
        "aadhaar_masked": aadhaar_masked,
        "dob": dob,
        "age": age,
        "gender": gender,
        "state": state,
        "district": district,
        "institution_name": institution_name,
        "register_number": register_number,
        "course_or_standard": course_name,
        "degree_level": degree_level,
        "examination_board_or_university": exam_board,
        "examination_name": exam_name,
        "examination_month_year": f"April {passing_year}",
        "passing_year": passing_year,
        "total_maximum_marks": total_max_marks,
        "marks_obtained": marks_obtained,
        "percentage": percentage,
        "cgpa": cgpa,
        "passing_status": passing_status,
        "result_grade": result_grade,
        "is_valid_currently": marksheet_valid,
        "verification_status": ms_verification_status,
        "issuing_authority": f"Controller of Examinations, {exam_board}",
        "digital_signature_hash": ms_digital_signature_hash,
        "blockchain_network": "DigiLocker / National Academic Depository (NAD) On-Chain",
        "qr_verification_code": f"https://nad.digilocker.gov.in/verify/marksheet/{marksheet_number}"
    }
    marksheet_records.append(marksheet_record)

# Save College ID dataset (CSV and JSON)
college_id_json_path = os.path.join(DATASET_DIR, "student_college_id_dataset_1000.json")
college_id_csv_path = os.path.join(DATASET_DIR, "student_college_id_dataset_1000.csv")

with open(college_id_json_path, "w", encoding="utf-8") as f:
    json.dump(college_id_records, f, indent=2, ensure_ascii=False)

pd.DataFrame(college_id_records).to_csv(college_id_csv_path, index=False, encoding="utf-8")
print(f"Successfully generated College ID dataset: {len(college_id_records)} records -> {college_id_json_path}")

# Save Marksheet dataset (CSV and JSON)
marksheet_json_path = os.path.join(DATASET_DIR, "student_marksheet_dataset_1000.json")
marksheet_csv_path = os.path.join(DATASET_DIR, "student_marksheet_dataset_1000.csv")

with open(marksheet_json_path, "w", encoding="utf-8") as f:
    json.dump(marksheet_records, f, indent=2, ensure_ascii=False)

pd.DataFrame(marksheet_records).to_csv(marksheet_csv_path, index=False, encoding="utf-8")
print(f"Successfully generated Marksheet dataset: {len(marksheet_records)} records -> {marksheet_json_path}")
