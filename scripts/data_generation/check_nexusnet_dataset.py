import pandas as pd
import numpy as np
import os

PRODUCTION_FILE = "nexusnet_worldwide_network_assets_14000.csv"
METADATA_FILE = "nexusnet_generation_metadata.csv"

EXPECTED_PROD_COLUMNS = [
    "Asset_ID", "Asset_Type", "Continent", "Country", "City", "Region",
    "Latitude", "Longitude", "Signal_Strength_dBm", "Latency_ms",
    "Packet_Loss_pct", "Throughput_Mbps", "Connected_Users",
    "Traffic_Load_pct", "Call_Drop_Rate_pct", "Resource_Utilization_pct",
    "Timestamp"
]

EXPECTED_META_COLUMNS = [
    "Asset_ID", "Timestamp", "Operating_Scenario", "Scenario_Description",
    "Technology", "Local_Timezone", "Incident_ID", "Incident_Cause",
    "Incident_Severity", "Incident_Active", "GT_Incident_Next_6h",
    "GT_Degradation_Next_6h", "GT_Novel_Anomaly", "Novel_Anomaly_Type",
    "Peak_Hour", "Priority_Score", "Recommended_Action_Category",
    "Recommended_Action", "Recommended_Urgency", "Resolution_Outcome",
    "Resolution_Success", "Time_To_Recovery_Readings"
]

# Do not treat "NA" as missing because it means North America.
CUSTOM_NA_VALUES = [
    "", "#N/A", "#N/A N/A", "#NA", "-1.#IND", "-1.#QNAN", "-NaN", "-nan",
    "1.#IND", "1.#QNAN", "<NA>", "N/A", "NULL", "NaN", "None",
    "n/a", "nan", "null"
]

def section(title):
    print("\n" + "=" * 80)
    print(title)
    print("=" * 80)

def load_csv(path, expected_columns):
    if not os.path.exists(path):
        raise FileNotFoundError(f"File not found: {path}")

    df = pd.read_csv(
        path,
        na_values=CUSTOM_NA_VALUES,
        keep_default_na=False
    )

    print(f"\nLoaded: {path}")
    print(f"Shape: {df.shape[0]} rows x {df.shape[1]} columns")

    missing_columns = [c for c in expected_columns if c not in df.columns]
    extra_columns = [c for c in df.columns if c not in expected_columns]

    if missing_columns:
        print(f"MISSING EXPECTED COLUMNS: {missing_columns}")

    if extra_columns:
        print(f"UNEXPECTED EXTRA COLUMNS: {extra_columns}")

    return df

section("1. FILES AND BASIC SHAPE")

production = load_csv(PRODUCTION_FILE, EXPECTED_PROD_COLUMNS)
metadata = load_csv(METADATA_FILE, EXPECTED_META_COLUMNS)

section("2. PRODUCTION CSV INFO")

print("\nData types:")
print(production.dtypes)

print("\nFirst 5 rows:")
print(production.head().to_string(index=False))

print("\nLast 5 rows:")
print(production.tail().to_string(index=False))

print("\nMissing values per column:")
print(production.isnull().sum())

print("\nDuplicate full rows:")
print(production.duplicated().sum())

print("\nDuplicate Asset_ID + Timestamp pairs:")
print(production.duplicated(subset=["Asset_ID", "Timestamp"]).sum())

section("3. METADATA CSV INFO")

print("\nData types:")
print(metadata.dtypes)

print("\nFirst 5 rows:")
print(metadata.head().to_string(index=False))

print("\nLast 5 rows:")
print(metadata.tail().to_string(index=False))

print("\nMissing values per column:")
print(metadata.isnull().sum())

print("\nDuplicate full rows:")
print(metadata.duplicated().sum())

print("\nDuplicate Asset_ID + Timestamp pairs:")
print(metadata.duplicated(subset=["Asset_ID", "Timestamp"]).sum())

section("4. TIMESTAMP CHECKS")

production["Timestamp"] = pd.to_datetime(
    production["Timestamp"],
    utc=True,
    errors="coerce"
)

metadata["Timestamp"] = pd.to_datetime(
    metadata["Timestamp"],
    utc=True,
    errors="coerce"
)

