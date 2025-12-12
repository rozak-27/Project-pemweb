<?php
// api/auth.php
// File ini mengelola authentication: login, register, logout, get session

require_once 'config.php';

// Start session
session_start();

// Get request method
$method = $_SERVER['REQUEST_METHOD'];

// Get action dari query parameter
$action = isset($_GET['action']) ? $_GET['action'] : '';

// Handle berbagai action
switch ($action) {
    case 'login':
        handleLogin();
        break;
    case 'register':
        handleRegister();
        break;
    case 'logout':
        handleLogout();
        break;
    case 'session':
        handleGetSession();
        break;
    case 'check':
        handleCheckEmail();
        break;
    default:
        sendResponse(false, 'Invalid action', null, 400);
}

// ==================== LOGIN ====================
function handleLogin() {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        sendResponse(false, 'Method not allowed', null, 405);
    }
    
    // Get input
    $input = json_decode(file_get_contents('php://input'), true);
    $email = isset($input['email']) ? sanitizeInput($input['email']) : '';
    $password = isset($input['password']) ? $input['password'] : '';
    
    // Validasi input
    if (empty($email) || empty($password)) {
        sendResponse(false, 'Email dan password harus diisi', null, 400);
    }
    
    if (!isValidEmail($email)) {
        sendResponse(false, 'Format email tidak valid', null, 400);
    }
    
    // Cek user di database
    $conn = getDBConnection();
    $stmt = $conn->prepare("SELECT id_user, nama_dpn, nama_blkg, email, password, role, foto_profil FROM user WHERE email = ?");
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 0) {
        sendResponse(false, 'Email atau password salah', null, 401);
    }
    
    $user = $result->fetch_assoc();
    
    // Verify password
    if (!verifyPassword($password, $user['password'])) {
        sendResponse(false, 'Email atau password salah', null, 401);
    }
    
    // Set session
    $_SESSION['user_id'] = $user['id_user'];
    $_SESSION['role'] = $user['role'];
    
    // Hapus password dari response
    unset($user['password']);
    
    $stmt->close();
    $conn->close();
    
    sendResponse(true, 'Login berhasil', [
        'user' => $user
    ]);
}

// ==================== REGISTER ====================
function handleRegister() {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        sendResponse(false, 'Method not allowed', null, 405);
    }
    
    // Get input
    $input = json_decode(file_get_contents('php://input'), true);
    $firstName = isset($input['firstName']) ? sanitizeInput($input['firstName']) : '';
    $lastName = isset($input['lastName']) ? sanitizeInput($input['lastName']) : '';
    $email = isset($input['email']) ? sanitizeInput($input['email']) : '';
    $password = isset($input['password']) ? $input['password'] : '';
    
    // Validasi input
    if (empty($firstName) || empty($lastName) || empty($email) || empty($password)) {
        sendResponse(false, 'Semua field harus diisi', null, 400);
    }
    
    if (!isValidEmail($email)) {
        sendResponse(false, 'Format email tidak valid', null, 400);
    }
    
    if (strlen($password) < 6) {
        sendResponse(false, 'Password minimal 6 karakter', null, 400);
    }
    
    // Cek apakah email sudah terdaftar
    $conn = getDBConnection();
    $stmt = $conn->prepare("SELECT id_user FROM user WHERE email = ?");
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows > 0) {
        sendResponse(false, 'Email sudah terdaftar', null, 400);
    }
    $stmt->close();
    
    // Hash password
    $hashedPassword = hashPassword($password);
    
    // Insert user baru
    $stmt = $conn->prepare("INSERT INTO user (nama_dpn, nama_blkg, email, password, role) VALUES (?, ?, ?, ?, 'user')");
    $stmt->bind_param("ssss", $firstName, $lastName, $email, $hashedPassword);
    
    if (!$stmt->execute()) {
        sendResponse(false, 'Gagal membuat akun', null, 500);
    }
    
    $userId = $conn->insert_id;
    $stmt->close();
    $conn->close();
    
    sendResponse(true, 'Akun berhasil dibuat! Silakan login', [
        'userId' => $userId
    ]);
}

// ==================== LOGOUT ====================
function handleLogout() {
    session_destroy();
    sendResponse(true, 'Logout berhasil');
}

// ==================== GET SESSION ====================
function handleGetSession() {
    $user = getCurrentUser();
    
    if (!$user) {
        sendResponse(false, 'Not logged in', null, 401);
    }
    
    sendResponse(true, 'Session active', [
        'user' => $user
    ]);
}

// ==================== CHECK EMAIL ====================
function handleCheckEmail() {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        sendResponse(false, 'Method not allowed', null, 405);
    }
    
    $input = json_decode(file_get_contents('php://input'), true);
    $email = isset($input['email']) ? sanitizeInput($input['email']) : '';
    
    if (empty($email)) {
        sendResponse(false, 'Email harus diisi', null, 400);
    }
    
    $conn = getDBConnection();
    $stmt = $conn->prepare("SELECT id_user FROM user WHERE email = ?");
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $result = $stmt->get_result();
    
    $exists = $result->num_rows > 0;
    
    $stmt->close();
    $conn->close();
    
    sendResponse(true, '', [
        'exists' => $exists
    ]);
}
?>