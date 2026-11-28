// ===================== 1. SETUP =====================

// If the participant refreshes the page, forget everything (the check below then sends them to welcome.html)
const navigation = performance.getEntriesByType("navigation")[0];
if (navigation && navigation.type === "reload") {
    sessionStorage.clear();
}

// The data saved by user.js and questionnaire.js
const user = JSON.parse(sessionStorage.getItem("user"));
const results = JSON.parse(sessionStorage.getItem("results"));
if (user === null || results === null) {
    // someone opened this page directly, or refreshed it
    window.location.replace("welcome.html");
}

// The columns of the CSV file, in order (the analysis script reads these names)
const COLUMNS = [
    "participant", "track", "part", "layout", "task",
    "modification", "answer_correct", "time_seconds", "switched_tab",
    // participant information (the same on every row of a participant)
    "age", "gender", "occupation", "programming_years", "diff_experience",
    "preferred_layout", "comments"
];


// ===================== 2. FINAL QUESTIONS =====================

document.getElementById("final-form").addEventListener("submit", function (event) {
    event.preventDefault();   // don't reload the page

    const data = new FormData(event.target);
    user.pref_layout = data.get("pref_layout");
    // comments: remove line breaks and extra spaces, so each answer stays on one CSV line
    user.comments = data.get("comments").replace(/\s+/g, " ").trim();

    // hide the questions, show the thank-you part
    document.getElementById("questions").hidden = true;
    document.getElementById("done").hidden = false;
    document.getElementById("pid").textContent = user.participant_id;
});


// ===================== 3. CSV DOWNLOAD =====================

document.getElementById("download").addEventListener("click", function () {
    const csv = buildCSV();
    downloadFile(user.participant_id + ".csv", csv);
    document.getElementById("saved").hidden = false;
});

// One row per real task (practice tasks are not exported), with readable values
function buildCSV() {
    const lines = [COLUMNS.join(",")];          // first line: column names
    results.forEach(function (r) {
        if (r.practice) return;                  // skip the practice tasks
        const row = [
            user.participant_id,                             // e.g. P-7KQ2MX
            user.track,                                      // code / text
            r.block,                                         // 1 / 2 (first or second part)
            r.layout,                                        // unified / side-by-side
            r.scenario_id,                                   // e.g. S01
            r.mod_is_correct ? "correct" : "incorrect",      // was the modification itself correct?
            r.is_correct ? "yes" : "no",                     // did the participant answer correctly?
            (r.time_ms / 1000).toFixed(2),                   // milliseconds -> seconds, e.g. 12.35
            r.tab_hidden ? "yes" : "no",                     // did they switch tab during the task?
            // participant information, from user.html and the final questions
            user.age,                                        // e.g. 18-24
            user.gender,
            user.occupation,
            user.prog_years,                                 // e.g. 1-3
            user.diff_familiarity,                           // never / rarely / monthly / weekly
            user.pref_layout,                                // unified / side-by-side / none
            user.comments
        ];
        lines.push(row.map(csvValue).join(","));
    });
    return lines.join("\n") + "\n";
}

// Puts quotes around values that contain a comma, a quote or a line break,
// otherwise the CSV would be split in the wrong columns (e.g. comments "nice, but long").
function csvValue(value) {
    if (value === undefined || value === null) return "";
    const text = String(value);
    if (/[",\n]/.test(text)) {
        return '"' + text.replace(/"/g, '""') + '"';   // a quote inside is written as two quotes
    }
    return text;
}

// Creates a temporary file in the browser and "clicks" a download link for it
function downloadFile(filename, text) {
    const blob = new Blob([text], { type: "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
}

// "Copy" button: copies the e-mail address and briefly shows "Copied ✓"
document.getElementById("copy-email").addEventListener("click", function () {
    const button = this;
    navigator.clipboard.writeText("sofia.mamone@usi.ch").then(function () {
        button.textContent = "Copied ✓";
        button.classList.add("copied");
        setTimeout(function () {             // after 2 seconds, back to normal
            button.textContent = "Copy";
            button.classList.remove("copied");
        }, 2000);
    });
});