import sys
import os
import json
import random
import hashlib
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

FIRST_NAMES_MALE = [
    "Sakthivel", "Aarav", "Karthik", "Ramesh", "Suresh", "Vijay", "Rajesh", "Murugan",
    "Praveen", "Senthil", "Anand", "Dinesh", "Manoj", "Arun", "Vignesh", "Ganesh",
    "Pradeep", "Sanjay", "Ravi", "Muthu", "Sundar", "Ashok", "Kishore", "Gopal"
]

FIRST_NAMES_FEMALE = [
    "Priya", "Kavitha", "Ananya", "Lakshmi", "Deepa", "Meena", "Divya", "Soundarya",
    "Pavithra", "Gayathri", "Revathi", "Sangeetha", "Nandhini", "Shanthi", "Radha",
    "Bhavani", "Suganya", "Keerthi", "Swathi", "Archana", "Geetha", "Karpagam"
]

LAST_NAMES = [
    "Murugan", "Kumar", "Rajan", "Sharma", "Verma", "Patel", "Reddy", "Nair",
    "Iyer", "Gounder", "Thevar", "Naidu", "Pillai", "Chettiar", "Singh", "Yadav",
    "Mani", "Velu", "Selvam", "Sundaram", "Swamy", "Krishnan", "Moorthy", "Das"
]

OCCUPATIONS = [
    "Farmer",
    "Student",
    "Daily Wage Worker",
    "Small Business / Entrepreneur",
    "Salaried Employee",
    "Self-Employed",
    "Artisan / Weaver",
    "Unemployed",
    "Homemaker",
    "Retired",
]

CATEGORIES = ["General", "OBC", "SC", "ST", "EWS", "Minority"]
EDUCATION_LEVELS = [
    "No Formal Education",
    "Primary School (1-5)",
    "Middle School (6-8)",
    "Secondary School (10th)",
    "Higher Secondary (12th)",
    "Diploma / ITI",
    "Undergraduate (Bachelor)",
    "Postgraduate (Master)",
]

STATES_DISTRICTS = {
    "Tamil Nadu": ["Coimbatore", "Chennai", "Madurai", "Tiruchirappalli", "Salem", "Tirunelveli", "Erode", "Thanjavur", "Dindigul", "Vellore"],
    "Karnataka": ["Bengaluru", "Mysuru", "Hubballi", "Belagavi", "Mangaluru", "Dharwad"],
    "Maharashtra": ["Pune", "Nagpur", "Nashik", "Aurangabad", "Solapur", "Thane"],
    "Kerala": ["Thiruvananthapuram", "Kochi", "Kozhikode", "Thrissur", "Palakkad"],
    "Andhra Pradesh": ["Visakhapatnam", "Vijayawada", "Guntur", "Tirupati", "Nellore"]
}

RTO_CODES = {
    "Tamil Nadu": ["TN-38", "TN-37", "TN-01", "TN-58", "TN-45", "TN-27", "TN-72"],
    "Karnataka": ["KA-01", "KA-05", "KA-09", "KA-25", "KA-19"],
    "Maharashtra": ["MH-12", "MH-31", "MH-15", "MH-20"],
    "Kerala": ["KL-01", "KL-07", "KL-11", "KL-08"],
    "Andhra Pradesh": ["AP-31", "AP-16", "AP-07", "AP-26"]
}

