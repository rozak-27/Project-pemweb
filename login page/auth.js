// auth.js
// File ini mengelola alur otentikasi: login, signup, logout, dan perlindungan halaman.

// Kunci untuk menyimpan data di localStorage
const MOCK_DB_KEY = 'nesaNewsUsers'; // Kunci untuk "database" pengguna
const SESSION_KEY = 'nesaNewsSession'; // Kunci untuk pengguna yang sedang login

// ====================
// FUNGSI HELPER (PEMBANTU)
// ====================

/**
 * Mengambil "database" pengguna dari localStorage.
 * @returns {Array} Array dari objek pengguna.
 */
function getUsersDB() {
    // Jika tidak ada database, inisialisasi dengan beberapa pengguna default
    const db = localStorage.getItem(MOCK_DB_KEY);
    if (!db) {
        const defaultUsers = [
            { id: 1, firstName: "Admin", lastName: "Nesa", email: "admin@nesanews.com", password: "password123", role: "Admin" },
            { id: 2, firstName: "rafi", lastName: "Redaktur", email: "redaktur@nesanews.com", password: "password123", role: "Redaktur" },
            { id: 3, firstName: "luthfi", lastName: "Jurnalis", email: "jurnalis@nesanews.com", password: "password123", role: "Jurnalis" },
            { id: 4, firstName: "rozak", lastName: "User", email: "user@nesanews.com", password: "password123", role: "User" }
        ];
        localStorage.setItem(MOCK_DB_KEY, JSON.stringify(defaultUsers));
        return defaultUsers;
    }
    return JSON.parse(db);
}

/**
 * Menyimpan "database" pengguna ke localStorage.
 * @param {Array} db Array objek pengguna yang diperbarui.
 */
function saveUsersDB(db) {
    localStorage.setItem(MOCK_DB_KEY, JSON.stringify(db));
}

/**
 * Menyimpan data pengguna yang sedang login ke session.
 * @param {object} user Objek pengguna yang akan disimpan.
 */
function setCurrentUser(user) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

/**
 * Mengambil data pengguna yang sedang login dari session.
 * @returns {object|null} Objek pengguna atau null jika tidak ada.
 */
function getCurrentUser() {
    return JSON.parse(localStorage.getItem(SESSION_KEY));
}

/**
 * Menghapus sesi pengguna (logout).
 */
function logout() {
    localStorage.removeItem(SESSION_KEY);
    // Arahkan kembali ke halaman login
    // Asumsi: file profil ada di '../profil page/'
    alert('Anda telah logout.');
    window.location.href = '../login page/login.html';
}

// ====================
// FUNGSI UTAMA HALAMAN
// ====================

/**
 * Menjalankan logika untuk halaman login.
 */
function setupLoginPage() {
    // Jika sudah login, langsung arahkan ke dasbor
    const currentUser = getCurrentUser();
    if (currentUser) {
        redirectUser(currentUser.role); // Kirim ke dasbor yang sesuai
        return;
    }

    const form = document.querySelector('.auth-form');
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = form.querySelector('input[type="email"]').value;
        const password = form.querySelector('input[type="password"]').value;

        if (!email || !password) {
            return alert('Email dan password harus diisi.');
        }

        const users = getUsersDB();
        const foundUser = users.find(user => user.email === email && user.password === password);

        if (foundUser) {
            setCurrentUser(foundUser);
            redirectUser(foundUser.role);
        } else {
            alert('Email atau password salah.');
        }
    });
}

/**
 * Menjalankan logika untuk halaman signup.
 */
function setupSignupPage() {
    const form = document.querySelector('.auth-form');
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const firstName = form.querySelector('input[placeholder="First Name"]').value;
        const lastName = form.querySelector('input[placeholder="Last Name"]').value;
        const email = form.querySelector('input[type="email"]').value;
        const password = form.querySelector('input[type="password"]').value;

        if (!firstName || !lastName || !email || !password) {
            return alert('Semua field harus diisi.');
        }
        if (password.length < 6) {
            return alert('Password minimal 6 karakter.');
        }

        const users = getUsersDB();
        if (users.find(user => user.email === email)) {
            return alert('Email sudah terdaftar.');
        }

        // Pengguna baru secara default mendapatkan role 'User'
        const newUser = {
            id: Date.now(), // ID unik sederhana
            firstName,
            lastName,
            email,
            password, // Catatan: Menyimpan password sebagai plain text sangat tidak aman untuk produksi
            role: 'User' // Role default
        };

        users.push(newUser);
        saveUsersDB(users);

        alert('Akun berhasil dibuat! Silakan login.');
        window.location.href = 'login.html';
    });
}

/**
 * Mengarahkan pengguna ke halaman yang sesuai berdasarkan peran (role).
 * @param {string} role Peran pengguna (Admin, Redaktur, Jurnalis, User).
 */