print("\nProduction invalid timestamps:")
print(production["Timestamp"].isna().sum())

print("\nMetadata invalid timestamps:")
print(metadata["Timestamp"].isna().sum())

print("\nProduction timestamp range:")
print(production["Timestamp"].min(), "to", production["Timestamp"].max())

print("\nMetadata timestamp range:")
print(metadata["Timestamp"].min(), "to", metadata["Timestamp"].max())

print("\nUnique timestamps:")
print(sorted(production["Timestamp"].dropna().unique().tolist()))

print("\nTimestamp counts:")
print(production["Timestamp"].value_counts().sort_index())

section("5. ASSET AND TIME-SERIES CHECKS")

asset_counts = production.groupby("Asset_ID").size()

print("\nUnique assets:")
print(production["Asset_ID"].nunique())

print("\nObservations per asset:")
print(asset_counts.value_counts().sort_index())

print("\nAssets with incorrect observation count:")
print(asset_counts[asset_counts != 28])

print("\nAssets with non-6-hour gaps:")

bad_gap_assets = []

for asset_id, group in production.sort_values(
    ["Asset_ID", "Timestamp"]
).groupby("Asset_ID"):

    gaps = group["Timestamp"].diff().dropna()

    if not (gaps == pd.Timedelta(hours=6)).all():
        bad_gap_assets.append(asset_id)

print(len(bad_gap_assets))
print(bad_gap_assets[:20])

section("6. STABLE ASSET ATTRIBUTES")

stability_columns = [
    "Asset_Type", "Continent", "Country", "City", "Region",
    "Latitude", "Longitude"
]

for column in stability_columns:
    unstable = production.groupby("Asset_ID")[column].nunique()
    bad_assets = unstable[unstable > 1]

    print(f"\n{column}: unstable assets = {len(bad_assets)}")

    if len(bad_assets) > 0:
        print(bad_assets.head(20))

metadata_stability_columns = [
    "Technology", "Local_Timezone"
]

for column in metadata_stability_columns:
    unstable = metadata.groupby("Asset_ID")[column].nunique()
    bad_assets = unstable[unstable > 1]

    print(f"\n{column}: unstable assets = {len(bad_assets)}")

    if len(bad_assets) > 0:
        print(bad_assets.head(20))

section("7. CATEGORY DISTRIBUTIONS")

category_columns = [
    "Asset_Type", "Continent", "Country", "City", "Region"
]

for column in category_columns:
    print(f"\n{column}:")
    print(production[column].value_counts(dropna=False))

print("\nTechnology distribution:")
print(metadata["Technology"].value_counts(dropna=False))

# Create a quick temporary merge for technology-by-asset-type checking
temp_merged = production.merge(
    metadata[["Asset_ID", "Timestamp", "Technology"]],
    on=["Asset_ID", "Timestamp"],
    how="inner",
    validate="one_to_one"
)

print("\nTechnology by asset type:")
print(
    temp_merged.groupby(["Asset_Type", "Technology"])
    .size()
    .reset_index(name="Count")
)

print("\nTechnology by asset count:")
print(
    temp_merged.drop_duplicates(subset=["Asset_ID"])
    .groupby(["Asset_Type", "Technology"])
    .size()
    .reset_index(name="Asset_Count")
)

print("\nOperating scenario distribution:")
print(metadata["Operating_Scenario"].value_counts(dropna=False))

print("\nIncident cause distribution:")
print(metadata["Incident_Cause"].value_counts(dropna=False))

print("\nIncident severity distribution:")
print(metadata["Incident_Severity"].value_counts(dropna=False))

print("\nRecovery profile / resolution outcome distribution:")
print(metadata["Resolution_Outcome"].value_counts(dropna=False))

print("\nRecommended action category distribution:")
print(metadata["Recommended_Action_Category"].value_counts(dropna=False))

print("\nRecommended urgency distribution:")
print(metadata["Recommended_Urgency"].value_counts(dropna=False))

print("\nNovel anomaly type distribution:")
print(metadata["Novel_Anomaly_Type"].value_counts(dropna=False))

section("8. LABEL DISTRIBUTIONS")

