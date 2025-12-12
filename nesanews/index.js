// index.js - FIX FINAL
// API_URL sudah diambil dari navbar-profile.js, jadi tidak perlu ditulis lagi disini.

// Variabel global
let semuaBerita = [];

document.addEventListener('DOMContentLoaded', () => {
    loadBerita();
    
    // Event listener cari
    const inputCari = document.getElementById('inputCari');
    if (inputCari) {
        inputCari.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') cariBerita();
        });
    }
});

async function loadBerita() {
    try {
        // Kita pakai API_URL global dari navbar-profile.js
        const response = await fetch(`${API_URL}/artikel.php?action=list&status=published`);
        const result = await response.json();

        if (result.success) {
            semuaBerita = result.data.artikel;
            tampilkanBerita('utama');
        } else {
            console.error('Gagal:', result.message);
        }
    } catch (error) {
        console.error('Error koneksi:', error);
    }
}

function tampilkanBerita(kategori) {
    document.getElementById('halamanDetail').style.display = 'none';
    document.getElementById('halamanUtama').style.display = 'block';            
    
    const container = document.getElementById('daftarBerita');
    if (!container) return;
    container.innerHTML = '';

    const judulEl = document.getElementById("judulKategori");
    if (judulEl) judulEl.textContent = kategori === 'utama' ? 'Berita Terbaru' : `Kategori: ${kategori}`;

    let beritaTampil = semuaBerita;
    if (kategori !== 'utama') {
        beritaTampil = semuaBerita.filter(item => 
            item.nama_kategori && item.nama_kategori.toLowerCase() === kategori.toLowerCase()
        );
    }

    if (beritaTampil.length === 0) {
        container.innerHTML = '<div class="col-12 text-center"><p class="text-white">Belum ada berita.</p></div>';
        return;
    }

    beritaTampil.forEach(data => {
        const gambar = data.gambar_berita || 'https://via.placeholder.com/400x200';
        // Strip HTML tags
        const temp = document.createElement("div");
        temp.innerHTML = data.isi;
        const txt = temp.textContent || temp.innerText || "";

        container.innerHTML += `
            <div class="col-md-6 col-lg-4 mb-4">
                <div class="card h-100 bg-dark text-white border-secondary">
                    <img src="${gambar}" class="card-img-top" style="height: 200px; object-fit: cover;">
                    <div class="card-body">
                        <span class="badge bg-warning text-dark mb-2">${data.nama_kategori || 'Umum'}</span>
                        <h5 class="card-title">${data.judul}</h5>
                        <p class="card-text text-secondary small">${txt.substring(0, 100)}...</p>
                        <button class="btn btn-sm btn-outline-light" onclick="bacaBerita(${data.id_berita})">Baca</button>
                    </div>
                </div>
            </div>
        `;
    });
}

async function bacaBerita(id) {
    try {
        const response = await fetch(`${API_URL}/artikel.php?action=detail&id=${id}`);
        const result = await response.json();
        
        if (result.success) {
            const data = result.data.artikel;
            document.getElementById('halamanUtama').style.display = 'none';
            document.getElementById('halamanDetail').style.display = 'block';
            
            document.getElementById("judulBerita").textContent = data.judul;
            document.getElementById("gambarBerita").src = data.gambar_berita || '';
            document.getElementById("isiBerita").innerHTML = data.isi;
            document.getElementById("kategoriBerita").textContent = data.nama_kategori;
            document.getElementById("penulisBerita").textContent = data.penulis;
            document.getElementById("tanggalBerita").textContent = data.tgl_publish;
            currentArticleId = id;
            loadKomentar(id);
            window.scrollTo(0,0);
        }
    } catch (e) { console.error(e); }
}

function kembali() {
    document.getElementById('halamanDetail').style.display = 'none';
    document.getElementById('halamanUtama').style.display = 'block';
}

