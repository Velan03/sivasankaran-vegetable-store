const STORAGE_USERS = "vegmart_users";
const STORAGE_VEGETABLES = "vegmart_vegetables";
const STORAGE_SESSION = "vegmart_session";

// Default vegetables (with image placeholders as dataURL simple emoji fallback but we store base64 for demo)
function getDefaultVegetables() {
  return [
    {
      id: "v1",
      name: "Tomato",
      rate: 48,
      unit: "kg",
      image: "https://cdn-icons-png.flaticon.com/512/2917/2917995.png",
    },
    {
      id: "v2",
      name: "Onion",
      rate: 35,
      unit: "kg",
      image: "https://cdn-icons-png.flaticon.com/512/2933/2933248.png",
    },
    {
      id: "v3",
      name: "Potato",
      rate: 28,
      unit: "kg",
      image: "https://cdn-icons-png.flaticon.com/512/2503/2503106.png",
    },
    {
      id: "v4",
      name: "Carrot",
      rate: 52,
      unit: "kg",
      image: "https://cdn-icons-png.flaticon.com/512/1465/1465990.png",
    },
    {
      id: "v5",
      name: "Capsicum",
      rate: 65,
      unit: "kg",
      image: "https://cdn-icons-png.flaticon.com/512/3143/3143495.png",
    },
    {
      id: "v6",
      name: "Spinach",
      rate: 18,
      unit: "bundle",
      image: "https://cdn-icons-png.flaticon.com/512/1046/1046833.png",
    },
  ];
}

// Initialize users: default admin & normal user
function initUsers() {
  if (!localStorage.getItem(STORAGE_USERS)) {
    const defaultUsers = [
      { username: "admin", password: "admin123", role: "admin" },
      { username: "user", password: "user123", role: "user" },
    ];
    localStorage.setItem(STORAGE_USERS, JSON.stringify(defaultUsers));
  }
}

// Load vegetables from localStorage or default
function loadVegetables() {
  const stored = localStorage.getItem(STORAGE_VEGETABLES);
  if (stored) {
    return JSON.parse(stored);
  } else {
    const def = getDefaultVegetables();
    localStorage.setItem(STORAGE_VEGETABLES, JSON.stringify(def));
    return def;
  }
}

let vegetables = loadVegetables();
let currentUser = null; // { username, role }

// Helper: save vegetables to localStorage
function saveVegetables() {
  localStorage.setItem(STORAGE_VEGETABLES, JSON.stringify(vegetables));
}

