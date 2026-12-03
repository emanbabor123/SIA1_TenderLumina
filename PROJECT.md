# TenderLumina: Public Bidding Tracker

**Developer:** Emmanuel Babor (BSIT-3A) · **Users:** Bids committee, Bidder  
**Final pull request deadline:** Friday, December 4

---

## Problem statement

The Sta. Lumina bids and awards committee posts invitations on a bulletin board and receives bids in envelopes.
Bidders cannot easily see open projects, and the abstract of bids is prepared by hand.

## General objective

To develop a bidding tracker that lists open projects and ranks submitted bids.

## Core modules (deliver all of them)

- Login for each role (Bids committee, Bidder), with pages and API checks per role
- Projects for bid (with approved budget and deadline): full CRUD
- Bidders: full CRUD
- Bids: full CRUD
- Key feature: after the deadline, bids are ranked from lowest, and any bid above the approved budget is marked non-compliant
- Search or filter on the main list, with pagination once records pass 20

**Main CRUD resources (minimum):** Projects for bid, Bidders, Bids  
**Key feature beyond CRUD:** After the deadline, bids are ranked from lowest, and any bid above the approved budget is marked non-compliant

## Who can do what

Bidders register and submit one bid per project before the deadline, and cannot see other bids until results are
posted. The committee manages projects and posts results.

---

## Requirements for every IT304 system

| Area | Requirement |
| --- | --- |
| Stack | React (Vite) frontend + PHP API in `api/` + MySQL in `database.sql`, on the IT304 template |
| Login and roles | Login with hashed passwords; every PHP endpoint checks the user's role on the server |
| CRUD | Full create, read, update, delete on at least 3 resources |
| Key feature | The feature above works and is enforced in PHP, not only in React |
| Security | Prepared statements only (`?` placeholders), no passwords in the code |
| Data | `database.sql` creates all tables and sample data, and can be imported twice. Your live site is public: sample data only |
| Design | Works on a phone and a laptop |
| Workflow | Work on `dev`; every release goes through a pull request to `main` |

## How to build it: **P**roblems **R**equire **D**ata, **A**PIs, **F**rontends, **T**ests

| Step | Do this | By |
| --- | --- | --- |
| 1. Problem | List the pain points above and what your system must guarantee | Nov 11 |
| 2. Requirements | Write your roles, resources and rules (who can do what) in your README | Nov 11 |
| 3. Database | `database.sql`: one table per resource, foreign keys, sample data | Nov 18 |
| 4. API | `api/*.php`: login, roles, CRUD, the key feature | Nov 25 |
| 5. Frontend | React pages, one per task, phone-friendly | Nov 25 |
| 6. Test and deploy | Try to break each rule, build, push to `dev`, open a pull request | Dec 4 |

## How you'll be graded (100 points)

Graded on your **live site**, released from `main`, against this file. Full rubric: ask your instructor for the IT304 Final Project Rubric.

| Criterion | Points |
| --- | --- |
| Core modules: every module above works | 25 |
| Key feature: works and is enforced in PHP | 20 |
| Login and roles: hashed passwords, roles checked in PHP | 15 |
| Database: `database.sql` with tables, foreign keys, sample data | 10 |
| Security: prepared statements, no secrets in the code | 10 |
| Design: usable on a phone and a laptop | 10 |
| Workflow: steady commits, pull request by Dec 4 | 10 |

AI tools are allowed, but you must be able to explain any part of your code during the demo.
