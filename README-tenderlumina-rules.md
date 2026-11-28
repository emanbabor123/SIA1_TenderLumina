# TenderLumina rules used by database.sql and api/

NOTE: this list was written from the code. Compare it with the rules in YOUR README.md
and change either one so they match 1:1 before you submit.

1. Everyone can view tenders (not drafts). Only logged-in users can see bids, and only admins manage users, tenders and awards.
2. Only an admin creates tenders. Status moves only like this: draft -> open -> closed -> awarded, and draft/open -> cancelled. A new or published tender needs a future deadline. Only a draft can be edited.
3. A bid is accepted only if the tender status is 'open'.
4. A bid is rejected if the SERVER time is at or past the tender deadline. (KEY FEATURE)
5. Bid amount must be greater than 0 and not higher than the tender budget.
6. A bidder can have only one active bid per tender (a withdrawn bid does not count).
7. A bidder can revise or withdraw only their OWN bid, only while it is 'submitted', the tender is open and the deadline has not passed.
8. A tender can be awarded only when it is 'closed', to a 'submitted' bid of that same tender. The winner becomes 'awarded', all other submitted bids become 'rejected'.

Key feature: Rule 4. React can hide the Bid button after the deadline, but anyone can call the API
directly with Postman. Only PHP, using the server clock, can really stop a late bid.

Status codes: 401 not logged in, 403 wrong role / not your bid, 404 not found, 405 wrong method,
409 breaks a rule, 422 invalid input.

Demo logins: admin / admin@123, bidder01..bidder03 / bidder@123
Sample data: tender 1 open (PASS), tender 2 open but deadline passed (FAIL rule 4), tender 3 closed with 2 bids (award test / FAIL rule 3),
tender 4 draft, tender 5 awarded. Bidder01 already has a bid on tender 1 (FAIL rule 6).
