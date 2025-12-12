// main.js - UPDATED VERSION
// File JavaScript utama untuk dashboard profil page

var API_URL = '/nesanews/api';
// Tambahkan baris ini di bagian paling atas file main.js
let currentDraftId = null; // Untuk menyimpan ID artikel yang sedang diedit
let editingUserId = null; // Untuk menyimpan ID user yang sedang diedit

// ====================
// UTILITY FUNCTIONS
// ====================

async function apiRequest(endpoint, method = 'GET', data = null) {
    const options = {
        method: method,
        headers: {
            'Content-Type': 'application/json'
        },
        credentials: 'include'
    };

    if (data && (method === 'POST' || method === 'PUT')) {
        options.body = JSON.stringify(data);
    }

    try {
        const response = await fetch(`${API_URL}${endpoint}`, options);
        const result = await response.json();
        return result;
    } catch (error) {
        console.error('API Error:', error);
        return {
            success: false,
            message: 'Terjadi kesalahan koneksi ke server'
        };
    }
}

function formatTanggal(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
}

function setupSearch(inputSelector, tableBodySelector) {
    const searchInput = document.querySelector(inputSelector);
    if (!searchInput) return;

    searchInput.addEventListener('input', (e) => {
        const searchTerm = e.target.value.toLowerCase();
        const tableBody = document.querySelector(tableBodySelector);
        const rows = tableBody.querySelectorAll('tr');

        rows.forEach(row => {
            const text = row.textContent.toLowerCase();
            row.style.display = text.includes(searchTerm) ? '' : 'none';
        });
    });
}

function updateStats(data) {
    Object.keys(data).forEach(key => {
        const element = document.getElementById(key);
        if (element) {
            element.textContent = data[key];
        }
    });
}

function toggleEmptyState(tableBodyId, emptyStateId) {
    const tableBody = document.getElementById(tableBodyId);
    const emptyState = document.getElementById(emptyStateId);
    
    if (!tableBody || !emptyState) return;

    if (tableBody.children.length === 0) {
        emptyState.style.display = 'block';
        const table = tableBody.closest('table');
        if (table) table.style.display = 'none';
    } else {
        emptyState.style.display = 'none';
        const table = tableBody.closest('table');
        if (table) table.style.display = 'table';
    }
}

// ====================
// KATEGORI FUNCTIONS
// ====================

let kategoriesList = [];

async function loadKategori() {
    const result = await apiRequest('/kategori.php?action=list', 'GET');
    
    if (result.success && result.data.kategori) {
        kategoriesList = result.data.kategori;
        populateKategoriDropdown();
    }
}

function populateKategoriDropdown() {
    const selects = document.querySelectorAll('.form-select');
    
    selects.forEach(select => {
        // Skip jika bukan dropdown kategori
        if (!select.innerHTML.includes('Pilih Kategori')) return;
        
        select.innerHTML = '<option value="">Pilih Kategori</option>';
        
        kategoriesList.forEach(kat => {
            const option = document.createElement('option');
            option.value = kat.id_kategori;
            option.textContent = kat.nama_kategori.charAt(0).toUpperCase() + kat.nama_kategori.slice(1);
            select.appendChild(option);
        });
    });
}

// ====================
// REVIEW ARTIKEL (REDAKTUR)
// ====================

async function loadReviewArtikel() {
    const result = await apiRequest('/artikel.php?action=list&status=review', 'GET');
    
    const tableBody = document.getElementById('review-table-body');
    if (!tableBody) return;

    tableBody.innerHTML = '';

    if (result.success && result.data.artikel) {
        result.data.artikel.forEach(artikel => {
            const row = createReviewRow(artikel);
            tableBody.appendChild(row);
        });

       // Update stats
        const statsResult = await apiRequest('/artikel.php?action=stats', 'GET');
        if (statsResult.success) {
            updateStats({
                'menunggu-persetujuan': statsResult.data.stats.perluReview,
                'direvisi': 0, 
                'dipublikasi-hari-ini': statsResult.data.stats.dipublikasi, // Hubungkan
                'ditolak': statsResult.data.stats.ditolak // Hubungkan
            });
        }
    }

    toggleEmptyState('review-table-body', 'empty-state');
}

