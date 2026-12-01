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
        request: "Allow bags up to 30 cm (instead of 25 cm) in the museum; keep everything else unchanged.",
        code: { before: ["def can_enter(bag_cm, has_food, has_ticket):", "    if not has_ticket: return False", "    if bag_cm > 25: return False", "    if has_food: return False", "    return True"],
                after:  ["def can_enter(bag_cm, has_food, has_ticket):", "    if not has_ticket: return False", "    if bag_cm > 30: return False", "    return True"] },
        text: { before: ["Visitors must have a valid ticket.", "Bags larger than 25 cm are not allowed.", "Food is not allowed inside the museum.", "Everyone else may enter."],
                after:  ["Visitors must have a valid ticket.", "Bags larger than 30 cm are not allowed.", "Everyone else may enter."] }
    },
    {
        id: "S06", set: "A", modOk: true,
        request: "Lower the price of extra mobile data from CHF 5 to CHF 4 per GB; keep everything else unchanged.",
        code: { before: ["def monthly_bill(extra_gb, is_student):", "    if is_student: base = 20", "    else: base = 30", "    return base + extra_gb * 5"],
                after:  ["def monthly_bill(extra_gb, is_student):", "    if is_student: base = 20", "    else: base = 30", "    return base + extra_gb * 4"] },
        text: { before: ["Students pay CHF 20 per month.", "Everyone else pays CHF 30 per month.", "Each extra GB of data costs CHF 5."],
                after:  ["Students pay CHF 20 per month.", "Everyone else pays CHF 30 per month.", "Each extra GB of data costs CHF 4."] }
    },
    {
        id: "S07", set: "A", modOk: true,
        request: "Users who are not staff may now borrow up to 8 books (instead of 5) and keep them for 30 days (instead of 21); keep everything else unchanged.",
        code: { before: ["def max_books(role):", "    if role == \"staff\": return 10", "    return 5", "def loan_days(role):", "    if role == \"staff\": return 60", "    return 21"],
                after:  ["def max_books(role):", "    if role == \"staff\": return 10", "    return 8", "def loan_days(role):", "    if role == \"staff\": return 60", "    return 30"] },
        text: { before: ["Staff may borrow up to 10 books.", "All other users may borrow up to 5 books.", "Staff may keep books for 60 days.", "All other users may keep books for 21 days."],
                after:  ["Staff may borrow up to 10 books.", "All other users may borrow up to 8 books.", "Staff may keep books for 60 days.", "All other users may keep books for 30 days."] }
    },
    {
        id: "S08", set: "A", modOk: false,
        request: "Move the hotel's standard check-out time from 10:00 to 11:00; keep everything else unchanged.",
        code: { before: ["def checkout_fee(hour, is_member):", "    if hour <= 10: return 0", "    if is_member and hour <= 13: return 0", "    return 30"],
                after:  ["def checkout_fee(hour, is_member):", "    if hour <= 11: return 0", "    if hour <= 13: return 0", "    return 30"] },
        text: { before: ["Guests who check out by 10:00 pay nothing extra.", "Members may check out until 13:00 at no extra cost.", "Everyone else pays a late check-out fee of CHF 30."],
                after:  ["Guests who check out by 11:00 pay nothing extra.", "All guests may check out until 13:00 at no extra cost.", "Everyone else pays a late check-out fee of CHF 30."] }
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
        id: "S13", set: "B", modOk: false,
        request: "Make shipping free for orders of CHF 50 or more (instead of CHF 60); keep everything else unchanged.",
        code: { before: ["def shipping_cost(total, express):", "    if total >= 60: return 0", "    if express: return 15", "    return 7"],
                after:  ["def shipping_cost(total, express):", "    if total >= 50: return 0", "    if express: return 15", "    if total < 10: return 10", "    return 7"] },
        text: { before: ["Orders of CHF 60 or more are shipped for free.", "Otherwise, express shipping costs CHF 15.", "Otherwise, standard shipping costs CHF 7."],
                after:  ["Orders of CHF 50 or more are shipped for free.", "Otherwise, express shipping costs CHF 15.", "Otherwise, orders under CHF 10 cost CHF 10 to ship.", "Otherwise, standard shipping costs CHF 7."] }
    },
    {
        id: "S14", set: "B", modOk: true,
        request: "Customers now become loyal customers after 8 purchases (instead of 10), and the loyalty discount becomes 7% (instead of 5%); keep everything else unchanged.",
        code: { before: ["def discount_percent(purchases, is_senior):", "    if is_senior:", "        return 10", "    if purchases >= 10:", "        return 5", "    return 0"],
                after:  ["def discount_percent(purchases, is_senior):", "    if is_senior:", "        return 10", "    if purchases >= 8:", "        return 7", "    return 0"] },
        text: { before: ["Seniors get a 10% discount.", "Otherwise, a customer with at least 10 purchases is a loyal customer.", "Loyal customers get a 5% discount.", "All other customers get no discount."],
                after:  ["Seniors get a 10% discount.", "Otherwise, a customer with at least 8 purchases is a loyal customer.", "Loyal customers get a 7% discount.", "All other customers get no discount."] }
    },
    {
        id: "S15", set: "B", modOk: true,
        request: "Increase the parking rate from CHF 2 to CHF 3 per hour and the daily maximum from CHF 20 to CHF 24; keep everything else unchanged.",
        code: { before: ["def parking_fee(hours, is_resident):", "    if is_resident: return 0", "    fee = hours * 2", "    return min(fee, 20)"],
                after:  ["def parking_fee(hours, is_resident):", "    if is_resident: return 0", "    fee = hours * 3", "    return min(fee, 24)"] },
        text: { before: ["Residents park for free.", "Everyone else pays CHF 2 per hour.", "The maximum is CHF 20 per day."],
                after:  ["Residents park for free.", "Everyone else pays CHF 3 per hour.", "The maximum is CHF 24 per day."] }
    },
    {
        id: "S16", set: "B", modOk: false,
        request: "Change the youth ski-pass age limit from under 16 to under 18; keep all prices unchanged.",
        code: { before: ["def ski_pass(age, has_card):", "    if age < 6: return 0", "    if age < 16: return 35", "    if has_card: return 50", "    return 60"],
                after:  ["def ski_pass(age, has_card):", "    if age < 6: return 0", "    if age < 18: return 35", "    if not has_card: return 50", "    return 60"] },
        text: { before: ["Children under 6 ski for free.", "Young people under 16 pay CHF 35.", "Otherwise, skiers with a club card pay CHF 50.", "All other skiers pay CHF 60."],
                after:  ["Children under 6 ski for free.", "Young people under 18 pay CHF 35.", "Otherwise, skiers without a club card pay CHF 50.", "All other skiers pay CHF 60."] }
    }
];