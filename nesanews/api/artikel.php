<?php
// api/artikel.php
// File ini mengelola CRUD artikel

require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = isset($_GET['action']) ? $_GET['action'] : '';

switch ($action) {
    case 'list':
        handleGetArtikel();
        break;
    case 'detail':
        handleGetDetailArtikel();
        break;
    case 'create':
        handleCreateArtikel();
        break;
    case 'update':
        handleUpdateArtikel();
        break;
    case 'delete':
        handleDeleteArtikel();
        break;
    case 'status':
        handleUpdateStatus();
        break;
    case 'stats':
        handleGetStats();
        break;
    default:
        sendResponse(false, 'Invalid action', null, 400);
}

// ==================== GET LIST ARTIKEL ====================
function handleGetArtikel() {
    $conn = getDBConnection();
    
    // Get filter parameters
    $status = isset($_GET['status']) ? sanitizeInput($_GET['status']) : '';
    $kategori = isset($_GET['kategori']) ? sanitizeInput($_GET['kategori']) : '';
    $userId = isset($_GET['userId']) ? intval($_GET['userId']) : 0;
    $search = isset($_GET['search']) ? sanitizeInput($_GET['search']) : '';
    
    // Build query
    $query = "SELECT a.*, k.nama_kategori, u.nama_dpn, u.nama_blkg 
              FROM artikel a 
              LEFT JOIN kategori k ON a.id_kategori = k.id_kategori 
              LEFT JOIN user u ON a.id_user = u.id_user 
              WHERE 1=1";
    
    $params = [];
    $types = '';
    
    if (!empty($status)) {
        $query .= " AND a.status = ?";
        $params[] = $status;
        $types .= 's';
    }
    
    if (!empty($kategori)) {
        $query .= " AND k.nama_kategori = ?";
        $params[] = $kategori;
        $types .= 's';
    }
    
    if ($userId > 0) {
        $query .= " AND a.id_user = ?";
        $params[] = $userId;
        $types .= 'i';
    }
    
    if (!empty($search)) {
        $query .= " AND a.judul LIKE ?";
        $params[] = "%$search%";
        $types .= 's';
    }
    
    $query .= " ORDER BY a.tgl_dibuat DESC";
    
    $stmt = $conn->prepare($query);
    
    if (!empty($params)) {
        $stmt->bind_param($types, ...$params);
    }
    
    $stmt->execute();
    $result = $stmt->get_result();
    
    $artikel = [];
    while ($row = $result->fetch_assoc()) {
        $row['penulis'] = $row['nama_dpn'] . ' ' . $row['nama_blkg'];
        unset($row['nama_dpn'], $row['nama_blkg']);
        $artikel[] = $row;
    }
    
    $stmt->close();
    $conn->close();
    
    sendResponse(true, 'Data artikel berhasil diambil', [
        'artikel' => $artikel,
        'total' => count($artikel)
    ]);
}

// ==================== GET DETAIL ARTIKEL ====================
function handleGetDetailArtikel() {
    $id = isset($_GET['id']) ? intval($_GET['id']) : 0;
    
    if ($id === 0) {
        sendResponse(false, 'ID artikel tidak valid', null, 400);
    }
    
    $conn = getDBConnection();
    
    $stmt = $conn->prepare("
        SELECT a.*, k.nama_kategori, u.nama_dpn, u.nama_blkg, u.email 
        FROM artikel a 
        LEFT JOIN kategori k ON a.id_kategori = k.id_kategori 
        LEFT JOIN user u ON a.id_user = u.id_user 
        WHERE a.id_berita = ?
    ");
    $stmt->bind_param("i", $id);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 0) {
        sendResponse(false, 'Artikel tidak ditemukan', null, 404);
    }
    
    $artikel = $result->fetch_assoc();
    $artikel['penulis'] = $artikel['nama_dpn'] . ' ' . $artikel['nama_blkg'];
    unset($artikel['nama_dpn'], $artikel['nama_blkg']);
    
    $stmt->close();
    $conn->close();
    
    sendResponse(true, 'Detail artikel berhasil diambil', [
        'artikel' => $artikel
    ]);
}

