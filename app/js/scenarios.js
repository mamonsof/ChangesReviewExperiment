// 16 scenarios (8 in set A, 8 in set B).
const PRACTICE = [
    {
        id: "P1", modOk: true,
        request: "Increase the late fee from CHF 1 to CHF 2 per day; keep everything else unchanged.",
        code: { before: ["def late_fee(days):", "    return days * 1"],
                after:  ["def late_fee(days):", "    return days * 2"] },
        text: { before: ["The library is open every day.", "The late fee is CHF 1 per day."],
                after:  ["The library is open every day.", "The late fee is CHF 2 per day."] }
    },
    {
        id: "P2", modOk: false, // modOk: false = there is an unintended change
        request: "Change the closing time from 18:00 to 19:00; keep everything else unchanged.",
        code: { before: ["def is_open(hour):", "    return 8 <= hour < 18"],
                after:  ["def is_open(hour):", "    return 9 <= hour < 19"] },
        text: { before: ["The café is open from 8:00 to 18:00."],
                after:  ["The café is open from 9:00 to 19:00."] }
    }
];

const SCENARIOS = [
    {
        id: "S01", set: "A", modOk: false,
        request: "Raise the child age limit from 12 to 14; keep all other prices unchanged.",
        code: { before: ["def price(age, student):", "    if age < 12: return 5", "    if student: return 8", "    return 12"],
                after:  ["def price(age, student):", "    if age < 14: return 5", "    if student: return 9", "    return 12"] },
        text: { before: ["Visitors younger than 12 pay CHF 5.", "Otherwise, students pay CHF 8.", "All other visitors pay CHF 12."],
                after:  ["Visitors younger than 14 pay CHF 5.", "Otherwise, students pay CHF 9.", "All other visitors pay CHF 12."] }
    },
    {
        id: "S02", set: "A", modOk: true,
        request: "Increase the taxi night surcharge from CHF 5 to CHF 6; keep everything else unchanged.",
        code: { before: ["def fare(km, night):", "    f = 6 + km * 3", "    if night: f = f + 5", "    return f"],
                after:  ["def fare(km, night):", "    f = 6 + km * 3", "    if night: f = f + 6", "    return f"] },
        text: { before: ["The base fare is CHF 6.", "Each kilometer costs CHF 3.", "At night, CHF 5 is added."],
                after:  ["The base fare is CHF 6.", "Each kilometer costs CHF 3.", "At night, CHF 6 is added."] }
    },
    {
        id: "S03", set: "A", modOk: true,
        request: "Allow groups of up to 6 people (instead of 4) and accept registrations until 1 day before the event (instead of 2); keep everything else unchanged.",
        code: { before: ["def can_register(group_size, days_before):", "    if days_before < 2: return False", "    if group_size > 4: return False", "    return True"],
                after:  ["def can_register(group_size, days_before):", "    if days_before < 1: return False", "    if group_size > 6: return False", "    return True"] },
        text: { before: ["Registrations must be made at least 2 days before the event.", "A group may have at most 4 people.", "All other registrations are accepted."],
                after:  ["Registrations must be made at least 1 day before the event.", "A group may have at most 6 people.", "All other registrations are accepted."] }
    },
    {
        id: "S04", set: "A", modOk: false,
        request: "Make the first 30 minutes of a bike rental free (instead of the first 15 minutes); keep everything else unchanged.",
        code: { before: ["def rental_cost(minutes, has_pass):", "    if minutes <= 15: return 0", "    if has_pass: return 2", "    return 4"],
                after:  ["def rental_cost(minutes, has_pass):", "    if minutes <= 30: return 0", "    if has_pass: return 2", "    if minutes > 120: return 8", "    return 4"] },
        text: { before: ["Rides of up to 15 minutes are free.", "Otherwise, riders with a pass pay CHF 2.", "All other riders pay CHF 4."],
                after:  ["Rides of up to 30 minutes are free.", "Otherwise, riders with a pass pay CHF 2.", "Otherwise, rides longer than 2 hours cost CHF 8.", "All other riders pay CHF 4."] }
    },
    {
        id: "S05", set: "A", modOk: false,
        request: "",
        code: { before: [],
                after:  [] },
        text: { before: [],
                after:  [] }
    },
    {
        id: "S06", set: "A", modOk: true,
        request: "",
        code: { before: [],
                after:  [] },
        text: { before: [],
                after:  [] }
    },
    {
        id: "S07", set: "A", modOk: true,
        request: "",
        code: { before: [],
                after:  [] },
        text: { before: [],
                after:  [] }
    },
    {
        id: "S08", set: "A", modOk: false,
        request: "",
        code: { before: [],
                after:  [] },
        text: { before: [],
                after:  [] }
    },
    {
        id: "S09", set: "B", modOk: true,
        request: "Reduce the day-pass price from CHF 25 to CHF 20; keep everything else unchanged.",
        code: { before: ["PRICES = {", "    \"day\": 25,", "    \"week\": 100,", "}"],
                after:  ["PRICES = {", "    \"day\": 20,", "    \"week\": 100,", "}"] },
        text: { before: ["A day pass costs CHF 25.", "A week pass costs CHF 100."],
                after:  ["A day pass costs CHF 20.", "A week pass costs CHF 100."] }
    },
    {
        id: "S10", set: "B", modOk: false,
        request: "Accept reservations up to 30 days in advance (instead of 14); keep everything else unchanged.",
        code: { before: ["def can_book(days, people):", "    if days > 14: return False", "    return people <= 8"],
                after:  ["def can_book(days, people):", "    if days > 30: return False", "    return people <= 10"] },
        text: { before: ["Reservations can be made at most 14 days in advance.", "A reservation is for at most 8 people."],
                after:  ["Reservations can be made at most 30 days in advance.", "A reservation is for at most 10 people."] }
    },
    {
        id: "S11", set: "B", modOk: true,
        request: "Open the gym one hour earlier on weekdays (7:00 instead of 8:00); keep everything else unchanged.",
        code: { before: ["def is_open(day, hour):", "    if day in (\"Sat\", \"Sun\"):", "        return 9 <= hour < 18", "    return 8 <= hour < 22"],
                after:  ["def is_open(day, hour):", "    if day in (\"Sat\", \"Sun\"):", "        return 9 <= hour < 18", "    return 7 <= hour < 22"] },
        text: { before: ["On Saturdays and Sundays, the gym is open from 9:00 to 18:00.", "On all other days, the gym is open from 8:00 to 22:00."],
                after:  ["On Saturdays and Sundays, the gym is open from 9:00 to 18:00.", "On all other days, the gym is open from 7:00 to 22:00."] }
    },
    {
        id: "S12", set: "B", modOk: false,
        request: "Children under 10 (instead of under 8) must be accompanied by an adult in the pool; keep everything else unchanged.",
        code: { before: ["def may_swim(age, with_adult, has_cap):", "    if age < 8 and not with_adult: return False", "    if not has_cap: return False", "    return True"],
                after:  ["def may_swim(age, with_adult, has_cap):", "    if age < 10 and not with_adult: return False", "    return True"] },
        text: { before: ["Children under 8 must be accompanied by an adult.", "All swimmers must wear a swim cap.", "Everyone else may swim."],
                after:  ["Children under 10 must be accompanied by an adult.", "Everyone else may swim."] }
    },
    {
        id: "S13", set: "A", modOk: false,
        request: "",
        code: { before: [],
                after:  [] },
        text: { before: [],
                after:  [] }
    },
    {
        id: "S14", set: "A", modOk: true,
        request: "",
        code: { before: [],
                after:  [] },
        text: { before: [],
                after:  [] }
    },
    {
        id: "S15", set: "A", modOk: true,
        request: "",
        code: { before: [],
                after:  [] },
        text: { before: [],
                after:  [] }
    },
    {
        id: "S16", set: "A", modOk: false,
        request: "",
        code: { before: [],
                after:  [] },
        text: { before: [],
                after:  [] }
    }
];