ALL_SCHEME_CODES = [
    "PM-KISAN",
    "PMMY-MUDRA",
    "POST-MATRIC-SCHOLARSHIP",
    "PM-AB-PMJAY",
    "STANDUP-INDIA-WOMEN",
    "PMAY-GRAMIN",
    "PM-SVANIDHI",
    "PM-DIVYANG-PENSION",
    "PMKVY-SKILL",
    "TN-MOOVALUR-PUDHUMAI",
    "PM-KUSUM-SOLAR",
    "NAPS-APPRENTICE",
    "PM-MATRU-VANDANA",
    "TN-KALAIGNAR-MAGALIR-URIMAI",
    "ATAL-PENSION-YOJANA",
    "PM-VISHWAKARMA",
    "PM-E-DRIVE",
    "NATIONAL-OVERSEAS-SCHOLARSHIP",
    "PMFBY-CROP-INSURANCE",
    "KCC-FARM-CREDIT",
    "SOIL-HEALTH-CARD",
    "PMMSY-FISHERIES",
    "PRAGATI-SCHOLARSHIP-GIRLS",
    "SAKSHAM-SCHOLARSHIP-PWD",
    "CENTRAL-SECTOR-SCHOLARSHIP",
    "BEGUM-HAZRAT-MAHAL",
    "PM-USHA-HIGHER-ED",
    "SUKANYA-SAMRIDDHI",
    "PM-UJJWALA-2",
    "MAHILA-SAMMAN-SAVINGS",
    "MISSION-VATSALYA",
    "PM-JANAUSHADHI",
    "NIKSHAY-POSHAN-YOJANA",
    "MISSION-INDRA-DHANUSH",
    "PMEGP-SUBSIDY-LOAN",
    "CREDIT-GUARANTEE-CGTMSE",
    "STARTUP-INDIA-SEED-FUND",
    "PMAY-URBAN-2",
    "IGNOAPS-ELDERLY-PENSION",
    "IGNWPS-WIDOW-PENSION",
    "PM-SURAJ-PORTAL",
    "JAL-JEEVAN-MISSION",
    "MGNREGA-JOB-GUARANTEE",
    "E-SHRAM-WELFARE",
    "PM-SYM-PENSION",
    "PMSBY-ACCIDENT-INSURANCE",
    "PMJJBY-LIFE-INSURANCE",
    "TN-CHIEF-MINISTER-HEALTH",
    "PM-KRISHI-SINCHAYEE",
    "SUB-MISSION-AGRI-MECHANIZATION",
]