function createReviewRow(artikel) {
    const tr = document.createElement('tr');
    
    const statusBadge = {
        'review': '<span class="badge badge-review">Menunggu Review</span>',
        'revision': '<span class="badge badge-revision">Perlu Revisi</span>',
        'rejected': '<span class="badge badge-rejected">Ditolak</span>'
    };

    tr.innerHTML = `
        <td>${artikel.judul}</td>
        <td>${artikel.penulis}</td>
        <td>${statusBadge[artikel.status] || artikel.status}</td>
        <td>${formatTanggal(artikel.tgl_dibuat)}</td>
        <td><button class="btn-action btn-review" onclick="reviewArtikel(${artikel.id_berita})">Review</button></td>
    `;
    return tr;
}

// Variabel global untuk menyimpan ID artikel yang sedang direview
let currentReviewId = null;

// Fungsi dipanggil saat tombol Review ditekan
async function reviewArtikel(id) {
    // 1. Ambil detail artikel
    const result = await apiRequest(`/artikel.php?action=detail&id=${id}`, 'GET');
    
    if (result.success) {
        const data = result.data.artikel;
        
        // 2. Isi Modal dengan data
        document.getElementById('modalJudul').textContent = data.judul;
        document.getElementById('modalPenulis').textContent = data.penulis;
        document.getElementById('modalKategori').textContent = data.nama_kategori;
        document.getElementById('modalGambar').src = data.gambar_berita || 'https://via.placeholder.com/800x400';
        document.getElementById('modalIsi').textContent = data.isi;
        
        // 3. Simpan ID
        currentReviewId = id;
        
        // 4. Tampilkan Modal
        document.getElementById('reviewModal').style.display = 'block';
    } else {
        alert('Gagal memuat artikel');
    }
}

function closeReviewModal() {
    document.getElementById('reviewModal').style.display = 'none';
    currentReviewId = null;
}

// Fungsi Eksekusi Approve/Reject
async function processReview(status) {
    if (!currentReviewId) return;
    
    const actionName = status === 'published' ? 'Approve' : 'Reject';
    if (!confirm(`Yakin ingin ${actionName} artikel ini?`)) return;

    const result = await apiRequest('/artikel.php?action=status', 'PUT', {
        id: currentReviewId,
        status: status
    });
    
    if (result.success) {
        alert(`Artikel berhasil di-${actionName}!`);
        closeReviewModal();
        loadReviewArtikel(); // Refresh tabel
    } else {
        alert(result.message || 'Gagal memproses');
    }
}

// Pasang Event Listener untuk tombol di Modal (Jalankan ini di Init atau taruh di file JS)
// Tapi biar aman, kita pasang onclick langsung di elemen yang kita buat di main.js atau HTML
// Cara termudah: Tambahkan script kecil ini di paling bawah file `review_artikel.html`

// ====================
// KELOLA ARTIKEL
// ====================

async function loadKelolaArtikel(role = 'redaktur') {
    const result = await apiRequest('/artikel.php?action=list', 'GET');
    
    const tableBody = document.getElementById('artikel-table-body');
    if (!tableBody) return;

    tableBody.innerHTML = '';

    if (result.success && result.data.artikel) {
        result.data.artikel.forEach(artikel => {
            const row = createArtikelRow(artikel, role);
            tableBody.appendChild(row);
        });

        // Update stats
        const statsResult = await apiRequest('/artikel.php?action=stats', 'GET');
        if (statsResult.success) {
            updateStats({
                'total-artikel': statsResult.data.stats.total,
                'dipublikasi': statsResult.data.stats.dipublikasi,
                'perlu-review': statsResult.data.stats.perluReview,
                'draft': statsResult.data.stats.draft
            });
        }
    }

    toggleEmptyState('artikel-table-body', 'empty-state');
}

function createArtikelRow(artikel, role) {
    const tr = document.createElement('tr');
    
    const statusBadge = {
        'published': '<span class="badge badge-published">Dipublikasi</span>',
        'review': '<span class="badge badge-review">Sedang Direview</span>',
        'draft': '<span class="badge badge-draft">Draft</span>',
        'rejected': '<span class="badge badge-rejected">Ditolak</span>'
    };

    tr.innerHTML = `
        <td>${artikel.judul}</td>
        <td>${artikel.penulis}</td>
        <td>${statusBadge[artikel.status] || artikel.status}</td>
        <td>${formatTanggal(artikel.tgl_publish || artikel.tgl_dibuat)}</td>
        <td>
            <div class="action-buttons">
                <button class="icon-btn" title="Delete" onclick="deleteArtikel(${artikel.id_berita})">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                    </svg>
                </button>
            </div>
        </td>
    `;
    
    return tr;
}

