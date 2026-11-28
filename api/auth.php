<?php
// /api/auth.php
//   POST   {username, password} -> log in (200 / 401)
//   GET                         -> who am I? (200 / 401)
//   DELETE                      -> log out
require __DIR__ . '/_db.php';
require __DIR__ . '/_auth.php';

switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET':
        json_out(require_login());

    case 'POST':
        $in = json_in();
        $username = trim((string)($in['username'] ?? ''));
        $password = (string)($in['password'] ?? '');
        if ($username === '' || $password === '') json_out(['error' => 'Username and password are required'], 422);

        $stmt = db()->prepare('SELECT id, username, password_hash, full_name, company, role FROM users WHERE username = ?');
        $stmt->execute([$username]);
        $u = $stmt->fetch();
        if (!$u || !password_verify($password, $u['password_hash'])) json_out(['error' => 'Wrong username or password'], 401);

        session_regenerate_id(true);
        unset($u['password_hash']);
        $_SESSION['user'] = $u;
        json_out($u);

    case 'DELETE':
        $_SESSION = [];
        session_destroy();
        json_out(['ok' => true]);

    default:
        json_out(['error' => 'Method not allowed'], 405);
}