print("\nIncident_Active:")
print(metadata["Incident_Active"].value_counts(dropna=False))

print("\nGT_Degradation_Next_6h:")
print(metadata["GT_Degradation_Next_6h"].value_counts(dropna=False))

print("\nGT_Incident_Next_6h:")
print(metadata["GT_Incident_Next_6h"].value_counts(dropna=False))

print("\nGT_Novel_Anomaly:")
print(metadata["GT_Novel_Anomaly"].value_counts(dropna=False))

print("\nNovel anomaly and incident overlap:")
print(
    pd.crosstab(
        metadata["Incident_Active"],
        metadata["GT_Novel_Anomaly"],
        dropna=False
    )
)

section("9. FUTURE TARGET ALIGNMENT CHECK")

metadata_sorted = metadata.sort_values(["Asset_ID", "Timestamp"]).copy()

metadata_sorted["Next_Incident_Active"] = metadata_sorted.groupby("Asset_ID")[
    "Incident_Active"
].shift(-1)

metadata_sorted["Next_Incident_ID"] = metadata_sorted.groupby("Asset_ID")[
    "Incident_ID"
].shift(-1)

non_final = metadata_sorted["GT_Degradation_Next_6h"].notna()

degradation_correct = (
    metadata_sorted.loc[non_final, "GT_Degradation_Next_6h"]
    == metadata_sorted.loc[non_final, "Next_Incident_Active"]
)

print("\nGT_Degradation_Next_6h alignment errors:")
print((~degradation_correct).sum())

print("\nGT_Degradation_Next_6h positive count:")
print((metadata_sorted["GT_Degradation_Next_6h"] == 1).sum())

print("\nGT_Degradation_Next_6h negative count:")
print((metadata_sorted["GT_Degradation_Next_6h"] == 0).sum())

print("\nGT_Degradation_Next_6h null count:")
print(metadata_sorted["GT_Degradation_Next_6h"].isna().sum())

print("\nGT_Incident_Next_6h positive count:")
print((metadata_sorted["GT_Incident_Next_6h"] == 1).sum())

print("\nGT_Incident_Next_6h negative count:")
print((metadata_sorted["GT_Incident_Next_6h"] == 0).sum())

print("\nGT_Incident_Next_6h null count:")
print(metadata_sorted["GT_Incident_Next_6h"].isna().sum())

section("10. GATEWAY CHECKS")

gateway_rows = production[production["Asset_Type"] == "Network Gateway"]

print("\nGateway rows:")
print(len(gateway_rows))

print("\nGateway missing signal strength:")
print(gateway_rows["Signal_Strength_dBm"].isnull().sum())

print("\nGateway connected users:")
print(gateway_rows["Connected_Users"].value_counts(dropna=False))

non_gateway_rows = production[production["Asset_Type"] != "Network Gateway"]

print("\nNon-gateway rows:")
print(len(non_gateway_rows))

print("\nNon-gateway missing values:")
print(non_gateway_rows.isnull().sum())

section("11. NUMERIC SUMMARY")

numeric_columns = [
    "Latitude", "Longitude", "Signal_Strength_dBm", "Latency_ms",
    "Packet_Loss_pct", "Throughput_Mbps", "Connected_Users",
    "Traffic_Load_pct", "Call_Drop_Rate_pct", "Resource_Utilization_pct"
]

print("\nProduction numeric summary:")
print(production[numeric_columns].describe().T)

print("\nMetadata priority score summary:")
print(metadata["Priority_Score"].describe())

section("12. CORRELATION CHECK")

correlation_columns = [
    "Signal_Strength_dBm", "Latency_ms", "Packet_Loss_pct",
    "Throughput_Mbps", "Connected_Users", "Traffic_Load_pct",
    "Call_Drop_Rate_pct", "Resource_Utilization_pct"
]

print("\nCorrelation matrix:")
print(production[correlation_columns].corr(numeric_only=True).round(3))

section("13. PRODUCTION-METADATA ALIGNMENT")

production_keys = set(
    zip(production["Asset_ID"], production["Timestamp"])
)

metadata_keys = set(
    zip(metadata["Asset_ID"], metadata["Timestamp"])
)

print("\nProduction keys not in metadata:")
print(len(production_keys - metadata_keys))

