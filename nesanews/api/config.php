<?php
// api/config.php
// File ini mengelola koneksi ke database MySQL

// Mengizinkan akses dari domain mana saja (untuk development)
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json; charset=UTF-8');

// Handle preflight request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Konfigurasi Database
define('DB_HOST', 'localhost');
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_NAME', 'test');

// Fungsi untuk membuat koneksi database
function getDBConnection() {
    $conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
    
    // Cek koneksi
    if ($conn->connect_error) {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'message' => 'Koneksi database gagal: ' . $conn->connect_error
        ]);
        exit();
    }
    
    // Set charset ke UTF-8
    $conn->set_charset('utf8mb4');
    
    return $conn;
}

// Fungsi helper untuk response JSON
function sendResponse($success, $message, $data = null, $httpCode = 200) {
    http_response_code($httpCode);
    $response = [
        'success' => $success,
        'message' => $message
    ];
    
    if ($data !== null) {
        $response['data'] = $data;
    }
    
    echo json_encode($response);
    exit();
}

// Fungsi untuk validasi input
function sanitizeInput($data) {
    $data = trim($data);
    $data = stripslashes($data);
    $data = htmlspecialchars($data);
    return $data;
}

// Fungsi untuk validasi email
function isValidEmail($email) {
    return filter_var($email, FILTER_VALIDATE_EMAIL);
}

// Fungsi untuk hash password
function hashPassword($password) {
    return password_hash($password, PASSWORD_DEFAULT);
}

// Fungsi untuk verify password
function verifyPassword($password, $hash) {
    return password_verify($password, $hash);
}

// Fungsi untuk generate session token
function generateToken() {
    return bin2hex(random_bytes(32));
}

// Fungsi untuk cek apakah user sudah login
function isLoggedIn() {
    if (session_status() === PHP_SESSION_NONE) {
        session_start();
    }
    return isset($_SESSION['user_id']) && !empty($_SESSION['user_id']);
}

// Fungsi untuk get user dari session
function getCurrentUser() {
    if (session_status() === PHP_SESSION_NONE) {
        session_start();
    }
    
    // Hapus session_start() di dalam isLoggedIn() jika dipanggil dari sini, 
    // atau biarkan fungsi isLoggedIn yang sudah kita perbaiki di atas menangani pengecekan.
    
    if (!isLoggedIn()) {
        return null;
    }
    
    $conn = getDBConnection();
    $userId = $_SESSION['user_id'];
    
    $stmt = $conn->prepare("SELECT id_user, nama_dpn, nama_blkg, email, role, foto_profil FROM user WHERE id_user = ?");
    $stmt->bind_param("i", $userId);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 0) {
        return null;
    }
    
    $user = $result->fetch_assoc();
    $stmt->close();
    $conn->close();
    
    return $user;
}

// Fungsi untuk cek authorization berdasarkan role
function requireRole($allowedRoles = []) {
    $user = getCurrentUser();
    
    if (!$user) {
        sendResponse(false, 'Unauthorized: Please login first', null, 401);
    }
    
    if (!empty($allowedRoles) && !in_array($user['role'], $allowedRoles)) {
        sendResponse(false, 'Forbidden: You do not have permission', null, 403);
    }
    
    return $user;
}
?>