async function editArtikel(id) {
    alert(`Fitur edit artikel ID: ${id} - Coming soon!`);
    // TODO: Implement edit functionality
}

async function deleteArtikel(id) {
    if (!confirm('Apakah Anda yakin ingin menghapus artikel ini?')) {
        return;
    }
    
    const result = await apiRequest(`/artikel.php?action=delete&id=${id}`, 'DELETE');
    
    if (result.success) {
        alert('Artikel berhasil dihapus!');
        
        // Reload list
        const path = window.location.pathname;
        if (path.includes('kelola_artikel_admin')) {
            loadKelolaArtikel('admin');
        } else if (path.includes('kelola_artikel_redaktur')) {
            loadKelolaArtikel('redaktur');
        } else if (path.includes('draf_jurnalis')) {
            loadDrafArtikel();
        }
    } else {
        alert(result.message || 'Gagal menghapus artikel');
    }
}

// ====================
// DRAF ARTIKEL (JURNALIS)
// ====================

async function loadDrafArtikel() {
    const user = await getCurrentUser();
    const result = await apiRequest(`/artikel.php?action=list&userId=${user.id_user}`, 'GET');
    
    const tableBody = document.getElementById('draf-table-body');
    if (!tableBody) return;

    tableBody.innerHTML = '';

    if (result.success && result.data.artikel) {
        result.data.artikel.forEach(draf => {
            const row = createDrafRow(draf);
            tableBody.appendChild(row);
        });
    }

    toggleEmptyState('draf-table-body', 'empty-state');
}

function createDrafRow(draf) {
    const tr = document.createElement('tr');
    
    // 1. Buat Badge Status biar keren
    let statusBadge = '';
    let tombolEdit = '';
    let tombolDelete = '';

    switch(draf.status) {
        case 'published':
            statusBadge = '<span class="badge badge-published">Tayang (Published)</span>';
            break;
        case 'review':
            statusBadge = '<span class="badge badge-review">Sedang Direview</span>';
            break;
        case 'rejected':
            statusBadge = '<span class="badge badge-rejected">Ditolak</span>';
            break;
        default: // draft
            statusBadge = '<span class="badge badge-draft">Draft</span>';
    }

    // 2. Atur Logika Tombol (Hanya bisa Edit/Hapus kalau Draft atau Ditolak)
    if (draf.status === 'draft' || draf.status === 'rejected') {
        tombolEdit = `
            <button class="icon-btn" title="Edit" onclick="editDraf(${draf.id_berita})">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                </svg>
            </button>`;
            
        tombolDelete = `
            <button class="icon-btn" title="Delete" onclick="deleteDraf(${draf.id_berita})">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                </svg>
            </button>`;
    } else {
        // Jika sedang review atau sudah tayang, tombol dinonaktifkan (kosong)
        tombolEdit = `<span style="color:#ccc; font-size:12px;">Locked</span>`;
    }

    // 3. Render Baris Tabel
    tr.innerHTML = `
        <td>${draf.judul}</td>
        <td>${statusBadge}</td>
        <td>${formatTanggal(draf.tgl_dibuat)}</td>
        <td>${formatTanggal(draf.tgl_update || draf.tgl_dibuat)}</td>
        <td>
            <div class="action-buttons">
                ${tombolEdit}
                ${tombolDelete}
            </div>
        </td>
    `;
    return tr;
}

// Fungsi untuk Membuka Editor dan Mengisi Datanya
async function editDraf(id) {
    showEditor();
    const result = await apiRequest(`/artikel.php?action=detail&id=${id}`, 'GET');
    
    if (result.success) {
        const data = result.data.artikel;
        
        // Isi form
        document.querySelector('.editor-image').value = data.gambar_berita;
        document.querySelector('.editor-title').value = data.judul;
        document.querySelector('.editor-textarea').value = data.isi;
        document.querySelector('.form-select').value = data.id_kategori;
        
        currentDraftId = id;
        
        // Cek jika statusnya Ditolak, kasih info
        const saveBtn = document.querySelectorAll('.feature-btn')[1];
        if (data.status === 'rejected') {
            saveBtn.textContent = "Perbaiki Draft";
            alert("Artikel ini ditolak oleh Redaktur. Silakan perbaiki dan kirim ulang.");
        } else {
            saveBtn.textContent = "Update Draft";
        }
        
    } else {
        alert("Gagal mengambil data artikel.");
        hideEditor();
    }
}

