const API_URL = "http://127.0.0.1:8000";

const STORAGE_TOKEN_KEY = "bengkel2_access_token";
const STORAGE_EMAIL_KEY = "bengkel2_user_email";

// ==================================================
// 1. ELEMENT HTML
// ==================================================

// Header & Auth Views
const userSessionBar = document.getElementById("userSessionBar");
const currentUserEmail = document.getElementById("currentUserEmail");
const logoutButton = document.getElementById("logoutButton");

const authSection = document.getElementById("authSection");
const appSection = document.getElementById("appSection");

const loginCard = document.getElementById("loginCard");
const loginForm = document.getElementById("loginForm");
const loginEmailInput = document.getElementById("loginEmail");
const loginPasswordInput = document.getElementById("loginPassword");
const loginDeviceNameInput = document.getElementById("loginDeviceName");
const loginButton = document.getElementById("loginButton");
const goToInitializeButton = document.getElementById("goToInitializeButton");
const authErrorMessage = document.getElementById("authErrorMessage");
const authSuccessMessage = document.getElementById("authSuccessMessage");

const initializeCard = document.getElementById("initializeCard");
const initializeForm = document.getElementById("initializeForm");
const currentEmailInput = document.getElementById("currentEmail");
const currentPasswordInput = document.getElementById("currentPassword");
const newEmailInput = document.getElementById("newEmail");
const newPasswordInput = document.getElementById("newPassword");
const confirmNewPasswordInput = document.getElementById("confirmNewPassword");
const initializeButton = document.getElementById("initializeButton");
const backToLoginButton = document.getElementById("backToLoginButton");
const initErrorMessage = document.getElementById("initErrorMessage");
const initSuccessMessage = document.getElementById("initSuccessMessage");
// Account Settings
const accountSettingsButton = document.getElementById("accountSettingsButton");
const accountSettingsPanel = document.getElementById("accountSettingsPanel");
const backFromSettingsButton = document.getElementById(
    "backFromSettingsButton",
);
const workspaceSection = document.getElementById("workspaceSection");
const changeCredentialsForm = document.getElementById("changeCredentialsForm");
const changeCurrentEmail = document.getElementById("changeCurrentEmail");
const changeCurrentPassword = document.getElementById("changeCurrentPassword");
const changeNewEmail = document.getElementById("changeNewEmail");
const changeNewPassword = document.getElementById("changeNewPassword");
const changeConfirmPassword = document.getElementById("changeConfirmPassword");
const saveCredentialsButton = document.getElementById("saveCredentialsButton");
const cancelAccountSettingsButton = document.getElementById(
    "cancelAccountSettingsButton",
);
const changeCredentialsError = document.getElementById(
    "changeCredentialsError",
);
const changeCredentialsSuccess = document.getElementById(
    "changeCredentialsSuccess",
);

// Segmentation Elements
const fileInput = document.getElementById("fileInput");
const chooseButton = document.getElementById("chooseButton");
const uploadButton = document.getElementById("uploadButton");

const dropArea = document.getElementById("dropArea");
const fileName = document.getElementById("fileName");

const progressArea = document.getElementById("progressArea");
const progressText = document.getElementById("progressText");

const errorMessage = document.getElementById("errorMessage");
const successMessage = document.getElementById("successMessage");

const resultSection = document.getElementById("resultSection");

const searchInput = document.getElementById("searchInput");
const segmentFilter = document.getElementById("segmentFilter");

const customerTable = document.getElementById("customerTable");
const profileTable = document.getElementById("profileTable");
const sparepartTable = document.getElementById("sparepartTable");

const distributionList = document.getElementById("distributionList");

const tableCount = document.getElementById("tableCount");

const downloadResultButton = document.getElementById("downloadResult");
const downloadProfileButton = document.getElementById("downloadProfile");
const downloadSparepartButton = document.getElementById("downloadSparepart");

// ==================================================
// 2. VARIABEL DATA & HELPER
// ==================================================

let selectedFile = null;

let customerData = [];
let profileData = [];
let sparepartData = [];

let downloadPaths = {
    result: null,
    profile: null,
    sparepart: null,
};

function buildApiUrl(path = "") {
    const base = API_URL.replace(/\/+$/, "");

    if (!path) {
        return base;
    }

    if (/^https?:\/\//i.test(path)) {
        return path;
    }

    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const basePathname = new URL(base).pathname.replace(/\/+$/, "");

    if (
        basePathname &&
        (normalizedPath === basePathname ||
            normalizedPath.startsWith(`${basePathname}/`))
    ) {
        return `${new URL(base).origin}${normalizedPath}`;
    }

    return `${base}${normalizedPath}`;
}

function resolveDownloadPath(rawPath, defaultFilename) {
    if (typeof rawPath === "string" && rawPath.trim()) {
        const trimmed = rawPath.trim();
        if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith("/")) {
            return trimmed;
        }
        return `/segmentasi/download/${trimmed}`;
    }

    return `/segmentasi/download/${defaultFilename}`;
}

function detectDeviceName() {
    const ua = navigator.userAgent || "";

    let browser = "Browser";

    if (ua.includes("Edg")) {
        browser = "Edge";
    } else if (ua.includes("Chrome")) {
        browser = "Chrome";
    } else if (ua.includes("Firefox")) {
        browser = "Firefox";
    } else if (ua.includes("Safari")) {
        browser = "Safari";
    }

    let os = "Web";

    if (ua.includes("Windows")) {
        os = "Windows";
    } else if (ua.includes("Mac")) {
        os = "macOS";
    } else if (ua.includes("Linux")) {
        os = "Linux";
    } else if (ua.includes("Android")) {
        os = "Android";
    } else if (ua.includes("iPhone") || ua.includes("iPad")) {
        os = "iOS";
    }

    return `${browser} (${os})`.slice(0, 255);
}

