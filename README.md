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
- Python 3 (for the analysis only)

No installation or server is needed to run the experiment.

## Project Structure
- `app/`                 -    Web application for data collection
- `app/pages/`           -    Web application pages (welcome, background questions, review tasks, completion)
- `app/js/`              -    Scenarios and application functionality
- `app/style.css`        -    Layout and colours of all pages
- `data/`                -    Raw data: one CSV file per participant
- `analysis/`            -    Analysis script, statistics (CSV) and figures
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

TO BE COMPLETED

This reads all files in data/ and writes the statistics (CSV) and figures into analysis/.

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
