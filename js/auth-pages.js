const existingSession = Session.get();
if (existingSession && (document.getElementById('loginForm') || document.getElementById('registerForm'))) {
  location.href = 'dashboard.html';
}

const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async e => {
    e.preventDefault();
    const msg = document.getElementById('loginMsg');
    try {
      const data = await api('login', {
        role: loginForm.role.value,
        email: loginForm.email.value,
        password: loginForm.password.value
      });
      Session.set(data);
      location.href = 'dashboard.html';
    } catch (err) {
      notify(msg, err.message, 'danger');
    }
  });
}

const registerForm = document.getElementById('registerForm');
if (registerForm) {
  const fieldsAlumni = document.getElementById('fieldsAlumni');
  const fieldsPerusahaan = document.getElementById('fieldsPerusahaan');

  function setDisabled(fieldset, disabled) {
    fieldset.querySelectorAll('input, textarea, select').forEach(i => { i.disabled = disabled; });
  }
  function toggleFields() {
    const isAlumni = registerForm.role.value === 'alumni';
    fieldsAlumni.style.display = isAlumni ? 'block' : 'none';
    fieldsPerusahaan.style.display = isAlumni ? 'none' : 'block';
    setDisabled(fieldsAlumni, !isAlumni);
    setDisabled(fieldsPerusahaan, isAlumni);
  }
  registerForm.querySelectorAll('input[name="role"]').forEach(r => r.addEventListener('change', toggleFields));
  toggleFields();

  registerForm.addEventListener('submit', async e => {
    e.preventDefault();
    const msg = document.getElementById('registerMsg');
    const role = registerForm.role.value;
    try {
      if (role === 'alumni') {
        const cvFile = document.getElementById('cvFile').files[0];
        if (!cvFile) throw new Error('CV wajib diupload.');
        if (cvFile.size > 1024 * 1024) throw new Error('Ukuran CV maksimal 1 MB.');
        const base64 = await readFileBase64(cvFile);
        await api('registerAlumni', {
          nama: registerForm.nama.value,
          nik: registerForm.nik.value,
          lulusTahun: registerForm.lulusTahun.value,
          email: registerForm.email.value,
          password: registerForm.password.value,
          noHp: registerForm.noHp.value,
          alamat: registerForm.alamat.value,
          jurusan: registerForm.jurusan.value,
          cv: { fileName: cvFile.name, contentBase64: base64 }
        });
      } else {
        await api('registerPerusahaan', {
          namaPerusahaan: registerForm.namaPerusahaan.value,
          email: registerForm.emailPerusahaan.value,
          password: registerForm.passwordPerusahaan.value,
          noHp: registerForm.noHpPerusahaan.value,
          alamat: registerForm.alamatPerusahaan.value,
          bidangIndustri: registerForm.bidangIndustri.value,
          website: registerForm.website.value
        });
      }
      notify(msg, 'Registrasi berhasil! Mengalihkan ke halaman login...', 'success');
      setTimeout(() => { location.href = 'login.html'; }, 1500);
    } catch (err) {
      if (String(err.message).includes('sudah terdaftar')) {
        msg.className = 'alert alert-danger';
        msg.innerHTML = `${esc(err.message)}. <a href="login.html">Login di sini</a>`;
      } else {
        notify(msg, err.message, 'danger');
      }
    }
  });
}

const forgotForm = document.getElementById('forgotForm');
if (forgotForm) {
  forgotForm.addEventListener('submit', async e => {
    e.preventDefault();
    const msg = document.getElementById('forgotMsg');
    try {
      await api('forgotPassword', { role: forgotForm.role.value, email: forgotForm.email.value });
      notify(msg, 'Jika email terdaftar, link reset password telah dikirim. Link berlaku 1 jam.', 'success');
      forgotForm.reset();
    } catch (err) {
      notify(msg, err.message, 'danger');
    }
  });
}

const resetForm = document.getElementById('resetForm');
if (resetForm) {
  const params = new URLSearchParams(location.search);
  const token = params.get('token');
  const role = params.get('role');
  const msg = document.getElementById('resetMsg');
  if (!token || !role) {
    notify(msg, 'Link reset tidak valid. Silakan minta link baru melalui halaman Lupa Password.', 'danger');
    resetForm.querySelector('button[type="submit"]').disabled = true;
  }
  resetForm.addEventListener('submit', async e => {
    e.preventDefault();
    if (resetForm.password.value !== resetForm.konfirmasi.value) {
      notify(msg, 'Password dan konfirmasi password tidak sama.', 'danger');
      return;
    }
    try {
      await api('resetPassword', { token, role, password: resetForm.password.value });
      notify(msg, 'Password berhasil diubah! Mengalihkan ke halaman login...', 'success');
      setTimeout(() => { location.href = 'login.html'; }, 1500);
    } catch (err) {
      notify(msg, err.message, 'danger');
    }
  });
}
