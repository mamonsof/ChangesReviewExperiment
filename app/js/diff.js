// diff.js: compares the "before" and "after" lines of a scenario and draws the two layouts.
// Used by questionnaire.js through renderUnified(before, after) and renderSideBySide(before, after).


// ===================== 1. COMPARING THE LINES (LCS) =====================

// Returns a list of operations that turn "before" into "after":
//   { type: "same",    oldNum: 3, newNum: 3, text: "..." }   line unchanged
//   { type: "removed", oldNum: 4,            text: "..." }   line only in before
//   { type: "added",               newNum: 4, text: "..." }   line only in after
function computeDiff(before, after) {
    const n = before.length;
    const m = after.length;

    // lcs[i][j] = length of the longest common subsequence of before[i..] and after[j..]
    const lcs = [];
    for (let i = 0; i <= n; i++) {
        lcs.push(new Array(m + 1).fill(0));
    }
    for (let i = n - 1; i >= 0; i--) {
        for (let j = m - 1; j >= 0; j--) {
            if (before[i] === after[j]) {
                lcs[i][j] = lcs[i + 1][j + 1] + 1;
            } else {
                lcs[i][j] = Math.max(lcs[i + 1][j], lcs[i][j + 1]);
            }
        }
    }

    // Walk through the table from the start and build the list of operations.
    // Removed and added lines that are next to each other are collected first,
    // so that all removed lines of a change come before its added lines (like on GitHub).
    const ops = [];
    let removed = [];
    let added = [];
    let i = 0;
    let j = 0;
    while (i < n || j < m) {
        if (i < n && j < m && before[i] === after[j]) {
            ops.push(...removed, ...added);
            removed = [];
            added = [];
            ops.push({ type: "same", oldNum: i + 1, newNum: j + 1, text: before[i] });
            i++;
            j++;
        } else if (j < m && (i === n || lcs[i][j + 1] >= lcs[i + 1][j])) {
            added.push({ type: "added", newNum: j + 1, text: after[j] });
            j++;
        } else {
            removed.push({ type: "removed", oldNum: i + 1, text: before[i] });
            i++;
        }
    }
    ops.push(...removed, ...added);
    return ops;
}


// ===================== 2. UNIFIED LAYOUT =====================

// One column: removed lines (-, red) and added lines (+, green) between the unchanged lines
function renderUnified(before, after) {
    let html = '<table class="diff unified">' +
               '<colgroup><col class="col-num"><col class="col-num"><col class="col-sign"><col></colgroup>';
    for (const op of computeDiff(before, after)) {
        if (op.type === "same") {
            html += '<tr>' + num(op.oldNum) + num(op.newNum) + '<td class="sign"> </td>' + cell(op.text) + '</tr>';
        } else if (op.type === "removed") {
            html += '<tr class="del">' + num(op.oldNum) + num("") + '<td class="sign">-</td>' + cell(op.text) + '</tr>';
        } else {
            html += '<tr class="add">' + num("") + num(op.newNum) + '<td class="sign">+</td>' + cell(op.text) + '</tr>';
        }
    }
    return html + '</table>';
}


// ===================== 3. SIDE-BY-SIDE LAYOUT =====================

// Two columns: before on the left, after on the right, unchanged lines on the same row
function renderSideBySide(before, after) {
    const ops = computeDiff(before, after);
    let html = '<table class="diff sbs">' +
               '<colgroup><col class="col-num"><col><col class="col-num"><col></colgroup>' +
               '<tr><th colspan="2">BEFORE</th><th colspan="2">AFTER</th></tr>';

    let k = 0;
    while (k < ops.length) {
        if (ops[k].type === "same") {
            html += '<tr>' + num(ops[k].oldNum) + cell(ops[k].text) +
                             num(ops[k].newNum) + cell(ops[k].text) + '</tr>';
            k++;
        } else {
            // a block of changed lines: collect its removed and added lines...
            const removed = [];
            const added = [];
            while (k < ops.length && ops[k].type !== "same") {
                if (ops[k].type === "removed") removed.push(ops[k]);
                else added.push(ops[k]);
                k++;
            }
            // ...and put them next to each other; an empty grey cell where one side has no line
            const rows = Math.max(removed.length, added.length);
            for (let r = 0; r < rows; r++) {
                const left = removed[r]
                    ? num(removed[r].oldNum, "del") + cell(removed[r].text, "del")
                    : '<td class="num empty"></td><td class="empty"></td>';
                const right = added[r]
                    ? num(added[r].newNum, "add") + cell(added[r].text, "add")
                    : '<td class="num empty"></td><td class="empty"></td>';
                html += '<tr>' + left + right + '</tr>';
            }
        }
    }
    return html + '</table>';
}


// ===================== 4. HELPERS =====================

// a line-number cell
function num(n, cls) {
    return '<td class="num ' + (cls || "") + '">' + n + '</td>';
}

// a text cell; escapes < > & so that code like "a < b" is shown as text, not read as HTML
function cell(text, cls) {
    const safe = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    return '<td class="' + (cls || "") + '">' + safe + '</td>';
}