// Helper: render table with permissions
function renderTable() {
  const tbody = document.getElementById("tableBody");
  if (!tbody) return;
  const searchTerm =
    document.getElementById("searchInput")?.value.toLowerCase() || "";
  const filtered = vegetables.filter((v) =>
    v.name.toLowerCase().includes(searchTerm),
  );
  const isAdmin = currentUser && currentUser.role === "admin";

  tbody.innerHTML = "";
  filtered.forEach((veg) => {
    const row = tbody.insertRow();
    // Image cell
    const imgCell = row.insertCell(0);
    imgCell.innerHTML = `<img src="${veg.image}" class="veg-img" onerror="this.src='https://cdn-icons-png.flaticon.com/512/1998/1998592.png'">`;
    // Name cell
    const nameCell = row.insertCell(1);
    nameCell.innerHTML = `<strong>${escapeHtml(veg.name)}</strong>`;
    // Rate cell
    const rateCell = row.insertCell(2);
    if (isAdmin) {
      // Editable rate with inline update
      rateCell.innerHTML = `<input type="number" step="0.5" value="${veg.rate}" class="edit-input" data-id="${veg.id}" id="rate-${veg.id}"> 
                                       <button class="icon-btn update-rate-btn" data-id="${veg.id}" style="color:#2e7d32;"><i class="fas fa-check-circle"></i></button>`;
    } else {
      rateCell.innerHTML = `<span class="rate-badge">₹ ${veg.rate.toFixed(2)}</span>`;
    }
    // Unit cell
    const unitCell = row.insertCell(3);
    if (isAdmin) {
      unitCell.innerHTML = `<input type="text" value="${veg.unit}" class="edit-input" data-id="${veg.id}" id="unit-${veg.id}" style="width:80px;">`;
    } else {
      unitCell.innerHTML = veg.unit;
    }
    // Actions cell (image upload & delete)
    const actionCell = row.insertCell(4);
    if (isAdmin) {
      actionCell.className = "admin-actions";
      // Image upload for admin
      actionCell.innerHTML = `
                    <label style="cursor:pointer; background:#e0e0e0; padding:5px 8px; border-radius:20px;"><i class="fas fa-camera"></i> Img
                        <input type="file" accept="image/*" class="img-upload-single" data-id="${veg.id}" style="display:none;">
                    </label>
                    <button class="icon-btn delete-veg-btn" data-id="${veg.id}" style="color:#c62828;"><i class="fas fa-trash-alt"></i></button>
                `;
      // attach file change listener later after render
    } else {
      actionCell.innerHTML = `<span class="status-msg" style="background:#e0e0e0;">View only</span>`;
    }
  });

  // Attach event listeners for admin actions (rate update, unit update, delete, image upload)
  if (isAdmin) {
    // Update rate buttons
    document.querySelectorAll(".update-rate-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const id = btn.getAttribute("data-id");
        const rateInput = document.getElementById(`rate-${id}`);
        const newRate = parseFloat(rateInput.value);
        if (!isNaN(newRate) && newRate >= 0) {
          const veg = vegetables.find((v) => v.id === id);
          if (veg) {
            veg.rate = newRate;
            saveVegetables();
            renderTable();
            showStatus(`Rate updated to ₹${newRate}`);
          }
        } else {
          alert("Invalid rate");
        }
      });
    });
    // Unit update (blur or we can use check, we use on change of input? easier: listen to change on unit inputs)
    document.querySelectorAll('[id^="unit-"]').forEach((inp) => {
      inp.addEventListener("change", (e) => {
        const id = inp.getAttribute("data-id");
        const newUnit = inp.value.trim();
        if (newUnit) {
          const veg = vegetables.find((v) => v.id === id);
          if (veg) {
            veg.unit = newUnit;
            saveVegetables();
            showStatus(`Unit updated`);
          }
        }
      });
    });
    // Delete buttons
    document.querySelectorAll(".delete-veg-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const id = btn.getAttribute("data-id");
        if (confirm("Delete this vegetable?")) {
          vegetables = vegetables.filter((v) => v.id !== id);
          saveVegetables();
          renderTable();
          showStatus("Vegetable removed.");
        }
      });
    });
    // Single image upload for each row
    document.querySelectorAll(".img-upload-single").forEach((input) => {
      input.addEventListener("change", (e) => {
        const vegId = input.getAttribute("data-id");
        const file = e.target.files[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = function (ev) {
            const veg = vegetables.find((v) => v.id === vegId);
            if (veg) {
              veg.image = ev.target.result;
              saveVegetables();
              renderTable();
              showStatus("Image updated!");
            }
          };
          reader.readAsDataURL(file);
        }
      });
    });
  }
  updateStatusMsgCount(filtered.length);
}

function escapeHtml(str) {
  return String(str).replace(/[&<>]/g, function (m) {
    if (m === "&") return "&amp;";
    if (m === "<") return "&lt;";
    if (m === ">") return "&gt;";
    return m;
  });
}

function showStatus(msg) {
  const statusDiv = document.getElementById("liveStatusMsg");
  if (statusDiv) {
    statusDiv.innerHTML = `<i class="fas fa-bell"></i> ${msg}`;
    setTimeout(() => {
      updateStatusMsgCount(vegetables.length);
    }, 2000);
  }
}
function updateStatusMsgCount(filteredCount = null) {
  const total = vegetables.length;
  const statusDiv = document.getElementById("liveStatusMsg");
  if (statusDiv)
    statusDiv.innerHTML = `<i class="fas fa-chart-line"></i> ${total} vegetables listed | ${currentUser?.role === "admin" ? "Admin mode (full control)" : "Viewer mode (read-only)"}`;
}