function extractApiError(payload, fallbackMessage) {
    if (!payload || typeof payload !== "object") {
        return fallbackMessage;
    }

    const detail = payload.detail;

    if (Array.isArray(detail)) {
        return detail
            .map((item) => item.msg || JSON.stringify(item))
            .join("; ");
    }

    if (typeof detail === "string" && detail.trim()) {
        return detail;
    }

    if (typeof payload.message === "string" && payload.message.trim()) {
        return payload.message;
    }

    return fallbackMessage;
}

// ==================================================
// 3. MANAJEMEN SESI & TAMPILAN AUTH
// ==================================================

function getAccessToken() {
    return localStorage.getItem(STORAGE_TOKEN_KEY);
}

function getStoredEmail() {
    return localStorage.getItem(STORAGE_EMAIL_KEY) || "";
}

function setSession(token, email) {
    localStorage.setItem(STORAGE_TOKEN_KEY, token);

    if (email) {
        localStorage.setItem(STORAGE_EMAIL_KEY, email);
    }
}

function clearSession() {
    localStorage.removeItem(STORAGE_TOKEN_KEY);
    localStorage.removeItem(STORAGE_EMAIL_KEY);
}

function hideAuthMessages() {
    authErrorMessage.classList.add("hidden");
    authSuccessMessage.classList.add("hidden");
    authSuccessMessage.classList.remove("info");
    authSuccessMessage.classList.add("success");

    initErrorMessage.classList.add("hidden");
    initSuccessMessage.classList.add("hidden");
    initSuccessMessage.classList.remove("info");
    initSuccessMessage.classList.add("success");
}

function showLoginNotice(message, type = "error") {
    hideAuthMessages();

    if (!message) {
        return;
    }

    if (type === "error") {
        authErrorMessage.textContent = message;
        authErrorMessage.classList.remove("hidden");
        return;
    }

    authSuccessMessage.textContent = message;
    authSuccessMessage.classList.remove("success", "info", "hidden");
    authSuccessMessage.classList.add(type === "info" ? "info" : "success");
}

function showInitNotice(message, type = "error") {
    hideAuthMessages();

    if (!message) {
        return;
    }

    if (type === "error") {
        initErrorMessage.textContent = message;
        initErrorMessage.classList.remove("hidden");
        return;
    }

    initSuccessMessage.textContent = message;
    initSuccessMessage.classList.remove("success", "info", "hidden");
    initSuccessMessage.classList.add(type === "info" ? "info" : "success");
}

function showLoginView(options = {}) {
    const { prefillEmail = "", message = "", noticeType = "error" } = options;

    authSection.classList.remove("hidden");
    appSection.classList.add("hidden");
    userSessionBar.classList.add("hidden");

    loginCard.classList.remove("hidden");
    initializeCard.classList.add("hidden");

    if (prefillEmail) {
        loginEmailInput.value = prefillEmail;
    }

    if (message) {
        showLoginNotice(message, noticeType);
    } else {
        hideAuthMessages();
    }
}

function showInitializeView(options = {}) {
    const {
        currentEmail = "",
        currentPassword = "",
        message = "",
        noticeType = "info",
    } = options;

    authSection.classList.remove("hidden");
    appSection.classList.add("hidden");
    userSessionBar.classList.add("hidden");

    loginCard.classList.add("hidden");
    initializeCard.classList.remove("hidden");

    if (currentEmail) {
        currentEmailInput.value = currentEmail;
    }

    if (currentPassword) {
        currentPasswordInput.value = currentPassword;
    }

    if (message) {
        showInitNotice(message, noticeType);
    } else {
        hideAuthMessages();
    }
}

function openAccountSettings() {
    const email = getStoredEmail();

    changeCurrentEmail.value = email;
    changeCurrentPassword.value = "";
    changeNewEmail.value = email;
    changeNewPassword.value = "";
    changeConfirmPassword.value = "";

    changeCredentialsError.classList.add("hidden");
    changeCredentialsSuccess.classList.add("hidden");

    workspaceSection.classList.add("hidden");
    accountSettingsPanel.classList.remove("hidden");
    accountSettingsButton.setAttribute("aria-expanded", "true");

    window.scrollTo({ top: 0, behavior: "smooth" });
}

function closeAccountSettings(options = {}) {
    const { resetForm = false } = options;

    accountSettingsPanel.classList.add("hidden");
    workspaceSection.classList.remove("hidden");
    accountSettingsButton.setAttribute("aria-expanded", "false");

    if (resetForm) {
        changeCredentialsForm.reset();
    }

    changeCredentialsError.classList.add("hidden");
    changeCredentialsSuccess.classList.add("hidden");
}

function showAppView() {
    const email = getStoredEmail();

    authSection.classList.add("hidden");
    appSection.classList.remove("hidden");
    closeAccountSettings({ resetForm: true });

    currentUserEmail.textContent = email || "Akun Terautentikasi";
    userSessionBar.classList.remove("hidden");

    hideAuthMessages();

    loadLatestSegmentation();
}

