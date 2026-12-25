document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('kontakForm');
  if (!form) return;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const msg = document.getElementById('kontakMsg');
    try {
      await api('simpanKontak', {
        nama: form.nama.value,
        email: form.email.value,
        pesan: form.pesan.value
      });
      notify(msg, 'Pesan berhasil dikirim. Terima kasih!', 'success');
      form.reset();
    } catch (err) {
      notify(msg, err.message, 'danger');
    }
  });
});
