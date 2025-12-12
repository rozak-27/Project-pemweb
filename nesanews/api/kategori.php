<?php
// api/kategori.php
// File ini mengelola data kategori

require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = isset($_GET['action']) ? $_GET['action'] : 'list';

switch ($action) {
    case 'list':
        handleGetKategori();
        break;
    case 'create':
        handleCreateKategori();
        break;
    case 'delete':
        handleDeleteKategori();
        break;
    default:
        sendResponse(false, 'Invalid action', null, 400);
}

// ==================== GET LIST KATEGORI ====================
function handleGetKategori() {
    $conn = getDBConnection();
    
    $query = "SELECT * FROM kategori ORDER BY nama_kategori ASC";
    $result = $conn->query($query);
    
    $kategori = [];
    while ($row = $result->fetch_assoc()) {
        $kategori[] = $row;
    }
    
    $conn->close();
    
    sendResponse(true, 'Data kategori berhasil diambil', [
        'kategori' => $kategori
    ]);
}

// ==================== CREATE KATEGORI ====================
function handleCreateKategori() {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        sendResponse(false, 'Method not allowed', null, 405);
    }
    
    // Hanya admin yang bisa create kategori
    $user = requireRole(['admin']);
    
    $input = json_decode(file_get_contents('php://input'), true);
    $namaKategori = isset($input['nama']) ? sanitizeInput($input['nama']) : '';
    
    if (empty($namaKategori)) {
        sendResponse(false, 'Nama kategori harus diisi', null, 400);
    }
    
    $conn = getDBConnection();
    
    // Cek apakah kategori sudah ada
    $stmt = $conn->prepare("SELECT id_kategori FROM kategori WHERE nama_kategori = ?");
    $stmt->bind_param("s", $namaKategori);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows > 0) {
        sendResponse(false, 'Kategori sudah ada', null, 400);
    }
    $stmt->close();
    
    // Insert kategori baru
    $stmt = $conn->prepare("INSERT INTO kategori (nama_kategori) VALUES (?)");
    $stmt->bind_param("s", $namaKategori);
    
    if (!$stmt->execute()) {
        sendResponse(false, 'Gagal menambah kategori', null, 500);
    }
    
    $kategoriId = $conn->insert_id;
    
    $stmt->close();
    $conn->close();
    
    sendResponse(true, 'Kategori berhasil ditambahkan', [
        'id' => $kategoriId
    ]);
}

// ==================== DELETE KATEGORI ====================
function handleDeleteKategori() {
    if ($_SERVER['REQUEST_METHOD'] !== 'DELETE') {
        sendResponse(false, 'Method not allowed', null, 405);
    }
    
    $user = requireRole(['admin']);
    
    $id = isset($_GET['id']) ? intval($_GET['id']) : 0;
    
    if ($id === 0) {
        sendResponse(false, 'ID kategori tidak valid', null, 400);
    }
    
    $conn = getDBConnection();
    
    // Cek apakah ada artikel dengan kategori ini
    $stmt = $conn->prepare("SELECT COUNT(*) as total FROM artikel WHERE id_kategori = ?");
    $stmt->bind_param("i", $id);
    $stmt->execute();
    $result = $stmt->get_result();
    $total = $result->fetch_assoc()['total'];
    $stmt->close();
    
    if ($total > 0) {
        sendResponse(false, 'Kategori tidak bisa dihapus karena masih digunakan oleh artikel', null, 400);
    }
    
    // Delete kategori
    $stmt = $conn->prepare("DELETE FROM kategori WHERE id_kategori = ?");
    $stmt->bind_param("i", $id);
    
    if (!$stmt->execute()) {
        sendResponse(false, 'Gagal menghapus kategori', null, 500);
    }
    
    $stmt->close();
    $conn->close();
    
    sendResponse(true, 'Kategori berhasil dihapus');
}
?>