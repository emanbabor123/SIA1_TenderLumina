<?php
// HELPER (not called directly). Login state is kept in a PHP session (cookie).
require_once __DIR__ . '/_db.php';

if (session_status() !== PHP_SESSION_ACTIVE) {
    session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax', 'path' => '/']);
    session_start();
}

// Logged-in user or null.
function current_user(): ?array {
    return $_SESSION['user'] ?? null;
}

// 401 if not logged in.
function require_login(): array {
    $u = current_user();
    if (!$u) json_out(['error' => 'Please log in first'], 401);
    return $u;
}

// 401 if not logged in, 403 if the role is not allowed.
function require_role(string ...$roles): array {
    $u = require_login();
    if (!in_array($u['role'], $roles, true)) json_out(['error' => 'Your role is not allowed to do this'], 403);
    return $u;
}