def generate_citizen_record(index):
    # Gender distribution: 52% Male, 46% Female, 2% Transgender
    gender_choice = random.random()
    if gender_choice < 0.52:
        gender = "Male"
        first_name = random.choice(FIRST_NAMES_MALE)
    elif gender_choice < 0.98:
        gender = "Female"
        first_name = random.choice(FIRST_NAMES_FEMALE)
    else:
        gender = "Transgender"
        first_name = random.choice(FIRST_NAMES_FEMALE)

    last_name = random.choice(LAST_NAMES)
    full_name = f"{first_name} {last_name}"

    # Age: between 18 and 72
    age = int(np.random.normal(loc=35, scale=14))
    age = max(18, min(75, age))

    # Calculate simulated DOB
    birth_year = 2026 - age
    birth_month = random.randint(1, 12)
    birth_day = random.randint(1, 28)
    dob = f"{birth_year:04d}-{birth_month:02d}-{birth_day:02d}"

    # Occupation conditional on age
    if age < 24 and random.random() < 0.65:
        occupation = "Student"
    elif age > 60 and random.random() < 0.50:
        occupation = "Retired"
    else:
        occupation = random.choice(OCCUPATIONS)

    # State & District
    state = random.choices(
        list(STATES_DISTRICTS.keys()),
        weights=[0.60, 0.15, 0.10, 0.08, 0.07]
    )[0]
    district = random.choice(STATES_DISTRICTS[state])

    # Social Category
    category = random.choices(
        CATEGORIES,
        weights=[0.20, 0.45, 0.18, 0.07, 0.05, 0.05]
    )[0]

    # Education Level
    if occupation == "Student":
        education_level = random.choice(["Higher Secondary (12th)", "Undergraduate (Bachelor)", "Diploma / ITI", "Postgraduate (Master)"])
    elif occupation in ["Daily Wage Worker", "Farmer"]:
        education_level = random.choice(["No Formal Education", "Primary School (1-5)", "Middle School (6-8)", "Secondary School (10th)"])
    elif occupation in ["Small Business / Entrepreneur", "Self-Employed"]:
        education_level = random.choice(["Secondary School (10th)", "Higher Secondary (12th)", "Diploma / ITI", "Undergraduate (Bachelor)"])
    else:
        education_level = random.choice(EDUCATION_LEVELS)

    # Annual Income (in INR)
    if occupation == "Student":
        annual_income = random.randint(30000, 180000)
    elif occupation == "Daily Wage Worker":
        annual_income = random.randint(45000, 150000)
    elif occupation == "Farmer":
        annual_income = random.randint(60000, 320000)
    elif occupation in ["Small Business / Entrepreneur", "Self-Employed"]:
        annual_income = random.randint(120000, 750000)
    elif occupation == "Salaried Employee":
        annual_income = random.randint(240000, 950000)
    elif occupation == "Artisan / Weaver":
        annual_income = random.randint(50000, 220000)
    elif occupation == "Unemployed":
        annual_income = random.randint(20000, 100000)
    else:
        annual_income = random.randint(80000, 300000)

    # Land ownership & acreage
    if occupation == "Farmer":
        land_ownership = True
        land_area_acres = round(random.uniform(0.5, 9.5), 2)
        residential_area = "Rural"
    elif random.random() < 0.25:
        land_ownership = True
        land_area_acres = round(random.uniform(0.2, 3.0), 2)
        residential_area = random.choice(["Rural", "Semi-Urban"])
    else:
        land_ownership = False
        land_area_acres = 0.0
        residential_area = random.choices(["Rural", "Urban", "Semi-Urban"], weights=[0.40, 0.40, 0.20])[0]

    # Disability
    disability_status = random.random() < 0.06
    disability_percentage = random.randint(40, 90) if disability_status else 0

    # RTO / Vehicle Details
    if annual_income < 100000:
        rto_vehicle_type = "None"
        rto_reg = "N/A"
    elif annual_income < 300000:
        rto_vehicle_type = random.choice(["None", "Two-Wheeler"])
        rto_reg = f"{random.choice(RTO_CODES[state])}-{random.choice(['AA','AB','AC','BK','CZ'])}-{random.randint(1000,9999)}" if rto_vehicle_type != "None" else "N/A"
    elif occupation == "Farmer" and land_area_acres >= 2.0 and random.random() < 0.40:
        rto_vehicle_type = "Commercial / Tractor"
        rto_reg = f"{random.choice(RTO_CODES[state])}-TR-{random.randint(1000,9999)}"
    elif annual_income > 450000:
        rto_vehicle_type = random.choice(["Two-Wheeler", "Four-Wheeler"])
        rto_reg = f"{random.choice(RTO_CODES[state])}-{random.choice(['MA','MB','CZ','DL'])}-{random.randint(1000,9999)}"
    else:
        rto_vehicle_type = random.choice(["None", "Two-Wheeler"])
        rto_reg = f"{random.choice(RTO_CODES[state])}-{random.choice(['AA','AB','AC'])}-{random.randint(1000,9999)}" if rto_vehicle_type != "None" else "N/A"

    # Aadhaar simulation (Privacy Preserving)
    raw_aadhaar_seed = f"99{index:04d}{random.randint(100000,999999)}"
    aadhaar_masked = f"XXXX-XXXX-{raw_aadhaar_seed[-4:]}"
    aadhaar_hash = "0x" + hashlib.sha256(raw_aadhaar_seed.encode('utf-8')).hexdigest()
    citizen_id = f"CIT-2026-{index:04d}-{raw_aadhaar_seed[-4:]}"

    # Multi-label ground truth schemes evaluation
    eligible_schemes = []

    # 1. PM-KISAN (Small & marginal farmers holding 0.1 to 5.0 acres)
    if land_ownership and occupation == "Farmer" and annual_income <= 600000 and 0.1 <= land_area_acres <= 5.0:
        eligible_schemes.append("PM-KISAN")

    # 2. PMMY-MUDRA
    if occupation in ["Small Business / Entrepreneur", "Self-Employed", "Artisan / Weaver"] and annual_income <= 1000000 and 18 <= age <= 65:
        eligible_schemes.append("PMMY-MUDRA")

    # 3. POST-MATRIC-SCHOLARSHIP
    if occupation == "Student" and annual_income <= 250000 and category in ["SC", "ST", "OBC", "EWS", "Minority"] and age <= 32:
        eligible_schemes.append("POST-MATRIC-SCHOLARSHIP")

    # 4. PM-AB-PMJAY (Ayushman Bharat)
    if annual_income <= 300000 and (category in ["SC", "ST", "OBC", "EWS", "Minority"] or occupation in ["Daily Wage Worker", "Farmer", "Artisan / Weaver", "Unemployed"]):
        eligible_schemes.append("PM-AB-PMJAY")

    # 5. STANDUP-INDIA-WOMEN
    if (gender == "Female" or category in ["SC", "ST"]) and occupation in ["Small Business / Entrepreneur", "Self-Employed"] and 18 <= age <= 65:
        eligible_schemes.append("STANDUP-INDIA-WOMEN")

    # 6. PMAY-GRAMIN
    if residential_area in ["Rural", "Semi-Urban"] and annual_income <= 250000 and 21 <= age <= 70:
        eligible_schemes.append("PMAY-GRAMIN")

    # 7. PM-SVANIDHI
    if occupation in ["Daily Wage Worker", "Artisan / Weaver", "Self-Employed", "Small Business / Entrepreneur"] and annual_income <= 200000 and 18 <= age <= 60:
        eligible_schemes.append("PM-SVANIDHI")

    # 8. PM-DIVYANG-PENSION
    if disability_status and disability_percentage >= 40 and annual_income <= 300000:
        eligible_schemes.append("PM-DIVYANG-PENSION")

    # 9. PMKVY-SKILL
    if occupation in ["Unemployed", "Student", "Daily Wage Worker"] and 15 <= age <= 45 and education_level in ["Secondary School (10th)", "Higher Secondary (12th)", "Diploma / ITI", "Middle School (6-8)"]:
        eligible_schemes.append("PMKVY-SKILL")

    # 10. TN-MOOVALUR-PUDHUMAI
    if state == "Tamil Nadu" and gender == "Female" and occupation == "Student" and 17 <= age <= 28:
        eligible_schemes.append("TN-MOOVALUR-PUDHUMAI")

    # 11. PM-KUSUM-SOLAR (Farmland holding >= 1.0 acre)
    if land_ownership and land_area_acres >= 1.0 and occupation == "Farmer" and annual_income <= 800000:
        eligible_schemes.append("PM-KUSUM-SOLAR")

    # 12. NAPS-APPRENTICE
    if 18 <= age <= 35 and education_level in ["Diploma / ITI", "Undergraduate (Bachelor)", "Higher Secondary (12th)"] and occupation in ["Unemployed", "Student"]:
        eligible_schemes.append("NAPS-APPRENTICE")

    # 13. PM-MATRU-VANDANA
    if gender == "Female" and 19 <= age <= 45 and annual_income <= 400000:
        eligible_schemes.append("PM-MATRU-VANDANA")

    # 14. TN-KALAIGNAR-MAGALIR-URIMAI
    if state == "Tamil Nadu" and gender == "Female" and 21 <= age <= 65 and annual_income <= 250000 and land_area_acres <= 5.0:
        eligible_schemes.append("TN-KALAIGNAR-MAGALIR-URIMAI")

    # 15. ATAL-PENSION-YOJANA
    if 18 <= age <= 40 and annual_income <= 800000 and occupation in ["Daily Wage Worker", "Farmer", "Small Business / Entrepreneur", "Self-Employed", "Artisan / Weaver", "Homemaker", "Unemployed"]:
        eligible_schemes.append("ATAL-PENSION-YOJANA")

    # 16. PM-VISHWAKARMA
    if occupation in ["Artisan / Weaver", "Small Business / Entrepreneur", "Self-Employed", "Daily Wage Worker"] and annual_income <= 450000 and 18 <= age <= 70:
        eligible_schemes.append("PM-VISHWAKARMA")

    # 17. PM-E-DRIVE
    if 18 <= age <= 75 and annual_income <= 1500000 and rto_vehicle_type in ["Two-Wheeler", "Four-Wheeler", "Commercial / Tractor"]:
        eligible_schemes.append("PM-E-DRIVE")

    # 18. NATIONAL-OVERSEAS-SCHOLARSHIP
    if 21 <= age <= 35 and annual_income <= 800000 and category in ["SC", "ST", "EWS", "Minority"] and education_level in ["Undergraduate (Bachelor)", "Postgraduate (Master)"]:
        eligible_schemes.append("NATIONAL-OVERSEAS-SCHOLARSHIP")

    # 19. PMFBY-CROP-INSURANCE (Crop protection for small & marginal farmers holding 0.1 to 5.0 acres)
    if land_ownership and occupation == "Farmer" and annual_income <= 800000 and 0.1 <= land_area_acres <= 5.0:
        eligible_schemes.append("PMFBY-CROP-INSURANCE")

    # 20. KCC-FARM-CREDIT (Requires at least 0.5 acres)
    if land_ownership and occupation == "Farmer" and annual_income <= 1000000 and 18 <= age <= 75 and land_area_acres >= 0.5:
        eligible_schemes.append("KCC-FARM-CREDIT")

    # 21. SOIL-HEALTH-CARD (Available to all landholders)
    if land_ownership and occupation == "Farmer":
        eligible_schemes.append("SOIL-HEALTH-CARD")

    # 22. PMMSY-FISHERIES
    if occupation in ["Farmer", "Daily Wage Worker", "Self-Employed", "Artisan / Weaver"] and annual_income <= 700000:
        eligible_schemes.append("PMMSY-FISHERIES")

    # 23. PRAGATI-SCHOLARSHIP-GIRLS
    if gender == "Female" and occupation == "Student" and 16 <= age <= 25 and annual_income <= 800000 and education_level in ["Diploma / ITI", "Undergraduate (Bachelor)"]:
        eligible_schemes.append("PRAGATI-SCHOLARSHIP-GIRLS")

    # 24. SAKSHAM-SCHOLARSHIP-PWD
    if disability_status and disability_percentage >= 40 and occupation == "Student" and annual_income <= 800000 and 16 <= age <= 30:
        eligible_schemes.append("SAKSHAM-SCHOLARSHIP-PWD")

    # 25. CENTRAL-SECTOR-SCHOLARSHIP
    if occupation == "Student" and 17 <= age <= 25 and annual_income <= 450000 and education_level in ["Higher Secondary (12th)", "Undergraduate (Bachelor)", "Postgraduate (Master)"]:
        eligible_schemes.append("CENTRAL-SECTOR-SCHOLARSHIP")

    # 26. BEGUM-HAZRAT-MAHAL
    if gender == "Female" and occupation == "Student" and category == "Minority" and 13 <= age <= 20 and annual_income <= 200000:
        eligible_schemes.append("BEGUM-HAZRAT-MAHAL")

    # 27. PM-USHA-HIGHER-ED
    if occupation in ["Student", "Unemployed"] and 17 <= age <= 28 and annual_income <= 600000 and education_level in ["Undergraduate (Bachelor)", "Postgraduate (Master)"]:
        eligible_schemes.append("PM-USHA-HIGHER-ED")

    # 28. SUKANYA-SAMRIDDHI
    if gender == "Female" and age <= 10:
        eligible_schemes.append("SUKANYA-SAMRIDDHI")

    # 29. PM-UJJWALA-2
    if gender == "Female" and 18 <= age <= 75 and annual_income <= 250000:
        eligible_schemes.append("PM-UJJWALA-2")

    # 30. MAHILA-SAMMAN-SAVINGS
    if gender == "Female" and 10 <= age <= 80 and annual_income <= 1200000:
        eligible_schemes.append("MAHILA-SAMMAN-SAVINGS")

    # 31. MISSION-VATSALYA
    if age <= 18 and annual_income <= 150000:
        eligible_schemes.append("MISSION-VATSALYA")

    # 32. PM-JANAUSHADHI
    if annual_income <= 1200000:
        eligible_schemes.append("PM-JANAUSHADHI")

    # 33. NIKSHAY-POSHAN-YOJANA
    if annual_income <= 500000 and occupation in ["Daily Wage Worker", "Farmer", "Unemployed", "Homemaker"]:
        eligible_schemes.append("NIKSHAY-POSHAN-YOJANA")

    # 34. MISSION-INDRA-DHANUSH
    if age <= 5 or (gender == "Female" and 19 <= age <= 35):
        eligible_schemes.append("MISSION-INDRA-DHANUSH")

    # 35. PMEGP-SUBSIDY-LOAN
    if occupation in ["Small Business / Entrepreneur", "Self-Employed", "Artisan / Weaver", "Unemployed"] and 18 <= age <= 65 and annual_income <= 1200000:
        eligible_schemes.append("PMEGP-SUBSIDY-LOAN")

    # 36. CREDIT-GUARANTEE-CGTMSE
    if occupation in ["Small Business / Entrepreneur", "Self-Employed"] and 21 <= age <= 65 and annual_income <= 2500000:
        eligible_schemes.append("CREDIT-GUARANTEE-CGTMSE")

    # 37. STARTUP-INDIA-SEED-FUND
    if occupation in ["Small Business / Entrepreneur", "Self-Employed", "Student"] and 18 <= age <= 55 and annual_income <= 2000000 and education_level in ["Diploma / ITI", "Undergraduate (Bachelor)", "Postgraduate (Master)", "Doctorate (PhD)"]:
        eligible_schemes.append("STARTUP-INDIA-SEED-FUND")

    # 38. PMAY-URBAN-2
    if residential_area in ["Urban", "Semi-Urban"] and 21 <= age <= 70 and annual_income <= 600000:
        eligible_schemes.append("PMAY-URBAN-2")

    # 39. IGNOAPS-ELDERLY-PENSION
    if age >= 60 and annual_income <= 180000:
        eligible_schemes.append("IGNOAPS-ELDERLY-PENSION")

    # 40. IGNWPS-WIDOW-PENSION
    if gender == "Female" and 40 <= age <= 65 and annual_income <= 200000:
        eligible_schemes.append("IGNWPS-WIDOW-PENSION")

    # 41. PM-SURAJ-PORTAL
    if category in ["SC", "ST", "OBC", "EWS"] and occupation in ["Daily Wage Worker", "Artisan / Weaver", "Self-Employed", "Unemployed"] and annual_income <= 300000 and 18 <= age <= 60:
        eligible_schemes.append("PM-SURAJ-PORTAL")

    # 42. JAL-JEEVAN-MISSION
    if residential_area == "Rural":
        eligible_schemes.append("JAL-JEEVAN-MISSION")

    # 43. MGNREGA-JOB-GUARANTEE
    if residential_area == "Rural" and 18 <= age <= 70 and annual_income <= 250000 and occupation in ["Daily Wage Worker", "Farmer", "Unemployed", "Artisan / Weaver", "Homemaker", "Other"]:
        eligible_schemes.append("MGNREGA-JOB-GUARANTEE")

    # 44. E-SHRAM-WELFARE
    if 16 <= age <= 59 and annual_income <= 350000 and occupation in ["Daily Wage Worker", "Farmer", "Artisan / Weaver", "Self-Employed", "Unemployed", "Other"]:
        eligible_schemes.append("E-SHRAM-WELFARE")

    # 45. PM-SYM-PENSION
    if 18 <= age <= 40 and annual_income <= 180000 and occupation in ["Daily Wage Worker", "Artisan / Weaver", "Self-Employed", "Farmer", "Unemployed"]:
        eligible_schemes.append("PM-SYM-PENSION")

    # 46. PMSBY-ACCIDENT-INSURANCE
    if 18 <= age <= 70:
        eligible_schemes.append("PMSBY-ACCIDENT-INSURANCE")

    # 47. PMJJBY-LIFE-INSURANCE
    if 18 <= age <= 50 and annual_income <= 10000000:
        eligible_schemes.append("PMJJBY-LIFE-INSURANCE")

    # 48. TN-CHIEF-MINISTER-HEALTH
    if state == "Tamil Nadu" and annual_income <= 120000:
        eligible_schemes.append("TN-CHIEF-MINISTER-HEALTH")

    # 49. PM-KRISHI-SINCHAYEE (Precision micro-irrigation for farmers with 1.0 to 12.5 acres)
    if land_ownership and occupation == "Farmer" and 1.0 <= land_area_acres <= 12.5 and annual_income <= 1200000:
        eligible_schemes.append("PM-KRISHI-SINCHAYEE")

    # 50. SUB-MISSION-AGRI-MECHANIZATION (SMAM Tractor subsidy for farmers with >= 2.5 acres certified land)
    if land_ownership and occupation == "Farmer" and land_area_acres >= 2.5 and annual_income <= 1500000 and 21 <= age <= 70:
        eligible_schemes.append("SUB-MISSION-AGRI-MECHANIZATION")

    # If no schemes matched, assign at least 1 general welfare scheme if low income
    if len(eligible_schemes) == 0:
        if annual_income <= 250000:
            eligible_schemes.append("PM-AB-PMJAY")
        else:
            eligible_schemes.append("PMMY-MUDRA")

    record = {
        "citizen_id": citizen_id,
        "name": full_name,
        "aadhaar_masked": aadhaar_masked,
        "aadhaar_hash": aadhaar_hash,
        "age": age,
        "dob": dob,
        "gender": gender,
        "social_category": category,
        "annual_income": annual_income,
        "occupation": occupation,
        "education_level": education_level,
        "land_ownership": int(land_ownership),
        "land_area_acres": land_area_acres,
        "residential_area": residential_area,
        "disability_status": int(disability_status),
        "disability_percentage": disability_percentage,
        "rto_vehicle_type": rto_vehicle_type,
        "rto_registration_number": rto_reg,
        "state": state,
        "district": district,
        "pincode": f"6410{random.randint(10, 99)}",
        "eligible_schemes": ",".join(eligible_schemes),
        "eligible_schemes_list": eligible_schemes,
        "scheme_count": len(eligible_schemes),
    }

    # Add binary target columns for each scheme
    for scheme in ALL_SCHEME_CODES:
        record[f"target_{scheme}"] = int(scheme in eligible_schemes)

    return record