function resetWorkspaceState() {
    selectedFile = null;
    customerData = [];
    profileData = [];
    sparepartData = [];
    downloadPaths = { result: null, profile: null, sparepart: null };

    closeAccountSettings({ resetForm: true });

    fileInput.value = "";
    fileName.textContent = "Belum ada file dipilih";
    uploadButton.disabled = true;

    searchInput.value = "";
    segmentFilter.innerHTML = '<option value="">Semua Segmentasi</option>';
    customerTable.innerHTML =
        '<tr><td colspan="7" class="empty-state">Belum ada data segmentasi.</td></tr>';
    profileTable.innerHTML =
        '<tr><td colspan="12" class="empty-state">Belum ada profil cluster.</td></tr>';
    if (sparepartTable) {
        sparepartTable.innerHTML =
            '<tr><td colspan="9" class="empty-state">Belum ada data pola sparepart.</td></tr>';
    }
    distributionList.innerHTML = "";
    tableCount.textContent = "Menampilkan 0 pelanggan";

    downloadResultButton.disabled = true;
    downloadProfileButton.disabled = true;
    if (downloadSparepartButton) {
        downloadSparepartButton.disabled = true;
    }

    progressArea.classList.add("hidden");
    resultSection.classList.add("hidden");
    hideMessages();
}

function handleUnauthorized(
    message = "Sesi berakhir atau tidak valid. Silakan login kembali.",
) {
    const lastEmail = getStoredEmail();
    clearSession();
    resetWorkspaceState();
    showLoginView({
        prefillEmail: lastEmail,
        message,
        noticeType: "error",
    });
}

function initializeAuthUI() {
    if (!loginDeviceNameInput.value) {
        loginDeviceNameInput.placeholder = `Contoh: ${detectDeviceName()}`;
    }

    if (getAccessToken()) {
        showAppView();
    } else {
        resetWorkspaceState();
        showLoginView();
    }
}

// ==================================================
// 4. CEK KONEKSI API
// ==================================================

async function checkAPI() {
    const statusDot = document.getElementById("statusDot");
    const statusText = document.getElementById("statusText");

    if (!statusDot || !statusText) {
        return;
    }

    try {
        const response = await fetch(buildApiUrl("/"));

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        statusDot.className = "status-dot online";
        statusText.textContent = "API Terhubung";
    } catch (error) {
        console.error("API Connection Error:", error);

        statusDot.className = "status-dot offline";
        statusText.textContent = "API Tidak Terhubung";
    }
}

checkAPI();
initializeAuthUI();

// ==================================================
// 5. EVENT LOGIN, INISIALISASI AKUN & LOGOUT
// ==================================================

goToInitializeButton.addEventListener("click", () => {
    showInitializeView({
        currentEmail: loginEmailInput.value.trim(),
        currentPassword: loginPasswordInput.value,
    });
});

backToLoginButton.addEventListener("click", () => {
    showLoginView({
        prefillEmail:
            loginEmailInput.value.trim() || currentEmailInput.value.trim(),
    });
});

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = loginEmailInput.value.trim();
    const password = loginPasswordInput.value;
    const deviceName = loginDeviceNameInput.value.trim() || detectDeviceName();

    if (!email) {
        showLoginNotice("Masukkan email Anda.", "error");
        return;
    }

    if (password.length < 8 || password.length > 128) {
        showLoginNotice(
            "Password harus terdiri dari 8 hingga 128 karakter.",
            "error",
        );
        return;
    }

    loginButton.disabled = true;
    loginButton.textContent = "Memproses...";
    hideAuthMessages();

    try {
        const response = await fetch(buildApiUrl("/auth/login"), {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                email,
                password,
                device_name: deviceName,
            }),
        });

        const responseText = await response.text();
        let result;

        try {
            result = JSON.parse(responseText);
        } catch {
            throw new Error("Respons server login tidak valid.");
        }

        if (!response.ok) {
            throw new Error(extractApiError(result, "Gagal melakukan login."));
        }

        if (result.requires_initialization) {
            showInitializeView({
                currentEmail: email,
                currentPassword: password,
                message:
                    result.message ||
                    "Akun harus melakukan inisialisasi terlebih dahulu.",
                noticeType: "info",
            });
            return;
        }

        if (!result.access_token) {
            throw new Error("Token autentikasi tidak diterima dari server.");
        }

        setSession(result.access_token, email);
        loginPasswordInput.value = "";
        resetWorkspaceState();
        showAppView();
    } catch (error) {
        console.error("LOGIN ERROR:", error);
        showLoginNotice(
            error.message || "Terjadi kesalahan saat login.",
            "error",
        );
    } finally {
        loginButton.disabled = false;
        loginButton.textContent = "Masuk";
    }
});

initializeForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const currentEmail = currentEmailInput.value.trim();
    const currentPassword = currentPasswordInput.value;
    const newEmail = newEmailInput.value.trim();
    const newPassword = newPasswordInput.value;
    const confirmNewPassword = confirmNewPasswordInput.value;

    if (!currentEmail || !newEmail) {
        showInitNotice("Email saat ini dan email baru wajib diisi.", "error");
        return;
    }

    if (
        currentPassword.length < 8 ||
        newPassword.length < 8 ||
        confirmNewPassword.length < 8
    ) {
        showInitNotice(
            "Semua field password minimal harus 8 karakter.",
            "error",
        );
        return;
    }

    if (newPassword !== confirmNewPassword) {
        showInitNotice("Konfirmasi password baru tidak cocok.", "error");
        return;
    }

    if (newPassword === currentPassword) {
        showInitNotice(
            "Password baru harus berbeda dari password saat ini.",
            "error",
        );
        return;
    }

    initializeButton.disabled = true;
    initializeButton.textContent = "Menyimpan...";
    hideAuthMessages();

    try {
        const response = await fetch(buildApiUrl("/auth/initialize"), {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                current_email: currentEmail,
                current_password: currentPassword,
                new_email: newEmail,
                new_password: newPassword,
                confirm_new_password: confirmNewPassword,
            }),
        });

        const responseText = await response.text();
        let result;

        try {
            result = JSON.parse(responseText);
        } catch {
            throw new Error("Respons server inisialisasi tidak valid.");
        }

        if (!response.ok) {
            throw new Error(
                extractApiError(result, "Gagal melakukan inisialisasi akun."),
            );
        }

        const initializedEmail = result.email || newEmail;

        initializeForm.reset();
        loginPasswordInput.value = "";

        showLoginView({
            prefillEmail: initializedEmail,
            message: `${result.message || "Inisialisasi akun berhasil."} Silakan login dengan email dan password baru.`,
            noticeType: "success",
        });
    } catch (error) {
        console.error("INITIALIZE ERROR:", error);
        showInitNotice(
            error.message || "Terjadi kesalahan saat inisialisasi akun.",
            "error",
        );
    } finally {
        initializeButton.disabled = false;
        initializeButton.textContent = "Simpan & Inisialisasi Akun";
    }
});

logoutButton.addEventListener("click", async () => {
    const token = getAccessToken();
    const lastEmail = getStoredEmail();

    logoutButton.disabled = true;
    logoutButton.textContent = "Keluar...";

    try {
        if (token) {
            await fetch(buildApiUrl("/auth/logout"), {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
        }
    } catch (error) {
        console.warn("LOGOUT WARNING:", error);
    } finally {
        clearSession();
        resetWorkspaceState();

        logoutButton.disabled = false;
        logoutButton.textContent = "Keluar";

        showLoginView({
            prefillEmail: lastEmail,
            message: "Anda telah keluar dari sesi.",
            noticeType: "info",
        });
    }
});

// ==================================================
// 6. MEMILIH FILE
// ==================================================

chooseButton.addEventListener("click", () => {
    fileInput.click();
});

fileInput.addEventListener("change", () => {
    if (fileInput.files.length > 0) {
        setSelectedFile(fileInput.files[0]);
    }
});

function setSelectedFile(file) {
    hideMessages();

    if (!file.name.toLowerCase().endsWith(".mdb")) {
        showError("Format file harus Microsoft Access (.mdb).");

        selectedFile = null;

        uploadButton.disabled = true;

        fileName.textContent = "Belum ada file dipilih";

        fileInput.value = "";

        return;
    }

    selectedFile = file;

    fileName.textContent = `File dipilih: ${file.name}`;

    uploadButton.disabled = false;
}

// ==================================================
// PENGATURAN AKUN: UBAH EMAIL DAN PASSWORD
// ==================================================

// Membuka / menutup panel pengaturan akun
accountSettingsButton.addEventListener("click", () => {
    if (accountSettingsPanel.classList.contains("hidden")) {
        openAccountSettings();
    } else {
        closeAccountSettings();
    }
});

// Tombol kembali & batal
backFromSettingsButton.addEventListener("click", () => {
    closeAccountSettings({ resetForm: true });
});

cancelAccountSettingsButton.addEventListener("click", () => {
    closeAccountSettings({ resetForm: true });
});

// Proses perubahan email dan password
changeCredentialsForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const token = getAccessToken();

    if (!token) {
        handleUnauthorized(
            "Sesi login tidak ditemukan. Silakan login kembali.",
        );

        return;
    }

    const currentEmail = changeCurrentEmail.value.trim();
    const currentPassword = changeCurrentPassword.value;

    const newEmail = changeNewEmail.value.trim();
    const newPassword = changeNewPassword.value;
    const confirmPassword = changeConfirmPassword.value;

    // Validasi frontend
    if (
        !currentEmail ||
        !currentPassword ||
        !newEmail ||
        !newPassword ||
        !confirmPassword
    ) {
        showCredentialsError("Semua kolom wajib diisi.");

        return;
    }

    if (
        currentPassword.length < 8 ||
        newPassword.length < 8 ||
        confirmPassword.length < 8
    ) {
        showCredentialsError("Password harus terdiri dari minimal 8 karakter.");

        return;
    }

    if (
        currentPassword.length > 128 ||
        newPassword.length > 128 ||
        confirmPassword.length > 128
    ) {
        showCredentialsError("Password maksimal 128 karakter.");

        return;
    }

    if (newPassword !== confirmPassword) {
        showCredentialsError("Konfirmasi password baru tidak cocok.");

        return;
    }

    if (newEmail === currentEmail && newPassword === currentPassword) {
        showCredentialsError(
            "Email baru atau password baru harus berbeda dari kredensial saat ini.",
        );

        return;
    }

    // Mulai request
    saveCredentialsButton.disabled = true;
    saveCredentialsButton.textContent = "Menyimpan...";

    changeCredentialsError.classList.add("hidden");
    changeCredentialsSuccess.classList.add("hidden");

    try {
        const response = await fetch(buildApiUrl("/auth/change-credentials"), {
            method: "PATCH",

            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },

            body: JSON.stringify({
                current_email: currentEmail,
                current_password: currentPassword,

                new_email: newEmail,
                new_password: newPassword,
                confirm_new_password: confirmPassword,
            }),
        });

        // Baca respons backend
        const responseText = await response.text();

        let result;

        try {
            result = responseText ? JSON.parse(responseText) : {};
        } catch {
            throw new Error("Respons server tidak valid.");
        }

        // Jika token tidak valid
        if (response.status === 401) {
            handleUnauthorized(
                "Sesi login tidak valid. Silakan login kembali.",
            );

            return;
        }

        // Jika backend mengembalikan error
        if (!response.ok) {
            throw new Error(extractApiError(result, "Gagal memperbarui akun."));
        }

        // Perubahan berhasil
        const updatedEmail = result.email || newEmail;

        changeCredentialsSuccess.textContent =
            result.message || "Email dan password berhasil diperbarui.";

        changeCredentialsSuccess.classList.remove("hidden");

        if (result.requires_relogin === false) {
            setSession(token, updatedEmail);
            currentUserEmail.textContent = updatedEmail;
            changeCurrentEmail.value = updatedEmail;
            changeCurrentPassword.value = "";
            changeNewPassword.value = "";
            changeConfirmPassword.value = "";
            return;
        }

        // Tunggu sebentar agar pesan berhasil terbaca.
        // Token lama sudah tidak valid karena sesi dinonaktifkan backend.
        setTimeout(() => {
            clearSession();

            resetWorkspaceState();

            showLoginView({
                prefillEmail: updatedEmail,

                message:
                    "Kredensial berhasil diperbarui. Silakan login kembali dengan email dan password baru.",

                noticeType: "success",
            });
        }, 1200);
    } catch (error) {
        console.error("CHANGE CREDENTIALS ERROR:", error);

        showCredentialsError(
            error.message || "Terjadi kesalahan saat memperbarui akun.",
        );
    } finally {
        saveCredentialsButton.disabled = false;

        saveCredentialsButton.textContent = "Simpan Perubahan";
    }
});

