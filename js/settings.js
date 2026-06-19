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
    TAX_RATE: "equibill_tax_rate"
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

  const logoFileInput = document.getElementById("logoFileInput");
  const logoDropzone = document.getElementById("logoDropzone");
  const logoPreviewWrapper = document.getElementById("logoPreviewWrapper");
  const logoPreviewImg = document.getElementById("logoPreviewImg");
  const removeLogoBtn = document.getElementById("removeLogoBtn");

  const appLogoImg = document.getElementById("appLogoImg");
  const appTitleText = document.getElementById("appTitleText");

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

    await Storage.set(STORAGE_KEYS.BIZ_NAME, bizName);
    await Storage.set(STORAGE_KEYS.BIZ_CONTACT, bizContact);
    await Storage.set(STORAGE_KEYS.BIZ_CURRENCY, bizCurrency);
    await Storage.set(STORAGE_KEYS.TAX_RATE, taxRate.toString());
    
    if (bizLogo) {
      await Storage.set(STORAGE_KEYS.BIZ_LOGO, bizLogo);
    } else {
      await Storage.remove(STORAGE_KEYS.BIZ_LOGO);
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
      await Storage.clear();
      alert("Application data reset. The page will now reload.");
      window.location.reload();
    }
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
  };

  await loadState();
  attachEvents();

})();
