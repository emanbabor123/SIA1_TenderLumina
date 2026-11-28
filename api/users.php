<?php
// /api/users.php
//   GET   (admin only)  -> list users (never returns password hashes)
//   POST  (public)      -> a company registers as a BIDDER. The role can never be chosen by the client.
require __DIR__ . '/_db.php';
require __DIR__ . '/_auth.php';

switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET':
        require_role('admin');
        json_out(db()->query('SELECT id, username, full_name, company, role, created_at FROM users ORDER BY id')->fetchAll());

    case 'POST':
        $in = json_in();
        $username = trim((string)($in['username'] ?? ''));
        $password = (string)($in['password'] ?? '');
        $fullName = trim((string)($in['full_name'] ?? ''));
        $company  = trim((string)($in['company'] ?? ''));

        if (!preg_match('/^[A-Za-z0-9_.-]{3,50}$/', $username)) json_out(['error' => 'Username must be 3-50 characters (letters, numbers, . _ -)'], 422);
        if (strlen($password) < 8) json_out(['error' => 'Password must be at least 8 characters'], 422);
        if ($fullName === '' || mb_strlen($fullName) > 100) json_out(['error' => 'Full name is required (max 100 characters)'], 422);
        if (mb_strlen($company) > 120) json_out(['error' => 'Company is too long (max 120 characters)'], 422);

        $exists = db()->prepare('SELECT id FROM users WHERE username = ?');
        $exists->execute([$username]);
        if ($exists->fetch()) json_out(['error' => 'Username is already taken'], 409);

        $stmt = db()->prepare("INSERT INTO users (username, password_hash, full_name, company, role) VALUES (?, ?, ?, ?, 'bidder')");
        $stmt->execute([$username, password_hash($password, PASSWORD_BCRYPT), $fullName, $company ?: null]);
        json_out(['id' => (int)db()->lastInsertId(), 'username' => $username, 'role' => 'bidder'], 201);

    default:
        json_out(['error' => 'Method not allowed'], 405);
}
