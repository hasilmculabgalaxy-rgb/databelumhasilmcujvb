document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('mcuForm');
    const messageElement = document.getElementById('message');
    const submitButton = form.querySelector('.btn-submit');
    const statusForm = document.getElementById('statusForm');
    const statusResult = document.getElementById('statusResult');
    const statusButton = statusForm.querySelector('.btn-status');
    const tabInput = document.getElementById('tabInput');
    const tabStatus = document.getElementById('tabStatus');
    const formSection = document.getElementById('formSection');
    const statusSection = document.getElementById('statusSection');

    // URL GOOGLE APPS SCRIPT
    const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwOu9IeBGG_RN-dNOMFLhOm4q8jByYYADY8VI6epyIY2BoGJGXMWiyG5HedLpTyWCn_MQ/exec';

    form.addEventListener('submit', async function(event) {
        event.preventDefault();

        const nipNik = document.getElementById('nip_nik').value.trim();
        const namaPeserta = document.getElementById('nama_peserta').value.trim();
        const departemen = document.getElementById('departemen').value.trim();
        const tanggalLahir = document.getElementById('tanggal_lahir').value.trim();
        const jenisKelamin = document.getElementById('jenis_kelamin').value.trim();
        const noHandphone = document.getElementById('no_handphone').value.trim();

        if (nipNik === '' || namaPeserta === '' || departemen === '' || tanggalLahir === '' || jenisKelamin === '' || noHandphone === '') {
            showMessage('⚠️ Semua kolom wajib diisi!', 'error');
            return;
        }

        const phoneRegex = /^\d{9,15}$/;
        if (!phoneRegex.test(noHandphone)) {
            showMessage('📵 Nomor handphone tidak valid (hanya angka 9–15 digit).', 'error');
            return;
        }

        submitButton.disabled = true;
        submitButton.textContent = '⏳ Menyimpan...';
        submitButton.classList.add('btn-loading');

        const formData = new FormData();
        formData.append('nip_nik', nipNik);
        formData.append('nama_peserta', namaPeserta);
        formData.append('departemen', departemen);
        formData.append('tanggal_lahir', tanggalLahir);
        formData.append('jenis_kelamin', jenisKelamin);
        formData.append('no_handphone', noHandphone);

        try {
            const response = await fetch(GOOGLE_SCRIPT_URL, {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                throw new Error(`Koneksi gagal. Status: ${response.status}`);
            }

            const result = await response.json();

            if (result && result.result === 'success') {
                showMessage('✅ DATA BERHASIL DISIMPAN.📩 Hasil MCU akan dikirim melalui WhatsApp.', 'success');
                form.reset();
            } else {
                throw new Error('Respon sistem tidak valid.');
            }

        } catch (error) {
            console.error(error);
            showMessage('❌ Gagal menyimpan! Periksa koneksi dan script Google.', 'error');
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = 'SIMPAN DATA';
            submitButton.classList.remove('btn-loading');
        }
    });

    statusForm.addEventListener('submit', async function(event) {
        event.preventDefault();

        const statusNipNik = document.getElementById('status_nip_nik').value.trim();
        if (statusNipNik === '') {
            setStatusResult('⚠️ Silakan masukkan NIP/NIK yang valid.', 'error');
            return;
        }

        statusButton.disabled = true;
        statusButton.textContent = '⏳ Mencari...';
        statusButton.classList.add('btn-loading');
        setStatusResult('Mencari status pengiriman...', 'info');

        try {
            const response = await fetch(`${GOOGLE_SCRIPT_URL}?nip_nik=${encodeURIComponent(statusNipNik)}`);
            if (!response.ok) {
                throw new Error(`Koneksi gagal. Status: ${response.status}`);
            }

            const result = await response.json();
            if (result && result.result === 'success') {
                const displayStatus = result.status && result.status.toString().trim() !== '' ? result.status.toString().trim() : 'Belum dikirim';
                const normalizedStatus = displayStatus.toString().toLowerCase();
                const statusBadgeClass = normalizedStatus.includes('delivered') ? 'delivered' : normalizedStatus.includes('failed') ? 'failed' : 'read';
                const noteText = result.error && result.error.toString().trim().toLowerCase() !== 'n/a' && result.error.toString().trim() !== ''
                    ? result.error
                    : 'Tidak ada catatan tambahan.';

                setStatusResult(
                    `<div class="status-card__header">
                        <span class="status-label">Status Pengiriman</span>
                        <span class="status-badge ${statusBadgeClass}">${displayStatus}</span>
                    </div>
                    <div class="status-grid">
                        <div class="status-item">
                            <span>Nomor WhatsApp</span>
                            <strong>${result.phone_number || '-'}</strong>
                        </div>
                        <div class="status-item">
                            <span>Waktu update</span>
                            <strong>${result.created_at || '-'}</strong>
                        </div>
                        <div class="status-item status-note">
                            <span>Catatan</span>
                            <strong>${noteText}</strong>
                        </div>
                    </div>
                    `,
                    'success'
                );
            } else if (result && result.result === 'not_found') {
                setStatusResult('⚠️ Data tidak ditemukan atau hasil belum dikirim. Silakan periksa NIP/NIK dan coba lagi.', 'error');
            } else {
                throw new Error('Respon tidak valid dari server.');
            }
        } catch (error) {
            console.error(error);
            setStatusResult('❌ Gagal memeriksa status. Coba lagi nanti.', 'error');
        } finally {
            statusButton.disabled = false;
            statusButton.textContent = 'CEK STATUS';
            statusButton.classList.remove('btn-loading');
        }
    });

    function setStatusResult(msg, type) {
        statusResult.innerHTML = msg;
        statusResult.className = 'status-result ' + (type === 'error' ? 'error' : type === 'info' ? 'info' : 'success');
    }

    function activateTab(tab) {
        if (tab === 'input') {
            tabInput.classList.add('active');
            tabStatus.classList.remove('active');
            formSection.classList.add('active-section');
            statusSection.classList.remove('active-section');
        } else {
            tabStatus.classList.add('active');
            tabInput.classList.remove('active');
            statusSection.classList.add('active-section');
            formSection.classList.remove('active-section');
        }
    }

    tabInput.addEventListener('click', function() {
        activateTab('input');
        history.replaceState(null, '', window.location.pathname);
    });

    tabStatus.addEventListener('click', function() {
        activateTab('status');
        history.replaceState(null, '', window.location.pathname + '#status');
    });

    function activateInitialTab() {
        const urlHash = window.location.hash.toLowerCase();
        const urlParams = new URLSearchParams(window.location.search);
        const requestedTab = urlParams.get('tab');

        if (urlHash === '#input' || requestedTab === 'input') {
            activateTab('input');
        } else {
            activateTab('status');
        }
    }

    activateInitialTab();

    function showMessage(msg, type) {
        messageElement.textContent = msg;
        messageElement.className = 'message-status ' + (type === 'success' ? 'success' : 'error');
        messageElement.style.display = 'block';
    }
});
