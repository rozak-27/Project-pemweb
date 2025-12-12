// navbar-profile.js
// Script untuk mengelola foto profil di navbar

var API_URL = 'http://localhost/nesanews/api'; // SESUAIKAN dengan folder Anda

// ====================
// FUNGSI PROFILE MENU
// ====================

/**
 * Toggle profile menu (buka/tutup)
 */
function toggleProfileMenu() {
    const menu = document.getElementById('profileMenu');
    if (menu) {
        menu.classList.toggle('show');
    }
}

/**
 * Close menu jika click di luar profile dropdown
 */
window.addEventListener('click', function(e) {
    if (!e.target.matches('.profile-avatar')) {
        const menu = document.getElementById('profileMenu');
        if (menu && menu.classList.contains('show')) {
            menu.classList.remove('show');
        }
    }
});

// ====================
// FUNGSI LOGOUT
// ====================

/**
 * Logout dari beranda
 */
async function logoutFromHome() {
    
    try {
        const response = await fetch(`${API_URL}/auth.php?action=logout`, {
            method: 'POST',
            credentials: 'include'
        });
        
        const result = await response.json();
        
        // Clear localStorage
        localStorage.removeItem('nesaNewsSession');
        
        // Reload halaman
        window.location.reload();
    } catch (error) {
        console.error('Logout error:', error);
        alert('Gagal logout. Silakan coba lagi.');
    }
}

// ====================
// FUNGSI CHECK SESSION
// ====================

/**
 * Check user session dan update navbar
 */
async function checkUserSession() {
    try {
        const response = await fetch(`${API_URL}/auth.php?action=session`, {
            method: 'GET',
            credentials: 'include'
        });
        
        const result = await response.json();
        
        if (result.success && result.data && result.data.user) {
            const user = result.data.user;
            
            // Sembunyikan tombol login
            const loginButton = document.getElementById('loginButton');
            if (loginButton) {
                loginButton.style.display = 'none';
            }
            
            // Tampilkan profile section
            const profileSection = document.getElementById('profileSection');
            if (profileSection) {
                profileSection.style.display = 'block';
            }
            
            // Set foto profil
            const avatar = document.getElementById('profileAvatar');
            if (avatar) {
                if (user.foto_profil) {
                    avatar.src = user.foto_profil;
                } else {
                    // Default avatar berdasarkan initial nama
                    const name = `${user.nama_dpn}+${user.nama_blkg}`;
                    avatar.src = `https://ui-avatars.com/api/?name=${name}&background=random&color=fff&size=128`;
                }
            }
            
            // Set nama di dropdown
            const profileName = document.getElementById('profileName');
            if (profileName) {
                profileName.textContent = `${user.nama_dpn} ${user.nama_blkg}`;
            }
            
            // Set link dashboard berdasarkan role
            const dashboardLink = document.getElementById('dashboardLink');
            if (dashboardLink) {
                switch(user.role) {
                    case 'admin':
                        dashboardLink.href = './profil page/kelola_artikel_admin.html';
                        break;
                    case 'redaktur':
                        dashboardLink.href = './profil page/review_artikel.html';
                        break;
                    case 'jurnalis':
                        dashboardLink.href = './profil page/draf_jurnalis.html';
                        break;
                    case 'user':
                        dashboardLink.href = './profil page/profil_user.html';
                        break;
                    default:
                        dashboardLink.href = './profil page/profil_user.html';
                }
            }
        } else {
            // User tidak login, tampilkan tombol login
            const loginButton = document.getElementById('loginButton');
            if (loginButton) {
                loginButton.style.display = 'block';
            }
            
            const profileSection = document.getElementById('profileSection');
            if (profileSection) {
                profileSection.style.display = 'none';
            }
        }
    } catch (error) {
        console.log('Session check error:', error);
        // Jika error, tampilkan tombol login
        const loginButton = document.getElementById('loginButton');
        if (loginButton) {
            loginButton.style.display = 'block';
        }
        
        const profileSection = document.getElementById('profileSection');
        if (profileSection) {
            profileSection.style.display = 'none';
        }
    }
}

// ====================
// INISIALISASI
// ====================

// Jalankan saat halaman dimuat
document.addEventListener('DOMContentLoaded', function() {
    checkUserSession();
});