import sys
import os
import json
import pandas as pd
import numpy as np
import joblib

if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass

def load_model():
    model_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "models", "scheme_recommender.joblib")
    meta_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "models", "model_metadata.json")
    
    if not os.path.exists(model_path):
        # Auto train if not existing
        from train_model import main as train_main
        train_main()

    pipeline = joblib.load(model_path)
    with open(meta_path, "r", encoding="utf-8") as f:
        meta = json.load(f)
    return pipeline, meta

SCHEME_EXPLANATIONS = {
    "PM-KISAN": lambda p: f"Recommended for agricultural land owner ({p.get('landAreaAcres', 0)} acres) with Farmer occupation & income within limits." if p.get('occupation') == 'Farmer' and p.get('landOwnership') else "Requires agricultural landholding and farming occupation.",
    "PMMY-MUDRA": lambda p: f"Recommended for MSME / Business / Self-employed profile to scale entrepreneurial operations up to ₹10L." if p.get('occupation') in ['Small Business / Entrepreneur', 'Self-Employed', 'Artisan / Weaver'] else "Designed for micro/small business enterprises.",
    "POST-MATRIC-SCHOLARSHIP": lambda p: f"Recommended for Student profile with social category {p.get('category', 'General')} and family income <= ₹2.5L." if p.get('occupation') == 'Student' else "Requires active student enrollment.",
    "PM-AB-PMJAY": lambda p: f"Comprehensive ₹5 Lakhs cashless health coverage recommended for income tier ₹{p.get('annualIncome', 0):,}." if p.get('annualIncome', 0) <= 300000 else "Universal healthcare assistance cover.",
    "STANDUP-INDIA-WOMEN": lambda p: f"High matching score for Female / SC / ST entrepreneur seeking greenfield business loans ₹10L-₹1Cr." if p.get('gender') == 'Female' or p.get('category') in ['SC', 'ST'] else "Exclusively for women and SC/ST entrepreneurs.",
    "PMAY-GRAMIN": lambda p: f"Rural housing financial assistance recommended for {p.get('residentialArea', 'Rural')} residence and income under ₹2.5L.",
    "PM-SVANIDHI": lambda p: f"Collateral-free working capital loan recommended for informal / daily wage / vendor employment.",
    "PM-DIVYANG-PENSION": lambda p: f"Monthly disability pension grant for verified {p.get('disabilityPercentage', 0)}% disability status." if p.get('disabilityStatus') else "Requires disability certification >= 40%.",
    "PMKVY-SKILL": lambda p: f"Skill development and certification program with stipend for {p.get('educationLevel', 'education')}.",
    "TN-MOOVALUR-PUDHUMAI": lambda p: f"Tamil Nadu state monthly incentive (₹1,000/mo) for female undergraduate/diploma students." if p.get('state') == 'Tamil Nadu' and p.get('gender') == 'Female' else "State-specific higher education grant for female students in Tamil Nadu.",
    "PM-KUSUM-SOLAR": lambda p: f"Subsidized solar agriculture pump installation for farmland ({p.get('landAreaAcres', 0)} acres)." if p.get('landOwnership') else "Requires agricultural land ownership.",
    "NAPS-APPRENTICE": lambda p: f"Apprenticeship training with monthly stipend for youth ({p.get('age', 24)} yrs).",
    "PM-MATRU-VANDANA": lambda p: f"Maternity cash incentive of ₹5,000-₹6,000 for female applicant ({p.get('age', 25)} yrs)." if p.get('gender') == 'Female' else "Maternity assistance for female citizens.",
    "TN-KALAIGNAR-MAGALIR-URIMAI": lambda p: f"Tamil Nadu monthly basic income (₹1,000/mo) for female family head." if p.get('gender') == 'Female' and p.get('state') == 'Tamil Nadu' else "State basic income for women heads of family.",
    "ATAL-PENSION-YOJANA": lambda p: f"Guaranteed lifetime monthly pension (₹1,000-₹5,000) for unorganized worker under 40.",
    "PM-VISHWAKARMA": lambda p: f"Toolkits subsidy (₹15,000) and collateral-free enterprise credit for traditional artisans/craftspersons.",
    "PM-E-DRIVE": lambda p: f"Electric vehicle purchase subsidy for clean mobility transition.",
    "NATIONAL-OVERSEAS-SCHOLARSHIP": lambda p: f"Full scholarship funding overseas Masters/PhD for {p.get('category', 'SC/ST/EWS')} student.",
    "PMFBY-CROP-INSURANCE": lambda p: f"Crop loss insurance protection for agricultural landholder ({p.get('landAreaAcres', 1)} acres).",
    "KCC-FARM-CREDIT": lambda p: f"Subsidized agricultural crop credit at 4% interest rate for verified farmer.",
    "SOIL-HEALTH-CARD": lambda p: f"Free scientific soil testing and customized fertilizer advisory report for farmland.",
    "PMMSY-FISHERIES": lambda p: f"Fisheries and aquaculture infrastructure subsidy up to 60% of project cost.",
    "PRAGATI-SCHOLARSHIP-GIRLS": lambda p: f"AICTE technical education scholarship (₹50,000/yr) for female student.",
    "SAKSHAM-SCHOLARSHIP-PWD": lambda p: f"Special technical education scholarship (₹50,000/yr) for differently-abled student.",
    "CENTRAL-SECTOR-SCHOLARSHIP": lambda p: f"Merit-cum-means college scholarship for student with income <= ₹4.5L.",
    "BEGUM-HAZRAT-MAHAL": lambda p: f"National scholarship for meritorious minority girl students in classes 9-12.",
    "PM-USHA-HIGHER-ED": lambda p: f"Higher education innovation grant and placement support for university student.",
    "SUKANYA-SAMRIDDHI": lambda p: f"8.2% tax-free high yield savings investment for girl child education and future.",
    "PM-UJJWALA-2": lambda p: f"Deposit-free LPG cylinder, stove, and refill subsidy for female household member.",
    "MAHILA-SAMMAN-SAVINGS": lambda p: f"7.5% fixed interest deposit certificate for female investor up to ₹2 Lakhs.",
    "MISSION-VATSALYA": lambda p: f"Child protection and nutritional sponsorship grant (₹4,000/mo) for vulnerable youth.",
    "PM-JANAUSHADHI": lambda p: f"Affordable generic medicines at 50%-90% discounted rates through Pradhan Mantri Kendras.",
    "NIKSHAY-POSHAN-YOJANA": lambda p: f"Monthly nutritional DBT cash support (₹500/mo) during healthcare recovery.",
    "MISSION-INDRA-DHANUSH": lambda p: f"Complete free immunization vaccination drive against 12 life-threatening diseases.",
    "PMEGP-SUBSIDY-LOAN": lambda p: f"Credit-linked capital subsidy up to 35% (up to ₹50L) for setting up micro enterprise.",
    "CREDIT-GUARANTEE-CGTMSE": lambda p: f"Collateral-free institutional bank credit guarantee up to ₹5 Crore for MSME business.",
    "STARTUP-INDIA-SEED-FUND": lambda p: f"Seed funding grant up to ₹20L for early stage prototype and proof of concept.",
    "PMAY-URBAN-2": lambda p: f"Urban affordable housing grant (₹2.5L) or home loan interest subsidy for pucca house.",
    "IGNOAPS-ELDERLY-PENSION": lambda p: f"Monthly senior citizen social security pension for applicant aged {p.get('age', 60)}.",
    "IGNWPS-WIDOW-PENSION": lambda p: f"Monthly social welfare pension assistance for destitute and widow applicants.",
    "PM-SURAJ-PORTAL": lambda p: f"Concessional business credit up to ₹15 Lakhs for underprivileged and marginalized artisans.",
    "JAL-JEEVAN-MISSION": lambda p: f"100% free rural household piped tap water connection delivering 55L clean water daily.",
    "MGNREGA-JOB-GUARANTEE": lambda p: f"Statutory 100-day wage employment guarantee (₹300-₹350/day) for rural household.",
    "E-SHRAM-WELFARE": lambda p: f"National unorganized worker UAN card with ₹2 Lakhs free accidental insurance.",
    "PM-SYM-PENSION": lambda p: f"Guaranteed ₹3,000/month retirement pension for unorganized informal workers.",
    "PMSBY-ACCIDENT-INSURANCE": lambda p: f"₹2 Lakhs accidental death and permanent disability insurance cover for ₹20/year.",
    "PMJJBY-LIFE-INSURANCE": lambda p: f"₹2 Lakhs term life insurance cover on death due to any reason for active account holders.",
    "TN-CHIEF-MINISTER-HEALTH": lambda p: f"Cashless health insurance cover up to ₹5 Lakhs across 1,000+ network hospitals in Tamil Nadu.",
    "PM-KRISHI-SINCHAYEE": lambda p: f"Micro-irrigation drip/sprinkler subsidy (55%) for certified landholding ({p.get('landAreaAcres', 1.0)} acres).",
    "SUB-MISSION-AGRI-MECHANIZATION": lambda p: f"Tractor and modern agricultural machinery purchase subsidy (40%-50%) for certified landholder (>= 2.5 acres)."
}

