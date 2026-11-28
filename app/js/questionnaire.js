// ===================== 1. SETUP =====================
// If the participant refreshes the page, forget everything (the check below then sends them to welcome.html)
const navigation = performance.getEntriesByType("navigation")[0];
if (navigation && navigation.type === "reload") {
    sessionStorage.clear();
}

// The answers from user.html (saved there in sessionStorage)
const user = JSON.parse(sessionStorage.getItem("user"));
if (user === null) {
    // someone opened this page directly, without filling in user.html
    window.location.replace("welcome.html");
}

// Latin square (Lecture 6): which layout and which task set in each block
const GROUPS = {
    1: [{ layout: "unified",      set: "A" }, { layout: "side-by-side", set: "B" }],
    2: [{ layout: "side-by-side", set: "B" }, { layout: "unified",      set: "A" }],
    3: [{ layout: "unified",      set: "B" }, { layout: "side-by-side", set: "A" }],
    4: [{ layout: "side-by-side", set: "A" }, { layout: "unified",      set: "B" }]
};

// Group: from the link (e.g. questionnaire.html?group=2) or random 1-4
const groupFromLink = parseInt(new URLSearchParams(window.location.search).get("group"));
user.group = [1, 2, 3, 4].includes(groupFromLink) ? groupFromLink : 1 + Math.floor(Math.random() * 4);

// Build the list of everything the participant will see, in order
const tasks = [];
// 2 practice tasks, one per layout, in the same order as the blocks
PRACTICE.forEach(function (scenario, i) {
    tasks.push({ scenario: scenario, layout: GROUPS[user.group][i].layout, block: 0, practice: true });
});
// block 1 and block 2: the scenarios of the right set, in random order
GROUPS[user.group].forEach(function (blockInfo, i) {
    const inSet = SCENARIOS.filter(s => s.set === blockInfo.set);
    shuffle(inSet).forEach(function (scenario) {
        tasks.push({ scenario: scenario, layout: blockInfo.layout, block: i + 1, practice: false });
    });
});

const results = [];   // one entry per answered task
let current = 0;      // index of the task being shown
const screen = document.getElementById("screen");

showInstructions();


// ===================== 2. SCREENS =====================

// First screen: how the experiment works (shown once, before the practice tasks)
function showInstructions() {
    const what = user.track === "code"
        ? "short pieces of Python code"
        : "short sets of everyday rules (prices, opening hours, access rules…)";
    screen.innerHTML =
        '<h2>How it works</h2>' +
        '<p class="instructions">In each task you will see ' + what + ', before and after a modification, ' +
            'together with the <b>change request</b> the modification was supposed to implement.</p>' +
        '<p class="instructions">Answer the question: <b>"Does this modification implement the request ' +
            'without introducing any unintended changes?"</b></p>' +
        '<ul class="instructions">' +
            '<li><b>Yes</b>: the modification does what was requested, and nothing else changed.</li>' +
            '<li><b>No</b>: something else changed too (or the request was not implemented).</li>' +
        '</ul>' +
        '<p class="instructions">The modifications are shown in two different layouts. You will now try ' +
            '<b>one practice task in each layout</b>. In the practice tasks you will be told whether your answer ' +
            'was right; in the real tasks you will not.</p>' +
        '<p class="instructions">Before each task you will see a <b>Start</b> button. The task appears when you ' +
            'click it, so please be ready to concentrate when you click.</p>' +
        '<button class="continue" id="next">Start practice</button>';
    document.getElementById("next").onclick = showStart;
}

// Short text before the practice, before block 1 and before block 2
function showIntro() {
    const t = tasks[current];
    const layoutName = t.layout === "unified" ? "Layout U (single column)" : "Layout S (two columns)";
    let text;
    if (t.block === 1) {
        text = "Practice is over. In the next tasks, changes are shown in <b>" + layoutName + "</b>. You will not be told whether your answers are correct.";
    } else {
        text = "You are halfway through. Take a short break if you need one. In the next tasks, changes are shown in <b>" + layoutName + "</b>.";
    }
    screen.innerHTML =
        '<h2>' + (t.practice ? "Practice" : "Part " + t.block) + '</h2>' +
        '<p class="instructions">' + text + '</p>' +
        '<button class="continue" id="next">Continue</button>';
    document.getElementById("next").onclick = showStart;
}

// "Click Start when ready", so that the timer starts when the participant is ready
function showStart() {
    screen.innerHTML =
        '<p class="progress">' + progressLabel() + '</p>' +
        '<p class="start-text">Click <b>Start</b> when you are ready.</p>' +
        '<button class="continue start" id="start">Start</button>';
    document.getElementById("start").onclick = showTask;
}