function cariBerita() {
    const keyword = document.getElementById('inputCari').value.toLowerCase();
    if (!keyword) return alert('Masukkan kata kunci!');
    
    const hasil = semuaBerita.filter(d => d.judul.toLowerCase().includes(keyword));
    
    document.getElementById('halamanDetail').style.display = 'none';
    document.getElementById('halamanUtama').style.display = 'block';
    
    const container = document.getElementById('daftarBerita');
    container.innerHTML = '';
    document.getElementById("judulKategori").textContent = `Cari: "${keyword}"`;
    
    if (hasil.length === 0) {
        container.innerHTML = '<p class="text-center text-white">Tidak ditemukan.</p>';
        return;
    }
    
    // Gunakan logika render yang sama (bisa dipisah jadi fungsi sendiri, tapi ini copy manual utk cepat)
    hasil.forEach(data => {
        const gambar = data.gambar_berita || 'https://via.placeholder.com/400x200';
        const temp = document.createElement("div");
        temp.innerHTML = data.isi;
        const txt = temp.textContent || temp.innerText || "";

        container.innerHTML += `
            <div class="col-md-6 col-lg-4 mb-4">
                <div class="card h-100 bg-dark text-white border-secondary">
                    <img src="${gambar}" class="card-img-top" style="height: 200px; object-fit: cover;">
                    <div class="card-body">
                        <span class="badge bg-warning text-dark mb-2">${data.nama_kategori || 'Umum'}</span>
                        <h5 class="card-title">${data.judul}</h5>
                        <p class="card-text text-secondary small">${txt.substring(0, 100)}...</p>
                        <button class="btn btn-sm btn-outline-light" onclick="bacaBerita(${data.id_berita})">Baca</button>
                    </div>
                </div>
            </div>
        `;
    });
}

// ==================== LOGIKA KOMENTAR ====================
let currentArticleId = null;

async function loadKomentar(idBerita) {
    const container = document.getElementById('listKomentar');
    const formContainer = document.getElementById('formKomentarContainer');
    const loginWarning = document.getElementById('loginWarning');
    
    container.innerHTML = '<p class="text-muted">Memuat komentar...</p>';
    
    try {
        // Cek Login LocalStorage (dari auth.js)
        const sessionUser = localStorage.getItem('nesaNewsSession');
        if (sessionUser) {
            formContainer.style.display = 'block';
            loginWarning.style.display = 'none';
        } else {
            formContainer.style.display = 'none';
            loginWarning.style.display = 'block';
        }

        const response = await fetch(`${API_URL}/komentar.php?action=list&id_berita=${idBerita}`);
        const result = await response.json();
        
        container.innerHTML = ''; 

        if (result.success && result.data.komentar.length > 0) {
            const currentUserId = result.data.currentUserId;
            const currentUserRole = result.data.currentUserRole;

            result.data.komentar.forEach(kom => {
                // Tombol hapus hanya untuk pemilik atau admin
                const isOwner = (currentUserId == kom.id_user);
                const isAdmin = (currentUserRole === 'admin');
                const btnDelete = (isOwner || isAdmin) 
                    ? `<button onclick="hapusKomentar(${kom.id_komentar})" class="btn btn-sm text-danger" style="font-size:12px;">Hapus</button>` 
                    : '';

                const foto = kom.foto_profil || 'https://via.placeholder.com/50';
                
                const html = `
                    <div class="d-flex mb-4 border-bottom pb-3">
                        <img src="${foto}" class="rounded-circle me-3" style="width: 50px; height: 50px; object-fit: cover;">
                        <div class="w-100">
                            <div class="d-flex justify-content-between align-items-center mb-1">
                                <h6 class="fw-bold mb-0">${kom.nama_lengkap} <small class="text-muted fw-normal ms-2" style="font-size:12px;">${kom.tgl_komentar}</small></h6>
                                ${btnDelete}
                            </div>
                            <p class="mb-0 text-secondary">${kom.isi_komentar}</p>
                        </div>
                    </div>
                `;
                container.innerHTML += html;
            });
        } else {
            container.innerHTML = '<p class="text-muted text-center py-3">Belum ada komentar. Jadilah yang pertama!</p>';
        }
    } catch (error) {
        console.error(error);
        container.innerHTML = '<p class="text-danger">Gagal memuat komentar.</p>';
    }
}

async function kirimKomentar() {
    const input = document.getElementById('inputKomentar');
    const isi = input.value.trim();
    
    if (!isi) return alert('Komentar tidak boleh kosong!');
    if (!currentArticleId) return;

    try {
        const response = await fetch(`${API_URL}/komentar.php?action=create`, {
            method: 'POST',
            body: JSON.stringify({ isi: isi, id_berita: currentArticleId })
        });
        
        const result = await response.json();
        if (result.success) {
            input.value = ''; 
            loadKomentar(currentArticleId); // Refresh komentar
        } else {
            alert(result.message);
        }
    } catch (e) { alert('Error koneksi'); }
}

async function hapusKomentar(id) {
    if (!confirm('Hapus komentar ini?')) return;
    try {
        const response = await fetch(`${API_URL}/komentar.php?action=delete&id=${id}`, { method: 'DELETE' });
        const result = await response.json();
        if (result.success) loadKomentar(currentArticleId);
        else alert(result.message);
    } catch (e) { console.error(e); }
}
