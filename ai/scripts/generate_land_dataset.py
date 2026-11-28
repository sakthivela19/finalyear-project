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

REFERENCE_DATE = datetime(2026, 8, 28)

DATASET_DIR = os.path.join(os.path.dirname(__file__), "..", "dataset")
CITIZEN_DATASET_PATH = os.path.join(DATASET_DIR, "simulated_citizen_dataset_1000.json")

with open(CITIZEN_DATASET_PATH, "r", encoding="utf-8") as f:
    citizens = json.load(f)

print(f"Loaded {len(citizens)} citizens for land records generation.")

STATES_TALUKS = {
    "Tamil Nadu": {
        "Coimbatore": {"taluks": ["Coimbatore North Taluk", "Coimbatore South Taluk", "Pollachi Taluk", "Sulur Taluk", "Mettupalayam Taluk"], "villages": ["Perur", "Kinathukadavu", "Thondamuthur", "Karamadai", "Madukkarai"]},
        "Chennai": {"taluks": ["Egmore Taluk", "Mylapore Taluk", "Guindy Taluk", "Tondiarpet Taluk"], "villages": ["Kotturpuram", "Adyar", "Mylapore", "Guindy"]},
        "Erode": {"taluks": ["Erode Taluk", "Perundurai Taluk", "Bhavani Taluk", "Gobichettipalayam Taluk"], "villages": ["Kavindapadi", "Modakkurichi", "Anthiyur", "Kodumudi"]},
        "Salem": {"taluks": ["Salem West Taluk", "Salem South Taluk", "Attur Taluk", "Omalur Taluk"], "villages": ["Mecheri", "Jalakandapuram", "Thalaivasal", "Valapady"]},
        "Madurai": {"taluks": ["Madurai North Taluk", "Melur Taluk", "Thirumangalam Taluk", "Vadipatti Taluk"], "villages": ["Alanganallur", "Usilampatti", "Sholavandan", "Kalligudi"]},
        "Tiruchirappalli": {"taluks": ["Tiruchirappalli East Taluk", "Srirangam Taluk", "Manapparai Taluk"], "villages": ["Thiruvaiyaru", "Budalur", "Ammapettai", "Pattukkottai"]},
        "Tirunelveli": {"taluks": ["Tirunelveli Taluk", "Palayamkottai Taluk", "Ambasamudram Taluk"], "villages": ["Cheranmahadevi", "Tenkasi", "Nanguneri", "Radhapuram"]}
    },
    "Karnataka": {
        "Bengaluru": {"taluks": ["Bengaluru East Taluk", "Bengaluru South Taluk", "Anekal Taluk"], "villages": ["Sarjapur", "Attibele", "Varthur", "Bidarahalli"]},
        "Mysuru": {"taluks": ["Mysuru Taluk", "Hunsur Taluk", "Nanjangud Taluk"], "villages": ["Biligere", "Tagadur", "Chunchanakatte", "Kattemalalavadi"]},
        "Mangaluru": {"taluks": ["Mangaluru Taluk", "Bantwal Taluk", "Puttur Taluk"], "villages": ["Ullal", "Gurupura", "Panambur", "Surathkal"]}
    },
    "Maharashtra": {
        "Pune": {"taluks": ["Haveli Taluka", "Baramati Taluka", "Shirur Taluka"], "villages": ["Wagholi", "Uruli Kanchan", "Manchar", "Bhigwan"]},
        "Nagpur": {"taluks": ["Katol Taluka", "Umred Taluka", "Saoner Taluka"], "villages": ["Bhiwapur", "Kuhi", "Kalmeshwar", "Narkhed"]},
        "Thane": {"taluks": ["Thane Taluka", "Kalyan Taluka", "Bhiwandi Taluka"], "villages": ["Padgha", "Dombivli", "Shahapur", "Murbad"]}
    },
    "Kerala": {
        "Thiruvananthapuram": {"taluks": ["Thiruvananthapuram Taluk", "Nedumangad Taluk"], "villages": ["Attingal", "Varkala", "Kattakada", "Kazhakkoottam"]},
        "Kochi": {"taluks": ["Kanayannur Taluk", "Aluva Taluk"], "villages": ["Edappally", "Angamaly", "Kalamassery", "Tripunithura"]}
    },
    "Andhra Pradesh": {
        "Visakhapatnam": {"taluks": ["Visakhapatnam Urban Mandal", "Anakapalle Mandal"], "villages": ["Gajuwaka", "Bheemunipatnam", "Pendurthi", "Pendurti"]},
        "Vijayawada": {"taluks": ["Vijayawada Rural Mandal", "Gannavaram Mandal"], "villages": ["Kankipadu", "Poranki", "Nunna", "Enikepadu"]}
    }
}

LAND_CATEGORIES = [
    "Wetland (Nanjai)",
    "Dryland (Punjai)",
    "Rainfed",
    "Special Agricultural Zone"
]

records = []

