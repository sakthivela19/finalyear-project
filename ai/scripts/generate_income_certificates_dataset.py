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

# Seed for reproducibility
random.seed(42)
np.random.seed(42)

# Reference current date as evaluation anchor (2026-08-28)
REFERENCE_DATE = datetime(2026, 8, 28)

DATASET_DIR = os.path.join(os.path.dirname(__file__), "..", "dataset")
CITIZEN_DATASET_PATH = os.path.join(DATASET_DIR, "simulated_citizen_dataset_1000.json")

with open(CITIZEN_DATASET_PATH, "r", encoding="utf-8") as f:
    citizens = json.load(f)

print(f"Loaded {len(citizens)} citizens for income certificates generation.")

STATES_TALUKS = {
    "Tamil Nadu": {
        "Coimbatore": ["Coimbatore North Taluk", "Coimbatore South Taluk", "Pollachi Taluk", "Sulur Taluk", "Mettupalayam Taluk"],
        "Chennai": ["Egmore Taluk", "Mylapore Taluk", "Guindy Taluk", "Tondiarpet Taluk", "Velachery Taluk"],
        "Madurai": ["Madurai North Taluk", "Madurai South Taluk", "Melur Taluk", "Thirumangalam Taluk", "Vadipatti Taluk"],
        "Salem": ["Salem West Taluk", "Salem South Taluk", "Attur Taluk", "Omalur Taluk", "Mettur Taluk"],
        "Tiruchirappalli": ["Tiruchirappalli East Taluk", "Tiruchirappalli West Taluk", "Srirangam Taluk", "Manapparai Taluk", "Lalgudi Taluk"],
        "Tirunelveli": ["Tirunelveli Taluk", "Palayamkottai Taluk", "Ambasamudram Taluk", "Nanguneri Taluk"],
        "Erode": ["Erode Taluk", "Perundurai Taluk", "Bhavani Taluk", "Gobichettipalayam Taluk"]
    },
    "Karnataka": {
        "Bengaluru": ["Bengaluru North Taluk", "Bengaluru South Taluk", "Bengaluru East Taluk", "Anekal Taluk", "Yelahanka Taluk"],
        "Mysuru": ["Mysuru Taluk", "Hunsur Taluk", "Nanjangud Taluk", "T. Narasipura Taluk"],
        "Mangaluru": ["Mangaluru Taluk", "Bantwal Taluk", "Puttur Taluk", "Belthangady Taluk"]
    },
    "Maharashtra": {
        "Pune": ["Pune City Taluka", "Haveli Taluka", "Baramati Taluka", "Shirur Taluka", "Maval Taluka"],
        "Nagpur": ["Nagpur Urban Taluka", "Nagpur Rural Taluka", "Katol Taluka", "Umred Taluka"],
        "Thane": ["Thane Taluka", "Kalyan Taluka", "Bhiwandi Taluka", "Ulhasnagar Taluka"]
    },
    "Kerala": {
        "Thiruvananthapuram": ["Thiruvananthapuram Taluk", "Neyyattinkara Taluk", "Nedumangad Taluk", "Chirayinkeezhu Taluk"],
        "Kochi": ["Kanayannur Taluk", "Kochi Taluk", "Aluva Taluk", "Paravur Taluk"]
    },
    "Andhra Pradesh": {
        "Visakhapatnam": ["Visakhapatnam Urban Mandal", "Visakhapatnam Rural Mandal", "Anakapalle Mandal", "Bheemunipatnam Mandal"],
        "Vijayawada": ["Vijayawada Urban Mandal", "Vijayawada Rural Mandal", "Gannavaram Mandal", "Nuzvid Mandal"]
    }
}

STATE_PREFIXES = {
    "Tamil Nadu": "TN-REV-INC",
    "Karnataka": "KA-REV-INC",
    "Maharashtra": "MH-REV-INC",
    "Kerala": "KL-REV-INC",
    "Andhra Pradesh": "AP-REV-INC"
}

records = []