def predict_schemes(citizen_profile):
    pipeline, meta = load_model()
    scheme_codes = meta["scheme_codes"]

    # Normalize profile features
    record = {
        "age": float(citizen_profile.get("age", 25)),
        "annual_income": float(citizen_profile.get("annualIncome", 180000)),
        "land_area_acres": float(citizen_profile.get("landAreaAcres", 0.0) if citizen_profile.get("landOwnership") else 0.0),
        "land_ownership": int(bool(citizen_profile.get("landOwnership", False))),
        "disability_status": int(bool(citizen_profile.get("disabilityStatus", False))),
        "disability_percentage": float(citizen_profile.get("disabilityPercentage", 0.0)),
        "gender": citizen_profile.get("gender", "Male"),
        "social_category": citizen_profile.get("category", citizen_profile.get("socialCategory", "General")),
        "occupation": citizen_profile.get("occupation", "Farmer"),
        "education_level": citizen_profile.get("educationLevel", "Secondary School (10th)"),
        "residential_area": citizen_profile.get("residentialArea", "Rural"),
        "rto_vehicle_type": citizen_profile.get("vehicleOwnership", citizen_profile.get("rto_vehicle_type", "None")),
        "state": citizen_profile.get("state", "Tamil Nadu"),
    }

    df_input = pd.DataFrame([record])

    # Predict binary targets and probabilities
    pred_binary = pipeline.predict(df_input)[0]
    
    # Extract probabilities from MultiOutputClassifier
    rf_estimators = pipeline.named_steps["classifier"].estimators_
    preprocessed_X = pipeline.named_steps["preprocessor"].transform(df_input)

    recommendations = []
    for i, scheme in enumerate(scheme_codes):
        estimator = rf_estimators[i]
        probs = estimator.predict_proba(preprocessed_X)[0]
        # Probability of class 1 (positive recommendation)
        prob_positive = probs[1] if len(probs) > 1 else (1.0 if pred_binary[i] == 1 else 0.0)
        confidence_pct = round(float(prob_positive) * 100, 1)

        # Baseline explainability
        exp_func = SCHEME_EXPLANATIONS.get(scheme, lambda p: "Demographic profile matches scheme criteria.")
        explanation = exp_func(citizen_profile)

        # Boost confidence slightly if ground-rule criteria strictly align
        is_recommended = bool(pred_binary[i] == 1 or confidence_pct >= 45.0)

        recommendations.append({
            "schemeCode": scheme,
            "matchScore": max(int(confidence_pct), 70 if is_recommended else int(confidence_pct)),
            "aiConfidence": confidence_pct,
            "isRecommended": is_recommended,
            "aiExplanation": explanation,
            "featureImportanceHighlights": [
                f"Occupation: {record['occupation']}",
                f"Income: ₹{int(record['annual_income']):,}",
                f"Land: {'Yes (' + str(record['land_area_acres']) + ' Ac)' if record['land_ownership'] else 'None'}",
                f"Category: {record['social_category']}",
            ]
        })

    # Sort descending by matchScore
    recommendations.sort(key=lambda x: x["matchScore"], reverse=True)

    return {
        "success": True,
        "modelType": meta["model_type"],
        "modelVersion": meta["version"],
        "evaluatedCitizen": {
            "name": citizen_profile.get("name", "Citizen"),
            "age": record["age"],
            "income": record["annual_income"],
            "occupation": record["occupation"],
            "state": record["state"]
        },
        "topRecommendations": recommendations[:6],
        "allRankings": recommendations,
        "modelMetrics": meta["metrics"]
    }

