

// Fungsi untuk tampilkan berita
    function tampilkanBerita(kategori) {
        document.getElementById('halamanDetail').style.display = 'none';
        document.getElementById('halamanUtama').style.display = 'block';            
        
        const container = document.getElementById('daftarBerita');
        container.innerHTML = '';


        // Filter berita sesuai kategori
        var daftarBerita = berita;
        if (kategori !== 'utama') {
            daftarBerita = berita.filter(data => data.kategori === kategori);
        }

        // Menampilkan judul kategori
        document.getElementById("judulKategori").textContent = `Berita ${kategori}`;

        // Tampilkan setiap berita
        daftarBerita.forEach(data => {
            const kartuBerita = `
                <div class="col-md-6 col-lg-4 mb-4">
                    <div class="card h-100">
                        <img src="${data.gambar}" class="card-img-top news-img" alt="${data.judul}">
                        <div class="card-body">
                            <span class="badge bg-dark mb-2">${data.kategori}</span>
                            <h5 class="card-title">${data.judul}</h5>
                            <p class="card-text">${data.isi.substring(0, 100)}...</p>
                            <button class="btn btn-sm btn-outline-secondary" onclick="bacaBerita(${data.id})">Baca Selengkapnya</button>
                        </div>
                        <div class="card-footer bg-light">
                                <small class="text-muted mt-auto p-2 rounded">${data.penulis} - ${data.tanggal}</small>
                        </div>
                    </div>
                </div>
            `;
            container.innerHTML += kartuBerita;
        });
    }


/* Fungsi untuk baca detail berita
    function bacaBerita(id) {
        const beritaTerpilih = berita.find(data => data.id === id);

        document.getElementById('halamanUtama').style.display = 'none';
        document.getElementById('halamanDetail').style.display = 'block';

        const detailBerita = document.getElementById('detailBerita');
        detailBerita.innerHTML = `
            <div class="card shadow-sm">
                <img src="${beritaTerpilih.gambar}" class="card-img-top" alt="${beritaTerpilih.judul}">
                <div class="card-body">
                    <span class="badge bg-dark mb-3">${beritaTerpilih.kategori}</span>
                    <h2>${beritaTerpilih.judul}</h2>
                    <p class="text-muted">${beritaTerpilih.penulis} - ${beritaTerpilih.tanggal}</p>
                    <p>${beritaTerpilih.isi}</p>
                </div>
            </div>
        `;
        window.scrollTo(0, 0);
    }
*/

// Baca berita

    function bacaBerita(id) {
        const beritaTerpilih = berita.find(data => data.id === id);

        document.getElementById('halamanUtama').style.display = 'none';
        document.getElementById('halamanDetail').style.display = 'block';

        document.getElementById("judulBerita").textContent = beritaTerpilih.judul;
        document.getElementById("gambarBerita").src = beritaTerpilih.gambar;
        document.getElementById("isiBerita").textContent = beritaTerpilih.isi;
        document.getElementById("kategoriBerita").textContent = beritaTerpilih.kategori;
        document.getElementById("penulisBerita").textContent = beritaTerpilih.penulis;
        document.getElementById("tanggalBerita").textContent = beritaTerpilih.tanggal;        

        window.scrollTo(0, 0);
    }

// FUNGSI UNTUK MENCARI BERITA
    function cariBerita() {
        
        document.getElementById('halamanDetail').style.display = 'none';
        document.getElementById('halamanUtama').style.display = 'block';
        
        const container = document.getElementById('daftarBerita');
        container.innerHTML = '';

        const keyword = document.getElementById('inputCari').value.toLowerCase();
        if (keyword === '') {
            alert('Masukkan kata kunci pencarian!');
            return;
        }

        const hasilCari = berita.filter(data => 
            data.judul.toLowerCase().includes(keyword)
        );

        document.getElementById('judulKategori').textContent = `Hasil Pencarian: "${keyword}"`;
        

    // hasil pencarian
        hasilCari.forEach(data => {
            const kartuBerita = `
                <div class="col-md-6 col-lg-4 mb-4">
                    <div class="card h-100">
                        <img src="${data.gambar}" class="card-img-top news-img" alt="${data.judul}">
                        <div class="card-body">
                            <span class="badge bg-dark mb-2">${data.kategori}</span>
                            <h5 class="card-title">${data.judul}</h5>
                            <p class="card-text">${data.isi.substring(0, 100)}...</p>
                            <button class="btn btn-sm btn-outline-secondary" onclick="bacaBerita(${data.id})">Baca Selengkapnya</button>
                        </div>
                        <div class="card-footer bg-light">
                                <small class="text-muted mt-auto p-2 rounded">${data.penulis} - ${data.tanggal}</small>
                        </div>
                    </div>
                </div>
            `;
            container.innerHTML += kartuBerita;
        });
    }

// Tombol Enter pada search
    document.getElementById('inputCari').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            cariBerita();
        }
    });
    
// Fungsi tombol kembali
    function kembali() {
        document.getElementById('halamanDetail').style.display = 'none';
        document.getElementById('halamanUtama').style.display = 'block';
    }

// Tampilkan semua berita saat halaman dibuka
    tampilkanBerita('utama');

   
