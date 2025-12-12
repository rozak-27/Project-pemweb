// validation.js - Form validation functions

// ==================== VALIDATION RULES ====================

const validationRules = {
    email: {
        pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        message: 'Format email tidak valid'
    },
    password: {
        minLength: 6,
        message: 'Password minimal 6 karakter'
    },
    required: {
        message: 'Field ini harus diisi'
    },
    minLength: (length) => ({
        minLength: length,
        message: `Minimal ${length} karakter`
    }),
    maxLength: (length) => ({
        maxLength: length,
        message: `Maksimal ${length} karakter`
    })
};

// ==================== VALIDATION FUNCTIONS ====================

function validateField(value, rules) {
    const errors = [];

    if (rules.required && !value.trim()) {
        errors.push(validationRules.required.message);
        return errors;
    }

    if (rules.email && value && !validationRules.email.pattern.test(value)) {
        errors.push(validationRules.email.message);
    }

    if (rules.password && value && value.length < validationRules.password.minLength) {
        errors.push(validationRules.password.message);
    }

    if (rules.minLength && value && value.length < rules.minLength) {
        errors.push(`Minimal ${rules.minLength} karakter`);
    }

    if (rules.maxLength && value && value.length > rules.maxLength) {
        errors.push(`Maksimal ${rules.maxLength} karakter`);
    }

    return errors;
}

function showError(inputElement, message) {
    // Remove existing error
    removeError(inputElement);

    // Add error class
    inputElement.classList.add('error');

    // Create error message
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.textContent = message;

    // Insert after input
    inputElement.parentNode.insertBefore(errorDiv, inputElement.nextSibling);
}

function removeError(inputElement) {
    inputElement.classList.remove('error');
    const errorMessage = inputElement.parentNode.querySelector('.error-message');
    if (errorMessage) {
        errorMessage.remove();
    }
}

function validateForm(formSelector, rules) {
    const form = document.querySelector(formSelector);
    if (!form) return false;

    let isValid = true;
    const formData = {};

    Object.keys(rules).forEach(fieldName => {
        const input = form.querySelector(`[name="${fieldName}"], #${fieldName}`);
        if (!input) return;

        const value = input.value;
        const fieldRules = rules[fieldName];
        const errors = validateField(value, fieldRules);

        if (errors.length > 0) {
            showError(input, errors[0]);
            isValid = false;
        } else {
            removeError(input);
            formData[fieldName] = value;
        }
    });

    return isValid ? formData : false;
}

// ==================== PROFILE FORM VALIDATION ====================

function setupProfileForm() {
    const form = document.querySelector('.profile-form');
    if (!form) return;

    const saveButton = document.createElement('button');
    saveButton.type = 'button';
    saveButton.className = 'upload-btn';
    saveButton.textContent = 'Simpan Perubahan';
    saveButton.style.marginTop = '20px';
    
    form.appendChild(saveButton);

    saveButton.addEventListener('click', async (e) => {
        e.preventDefault();

        const namaDepan = document.getElementById('nama-depan')?.value.trim();
        const namaBelakang = document.getElementById('nama-belakang')?.value.trim();
        const email = document.getElementById('email')?.value.trim();
        const password = document.getElementById('password')?.value;

        // Validasi
        if (!namaDepan || namaDepan.length < 2) {
            alert('Nama depan minimal 2 karakter!');
            return;
        }

        if (!namaBelakang || namaBelakang.length < 2) {
            alert('Nama belakang minimal 2 karakter!');
            return;
        }

        if (!email || !email.includes('@')) {
            alert('Format email tidak valid!');
            return;
        }

        if (password && password.length < 6) {
            alert('Password minimal 6 karakter!');
            return;
        }

        // Update profile menggunakan auth.js
        const updatedData = {
            firstName: namaDepan,
            lastName: namaBelakang,
            email: email
        };

        if (password) {
            updatedData.password = password;
        }

        if (typeof updateUserProfile === 'function') {
            updateUserProfile(updatedData);
            alert('Profil berhasil diperbarui!');
            
            // Clear password field
            if (password) {
                document.getElementById('password').value = '';
            }
            
            // Update UI
            if (typeof updateUserNameInUI === 'function') {
                updateUserNameInUI();
            }
        } else {
            console.log('Profile data:', updatedData);
            alert('Profil berhasil diperbarui!');
        }
    });

    // Real-time validation
    const inputs = form.querySelectorAll('input');
    inputs.forEach(input => {
        input.addEventListener('blur', () => {
            const fieldName = input.id;
            let fieldRules = {};

            if (fieldName === 'nama-depan' || fieldName === 'nama-belakang') {
                fieldRules = { required: true, minLength: 2 };
            } else if (fieldName === 'email') {
                fieldRules = { required: true, email: true };
            } else if (fieldName === 'password' && input.value) {
                fieldRules = { password: true };
            }

            const errors = validateField(input.value, fieldRules);
            if (errors.length > 0) {
                showError(input, errors[0]);
            } else {
                removeError(input);
            }
        });

        input.addEventListener('input', () => {
            removeError(input);
        });
    });
}

