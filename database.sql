-- TenderLumina: public bidding tracker
-- Tables: users, tenders, bids
-- No CREATE DATABASE / USE lines. The server picks the database for you.
-- Demo logins:
--   admin / admin@123
--   bidder01, bidder02, bidder03 / bidder@123

DROP TABLE IF EXISTS bids;
DROP TABLE IF EXISTS tenders;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  company VARCHAR(120) NULL,
  role ENUM('admin','bidder') NOT NULL DEFAULT 'bidder',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE tenders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  reference_no VARCHAR(30) NOT NULL UNIQUE,
  title VARCHAR(200) NOT NULL,
  description TEXT NULL,
  budget DECIMAL(14,2) NOT NULL,
  deadline DATETIME NOT NULL,
  status ENUM('draft','open','closed','awarded','cancelled') NOT NULL DEFAULT 'draft',
  awarded_bid_id INT NULL,
  created_by INT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_tender_admin FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE bids (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tender_id INT NOT NULL,
  bidder_id INT NOT NULL,
  amount DECIMAL(14,2) NOT NULL,
  proposal TEXT NULL,
  status ENUM('submitted','withdrawn','awarded','rejected') NOT NULL DEFAULT 'submitted',
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_bid_tender FOREIGN KEY (tender_id) REFERENCES tenders(id),
  CONSTRAINT fk_bid_bidder FOREIGN KEY (bidder_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------- USERS ----------
INSERT INTO users (id, username, password_hash, full_name, company, role) VALUES
 (1,'admin',   '$2y$10$epCKH2DBARM97pXsPAldke7XOb6CpAipRquqf59ofqBP2QKs0UUny','Procurement Officer',NULL,'admin'),
 (2,'bidder01','$2y$10$An9N/cjX.44C.DuEG/KLweYtn5fdDTNfBCPm3nR1hpbzuAVE5a5D.','Juan Dela Cruz','JDC Builders','bidder'),
 (3,'bidder02','$2y$10$An9N/cjX.44C.DuEG/KLweYtn5fdDTNfBCPm3nR1hpbzuAVE5a5D.','Maria Santos','Santos Supplies','bidder'),
 (4,'bidder03','$2y$10$An9N/cjX.44C.DuEG/KLweYtn5fdDTNfBCPm3nR1hpbzuAVE5a5D.','Pedro Reyes','Reyes IT Solutions','bidder');

-- ---------- TENDERS ----------
-- 1 OPEN, deadline far in the future  -> bidding should PASS
-- 2 OPEN, but deadline already passed -> bidding should FAIL (Rule 4)
-- 3 CLOSED, has 2 bids                -> ready to AWARD; bidding should FAIL (Rule 3)
-- 4 DRAFT                             -> bidding should FAIL (Rule 3); hidden from the public
-- 5 AWARDED                           -> already has a winner
INSERT INTO tenders (id, reference_no, title, description, budget, deadline, status, awarded_bid_id, created_by) VALUES
 (1,'TL-2026-001','Construction of Barangay Health Center','Single-storey health center, 120 sqm.',          500000.00,'2030-12-31 17:00:00','open',     NULL,1),
 (2,'TL-2026-002','Supply of Office Computers',            '20 desktop units with 3-year warranty.',         300000.00,'2026-01-15 17:00:00','open',     NULL,1),
 (3,'TL-2026-003','Road Concreting, Purok 4',              '350 meters, 5 meters wide, 6 inches thick.',     800000.00,'2026-06-30 17:00:00','closed',   NULL,1),
 (4,'TL-2026-004','School Library Renovation',             'Draft: not yet published.',                      250000.00,'2030-06-30 17:00:00','draft',    NULL,1),
 (5,'TL-2026-005','Street Lighting Installation',          '40 solar street lights along the highway.',      400000.00,'2026-03-31 17:00:00','awarded',  NULL,1);

-- ---------- BIDS ----------
-- Bid 1: bidder01 already has an active bid on tender 1 -> a second bid by bidder01 should FAIL (Rule 6)
INSERT INTO bids (id, tender_id, bidder_id, amount, proposal, status) VALUES
 (1,1,2,450000.00,'Completion in 90 days using certified materials.','submitted'),
 (2,3,2,760000.00,'Concrete mix class A, 60-day completion.',         'submitted'),
 (3,3,3,720000.00,'Concrete mix class A, 75-day completion.',         'submitted'),
 (4,5,3,385000.00,'Solar lights with 2-year warranty.',               'awarded'),
 (5,5,4,395000.00,'Solar lights with 1-year warranty.',               'rejected');

UPDATE tenders SET awarded_bid_id = 4 WHERE id = 5;
