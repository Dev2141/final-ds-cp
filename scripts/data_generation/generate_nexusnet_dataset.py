"""
generate_nexusnet_dataset.py
----------------------------
Reproducible generator for NEXUSNET: AI-Powered Telecom Network Intelligence
and Decision-Support System synthetic dataset.

First run: supports --sample-only / design confirmation.
Full run: generates production CSV (14,000 rows, 17 cols) and metadata CSV (14,000 rows, 22 cols).
"""

import os
import sys
import json
import math
import argparse
from datetime import datetime, timezone
from zoneinfo import ZoneInfo
import numpy as np
import pandas as pd

CONFIG_PATH = os.path.join(os.path.dirname(__file__), "nexusnet_generation_config.json")

def load_config():
    with open(CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def get_diurnal_demand(local_hour: float, anchors: dict) -> float:
    """
    Cyclic linear interpolation across diurnal anchor points:
    02:00 -> 0.55, 08:00 -> 0.85, 14:00 -> 1.00, 20:00 -> 1.25
    """
    pts = [
        (2.0, anchors["02:00"]),
        (8.0, anchors["08:00"]),
        (14.0, anchors["14:00"]),
        (20.0, anchors["20:00"]),
        (26.0, anchors["02:00"])  # wrap around
    ]
    h = local_hour if local_hour >= 2.0 else local_hour + 24.0
    for i in range(len(pts) - 1):
        h0, m0 = pts[i]
        h1, m1 = pts[i + 1]
        if h0 <= h <= h1:
            fraction = (h - h0) / (h1 - h0)
            return m0 + fraction * (m1 - m0)
    return anchors["14:00"]

def build_asset_catalog(config, rng):
    """
    Generates 500 assets respecting continental, country, city,
    type, and technology constraints.
    """
    cities = config["geographic_allocation"]["cities"]
    asset_types_cfg = config["asset_types"]
    tech_cfg = config["technology_distribution"]["by_asset_type"]

    # Pre-allocate asset type pools
    type_pool = (
        ["Macro Cell Tower"] * 200 +
        ["Base Station"] * 150 +
        ["Small Cell"] * 100 +
        ["Network Gateway"] * 50
    )
    rng.shuffle(type_pool)

    # Pre-allocate city pool based on target counts
    city_pool = []
    for c in cities:
        city_pool.extend([c] * c["asset_count"])
    assert len(city_pool) == 500, f"Expected 500 city slots, got {len(city_pool)}"
    rng.shuffle(city_pool)

    # Technology allocation: Small Cells are 100% 5G NR.
    # Macro: 110 4G, 90 5G
    # Base Station: 90 4G, 60 5G
    # Gateway: 25 4G, 25 5G
    tech_subpools = {
        "Macro Cell Tower": ["4G LTE"] * 110 + ["5G NR"] * 90,
        "Base Station": ["4G LTE"] * 90 + ["5G NR"] * 60,
        "Small Cell": ["5G NR"] * 100,
        "Network Gateway": ["4G LTE"] * 25 + ["5G NR"] * 25
    }
    for k in tech_subpools:
        rng.shuffle(tech_subpools[k])

    assets = []
    for i in range(500):
        asset_id = f"NEX-{i+1:05d}"
        a_type = type_pool[i]
        c_info = city_pool[i]
        tech = tech_subpools[a_type].pop()

        # Slight spatial dispersion within metropolitan boundary
        lat_jitter = float(rng.uniform(-0.06, 0.06))
        lon_jitter = float(rng.uniform(-0.06, 0.06))
        lat = round(c_info["lat"] + lat_jitter, 5)
        lon = round(c_info["lon"] + lon_jitter, 5)

        # Baseline telemetry profile per asset
        base_cfg = config["telemetry_baselines"][a_type]
        if a_type != "Network Gateway":
            base_sig = float(rng.uniform(base_cfg["Signal_Strength_dBm"]["min"] + 5,
                                        base_cfg["Signal_Strength_dBm"]["max"] - 5))
            u_min = base_cfg["Connected_Users"]["min"]
            u_max = base_cfg["Connected_Users"]["max"]
            base_users = int(rng.uniform(u_min * 1.2, u_max * 0.85))
            u_ratio = (base_users - u_min) / max(1, (u_max - u_min))
            base_drop = float(rng.uniform(base_cfg["Call_Drop_Rate_pct"]["min"],
                                         base_cfg["Call_Drop_Rate_pct"]["max"]))
            # Baseline traffic load reflects user density on the cell
            l_min = base_cfg["Traffic_Load_pct"]["min"]
            l_max = base_cfg["Traffic_Load_pct"]["max"]
            base_load = float(l_min + u_ratio * (l_max - l_min) * 0.70 + rng.uniform(-4.0, 4.0))
            base_load = float(np.clip(base_load, l_min, l_max))
        else:
            base_sig = None
            base_users = 0
            base_drop = 0.0
            base_load = float(rng.uniform(base_cfg["Traffic_Load_pct"]["min"] + 10, base_cfg["Traffic_Load_pct"]["max"] - 15))

        base_lat = float(rng.uniform(base_cfg["Latency_ms"]["min"] + 5, base_cfg["Latency_ms"]["max"] - 15))
        base_loss = float(rng.uniform(base_cfg["Packet_Loss_pct"]["min"], base_cfg["Packet_Loss_pct"]["max"] * 0.7))
        base_tput = float(rng.uniform(base_cfg["Throughput_Mbps"]["min"] + 30, base_cfg["Throughput_Mbps"]["max"] - 50))
        base_util = float(rng.uniform(base_cfg["Resource_Utilization_pct"]["min"] + 10, base_cfg["Resource_Utilization_pct"]["max"] - 15))

        assets.append({
            "Asset_ID": asset_id,
            "Asset_Type": a_type,
            "Continent": c_info["continent"],
            "Country": c_info["country"],
            "City": c_info["city"],
            "Region": c_info["region"],
            "Latitude": lat,
            "Longitude": lon,
            "Technology": tech,
            "Local_Timezone": c_info["timezone"],
            "Criticality_Weight": asset_types_cfg[a_type]["criticality_weight"],
            "baseline": {
                "Signal_Strength_dBm": base_sig,
                "Latency_ms": base_lat,
                "Packet_Loss_pct": base_loss,
                "Throughput_Mbps": base_tput,
                "Connected_Users": base_users,
                "Traffic_Load_pct": base_load,
                "Call_Drop_Rate_pct": base_drop,
                "Resource_Utilization_pct": base_util
            }
        })
    return assets

def schedule_incidents(config, assets, rng):
    """
    Schedules non-overlapping incident episodes per asset.
    Target: ~1.2 episodes per asset (total ~600), durations 1-5,
    yielding ~9-11% incident-active observations across the 14,000 readings.
    """
    inc_cfg = config["incident_generation"]
    durations = [1, 2, 3, 4, 5]
    duration_probs = [inc_cfg["duration_distribution"][str(d)] for d in durations]

    causes = list(inc_cfg["cause_distribution"].keys())
    cause_probs = list(inc_cfg["cause_distribution"].values())

    rec_profiles = list(inc_cfg["recovery_profile_distribution"].keys())
    rec_probs = list(inc_cfg["recovery_profile_distribution"].values())

    pos_mult_table = inc_cfg["severity_position_multipliers"]
    beta_a = inc_cfg["severity_beta_params"]["alpha"]
    beta_b = inc_cfg["severity_beta_params"]["beta"]
    beta_offset = inc_cfg["severity_beta_params"]["offset"]
    beta_scale = inc_cfg["severity_beta_params"]["scale"]

    episodes = []
    # episode_map[(asset_idx, obs_idx)] -> episode dict
    incident_grid = {}

    incident_counter = 1

    # Calibrate per-asset episode count to achieve ~600 episodes
    # Target 600 episodes across 500 assets: ~40% have 1 episode, 40% have 2 episodes, 20% have 0 or 1
    # We sample candidates and pack without overlapping
    for a_idx, asset in enumerate(assets):
        # Target ~1.2 episodes on average
        num_episodes = rng.choice([0, 1, 2, 3], p=[0.16, 0.50, 0.32, 0.02])
        occupied = set()

        for _ in range(num_episodes):
            dur = int(rng.choice(durations, p=duration_probs))
            # Find eligible start positions that don't overlap
            possible_starts = [t for t in range(28) if not any(t + k in occupied for k in range(dur)) and t + dur <= 28]
            # Also allow boundary-crossing/unresolved at the dataset end (e.g. t + dur can reach up to 28)
            # If t + dur > 28, it gets truncated at index 27 (boundary truncation)
            extended_starts = [t for t in range(24, 28) if not any(t + k in occupied for k in range(min(dur, 28 - t)))]
            all_starts = list(set(possible_starts + extended_starts))
            if not all_starts:
                continue

            start_t = int(rng.choice(all_starts))
            actual_dur = min(dur, 28 - start_t)
            for k in range(actual_dur):
                occupied.add(start_t + k)

            cause = rng.choice(causes, p=cause_probs)
            rec_profile = rng.choice(rec_profiles, p=rec_probs)
            peak_sev = float(beta_offset + beta_scale * rng.beta(beta_a, beta_b))

            # Multipliers
            multipliers = pos_mult_table[str(dur)]

            # Resolution outcome
            is_at_final = (start_t + actual_dur >= 28)
            if is_at_final:
                res_outcome = "Unresolved_Within_Observation_Window"
                res_success = 0
                time_to_recovery = None
            elif rec_profile == "Persistent_Degradation":
                res_outcome = "Persistent_Degradation"
                res_success = 0
                time_to_recovery = None
            elif rec_profile == "Partial_Recovery":
                res_outcome = "Partially_Recovered"
                res_success = 0
                time_to_recovery = None
            elif rec_profile == "Immediate_Recovery":
                res_outcome = "Auto_Recovered"
                res_success = 1
                time_to_recovery = actual_dur
            else: # Gradual_Recovery
                res_outcome = "Resolved_After_Investigation"
                res_success = 1
                time_to_recovery = actual_dur + 1

            ep_id = f"INC-{incident_counter:05d}"
            incident_counter += 1

            episode = {
                "Incident_ID": ep_id,
                "Asset_ID": asset["Asset_ID"],
                "Incident_Cause": cause,
                "Start_Obs": start_t,
                "Duration": actual_dur,
                "Original_Duration": dur,
                "Peak_Severity": peak_sev,
                "Recovery_Profile": rec_profile,
                "Resolution_Outcome": res_outcome,
                "Resolution_Success": res_success,
                "Time_To_Recovery_Readings": time_to_recovery,
                "Multipliers": multipliers
            }
            episodes.append(episode)

            for step in range(actual_dur):
                t = start_t + step
                # Severity for this position
                mult = multipliers[step] if step < len(multipliers) else multipliers[-1]
                obs_sev = peak_sev * mult
                incident_grid[(a_idx, t)] = {
                    "episode": episode,
                    "step": step,
                    "Observation_Severity": obs_sev
                }

    return episodes, incident_grid

def schedule_novel_anomalies(config, incident_grid, rng):
    """
    Schedules ~400 novel anomaly observations (~2.86% of 14,000).
    Decoupled from known incidents (mostly non-overlapping).
    """
    targets = config["novel_anomaly_generation"]["type_targets"]
    anomaly_grid = {}

    all_cells = [(a, t) for a in range(500) for t in range(28)]
    rng.shuffle(all_cells)

    type_counts = {k: 0 for k in targets}
    cell_idx = 0

    for a_type, target_count in targets.items():
        while type_counts[a_type] < target_count and cell_idx < len(all_cells):
            cell = all_cells[cell_idx]
            cell_idx += 1
            # 95% of novel anomalies on non-incident rows to ensure clean independence
            if cell in incident_grid and rng.uniform() > 0.05:
                continue
            anomaly_grid[cell] = a_type
            type_counts[a_type] += 1

    return anomaly_grid

def generate_nexusnet_data(sample_only=False):
    """
    Master generation procedure.
    If sample_only is True, returns dataframes without writing full 14k files.
    """
    config = load_config()
    rng = np.random.default_rng(config["dataset_dimensions"]["random_seed"])

    assets = build_asset_catalog(config, rng)
    timestamps = config["timestamp_schedule"]
    anchors = config["diurnal_demand_anchors"]

    episodes, incident_grid = schedule_incidents(config, assets, rng)
    anomaly_grid = schedule_novel_anomalies(config, incident_grid, rng)

    prod_rows = []
    meta_rows = []

    noise_cfg = config["measurement_noise"]
    bounds_cfg = config["physical_bounds"]

    for a_idx, asset in enumerate(assets):
        asset_id = asset["Asset_ID"]
        a_type = asset["Asset_Type"]
        base = asset["baseline"]
        tz_name = asset["Local_Timezone"]
        zone = ZoneInfo(tz_name)

        prev_incident_active = 0
        recovery_tail_counter = 0
        last_episode = None

        for t_idx, ts_str in enumerate(timestamps):
            # Parse timestamp to UTC datetime and convert to local time
            dt_utc = datetime.strptime(ts_str, "%Y-%m-%d %H:%M:%S UTC").replace(tzinfo=timezone.utc)
            dt_local = dt_utc.astimezone(zone)
            local_hour = dt_local.hour + dt_local.minute / 60.0

            demand_mult = get_diurnal_demand(local_hour, anchors)
            peak_hour = 1 if demand_mult >= 1.15 else 0

            # Check incident state
            is_incident = (a_idx, t_idx) in incident_grid
            inc_info = incident_grid.get((a_idx, t_idx), None)

            # Ground truth next targets
            if t_idx < 27:
                next_is_incident = (a_idx, t_idx + 1) in incident_grid
                gt_deg_next = 1 if next_is_incident else 0
                if not is_incident and next_is_incident:
                    # New incident begins at t+1 if step == 0
                    next_inc_info = incident_grid.get((a_idx, t_idx + 1))
                    gt_inc_next = 1 if next_inc_info["step"] == 0 else 0
                else:
                    gt_inc_next = 0
            else:
                gt_deg_next = None
                gt_inc_next = None

            # Novel anomaly check
            is_anomaly = (a_idx, t_idx) in anomaly_grid
            anomaly_type = anomaly_grid.get((a_idx, t_idx), "None")
            gt_novel_anomaly = 1 if is_anomaly else 0

            # Incident metadata fields
            if is_incident:
                ep = inc_info["episode"]
                last_episode = ep
                inc_id = ep["Incident_ID"]
                inc_cause = ep["Incident_Cause"]
                obs_sev = inc_info["Observation_Severity"]
                if obs_sev >= 0.70:
                    inc_sev_cat = "Critical"
                    sev_score = 1.00
                elif obs_sev >= 0.40:
                    inc_sev_cat = "Major"
                    sev_score = 0.60
                else:
                    inc_sev_cat = "Minor"
                    sev_score = 0.25
                inc_active = 1
                recovery_tail_counter = 0
            else:
                inc_id = "None"
                inc_cause = "None"
                inc_sev_cat = "None"
                inc_active = 0
                obs_sev = 0.0
                if gt_novel_anomaly == 1 or gt_inc_next == 1:
                    sev_score = 0.25
                else:
                    sev_score = 0.00

            # Compute Telemetry
            # Start from asset baseline modulated by local demand
            if a_type != "Network Gateway":
                sig = base["Signal_Strength_dBm"]
                users = int(base["Connected_Users"] * demand_mult)
                drop = base["Call_Drop_Rate_pct"]
            else:
                sig = None
                users = 0
                drop = 0.0

            lat = base["Latency_ms"] * (0.85 + 0.15 * demand_mult)
            loss = base["Packet_Loss_pct"]
            tput = base["Throughput_Mbps"] * demand_mult
            load = min(100.0, base["Traffic_Load_pct"] * demand_mult)
            util = min(100.0, base["Resource_Utilization_pct"] * (0.80 + 0.20 * demand_mult))

            # Apply Incident Degradation Effects
            if is_incident:
                if inc_cause == "Congestion":
                    load += obs_sev * 32.0
                    util += obs_sev * 28.0
                    lat += obs_sev * 110.0
                    loss += obs_sev * 3.2
                    if users > 0:
                        users = int(users * (1.0 + obs_sev * 0.35))
                    tput *= max(0.25, 1.0 - obs_sev * 0.35)
                elif inc_cause == "Radio_Frequency_Degradation":
                    if sig is not None:
                        sig -= obs_sev * 22.0
                    drop += obs_sev * 6.0
                    loss += obs_sev * 2.5
                    tput *= max(0.20, 1.0 - obs_sev * 0.48)
                elif inc_cause == "Backhaul_Degradation":
                    lat += obs_sev * 230.0
                    loss += obs_sev * 7.5
                    tput *= max(0.12, 1.0 - obs_sev * 0.60)
                elif inc_cause == "Hardware_Resource_Stress":
                    util += obs_sev * 40.0
                    lat += obs_sev * 80.0
                    loss += obs_sev * 1.8
                    tput *= max(0.30, 1.0 - obs_sev * 0.28)
                elif inc_cause == "Packet_Loss_Degradation":
                    loss += obs_sev * 11.5
                    tput *= max(0.15, 1.0 - obs_sev * 0.55)
                    lat += obs_sev * 42.0

            # Recovery effects immediately after incident
            elif prev_incident_active == 1 and last_episode:
                if last_episode["Recovery_Profile"] == "Gradual_Recovery":
                    recovery_tail_counter = 1
                    lat += 25.0
                    loss += 0.8
                    util += 10.0
                elif last_episode["Recovery_Profile"] == "Partial_Recovery":
                    # Retains persistent mild deficit
                    lat += 20.0
                    loss += 0.6
                elif last_episode["Recovery_Profile"] == "Persistent_Degradation":
                    lat += 45.0
                    loss += 1.5
                    util += 15.0

            # Apply Novel Anomaly Perturbations
            if is_anomaly:
                if anomaly_type == "Multivariate_Pattern_Anomaly":
                    if sig is not None:
                        sig = -65.0  # strong signal
                    loss += 9.5
                    lat += 260.0
                    load = max(5.0, load * 0.3)
                elif anomaly_type == "Sudden_Measurement_Shift":
                    lat += 320.0
                    tput = max(2.0, tput * 0.15)
                elif anomaly_type == "Unusual_Correlation_Break":
                    if users > 0:
                        users = min(12000, int(users * 1.9))
                    load = 4.5
                    tput = 1.2
                elif anomaly_type == "Intermittent_Anomaly":
                    loss += 14.0
                    lat += 180.0

            # Add Small Measurement Noise
            if sig is not None:
                sig += float(rng.uniform(noise_cfg["Signal_Strength_dBm"]["range"][0],
                                        noise_cfg["Signal_Strength_dBm"]["range"][1]))
                sig = round(float(np.clip(sig, bounds_cfg["Signal_Strength_dBm"]["min"],
                                         bounds_cfg["Signal_Strength_dBm"]["max"])), 2)

            lat += float(rng.uniform(noise_cfg["Latency_ms"]["range"][0],
                                    noise_cfg["Latency_ms"]["range"][1]))
            lat = round(float(np.clip(lat, bounds_cfg["Latency_ms"]["min"],
                                     bounds_cfg["Latency_ms"]["max"])), 2)

            loss += float(rng.uniform(noise_cfg["Packet_Loss_pct"]["range"][0],
                                     noise_cfg["Packet_Loss_pct"]["range"][1]))
            loss = round(float(np.clip(loss, bounds_cfg["Packet_Loss_pct"]["min"],
                                      bounds_cfg["Packet_Loss_pct"]["max"])), 3)

            tput *= (1.0 + float(rng.uniform(noise_cfg["Throughput_Mbps_pct"]["range"][0],
                                            noise_cfg["Throughput_Mbps_pct"]["range"][1])))
            tput = round(float(np.clip(tput, bounds_cfg["Throughput_Mbps"]["min"],
                                      bounds_cfg["Throughput_Mbps"]["max"])), 2)

            if users > 0:
                users = int(users * (1.0 + float(rng.uniform(noise_cfg["Connected_Users_pct"]["range"][0],
                                                            noise_cfg["Connected_Users_pct"]["range"][1]))))
                users = int(np.clip(users, bounds_cfg["Connected_Users"]["min"], bounds_cfg["Connected_Users"]["max"]))
            else:
                users = 0

            load += float(rng.uniform(noise_cfg["Traffic_Load_pct"]["range"][0],
                                     noise_cfg["Traffic_Load_pct"]["range"][1]))
            load = round(float(np.clip(load, bounds_cfg["Traffic_Load_pct"]["min"],
                                      bounds_cfg["Traffic_Load_pct"]["max"])), 2)

            if a_type != "Network Gateway":
                drop += float(rng.uniform(noise_cfg["Call_Drop_Rate_pct"]["range"][0],
                                         noise_cfg["Call_Drop_Rate_pct"]["range"][1]))
                drop = round(float(np.clip(drop, bounds_cfg["Call_Drop_Rate_pct"]["min"],
                                          bounds_cfg["Call_Drop_Rate_pct"]["max"])), 3)
            else:
                drop = 0.0

            util += float(rng.uniform(noise_cfg["Resource_Utilization_pct"]["range"][0],
                                     noise_cfg["Resource_Utilization_pct"]["range"][1]))
            util = round(float(np.clip(util, bounds_cfg["Resource_Utilization_pct"]["min"],
                                      bounds_cfg["Resource_Utilization_pct"]["max"])), 2)

            # Operating Scenario derivation
            if is_incident:
                if inc_cause == "Congestion":
                    scenario = "Traffic_Surge"
                    scen_desc = "Elevated traffic load and user congestion exceeding nominal throughput limits"
                else:
                    scenario = "High_Demand" if demand_mult >= 1.10 else "Normal_Operation"
                    scen_desc = "Incident active causing component telemetry degradation during standard operational cycles"
            elif recovery_tail_counter > 0:
                scenario = "Incident_Recovery"
                scen_desc = "Post-incident subsystem stabilization and telemetry normalization"
            elif demand_mult >= 1.15:
                scenario = "High_Demand"
                scen_desc = "Elevated user connection density during local peak hours"
            elif demand_mult <= 0.65:
                scenario = "Low_Demand"
                scen_desc = "Reduced traffic volume during off-peak night hours"
            elif t_idx in (2, 6, 14) and a_idx % 25 == 0:
                scenario = "Maintenance_Window"
                scen_desc = "Scheduled off-peak administrative diagnostic or firmware update window"
            else:
                scenario = "Normal_Operation"
                scen_desc = "Routine nominal baseline operation with standard traffic dynamics"

            # Priority Score Calculation
            # User Impact Proxy: Connected_Users / 12000 clipped [0, 1]
            user_impact_proxy = min(1.0, max(0.0, users / 12000.0))
            crit_weight = asset["Criticality_Weight"]
            p_score = round(0.45 * sev_score + 0.35 * user_impact_proxy + 0.20 * crit_weight, 4)
            p_score = min(1.0, max(0.0, p_score))

            # Recommendations
            if is_incident:
                if inc_cause == "Congestion":
                    rec_cat = "Capacity_Investigation"
                    rec_act = "Check traffic distribution, resource utilization, and capacity; consider load balancing if utilization remains high."
                elif inc_cause == "Radio_Frequency_Degradation":
                    rec_cat = "Radio_Coverage_Investigation"
                    rec_act = "Inspect radio coverage, signal quality, interference, and call-drop pattern."
                elif inc_cause == "Backhaul_Degradation":
                    rec_cat = "Backhaul_Investigation"
                    rec_act = "Check backhaul connectivity, routing, transport links, and packet-loss pattern."
                elif inc_cause == "Hardware_Resource_Stress":
                    rec_cat = "Hardware_Resource_Investigation"
                    rec_act = "Inspect hardware health, resource utilization, and recent configuration or maintenance history."
                elif inc_cause == "Packet_Loss_Degradation":
                    rec_cat = "Backhaul_Investigation"
                    rec_act = "Investigate packet-loss source, transport path, and effective throughput."
                else:
                    rec_cat = "Monitor_For_Change"
                    rec_act = "Monitor this asset closely."

                if inc_sev_cat == "Critical" or p_score >= 0.70:
                    urgency = "Critical"
                elif inc_sev_cat == "Major" or p_score >= 0.50:
                    urgency = "High"
                else:
                    urgency = "Medium"

            elif is_anomaly:
                rec_cat = "Data_Quality_Review"
                rec_act = "Validate measurement quality and monitor the next observation."
                urgency = "Medium" if p_score >= 0.40 else "Low"

            elif gt_inc_next == 1:
                rec_cat = "Monitor_For_Change"
                rec_act = "Monitor this asset closely; a new incident is scheduled to begin at the next observation."
                urgency = "Medium"

            else:
                rec_cat = "No_Action_Required"
                rec_act = "Continue routine monitoring."
                urgency = "Low"

            # Resolution outcome fields
            if is_incident:
                res_outcome = ep["Resolution_Outcome"]
                res_success = ep["Resolution_Success"]
                ttr = ep["Time_To_Recovery_Readings"]
            else:
                res_outcome = "None"
                res_success = None
                ttr = None

            # Production row: 17 columns exactly
            prod_rows.append({
                "Asset_ID": asset_id,
                "Asset_Type": a_type,
                "Continent": asset["Continent"],
                "Country": asset["Country"],
                "City": asset["City"],
                "Region": asset["Region"],
                "Latitude": asset["Latitude"],
                "Longitude": asset["Longitude"],
                "Signal_Strength_dBm": sig,
                "Latency_ms": lat,
                "Packet_Loss_pct": loss,
                "Throughput_Mbps": tput,
                "Connected_Users": users,
                "Traffic_Load_pct": load,
                "Call_Drop_Rate_pct": drop,
                "Resource_Utilization_pct": util,
                "Timestamp": ts_str
            })

            # Metadata row: 22 columns exactly
            meta_rows.append({
                "Asset_ID": asset_id,
                "Timestamp": ts_str,
                "Operating_Scenario": scenario,
                "Scenario_Description": scen_desc,
                "Technology": asset["Technology"],
                "Local_Timezone": tz_name,
                "Incident_ID": inc_id,
                "Incident_Cause": inc_cause,
                "Incident_Severity": inc_sev_cat,
                "Incident_Active": inc_active,
                "GT_Incident_Next_6h": gt_inc_next,
                "GT_Degradation_Next_6h": gt_deg_next,
                "GT_Novel_Anomaly": gt_novel_anomaly,
                "Novel_Anomaly_Type": anomaly_type,
                "Peak_Hour": peak_hour,
                "Priority_Score": p_score,
                "Recommended_Action_Category": rec_cat,
                "Recommended_Action": rec_act,
                "Recommended_Urgency": urgency,
                "Resolution_Outcome": res_outcome,
                "Resolution_Success": res_success,
                "Time_To_Recovery_Readings": ttr
            })

            prev_incident_active = inc_active

    df_prod = pd.DataFrame(prod_rows)
    df_meta = pd.DataFrame(meta_rows)

    # Convert nullable integer / numeric columns in metadata cleanly
    # For CSV writing: float for nullable numeric or empty string
    return df_prod, df_meta, episodes

def export_samples(df_prod, df_meta):
    """
    Exports representative sample files:
      - sample_production_rows.csv (10 rows, 17 cols)
      - sample_metadata_rows.csv (10 rows, 22 cols)
      - sample_asset_histories.csv (84 rows: 3 complete 28-obs histories)
    """
    sample_indices = [0, 28, 56, 84, 112, 140, 168, 196, 224, 252]
    s_prod = df_prod.iloc[sample_indices].copy()
    s_meta = df_meta.iloc[sample_indices].copy()

    s_prod_path = "sample_production_rows.csv"
    s_meta_path = "sample_metadata_rows.csv"
    s_prod.to_csv(s_prod_path, index=False)
    s_meta.to_csv(s_meta_path, index=False)
    print(f"Written sample production rows: {s_prod_path} ({len(s_prod)} rows)")
    print(f"Written sample metadata rows: {s_meta_path} ({len(s_meta)} rows)")

    # Asset histories: NEX-00009 (normal), NEX-00004 (recovered), NEX-00011 (unresolved)
    hist_assets = ["NEX-00009", "NEX-00004", "NEX-00011"]
    h_prod = df_prod[df_prod["Asset_ID"].isin(hist_assets)].copy()
    h_meta = df_meta[df_meta["Asset_ID"].isin(hist_assets)].copy()
    h_comb = pd.merge(h_prod, h_meta, on=["Asset_ID", "Timestamp"])

    h_path = "sample_asset_histories.csv"
    h_comb.to_csv(h_path, index=False)
    print(f"Written sample asset histories: {h_path} ({len(h_comb)} rows)")

def run_sample_and_verify():
    """Executes generator, exports samples, and validates key distributions."""
    print("Executing in-memory dataset generation (Seed 42)...")
    df_prod, df_meta, episodes = generate_nexusnet_data(sample_only=True)
    export_samples(df_prod, df_meta)

    print(f"Generated {len(df_prod)} production rows across {df_prod['Asset_ID'].nunique()} assets.")
    print(f"Total scheduled episodes: {len(episodes)}")

    active_rows = df_meta["Incident_Active"].sum()
    active_pct = (active_rows / len(df_meta)) * 100.0
    print(f"Incident Active Rows: {active_rows} / {len(df_meta)} ({active_pct:.2f}%) [Target: 9-11%, Acceptable: 8-12%]")

    novel_rows = df_meta["GT_Novel_Anomaly"].sum()
    novel_pct = (novel_rows / len(df_meta)) * 100.0
    print(f"Novel Anomaly Rows: {novel_rows} ({novel_pct:.2f}%) [Target: ~400 / 2.86%]")

    # Check Small Cell 5G rule
    small_cells = df_meta[df_meta["Asset_ID"].isin(df_prod[df_prod["Asset_Type"] == "Small Cell"]["Asset_ID"])]
    tech_sc = small_cells["Technology"].unique()
    print(f"Small Cell Technology: {tech_sc} (Must be strictly ['5G NR'])")

    # Check overall Tech
    asset_tech = df_meta.groupby("Asset_ID")["Technology"].first().value_counts()
    print("Asset Technology Distribution:\n", asset_tech)

    # Check Gateway missing signal
    gw_assets = df_prod[df_prod["Asset_Type"] == "Network Gateway"]
    gw_sig_nulls = gw_assets["Signal_Strength_dBm"].isna().sum()
    gw_users_zeros = (gw_assets["Connected_Users"] == 0).sum()
    print(f"Gateway Null Signal Strength: {gw_sig_nulls} / {len(gw_assets)} (Must be 100%)")
    print(f"Gateway Zero Connected Users: {gw_users_zeros} / {len(gw_assets)} (Must be 100%)")

    # Check Final Observation Nulls
    final_obs = df_meta[df_meta["Timestamp"] == "2026-11-08 20:00:00 UTC"]
    null_deg = final_obs["GT_Degradation_Next_6h"].isna().sum()
    null_inc = final_obs["GT_Incident_Next_6h"].isna().sum()
    print(f"Final Obs Null GT_Degradation_Next_6h: {null_deg} / {len(final_obs)} (Must be 500)")
    print(f"Final Obs Null GT_Incident_Next_6h: {null_inc} / {len(final_obs)} (Must be 500)")

    return df_prod, df_meta, episodes

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="NEXUSNET Dataset Generator")
    parser.add_argument("--samples-only", action="store_true", help="Generate only sample CSV files")
    parser.add_argument("--dry-run", action="store_true", help="Run in-memory verification without writing full files")
    args = parser.parse_args()

    if args.samples_only:
        print("Generating and exporting sample files only...")
        df_prod, df_meta, episodes = generate_nexusnet_data(sample_only=True)
        export_samples(df_prod, df_meta)
    elif args.dry_run:
        print("Running in design-verification / sample-check mode...")
        run_sample_and_verify()
    else:
        print("Generating full dataset and writing production, metadata, and sample CSV files...")
        df_prod, df_meta, episodes = generate_nexusnet_data(sample_only=False)
        prod_path = "nexusnet_worldwide_network_assets_14000.csv"
        meta_path = "nexusnet_generation_metadata.csv"
        df_prod.to_csv(prod_path, index=False)
        df_meta.to_csv(meta_path, index=False)
        print(f"Written: {prod_path} ({len(df_prod)} rows)")
        print(f"Written: {meta_path} ({len(df_meta)} rows)")
        export_samples(df_prod, df_meta)