// Menampilkan pesan error pengaturan akun
function showCredentialsError(message) {
    changeCredentialsError.textContent = message;

    changeCredentialsError.classList.remove("hidden");

    changeCredentialsSuccess.classList.add("hidden");
}

// ==================================================
// 7. DRAG AND DROP
// ==================================================

dropArea.addEventListener("dragover", (event) => {
    event.preventDefault();

    dropArea.classList.add("drag-active");
});

dropArea.addEventListener("dragleave", () => {
    dropArea.classList.remove("drag-active");
});

dropArea.addEventListener("drop", (event) => {
    event.preventDefault();

    dropArea.classList.remove("drag-active");

    const file = event.dataTransfer.files[0];

    if (file) {
        setSelectedFile(file);
    }
});

// ==================================================
// 8. RENDER & MUAT HASIL SEGMENTASI TERAKHIR
// ==================================================

function buildDistributionFromData(data) {
    const counts = {};

    data.forEach((customer) => {
        const segment = customer?.Segment;
        if (!segment) {
            return;
        }
        counts[segment] = (counts[segment] || 0) + 1;
    });

    return counts;
}

function renderSegmentationResult(result, options = {}) {
    const { showSuccessBanner = true } = options;

    if (!result || typeof result !== "object") {
        throw new Error("Respons backend tidak valid.");
    }

    if (!Array.isArray(result.data)) {
        throw new Error(
            "Respons backend tidak memiliki properti data berbentuk array.",
        );
    }

    const profiles = Array.isArray(result.profil) ? result.profil : [];
    const sparepartPatterns = Array.isArray(result.pola_sparepart)
        ? result.pola_sparepart
        : [];
    const distribution =
        result.distribusi_segmentasi &&
        typeof result.distribusi_segmentasi === "object"
            ? result.distribusi_segmentasi
            : buildDistributionFromData(result.data);

    const normalizedResult = {
        ...result,
        total_pelanggan: result.total_pelanggan ?? result.data.length,
        distribusi_segmentasi: distribution,
        profil: profiles,
        pola_sparepart: sparepartPatterns,
    };

    customerData = normalizedResult.data;
    profileData = normalizedResult.profil;
    sparepartData = normalizedResult.pola_sparepart;

    downloadPaths = {
        result:
            normalizedResult.data.length > 0
                ? resolveDownloadPath(
                      normalizedResult.hasil_segmentasi,
                      "hasil_segmentasi_access.csv",
                  )
                : null,
        profile:
            normalizedResult.profil.length > 0 ||
            normalizedResult.profil_cluster
                ? resolveDownloadPath(
                      normalizedResult.profil_cluster,
                      "profil_cluster_access.csv",
                  )
                : null,
        sparepart:
            normalizedResult.pola_sparepart.length > 0 ||
            normalizedResult.file_pola_sparepart
                ? resolveDownloadPath(
                      normalizedResult.file_pola_sparepart,
                      "pola_sparepart_access.csv",
                  )
                : null,
    };

    renderSummary(normalizedResult);
    renderDistribution(normalizedResult.distribusi_segmentasi);
    setupSegmentFilter(customerData);

    searchInput.value = "";
    segmentFilter.value = "";

    renderCustomers(customerData);
    renderProfiles(profileData);
    renderSparepartPatterns(sparepartData);

    downloadResultButton.disabled =
        !downloadPaths.result && customerData.length === 0;
    downloadProfileButton.disabled =
        !downloadPaths.profile && profileData.length === 0;
    if (downloadSparepartButton) {
        downloadSparepartButton.disabled =
            !downloadPaths.sparepart && sparepartData.length === 0;
    }

    resultSection.classList.remove("hidden");

    if (showSuccessBanner) {
        showSuccess(
            normalizedResult.message || "Segmentasi berhasil dilakukan.",
        );
    }
}

