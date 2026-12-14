from pathlib import Path
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
from scipy.stats import wilcoxon, mannwhitneyu

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
RESULTS_DIR = ROOT / "analysis" / "results"
FIGURES_DIR = RESULTS_DIR / "figures"

RESULTS_DIR.mkdir(parents=True, exist_ok=True)
FIGURES_DIR.mkdir(parents=True, exist_ok=True)

LAYOUTS = ["unified", "side-by-side"]

EXPECTED_TASKS = 16
EXPECTED_PER_LAYOUT = 8

# Read CSV files 
csv_files = list(DATA_DIR.glob("*.csv"))

if not csv_files:
    raise FileNotFoundError("No CSV files found in data/")
required_columns = ["participant", "track", "part", "layout", "task", "modification", "answer_correct", "time_seconds", "switched_tab", "age", "gender", "occupation", "programming_years", "diff_experience", "preferred_layout", "comments"]
dataframes = []

for file in csv_files:
    df = pd.read_csv(file)

    missing = set(required_columns) - set(df.columns)

    if missing:
        raise ValueError(f"{file.name} is missing columns: {missing}")
    dataframes.append(df[required_columns])

data = pd.concat(dataframes, ignore_index=True)

print("\nFILES READ:", len(csv_files))
print("TOTAL TASK RESPONSES:", len(data))
print("TOTAL PARTICIPANTS:", data["participant"].nunique())

# Clean and validate collected data
data = data.copy()

# Standardize text columns
text_columns = ["participant", "track", "layout", "task", "modification", "answer_correct", "switched_tab", "age", "gender", "occupation", "diff_experience", "preferred_layout"]

for col in text_columns:
    data[col] = data[col].astype("string").str.strip().str.lower()

#Convert to numbers if they have been read as strings
data["time_seconds"] = pd.to_numeric(data["time_seconds"], errors="coerce")
data["part"] = pd.to_numeric(data["part"], errors="coerce")

data["programming_years"] = (data["programming_years"].astype("string").str.strip().replace("", pd.NA))

# Is value valid?
valid_layouts = ["unified", "side-by-side"]
valid_tracks = ["code", "text"]

if not data["layout"].isin(valid_layouts).all():
    raise ValueError("Unexpected layout values found.")

if not data["track"].isin(valid_tracks).all():
    raise ValueError("Unexpected track values found.")

if not data["answer_correct"].isin(["yes", "no"]).all():
    raise ValueError("Unexpected answer_correct values found.")

if not data["modification"].isin(["correct", "incorrect"]).all():
    raise ValueError("Unexpected modification values found.")

# Remove rows without a valid response time
invalid_times = (data["time_seconds"].isna() | (data["time_seconds"] <= 0))
print("ROWS WITH INVALID TIMES:", invalid_times.sum())
data = data.loc[~invalid_times].copy()

# Convert correctness to numerical values
data["correct_value"] = (data["answer_correct"] == "yes").astype(int)
data["accuracy_percent"] = data["correct_value"] * 100

# Check for duplicate task responses
duplicates = data.duplicated(subset=["participant", "task"], keep=False)

if duplicates.any():
    raise ValueError("Duplicate participant-task responses found. Inspect the original CSV files before continuing.")

#Check if participant completed all tasks
completion = data.groupby("participant").agg(
    track=("track", "first"),
    total_tasks=("task", "count"),
    unique_tasks=("task", "nunique"),
    layout_count=("layout", "nunique"),
    side_by_side_tasks=("layout",lambda x: (x == "side-by-side").sum()),
    unified_tasks=("layout",lambda x: (x == "unified").sum())
)

completion["complete"] = ((completion["total_tasks"] == EXPECTED_TASKS) & (completion["unique_tasks"] == EXPECTED_TASKS)
    & (completion["layout_count"] == 2) & (completion["side_by_side_tasks"] == EXPECTED_PER_LAYOUT) & (completion["unified_tasks"] == EXPECTED_PER_LAYOUT)
)

print("\nPARTICIPANT COMPLETION:")
print(completion)

completion.to_csv(RESULTS_DIR / "participant_completion.csv")
complete_ids = completion.index[completion["complete"]].tolist()
incomplete_ids = completion.index[~completion["complete"]].tolist()

print("\nCOMPLETE PARTICIPANTS:", len(complete_ids))
print("INCOMPLETE PARTICIPANTS:", len(incomplete_ids))

data.to_csv(RESULTS_DIR / "cleaned_data.csv",index=False)
analysis_data = data[data["participant"].isin(complete_ids)].copy()

if len(complete_ids) == 0:
    raise ValueError("No complete participant sessions found.")


# Accuracy: percentage of correct answers in each layout
accuracy = (analysis_data.groupby(["participant", "track", "layout"])["correct_value"].mean().mul(100).reset_index(name="accuracy"))

# Speed: median response time for correct answers only
correct_responses = analysis_data[analysis_data["correct_value"] == 1]