for index, citizen in enumerate(citizens, start=1):
    citizen_id = citizen["citizen_id"]
    full_name = citizen["name"]
    gender = citizen.get("gender", "Prefer not to say")
    aadhaar_masked = citizen["aadhaar_masked"]
    state = citizen.get("state", "Tamil Nadu")
    district = citizen.get("district", "Chennai")
    annual_income = int(citizen.get("annual_income", 180000))

    # Resolve taluk
    state_dict = STATES_TALUKS.get(state, STATES_TALUKS["Tamil Nadu"])
    dist_taluks = state_dict.get(district, state_dict[list(state_dict.keys())[0]])
    taluk = random.choice(dist_taluks)
    issuing_authority = f"Tahsildar & Executive Magistrate, {taluk} Office, {district} District, {state}"

    # 1-Year Validity Lifecycle:
    # 70% valid (< 365 days ago), 30% expired (> 365 days ago)
    is_issued_recently = random.random() < 0.70
    if is_issued_recently:
        days_ago = random.randint(5, 330)
    else:
        days_ago = random.randint(370, 700)

    issue_date = REFERENCE_DATE - timedelta(days=days_ago)
    expiry_date = issue_date + timedelta(days=365)

    is_valid_currently = bool(expiry_date >= REFERENCE_DATE)
    days_remaining = (expiry_date - REFERENCE_DATE).days if is_valid_currently else 0
    days_expired = (REFERENCE_DATE - expiry_date).days if not is_valid_currently else 0

    status = "VERIFIED" if is_valid_currently else "EXPIRED"
    remarks = (
        f"Valid Revenue Income Certificate. Certified annual family income: ₹{annual_income:,}. Valid for {days_remaining} more days."
        if is_valid_currently
        else f"OUTDATED / EXPIRED CERTIFICATE. Issued on {issue_date.strftime('%d-%b-%Y')} and expired on {expiry_date.strftime('%d-%b-%Y')} ({days_expired} days ago). 1-year validity exceeded. Renewal required."
    )

    prefix = STATE_PREFIXES.get(state, "TN-REV-INC")
    cert_year = issue_date.year
    cert_seq = f"{index:05d}"
    cert_number = f"{prefix}-{cert_year}-{cert_seq}"

    raw_signature_payload = f"GOV_REVENUE_DEPT_DIGITAL_SIG:{cert_number}:{citizen_id}:{annual_income}:{issue_date.strftime('%Y-%m-%d')}:{expiry_date.strftime('%Y-%m-%d')}:{taluk}:{state}"
    digital_signature_hash = "0x" + hashlib.sha256(raw_signature_payload.encode('utf-8')).hexdigest()

    qr_payload = json.dumps({
        "certNo": cert_number,
        "name": full_name,
        "income": annual_income,
        "issued": issue_date.strftime('%Y-%m-%d'),
        "validUpto": expiry_date.strftime('%Y-%m-%d'),
        "valid": is_valid_currently,
        "authority": issuing_authority,
        "sig": digital_signature_hash[:20]
    }, separators=(',', ':'))

    records.append({
        "certificate_number": cert_number,
        "citizen_id": citizen_id,
        "citizen_name": full_name,
        "gender": gender,
        "aadhaar_masked": aadhaar_masked,
        "certified_annual_income": annual_income,
        "state": state,
        "district": district,
        "taluk": taluk,
        "issuing_authority": issuing_authority,
        "issue_date": issue_date.strftime('%Y-%m-%d'),
        "expiry_date": expiry_date.strftime('%Y-%m-%d'),
        "validity_period_years": 1,
        "days_since_issue": days_ago,
        "days_remaining": days_remaining,
        "days_expired": days_expired,
        "is_valid_currently": 1 if is_valid_currently else 0,
        "verification_status": status,
        "digital_signature_hash": digital_signature_hash,
        "qr_verification_payload": qr_payload,
        "blockchain_verification_network": "Ethereum Sepolia / Polygon PoS",
        "blockchain_proof_type": "ERC-721 Statutory Attestation",
        "evaluation_remarks": remarks
    })

json_path = os.path.join(DATASET_DIR, "income_certificates_dataset_1000.json")
csv_path = os.path.join(DATASET_DIR, "income_certificates_dataset_1000.csv")

with open(json_path, "w", encoding="utf-8") as f:
    json.dump(records, f, indent=2, ensure_ascii=False)

pd.DataFrame(records).to_csv(csv_path, index=False, encoding="utf-8")
print(f"Generated {len(records)} income certificate records matching citizens 1-to-1 -> {json_path}")