// EXPORT to Excel (including image URLs as text column)
function exportToExcel() {
  const sheetData = [
    ["Vegetable Name", "Rate (₹ per kg)", "Unit", "Image URL"],
  ];
  vegetables.forEach((v) => {
    sheetData.push([v.name, v.rate, v.unit, v.image]);
  });
  const ws = XLSX.utils.aoa_to_sheet(sheetData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "VegMarket");
  XLSX.writeFile(wb, `vegmarket_${new Date().toISOString().slice(0, 19)}.xlsx`);
  showStatus("Exported to Excel (image URLs included)");
}

// IMPORT Excel (with image url or we keep previous images, also admin can update)
function importExcel(file) {
  if (!currentUser || currentUser.role !== "admin") {
    alert("Only admin can import data.");
    return;
  }
  const reader = new FileReader();
  reader.onload = function (e) {
    const data = new Uint8Array(e.target.result);
    const workbook = XLSX.read(data, { type: "array" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
    if (!rows || rows.length < 2) {
      alert("File empty");
      return;
    }
    const header = rows[0];
    let nameIdx = header.findIndex(
      (c) =>
        String(c).toLowerCase().includes("vegetable") ||
        String(c).toLowerCase().includes("name"),
    );
    let rateIdx = header.findIndex((c) =>
      String(c).toLowerCase().includes("rate"),
    );
    let unitIdx = header.findIndex((c) =>
      String(c).toLowerCase().includes("unit"),
    );
    let imgIdx = header.findIndex(
      (c) =>
        String(c).toLowerCase().includes("image") ||
        String(c).toLowerCase().includes("url"),
    );
    if (nameIdx === -1) nameIdx = 0;
    if (rateIdx === -1) rateIdx = 1;
    if (unitIdx === -1) unitIdx = 2;
    const newVegs = [];
    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      if (!row || row.length === 0) continue;
      let name = row[nameIdx] ? String(row[nameIdx]).trim() : "";
      let rate = parseFloat(row[rateIdx]);
      let unit = row[unitIdx] ? String(row[unitIdx]).trim() : "kg";
      let imgUrl =
        imgIdx !== -1 && row[imgIdx]
          ? String(row[imgIdx]).trim()
          : "https://cdn-icons-png.flaticon.com/512/1998/1998592.png";
      if (name && !isNaN(rate)) {
        newVegs.push({
          id: Date.now() + "-" + i,
          name: name,
          rate: rate,
          unit: unit,
          image: imgUrl,
        });
      }
    }
    if (newVegs.length) {
      vegetables = newVegs;
      saveVegetables();
      renderTable();
      showStatus(`Imported ${newVegs.length} vegetables from Excel.`);
    } else {
      alert("No valid data found.");
    }
  };
  reader.readAsArrayBuffer(file);
}

// Reset data (admin only)
function resetData() {
  if (currentUser?.role !== "admin") {
    alert("Admin only");
    return;
  }
  vegetables = getDefaultVegetables();
  saveVegetables();
  renderTable();
  showStatus("Reset to default catalog.");
}

// Add new vegetable (admin)
function addVegetable() {
  if (currentUser?.role !== "admin") {
    alert("Access denied");
    return;
  }
  const name = document.getElementById("newVegName").value.trim();
  const rate = parseFloat(document.getElementById("newVegRate").value);
  const unit = document.getElementById("newVegUnit").value.trim() || "kg";
  const imgFile = document.getElementById("newVegImage").files[0];
  if (!name || isNaN(rate)) {
    alert("Enter valid name and rate");
    return;
  }
  const handleAdd = (imageSrc) => {
    const newId = "v" + Date.now();
    vegetables.push({ id: newId, name, rate, unit, image: imageSrc });
    saveVegetables();
    renderTable();
    document.getElementById("newVegName").value = "";
    document.getElementById("newVegRate").value = "";
    document.getElementById("newVegUnit").value = "kg";
    document.getElementById("newVegImage").value = "";
    showStatus(`Added ${name}`);
  };
  if (imgFile) {
    const reader = new FileReader();
    reader.onload = (e) => handleAdd(e.target.result);
    reader.readAsDataURL(imgFile);
  } else {
    handleAdd("https://cdn-icons-png.flaticon.com/512/1998/1998592.png");
  }
}

// AUTH LOGIC
function checkSession() {
  const session = sessionStorage.getItem(STORAGE_SESSION);
  if (session) {
    currentUser = JSON.parse(session);
    if (currentUser) {
      document.getElementById("authModal").style.display = "none";
      document.getElementById("appContainer").style.display = "block";
      updateUIByRole();
      renderTable();
      return true;
    }
  }
  return false;
}

function updateUIByRole() {
  const isAdmin = currentUser?.role === "admin";
  document.getElementById("adminAddSection").style.display = isAdmin
    ? "flex"
    : "none";
  document.getElementById("importLabel").style.display = isAdmin
    ? "inline-flex"
    : "none";
  document.getElementById("resetDataBtn").style.display = isAdmin
    ? "inline-flex"
    : "none";
  document.getElementById("adminActionHeader").style.display = isAdmin
    ? "table-cell"
    : "none";
  document.getElementById("userNameDisplay").innerText = currentUser?.username;
  document.getElementById("roleDisplay").innerText =
    currentUser?.role === "admin" ? "Admin" : "User";
}

function login(username, password) {
  const users = JSON.parse(localStorage.getItem(STORAGE_USERS));
  const user = users.find(
    (u) => u.username === username && u.password === password,
  );
  if (user) {
    currentUser = { username: user.username, role: user.role };
    sessionStorage.setItem(STORAGE_SESSION, JSON.stringify(currentUser));
    document.getElementById("authModal").style.display = "none";
    document.getElementById("appContainer").style.display = "block";
    updateUIByRole();
    renderTable();
    return true;
  } else {
    document.getElementById("authError").innerText = "Invalid credentials";
    return false;
  }
}

function signup(username, password, role) {
  const users = JSON.parse(localStorage.getItem(STORAGE_USERS));
  if (users.find((u) => u.username === username)) {
    document.getElementById("authError").innerText = "Username exists";
    return false;
  }
  users.push({ username, password, role });
  localStorage.setItem(STORAGE_USERS, JSON.stringify(users));
  document.getElementById("authError").innerText =
    "Account created! Please sign in.";
  toggleForms("login");
  return true;
}

function logout() {
  sessionStorage.removeItem(STORAGE_SESSION);
  currentUser = null;
  document.getElementById("appContainer").style.display = "none";
  document.getElementById("authModal").style.display = "flex";
  document.getElementById("loginUsername").value = "";
  document.getElementById("loginPassword").value = "";
  document.getElementById("authError").innerText = "";
  toggleForms("login");
}

function toggleForms(formType) {
  const loginDiv = document.getElementById("authForm");
  const signupDiv = document.getElementById("signupForm");
  if (formType === "signup") {
    loginDiv.style.display = "none";
    signupDiv.style.display = "block";
  } else {
    loginDiv.style.display = "block";
    signupDiv.style.display = "none";
  }
  document.getElementById("authError").innerText = "";
}

// Event Binding
window.onload = () => {
  initUsers();
  if (!checkSession()) {
    document.getElementById("authModal").style.display = "flex";
    document.getElementById("appContainer").style.display = "none";
  }
  // Auth buttons
  document.getElementById("loginBtn").onclick = () =>
    login(
      document.getElementById("loginUsername").value,
      document.getElementById("loginPassword").value,
    );
  document.getElementById("signupBtn").onclick = () =>
    signup(
      document.getElementById("signupUsername").value,
      document.getElementById("signupPassword").value,
      document.getElementById("signupRole").value,
    );
  document.getElementById("showSignup").onclick = () => toggleForms("signup");
  document.getElementById("showLogin").onclick = () => toggleForms("login");
  document.getElementById("logoutMainBtn").onclick = () => logout();
  // App buttons
  document.getElementById("exportExcelBtn").onclick = () => exportToExcel();
  document.getElementById("resetDataBtn").onclick = () => resetData();
  document.getElementById("addVegBtn").onclick = () => addVegetable();
  document.getElementById("excelImportFile").onchange = (e) => {
    if (e.target.files.length) importExcel(e.target.files[0]);
    e.target.value = "";
  };
  document
    .getElementById("searchInput")
    .addEventListener("input", () => renderTable());
  // re-render search on any update
};
