<?php
// HELPER (not called directly). The business rules live HERE so every endpoint uses the same checks.
// Each function stops the request with a JSON error when the rule is broken.
// 422 = bad input, 409 = request is valid but breaks a rule, 404 = not found.
require_once __DIR__ . '/_db.php';

// Reads a numeric id from the query string (?id=, ?tender_id=). Missing -> null.
// Not a positive whole number (abc, -5, 1.5) -> 422. Huge numbers are fine: they simply will not be found (404).
function id_param(string $key): ?int {
    if (!isset($_GET[$key]) || $_GET[$key] === '') return null;
    $v = $_GET[$key];
    if (!is_string($v) || !ctype_digit($v) || (int)$v < 1) json_out(['error' => "$key must be a positive whole number"], 422);
    return (int)$v;
}

function get_tender(int $id, bool $lock = false): array {
    $stmt = db()->prepare('SELECT * FROM tenders WHERE id = ?' . ($lock ? ' FOR UPDATE' : ''));
    $stmt->execute([$id]);
    $t = $stmt->fetch();
    if (!$t) json_out(['error' => 'Tender not found'], 404);
    return $t;
}

function get_bid(int $id, bool $lock = false): array {
    $stmt = db()->prepare('SELECT * FROM bids WHERE id = ?' . ($lock ? ' FOR UPDATE' : ''));
    $stmt->execute([$id]);
    $b = $stmt->fetch();
    if (!$b) json_out(['error' => 'Bid not found'], 404);
    return $b;
}

// Parse "YYYY-MM-DD HH:MM[:SS]" (also accepts "T" between date and time). Returns normalized string or null.
function parse_datetime($v): ?string {
    if (!is_string($v)) return null;
    $v = str_replace('T', ' ', trim($v));
    foreach (['Y-m-d H:i:s', 'Y-m-d H:i'] as $fmt) {
        $d = DateTime::createFromFormat($fmt, $v);
        if ($d && $d->format($fmt) === $v) return $d->format('Y-m-d H:i:s');
    }
    return null;
}

// RULE 3: bids are only accepted while the tender status is 'open'.
function rule_tender_is_open(array $tender): void {
    if ($tender['status'] !== 'open') {
        json_out(['error' => "Rule 3: tender is '{$tender['status']}', only open tenders accept bids"], 409);
    }
}

// RULE 4 (KEY FEATURE): no bid after the deadline. Uses the SERVER clock, not the browser's.
function rule_before_deadline(array $tender): void {
    if (new DateTime('now') >= new DateTime($tender['deadline'])) {
        json_out(['error' => 'Rule 4: the deadline has passed (' . $tender['deadline'] . ')'], 409);
    }
}

// RULE 5: amount must be a number greater than 0 and not above the tender budget.
function rule_valid_amount($amount, array $tender): float {
    if (!is_numeric($amount) || (float)$amount <= 0) json_out(['error' => 'Rule 5: amount must be a number greater than 0'], 422);
    if ((float)$amount > (float)$tender['budget']) {
        json_out(['error' => 'Rule 5: amount cannot be higher than the tender budget (' . $tender['budget'] . ')'], 422);
    }
    return round((float)$amount, 2);
}

// RULE 6: one active bid per bidder per tender (a withdrawn bid does not count).
function rule_no_duplicate_bid(int $tenderId, int $bidderId, ?int $ignoreBidId = null): void {
    $stmt = db()->prepare("SELECT id FROM bids WHERE tender_id = ? AND bidder_id = ? AND status <> 'withdrawn' AND id <> ?");
    $stmt->execute([$tenderId, $bidderId, $ignoreBidId ?? 0]);
    if ($stmt->fetch()) json_out(['error' => 'Rule 6: you already have an active bid on this tender'], 409);
}

// RULE 7: a bidder can change or withdraw only their OWN bid, and only while it is 'submitted'.
function rule_own_active_bid(array $bid, array $user): void {
    if ((int)$bid['bidder_id'] !== (int)$user['id']) json_out(['error' => 'Rule 7: this is not your bid'], 403);
    if ($bid['status'] !== 'submitted') json_out(['error' => "Rule 7: bid is '{$bid['status']}', it can no longer be changed"], 409);
}

// RULE 8: a tender can be awarded only when it is 'closed', to a 'submitted' bid that belongs to that tender.
function rule_can_award(array $tender, array $bid): void {
    if ($tender['status'] !== 'closed') json_out(['error' => "Rule 8: tender is '{$tender['status']}', close it before awarding"], 409);
    if ((int)$bid['tender_id'] !== (int)$tender['id']) json_out(['error' => 'Rule 8: that bid belongs to a different tender'], 422);
    if ($bid['status'] !== 'submitted') json_out(['error' => "Rule 8: bid is '{$bid['status']}', only submitted bids can win"], 409);
}

// RULE 2 helper: allowed status moves for tenders.
function rule_tender_transition(array $tender, string $action): string {
    $map = [
        'publish' => ['from' => ['draft'],          'to' => 'open'],
        'close'   => ['from' => ['open'],           'to' => 'closed'],
        'cancel'  => ['from' => ['draft', 'open'],  'to' => 'cancelled'],
    ];
    if (!isset($map[$action])) json_out(['error' => 'Unknown action'], 422);
    if (!in_array($tender['status'], $map[$action]['from'], true)) {
        json_out(['error' => "Rule 2: cannot {$action} a tender that is '{$tender['status']}'"], 409);
    }
    return $map[$action]['to'];
}