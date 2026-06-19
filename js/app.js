(async function () {
  "use strict";

  // Migrate storage if needed
  await window.EquiBillStorage.migrateFromLocalStorage();
  const Storage = window.EquiBillStorage.Storage;
  const Render = window.EquiBillRender;

  const STORAGE_KEYS = {
    EQUIPMENT: "equibill_equipment",
    NEXT_ID: "equibill_next_id",
    BIZ_NAME: "equibill_biz_name",
    BIZ_CONTACT: "equibill_biz_contact",
    BIZ_LOGO: "equibill_biz_logo",
    BIZ_CURRENCY: "equibill_biz_currency"
  };

  // State
  let equipmentStore = [];
  let bizName = "EquiBill";
  let bizLogo = "";
  let bizCurrency = "₦";
  let nextEquipmentId = 1;

  // DOM Elements
  const inventoryContainer = document.getElementById("inventoryContainer");
  const itemNameInput = document.getElementById("itemName");
  const itemPriceInput = document.getElementById("itemPrice");
  const addItemBtn = document.getElementById("addItemBtn");
  const itemCountBadge = document.getElementById("itemCountBadge");
  const dropdownToggle = document.getElementById("inventoryDropdownToggle");
  const collapseContainer = document.getElementById("inventoryCollapseContainer");
  const dropdownIcon = document.getElementById("dropdownIcon");
  const appLogoImg = document.getElementById("appLogoImg");
  const appTitleText = document.getElementById("appTitleText");

  // Load Initial State
  const loadState = async () => {
    equipmentStore = await Storage.get(STORAGE_KEYS.EQUIPMENT) || [];
    
    const savedNextId = await Storage.get(STORAGE_KEYS.NEXT_ID);
    if (savedNextId) nextEquipmentId = parseInt(savedNextId, 10);
    else if (equipmentStore.length > 0) nextEquipmentId = Math.max(...equipmentStore.map(i => i.id)) + 1;

    bizName = await Storage.get(STORAGE_KEYS.BIZ_NAME) || "EquiBill";
    bizLogo = await Storage.get(STORAGE_KEYS.BIZ_LOGO) || "";
    bizCurrency = await Storage.get(STORAGE_KEYS.BIZ_CURRENCY) || "₦";

    appTitleText.textContent = bizName;
    if (bizLogo) {
      appLogoImg.src = bizLogo;
    } else {
      appLogoImg.src = "icons/APP_ICON.png";
    }

    document.querySelectorAll(".curr-symbol-label").forEach(el => {
      el.textContent = bizCurrency;
    });

    Render.inventoryAndSelect(equipmentStore, bizCurrency, inventoryContainer, itemCountBadge, null);
  };

  const roundToTwo = (num) => Math.round((num + Number.EPSILON) * 100) / 100;

  const saveEquipmentToStorage = async () => {
    await Storage.set(STORAGE_KEYS.EQUIPMENT, equipmentStore);
    await Storage.set(STORAGE_KEYS.NEXT_ID, nextEquipmentId.toString());
  };

  const addEquipment = async (name, price) => {
    if (!name.trim()) { alert("Enter item name"); return false; }
    if (isNaN(price) || price === "" || price < 0) { alert("Valid non-negative price"); return false; }
    
    equipmentStore.push({
      id: nextEquipmentId++,
      name: name.trim(),
      price: roundToTwo(parseFloat(price)),
    });
    
    await saveEquipmentToStorage();
    Render.inventoryAndSelect(equipmentStore, bizCurrency, inventoryContainer, itemCountBadge, null);
    return true;
  };

  const deleteEquipment = async (itemId) => {
    equipmentStore = equipmentStore.filter((i) => i.id !== itemId);
    await saveEquipmentToStorage();
    Render.inventoryAndSelect(equipmentStore, bizCurrency, inventoryContainer, itemCountBadge, null);
  };

  const editEquipment = async (itemId, newName, newPrice) => {
    const item = equipmentStore.find((i) => i.id === itemId);
    if (!item) return;
    if (newName?.trim()) item.name = newName.trim();
    if (!isNaN(newPrice) && newPrice >= 0) item.price = roundToTwo(parseFloat(newPrice));
    
    await saveEquipmentToStorage();
    Render.inventoryAndSelect(equipmentStore, bizCurrency, inventoryContainer, itemCountBadge, null);
  };

  const toggleInventoryDropdown = (forceExpand) => {
    const isCollapsed = collapseContainer.classList.contains("collapsed");
    if (forceExpand === true && isCollapsed) {
      collapseContainer.classList.remove("collapsed");
      dropdownIcon.innerText = "▼";
    } else if (forceExpand === false && !isCollapsed) {
      collapseContainer.classList.add("collapsed");
      dropdownIcon.innerText = "▶";
    } else {
      collapseContainer.classList.toggle("collapsed");
      dropdownIcon.innerText = collapseContainer.classList.contains("collapsed") ? "▶" : "▼";
    }
  };

  const attachEvents = () => {
    addItemBtn.addEventListener("click", async (e) => {
      e.preventDefault();
      if (await addEquipment(itemNameInput.value, itemPriceInput.value)) {
        itemNameInput.value = "";
        itemPriceInput.value = "";
        toggleInventoryDropdown(true);
      }
    });

    dropdownToggle.addEventListener("click", () => toggleInventoryDropdown());

    inventoryContainer.addEventListener("click", async (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      const itemId = parseInt(btn.dataset.id);
      if (!itemId) return;
      if (btn.dataset.action === "delete") {
        if (confirm("Delete item?")) await deleteEquipment(itemId);
      } else if (btn.dataset.action === "edit") {
        const item = equipmentStore.find((i) => i.id === itemId);
        if (!item) return;
        const newName = prompt("Edit name:", item.name);
        if (newName === null) return;
        const newPrice = prompt(`Edit price (${bizCurrency}):`, item.price);
        if (newPrice === null) return;
        const p = parseFloat(newPrice);
        if (!isNaN(p) && p >= 0) await editEquipment(itemId, newName, p);
      }
    });
  };

  // PWA Install Logic
  let deferredPrompt;
  const installBtn = document.getElementById('installButton');
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (installBtn) {
      installBtn.classList.add('show');
      installBtn.addEventListener('click', () => {
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then((choiceResult) => {
          if (choiceResult.outcome === 'accepted') { console.log('User accepted install'); }
          installBtn.classList.remove('show');
          deferredPrompt = null;
        });
      });
    }
  });

  window.addEventListener("appinstalled", () => {
    console.log("EquiBill: ✅ PWA installed successfully");
    deferredPrompt = null;
    if (installBtn) installBtn.classList.remove("show");
  });

  // Init
  await loadState();
  attachEvents();
  collapseContainer.classList.remove("collapsed");
  dropdownIcon.innerText = "▼";

})();
