# TenderLumina

A public bidding tracker. A government office posts tenders (projects that need a contractor), companies place bids, and the office awards the tender to one bid.

Stack: React (frontend) + PHP API (`api/`) + MySQL (`database.sql`)

## 1. The problem

Bidding is often done on paper or by email. It is hard to know which tenders are still open, bids can arrive after the deadline, and nobody can easily prove who won and why. TenderLumina keeps every tender and bid in one place, and the server (not the browser) decides if a bid is allowed.

## 2. Roles

| Role | What they can do |
|---|---|
| Public (not logged in) | View tenders that are not drafts. Register as a bidder. |
| Bidder | Log in. Place a bid on an open tender. See, revise or withdraw their own bids. |
| Admin (procurement officer) | Log in. Create, edit, publish, close, cancel and award tenders. See all bids and all users. Cannot place bids. |

## 3. Resources

**users**: id, username, password_hash, full_name, company, role (`admin`, `bidder`), created_at

**tenders**: id, reference_no, title, description, budget, deadline, status (`draft`, `open`, `closed`, `awarded`, `cancelled`), awarded_bid_id, created_by, created_at

**bids**: id, tender_id, bidder_id, amount, proposal, status (`submitted`, `withdrawn`, `awarded`, `rejected`), submitted_at

## 4. Rules

1. Everyone can view tenders (not drafts). Only logged-in users can see bids. Only admins manage users, tenders and awards. Only bidders can place bids.
2. Only an admin creates tenders. Status moves only like this: draft -> open -> closed -> awarded, and draft/open -> cancelled. A new or published tender needs a future deadline. Only a draft can be edited.
3. A bid is accepted only if the tender status is `open`.
4. A bid is rejected if the SERVER time is at or past the tender deadline.
5. Bid amount must be greater than 0 and not higher than the tender budget.
6. A bidder can have only one active bid per tender (a withdrawn bid does not count).
7. A bidder can revise or withdraw only their OWN bid, only while it is `submitted`, the tender is open and the deadline has not passed.
8. A tender can be awarded only when it is `closed`, to a `submitted` bid of that same tender. The winner becomes `awarded`, all other submitted bids become `rejected`.

## 5. Key feature

**Rule 4: no bid after the deadline.** React can hide the Bid button after the deadline, but anyone can call the API directly with Postman. Only PHP, using the server clock, can really stop a late bid. The check is in `api/_rules.php` (`rule_before_deadline`) and is used by `bids.php`.

## 6. API

Base URL: `http://localhost/it304-3a-babor-emmanuel/api/`

| Endpoint | Method | Who | Result |
|---|---|---|---|
| `health.php` | GET | everyone | 200 `{api, db}` |
| `login.php` | POST / GET / DELETE | everyone / logged in / everyone | login / who am I / logout |
| `users.php` | POST / GET | everyone / admin | register bidder / list users |
| `tenders.php` | GET / POST | everyone / admin | list, one tender / create |
| `tenders.php?id=N` | PUT | admin | `action`: update, publish, close, cancel, award |
| `bids.php` | GET / POST | logged in / bidder | list / place a bid |
| `bids.php?id=N` | PUT | bidder | `action`: revise, withdraw |

Status codes: 200 OK, 201 created, 401 not logged in, 403 role not allowed or not your bid, 404 not found, 405 wrong method, 409 a rule is broken, 422 invalid input.

Files: helpers `_db.php`, `_auth.php`, `_rules.php` (never called directly) and one endpoint file per resource.

## 7. Demo logins

| Username | Password | Role |
|---|---|---|
| admin | admin@123 | admin |
| bidder01, bidder02, bidder03 | bidder@123 | bidder |

## 8. Run it

1. Start Apache and MySQL (XAMPP).
2. In phpMyAdmin create a database (example `it304_local`) and import `database.sql`.
3. Copy `api/config.local.example.php` to `api/config.local.php` and put your database name there.
4. Open `http://localhost/it304-3a-babor-emmanuel/api/health.php` and check for `"db":"ok"`.
5. Import `postman/TenderLumina.postman_collection.json` in Postman and run it. Every rule has at least one PASS and one FAIL request. Re-import `database.sql` before running it again.