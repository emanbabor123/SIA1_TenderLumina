<?php
// /api/bids.php
//   GET   [?id=] [?tender_id=]  (login) -> admin sees all bids, a bidder sees only their own
//   POST  (bidder)              -> {tender_id, amount, proposal}  place a bid
//   PUT   ?id= (bidder)         -> {action: revise, amount, proposal} or {action: withdraw}
require __DIR__ . '/_db.php';
require __DIR__ . '/_auth.php';
require __DIR__ . '/_rules.php';

$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) ? (int)$_GET['id'] : null;

switch ($method) {
    case 'GET':
        $user = require_login();
        $where = []; $args = [];
        if ($user['role'] !== 'admin') { $where[] = 'b.bidder_id = ?'; $args[] = $user['id']; }
        if ($id) { $where[] = 'b.id = ?'; $args[] = $id; }
        if (!empty($_GET['tender_id'])) { $where[] = 'b.tender_id = ?'; $args[] = (int)$_GET['tender_id']; }
        $sql = "SELECT b.id, b.tender_id, t.reference_no, t.title AS tender_title, b.bidder_id,
                       u.full_name AS bidder_name, u.company, b.amount, b.proposal, b.status, b.submitted_at
                FROM bids b
                JOIN tenders t ON t.id = b.tender_id
                JOIN users u ON u.id = b.bidder_id"
             . ($where ? ' WHERE ' . implode(' AND ', $where) : '') . ' ORDER BY b.id DESC';
        $stmt = db()->prepare($sql);
        $stmt->execute($args);
        $rows = $stmt->fetchAll();
        if ($id) {
            if (!$rows) json_out(['error' => 'Bid not found'], 404);
            json_out($rows[0]);
        }
        json_out($rows);

    case 'POST':
        $user = require_role('bidder');                           // RULE 1: only bidders can bid
        $in = json_in();
        $tenderId = (int)($in['tender_id'] ?? 0);
        $proposal = trim((string)($in['proposal'] ?? ''));
        if (!$tenderId) json_out(['error' => 'tender_id is required'], 422);
        if (mb_strlen($proposal) > 2000) json_out(['error' => 'Proposal is too long (max 2000 characters)'], 422);

        $pdo = db();
        $pdo->beginTransaction();
        $tender = get_tender($tenderId, true);
        rule_tender_is_open($tender);                             // RULE 3
        rule_before_deadline($tender);                            // RULE 4  (key feature)
        $amount = rule_valid_amount($in['amount'] ?? null, $tender);   // RULE 5
        rule_no_duplicate_bid($tenderId, (int)$user['id']);       // RULE 6

        $pdo->prepare('INSERT INTO bids (tender_id, bidder_id, amount, proposal) VALUES (?, ?, ?, ?)')
            ->execute([$tenderId, $user['id'], $amount, $proposal ?: null]);
        $newId = (int)$pdo->lastInsertId();
        $pdo->commit();
        json_out(['id' => $newId, 'tender_id' => $tenderId, 'amount' => $amount, 'status' => 'submitted'], 201);

    case 'PUT':
        $user = require_role('bidder');
        if (!$id) json_out(['error' => 'Missing id'], 400);
        $in = json_in();
        $action = (string)($in['action'] ?? '');
        if (!in_array($action, ['revise', 'withdraw'], true)) json_out(['error' => "action must be 'revise' or 'withdraw'"], 422);

        $pdo = db();
        $pdo->beginTransaction();
        $bid = get_bid($id, true);
        rule_own_active_bid($bid, $user);                         // RULE 7
        $tender = get_tender((int)$bid['tender_id'], true);
        rule_tender_is_open($tender);                             // RULE 3 (also for changes)
        rule_before_deadline($tender);                            // RULE 4 (also for changes)

        if ($action === 'withdraw') {
            $pdo->prepare("UPDATE bids SET status = 'withdrawn' WHERE id = ?")->execute([$id]);
            $pdo->commit();
            json_out(['ok' => true, 'status' => 'withdrawn']);
        }

        $amount = rule_valid_amount($in['amount'] ?? null, $tender);   // RULE 5
        $proposal = array_key_exists('proposal', $in) ? trim((string)$in['proposal']) : $bid['proposal'];
        if (mb_strlen((string)$proposal) > 2000) json_out(['error' => 'Proposal is too long (max 2000 characters)'], 422);
        $pdo->prepare('UPDATE bids SET amount = ?, proposal = ? WHERE id = ?')->execute([$amount, $proposal ?: null, $id]);
        $pdo->commit();
        json_out(['ok' => true, 'amount' => $amount]);

    default:
        json_out(['error' => 'Method not allowed'], 405);
}