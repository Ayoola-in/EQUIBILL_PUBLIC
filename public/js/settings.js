(async function () {
  "use strict";

  const Storage = window.EquiBillStorage.Storage;

  const STORAGE_KEYS = {
    EQUIPMENT: "equibill_equipment",
    NEXT_ID: "equibill_next_id",
    BIZ_NAME: "equibill_biz_name",
    BIZ_CONTACT: "equibill_biz_contact",
    BIZ_LOGO: "equibill_biz_logo",
    BIZ_CURRENCY: "equibill_biz_currency",
    TAX_RATE: "equibill_tax_rate",
    HISTORY: "equibill_history"
  };

  let bizName = "EquiBill";
  let bizContact = "";
  let bizLogo = "";
  let bizCurrency = "₦";
  let taxRate = 7.5;

  const bizNameInput = document.getElementById("bizNameInput");
  const bizCurrencySelect = document.getElementById("bizCurrencySelect");
  const bizContactInput = document.getElementById("bizContactInput");
  const taxRateInput = document.getElementById("taxRateInput");
  const saveSettingsBtn = document.getElementById("saveSettingsBtn");
  const resetFullAppBtn = document.getElementById("resetFullAppBtn");
  const logoutBtn = document.getElementById("logoutBtn");

  const exportCsvBtn = document.getElementById("exportCsvBtn");
  const exportJsonBtn = document.getElementById("exportJsonBtn");
  const importJsonBtn = document.getElementById("importJsonBtn");
  const importJsonFile = document.getElementById("importJsonFile");

  const darkModeToggle = document.getElementById("darkModeToggle");

  const logoFileInput = document.getElementById("logoFileInput");
  const logoDropzone = document.getElementById("logoDropzone");
  const logoPreviewWrapper = document.getElementById("logoPreviewWrapper");
  const logoPreviewImg = document.getElementById("logoPreviewImg");
  const removeLogoBtn = document.getElementById("removeLogoBtn");

  const appLogoImg = document.getElementById("appLogoImg");
  const appTitleText = document.getElementById("appTitleText");

  // Password Prompt Elements
  const passwordPromptModal = document.getElementById("passwordPromptModal");
  const closePasswordPromptBtn = document.getElementById("closePasswordPromptBtn");
  const cancelPasswordPromptBtn = document.getElementById("cancelPasswordPromptBtn");
  const confirmPasswordPromptBtn = document.getElementById("confirmPasswordPromptBtn");
  const promptPasswordInput = document.getElementById("promptPasswordInput");
  const passwordPromptTitle = document.getElementById("passwordPromptTitle");
  const passwordPromptMsg = document.getElementById("passwordPromptMsg");

  let passwordPromptResolver = null;

  const showPasswordPrompt = (title, message) => {
    return new Promise((resolve) => {
      passwordPromptTitle.textContent = title;
      passwordPromptMsg.textContent = message;
      promptPasswordInput.value = "";
      passwordPromptModal.classList.add("show");
      promptPasswordInput.focus();
      
      passwordPromptResolver = resolve;
    });
  };

  const closePasswordPrompt = (success) => {
    passwordPromptModal.classList.remove("show");
    if (passwordPromptResolver) {
      passwordPromptResolver(success);
      passwordPromptResolver = null;
    }
  };

  const verifyPassword = async () => {
    const session = window.EquiBillAuth.getSession();
    if (!session) return false;
    try {
      await window.EquiBillAuth.loginUser(session, promptPasswordInput.value);
      return true;
    } catch (e) {
      return false;
    }
  };

  const loadState = async () => {
    bizName = await Storage.get(STORAGE_KEYS.BIZ_NAME) || "EquiBill";
    bizContact = await Storage.get(STORAGE_KEYS.BIZ_CONTACT) || "Professional Billing & Receipt Generator";
    bizLogo = await Storage.get(STORAGE_KEYS.BIZ_LOGO) || "";
    bizCurrency = await Storage.get(STORAGE_KEYS.BIZ_CURRENCY) || "₦";
    
    const savedTaxRate = await Storage.get(STORAGE_KEYS.TAX_RATE);
    if (savedTaxRate !== undefined && savedTaxRate !== null) {
      taxRate = parseFloat(savedTaxRate);
    }

    bizNameInput.value = bizName;
    bizContactInput.value = bizContact;
    bizCurrencySelect.value = bizCurrency;
    taxRateInput.value = taxRate;

    appTitleText.textContent = bizName;
    if (bizLogo) {
      appLogoImg.src = bizLogo;
      logoPreviewImg.src = bizLogo;
      logoPreviewWrapper.style.display = "flex";
    } else {
      appLogoImg.src = "icons/APP_ICON.png";
      logoPreviewImg.src = "icons/APP_ICON.png";
      logoPreviewWrapper.style.display = "flex";
    }

    if (localStorage.getItem('equibill_theme') === 'dark') {
      darkModeToggle.checked = true;
    }
  };

  const handleLogoFile = (file) => {
    if (!file || !file.type.match("image.*")) { alert("Please select a valid image file."); return; }
    const reader = new FileReader();
    reader.onload = function (e) {
      const img = new Image();
      img.onload = function () {
        const canvas = document.createElement("canvas");
        const maxDim = 250;
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          if (width > height) { height = Math.round((height * maxDim) / width); width = maxDim; }
          else { width = Math.round((width * maxDim) / height); height = maxDim; }
        }
        canvas.width = width; canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        bizLogo = canvas.toDataURL("image/png");
        logoPreviewImg.src = bizLogo;
        logoPreviewWrapper.style.display = "flex";
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  };

  const saveBusinessSettings = async () => {
    bizName = bizNameInput.value.trim() || "EquiBill";
    bizContact = bizContactInput.value.trim() || "Professional Billing & Receipt Generator";
    bizCurrency = bizCurrencySelect.value;
    taxRate = parseFloat(taxRateInput.value);
    if (isNaN(taxRate) || taxRate < 0) taxRate = 0;

    if (bizLogo && bizLogo.startsWith('data:') && navigator.onLine) {
      try {
        const res = await fetch(bizLogo);
        const blob = await res.blob();
        const formData = new FormData();
        formData.append('logo', blob, 'logo.png');
        const token = window.EquiBillAuth.getSession();
        const uploadRes = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` },
          body: formData
        });
        if (uploadRes.ok) {
          const data = await uploadRes.json();
          bizLogo = data.url;
        }
      } catch(e) { console.error('Upload failed', e); }
    }

    await Storage.set(STORAGE_KEYS.BIZ_NAME, bizName);
    await Storage.set(STORAGE_KEYS.BIZ_CONTACT, bizContact);
    await Storage.set(STORAGE_KEYS.BIZ_CURRENCY, bizCurrency);
    await Storage.set(STORAGE_KEYS.TAX_RATE, taxRate.toString());
    
    if (bizLogo) {
      await Storage.set(STORAGE_KEYS.BIZ_LOGO, bizLogo);
    } else {
      await Storage.remove(STORAGE_KEYS.BIZ_LOGO);
    }

    if (window.EquiBillStorage.queueMutation) {
      await window.EquiBillStorage.queueMutation('UPDATE', 'settings', {
        biz_name: bizName,
        biz_contact: bizContact,
        biz_currency: bizCurrency,
        tax_rate: taxRate,
        biz_logo: bizLogo
      });
    }

    appTitleText.textContent = bizName;
    if (bizLogo) {
      appLogoImg.src = bizLogo;
    } else {
      appLogoImg.src = "icons/APP_ICON.png";
    }

    alert("Settings saved successfully!");
  };

  const resetFullApplication = async () => {
    if (confirm("WARNING: This will delete ALL inventory, history, and settings! Are you sure?")) {
      const authorized = await showPasswordPrompt("Reset Application", "Enter your password to confirm data reset.");
      if (!authorized) return;
      await Storage.clear();
      alert("Application data reset. The page will now reload.");
      window.location.reload();
    }
  };

  const exportToCSV = async () => {
    const history = await Storage.get(STORAGE_KEYS.HISTORY) || [];
    if (history.length === 0) {
      alert("No history available to export.");
      return;
    }
    
    let csvContent = "Date,Invoice ID,Client Name,Total,Amount Paid,Balance Due\n";
    history.forEach(row => {
      // Escape commas in strings
      const client = `"${(row.clientName || '').replace(/"/g, '""')}"`;
      csvContent += `${row.dateStr},${row.id},${client},${row.finalTotal},${row.amountPaid},${row.balanceDue}\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `EquiBill_Ledger_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportToJson = async () => {
    const backupData = {};
    for (const key of Object.values(STORAGE_KEYS)) {
      backupData[key] = await Storage.get(key);
    }
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `EquiBill_Backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const importFromJson = async (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = JSON.parse(e.target.result);
        let restoredCount = 0;
        for (const [key, value] of Object.entries(data)) {
          if (value !== undefined && value !== null) {
            await Storage.set(key, value);
            restoredCount++;
          }
        }
        alert(`Backup restored successfully! (${restoredCount} keys updated). The app will now reload.`);
        window.location.reload();
      } catch (err) {
        alert("Failed to parse backup file. Please ensure it is a valid EquiBill JSON backup.");
        console.error(err);
      }
    };
    reader.readAsText(file);
  };

  const attachEvents = () => {
    logoDropzone.addEventListener("click", (e) => {
      if (e.target.closest("#removeLogoBtn")) return;
      logoFileInput.click();
    });
    logoFileInput.addEventListener("change", (e) => handleLogoFile(e.target.files[0]));
    logoDropzone.addEventListener("dragover", (e) => { e.preventDefault(); logoDropzone.classList.add("dragover"); });
    logoDropzone.addEventListener("dragleave", () => logoDropzone.classList.remove("dragover"));
    logoDropzone.addEventListener("drop", (e) => {
      e.preventDefault(); logoDropzone.classList.remove("dragover"); handleLogoFile(e.dataTransfer.files[0]);
    });

    removeLogoBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      bizLogo = "";
      logoPreviewImg.src = "icons/APP_ICON.png";
      logoFileInput.value = "";
      logoPreviewWrapper.style.display = "none";
    });

    saveSettingsBtn.addEventListener("click", async (e) => { e.preventDefault(); await saveBusinessSettings(); });
    resetFullAppBtn.addEventListener("click", resetFullApplication);
    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => {
        if (confirm("Are you sure you want to log out?")) {
          window.EquiBillAuth.logoutUser();
        }
      });
    }

    // Password Prompt Events
    closePasswordPromptBtn.addEventListener("click", () => closePasswordPrompt(false));
    cancelPasswordPromptBtn.addEventListener("click", () => closePasswordPrompt(false));
    confirmPasswordPromptBtn.addEventListener("click", async () => {
      confirmPasswordPromptBtn.disabled = true;
      confirmPasswordPromptBtn.textContent = "Verifying...";
      const isValid = await verifyPassword();
      confirmPasswordPromptBtn.disabled = false;
      confirmPasswordPromptBtn.textContent = "Verify";
      
      if (isValid) {
        closePasswordPrompt(true);
      } else {
        alert("Incorrect password.");
      }
    });
    
    if (darkModeToggle) {
      darkModeToggle.addEventListener("change", (e) => {
        if (e.target.checked) {
          localStorage.setItem('equibill_theme', 'dark');
          document.body.classList.add('dark-mode');
        } else {
          localStorage.setItem('equibill_theme', 'light');
          document.body.classList.remove('dark-mode');
        }
      });
    }

    if (exportCsvBtn) exportCsvBtn.addEventListener("click", exportToCSV);
    if (exportJsonBtn) exportJsonBtn.addEventListener("click", exportToJson);
    if (importJsonBtn) {
      importJsonBtn.addEventListener("click", () => importJsonFile.click());
    }
    if (importJsonFile) {
      importJsonFile.addEventListener("change", async (e) => {
        if (e.target.files.length > 0) {
          if (confirm("Are you sure you want to restore this backup? This will overwrite your existing data.")) {
            const authorized = await showPasswordPrompt("Restore Backup", "Enter your password to authorize backup restoration.");
            if (authorized) {
              importFromJson(e.target.files[0]);
            } else {
              e.target.value = '';
            }
          } else {
            e.target.value = ''; // clear input
          }
        }
      });
    }
  };

  await loadState();
  attachEvents();

})();