async function loadLatestSegmentation() {
    const token = getAccessToken();

    if (!token) {
        return;
    }

    progressArea.classList.remove("hidden");
    progressText.textContent = "Memuat hasil segmentasi terakhir...";

    try {
        const response = await fetch(
            buildApiUrl("/segmentasi/hasil-terakhir"),
            {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            },
        );

        if (response.status === 401) {
            handleUnauthorized(
                "Sesi Anda telah berakhir atau tidak valid. Silakan login kembali.",
            );
            return;
        }

        if (response.status === 404 || response.status === 204) {
            resultSection.classList.add("hidden");
            return;
        }

        const responseText = await response.text();
        let result;

        try {
            result = responseText ? JSON.parse(responseText) : null;
        } catch {
            throw new Error("Respons hasil segmentasi terakhir tidak valid.");
        }

        if (!response.ok) {
            throw new Error(
                extractApiError(
                    result,
                    "Gagal memuat hasil segmentasi terakhir.",
                ),
            );
        }

        if (
            !result ||
            !Array.isArray(result.data) ||
            result.data.length === 0
        ) {
            resultSection.classList.add("hidden");
            return;
        }

        renderSegmentationResult(result, { showSuccessBanner: false });
    } catch (error) {
        console.error("LOAD LATEST SEGMENTATION ERROR:", error);
        showError(error.message || "Gagal memuat hasil segmentasi terakhir.");
    } finally {
        progressArea.classList.add("hidden");
    }
}

// ==================================================
// 9. UPLOAD DATABASE KE FASTAPI
// ==================================================

uploadButton.addEventListener("click", uploadDatabase);

async function uploadDatabase() {
    const token = getAccessToken();

    if (!token) {
        handleUnauthorized(
            "Silakan login terlebih dahulu sebelum memulai segmentasi.",
        );
        return;
    }

    if (!selectedFile) {
        showError("Pilih file MDB terlebih dahulu.");

        return;
    }

    const formData = new FormData();

    formData.append("file", selectedFile);

    uploadButton.disabled = true;
    chooseButton.disabled = true;

    progressArea.classList.remove("hidden");

    progressText.textContent = "Mengunggah dan memproses database...";

    hideMessages();

    try {
        // ------------------------------------------
        // Kirim file ke backend
        // ------------------------------------------

        const response = await fetch(buildApiUrl("/segmentasi/"), {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`,
            },
            body: formData,
        });

        if (response.status === 401) {
            handleUnauthorized(
                "Sesi Anda telah berakhir atau tidak valid. Silakan login kembali.",
            );
            return;
        }

        // ------------------------------------------
        // Baca respons backend
        // ------------------------------------------

        const responseText = await response.text();

        let result;

        try {
            result = JSON.parse(responseText);
        } catch {
            throw new Error(
                "Backend mengembalikan respons yang bukan JSON. Periksa server API.",
            );
        }

        // ------------------------------------------
        // Periksa status HTTP
        // ------------------------------------------

        if (!response.ok) {
            throw new Error(
                extractApiError(result, "Gagal memproses database."),
            );
        }

        // ------------------------------------------
        // Validasi dan tampilkan hasil
        // ------------------------------------------

        progressText.textContent = "Menampilkan hasil segmentasi...";

        renderSegmentationResult(result, { showSuccessBanner: true });

        progressText.textContent = "Proses selesai.";
    } catch (error) {
        console.error("SEGMENTASI ERROR:", error);

        showError(error.message || "Terjadi kesalahan saat memproses data.");
    } finally {
        progressArea.classList.add("hidden");

        uploadButton.disabled = !selectedFile;

        chooseButton.disabled = false;
    }
}

// ==================================================
// 9. DOWNLOAD FILE HASIL DARI API (AUTHENTICATED)
// ==================================================

async function downloadAuthenticatedFile(
    path,
    fallbackFilename,
    buttonElement,
    fallbackData = [],
) {
    const token = getAccessToken();

    if (!token) {
        handleUnauthorized("Sesi Anda telah berakhir. Silakan login kembali.");
        return;
    }

    if (!path) {
        if (Array.isArray(fallbackData) && fallbackData.length > 0) {
            downloadCSV(fallbackData, fallbackFilename);
            return;
        }
        showError("Tautan file belum tersedia.");
        return;
    }

    const originalText = buttonElement.textContent;
    buttonElement.disabled = true;
    buttonElement.textContent = "Mengunduh...";

    try {
        const response = await fetch(buildApiUrl(path), {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`,
            },
        });

        if (response.status === 401) {
            handleUnauthorized(
                "Sesi Anda telah berakhir. Silakan login kembali.",
            );
            return;
        }

        if (
            response.status === 404 &&
            Array.isArray(fallbackData) &&
            fallbackData.length > 0
        ) {
            downloadCSV(fallbackData, fallbackFilename);
            return;
        }

        if (!response.ok) {
            let errorDetail = "Gagal mengunduh file hasil.";
            try {
                const payload = await response.json();
                errorDetail = extractApiError(payload, errorDetail);
            } catch {
                // Pertahankan pesan fallback jika respons bukan JSON
            }
            throw new Error(errorDetail);
        }

        const blob = await response.blob();
        const disposition = response.headers.get("Content-Disposition") || "";
        const match = disposition.match(
            /filename\*?=(?:UTF-8''|")?([^";\n]+)"?/i,
        );
        const filename = match
            ? decodeURIComponent(match[1])
            : fallbackFilename;

        triggerBlobDownload(blob, filename);
    } catch (error) {
        console.error("DOWNLOAD ERROR:", error);
        showError(error.message || "Gagal mengunduh file.");
    } finally {
        buttonElement.disabled = false;
        buttonElement.textContent = originalText;
    }
}

