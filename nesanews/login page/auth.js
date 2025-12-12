// auth.js - UPDATED VERSION
// File ini mengelola alur otentikasi dengan PHP Backend API

// URL API Backend
var API_URL = '/nesanews/api'; // SESUAIKAN dengan lokasi folder Anda

// Kunci untuk menyimpan session di localStorage (backup)
const SESSION_KEY = 'nesaNewsSession';

// ====================
// FUNGSI HELPER (PEMBANTU)
// ====================

/**
 * Fungsi untuk melakukan request ke API
 */
async function apiRequest(endpoint, method = 'GET', data = null) {
    const options = {
        method: method,
        headers: {
            'Content-Type': 'application/json'
        },
        credentials: 'include' // Untuk menyertakan cookies/session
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

/**
 * Menyimpan data pengguna yang sedang login ke localStorage (backup)
 */
function setCurrentUser(user) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

/**
 * Mengambil data pengguna dari localStorage
 */
function getCurrentUserFromStorage() {
    const data = localStorage.getItem(SESSION_KEY);
    return data ? JSON.parse(data) : null;
}

/**
 * Mengambil data pengguna dari API
 */
async function getCurrentUser() {
    const result = await apiRequest('/auth.php?action=session', 'GET');
    
    if (result.success && result.data && result.data.user) {
        // Update localStorage
        setCurrentUser(result.data.user);
        return result.data.user;
    }
    
    // Fallback ke localStorage
    return getCurrentUserFromStorage();
}

/**
 * Logout user
 */
async function logout() {
    const result = await apiRequest('/auth.php?action=logout', 'POST');
    
    // Clear localStorage
    localStorage.removeItem(SESSION_KEY);
    
    //alert('Anda telah logout.');
    window.location.href = '../login page/login.html';
}

// ====================
// FUNGSI UTAMA HALAMAN
// ====================

/**
 * Menjalankan logika untuk halaman login
 */
async function setupLoginPage() {
    // Cek apakah sudah login
    const currentUser = await getCurrentUser();
    if (currentUser) {
        redirectUser(currentUser.role);
        return;
    }

    const form = document.querySelector('.auth-form');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = form.querySelector('input[type="email"]').value;
        const password = form.querySelector('input[type="password"]').value;

        if (!email || !password) {
            return alert('Email dan password harus diisi.');
        }

        // Kirim ke API
        const result = await apiRequest('/auth.php?action=login', 'POST', {
            email: email,
            password: password
        });

        if (result.success) {
            // Simpan user ke localStorage
            setCurrentUser(result.data.user);
            
            //alert('Login berhasil!');
            redirectUser(result.data.user.role);
        } else {
            alert(result.message || 'Login gagal');
        }
    });
}

/**
 * Menjalankan logika untuk halaman signup
 */
async function setupSignupPage() {
    const form = document.querySelector('.auth-form');
    form.addEventListener('submit', async (e) => {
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

        // Kirim ke API
        const result = await apiRequest('/auth.php?action=register', 'POST', {
            firstName: firstName,
            lastName: lastName,
            email: email,
            password: password
        });

        if (result.success) {
            alert('Akun berhasil dibuat! Silakan login.');
            window.location.href = 'login.html';
        } else {
            alert(result.message || 'Registrasi gagal');
        }
    });
}

/**
 * Mengarahkan pengguna ke halaman yang sesuai berdasarkan peran (role)
 */
function redirectUser(role) {
    const basePath = '../profil page/';

    switch (role) {
        case 'admin':
            window.location.href = basePath + 'kelola_artikel_admin.html';
            break;
        case 'redaktur':
            window.location.href = basePath + 'review_artikel.html';
            break;
        case 'jurnalis':
            window.location.href = basePath + 'draf_jurnalis.html';
            break;
        case 'user':
            window.location.href = basePath + 'profil_user.html';
            break;
        default:
            window.location.href = basePath + 'profil_user.html';
    }
}

// ====================
// FUNGSI HALAMAN PROFIL (TERPROTEKSI)
// ====================

/**
 * Melindungi halaman agar tidak bisa diakses sebelum login
 */
async function protectPage() {
    const user = await getCurrentUser();
    
    if (!user) {
        alert('Anda harus login untuk mengakses halaman ini.');
        window.location.href = '../login page/login.html';
        return;
    }

    // Pasang event listener logout
    const logoutBtn = document.querySelector('.logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }

    // Update UI
    updateUserNameInUI(user);
    populateProfileForm(user);
}

/**
 * Memperbarui nama pengguna di UI
 */
function updateUserNameInUI(user) {
    if (!user) return;

    // Perbarui header top-bar
    const userBtns = document.querySelectorAll('.user-btn');
    userBtns.forEach(btn => {
        const textNode = Array.from(btn.childNodes).find(node => 
            node.nodeType === Node.TEXT_NODE && node.textContent.trim().length > 0
        );
        
        if (textNode) {
            textNode.textContent = ` ${user.nama_dpn} `;
        } else {
            btn.appendChild(document.createTextNode(` ${user.nama_dpn} `));
        }
    });
    
    // Perbarui header di halaman profil
    const profileInfos = document.querySelectorAll('.profile-info h3');
    profileInfos.forEach(h3 => {
        h3.textContent = user.nama_dpn;
    });
}

/**
 * Mengisi form di halaman profil dengan data user
 */
function populateProfileForm(user) {
    if (!user) return;
    
    // 1. Isi Form Text (Nama & Email)
    const firstNameInput = document.getElementById('nama-depan');
    const lastNameInput = document.getElementById('nama-belakang');
    const emailInput = document.getElementById('email');

    if (firstNameInput) firstNameInput.value = user.nama_dpn;
    if (lastNameInput) lastNameInput.value = user.nama_blkg;
    if (emailInput) emailInput.value = user.email;

    // 2. Tampilkan Foto Profil (INI YANG KITA TAMBAHKAN)
    const avatarCircle = document.querySelector('.avatar-circle');
    if (avatarCircle && user.foto_profil) {
        // Jika ada foto di database, pasang sebagai background
        avatarCircle.style.backgroundImage = `url(${user.foto_profil})`;
        avatarCircle.style.backgroundSize = 'cover';
        avatarCircle.style.backgroundPosition = 'center';
    }
}

/**
 * Memperbarui profil pengguna (dipanggil dari validation.js)
 */
async function updateUserProfile(dataToUpdate) {
    const result = await apiRequest('/user.php?action=update-profile', 'PUT', dataToUpdate);
    
    if (result.success) {
        // Update localStorage
        const user = await getCurrentUser();
        console.log('Profil berhasil diperbarui:', user);
        return true;
    } else {
        alert(result.message || 'Gagal update profil');
        return false;
    }
}

// ====================
// INISIALISASI
// ====================

document.addEventListener('DOMContentLoaded', () => {
    const path = window.location.pathname;
    const pageName = path.split('/').pop();

    if (pageName === 'login.html') {
        setupLoginPage();
    } else if (pageName === 'signup.html') {
        setupSignupPage();
    } else if (pageName.endsWith('.html')) {
        protectPage();
    }
});