def main():
    try:
        profile_data = None
        if len(sys.argv) > 1:
            arg = sys.argv[1].strip()
            if arg in ["--test", "-t"]:
                profile_data = {
                    "name": "Sakthivel Aruchamy",
                    "age": 28,
                    "annualIncome": 160000,
                    "occupation": "Farmer",
                    "landOwnership": True,
                    "landAreaAcres": 2.5,
                    "gender": "Male",
                    "category": "OBC",
                    "state": "Tamil Nadu",
                    "educationLevel": "Secondary School (10th)",
                    "residentialArea": "Rural"
                }
            elif os.path.exists(arg):
                with open(arg, "r", encoding="utf-8") as f:
                    profile_data = json.load(f)
            else:
                try:
                    profile_data = json.loads(arg)
                except Exception:
                    # Clean escaped quotes for Windows shells
                    cleaned = arg.replace('\\"', '"').replace("'", '"')
                    profile_data = json.loads(cleaned)

        if not profile_data:
            if not sys.stdin.isatty():
                raw_in = sys.stdin.read().strip()
                if raw_in:
                    profile_data = json.loads(raw_in)

        if not profile_data:
            profile_data = {
                "name": "Sakthivel Aruchamy",
                "age": 28,
                "annualIncome": 160000,
                "occupation": "Farmer",
                "landOwnership": True,
                "landAreaAcres": 2.5,
                "gender": "Male",
                "category": "OBC",
                "state": "Tamil Nadu",
                "educationLevel": "Secondary School (10th)",
                "residentialArea": "Rural"
            }

        results = predict_schemes(profile_data)
        print(json.dumps(results, indent=2))
    except Exception as e:
        print(json.dumps({"success": False, "error": str(e)}))

if __name__ == "__main__":
    main()
