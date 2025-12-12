<?php
// api/user.php
// File ini mengelola CRUD user (admin only)

require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = isset($_GET['action']) ? $_GET['action'] : '';

switch ($action) {
    case 'list':
        handleGetUsers();
        break;
    case 'detail':
        handleGetUserDetail();
        break;
    case 'update':
        handleUpdateUser();
        break;
    case 'update-profile':
        handleUpdateProfile();
        break;
    case 'delete':
        handleDeleteUser();
        break;
    case 'change-role':
        handleChangeRole();
        break;
    default:
        sendResponse(false, 'Invalid action', null, 400);
}

// ==================== GET LIST USERS ====================
function handleGetUsers() {
    // Hanya admin yang bisa lihat semua user
    $user = requireRole(['admin']);
    
    $conn = getDBConnection();
    
    $query = "SELECT id_user, nama_dpn, nama_blkg, email, role, foto_profil, tgl_daftar, tgl_update FROM user ORDER BY tgl_daftar DESC";
    $result = $conn->query($query);
    
    $users = [];
    while ($row = $result->fetch_assoc()) {
        $row['nama_lengkap'] = $row['nama_dpn'] . ' ' . $row['nama_blkg'];
        $users[] = $row;
    }
    
    $conn->close();
    
    sendResponse(true, 'Data user berhasil diambil', [
        'users' => $users,
        'total' => count($users)
    ]);
}

// ==================== GET USER DETAIL ====================
function handleGetUserDetail() {
    $currentUser = getCurrentUser();
    if (!$currentUser) {
        sendResponse(false, 'Unauthorized', null, 401);
    }
    
    $id = isset($_GET['id']) ? intval($_GET['id']) : 0;
    
    // User hanya bisa lihat detail diri sendiri, kecuali admin
    if ($currentUser['role'] !== 'admin' && $id != $currentUser['id_user']) {
        sendResponse(false, 'Forbidden', null, 403);
    }
    
    $conn = getDBConnection();
    
    $stmt = $conn->prepare("SELECT id_user, nama_dpn, nama_blkg, email, role, foto_profil, tgl_daftar FROM user WHERE id_user = ?");
    $stmt->bind_param("i", $id);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 0) {
        sendResponse(false, 'User tidak ditemukan', null, 404);
    }
    
    $user = $result->fetch_assoc();
    
    $stmt->close();
    $conn->close();
    
    sendResponse(true, 'Detail user berhasil diambil', [
        'user' => $user
    ]);
}

// ==================== UPDATE USER (ADMIN) ====================
function handleUpdateUser() {
    if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
        sendResponse(false, 'Method not allowed', null, 405);
    }
    
    // Hanya admin yang bisa update user lain
    $currentUser = requireRole(['admin']);
    
    $input = json_decode(file_get_contents('php://input'), true);
    $id = isset($input['id']) ? intval($input['id']) : 0;
    $firstName = isset($input['firstName']) ? sanitizeInput($input['firstName']) : '';
    $lastName = isset($input['lastName']) ? sanitizeInput($input['lastName']) : '';
    $email = isset($input['email']) ? sanitizeInput($input['email']) : '';
    $role = isset($input['role']) ? sanitizeInput($input['role']) : '';
    
    if ($id === 0 || empty($firstName) || empty($lastName) || empty($email)) {
        sendResponse(false, 'Semua field harus diisi', null, 400);
    }
    
    if (!isValidEmail($email)) {
        sendResponse(false, 'Format email tidak valid', null, 400);
    }
    
    $allowedRoles = ['admin', 'redaktur', 'jurnalis', 'user'];
    if (!empty($role) && !in_array($role, $allowedRoles)) {
        sendResponse(false, 'Role tidak valid', null, 400);
    }
    
    $conn = getDBConnection();
    
    // Cek email duplikat
    $stmt = $conn->prepare("SELECT id_user FROM user WHERE email = ? AND id_user != ?");
    $stmt->bind_param("si", $email, $id);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows > 0) {
        sendResponse(false, 'Email sudah digunakan oleh user lain', null, 400);
    }
    $stmt->close();
    
    // Update user
    if (!empty($role)) {
        $stmt = $conn->prepare("UPDATE user SET nama_dpn = ?, nama_blkg = ?, email = ?, role = ? WHERE id_user = ?");
        $stmt->bind_param("ssssi", $firstName, $lastName, $email, $role, $id);
    } else {
        $stmt = $conn->prepare("UPDATE user SET nama_dpn = ?, nama_blkg = ?, email = ? WHERE id_user = ?");
        $stmt->bind_param("sssi", $firstName, $lastName, $email, $id);
    }
    
    if (!$stmt->execute()) {
        sendResponse(false, 'Gagal mengupdate user', null, 500);
    }
    
    $stmt->close();
    $conn->close();
    
    sendResponse(true, 'User berhasil diupdate');
}

