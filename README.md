# Changes Review Experiment

## Project Objective
This project investigates whether the way a change is displayed affects how accurately and how quickly people detect unintended modifications. It compares two diff layouts:
- Unified diff (one column, removed and added lines interleaved)
- Side-by-side diff (two columns, original on the left and modified on the right)

The experiment has two tracks:
- **Code track**: participants who can read simple code review short Python functions.
- **Text track**: participants who cannot read code review the same scenarios written as everyday rules.

## Requirements
- A web browser (Chrome, Safari or Firefox) on a laptop or desktop computer

To run data analysis:
- Python 3 
- pandas
- numpy
- matplotlib
- scipy

No installation or server is needed to run the experiment itself.
The Python libraries are required to run the analysis.

## Project Structure
- `app/`                 -    Web application for data collection
- `app/pages/`           -    Web application pages (welcome, background questions, review tasks, completion)
- `app/js/`              -    Scenarios and application functionality
- `app/style.css`        -    Layout and colours of all pages
- `data/`                -    Raw data: one CSV file per participant
- `analysis/` - Python analysis script
- `analysis/results/` - Generated statistics and participant analysis (CSV files)
- `analysis/results/figures/` - Generated graph visualisations
- `report/`              -    Final experiment report

## Execution
Open the welcome page in a browser:

**app/pages/welcome.html**

The application can also be published online (e.g. GitHub Pages) and shared as a link.

The participant must give consent on the welcome page before starting. Each participant is assigned at random to one of the 4 counterbalancing groups.

Refreshing any page restarts the session from the welcome page and discards the answers given so far.

## Results
At the end of the session, the participant downloads a CSV file and sends it by e-mail to the researchers:

**[participant ID].csv**

All participant files are collected in:

**data/**

Each file has one row per task (practice tasks are not included) and the following columns:
- `participant`, `track` (code / text)
- `part` (1 / 2), `layout` (unified / side-by-side), `task` (scenario ID)
- `modification` (correct / incorrect), `answer_correct` (yes / no)
- `time_seconds`, `switched_tab` (yes / no)
- `age`, `gender`, `occupation`, `programming_years`, `diff_experience`, `preferred_layout`, `comments` (the same on every row of a participant)

## Analysis
The collected data from all the participants is analysed using Python and the script is located in `analysis/analyse.py`.

### Requirements
The analysis requires Python 3 and the libraries:
- pandas
- numpy
- matplotlib
- scipy

Install these required libraries using command:

```bash
python3 -m pip install pandas numpy matplotlib scipy
```

The results in the report were produced with Python 3.9.6, pandas 2.3.3, SciPy 1.13.1 and Matplotlib 3.9.4.

```bash
# (optional) exact versions:
python3 -m pip install pandas==2.3.3 scipy==1.13.1 matplotlib==3.9.4
```
### Running the analysis
From the root directory of the project run command:

```bash
python3 analysis/analyse.py
```
and the script will automatically read all the CSV files of the participants from `data/`, saving the output in `analysis/results/`.

### Procedure
1. The script reads and combines all CSV files of the participants.
2. The collected data is cleaned and validated, checking for invalid values, missing/invalid response time and duplicate task responses.
3. Check participant completion and identifies incomplete sessions
4. Calculate participant-level accuracy for each track and diff layout.
5. Calculate the median response time for tasks that are answered correctly for each participant, track, and layout.
6. Computes descriptive statistics: minimum, first quartile Q1, median, third quartile Q3, maximum, mean, and standard deviation.
7. Compares layouts (unified and side-by-side) using paired Wilcoxon signed-rank tests (exact p-value when no participant has a difference of 0, normal approximation otherwise; set explicitly so that results do not depend on the SciPy version)
8. Calculates 95% confidence intervals for the mean paired differences (mean ± t · s/√N, Student's t-distribution)
9. Compares the layout differences between the code and text tracks (H3) using Mann-Whitney U tests
10. Generates figures that show accuracy and response times by track and layout, and the distribution of response times
11. Summarizes characteristics of participants, task distribution, counterbalancing, and tab switching.
12. Sensitivity analysis: repeats all tests without participants whose median response time is below 2 s

### Generated Files

The script saves in `analysis/results/` these CSV files:

| File | Description |
|---|---|
| `cleaned_data.csv` | Combined and cleaned participant responses |
| `participant_completion.csv` | Participant completion information |
| `participant_accuracy.csv` | Accuracy for each participant, track, and layout |
| `participant_response_times.csv` | Median correct response time for each participant, track, and layout |
| `summary_statistics.csv` | Descriptive statistics for accuracy and response time |
| `statistical_tests.csv` | Wilcoxon test results and 95% confidence intervals of the mean differences |
| `interaction_tests.csv` | Mann-Whitney U tests comparing the layout effect between tracks (H3) |
| `sensitivity_tests.csv` | All tests repeated without participants with a median response time below 2 s |
| `participant_background.csv` | Participant demographic and experience information |
| `participant_comments.csv` | Comments provided by participants |
| `tab_switches.csv` | Tab-switching information |
| `task_balance.csv` | Distribution of tasks and modification types |
| `counterbalancing.csv` | Distribution of the first diff layout encountered by participants |

The `analysis/results/figures/` directory contains the following:
- `fig01_accuracy_and_time_by_track_layout.png` (Figure 2 in the report)
- `fig02_response_time_distribution.png` (Figure 3 in the report)

## Measurement Procedure
- Response time is measured using `performance.now()`.
- The timer starts when the task is displayed, after the participant clicks "Start", and stops when the participant clicks "Yes" or "No".
- If the participant leaves the page during a task (another tab, minimized window, or another application), the timer is paused until they return and the task is flagged (`switched_tab = yes`).
- All tasks run in a single page, so page loading does not affect the measured time.
- Diffs are computed line by line with a longest common subsequence (LCS) algorithm; both layouts use the same colours, font and line numbers.
- Each participant reviews 16 scenarios: 8 in the unified layout and 8 in the side-by-side layout.
- Layout, task set (A/B) and order are counterbalanced with a Latin square (4 groups).
- Task order within each part is randomized.
- Two practice tasks (one per layout) with feedback are done before the measured tasks; they are not exported.
- Only correctly answered tasks are included for the response-time analysis. Accuracy is calculated separately, using all valid task responses.