for index, citizen in enumerate(citizens, start=1):
    citizen_id = citizen["citizen_id"]
    full_name = citizen["name"]
    gender = citizen.get("gender", "Prefer not to say")
    aadhaar_masked = citizen["aadhaar_masked"]
    state = citizen.get("state", "Tamil Nadu")
    district = citizen.get("district", "Coimbatore")
    land_ownership = int(citizen.get("land_ownership", 0))
    declared_acres = float(citizen.get("land_area_acres", 0.0))

    state_dict = STATES_TALUKS.get(state, STATES_TALUKS["Tamil Nadu"])
    dist_info = state_dict.get(district, state_dict[list(state_dict.keys())[0]])
    taluk = random.choice(dist_info["taluks"])
    village = random.choice(dist_info["villages"])

    state_prefix = {
        "Tamil Nadu": "TN-REV-PATTA",
        "Karnataka": "KA-REV-RTC",
        "Maharashtra": "MH-REV-7-12",
        "Kerala": "KL-REV-ROR",
        "Andhra Pradesh": "AP-REV-ROR"
    }.get(state, "TN-REV-PATTA")

    patta_number = f"{state_prefix}-2026-{index:05d}"
    survey_number = f"{random.randint(10, 450)}/{random.randint(1, 8)}{random.choice(['A', 'B', 'C', ''])}"
    sub_division_number = f"{random.randint(1, 15)}"

    if declared_acres > 0:
        certified_acres = declared_acres
    else:
        tier = random.choices(["marginal", "small", "medium", "large"], weights=[0.40, 0.35, 0.20, 0.05])[0]
        if tier == "marginal":
            certified_acres = round(random.uniform(0.5, 2.45), 2)
        elif tier == "small":
            certified_acres = round(random.uniform(2.5, 4.95), 2)
        elif tier == "medium":
            certified_acres = round(random.uniform(5.0, 9.90), 2)
        else:
            certified_acres = round(random.uniform(10.0, 18.0), 2)

    if certified_acres > 10.0:
        farmer_category = "Large Landholder (> 10.0 Acres)"
    elif certified_acres >= 5.0:
        farmer_category = "Semi-Medium / Medium Farmer (5.0 - 10.0 Acres)"
    elif certified_acres >= 2.5:
        farmer_category = "Small Farmer (2.5 - 5.0 Acres)"
    else:
        farmer_category = "Marginal Farmer (< 2.5 Acres)"

    land_type = random.choice(LAND_CATEGORIES)
    soil_type = random.choice(["Black Cotton Soil", "Red Loamy Soil", "Alluvial Clay Soil", "Laterite Soil"])
    irrigation_source = random.choice(["Borewell / Open Well", "Canal Irrigation", "Drip Irrigation", "Rainfed / Monsoon"])

    survey_date = REFERENCE_DATE - timedelta(days=random.randint(60, 1200))
    survey_date_str = survey_date.strftime('%Y-%m-%d')

    raw_signature_payload = f"GOV_LAND_REVENUE_PATTA:{patta_number}:{survey_number}:{citizen_id}:{certified_acres}Acres:{district}:{taluk}:{village}"
    digital_signature_hash = "0x" + hashlib.sha256(raw_signature_payload.encode('utf-8')).hexdigest()

    records.append({
        "patta_number": patta_number,
        "citizen_id": citizen_id,
        "owner_name": full_name,
        "gender": gender,
        "aadhaar_masked": aadhaar_masked,
        "state": state,
        "district": district,
        "taluk": taluk,
        "revenue_village": village,
        "survey_number": survey_number,
        "sub_division_number": sub_division_number,
        "certified_land_area_acres": certified_acres,
        "farmer_category": farmer_category,
        "land_category": land_type,
        "soil_type": soil_type,
        "irrigation_source": irrigation_source,
        "ownership_type": "Ancestral Inherited Title" if random.random() < 0.65 else "Registered Purchase Deed",
        "encumbrance_status": "CLEAR / NO MORTGAGE" if random.random() < 0.92 else "PLEDGED TO PRIMARY AGRI BANK",
        "last_survey_date": survey_date_str,
        "issuing_authority": f"Tahsildar & Sub-Registrar of Land Records, {taluk}, {district}",
        "digital_signature_hash": digital_signature_hash,
        "blockchain_verification_network": "Ethereum Sepolia / Polygon Land Registry Ledger",
        "blockchain_proof_type": "ERC-1155 Digital Title Deed Proof",
        "is_valid_currently": 1,
        "verification_status": "VERIFIED"
    })

json_path = os.path.join(DATASET_DIR, "agricultural_land_patta_dataset_1000.json")
csv_path = os.path.join(DATASET_DIR, "agricultural_land_patta_dataset_1000.csv")

with open(json_path, "w", encoding="utf-8") as f:
    json.dump(records, f, indent=2, ensure_ascii=False)

pd.DataFrame(records).to_csv(csv_path, index=False, encoding="utf-8")
print(f"Generated {len(records)} land records matching citizens 1-to-1 -> {json_path}")