downloadResultButton.addEventListener("click", () => {
    downloadAuthenticatedFile(
        downloadPaths.result,
        "hasil_segmentasi_access.csv",
        downloadResultButton,
        customerData,
    );
});

downloadProfileButton.addEventListener("click", () => {
    downloadAuthenticatedFile(
        downloadPaths.profile,
        "profil_cluster_access.csv",
        downloadProfileButton,
        profileData,
    );
});

if (downloadSparepartButton) {
    downloadSparepartButton.addEventListener("click", () => {
        downloadAuthenticatedFile(
            downloadPaths.sparepart,
            "pola_sparepart_access.csv",
            downloadSparepartButton,
            sparepartData,
        );
    });
}

// ==================================================
// 10. RINGKASAN
// ==================================================

function renderSummary(result) {
    document.getElementById("totalCustomers").textContent = Number(
        result.total_pelanggan || 0,
    ).toLocaleString("id-ID");

    document.getElementById("totalSegments").textContent = Object.keys(
        result.distribusi_segmentasi || {},
    ).length;
}

// ==================================================
// 11. DISTRIBUSI SEGMENTASI
// ==================================================

function renderDistribution(distribution) {
    distributionList.innerHTML = "";

    for (const [segment, total] of Object.entries(distribution || {})) {
        const item = document.createElement("div");

        item.className = "distribution-item";

        const name = document.createElement("p");

        name.textContent = segment;

        const value = document.createElement("strong");

        value.textContent = Number(total).toLocaleString("id-ID");

        item.appendChild(name);

        item.appendChild(value);

        distributionList.appendChild(item);
    }

    if (Object.keys(distribution || {}).length === 0) {
        distributionList.textContent = "Tidak ada data distribusi segmentasi.";
    }
}

// ==================================================
// 12. FILTER SEGMENTASI
// ==================================================

function setupSegmentFilter(data) {
    segmentFilter.innerHTML = "";

    const defaultOption = document.createElement("option");

    defaultOption.value = "";

    defaultOption.textContent = "Semua Segmentasi";

    segmentFilter.appendChild(defaultOption);

    const segments = [
        ...new Set(data.map((customer) => customer.Segment).filter(Boolean)),
    ];

    segments.forEach((segment) => {
        const option = document.createElement("option");

        option.value = segment;

        option.textContent = segment;

        segmentFilter.appendChild(option);
    });
}

// ==================================================
// 13. FORMAT ANGKA
// ==================================================

function formatNumber(value, digits = 0) {
    if (value === null || value === undefined || value === "") {
        return "-";
    }

    const number = Number(value);

    if (!Number.isFinite(number)) {
        return "-";
    }

    return number.toLocaleString("id-ID", {
        maximumFractionDigits: digits,
    });
}

// ==================================================
// 14. TABEL PELANGGAN
// ==================================================

function renderCustomers(data) {
    const keyword = searchInput.value.trim().toLowerCase();

    const selectedSegment = segmentFilter.value;

    const filteredData = data.filter((customer) => {
        const id = String(customer.NoPelanggan ?? "").toLowerCase();

        const name = String(customer.NamaPelanggan ?? "").toLowerCase();

        const segment = String(customer.Segment ?? "");

        const matchesSearch = id.includes(keyword) || name.includes(keyword);

        const matchesSegment = !selectedSegment || segment === selectedSegment;

        return matchesSearch && matchesSegment;
    });

    customerTable.innerHTML = "";

    tableCount.textContent = `Menampilkan ${filteredData.length.toLocaleString("id-ID")} dari ${customerData.length.toLocaleString("id-ID")} pelanggan`;

    if (filteredData.length === 0) {
        const row = document.createElement("tr");

        const cell = document.createElement("td");

        cell.colSpan = 7;

        cell.className = "empty-state";

        cell.textContent = "Pelanggan tidak ditemukan.";

        row.appendChild(cell);

        customerTable.appendChild(row);

        return;
    }

    filteredData.forEach((customer, index) => {
        const row = document.createElement("tr");

        const values = [
            index + 1,

            customer.NoPelanggan,

            customer.NamaPelanggan,

            formatNumber(customer.Recency),

            formatNumber(customer.Frequency),

            formatNumber(customer.Monetary, 2),
        ];

        values.forEach((value) => {
            const cell = document.createElement("td");

            cell.textContent = value ?? "-";

            row.appendChild(cell);
        });

        const segmentCell = document.createElement("td");

        const tag = document.createElement("span");

        tag.className = "segment-tag";

        tag.textContent = customer.Segment || "-";

        segmentCell.appendChild(tag);

        row.appendChild(segmentCell);

        customerTable.appendChild(row);
    });
}

