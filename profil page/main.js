// main.js - File JavaScript utama untuk semua halaman

// ==================== UTILITY FUNCTIONS ====================

// Format tanggal ke format Indonesia
function formatTanggal(dateString) {
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
}

// Search functionality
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

// Update stats
function updateStats(data) {
    Object.keys(data).forEach(key => {
        const element = document.getElementById(key);
        if (element) {
            element.textContent = data[key];
        }
    });
}

// Show/Hide empty state
function toggleEmptyState(tableBodyId, emptyStateId) {
    const tableBody = document.getElementById(tableBodyId);
    const emptyState = document.getElementById(emptyStateId);
    
    if (!tableBody || !emptyState) return;

    if (tableBody.children.length === 0) {
        emptyState.style.display = 'block';
        tableBody.parentElement.querySelector('table').style.display = 'none';
    } else {
        emptyState.style.display = 'none';
        tableBody.parentElement.querySelector('table').style.display = 'table';
    }
}

// ==================== REVIEW ARTIKEL (REDAKTUR) ====================

function loadReviewArtikel() {
    // Simulasi load data dari API
    // Ganti dengan fetch ke backend nanti
    const reviewData = [];
    // const reviewData = [
    //     {
    //         id: 1,
    //         judul: "Inovasi teknologi AI 2030",
    //         penulis: "Budi",
    //         status: "review",
    //         tanggal: "2021-03-06"
    //     }
    // ];

    const tableBody = document.getElementById('review-table-body');
    if (!tableBody) return;

    tableBody.innerHTML = '';

    reviewData.forEach(artikel => {
        const row = createReviewRow(artikel);
        tableBody.appendChild(row);
    });

    // Update stats
    updateStats({
        'menunggu-persetujuan': reviewData.filter(a => a.status === 'review').length,
        'direvisi': reviewData.filter(a => a.status === 'revision').length,
        'dipublikasi-hari-ini': 0,
        'ditolak': reviewData.filter(a => a.status === 'rejected').length
    });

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
        <td>${statusBadge[artikel.status]}</td>
        <td>${formatTanggal(artikel.tanggal)}</td>
        <td><button class="btn-action btn-review" onclick="reviewArtikel(${artikel.id})">Review</button></td>
    `;
    return tr;
}

function reviewArtikel(id) {
    // Redirect ke halaman detail review artikel
    alert(`Review artikel ID: ${id}`);
    // window.location.href = `review_detail.html?id=${id}`;
}

// ==================== KELOLA ARTIKEL ====================

function loadKelolaArtikel(role = 'redaktur') {
    // Data dari berita.js Anda dimasukkan di sini'
    const artikelData = [
        {
            id: 1,
            kategori: 'teknologi',
            judul: 'AI Makin Populer di Indonesia',
            penulis: 'Andi Pratama',
            tanggal: '2025-10-10', // Format diubah
            status: 'published'    // Status ditambahkan untuk badge
        },
        {
            id: 2,
            kategori: 'olahraga',
            judul: 'Timnas Indonesia Lolos Piala Dunia',
            penulis: 'Budi Santoso',
            tanggal: '2025-10-09', // Format diubah
            status: 'published'    // Status ditambahkan
        },
        {
            id: 3,
            kategori: 'hiburan',
            judul: 'Film Indonesia Menang di Cannes',
            penulis: 'Citra Dewi',
            tanggal: '2025-10-08', // Format diubah
            status: 'published'    // Status ditambahkan
        },
        {
            id: 4,
            kategori: 'politik',
            judul: 'Kebijakan Baru untuk Digital',
            penulis: 'Dedi Kurniawan',
            tanggal: '2025-10-07', // Format diubah
            status: 'published'    // Status ditambahkan
        },
        {
            id: 5,
            kategori: 'teknologi',
            judul: 'Startup Indonesia Dapat Investasi Besar',
            penulis: 'Eka Wijaya',
            tanggal: '2025-10-06', // Format diubah
            status: 'published'    // Status ditambahkan
        },
        {
            id: 6,
            kategori: 'olahraga',
            judul: 'Atlet Indonesia Pecahkan Rekor',
            penulis: 'Fajar Ramadhan',
            tanggal: '2025-10-05', // Format diubah
            status: 'published'    // Status ditambahkan
        },
    ];
    // Akhir data dari berita.js

    const tableBody = document.getElementById('artikel-table-body');
    if (!tableBody) return;

    tableBody.innerHTML = '';

    artikelData.forEach(artikel => {
        const row = createArtikelRow(artikel, role);
        tableBody.appendChild(row);
    });

    // Update stats
    updateStats({
        'total-artikel': artikelData.length,
        'dipublikasi': artikelData.filter(a => a.status === 'published').length,
        'perlu-review': artikelData.filter(a => a.status === 'review').length,
        'draft': artikelData.filter(a => a.status === 'draft').length
    });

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

    if (role === 'jurnalis') {
        tr.innerHTML = `
            <td>${artikel.judul}</td>
            <td>${artikel.catatan || '-'}</td>
            <td>${statusBadge[artikel.status]}</td>
            <td>${formatTanggal(artikel.tanggal)}</td>
            <td>
                <div class="action-buttons">
                    <button class="icon-btn" title="Edit" onclick="editArtikel(${artikel.id})">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                        </svg>
                    </button>
                    <button class="icon-btn" title="Delete" onclick="deleteArtikel(${artikel.id})">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                        </svg>
                    </button>
                </div>
            </td>
        `;
    } else {
        tr.innerHTML = `
            <td>${artikel.judul}</td>
            <td>${artikel.penulis}</td>
            <td>${statusBadge[artikel.status]}</td>
            <td>${formatTanggal(artikel.tanggal)}</td>
            <td>
                <div class="action-buttons">
                    <button class="icon-btn" title="Edit" onclick="editArtikel(${artikel.id})">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                        </svg>
                    </button>
                    <button class="icon-btn" title="Delete" onclick="deleteArtikel(${artikel.id})">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                        </svg>
                    </button>
                </div>
            </td>
        `;
    }
    
    return tr;
}

function editArtikel(id) {
    alert(`Edit artikel ID: ${id}`);
    // window.location.href = `edit_artikel.html?id=${id}`;
}

function deleteArtikel(id) {
    if (confirm('Apakah Anda yakin ingin menghapus artikel ini?')) {
        // Panggil API delete
        alert(`Artikel ID ${id} dihapus`);
        // Reload data
    }
}

// ==================== DRAF ARTIKEL (JURNALIS) ====================

function loadDrafArtikel() {
    // Load dari localStorage
    const savedDrafts = localStorage.getItem('drafts');
    const drafData = savedDrafts ? JSON.parse(savedDrafts) : [];

    const tableBody = document.getElementById('draf-table-body');
    if (!tableBody) return;

    tableBody.innerHTML = '';

    drafData.forEach(draf => {
        const row = createDrafRow(draf);
        tableBody.appendChild(row);
    });

    toggleEmptyState('draf-table-body', 'empty-state');
}

function createDrafRow(draf) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
        <td>${draf.judul}</td>
        <td>${formatTanggal(draf.tanggalDibuat)}</td>
        <td>${formatTanggal(draf.tanggalDiubah)}</td>
        <td>
            <div class="action-buttons">
                <button class="icon-btn" title="Edit" onclick="editDraf(${draf.id})">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                    </svg>
                </button>
                <button class="icon-btn" title="Delete" onclick="deleteDraf(${draf.id})">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                    </svg>
                </button>
            </div>
        </td>
    `;
    return tr;
}

