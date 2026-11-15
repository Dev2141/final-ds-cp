import pandas as pd
import numpy as np
import os

PRODUCTION_FILE = "nexusnet_worldwide_network_assets_14000.csv"
METADATA_FILE = "nexusnet_generation_metadata.csv"

OUTPUT_DIR = "processed_data"
os.makedirs(OUTPUT_DIR, exist_ok=True)

CUSTOM_NA_VALUES = [
    "", "#N/A", "#N/A N/A", "#NA", "-1.#IND", "-1.#QNAN", "-NaN", "-nan",
    "1.#IND", "1.#QNAN", "<NA>", "N/A", "NULL", "NaN", "None",
    "n/a", "nan", "null"
]

TELEMETRY_COLUMNS = [
    "Signal_Strength_dBm",
    "Latency_ms",
    "Packet_Loss_pct",
    "Throughput_Mbps",
    "Connected_Users",
    "Traffic_Load_pct",
    "Call_Drop_Rate_pct",
    "Resource_Utilization_pct"
]

CATEGORICAL_COLUMNS = [
    "Asset_Type",
    "Technology",
    "Continent",
    "Region"
]

def load_and_merge():
    production = pd.read_csv(
        PRODUCTION_FILE,
        na_values=CUSTOM_NA_VALUES,
        keep_default_na=False
    )

    metadata = pd.read_csv(
        METADATA_FILE,
        na_values=CUSTOM_NA_VALUES,
        keep_default_na=False
    )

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

    production = production.sort_values(
        ["Asset_ID", "Timestamp"]
    ).reset_index(drop=True)

    metadata = metadata.sort_values(
        ["Asset_ID", "Timestamp"]
    ).reset_index(drop=True)

    merged = production.merge(
        metadata,
        on=["Asset_ID", "Timestamp"],
        how="inner",
        validate="one_to_one",
        suffixes=("", "_meta")
    )

    return merged

def create_gateway_flag(df):
    df["Is_Network_Gateway"] = (
        df["Asset_Type"] == "Network Gateway"
    ).astype(int)

    return df

def create_time_features(df):
    df = df.copy()

    # UTC-based time features
    df["UTC_Hour"] = df["Timestamp"].dt.hour

    df["UTC_Hour_Sin"] = np.sin(
        2 * np.pi * df["UTC_Hour"] / 24
    )

    df["UTC_Hour_Cos"] = np.cos(
        2 * np.pi * df["UTC_Hour"] / 24
    )

    # Local-time features using each asset's timezone
    local_parts = []

    for timezone, group in df.groupby("Local_Timezone", sort=False):
        local_time = group["Timestamp"].dt.tz_convert(timezone)

        local_parts.append(
            pd.DataFrame({
                "Asset_ID": group["Asset_ID"].values,
                "Timestamp": group["Timestamp"].values,
                "Local_Hour": local_time.dt.hour.values,
                "Local_Date": local_time.dt.date.values
            })
        )

    local_time_df = pd.concat(local_parts, ignore_index=True)

    # Add local-time features directly by position.
    # This is safe because local_parts were created in the same row order as df.
    df["Local_Hour"] = local_time_df["Local_Hour"].values
    df["Local_Date"] = local_time_df["Local_Date"].values

    df["Local_Hour_Sin"] = np.sin(
        2 * np.pi * df["Local_Hour"] / 24
    )

    df["Local_Hour_Cos"] = np.cos(
        2 * np.pi * df["Local_Hour"] / 24
    )

    df["Is_Local_Peak_Hour"] = (
        df["Local_Hour"] == 20
    ).astype(int)

    df["Day_Of_Week"] = df["Timestamp"].dt.dayofweek

    return df

def create_lag_features(df):
    df = df.sort_values(["Asset_ID", "Timestamp"]).copy()

    for column in TELEMETRY_COLUMNS:
        df[f"{column}_lag_1"] = df.groupby("Asset_ID")[column].shift(1)
        df[f"{column}_lag_2"] = df.groupby("Asset_ID")[column].shift(2)

        df[f"{column}_delta_1"] = (
            df[column] - df[f"{column}_lag_1"]
        )

    return df

def create_rolling_features(df):
    df = df.sort_values(["Asset_ID", "Timestamp"]).copy()

    rolling_columns = [
        "Latency_ms",
        "Packet_Loss_pct",
        "Throughput_Mbps",
        "Connected_Users",
        "Traffic_Load_pct",
        "Call_Drop_Rate_pct",
        "Resource_Utilization_pct"
    ]

    for column in rolling_columns:
        shifted = df.groupby("Asset_ID")[column].shift(1)

        df[f"{column}_roll_mean_3"] = (
            shifted
            .groupby(df["Asset_ID"])
            .rolling(3, min_periods=1)
            .mean()
            .reset_index(level=0, drop=True)
        )

        df[f"{column}_roll_std_3"] = (
            shifted
            .groupby(df["Asset_ID"])
            .rolling(3, min_periods=1)
            .std()
            .reset_index(level=0, drop=True)
        )

    return df

def create_categorical_features(df):
    for column in CATEGORICAL_COLUMNS:
        dummies = pd.get_dummies(
            df[column],
            prefix=column,
            dummy_na=False
        )

        df = pd.concat(
            [df, dummies],
            axis=1
        )

    return df

def create_chronological_splits(df):
    train_mask = df["Timestamp"].dt.date <= pd.Timestamp("2026-11-05").date()
    validation_mask = df["Timestamp"].dt.date == pd.Timestamp("2026-11-06").date()
    test_mask = df["Timestamp"].dt.date >= pd.Timestamp("2026-11-07").date()

    df["Split"] = np.where(
        train_mask,
        "train",
        np.where(
            validation_mask,
            "validation",
            "test"
        )
    )

    return df

def create_modeling_dataset(df):
    target_column = "GT_Degradation_Next_6h"

    modeling_df = df[
        df[target_column].notna()
    ].copy()

    modeling_df[target_column] = modeling_df[target_column].astype(int)

    return modeling_df

def save_outputs(df, modeling_df):
    df.to_csv(
        os.path.join(OUTPUT_DIR, "nexusnet_feature_engineered_dataset.csv"),
        index=False
    )

    modeling_df.to_csv(
        os.path.join(OUTPUT_DIR, "nexusnet_modeling_ready_dataset.csv"),
        index=False
    )

def main():
    print("Loading and merging dataset...")

    df = load_and_merge()

    print(f"Merged dataset shape: {df.shape}")

    print("Creating gateway flag...")
    df = create_gateway_flag(df)

    print("Creating time features...")
    df = create_time_features(df)

    print("Creating lag features...")
    df = create_lag_features(df)

    print("Creating rolling features...")
    df = create_rolling_features(df)

    print("Creating categorical features...")
    df = create_categorical_features(df)

    print("Creating chronological splits...")
    df = create_chronological_splits(df)

    print("Creating modeling-ready dataset...")
    modeling_df = create_modeling_dataset(df)

    print("Saving outputs...")
    save_outputs(df, modeling_df)

    print("\nFeature-engineered dataset shape:")
    print(df.shape)

    print("\nModeling-ready dataset shape:")
    print(modeling_df.shape)

    print("\nSplit distribution:")
    print(df["Split"].value_counts())

    print("\nModeling-ready split distribution:")
    print(modeling_df["Split"].value_counts())

    print("\nTarget distribution:")
    print(modeling_df["GT_Degradation_Next_6h"].value_counts())

    print("\nPreprocessing complete.")

if __name__ == "__main__":
    main()