async function deleteDraf(id) {
    if (!confirm('Apakah Anda yakin ingin menghapus draft ini?')) {
        return;
    }
    
    await deleteArtikel(id);
}

function showEditor() {
    currentDraftId = null; 
    
    // Bersihkan form
    const img = document.querySelector('.editor-image'); // Selector baru
    const title = document.querySelector('.editor-title');
    const content = document.querySelector('.editor-textarea');
    const cat = document.querySelector('.form-select');
    
    if(img) img.value = ''; // Reset gambar
    if(title) title.value = '';
    if(content) content.value = '';
    if(cat) cat.value = '';
    
    const saveBtn = document.querySelectorAll('.feature-btn')[1];
    if(saveBtn) saveBtn.textContent = "Simpan Draft";

    const drafList = document.getElementById('draf-list');
    const actionHeader = document.querySelector('.action-header');
    const editorWrapper = document.getElementById('editor-wrapper');
    
    if (drafList) drafList.style.display = 'none';
    if (actionHeader) actionHeader.style.display = 'none';
    if (editorWrapper) editorWrapper.style.display = 'block';
}

function hideEditor() {
    const drafList = document.getElementById('draf-list');
    const actionHeader = document.querySelector('.action-header');
    const editorWrapper = document.getElementById('editor-wrapper');
    
    if (editorWrapper) editorWrapper.style.display = 'none';
    if (drafList) drafList.style.display = 'block';
    if (actionHeader) actionHeader.style.display = 'block';
}

async function simpanDraft() {
    const gambar = document.querySelector('.editor-image')?.value.trim(); // Ambil input gambar
    const judul = document.querySelector('.editor-title')?.value.trim();
    const konten = document.querySelector('.editor-textarea')?.value.trim();
    const kategoriSelect = document.querySelector('.form-select');
    const kategori = kategoriSelect?.value;

    if (!judul || !konten || !kategori) {
        alert('Judul, konten, dan kategori harus diisi!');
        return;
    }

    // Gunakan gambar placeholder jika input kosong
    const finalGambar = gambar || 'https://via.placeholder.com/800x400';

    let actionUrl = '/artikel.php?action=create';
    let method = 'POST';
    let dataKirim = {
        judul: judul,
        isi: konten,
        gambar: finalGambar, // Kirim gambar
        idKategori: parseInt(kategori),
        status: 'draft'
    };

    if (currentDraftId) {
        actionUrl = '/artikel.php?action=update';
        method = 'PUT';
        dataKirim.id = currentDraftId;
    }

    const result = await apiRequest(actionUrl, method, dataKirim);

    if (result.success) {
        //alert(currentDraftId ? 'Draft berhasil diupdate!' : 'Draft berhasil disimpan!');
        showEditor(); // Reset form (trick cepat)
        hideEditor();
        loadDrafArtikel();
    } else {
        alert(result.message || 'Gagal menyimpan draft');
    }
}

async function kirimKeRedaktur() {
    const gambar = document.querySelector('.editor-image')?.value.trim();
    const judul = document.querySelector('.editor-title')?.value.trim();
    const konten = document.querySelector('.editor-textarea')?.value.trim();
    const kategoriSelect = document.querySelector('.form-select');
    const kategori = kategoriSelect?.value;

    if (!judul || !konten || !kategori) {
        alert('Judul, konten, dan kategori harus diisi!'); // Ini biarkan saja biar tau kalau ada yang kosong
        return;
    }

    const finalGambar = gambar || 'https://via.placeholder.com/800x400';

    let actionUrl = '/artikel.php?action=create';
    let method = 'POST';
    let dataKirim = {
        judul: judul,
        isi: konten,
        gambar: finalGambar,
        idKategori: parseInt(kategori),
        status: 'review'
    };

    if (currentDraftId) {
        actionUrl = '/artikel.php?action=update';
        method = 'PUT';
        dataKirim.id = currentDraftId;
    }

    const result = await apiRequest(actionUrl, method, dataKirim);

    if (result.success) {
        // alert('Artikel berhasil dikirim ke redaktur!'); // <--- HAPUS INI JUGA
        
        showEditor(); 
        hideEditor();
        loadDrafArtikel();
    } else {
        alert(result.message || 'Gagal mengirim artikel');
    }
}
// ====================
// KELOLA USER (ADMIN)
// ====================