// The task itself: request + diff + question
function showTask() {
    const t = tasks[current];

    screen.innerHTML =
        '<p class="progress">' + progressLabel() + '</p>' +
        '<div class="request"><b>CHANGE REQUEST</b><br>' + t.scenario.request + '</div>' +
        renderDiff(t.scenario, user.track, t.layout) +
        '<p class="question">Does this modification implement the request without introducing any unintended changes?</p>' +
        '<div class="answers">' +
            '<button class="answer" id="yes">Yes</button>' +
            '<button class="answer" id="no">No</button>' +
        '</div>' +
        '<div id="feedback"></div>';

        // Timer that pauses while the participant is away from the page
        // (other tab, minimized window, or another application in front)
        const startTime = performance.now();   // the timer starts when the task is on screen
        let awayMs = 0;                        // total time spent away during this task
        let awaySince = null;                  // when the participant left (null = they are here)
        let tabHidden = false;                 // did they leave at least once? (saved in the CSV)

        function leave() {
            if (awaySince === null) {          // count only the first "leave" event, not hidden + blur twice
                awaySince = performance.now();
                tabHidden = true;
            }
        }
        function comeBack() {
            if (awaySince !== null) {
                awayMs += performance.now() - awaySince;   // add this absence to the total
                awaySince = null;
            }
        }
        document.onvisibilitychange = function () { if (document.hidden) leave(); else comeBack(); };
        window.onblur = leave;
        window.onfocus = comeBack;

        function clickAnswer(given) {
            comeBack();                                            // in case they were still marked as away
            const timeMs = performance.now() - startTime - awayMs; // time actually spent on the task
            answer(given, timeMs, tabHidden);
        }
        document.getElementById("yes").onclick = function () { clickAnswer("yes"); };
        document.getElementById("no").onclick  = function () { clickAnswer("no"); };
}

// Legend + diff table, for the right track (code/text) and layout
function renderDiff(scenario, track, layout) {
    const lines = scenario[track];      // the code or text version, depending on the track
    const legend = layout === "unified"
        ? '<div class="legend">Removed lines are marked <span class="del">- red</span>, added lines <span class="add">+ green</span>.</div>'
        : '<div class="legend">Original version on the left, modified version on the right. Changed lines are <span class="del">red</span> / <span class="add">green</span>.</div>';
    const table = layout === "unified"
        ? renderUnified(lines.before, lines.after)
        : renderSideBySide(lines.before, lines.after);
    return '<div class="diff-box ' + track + '">' + legend + table + '</div>';
}


// ===================== 3. ANSWERS =====================

function answer(given, timeMs, tabHidden) {
    timeMs = Math.round(timeMs);
    const t = tasks[current];
    // the right answer is "yes" only if the modification does exactly what was requested
    const isCorrect = (given === "yes") === t.scenario.modOk;

    results.push({
        participant_id: user.participant_id,
        track: user.track,
        group: user.group,
        practice: t.practice ? 1 : 0,
        block: t.block,
        position: t.practice ? 0 : results.filter(r => r.practice === 0).length + 1,
        layout: t.layout,
        task_set: t.scenario.set || "P",
        scenario_id: t.scenario.id,
        mod_is_correct: t.scenario.modOk ? 1 : 0,
        answer: given,
        is_correct: isCorrect ? 1 : 0,
        time_ms: timeMs,
        tab_hidden: tabHidden ? 1 : 0
    });

    if (t.practice) {
        showFeedback(isCorrect, t.scenario.modOk);   // feedback only in practice
    } else {
        goToNext();
    }
}

function showFeedback(isCorrect, modOk) {
    document.getElementById("yes").disabled = true;
    document.getElementById("no").disabled = true;
    document.getElementById("feedback").innerHTML =
        '<p class="feedback"><b>' + (isCorrect ? "Correct." : "Not quite.") + '</b>' +
        (modOk ? " The modification does exactly what was requested, so the right answer is <b>Yes</b>." 
            : " Besides the requested change, another value was also changed, so the right answer is <b>No</b>.") + 
        '</p>' +
        '<button class="continue" id="next">Continue</button>';
    document.getElementById("next").onclick = goToNext;
}

function goToNext() {
    document.onvisibilitychange = null;
    window.onblur = null;
    window.onfocus = null;
    current++;
    if (current === tasks.length) {
        finish();
    } else if (tasks[current].block !== tasks[current - 1].block) {
        showIntro();     // a new block starts: show the intro text first
    } else {
        showStart();
    }
}

function finish() {
    sessionStorage.setItem("user", JSON.stringify(user));       // now includes the group
    sessionStorage.setItem("results", JSON.stringify(results));
    window.location.href = "final.html";                         // the last page (final questions + CSV)
}


// ===================== 4. HELPERS =====================

function progressLabel() {
    const t = tasks[current];
    if (t.practice) return "Practice " + (current + 1) + " of " + PRACTICE.length;
    const realIndex = current - PRACTICE.length + 1;
    return "Task " + realIndex + " of " + SCENARIOS.length;
}

// Fisher-Yates shuffle: returns a new array in random order
function shuffle(array) {
    const a = array.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}