response_times = (correct_responses.groupby(["participant", "track", "layout"])["time_seconds"].median().reset_index(name="median_time"))
accuracy.to_csv(RESULTS_DIR / "participant_accuracy.csv",index=False)
response_times.to_csv(RESULTS_DIR / "participant_response_times.csv",index=False)


def calculate_summary(df, group_columns, value_column):
    rows = []
    for keys, group in df.groupby(group_columns):
        values = group[value_column].dropna()
        if len(values) == 0:
            continue

        if not isinstance(keys, tuple):
            keys = (keys,)

        row = dict(zip(group_columns, keys))
        row.update({
            "n": len(values),
            "minimum": values.min(),
            "Q1": values.quantile(0.25),
            "median": values.median(),
            "Q3": values.quantile(0.75),
            "maximum": values.max(),
            "mean": values.mean(),
            "standard_deviation": values.std()
        })
        rows.append(row)
    return pd.DataFrame(rows)

accuracy_summary = calculate_summary(accuracy,["track", "layout"],"accuracy")
time_summary = calculate_summary(response_times,["track", "layout"],"median_time")
accuracy_summary["measurement"] = "accuracy_percent"
time_summary["measurement"] = "median_correct_response_time_seconds"
summary = pd.concat([accuracy_summary, time_summary],ignore_index=True)
summary.to_csv(RESULTS_DIR / "summary_statistics.csv",index=False)

print("\nDESCRIPTIVE STATISTICS:")
print(summary.round(2))


def bootstrap_ci(differences, repetitions=10000):
    rng = np.random.default_rng(42)
    differences = np.asarray(differences)
    estimates = []
    for _ in range(repetitions):
        sample = rng.choice(differences,size=len(differences),replace=True)
        estimates.append(np.mean(sample))
    return (np.percentile(estimates, 2.5),np.percentile(estimates, 97.5))


def compare_layouts(df,value_column,measurement,track_name):
    pivot = df.pivot(index="participant", columns="layout", values=value_column)
    if not all(layout in pivot.columns for layout in LAYOUTS):
        return None
    
    pivot = pivot[LAYOUTS].dropna() #participant with both layouts

    if len(pivot) < 2:
        return None

    differences = (pivot["unified"] - pivot["side-by-side"]).to_numpy()
    statistic, p_value = wilcoxon(pivot["unified"],pivot["side-by-side"],alternative="two-sided")
    ci_low, ci_high = bootstrap_ci(differences)
    
    return {
        "measurement": measurement,
        "track": track_name,
        "participants": len(pivot),
        "mean_difference_unified_minus_side_by_side": differences.mean(),
        "median_difference": np.median(differences),
        "confidence_interval_95_lower": ci_low,
        "confidence_interval_95_upper": ci_high,
        "wilcoxon_statistic": statistic,
        "p_value": p_value
    }

test_results = []

for track_name in ["all", "code", "text"]:
    if track_name == "all":
        accuracy_group = accuracy
        time_group = response_times
    else:
        accuracy_group = accuracy[accuracy["track"] == track_name]
        time_group = response_times[response_times["track"] == track_name]

    for df, column, measurement in [(accuracy_group, "accuracy", "accuracy"),(time_group, "median_time", "response_time")]:
        result = compare_layouts(df,column,measurement,track_name)
        if result is not None:
            test_results.append(result)


tests = pd.DataFrame(test_results)
tests.to_csv(RESULTS_DIR / "statistical_tests.csv",index=False)

print("\nSTATISTICAL TESTS:")
print(tests.round(4))


# H3: Compare the layout effect between code and text tracks

def compare_track_differences(df, value_column, measurement):
    pivot = df.pivot(index="participant", columns="layout", values=value_column)
    pivot = pivot[LAYOUTS].dropna()
    differences = pivot["unified"] - pivot["side-by-side"]
    participant_tracks = (df[["participant", "track"]].drop_duplicates(subset=["participant"]).set_index("participant"))
    comparison = pd.DataFrame({"difference": differences}).join(participant_tracks)
    code_differences = comparison.loc[comparison["track"] == "code", "difference"]
    text_differences = comparison.loc[comparison["track"] == "text", "difference"]
    statistic, p_value = mannwhitneyu(code_differences, text_differences, alternative="two-sided")

    return {
        "measurement": measurement,
        "code_participants": len(code_differences),
        "text_participants": len(text_differences),
        "code_mean_difference": code_differences.mean(),
        "text_mean_difference": text_differences.mean(),
        "mann_whitney_statistic": statistic,
        "p_value": p_value
    }

interaction_results = []
for df, column, measurement in [(accuracy, "accuracy", "accuracy"), (response_times, "median_time", "response_time")]:

    result = compare_track_differences(df, column, measurement)
    interaction_results.append(result)

interaction_tests = pd.DataFrame(interaction_results)