// ==================== UPDATE PROFILE (SELF) ====================
function handleUpdateProfile() {
    if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
        sendResponse(false, 'Method not allowed', null, 405);
    }
    
    $currentUser = getCurrentUser();
    if (!$currentUser) {
        sendResponse(false, 'Unauthorized', null, 401);
    }
    
    $input = json_decode(file_get_contents('php://input'), true);
    $firstName = isset($input['firstName']) ? sanitizeInput($input['firstName']) : '';
    $lastName = isset($input['lastName']) ? sanitizeInput($input['lastName']) : '';
    $email = isset($input['email']) ? sanitizeInput($input['email']) : '';
    $password = isset($input['password']) ? $input['password'] : '';
    $fotoProfil = isset($input['fotoProfil']) ? $input['fotoProfil'] : '';
    
    if (empty($firstName) || empty($lastName) || empty($email)) {
        sendResponse(false, 'Nama dan email harus diisi', null, 400);
    }
    
    if (!isValidEmail($email)) {
        sendResponse(false, 'Format email tidak valid', null, 400);
    }
    
    if (!empty($password) && strlen($password) < 6) {
        sendResponse(false, 'Password minimal 6 karakter', null, 400);
    }
    
    $conn = getDBConnection();
    
    // Cek email duplikat
    $stmt = $conn->prepare("SELECT id_user FROM user WHERE email = ? AND id_user != ?");
    $stmt->bind_param("si", $email, $currentUser['id_user']);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows > 0) {
        sendResponse(false, 'Email sudah digunakan', null, 400);
    }
    $stmt->close();
    
    // Update profile
    if (!empty($password)) {
        $hashedPassword = hashPassword($password);
        $stmt = $conn->prepare("UPDATE user SET nama_dpn = ?, nama_blkg = ?, email = ?, password = ?, foto_profil = ? WHERE id_user = ?");
        $stmt->bind_param("sssssi", $firstName, $lastName, $email, $hashedPassword, $fotoProfil, $currentUser['id_user']);
    } else {
        $stmt = $conn->prepare("UPDATE user SET nama_dpn = ?, nama_blkg = ?, email = ?, foto_profil = ? WHERE id_user = ?");
        $stmt->bind_param("ssssi", $firstName, $lastName, $email, $fotoProfil, $currentUser['id_user']);
    }
    
    if (!$stmt->execute()) {
        sendResponse(false, 'Gagal mengupdate profil', null, 500);
    }
    
    $stmt->close();
    $conn->close();
    
    sendResponse(true, 'Profil berhasil diupdate');
}

// ==================== DELETE USER ====================
function handleDeleteUser() {
    if ($_SERVER['REQUEST_METHOD'] !== 'DELETE') {
        sendResponse(false, 'Method not allowed', null, 405);
    }
    
    $currentUser = requireRole(['admin']);
    
    $id = isset($_GET['id']) ? intval($_GET['id']) : 0;
    
    if ($id === 0) {
        sendResponse(false, 'ID user tidak valid', null, 400);
    }
    
    // Tidak bisa delete diri sendiri
    if ($id == $currentUser['id_user']) {
        sendResponse(false, 'Tidak bisa menghapus akun sendiri', null, 400);
    }
    
    $conn = getDBConnection();
    
    // Cek apakah user punya artikel
    $stmt = $conn->prepare("SELECT COUNT(*) as total FROM artikel WHERE id_user = ?");
    $stmt->bind_param("i", $id);
    $stmt->execute();
    $result = $stmt->get_result();
    $total = $result->fetch_assoc()['total'];
    $stmt->close();
    
    if ($total > 0) {
        sendResponse(false, 'User tidak bisa dihapus karena masih memiliki artikel', null, 400);
    }
    
    // Delete user
    $stmt = $conn->prepare("DELETE FROM user WHERE id_user = ?");
    $stmt->bind_param("i", $id);
    
    if (!$stmt->execute()) {
        sendResponse(false, 'Gagal menghapus user', null, 500);
    }
    
    $stmt->close();
    $conn->close();
    
    sendResponse(true, 'User berhasil dihapus');
}

// ==================== CHANGE ROLE ====================
function handleChangeRole() {
    if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
        sendResponse(false, 'Method not allowed', null, 405);
    }
    
    $currentUser = requireRole(['admin']);
    
    $input = json_decode(file_get_contents('php://input'), true);
    $id = isset($input['id']) ? intval($input['id']) : 0;
    $role = isset($input['role']) ? sanitizeInput($input['role']) : '';
    
    if ($id === 0 || empty($role)) {
        sendResponse(false, 'ID dan role harus diisi', null, 400);
    }
    
    $allowedRoles = ['admin', 'redaktur', 'jurnalis', 'user'];
    if (!in_array($role, $allowedRoles)) {
        sendResponse(false, 'Role tidak valid', null, 400);
    }
    
    // Tidak bisa ubah role sendiri
    if ($id == $currentUser['id_user']) {
        sendResponse(false, 'Tidak bisa mengubah role sendiri', null, 400);
    }
    
    $conn = getDBConnection();
    
    $stmt = $conn->prepare("UPDATE user SET role = ? WHERE id_user = ?");
    $stmt->bind_param("si", $role, $id);
    
    if (!$stmt->execute()) {
        sendResponse(false, 'Gagal mengubah role', null, 500);
    }
    
    $stmt->close();
    $conn->close();
    
    sendResponse(true, 'Role berhasil diubah');
}
?>