function editDraf(id) {
    // Load data draf dan tampilkan di editor
    showEditor();
    // Load konten artikel dari API
    alert(`Edit draf ID: ${id}`);
}

function deleteDraf(id) {
    if (confirm('Apakah Anda yakin ingin menghapus draft ini?')) {
        
        // 1. Ambil data draft yang sudah ada dari localStorage
        const savedDrafts = localStorage.getItem('drafts');
        if (!savedDrafts) {
            loadDrafArtikel(); // Tidak ada data, muat ulang saja
            return;
        }

        // 2. Parse datanya
        let drafData = JSON.parse(savedDrafts);

        // 3. Buat array BARU yang isinya semua draf KECUALI yang id-nya cocok
        const drafDataBaru = drafData.filter(draf => draf.id !== id);

        // 4. Simpan kembali array baru tersebut ke localStorage
        localStorage.setItem('drafts', JSON.stringify(drafDataBaru));

        alert('Draft berhasil dihapus!');
        
        // 5. Muat ulang daftar draf (sekarang dengan data yang sudah terhapus)
        loadDrafArtikel();
    }
}

function showEditor() {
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

function simpanDraft() {
    const judul = document.querySelector('.editor-title')?.value.trim();
    const konten = document.querySelector('.editor-textarea')?.value.trim();
    const kategori = document.querySelector('.form-select')?.value;

    if (!judul) {
        alert('Judul harus diisi untuk menyimpan draft!');
        return;
    }

    // 1. Ambil data draft yang sudah ada dari localStorage
    const savedDrafts = localStorage.getItem('drafts');
    const drafData = savedDrafts ? JSON.parse(savedDrafts) : [];

    // 2. Buat objek data draft baru
    const dataDraftBaru = {
        id: Date.now(), // ID unik sederhana
        judul: judul,
        konten: konten,
        kategori: kategori,
        status: 'draft',
        tanggalDibuat: new Date().toISOString(), // Tambahkan tanggal
        tanggalDiubah: new Date().toISOString()  // Tambahkan tanggal
    };

    // 3. Tambahkan draft baru ke dalam array
    drafData.push(dataDraftBaru);

    // 4. Simpan kembali array yang sudah diperbarui ke localStorage
    localStorage.setItem('drafts', JSON.stringify(drafData));

    // 5. Beri tahu pengguna dan perbarui UI
    alert('Draft berhasil disimpan!');
    
    // Opsional: Kosongkan editor setelah disimpan
    document.querySelector('.editor-title').value = '';
    document.querySelector('.editor-textarea').value = '';
    document.querySelector('.form-select').value = '';
    
    // Kembali ke daftar
    hideEditor();
    loadDrafArtikel(); // Sekarang fungsi ini akan menemukan data yang baru disimpan
}

function kirimKeRedaktur() {
    const judul = document.querySelector('.editor-title')?.value;
    const konten = document.querySelector('.editor-textarea')?.value;
    const kategori = document.querySelector('.form-select')?.value;

    if (!judul || !konten || !kategori) {
        alert('Judul, konten, dan kategori harus diisi!');
        return;
    }

    if (confirm('Kirim artikel ini ke redaktur untuk direview?')) {
        const data = {
            judul,
            konten,
            kategori,
            status: 'review'
        };

        // Kirim ke API
        console.log('Kirim ke redaktur:', data);
        alert('Artikel berhasil dikirim ke redaktur!');
        
        // Clear editor dan kembali ke daftar
        document.querySelector('.editor-title').value = '';
        document.querySelector('.editor-textarea').value = '';
        hideEditor();
        loadDrafArtikel();
    }
}

// ==================== KELOLA USER (ADMIN) ====================

function loadKelolaUser() {
    const userData = [];
    // const userData = [
    //     {
    //         id: 1,
    //         nama: "Budi Santoso",
    //         role: "Jurnalis",
    //         tanggalDibuat: "2021-03-06",
    //         tanggalDiubah: "2021-03-08"
    //     }
    // ];

    const tableBody = document.getElementById('user-table-body');
    if (!tableBody) return;

    tableBody.innerHTML = '';

    userData.forEach(user => {
        const row = createUserRow(user);
        tableBody.appendChild(row);
    });

    // Update stats
    updateStats({
        'total-user': userData.length
    });

    toggleEmptyState('user-table-body', 'empty-state');
}

function createUserRow(user) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
        <td>${user.nama}</td>
        <td>${user.role}</td>
        <td>${formatTanggal(user.tanggalDibuat)}</td>
        <td>${formatTanggal(user.tanggalDiubah)}</td>
        <td>
            <div class="action-buttons">
                <button class="icon-btn" title="Edit" onclick="editUser(${user.id})">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                    </svg>
                </button>
                <button class="icon-btn" title="Delete" onclick="deleteUser(${user.id})">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                    </svg>
                </button>
            </div>
        </td>
    `;
    return tr;
}

function editUser(id) {
    alert(`Edit user ID: ${id}`);
    // window.location.href = `edit_user.html?id=${id}`;
}

function deleteUser(id) {
    if (confirm('Apakah Anda yakin ingin menghapus user ini?')) {
        alert(`User ID ${id} dihapus`);
        // Reload data
        loadKelolaUser();
    }
}

// ==================== EDITOR WORD COUNT ====================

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

// ==================== INIT FUNCTIONS ====================

// Call fungsi sesuai halaman yang dibuka
document.addEventListener('DOMContentLoaded', () => {
    // Setup search di semua halaman yang memiliki search bar
    setupSearch('.search-bar input', 'tbody');
    
    // Detect halaman dan load data yang sesuai
    const path = window.location.pathname;
    const filename = path.split('/').pop();

    switch(filename) {
        case 'review_artikel.html':
            loadReviewArtikel();
            break;
        case 'kelola_artikel_redaktur.html':
            loadKelolaArtikel('redaktur');
            break;
        case 'kelola_artikel_admin.html':
            loadKelolaArtikel('admin');
            break;
        case 'draf_jurnalis.html':
            loadDrafArtikel();
            setupWordCount();
            break;
        case 'kelola_user.html':
            loadKelolaUser();
            break;
    }
});
