# 🧠 SevaSetu — AI Machine Learning Module (Scikit-Learn)

This module implements the AI-driven government scheme recommendation and eligibility prediction engine using Python 3.12 and Scikit-Learn.

---

## 📁 Directory Structure

```
ai/
├── dataset/
│   ├── simulated_citizen_dataset_1000.csv     # 1,000 realistic citizen welfare profiles
│   └── simulated_citizen_dataset_1000.json    # JSON formatted citizen records
├── models/
│   ├── scheme_recommender.joblib              # Trained Multi-Output Random Forest pipeline
│   └── model_metadata.json                    # Model metrics, scheme labels & feature schema
└── scripts/
    ├── generate_dataset.py                    # Synthetic citizen dataset generator (500-1000 records)
    ├── train_model.py                         # Scikit-learn training & evaluation script
    └── predict.py                             # Inference script with confidence & explainability
```

---

## 📊 Dataset Specifications (1,000 Sample Records)

- **Aadhaar Details**: Simulated 12-digit UIDAI references & SHA-256 zero-knowledge hashes (`XXXX-XXXX-1234`).
- **Income Details**: Realistic income distributions from ₹20,000 to ₹12,00,000 across occupational tiers.
- **Land Details**: Agricultural & residential landholding flags and acreage (0.0 to 12.5 Acres).
- **RTO Details**: Vehicle class (`None`, `Two-Wheeler`, `Four-Wheeler`, `Commercial / Tractor`) and state registration numbers.
- **Occupation Details**: `Farmer`, `Student`, `Daily Wage Worker`, `Small Business / Entrepreneur`, `Salaried Employee`, `Self-Employed`, `Artisan / Weaver`, `Unemployed`.

---

## 🚀 Model Architecture & Performance

- **Algorithm**: `MultiOutputClassifier(RandomForestClassifier(n_estimators=120, max_depth=15))`
- **Preprocessing**: `ColumnTransformer` with `StandardScaler` (numeric) and `OneHotEncoder` (categorical).
- **Subset / Exact Match Accuracy**: **93.50%**
- **Hamming Loss**: **0.0067**
- **Micro-Averaged F1 Score**: **0.9844**
- **Macro-Averaged F1 Score**: **0.9797**

---

## 🛠️ Execution Commands

```bash
# 1. Generate 1,000 simulated citizen dataset records
py ai/scripts/generate_dataset.py

# 2. Train Scikit-learn Multi-Output model & evaluate metrics
py ai/scripts/train_model.py

# 3. Test AI recommendation inference
py ai/scripts/predict.py --test
```