def main(count=10000):
    print("=" * 65)
    print(f"🏛️  Generating Scaled Simulated Citizen Dataset ({count:,} Records)...")
    print("=" * 65)

    dataset_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "dataset")
    os.makedirs(dataset_dir, exist_ok=True)

    records = [generate_citizen_record(i + 1) for i in range(count)]
    df = pd.DataFrame(records)

    # Save to primary CSV (both 10000 and 1000 filenames for seamless compatibility)
    csv_path_10000 = os.path.join(dataset_dir, f"simulated_citizen_dataset_{count}.csv")
    csv_path_default = os.path.join(dataset_dir, "simulated_citizen_dataset_1000.csv")
    df.to_csv(csv_path_10000, index=False)
    df.to_csv(csv_path_default, index=False)
    print(f"✅ Generated CSV dataset: {csv_path_10000} ({len(df):,} records)")

    # Save to JSON
    json_path_10000 = os.path.join(dataset_dir, f"simulated_citizen_dataset_{count}.json")
    with open(json_path_10000, "w", encoding="utf-8") as f:
        json.dump(records, f)
    print(f"✅ Generated JSON dataset: {json_path_10000}")

    # Dataset Summary Statistics
    print("\n📊 Dataset Distribution Summary:")
    print(f"   • Total Citizen Records: {len(df):,}")
    print(f"   • Avg Age: {df['age'].mean():.1f} years (Range: {df['age'].min()} - {df['age'].max()})")
    print(f"   • Avg Annual Income: ₹{df['annual_income'].mean():,.0f} (Range: ₹{df['annual_income'].min():,} - ₹{df['annual_income'].max():,})")
    print(f"   • Land Owners: {df['land_ownership'].sum():,} ({df['land_ownership'].mean()*100:.1f}%)")
    print(f"   • Persons with Disability: {df['disability_status'].sum():,} ({df['disability_status'].mean()*100:.1f}%)")
    print(f"   • Average Eligible Schemes per Citizen: {df['scheme_count'].mean():.2f}")
    print("\n📈 Top Scheme Distribution:")
    for scheme in ALL_SCHEME_CODES[:15]:
        c = df[f"target_{scheme}"].sum()
        print(f"   - {scheme:24s}: {c:5d} citizens ({c/len(df)*100:5.1f}%)")

if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description="Generate simulated citizen dataset")
    parser.add_argument("--count", type=int, default=10000, help="Number of citizen records to generate (default: 10000)")
    args = parser.parse_args()
    main(args.count)
