console.log("================================");
console.log("SCRIPT.JS BERHASIL DIMUAT!");
console.log("================================");

alert("JavaScript berhasil dimuat!");
const API_URL = "http://127.0.0.1:8000";

// ==================================================
// 1. ELEMENT HTML
// ==================================================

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

const distributionList = document.getElementById("distributionList");

const tableCount = document.getElementById("tableCount");

// ==================================================
// 2. VARIABEL DATA
// ==================================================

let selectedFile = null;

let customerData = [];
let profileData = [];

// ==================================================
// 3. CEK KONEKSI API
// ==================================================

async function checkAPI() {
    const statusDot = document.getElementById("statusDot");
    const statusText = document.getElementById("statusText");

    try {
        const response = await fetch(`${API_URL}/`);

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

// ==================================================
// 4. MEMILIH FILE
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
// 5. DRAG AND DROP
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
// 6. UPLOAD DATABASE KE FASTAPI
// ==================================================

uploadButton.addEventListener("click", uploadDatabase);

async function uploadDatabase() {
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

        const response = await fetch(`${API_URL}/segmentasi/`, {
            method: "POST",
            body: formData,
        });

        // ------------------------------------------
        // Baca respons backend
        // ------------------------------------------

        const responseText = await response.text();

        let result;

        try {
            result = JSON.parse(responseText);
        } catch {
            throw new Error(
                "Backend mengembalikan respons yang bukan JSON. Periksa terminal FastAPI.",
            );
        }

        console.log("=================================");
        console.log("STATUS HTTP:", response.status);
        console.log("HASIL RESPONSE API:", result);
        console.log("=================================");

        // ------------------------------------------
        // Periksa status HTTP
        // ------------------------------------------

        if (!response.ok) {
            const detail = result.detail;

            const errorText = Array.isArray(detail)
                ? detail
                      .map((item) => item.msg || JSON.stringify(item))
                      .join("; ")
                : detail || result.message || "Gagal memproses database.";

            throw new Error(errorText);
        }

        // ------------------------------------------
        // Validasi respons
        // ------------------------------------------

        if (!result || typeof result !== "object") {
            throw new Error("Respons backend tidak valid.");
        }

        if (!Array.isArray(result.data)) {
            throw new Error(
                "Respons backend tidak memiliki properti data berbentuk array.",
            );
        }

        if (!Array.isArray(result.profil)) {
            throw new Error(
                "Respons backend tidak memiliki properti profil berbentuk array.",
            );
        }

        if (!result.distribusi_segmentasi) {
            throw new Error("Data distribusi segmentasi tidak ditemukan.");
        }

        // ------------------------------------------
        // Simpan hasil terbaru
        // ------------------------------------------

        customerData = result.data;

        profileData = result.profil;

        console.log("TOTAL PELANGGAN:", result.total_pelanggan);
        console.log("DATA PELANGGAN:", customerData);
        console.log("PROFIL CLUSTER:", profileData);
        console.log("DISTRIBUSI:", result.distribusi_segmentasi);

        // ------------------------------------------
        // Tampilkan hasil
        // ------------------------------------------

        progressText.textContent = "Menampilkan hasil segmentasi...";

        renderSummary(result);

        renderDistribution(result.distribusi_segmentasi);

        setupSegmentFilter(customerData);

        searchInput.value = "";

        segmentFilter.value = "";

        renderCustomers(customerData);

        renderProfiles(profileData);

        // ------------------------------------------
        // Atur link download
        // ------------------------------------------

        if (result.hasil_segmentasi) {
            document.getElementById("downloadResult").href = new URL(
                result.hasil_segmentasi,
                API_URL,
            ).href;
        }

        if (result.profil_cluster) {
            document.getElementById("downloadProfile").href = new URL(
                result.profil_cluster,
                API_URL,
            ).href;
        }

        // ------------------------------------------
        // Tampilkan hasil
        // ------------------------------------------

        resultSection.classList.remove("hidden");

        showSuccess(result.message || "Segmentasi berhasil dilakukan.");

        progressText.textContent = "Proses selesai.";

        console.log("Segmentasi berhasil ditampilkan.");
    } catch (error) {
        console.error("SEGMENTASI ERROR:", error);

        showError(error.message || "Terjadi kesalahan saat memproses data.");
    } finally {
        progressArea.classList.add("hidden");

        uploadButton.disabled = false;

        chooseButton.disabled = false;
    }
}

// ==================================================
// 7. RINGKASAN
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
// 8. DISTRIBUSI SEGMENTASI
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
// 9. FILTER SEGMENTASI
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
// 10. FORMAT ANGKA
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
// 11. TABEL PELANGGAN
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
// 12. EVENT PENCARIAN DAN FILTER
// ==================================================

searchInput.addEventListener("input", () => {
    renderCustomers(customerData);
});

segmentFilter.addEventListener("change", () => {
    renderCustomers(customerData);
});

// ==================================================
// 13. TABEL PROFIL CLUSTER
// ==================================================

function renderProfiles(data) {
    profileTable.innerHTML = "";

    if (!data || data.length === 0) {
        const row = document.createElement("tr");

        const cell = document.createElement("td");

        cell.colSpan = 6;

        cell.className = "empty-state";

        cell.textContent = "Tidak ada profil cluster.";

        row.appendChild(cell);

        profileTable.appendChild(row);

        return;
    }

    data.forEach((profile) => {
        const row = document.createElement("tr");

        const values = [
            profile.Cluster ?? "-",

            profile.Segment ?? "-",

            formatNumber(profile.TotalPelanggan),

            formatNumber(profile.RataRataRecency, 2),

            formatNumber(profile.RataRataFrequency, 2),

            formatNumber(profile.RataRataMonetary, 2),
        ];

        values.forEach((value) => {
            const cell = document.createElement("td");

            cell.textContent = value ?? "-";

            row.appendChild(cell);
        });

        profileTable.appendChild(row);
    });
}

// ==================================================
// 14. EXPORT CSV HASIL FILTER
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
// 15. DOWNLOAD CSV
// ==================================================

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

// ==================================================
// 16. PESAN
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