// ==================== CREATE ARTIKEL ====================
function handleCreateArtikel() {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        sendResponse(false, 'Method not allowed', null, 405);
    }
    
    // Cek login
    $user = getCurrentUser();
    if (!$user) {
        sendResponse(false, 'Unauthorized', null, 401);
    }
    
    // Get input
    $input = json_decode(file_get_contents('php://input'), true);
    $judul = isset($input['judul']) ? sanitizeInput($input['judul']) : '';
    $isi = isset($input['isi']) ? sanitizeInput($input['isi']) : '';
    $gambar = isset($input['gambar']) ? sanitizeInput($input['gambar']) : '';
    $idKategori = isset($input['idKategori']) ? intval($input['idKategori']) : 0;
    $status = isset($input['status']) ? sanitizeInput($input['status']) : 'draft';
    
    // Validasi
    if (empty($judul) || empty($isi) || $idKategori === 0) {
        sendResponse(false, 'Judul, isi, dan kategori harus diisi', null, 400);
    }
    
    if (strlen($judul) < 10) {
        sendResponse(false, 'Judul minimal 10 karakter', null, 400);
    }
    
    if (strlen($isi) < 100) {
        sendResponse(false, 'Isi artikel minimal 100 karakter', null, 400);
    }
    
    $conn = getDBConnection();
    
    $stmt = $conn->prepare("INSERT INTO artikel (judul, isi, gambar_berita, status, id_kategori, id_user) VALUES (?, ?, ?, ?, ?, ?)");
    $stmt->bind_param("ssssii", $judul, $isi, $gambar, $status, $idKategori, $user['id_user']);
    
    if (!$stmt->execute()) {
        sendResponse(false, 'Gagal menyimpan artikel', null, 500);
    }
    
    $articleId = $conn->insert_id;
    
    $stmt->close();
    $conn->close();
    
    sendResponse(true, 'Artikel berhasil disimpan', [
        'id' => $articleId
    ]);
}

// ==================== UPDATE ARTIKEL ====================
// ==================== UPDATE ARTIKEL (FIXED) ====================
function handleUpdateArtikel() {
    if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
        sendResponse(false, 'Method not allowed', null, 405);
    }
    
    $user = getCurrentUser();
    if (!$user) {
        sendResponse(false, 'Unauthorized', null, 401);
    }
    
    $input = json_decode(file_get_contents('php://input'), true);
    $id = isset($input['id']) ? intval($input['id']) : 0;
    $judul = isset($input['judul']) ? sanitizeInput($input['judul']) : '';
    $isi = isset($input['isi']) ? sanitizeInput($input['isi']) : '';
    $gambar = isset($input['gambar']) ? sanitizeInput($input['gambar']) : '';
    $idKategori = isset($input['idKategori']) ? intval($input['idKategori']) : 0;
    
    // Tambahan: Baca status dari input (agar bisa ubah draft -> review)
    $status = isset($input['status']) ? sanitizeInput($input['status']) : ''; 
    
    if ($id === 0) {
        sendResponse(false, 'ID artikel tidak valid', null, 400);
    }
    
    // Cek ownership (kecuali admin)
    $conn = getDBConnection();
    
    if ($user['role'] !== 'admin') {
        $stmt = $conn->prepare("SELECT id_user FROM artikel WHERE id_berita = ?");
        $stmt->bind_param("i", $id);
        $stmt->execute();
        $result = $stmt->get_result();
        
        if ($result->num_rows === 0) {
            sendResponse(false, 'Artikel tidak ditemukan', null, 404);
        }
        
        $artikel = $result->fetch_assoc();
        if ($artikel['id_user'] != $user['id_user']) {
            sendResponse(false, 'Anda tidak memiliki akses', null, 403);
        }
        $stmt->close();
    }
    
    // Query Update: Ditambahkan kolom STATUS
    // Jika status kosong, pakai logika sql lama (status tidak berubah)
    if (!empty($status)) {
        $stmt = $conn->prepare("UPDATE artikel SET judul = ?, isi = ?, gambar_berita = ?, id_kategori = ?, status = ? WHERE id_berita = ?");
        $stmt->bind_param("sssssi", $judul, $isi, $gambar, $idKategori, $status, $id);
    } else {
        $stmt = $conn->prepare("UPDATE artikel SET judul = ?, isi = ?, gambar_berita = ?, id_kategori = ? WHERE id_berita = ?");
        $stmt->bind_param("sssii", $judul, $isi, $gambar, $idKategori, $id);
    }
    
    if (!$stmt->execute()) {
        sendResponse(false, 'Gagal mengupdate artikel', null, 500);
    }
    
    $stmt->close();
    $conn->close();
    
    sendResponse(true, 'Artikel berhasil diupdate');
}
// ==================== DELETE ARTIKEL ====================
function handleDeleteArtikel() {
    if ($_SERVER['REQUEST_METHOD'] !== 'DELETE') {
        sendResponse(false, 'Method not allowed', null, 405);
    }
    
    $user = getCurrentUser();
    if (!$user) {
        sendResponse(false, 'Unauthorized', null, 401);
    }
    
    $id = isset($_GET['id']) ? intval($_GET['id']) : 0;
    
    if ($id === 0) {
        sendResponse(false, 'ID artikel tidak valid', null, 400);
    }
    
    $conn = getDBConnection();
    
    // Cek ownership (kecuali admin)
    if ($user['role'] !== 'admin') {
        $stmt = $conn->prepare("SELECT id_user FROM artikel WHERE id_berita = ?");
        $stmt->bind_param("i", $id);
        $stmt->execute();
        $result = $stmt->get_result();
        
        if ($result->num_rows === 0) {
            sendResponse(false, 'Artikel tidak ditemukan', null, 404);
        }
        
        $artikel = $result->fetch_assoc();
        if ($artikel['id_user'] != $user['id_user']) {
            sendResponse(false, 'Anda tidak memiliki akses', null, 403);
        }
        $stmt->close();
    }
    
    // Delete artikel
    $stmt = $conn->prepare("DELETE FROM artikel WHERE id_berita = ?");
    $stmt->bind_param("i", $id);
    
    if (!$stmt->execute()) {
        sendResponse(false, 'Gagal menghapus artikel', null, 500);
    }
    
    $stmt->close();
    $conn->close();
    
    sendResponse(true, 'Artikel berhasil dihapus');
}

