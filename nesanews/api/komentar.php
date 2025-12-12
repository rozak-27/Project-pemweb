<?php
// api/komentar.php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = isset($_GET['action']) ? $_GET['action'] : '';

switch ($action) {
    case 'list':
        handleListKomentar();
        break;
    case 'create':
        handleCreateKomentar();
        break;
    case 'delete':
        handleDeleteKomentar();
        break;
    default:
        sendResponse(false, 'Invalid action', null, 400);
}

// 1. AMBIL DAFTAR KOMENTAR
function handleListKomentar() {
    $idBerita = isset($_GET['id_berita']) ? intval($_GET['id_berita']) : 0;
    
    if ($idBerita === 0) {
        sendResponse(false, 'ID Berita diperlukan', null, 400);
    }

    $conn = getDBConnection();
    // Join dengan tabel user untuk dapat nama & foto
    $query = "SELECT k.*, u.nama_dpn, u.nama_blkg, u.foto_profil, u.role 
              FROM komentar k 
              JOIN user u ON k.id_user = u.id_user 
              WHERE k.id_berita = ? 
              ORDER BY k.tgl_komentar DESC";
              
    $stmt = $conn->prepare($query);
    $stmt->bind_param("i", $idBerita);
    $stmt->execute();
    $result = $stmt->get_result();
    
    $komentar = [];
    while ($row = $result->fetch_assoc()) {
        $row['nama_lengkap'] = $row['nama_dpn'] . ' ' . $row['nama_blkg'];
        $komentar[] = $row;
    }
    
    // Cek user yang sedang login (untuk izin hapus)
    $currentUser = getCurrentUser();
    $currentUserId = $currentUser ? $currentUser['id_user'] : 0;
    $currentUserRole = $currentUser ? $currentUser['role'] : '';

    sendResponse(true, 'Data komentar diambil', [
        'komentar' => $komentar,
        'currentUserId' => $currentUserId,
        'currentUserRole' => $currentUserRole
    ]);
}

// 2. TAMBAH KOMENTAR BARU
function handleCreateKomentar() {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        sendResponse(false, 'Method not allowed', null, 405);
    }

    $user = getCurrentUser();
    if (!$user) {
        sendResponse(false, 'Silakan login untuk berkomentar', null, 401);
    }

    $input = json_decode(file_get_contents('php://input'), true);
    $isi = isset($input['isi']) ? sanitizeInput($input['isi']) : '';
    $idBerita = isset($input['id_berita']) ? intval($input['id_berita']) : 0;

    if (empty($isi) || $idBerita === 0) {
        sendResponse(false, 'Komentar tidak boleh kosong', null, 400);
    }

    $conn = getDBConnection();
    $stmt = $conn->prepare("INSERT INTO komentar (isi_komentar, id_user, id_berita) VALUES (?, ?, ?)");
    $stmt->bind_param("sii", $isi, $user['id_user'], $idBerita);

    if ($stmt->execute()) {
        sendResponse(true, 'Komentar berhasil dikirim');
    } else {
        sendResponse(false, 'Gagal mengirim komentar', null, 500);
    }
}

// 3. HAPUS KOMENTAR (Admin & Pemilik)
function handleDeleteKomentar() {
    if ($_SERVER['REQUEST_METHOD'] !== 'DELETE') {
        sendResponse(false, 'Method not allowed', null, 405);
    }

    $user = getCurrentUser();
    if (!$user) {
        sendResponse(false, 'Unauthorized', null, 401);
    }

    $idKomentar = isset($_GET['id']) ? intval($_GET['id']) : 0;
    
    $conn = getDBConnection();
    
    // Cek kepemilikan komentar
    $check = $conn->prepare("SELECT id_user FROM komentar WHERE id_komentar = ?");
    $check->bind_param("i", $idKomentar);
    $check->execute();
    $res = $check->get_result();
    
    if ($res->num_rows === 0) {
        sendResponse(false, 'Komentar tidak ditemukan', null, 404);
    }
    
    $data = $res->fetch_assoc();
    
    // Hanya boleh hapus jika Admin atau Pemilik Komentar
    if ($user['role'] !== 'admin' && $user['id_user'] !== $data['id_user']) {
        sendResponse(false, 'Anda tidak berhak menghapus komentar ini', null, 403);
    }

    $stmt = $conn->prepare("DELETE FROM komentar WHERE id_komentar = ?");
    $stmt->bind_param("i", $idKomentar);
    
    if ($stmt->execute()) {
        sendResponse(true, 'Komentar dihapus');
    } else {
        sendResponse(false, 'Gagal menghapus', null, 500);
    }
}
?>