print("\nMetadata keys not in production:")
print(len(metadata_keys - production_keys))

section("14. MERGE CHECK")

merged = production.merge(
    metadata,
    on=["Asset_ID", "Timestamp"],
    how="inner",
    validate="one_to_one",
    suffixes=("", "_meta")
)

print("\nMerged shape:")
print(merged.shape)

print("\nMerge successful:", len(merged) == len(production) == len(metadata))

section("15. SAMPLE ASSET HISTORY")

sample_asset = production["Asset_ID"].value_counts().index[0]

sample_history = merged[merged["Asset_ID"] == sample_asset].copy()

print(f"\nComplete history for asset: {sample_asset}")
print(
    sample_history[
        [
            "Asset_ID", "Timestamp", "Asset_Type", "Technology",
            "Signal_Strength_dBm", "Latency_ms", "Packet_Loss_pct",
            "Throughput_Mbps", "Connected_Users", "Traffic_Load_pct",
            "Call_Drop_Rate_pct", "Resource_Utilization_pct",
            "Incident_Active", "GT_Degradation_Next_6h",
            "GT_Incident_Next_6h", "GT_Novel_Anomaly",
            "Operating_Scenario", "Incident_Cause"
        ]
    ].to_string(index=False)
)

section("16. INCIDENT EXAMPLES")

incident_rows = merged[merged["Incident_Active"] == 1]

if len(incident_rows) > 0:
    sample_incident_asset = incident_rows["Asset_ID"].value_counts().index[0]

    incident_history = merged[
        merged["Asset_ID"] == sample_incident_asset
    ].copy()

    print(f"\nComplete history for incident asset: {sample_incident_asset}")
    print(
        incident_history[
            [
                "Asset_ID", "Timestamp", "Asset_Type", "Technology",
                "Signal_Strength_dBm", "Latency_ms", "Packet_Loss_pct",
                "Throughput_Mbps", "Connected_Users", "Traffic_Load_pct",
                "Call_Drop_Rate_pct", "Resource_Utilization_pct",
                "Incident_Active", "GT_Degradation_Next_6h",
                "GT_Incident_Next_6h", "GT_Novel_Anomaly",
                "Operating_Scenario", "Incident_Cause",
                "Resolution_Outcome"
            ]
        ].to_string(index=False)
    )
else:
    print("\nNo incident-active rows found.")

section("17. FINAL VERDICT")

checks = {
    "Production rows = 14000": len(production) == 14000,
    "Metadata rows = 14000": len(metadata) == 14000,
    "Production columns = 17": len(production.columns) == 17,
    "Metadata columns = 22": len(metadata.columns) == 22,
    "500 unique assets": production["Asset_ID"].nunique() == 500,
    "28 readings per asset": (asset_counts == 28).all(),
    "No duplicate production keys": production.duplicated(
        subset=["Asset_ID", "Timestamp"]
    ).sum() == 0,
    "No duplicate metadata keys": metadata.duplicated(
        subset=["Asset_ID", "Timestamp"]
    ).sum() == 0,
    "Production and metadata aligned": production_keys == metadata_keys,
    "Timestamps valid": production["Timestamp"].isna().sum() == 0,
    "Six-hour intervals valid": len(bad_gap_assets) == 0,
    "Gateway signal missing": gateway_rows["Signal_Strength_dBm"].isnull().all(),
    "Gateway users zero": (gateway_rows["Connected_Users"] == 0).all(),
    "Incident active percentage valid": (
        (metadata["Incident_Active"] == 1).sum() / len(metadata) * 100
    ) >= 8 and (
        (metadata["Incident_Active"] == 1).sum() / len(metadata) * 100
    ) <= 12,
    "Future degradation target valid": (
        metadata["GT_Degradation_Next_6h"].isna().sum() == 500
    ),
    "Future warning target valid": (
        metadata["GT_Incident_Next_6h"].isna().sum() == 500
    ),
}

print("\nCHECK RESULTS:")

for check_name, result in checks.items():
    print(f"{check_name}: {'PASS' if result else 'FAIL'}")

print("\nOVERALL:", "PASS" if all(checks.values()) else "FAIL")