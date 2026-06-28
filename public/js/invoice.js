(async function () {
  "use strict";

  const Storage = window.EquiBillStorage.Storage;
  const Render = window.EquiBillRender;

  const STORAGE_KEYS = {
    EQUIPMENT: "equibill_equipment",
    NEXT_ID: "equibill_next_id",
    BILL_COUNTER: "equibill_bill_counter",
    LAST_BILL_TIMESTAMP: "equibill_last_timestamp",
    BIZ_NAME: "equibill_biz_name",
    BIZ_CONTACT: "equibill_biz_contact",
    BIZ_LOGO: "equibill_biz_logo",
    BIZ_CURRENCY: "equibill_biz_currency",
    CUSTOMERS: "equibill_customers",
    HISTORY: "equibill_history",
    TAX_RATE: "equibill_tax_rate"
  };

  // State
  let equipmentStore = [];
  let customersStore = [];
  let historyStore = [];
  let billLines = [];
  let currentMonths = 1;
  let includeVAT = true;
  let defaultTaxRate = 7.5;
  
  let bizName = "EquiBill";
  let bizContact = "";
  let bizLogo = "";
  let bizCurrency = "₦";
  let billCounter = 1;
  let lastBillTimestamp = 0;
  let nextLineId = 1;

  // DOM Elements
  const appLogoImg = document.getElementById("appLogoImg");
  const appTitleText = document.getElementById("appTitleText");
  const quantityInput = document.getElementById("quantity");
  const addToBillBtn = document.getElementById("addToBillBtn");
  const startDateInput = document.getElementById("startDateInput");
  const endDateInput = document.getElementById("endDateInput");
  const monthDifferenceValue = document.getElementById("monthDifferenceValue");
  const monthDifferenceBadge = document.getElementById("monthDifferenceBadge");
  const monthMultiplierToggle = document.getElementById("monthMultiplierToggle");
  const clientNameInput = document.getElementById("clientNameInput");
  const clientAddressInput = document.getElementById("clientAddressInput");
  const clientFacultyInput = document.getElementById("clientFacultyInput");
  const clientDepartmentInput = document.getElementById("clientDepartmentInput");
  const preparedByInput = document.getElementById("preparedByInput");
  const billRowsBody = document.getElementById("billRowsBody");
  
  const monthlySubtotalDisplay = document.getElementById("monthlySubtotalDisplay");
  const periodDisplay = document.getElementById("periodDisplay");
  const monthsDisplay = document.getElementById("monthsDisplay");
  const subtotalBeforeDiscountDisplay = document.getElementById("subtotalBeforeDiscountDisplay");
  
  const discountType = document.getElementById("discountType");
  const discountValue = document.getElementById("discountValue");
  const discountDisplay = document.getElementById("discountDisplay");
  const subtotalAfterDiscountDisplay = document.getElementById("subtotalAfterDiscountDisplay");

  const vatToggle = document.getElementById("vatToggle");
  const customVatRate = document.getElementById("customVatRate");
  const vatLine = document.getElementById("vatLine");
  const vatLabelText = document.getElementById("vatLabelText");
  const vatAmountDisplay = document.getElementById("vatAmountDisplay");
  const finalTotalInclVatDisplay = document.getElementById("finalTotalInclVatDisplay");

  const amountPaidInput = document.getElementById("amountPaidInput");
  const balanceDueDisplay = document.getElementById("balanceDueDisplay");

  const printBillBtn = document.getElementById("printBillBtn");
  const clearBillBtn = document.getElementById("clearBillBtn");
  const printContainer = document.getElementById("printInvoiceContainer");

  const itemSearchInput = document.getElementById("itemSearchInput");
  const dropdownOptions = document.getElementById("dropdownOptions");

  const customerSearchInput = document.getElementById("customerSearchInput");
  const customerOptions = document.getElementById("customerOptions");
  const saveCustomerBtn = document.getElementById("saveCustomerBtn");

  const roundToTwo = (num) => Math.round((num + Number.EPSILON) * 100) / 100;

  const loadState = async () => {
    equipmentStore = await Storage.get(STORAGE_KEYS.EQUIPMENT) || [];
    customersStore = await Storage.get(STORAGE_KEYS.CUSTOMERS) || [];
    historyStore = await Storage.get(STORAGE_KEYS.HISTORY) || [];
    
    const savedBillCounter = await Storage.get(STORAGE_KEYS.BILL_COUNTER);
    if (savedBillCounter) billCounter = parseInt(savedBillCounter, 10);

    const savedLastTimestamp = await Storage.get(STORAGE_KEYS.LAST_BILL_TIMESTAMP);
    if (savedLastTimestamp) lastBillTimestamp = parseInt(savedLastTimestamp, 10);

    bizName = await Storage.get(STORAGE_KEYS.BIZ_NAME) || "EquiBill";
    bizContact = await Storage.get(STORAGE_KEYS.BIZ_CONTACT) || "Professional Billing & Receipt Generator";
    bizLogo = await Storage.get(STORAGE_KEYS.BIZ_LOGO) || "";
    bizCurrency = await Storage.get(STORAGE_KEYS.BIZ_CURRENCY) || "₦";
    
    const savedTaxRate = await Storage.get(STORAGE_KEYS.TAX_RATE);
    if (savedTaxRate !== undefined && savedTaxRate !== null) {
      defaultTaxRate = parseFloat(savedTaxRate);
    }
    customVatRate.value = defaultTaxRate;

    appTitleText.textContent = bizName;
    if (bizLogo) {
      appLogoImg.src = bizLogo;
    } else {
      appLogoImg.src = "icons/APP_ICON.png";
    }

    document.querySelectorAll(".curr-symbol-label").forEach(el => {
      el.textContent = bizCurrency;
    });

    setDefaultDates();
  };

  const setDefaultDates = () => {
    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = String(today.getMonth() + 1).padStart(2, '0');
    let nextMonthYear = currentYear;
    let nextMonth = today.getMonth() + 2;
    if (nextMonth > 12) { nextMonth = 1; nextMonthYear = currentYear + 1; }
    const nextMonthFormatted = String(nextMonth).padStart(2, '0');
    startDateInput.value = `${currentYear}-${currentMonth}`;
    endDateInput.value = `${nextMonthYear}-${nextMonthFormatted}`;
    recalcAndRenderBill();
  };

  const calculateMonthDifference = () => {
    const startDate = startDateInput.value;
    const endDate = endDateInput.value;
    if (!startDate || !endDate) {
      monthDifferenceValue.textContent = "0";
      monthDifferenceBadge.style.opacity = "0.5";
      return 0;
    }
    const start = new Date(startDate + "-01");
    const end = new Date(endDate + "-01");
    if (start > end) {
      monthDifferenceValue.textContent = "0";
      monthDifferenceBadge.style.opacity = "0.5";
      return 0;
    }
    const yearsDiff = end.getFullYear() - start.getFullYear();
    const monthsDiff = end.getMonth() - start.getMonth();
    const totalMonths = (yearsDiff * 12) + monthsDiff + 1;

    monthDifferenceValue.textContent = totalMonths;
    monthDifferenceBadge.style.opacity = "1";

    const startFormatted = start.toLocaleDateString('en-NG', { month: 'short', year: 'numeric' });
    const endFormatted = end.toLocaleDateString('en-NG', { month: 'short', year: 'numeric' });
    periodDisplay.textContent = `${startFormatted} - ${endFormatted}`;
    return totalMonths;
  };

  const recalcAndRenderBill = () => {
    const monthsVal = calculateMonthDifference();
    const applyMultiplier = monthMultiplierToggle ? monthMultiplierToggle.checked : true;
    
    currentMonths = (monthsVal > 0 && applyMultiplier) ? monthsVal : 1;
    monthsDisplay.innerText = currentMonths;

    let monthlyTotal = 0;
    billLines.forEach((l) => (monthlyTotal += l.subtotal));
    monthlyTotal = roundToTwo(monthlyTotal);
    monthlySubtotalDisplay.innerText = `${bizCurrency}${monthlyTotal.toFixed(2)}`;

    const totalBeforeDiscount = roundToTwo(monthlyTotal * currentMonths);
    subtotalBeforeDiscountDisplay.innerText = `${bizCurrency}${totalBeforeDiscount.toFixed(2)}`;

    // Discount
    let discountAmount = 0;
    const dType = discountType.value;
    const dVal = parseFloat(discountValue.value) || 0;
    if (dType === "percentage") {
      discountAmount = roundToTwo(totalBeforeDiscount * (dVal / 100));
    } else if (dType === "flat") {
      discountAmount = dVal;
    }
    if (discountAmount > totalBeforeDiscount) discountAmount = totalBeforeDiscount;
    discountDisplay.innerText = `- ${bizCurrency}${discountAmount.toFixed(2)}`;

    const subtotalAfterDiscount = roundToTwo(totalBeforeDiscount - discountAmount);
    subtotalAfterDiscountDisplay.innerText = `${bizCurrency}${subtotalAfterDiscount.toFixed(2)}`;

    // VAT
    includeVAT = vatToggle.checked;
    let rateVal = parseFloat(customVatRate.value);
    if (isNaN(rateVal) || rateVal < 0) rateVal = 0;
    const taxRatePercent = rateVal / 100;

    vatLabelText.textContent = `VAT (${rateVal}%)`;

    if (includeVAT) {
      vatLine.classList.remove("disabled");
    } else {
      vatLine.classList.add("disabled");
    }

    let vatAmount = 0;
    let finalTotal = subtotalAfterDiscount;
    if (includeVAT) {
      vatAmount = roundToTwo(subtotalAfterDiscount * taxRatePercent);
      finalTotal = roundToTwo(subtotalAfterDiscount + vatAmount);
    }

    vatAmountDisplay.innerText = `${bizCurrency}${vatAmount.toFixed(2)}`;
    finalTotalInclVatDisplay.innerText = `${bizCurrency}${finalTotal.toFixed(2)}`;

    // Balance Tracking
    const amtPaid = parseFloat(amountPaidInput.value) || 0;
    const balanceDue = roundToTwo(finalTotal - amtPaid);
    balanceDueDisplay.innerText = `${bizCurrency}${Math.max(0, balanceDue).toFixed(2)}`;

    Render.billRows(billLines, bizCurrency, billRowsBody);
  };

  const addBillLineFromSearch = () => {
    const selectedOption = dropdownOptions.querySelector(".dropdown-option.selected");
    if (!selectedOption) { alert("Please search and select an equipment item from the list"); return; }
    
    const itemId = selectedOption.dataset.id;
    const item = equipmentStore.find((i) => i.id === itemId);
    if (!item) { alert("Item not found"); return; }

    let qty = parseFloat(quantityInput.value);
    if (isNaN(qty) || qty === "") { alert("Enter quantity"); return; }
    if (qty < 0) { alert("Quantity cannot be negative"); return; }
    qty = roundToTwo(qty);
    if (qty === 0) { alert("Quantity must be > 0"); return; }
    if (!startDateInput.value || !endDateInput.value) { alert("Please select both start and end dates"); return; }
    
    const startDate = new Date(startDateInput.value + "-01");
    const endDate = new Date(endDateInput.value + "-01");
    if (startDate > endDate) { alert("End date must be after start date"); return; }

    const subtotal = roundToTwo(qty * item.price);
    billLines.push({
      id: nextLineId++,
      itemId: item.id,
      itemName: item.name,
      quantity: qty,
      unitPrice: item.price,
      subtotal,
    });

    recalcAndRenderBill();
    quantityInput.value = "";
    document.querySelectorAll(".dropdown-option").forEach(o => o.classList.remove("selected"));
    itemSearchInput.value = "";
  };

  const deleteBillLine = (lineId) => {
    billLines = billLines.filter(l => l.id !== lineId);
    recalcAndRenderBill();
  };

  const editBillLineQuantity = (lineId) => {
    const line = billLines.find(l => l.id === lineId);
    if (!line) return;
    const newQuantity = prompt("Edit quantity:", line.quantity);
    if (newQuantity === null) return;
    const qty = parseFloat(newQuantity);
    if (isNaN(qty) || qty < 0) { alert("Please enter a valid non-negative number"); return; }
    line.quantity = roundToTwo(qty);
    line.subtotal = roundToTwo(line.quantity * line.unitPrice);
    recalcAndRenderBill();
  };

  window.deleteBillLine = deleteBillLine;
  window.editBillLineQuantity = editBillLineQuantity;

  const resetBillFull = () => {
    billLines = [];
    startDateInput.value = "";
    endDateInput.value = "";
    clientNameInput.value = "";
    clientAddressInput.value = "";
    clientFacultyInput.value = "";
    clientDepartmentInput.value = "";
    preparedByInput.value = "";
    discountType.value = "none";
    discountValue.value = "";
    amountPaidInput.value = "";
    monthDifferenceValue.textContent = "0";
    monthDifferenceBadge.style.opacity = "0.5";
    periodDisplay.textContent = "Not set";
    recalcAndRenderBill();
  };

  const generateUniqueBillNumber = async () => {
    const timestamp = Date.now();
    if (timestamp === lastBillTimestamp) {
      billCounter++;
    } else {
      billCounter = 1;
      lastBillTimestamp = timestamp;
    }

    await Storage.set(STORAGE_KEYS.BILL_COUNTER, billCounter.toString());
    await Storage.set(STORAGE_KEYS.LAST_BILL_TIMESTAMP, lastBillTimestamp.toString());

    const date = new Date(timestamp);
    const year = date.getFullYear().toString().slice(-2);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const randomStr = Math.random().toString(36).substring(2, 8).toUpperCase();

    const datePart = `${year}${month}${day}`;
    const timePart = `${hours}${minutes}`;
    const sequencePart = String(billCounter).padStart(5, '0');

    return {
      full: `#${datePart}-${timePart}-${sequencePart}-${randomStr}`,
      short: `${datePart}-${sequencePart}`,
      filename: `${datePart}-${timePart}-${sequencePart}`
    };
  };

  // CUSTOMER PROFILES LOGIC
  const renderCustomerSearch = (query) => {
    customerOptions.innerHTML = "";
    const filtered = customersStore.filter(c => 
      c.name.toLowerCase().includes(query) || 
      (c.org && c.org.toLowerCase().includes(query))
    );
    if (filtered.length === 0) {
      customerOptions.innerHTML = '<div class="no-option">No saved customers found. Fill details and click "Save"</div>';
      return;
    }
    filtered.forEach(c => {
      const div = document.createElement("div");
      div.className = "dropdown-option";
      div.innerHTML = `<div><strong>${c.name}</strong> <span style="font-size:0.8rem; color:#888;">${c.org || ''}</span></div>`;
      div.addEventListener("click", () => {
        clientNameInput.value = c.name || "";
        clientAddressInput.value = c.address || "";
        clientFacultyInput.value = c.org || "";
        clientDepartmentInput.value = c.dept || "";
        customerOptions.classList.remove("show");
        customerSearchInput.value = "";
      });
      customerOptions.appendChild(div);
    });
  };

  customerSearchInput.addEventListener("input", (e) => {
    renderCustomerSearch(e.target.value.toLowerCase().trim());
    customerOptions.classList.add("show");
  });
  customerSearchInput.addEventListener("focus", () => {
    renderCustomerSearch(customerSearchInput.value.toLowerCase().trim());
    customerOptions.classList.add("show");
  });

  saveCustomerBtn.addEventListener("click", async () => {
    const name = clientNameInput.value.trim();
    if (!name) { alert("Client Name is required to save a profile"); return; }
    
    // Check if exists, update it
    const existingIndex = customersStore.findIndex(c => c.name.toLowerCase() === name.toLowerCase());
    let customerObj = {
      name,
      address: clientAddressInput.value.trim(),
      org: clientFacultyInput.value.trim(),
      dept: clientDepartmentInput.value.trim(),
      updatedAt: Date.now()
    };

    if (existingIndex >= 0) {
      customerObj.id = customersStore[existingIndex].id;
      customersStore[existingIndex] = customerObj;
      if (window.EquiBillStorage.queueMutation) {
        await window.EquiBillStorage.queueMutation('UPDATE', 'customers', customerObj);
      }
    } else {
      customerObj.id = crypto.randomUUID();
      customersStore.push(customerObj);
      if (window.EquiBillStorage.queueMutation) {
        await window.EquiBillStorage.queueMutation('CREATE', 'customers', customerObj);
      }
    }
    await Storage.set(STORAGE_KEYS.CUSTOMERS, customersStore);
    alert("Customer profile saved successfully!");
  });

  const generateInvoiceData = async () => {
    recalcAndRenderBill();
    if (billLines.length === 0) { alert("No items to invoice"); return null; }
    if (!startDateInput.value || !endDateInput.value) { alert("Please select both start and end dates"); return null; }

    const clientName = clientNameInput.value.trim() || "Client (not specified)";
    const clientAddress = clientAddressInput.value.trim() || "";
    const clientFaculty = clientFacultyInput.value.trim() || "";
    const clientDepartment = clientDepartmentInput.value.trim() || "";
    const preparedBy = preparedByInput.value.trim() || "__________________";

    const billInfo = await generateUniqueBillNumber();

    const startDate = new Date(startDateInput.value + "-01");
    const endDate = new Date(endDateInput.value + "-01");
    const startFormatted = startDate.toLocaleDateString('en-NG', { month: 'short', year: 'numeric' });
    const endFormatted = endDate.toLocaleDateString('en-NG', { month: 'short', year: 'numeric' });
    const periodText = `${startFormatted} - ${endFormatted}`;

    const dateStr = new Date().toLocaleDateString("en-NG", { year: "numeric", month: "short", day: "numeric" });

    // Math re-calculation for history storage
    const applyMultiplier = monthMultiplierToggle ? monthMultiplierToggle.checked : true;
    let monthlySum = billLines.reduce((acc, l) => acc + l.subtotal, 0);
    monthlySum = roundToTwo(monthlySum);
    const totalBeforeDiscount = roundToTwo(monthlySum * currentMonths);

    let discountAmount = 0;
    const dType = discountType.value;
    const dVal = parseFloat(discountValue.value) || 0;
    if (dType === "percentage") discountAmount = roundToTwo(totalBeforeDiscount * (dVal / 100));
    else if (dType === "flat") discountAmount = dVal;
    if (discountAmount > totalBeforeDiscount) discountAmount = totalBeforeDiscount;

    const subtotalAfterDiscount = roundToTwo(totalBeforeDiscount - discountAmount);
    
    let rateVal = parseFloat(customVatRate.value) || 0;
    let vatAmount = includeVAT ? roundToTwo(subtotalAfterDiscount * (rateVal / 100)) : 0;
    let finalTotal = roundToTwo(subtotalAfterDiscount + vatAmount);

    const amtPaid = parseFloat(amountPaidInput.value) || 0;
    const balanceDue = roundToTwo(finalTotal - amtPaid);

    // Create initial payments array if amount paid is > 0
    const payments = [];
    if (amtPaid > 0) {
      payments.push({
        date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
        amount: amtPaid
      });
    }

    // Save to history
    const invoiceRecord = {
      id: billInfo.full,
      shortId: billInfo.short,
      clientName,
      dateStr,
      timestamp: Date.now(),
      finalTotal,
      amountPaid: amtPaid,
      balanceDue: Math.max(0, balanceDue),
      payments: payments
    };
    
    // Render print data
    const printData = {
      bizName, bizContact, bizLogo, currency: bizCurrency,
      clientName, clientAddress, clientFaculty, clientDepartment,
      preparedBy, billInfo, dateStr, periodText, currentMonths, applyMultiplier,
      billLines, monthlySum, totalBeforeVat: subtotalAfterDiscount, // Note: printInvoice template uses this logic 
      includeVAT, vatAmount, finalTotal,
      // Pass down extras to be injected directly
      discountAmount, amtPaid, balanceDue, payments
    };

    invoiceRecord.printData = printData;
    historyStore.unshift(invoiceRecord);
    if (window.EquiBillStorage.queueMutation) {
      await window.EquiBillStorage.queueMutation('CREATE', 'invoices', invoiceRecord);
    }
    await Storage.set(STORAGE_KEYS.HISTORY, historyStore);

    return { printData, invoiceRecord, billInfo };
  };

  const renderPrintDOM = (printData) => {
    Render.printInvoice(printContainer, printData);
    
    // Inject the new fields directly into the printed DOM
    const pTable = printContainer.querySelector('.print-summary-table');
    if (pTable) {
      let extraHtml = '';
      if (printData.discountAmount > 0) {
        extraHtml += `<tr><td style="padding: 4px 0; color:#555;">Discount:</td><td style="text-align: right; font-weight: bold; color:#d9534f;">- ${bizCurrency}${printData.discountAmount.toFixed(2)}</td></tr>`;
      }
      extraHtml += `
        <tr><td style="padding: 4px 0; color:#555;">Amount Paid:</td><td style="text-align: right; font-weight: bold;">${bizCurrency}${printData.amtPaid.toFixed(2)}</td></tr>
        <tr><td style="padding: 4px 0; color:#555; font-size:1.1em;"><strong>Balance Due:</strong></td><td style="text-align: right; font-weight: bold; font-size:1.1em;">${bizCurrency}${Math.max(0, printData.balanceDue).toFixed(2)}</td></tr>
      `;
      // Find where VAT is, insert before or after
      const tbody = pTable.querySelector('tbody') || pTable;
      tbody.insertAdjacentHTML('beforeend', extraHtml);
    }
  };

  const generateAndPrintInvoice = async () => {
    const data = await generateInvoiceData();
    if (!data) return;
    
    renderPrintDOM(data.printData);

    setTimeout(() => {
      window.print();
      resetBillFull();
    }, 100);
  };

  const downloadPdfBtn = document.getElementById("downloadPdfBtn");
  const generateAndDownloadPDF = async () => {
    const data = await generateInvoiceData();
    if (!data) return;
    
    renderPrintDOM(data.printData);

    setTimeout(() => {
      const opt = {
        margin:       0.2,
        filename:     `Invoice_${data.billInfo.filename}.pdf`,
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2 },
        jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' }
      };
      
      html2pdf().set(opt).from(printContainer).save().then(() => {
        resetBillFull();
      });
    }, 100);
  };


  // Events
  if (itemSearchInput) {
    itemSearchInput.addEventListener("input", (e) => {
      const query = e.target.value.trim().toLowerCase();
      Render.searchOptions(equipmentStore, query, bizCurrency, dropdownOptions);
      dropdownOptions.classList.add("show");
    });
    itemSearchInput.addEventListener("focus", () => {
      Render.searchOptions(equipmentStore, itemSearchInput.value.trim().toLowerCase(), bizCurrency, dropdownOptions);
      dropdownOptions.classList.add("show");
    });
  }

  document.addEventListener("click", (e) => {
    if (!e.target.closest("#customSelectContainer") && dropdownOptions) {
      dropdownOptions.classList.remove("show");
    }
    if (!e.target.closest("#customerOptions") && e.target.id !== 'customerSearchInput' && customerOptions) {
      customerOptions.classList.remove("show");
    }
  });

  if (dropdownOptions) {
    dropdownOptions.addEventListener("click", (e) => {
      const opt = e.target.closest(".dropdown-option");
      if (!opt) return;
      document.querySelectorAll(".dropdown-option").forEach((o) => o.classList.remove("selected"));
      opt.classList.add("selected");
      if (itemSearchInput) itemSearchInput.value = opt.dataset.name;
      dropdownOptions.classList.remove("show");
    });
  }

  vatToggle.addEventListener("change", recalcAndRenderBill);
  customVatRate.addEventListener("input", recalcAndRenderBill);
  if (discountType) discountType.addEventListener("change", recalcAndRenderBill);
  if (discountValue) discountValue.addEventListener("input", recalcAndRenderBill);
  if (monthMultiplierToggle) monthMultiplierToggle.addEventListener("change", recalcAndRenderBill);
  amountPaidInput.addEventListener("input", recalcAndRenderBill);
  startDateInput.addEventListener("change", recalcAndRenderBill);
  endDateInput.addEventListener("change", recalcAndRenderBill);

  addToBillBtn.addEventListener("click", (e) => { e.preventDefault(); addBillLineFromSearch(); });
  clearBillBtn.addEventListener("click", resetBillFull);
  printBillBtn.addEventListener("click", (e) => { e.preventDefault(); generateAndPrintInvoice(); });
  if (downloadPdfBtn) {
    downloadPdfBtn.addEventListener("click", (e) => { e.preventDefault(); generateAndDownloadPDF(); });
  }


  // Init
  await loadState();

})();