interaction_tests.to_csv(RESULTS_DIR / "interaction_tests.csv", index=False)

print("\nH3: COMPARISON OF LAYOUT DIFFERENCES BETWEEN TRACKS:")
print(interaction_tests.round(4).to_string(index=False))


#Graph 1: accuracy by layout
plt.figure(figsize=(8, 5))
accuracy.boxplot(column="accuracy",by="layout")
plt.suptitle("")
plt.title("Accuracy by Diff Layout")
plt.xlabel("Layout")
plt.ylabel("Accuracy (%)")
plt.tight_layout()
plt.savefig(FIGURES_DIR / "fig01_accuracy_by_layout.png",dpi=300)
plt.close()

#Graph 2:response time by layput
plt.figure(figsize=(8, 5))
response_times.boxplot(column="median_time", by="layout")
plt.suptitle("")
plt.title("Correct Response Time by Diff Layout")
plt.xlabel("Layout")
plt.ylabel("Median response time (seconds)")
plt.tight_layout()
plt.savefig(FIGURES_DIR / "fig02_response_time_by_layout.png", dpi=300)
plt.close()

#Graph 3: accuracy by track and layout
plt.figure(figsize=(8, 5))
accuracy.boxplot(column="accuracy",by=["track", "layout"])
plt.suptitle("")
plt.title("Accuracy by Track and Diff Layout")
plt.xlabel("Track and layout")
plt.ylabel("Accuracy (%)")
plt.tight_layout()
plt.savefig(FIGURES_DIR / "fig03_accuracy_by_track.png",dpi=300)
plt.close()

#Graph 4: distribution of correct response times
plt.figure(figsize=(8, 5))
for layout in LAYOUTS:
    values = correct_responses.loc[correct_responses["layout"] == layout, "time_seconds"]
    plt.hist(values,bins=10,alpha=0.5,label=layout)
plt.title("Distribution of Correct Response Times")
plt.xlabel("Response time (seconds)")
plt.ylabel("Number of responses")
plt.legend()
plt.tight_layout()
plt.savefig(FIGURES_DIR / "fig04_response_time_distribution.png",dpi=300)
plt.close()


#Personal information of participant
metadata = (analysis_data.sort_values("participant").drop_duplicates("participant"))
background_columns = ["age","gender","occupation","programming_years","diff_experience", "preferred_layout"]
background_rows = []

for column in background_columns:
    values = (metadata[column].astype("string").str.strip().fillna("Not provided").replace("", "Not provided"))
    counts = (pd.DataFrame({"track": metadata["track"].values, "value": values.values}).groupby(["track", "value"], dropna=False).size().reset_index(name="count"))
    counts["characteristic"] = column
    counts["percentage"] = (counts["count"]/ counts.groupby("track")["count"].transform("sum") * 100)
    background_rows.append(counts)
background = pd.concat(background_rows, ignore_index=True)
background = background[["characteristic", "track", "value", "count", "percentage"]]

background.to_csv(RESULTS_DIR / "participant_background.csv",index=False)

print("\nPROGRAMMING EXPERIENCE SUMMARY:")
print(background[background["characteristic"] == "programming_years"].to_string(index=False))

# Save comments
comments = metadata[metadata["comments"].notna() & (metadata["comments"].str.strip() != "")][["participant", "track", "comments"]]
comments.to_csv(RESULTS_DIR / "participant_comments.csv",index=False)

tab_switches = (analysis_data.groupby(["track", "layout", "switched_tab"]).size().reset_index(name="responses"))
tab_switches.to_csv(RESULTS_DIR / "tab_switches.csv",index=False)

task_balance = (analysis_data.groupby(["track", "layout", "task", "modification"]).size().reset_index(name="count"))
task_balance["percentage"] = (task_balance["count"] / task_balance.groupby(["track", "layout"])["count"].transform("sum") * 100)
task_balance.to_csv(RESULTS_DIR / "task_balance.csv", index=False)

#find first layout(side-by-side) of each participant
first_layout = (analysis_data[analysis_data["part"] == 1].groupby("participant").agg(track=("track", "first"),first_layout=("layout", "first"),layouts_in_first_part=("layout", "nunique")).reset_index())

if not (first_layout["layouts_in_first_part"] == 1).all():
    raise ValueError("Some participants have multiple layouts in part 1.")

counterbalancing = (first_layout.groupby(["track", "first_layout"]).size().reset_index(name="participants"))
counterbalancing["percentage"] = (counterbalancing["participants"] / counterbalancing.groupby("track")["participants"].transform("sum") * 100)
counterbalancing.to_csv(RESULTS_DIR / "counterbalancing.csv",index=False)

print("\nANALYSIS FINISHED SUCCESSFULLY.")
print("\nRESULTS SAVED IN:")
print(RESULTS_DIR)
print("\nGRAPHS SAVED IN:")
print(FIGURES_DIR)