// ==================================================
// 15. EVENT PENCARIAN DAN FILTER
// ==================================================

searchInput.addEventListener("input", () => {
    renderCustomers(customerData);
});

segmentFilter.addEventListener("change", () => {
    renderCustomers(customerData);
});

// ==================================================
// 16. TABEL PROFIL CLUSTER
// ==================================================

function renderProfiles(data) {
    profileTable.innerHTML = "";

    if (!data || data.length === 0) {
        const row = document.createElement("tr");

        const cell = document.createElement("td");

        cell.colSpan = 12;

        cell.className = "empty-state";

        cell.textContent = "Tidak ada profil cluster.";

        row.appendChild(cell);

        profileTable.appendChild(row);

        return;
    }

    data.forEach((profile) => {
        const row = document.createElement("tr");

        const proporsiSparepart =
            profile.ProporsiBelanjaSparepart !== null &&
            profile.ProporsiBelanjaSparepart !== undefined &&
            profile.ProporsiBelanjaSparepart !== ""
                ? `${formatNumber(profile.ProporsiBelanjaSparepart, 2)}%`
                : "-";

        const values = [
            profile.Cluster ?? "-",
            profile.Segment ?? "-",
            formatNumber(profile.TotalPelanggan),
            formatNumber(profile.RataRataRecency, 2),
            formatNumber(profile.RataRataFrequency, 2),
            formatNumber(profile.RataRataMonetary, 2),
            formatNumber(profile.RataRataNilaiTransaksi, 2),
            formatNumber(profile.MedianNilaiTransaksi, 2),
            proporsiSparepart,
            formatNumber(profile.RataRataItemPerServis, 2),
            profile.Top3Kategori ?? "-",
            profile.Top5Sparepart ?? "-",
        ];

        values.forEach((value, idx) => {
            const cell = document.createElement("td");
            if (idx === values.length - 1) {
                cell.className = "wrap-cell";
            }
            cell.textContent = value ?? "-";
            row.appendChild(cell);
        });

        profileTable.appendChild(row);
    });
}

function renderSparepartPatterns(data) {
    if (!sparepartTable) {
        return;
    }

    sparepartTable.innerHTML = "";

    if (!data || data.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 9;
        cell.className = "empty-state";
        cell.textContent = "Belum ada data pola sparepart.";
        row.appendChild(cell);
        sparepartTable.appendChild(row);
        return;
    }

    data.forEach((item) => {
        const row = document.createElement("tr");

        const values = [
            item.Cluster ?? "-",
            item.Segment ?? "-",
            formatNumber(item.Peringkat),
            item.NoItem ?? "-",
            item.NamaItem ?? "-",
            item.Jenis ?? "-",
            formatNumber(item.FrekuensiTransaksi),
            formatNumber(item.TotalQty, 2),
            formatNumber(item.TotalPenjualan, 2),
        ];

        values.forEach((value) => {
            const cell = document.createElement("td");
            cell.textContent = value ?? "-";
            row.appendChild(cell);
        });

        sparepartTable.appendChild(row);
    });
}

// ==================================================
// 17. EXPORT CSV HASIL FILTER
// ==================================================

document.getElementById("exportFiltered").addEventListener("click", () => {
    const keyword = searchInput.value.trim().toLowerCase();

    const selectedSegment = segmentFilter.value;

    const filteredData = customerData.filter((customer) => {
        const id = String(customer.NoPelanggan ?? "").toLowerCase();

        const name = String(customer.NamaPelanggan ?? "").toLowerCase();

        const segment = String(customer.Segment ?? "");

        return (
            (id.includes(keyword) || name.includes(keyword)) &&
            (!selectedSegment || segment === selectedSegment)
        );
    });

    if (filteredData.length === 0) {
        showError("Tidak ada data untuk diekspor.");

        return;
    }

    downloadCSV(filteredData, "hasil_segmentasi_filter.csv");
});

// ==================================================
// 18. DOWNLOAD CSV
// ==================================================

function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = filename;

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1000);
}

function downloadCSV(data, filename) {
    if (!data || data.length === 0) {
        showError("Tidak ada data untuk diunduh.");

        return;
    }

    const headers = Object.keys(data[0]);

    function escapeCSV(value) {
        let text = String(value ?? "");

        // Formula injection protection untuk data teks
        if (typeof value === "string" && /^[\s]*[=+\-@]/.test(text)) {
            text = "'" + text;
        }

        return `"${text.replace(/"/g, '""')}"`;
    }

    const rows = [
        headers.map(escapeCSV).join(","),

        ...data.map((row) =>
            headers.map((header) => escapeCSV(row[header])).join(","),
        ),
    ];

    const csvContent = "\uFEFF" + rows.join("\r\n");

    const blob = new Blob(
        [csvContent],

        { type: "text/csv;charset=utf-8;" },
    );

    triggerBlobDownload(blob, filename);
}

// ==================================================
// 19. PESAN
// ==================================================

function showError(message) {
    errorMessage.textContent = message;

    errorMessage.classList.remove("hidden");

    successMessage.classList.add("hidden");
}

function showSuccess(message) {
    successMessage.textContent = message;

    successMessage.classList.remove("hidden");

    errorMessage.classList.add("hidden");
}

function hideMessages() {
    errorMessage.classList.add("hidden");

    successMessage.classList.add("hidden");
}