// ==================== UPDATE STATUS ====================
function handleUpdateStatus() {
    if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
        sendResponse(false, 'Method not allowed', null, 405);
    }
    
    $user = requireRole(['admin', 'redaktur']);
    
    $input = json_decode(file_get_contents('php://input'), true);
    $id = isset($input['id']) ? intval($input['id']) : 0;
    $status = isset($input['status']) ? sanitizeInput($input['status']) : '';
    
    if ($id === 0 || empty($status)) {
        sendResponse(false, 'ID dan status harus diisi', null, 400);
    }
    
    $allowedStatus = ['draft', 'review', 'published', 'rejected'];
    if (!in_array($status, $allowedStatus)) {
        sendResponse(false, 'Status tidak valid', null, 400);
    }
    
    $conn = getDBConnection();
    
    // Update status
    $tglPublish = ($status === 'published') ? date('Y-m-d H:i:s') : null;
    
    $stmt = $conn->prepare("UPDATE artikel SET status = ?, tgl_publish = ? WHERE id_berita = ?");
    $stmt->bind_param("ssi", $status, $tglPublish, $id);
    
    if (!$stmt->execute()) {
        sendResponse(false, 'Gagal mengupdate status', null, 500);
    }
    
    $stmt->close();
    $conn->close();
    
    sendResponse(true, 'Status artikel berhasil diupdate');
}

// ==================== GET STATS ====================
function handleGetStats() {
    $user = getCurrentUser();
    
    $conn = getDBConnection();
    
    $whereClause = "";
    $params = [];
    $types = '';
    
    // Hanya JURNALIS dan USER BIASA yang dibatasi melihat punya sendiri.
    // Admin dan Redaktur boleh melihat statistik global.
    if ($user && ($user['role'] === 'jurnalis' || $user['role'] === 'user')) {
        $whereClause = " WHERE id_user = ?";
        $params[] = $user['id_user'];
        $types = 'i';
    }
    
    // Total artikel
    $query = "SELECT COUNT(*) as total FROM artikel" . $whereClause;
    $stmt = $conn->prepare($query);
    if (!empty($params)) {
        $stmt->bind_param($types, ...$params);
    }
    $stmt->execute();
    $totalArtikel = $stmt->get_result()->fetch_assoc()['total'];
    $stmt->close();
    
    // Artikel published
    $query = "SELECT COUNT(*) as total FROM artikel WHERE status = 'published'" . ($whereClause ? " AND id_user = ?" : "");
    $stmt = $conn->prepare($query);
    if (!empty($params)) {
        $stmt->bind_param($types, ...$params);
    }
    $stmt->execute();
    $dipublikasi = $stmt->get_result()->fetch_assoc()['total'];
    $stmt->close();
    
    // Artikel review
    $query = "SELECT COUNT(*) as total FROM artikel WHERE status = 'review'" . ($whereClause ? " AND id_user = ?" : "");
    $stmt = $conn->prepare($query);
    if (!empty($params)) {
        $stmt->bind_param($types, ...$params);
    }
    $stmt->execute();
    $perluReview = $stmt->get_result()->fetch_assoc()['total'];
    $stmt->close();
    
    // Artikel draft
    $query = "SELECT COUNT(*) as total FROM artikel WHERE status = 'draft'" . ($whereClause ? " AND id_user = ?" : "");
    $stmt = $conn->prepare($query);
    if (!empty($params)) {
        $stmt->bind_param($types, ...$params);
    }
    $stmt->execute();
    $draft = $stmt->get_result()->fetch_assoc()['total'];
    $stmt->close();

    // Artikel Ditolak (Rejected)
    $query = "SELECT COUNT(*) as total FROM artikel WHERE status = 'rejected'" . ($whereClause ? " AND id_user = ?" : "");
    $stmt = $conn->prepare($query);
    if (!empty($params)) {
        $stmt->bind_param($types, ...$params);
    }
    $stmt->execute();
    $ditolak = $stmt->get_result()->fetch_assoc()['total'];
    $stmt->close();
    
    $conn->close();
    
    sendResponse(true, 'Stats berhasil diambil', [
        'stats' => [
            'total' => $totalArtikel,
            'dipublikasi' => $dipublikasi,
            'perluReview' => $perluReview,
            'draft' => $draft,
            'ditolak' => $ditolak
        ]
    ]);
}
?>