function redirectUser(role) {
    // Asumsi: kita mengarahkan dari 'login page' ke 'profil page'
    const basePath = '../profil page/'; 

    switch (role) {
        case 'Admin':
            window.location.href = basePath + 'kelola_artikel_admin.html';
            break;
        case 'Redaktur':
            window.location.href = basePath + 'review_artikel.html';
            break;
        case 'Jurnalis':
            window.location.href = basePath + 'draf_jurnalis.html';
            break;
        case 'User':
            window.location.href = basePath + 'profil_user.html';
            break;
        default:
            // Default untuk peran yang tidak dikenal
            window.location.href = basePath + 'profil_user.html';
    }
}

// ====================
// FUNGSI HALAMAN PROFIL (TERPROTEKSI)
// ====================

/**
 * Melindungi halaman agar tidak bisa diakses sebelum login.
 * Jika tidak login, lempar kembali ke 'login.html'.
 */
function protectPage() {
    const user = getCurrentUser();
    if (!user) {
        alert('Anda harus login untuk mengakses halaman ini.');
        // Asumsi: kita berada di 'profil page' dan mengarahkan ke 'login page'
        window.location.href = '../login page/login.html';
        return; // Hentikan eksekusi skrip lebih lanjut
    }

    // Jika login berhasil, pasang fungsionalitas UI
    // 1. Pasang event listener untuk tombol logout
    const logoutBtn = document.querySelector('.logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }

    // 2. Perbarui nama pengguna di UI
    updateUserNameInUI();
    
    // 3. Isi form profil dengan data pengguna
    populateProfileForm();
}

/**
 * (GLOBAL) Memperbarui nama pengguna di UI (header dan info profil).
 * Fungsi ini akan dipanggil oleh validation.js jika ada.
 */
function updateUserNameInUI() {
    const user = getCurrentUser();
    if (!user) return;

    // Perbarui header top-bar
    const userBtns = document.querySelectorAll('.user-btn');
    userBtns.forEach(btn => {
        
        // --- LOGIKA DIPERBAIKI ---
        // Cari text node yang benar-benar berisi teks (bukan hanya spasi kosong)
        const textNode = Array.from(btn.childNodes).find(node => 
            node.nodeType === Node.TEXT_NODE && node.textContent.trim().length > 0
        );
        
        if (textNode) {
            // Jika ketemu (misal, text node "Budi"), ganti teksnya
            textNode.textContent = ` ${user.firstName} `;
        } else {
            // Fallback jika tidak ada text node sama sekali (seharusnya tidak terjadi)
            // Cukup tambahkan nama pengguna di akhir
            btn.appendChild(document.createTextNode(` ${user.firstName} `));
        }
    });
    
    // Perbarui header di halaman profil
    const profileInfos = document.querySelectorAll('.profile-info h3');
    profileInfos.forEach(h3 => {
        h3.textContent = user.firstName;
    });
}

/**
 * (GLOBAL) Mengisi form di halaman profil (profil_admin.html, dll)
 * dengan data pengguna yang sedang login.
 */
function populateProfileForm() {
    const user = getCurrentUser();
    if (!user) return;
    
    // Cek apakah elemen form ada di halaman ini
    const firstNameInput = document.getElementById('nama-depan');
    const lastNameInput = document.getElementById('nama-belakang');
    const emailInput = document.getElementById('email');

    if (firstNameInput) {
         firstNameInput.value = user.firstName;
    }
    if (lastNameInput) {
         lastNameInput.value = user.lastName;
    }
    if (emailInput) {
         emailInput.value = user.email;
    }
    // Biarkan field password kosong demi keamanan
}

/**
 * (GLOBAL) Memperbarui profil pengguna di database simulasi.
 * Fungsi ini dipanggil oleh validation.js saat "Simpan Perubahan" diklik.
 * @param {object} dataToUpdate Data yang akan diperbarui (mis. { firstName, email }).
 */
function updateUserProfile(dataToUpdate) {
    let user = getCurrentUser();
    if (!user) return;

    // 1. Perbarui data di sesi saat ini
    user = { ...user, ...dataToUpdate };
    setCurrentUser(user);

    // 2. Perbarui data di "database"
    const db = getUsersDB();
    const userIndex = db.findIndex(u => u.id === user.id);
    
    if (userIndex > -1) {
        db[userIndex] = { ...db[userIndex], ...dataToUpdate };
        saveUsersDB(db);
    }
    
    console.log("Profil diperbarui:", user);
}


// ====================
// INISIALISASI
// ====================

// Menjalankan fungsi yang tepat berdasarkan halaman yang sedang dibuka
document.addEventListener('DOMContentLoaded', () => {
    getUsersDB(); // Panggil sekali untuk inisialisasi database jika belum ada
    const path = window.location.pathname;
    const pageName = path.split('/').pop();

    if (pageName === 'login.html') {
        setupLoginPage();
    } else if (pageName === 'signup.html') {
        setupSignupPage();
    } else if (pageName.endsWith('.html')) {
        // Asumsikan semua file .html lain di folder 'profil page' adalah terproteksi
        protectPage();
    }
});