async function loadKelolaUser() {
    const result = await apiRequest('/user.php?action=list', 'GET');
    
    const tableBody = document.getElementById('user-table-body');
    if (!tableBody) return;

    tableBody.innerHTML = '';

    if (result.success && result.data.users) {
        result.data.users.forEach(user => {
            const row = createUserRow(user);
            tableBody.appendChild(row);
        });

        updateStats({
            'total-user': result.data.total
        });
    }

    toggleEmptyState('user-table-body', 'empty-state');
}

function createUserRow(user) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
        <td>${user.nama_lengkap}</td>
        <td>${user.role.charAt(0).toUpperCase() + user.role.slice(1)}</td>
        <td>${formatTanggal(user.tgl_daftar)}</td>
        <td>${formatTanggal(user.tgl_update)}</td>
        <td>
            <div class="action-buttons">
                <button class="icon-btn" title="Edit" onclick="editUser(${user.id_user})">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                    </svg>
                </button>
                <button class="icon-btn" title="Delete" onclick="deleteUser(${user.id_user})">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                    </svg>
                </button>
            </div>
        </td>
    `;
    return tr;
}

// Fungsi Buka Modal Edit
function editUser(id) {
    editingUserId = id; // Simpan ID user
    document.getElementById('roleModal').style.display = 'block'; // Munculkan Modal
}

// Fungsi Tutup Modal
function closeRoleModal() {
    document.getElementById('roleModal').style.display = 'none';
    editingUserId = null;
}

// Fungsi Simpan Perubahan (Dipanggil tombol Simpan di Modal)
async function saveRole() {
    if (!editingUserId) return;

    const roleBaru = document.getElementById('selectRole').value;

    // Kirim ke API
    const result = await apiRequest('/user.php?action=change-role', 'PUT', {
        id: editingUserId,
        role: roleBaru
    });

    if (result.success) {
        //alert(`Berhasil! Role user telah diubah menjadi: ${roleBaru}`);
        closeRoleModal();
        loadKelolaUser(); // Refresh tabel otomatis
    } else {
        alert(result.message || "Gagal mengubah role");
    }
}

async function deleteUser(id) {
    if (!confirm('Apakah Anda yakin ingin menghapus user ini?')) {
        return;
    }
    
    const result = await apiRequest(`/user.php?action=delete&id=${id}`, 'DELETE');
    
    if (result.success) {
        alert('User berhasil dihapus!');
        loadKelolaUser();
    } else {
        alert(result.message || 'Gagal menghapus user');
    }
}

// ====================
// EDITOR WORD COUNT
// ====================

function setupWordCount() {
    const textarea = document.querySelector('.editor-textarea');
    const wordCount = document.querySelector('.word-count');
    
    if (!textarea || !wordCount) return;

    textarea.addEventListener('input', () => {
        const text = textarea.value;
        const charCount = text.length;
        wordCount.textContent = `${charCount}/8000`;
        
        if (charCount > 8000) {
            wordCount.style.color = '#dc2626';
        } else {
            wordCount.style.color = '#999';
        }
    });
}

// ====================
// INIT FUNCTIONS
// ====================

document.addEventListener('DOMContentLoaded', async () => {
    // Load kategori untuk dropdown
    await loadKategori();
    
    // Setup search
    setupSearch('.search-bar input', 'tbody');
    
    // Detect halaman
    const path = window.location.pathname;
    const filename = path.split('/').pop();

    switch(filename) {
        case 'review_artikel.html':
            await loadReviewArtikel();
            break;
        case 'kelola_artikel_redaktur.html':
            await loadKelolaArtikel('redaktur');
            break;
        case 'kelola_artikel_admin.html':
            await loadKelolaArtikel('admin');
            break;
        case 'draf_jurnalis.html':
            await loadDrafArtikel();
            setupWordCount();
            break;
        case 'kelola_user.html':
            await loadKelolaUser();
            break;
    }
});