// ==================== UPLOAD PROFILE PICTURE ====================

function setupProfilePictureUpload() {
    const uploadBtn = document.querySelector('.upload-btn');
    if (!uploadBtn || uploadBtn.textContent !== 'Upload Gambar profil') return;

    uploadBtn.addEventListener('click', () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = async (e) => {
            const file = e.target.files[0];
            if (!file) return;

            // Validate file size (max 2MB)
            if (file.size > 2 * 1024 * 1024) {
                alert('Ukuran file maksimal 2MB');
                return;
            }

            // Validate file type
            if (!file.type.startsWith('image/')) {
                alert('File harus berupa gambar');
                return;
            }

            try {
                // Convert to base64
                const reader = new FileReader();
                reader.onload = (e) => {
                    const base64Image = e.target.result;
                    
                    // Preview image
                    const avatarCircle = document.querySelector('.avatar-circle');
                    if (avatarCircle) {
                        avatarCircle.style.backgroundImage = `url(${base64Image})`;
                        avatarCircle.style.backgroundSize = 'cover';
                        avatarCircle.style.backgroundPosition = 'center';
                    }
                    
                    // Save to user profile
                    if (typeof updateUserProfile === 'function') {
                        // 1. Ambil data nama & email dari form agar PHP tidak menolak
                        const namaDepan = document.getElementById('nama-depan').value;
                        const namaBelakang = document.getElementById('nama-belakang').value;
                        const emailUser = document.getElementById('email').value;
                        
                            console.log("Data yang akan dikirim:", { 
                            firstName: namaDepan, 
                            lastName: namaBelakang, 
                            email: emailUser 
                        });
                        // 2. Kirim SEMUA data (Nama, Email, dan Foto)
                        updateUserProfile({ 
                            firstName: namaDepan,
                            lastName: namaBelakang,
                            email: emailUser,
                            fotoProfil: base64Image // Ubah jadi 'fotoProfil' agar sesuai dengan PHP
                        });
                        
                        alert('Foto profil berhasil diupload!');
                    }
                };
                reader.readAsDataURL(file);
            } catch (error) {
                alert('Gagal mengupload foto profil!');
            }
        };
        input.click();
    });
}

// ==================== ARTIKEL VALIDATION ====================

function validateArtikel() {
    const judul = document.querySelector('.editor-title')?.value.trim();
    const konten = document.querySelector('.editor-textarea')?.value.trim();
    const kategori = document.querySelector('.form-select')?.value;

    const errors = [];

    if (!judul) {
        errors.push('Judul artikel harus diisi');
    } else if (judul.length < 10) {
        errors.push('Judul artikel minimal 10 karakter');
    } else if (judul.length > 200) {
        errors.push('Judul artikel maksimal 200 karakter');
    }

    if (!konten) {
        errors.push('Konten artikel harus diisi');
    } else if (konten.length < 100) {
        errors.push('Konten artikel minimal 100 karakter');
    } else if (konten.length > 8000) {
        errors.push('Konten artikel maksimal 8000 karakter');
    }

    if (!kategori) {
        errors.push('Kategori harus dipilih');
    }

    if (errors.length > 0) {
        alert(errors.join('\n'));
        return false;
    }

    return {
        judul,
        konten,
        kategori
    };
}

// ==================== INIT ====================

document.addEventListener('DOMContentLoaded', () => {
    setupProfileForm();
    setupProfilePictureUpload();
});