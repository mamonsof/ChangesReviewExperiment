// If the participant refreshes the page, forget everything (the check below then sends them to welcome.html)
const navigation = performance.getEntriesByType("navigation")[0];
if (navigation && navigation.type === "reload") {
    sessionStorage.clear();
}

// This page can only be opened from the welcome page, after giving consent
if (sessionStorage.getItem("consent") !== "yes") {
    window.location.replace("welcome.html");
}

// Runs when the participant clicks "Continue" on user.html
const form = document.getElementById("user-form");

form.addEventListener("submit", function (event) {
    event.preventDefault(); // stop the browser from reloading the page

    // 1. Read all answers from the form
    const data = new FormData(form);
    const user = {
        participant_id: makeId(),
        age: data.get("age"),
        gender: data.get("gender"),
        occupation: data.get("occupation"),
        prog_years: data.get("prog_years"),
        diff_familiarity: data.get("diff_familiarity"),
        reads_code: data.get("reads_code"),
    };

    // 2. Decide the track from the last question
    user.track = user.reads_code === "yes" ? "code" : "text";

    // 3. Save it, so the next pages can read it
    sessionStorage.setItem("user", JSON.stringify(user));

    // 4. Go to the next page
    window.location.href = "questionnaire.html";
});

// Random anonymous identifier, e.g. "P-7KQ2MX"
function makeId() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let id = "P-";
    for (let i = 0; i < 6; i++) {
        id += chars[Math.floor(Math.random() * chars.length)];
    }
    return id;
}
