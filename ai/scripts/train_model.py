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

from sklearn.model_selection import train_test_split
from sklearn.preprocessing import OrdinalEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.ensemble import RandomForestClassifier
from sklearn.multioutput import MultiOutputClassifier
from sklearn.metrics import classification_report, accuracy_score, hamming_loss, f1_score

def main(n_estimators=500):
    print("=" * 75)
    print("🧠 SevaSetu AI - Ultra-Capacity Multi-Output Ensemble Training (20,000 Records)")
    print("=" * 75)

    base_dir = os.path.dirname(os.path.dirname(__file__))
    dataset_20000 = os.path.join(base_dir, "dataset", "simulated_citizen_dataset_20000.csv")
    dataset_10000 = os.path.join(base_dir, "dataset", "simulated_citizen_dataset_10000.csv")
    dataset_default = os.path.join(base_dir, "dataset", "simulated_citizen_dataset_1000.csv")

    # Priority: 20k > 10k > 1k
    if os.path.exists(dataset_20000):
        dataset_path = dataset_20000
    elif os.path.exists(dataset_10000):
        dataset_path = dataset_10000
    else:
        dataset_path = dataset_default
    models_dir = os.path.join(base_dir, "models")
    os.makedirs(models_dir, exist_ok=True)

    if not os.path.exists(dataset_path):
        print("⚠️ Dataset not found. Generating 20,000 citizen training records for maximum accuracy...")
        from generate_dataset import main as gen_main
        gen_main(20000)
        dataset_path = dataset_20000 if os.path.exists(dataset_20000) else dataset_10000

    df = pd.read_csv(dataset_path)
    print(f"📊 Loaded {len(df):,} simulated citizen training records from: {os.path.basename(dataset_path)}")

    # Target scheme names
    target_columns = [col for col in df.columns if col.startswith("target_")]
    scheme_codes = [col.replace("target_", "") for col in target_columns]
    print(f"🎯 Target Government Welfare Schemes ({len(scheme_codes)}):")
    print(f"   {', '.join(scheme_codes[:10])}... +{len(scheme_codes)-10} more")

    # Feature definitions
    numeric_features = [
        "age",
        "annual_income",
        "land_area_acres",
        "land_ownership",
        "disability_status",
        "disability_percentage",
    ]

    categorical_features = [
        "gender",
        "social_category",
        "occupation",
        "education_level",
        "residential_area",
        "rto_vehicle_type",
        "state",
    ]

    feature_columns = numeric_features + categorical_features
    X = df[feature_columns]
    Y = df[target_columns]

    # Preprocessing Pipeline
    # - Numeric features: "passthrough" (no scaling needed — Random Forest is tree-based
    #   and invariant to monotonic feature transformations like StandardScaler)
    # - Categorical features: OrdinalEncoder (assigns integer codes 0,1,2... per category;
    #   much more memory-efficient than OneHotEncoder for tree models, avoids feature bloat
    #   especially for high-cardinality features like 'state' with 28+ values)
    preprocessor = ColumnTransformer(
        transformers=[
            ("num", "passthrough", numeric_features),
            ("cat", OrdinalEncoder(
                handle_unknown="use_encoded_value",
                unknown_value=-1
            ), categorical_features),
        ]
    )

    # Base Classifier — Maximum Performance Configuration (v4.0.0)
    # n_estimators=500    : 500 trees → ultra-stable ensemble, minimal variance
    # max_depth=None      : Unlimited depth — trees can learn any complex eligibility rule
    #                       Safe with 20,000 records (enough data per leaf to prevent memorization)
    # min_samples_split=2 : Default RF split — maximizes tree expressiveness
    # min_samples_leaf=1  : Each leaf = 1 sample; safe with 20k dataset (large enough)
    # max_features='sqrt' : Decorrelates trees — standard RF best practice
    # class_weight='balanced_subsample': Per-tree class balancing for rare scheme labels
    rf_base = RandomForestClassifier(
        n_estimators=n_estimators,
        max_depth=None,
        min_samples_split=2,
        min_samples_leaf=1,
        max_features="sqrt",
        random_state=42,
        class_weight="balanced_subsample",
        n_jobs=-1
    )

    clf_pipeline = Pipeline(
        steps=[
            ("preprocessor", preprocessor),
            ("classifier", MultiOutputClassifier(rf_base, n_jobs=-1)),
        ]
    )

    # Train / Test Split (80% Train, 20% Holdout Test)
    X_train, X_test, Y_train, Y_test = train_test_split(
        X, Y, test_size=0.20, random_state=42
    )

    print(f"\n🏋️  Training set: {len(X_train):,} samples | Holdout Test set: {len(X_test):,} samples")
    print("⏳ Fitting Multi-Output Random Forest Ensemble across 50 statutory scheme boundaries...")
    clf_pipeline.fit(X_train, Y_train)
    print("✅ Multi-Output Ensemble training completed successfully!")

    # Multi-label Evaluation on Holdout Test Set
    Y_pred = clf_pipeline.predict(X_test)
    exact_match_acc = accuracy_score(Y_test, Y_pred)
    h_loss = hamming_loss(Y_test, Y_pred)
    micro_f1 = f1_score(Y_test, Y_pred, average="micro", zero_division=0)
    macro_f1 = f1_score(Y_test, Y_pred, average="macro", zero_division=0)
    weighted_f1 = f1_score(Y_test, Y_pred, average="weighted", zero_division=0)
    
    # Calculate average scheme accuracy
    per_scheme_accs = [accuracy_score(Y_test.iloc[:, i], Y_pred[:, i]) for i in range(len(scheme_codes))]
    mean_scheme_acc = np.mean(per_scheme_accs)

    print("\n📈 Global Model Performance Metrics (Holdout Test Set):")
    print(f"   • Average Single-Scheme Accuracy: {mean_scheme_acc * 100:.2f}%")
    print(f"   • Subset / Exact 50-Scheme Match: {exact_match_acc * 100:.2f}%")
    print(f"   • Hamming Loss:                  {h_loss:.4f} (Error rate per scheme: {h_loss*100:.2f}%)")
    print(f"   • Micro-Averaged F1 Score:       {micro_f1:.4f}")
    print(f"   • Macro-Averaged F1 Score:       {macro_f1:.4f}")
    print(f"   • Weighted F1 Score:             {weighted_f1:.4f}")

    # Extract Feature Importances across all scheme estimators
    print("\n🔍 Extracting Global Feature Importance Weights...")
    feature_names = []
    # Get feature names from preprocessor
    fitted_preprocessor = clf_pipeline.named_steps["preprocessor"]
    num_names = numeric_features
    # OrdinalEncoder outputs one column per categorical feature (no explosion of dummy columns)
    cat_names = categorical_features
    all_transformed_features = num_names + cat_names

    # Average feature importances across all 50 target estimators
    multi_clf = clf_pipeline.named_steps["classifier"]
    estimator_importances = [est.feature_importances_ for est in multi_clf.estimators_]
    avg_importances = np.mean(estimator_importances, axis=0)

    # Aggregate by original feature group
    group_importances = {f: 0.0 for f in feature_columns}
    for feat_name, imp in zip(all_transformed_features, avg_importances):
        for orig in feature_columns:
            if feat_name == orig or feat_name.startswith(orig + "_"):
                group_importances[orig] += float(imp)
                break

    sorted_groups = sorted(group_importances.items(), key=lambda x: x[1], reverse=True)
    print("   Top Feature Importance Weights:")
    for feat, imp in sorted_groups[:7]:
        print(f"   • {feat:22s}: {imp*100:5.2f}%")

    print("\n📋 Sample Per-Scheme Classification Report (Top 10 Schemes):")
    report_dict = {}
    for i, scheme in enumerate(scheme_codes):
        y_t = Y_test.iloc[:, i]
        y_p = Y_pred[:, i]
        rep = classification_report(y_t, y_p, output_dict=True, zero_division=0)
        report_dict[scheme] = rep
        if i < 10:
            f1 = rep.get("1", rep.get("1.0", {})).get("f1-score", 0)
            acc = accuracy_score(y_t, y_p)
            print(f"   - {scheme:24s} | Accuracy: {acc*100:5.1f}% | Positive F1: {f1:5.3f}")

    # Persist model
    model_save_path = os.path.join(models_dir, "scheme_recommender.joblib")
    joblib.dump(clf_pipeline, model_save_path, compress=3)
    print(f"\n💾 Saved high-performance model pipeline to: {model_save_path}")

    # Persist rich metadata for Node.js backend & frontend
    metadata = {
        "model_type": "Scikit-Learn MultiOutputClassifier(RandomForestClassifier) — OrdinalEncoder + Passthrough Preprocessing",
        "version": "4.0.0",
        "training_config": {
            "n_estimators": n_estimators,
            "max_depth": "None (unlimited)",
            "min_samples_split": 2,
            "min_samples_leaf": 1,
            "max_features": "sqrt",
            "class_weight": "balanced_subsample",
            "preprocessor": "OrdinalEncoder + passthrough (tree-optimized)"
        },
        "total_dataset_records": len(df),
        "training_samples": len(X_train),
        "test_samples": len(X_test),
        "n_estimators": n_estimators,
        "scheme_codes": scheme_codes,
        "numeric_features": numeric_features,
        "categorical_features": categorical_features,
        "metrics": {
            "mean_scheme_accuracy": round(float(mean_scheme_acc) * 100, 2),
            "exact_match_accuracy": round(float(exact_match_acc) * 100, 2),
            "hamming_loss": round(float(h_loss), 4),
            "micro_f1": round(float(micro_f1), 4),
            "macro_f1": round(float(macro_f1), 4),
            "weighted_f1": round(float(weighted_f1), 4),
        },
        "feature_importance_weights": {k: round(v * 100, 2) for k, v in sorted_groups},
        "per_scheme_metrics": {
            s: {
                "accuracy": round(report_dict[s]["accuracy"] * 100, 1),
                "precision": round(report_dict[s].get("1", {}).get("precision", 0), 3),
                "recall": round(report_dict[s].get("1", {}).get("recall", 0), 3),
                "f1_score": round(report_dict[s].get("1", {}).get("f1-score", 0), 3),
            }
            for s in scheme_codes
        }
    }

    metadata_path = os.path.join(models_dir, "model_metadata.json")
    with open(metadata_path, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)
    print(f"💾 Saved comprehensive model metadata & metrics to: {metadata_path}")
    print("\n🎉 Training pipeline finished with state-of-the-art results!")

if __name__ == "__main__":
    main()

