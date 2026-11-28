<?php
// /api/tenders.php
//   GET   [?id=] [?status=]  -> public. Drafts are visible to admin only.
//   POST  (admin)            -> create a tender
//   PUT   ?id= (admin)       -> {action: update|publish|close|cancel|award, ...}
require __DIR__ . '/_db.php';
require __DIR__ . '/_auth.php';
require __DIR__ . '/_rules.php';

$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) ? (int)$_GET['id'] : null;

const TENDER_SELECT = "SELECT t.id, t.reference_no, t.title, t.description, t.budget, t.deadline, t.status,
        t.awarded_bid_id, t.created_at,
        (SELECT COUNT(*) FROM bids b WHERE b.tender_id = t.id AND b.status <> 'withdrawn') AS bid_count,
        (SELECT COALESCE(u.company, u.full_name) FROM bids wb JOIN users u ON u.id = wb.bidder_id
           WHERE wb.id = t.awarded_bid_id) AS winner
    FROM tenders t";

switch ($method) {
    case 'GET':
        $user = current_user();
        $isAdmin = $user && $user['role'] === 'admin';
        $where = []; $args = [];
        if ($id) { $where[] = 't.id = ?'; $args[] = $id; }
        if (!empty($_GET['status'])) {
            if (!in_array($_GET['status'], ['draft','open','closed','awarded','cancelled'], true)) json_out(['error' => 'Unknown status'], 422);
            $where[] = 't.status = ?'; $args[] = $_GET['status'];
        }
        if (!$isAdmin) $where[] = "t.status <> 'draft'";
        $sql = TENDER_SELECT . ($where ? ' WHERE ' . implode(' AND ', $where) : '') . ' ORDER BY t.id DESC';
        $stmt = db()->prepare($sql);
        $stmt->execute($args);
        $rows = $stmt->fetchAll();
        if ($id) {
            if (!$rows) json_out(['error' => 'Tender not found'], 404);
            json_out($rows[0]);
        }
        json_out($rows);

    case 'POST':
        $admin = require_role('admin');
        $in = json_in();
        $ref   = trim((string)($in['reference_no'] ?? ''));
        $title = trim((string)($in['title'] ?? ''));
        $desc  = trim((string)($in['description'] ?? ''));
        $status = (string)($in['status'] ?? 'draft');
        $deadline = parse_datetime($in['deadline'] ?? null);

        if ($ref === '' || mb_strlen($ref) > 30) json_out(['error' => 'reference_no is required (max 30 characters)'], 422);
        if ($title === '' || mb_strlen($title) > 200) json_out(['error' => 'Title is required (max 200 characters)'], 422);
        if (!is_numeric($in['budget'] ?? null) || (float)$in['budget'] <= 0) json_out(['error' => 'Budget must be a number greater than 0'], 422);
        if (!$deadline) json_out(['error' => 'Deadline must look like 2030-12-31 17:00:00'], 422);
        if (!in_array($status, ['draft', 'open'], true)) json_out(['error' => "A new tender can only start as 'draft' or 'open'"], 422);
        // RULE 2: the deadline of a new tender must be in the future
        if (new DateTime($deadline) <= new DateTime('now')) json_out(['error' => 'Rule 2: deadline must be in the future'], 422);

        $dup = db()->prepare('SELECT id FROM tenders WHERE reference_no = ?');
        $dup->execute([$ref]);
        if ($dup->fetch()) json_out(['error' => 'reference_no already exists'], 409);

        $stmt = db()->prepare('INSERT INTO tenders (reference_no, title, description, budget, deadline, status, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)');
        $stmt->execute([$ref, $title, $desc ?: null, round((float)$in['budget'], 2), $deadline, $status, $admin['id']]);
        json_out(['id' => (int)db()->lastInsertId(), 'reference_no' => $ref, 'status' => $status], 201);

    case 'PUT':
        require_role('admin');
        if (!$id) json_out(['error' => 'Missing id'], 400);
        $in = json_in();
        $action = (string)($in['action'] ?? '');

        $pdo = db();
        $pdo->beginTransaction();
        $tender = get_tender($id, true);   // row is locked until commit, so two admins cannot clash

        if ($action === 'update') {
            // Only a DRAFT can be edited
            if ($tender['status'] !== 'draft') json_out(['error' => "Rule 2: only a draft tender can be edited (this one is '{$tender['status']}')"], 409);
            $title = trim((string)($in['title'] ?? $tender['title']));
            $desc  = array_key_exists('description', $in) ? trim((string)$in['description']) : $tender['description'];
            $budget = $in['budget'] ?? $tender['budget'];
            $deadline = isset($in['deadline']) ? parse_datetime($in['deadline']) : $tender['deadline'];
            if ($title === '' || mb_strlen($title) > 200) json_out(['error' => 'Title is required (max 200 characters)'], 422);
            if (!is_numeric($budget) || (float)$budget <= 0) json_out(['error' => 'Budget must be a number greater than 0'], 422);
            if (!$deadline) json_out(['error' => 'Deadline must look like 2030-12-31 17:00:00'], 422);
            $pdo->prepare('UPDATE tenders SET title = ?, description = ?, budget = ?, deadline = ? WHERE id = ?')
                ->execute([$title, $desc ?: null, round((float)$budget, 2), $deadline, $id]);
            $pdo->commit();
            json_out(['ok' => true]);
        }

        if ($action === 'award') {
            $bidId = (int)($in['bid_id'] ?? 0);
            if (!$bidId) json_out(['error' => 'bid_id is required'], 422);
            $bid = get_bid($bidId, true);
            rule_can_award($tender, $bid);                       // RULE 8
            $pdo->prepare("UPDATE bids SET status = 'awarded' WHERE id = ?")->execute([$bidId]);
            $pdo->prepare("UPDATE bids SET status = 'rejected' WHERE tender_id = ? AND id <> ? AND status = 'submitted'")->execute([$id, $bidId]);
            $pdo->prepare("UPDATE tenders SET status = 'awarded', awarded_bid_id = ? WHERE id = ?")->execute([$bidId, $id]);
            $pdo->commit();
            json_out(['ok' => true, 'status' => 'awarded', 'awarded_bid_id' => $bidId]);
        }

        // publish / close / cancel
        $to = rule_tender_transition($tender, $action);          // RULE 2
        if ($action === 'publish' && new DateTime($tender['deadline']) <= new DateTime('now')) {
            json_out(['error' => 'Rule 2: deadline is already in the past, edit the deadline before publishing'], 409);
        }
        $pdo->prepare('UPDATE tenders SET status = ? WHERE id = ?')->execute([$to, $id]);
        $pdo->commit();
        json_out(['ok' => true, 'status' => $to]);

    default:
        json_out(['error' => 'Method not allowed'], 405);
}