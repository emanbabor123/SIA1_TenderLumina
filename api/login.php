<?php
// /api/login.php
//   POST   {username, password} -> log in (starts a session cookie) | 401 wrong login | 422 empty
//   GET                         -> who am I? (401 if not logged in)
//   DELETE                      -> log out
require __DIR__ . '/_db.php';
require __DIR__ . '/_auth.php';

switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET':
        json_out(require_login());

    case 'POST':
        $in = json_in();
        $username = is_string($in['username'] ?? null) ? trim($in['username']) : '';
        $password = is_string($in['password'] ?? null) ? $in['password'] : '';
        if ($username === '' || $password === '') json_out(['error' => 'Username and password are required'], 422);

        $stmt = db()->prepare('SELECT id, username, password_hash, full_name, company, role FROM users WHERE username = ?');
        $stmt->execute([$username]);
        $row = $stmt->fetch();
        // Always run password_verify (even for an unknown user) so the response time does not reveal valid usernames.
        $hash = $row['password_hash'] ?? '$2y$10$2V6.nfE50qLQ872LDsfTieWo3Ig3MElBS1V3HUb9n.qmOgnz0XUj.';
        if (!password_verify($password, $hash) || !$row) json_out(['error' => 'Wrong username or password'], 401);

        session_regenerate_id(true);
        unset($row['password_hash']);
        $_SESSION['user'] = $row;
        json_out($row);

    case 'DELETE':
        $_SESSION = [];
        session_destroy();
        json_out(['ok' => true]);

    default:
        json_out(['error' => 'Method not allowed'], 405);
}