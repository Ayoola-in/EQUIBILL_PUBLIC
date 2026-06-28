(async function () {
  "use strict";

  const Storage = window.EquiBillStorage.Storage;

  const STORAGE_KEYS = {
    BIZ_NAME: "equibill_biz_name",
    BIZ_LOGO: "equibill_biz_logo",
    BIZ_CURRENCY: "equibill_biz_currency",
    HISTORY: "equibill_history"
  };

  let historyStore = [];
  let bizName = "EquiBill";
  let bizLogo = "";
  let bizCurrency = "₦";

  const appLogoImg = document.getElementById("appLogoImg");
  const appTitleText = document.getElementById("appTitleText");
  const historyBody = document.getElementById("historyBody");
  const emptyHistoryMsg = document.getElementById("emptyHistoryMsg");

  const clientSearchInput = document.getElementById("clientSearchInput");
  const startDateFilter = document.getElementById("startDateFilter");
  const endDateFilter = document.getElementById("endDateFilter");
  const historySortSelect = document.getElementById("historySortSelect");

  // Modal elements
  const invoiceModal = document.getElementById("invoiceModal");
  const modalPrintContainer = document.getElementById("modalPrintContainer");
  const closeModalBtn = document.getElementById("closeModalBtn");
  const modalCloseBtnFooter = document.getElementById("modalCloseBtnFooter");
  const modalPrintBtn = document.getElementById("modalPrintBtn");
  const modalDownloadPdfBtn = document.getElementById("modalDownloadPdfBtn");

  let currentViewRecord = null;

  const closeInvoiceModal = () => {
    invoiceModal.classList.remove("show");
    currentViewRecord = null;
  };

  closeModalBtn.addEventListener("click", closeInvoiceModal);
  modalCloseBtnFooter.addEventListener("click", closeInvoiceModal);

  modalPrintBtn.addEventListener("click", () => {
    if (!currentViewRecord) return;
    const originalContent = document.body.innerHTML;
    const printContent = modalPrintContainer.innerHTML;
    
    // Temporarily replace body with print content
    document.body.innerHTML = `<div class="print-invoice-area" style="display:block;">${printContent}</div>`;
    window.print();
    // Restore
    document.body.innerHTML = originalContent;
    window.location.reload(); // Quick way to restore event listeners after innerHTML replacement
  });

  modalDownloadPdfBtn.addEventListener("click", () => {
    if (!currentViewRecord || !currentViewRecord.printData) return;
    const opt = {
      margin:       0.2,
      filename:     `Invoice_${currentViewRecord.printData.billInfo.filename}.pdf`,
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { scale: 2 },
      jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' }
    };
    html2pdf().set(opt).from(modalPrintContainer).save();
  });

  const loadState = async () => {
    bizName = await Storage.get(STORAGE_KEYS.BIZ_NAME) || "EquiBill";
    bizLogo = await Storage.get(STORAGE_KEYS.BIZ_LOGO) || "";
    bizCurrency = await Storage.get(STORAGE_KEYS.BIZ_CURRENCY) || "₦";
    historyStore = await Storage.get(STORAGE_KEYS.HISTORY) || [];

    appTitleText.textContent = bizName;
    if (bizLogo) {
      appLogoImg.src = bizLogo;
    } else {
      appLogoImg.src = "icons/APP_ICON.png";
    }

    renderHistory();
  };

  const renderHistory = () => {
    historyBody.innerHTML = "";
    
    // Filtering logic
    const searchQuery = clientSearchInput ? clientSearchInput.value.toLowerCase() : "";
    const startDateStr = startDateFilter ? startDateFilter.value : "";
    const endDateStr = endDateFilter ? endDateFilter.value : "";
    
    let filteredHistory = historyStore;

    if (searchQuery) {
      filteredHistory = filteredHistory.filter(r => (r.clientName || "").toLowerCase().includes(searchQuery));
    }

    if (startDateStr) {
      const start = new Date(startDateStr);
      start.setHours(0, 0, 0, 0);
      filteredHistory = filteredHistory.filter(r => new Date(r.timestamp) >= start);
    }

    if (endDateStr) {
      const end = new Date(endDateStr);
      end.setHours(23, 59, 59, 999);
      filteredHistory = filteredHistory.filter(r => new Date(r.timestamp) <= end);
    }
    
    // Sorting logic
    const sortVal = historySortSelect ? historySortSelect.value : "newest";
    filteredHistory.sort((a, b) => {
      if (sortVal === "newest") {
        return b.timestamp - a.timestamp;
      } else if (sortVal === "oldest") {
        return a.timestamp - b.timestamp;
      } else if (sortVal === "debt-high") {
        return b.balanceDue - a.balanceDue;
      } else if (sortVal === "debt-low") {
        return a.balanceDue - b.balanceDue;
      } else if (sortVal === "paid-high") {
        return b.amountPaid - a.amountPaid;
      }
      return 0;
    });

    if (filteredHistory.length === 0) {
      emptyHistoryMsg.style.display = "block";
      return;
    }
    emptyHistoryMsg.style.display = "none";

    filteredHistory.forEach(record => {
      const tr = document.createElement("tr");
      tr.style.borderBottom = "1px solid var(--border-color)";

      const dateTd = document.createElement("td");
      dateTd.style.padding = "10px";
      dateTd.textContent = record.dateStr;

      const idTd = document.createElement("td");
      idTd.style.padding = "10px";
      idTd.textContent = record.shortId;

      const clientTd = document.createElement("td");
      clientTd.style.padding = "10px";
      clientTd.textContent = record.clientName;

      const totalTd = document.createElement("td");
      totalTd.style.padding = "10px";
      totalTd.textContent = `${bizCurrency}${record.finalTotal.toFixed(2)}`;

      const balanceTd = document.createElement("td");
      balanceTd.style.padding = "10px";
      balanceTd.style.fontWeight = "bold";
      balanceTd.style.color = record.balanceDue > 0 ? "var(--danger)" : "var(--success)";
      balanceTd.textContent = `${bizCurrency}${record.balanceDue.toFixed(2)}`;

      const actionTd = document.createElement("td");
      actionTd.style.padding = "10px";
      
      if (record.balanceDue > 0) {
        const recordPaymentBtn = document.createElement("button");
        recordPaymentBtn.className = "primary small";
        recordPaymentBtn.textContent = "Record Payment";
        recordPaymentBtn.style.padding = "4px 8px";
        recordPaymentBtn.addEventListener("click", async () => {
          const input = prompt(`Balance Due: ${bizCurrency}${record.balanceDue.toFixed(2)}\nEnter payment amount:`);
          if (input === null) return;
          const paymentAmount = parseFloat(input);
          
          if (isNaN(paymentAmount) || paymentAmount <= 0) {
            alert("Please enter a valid positive payment amount.");
            return;
          }
          
          if (paymentAmount > record.balanceDue) {
            alert(`Payment cannot exceed the balance due of ${bizCurrency}${record.balanceDue.toFixed(2)}.`);
            return;
          }
          
          // Update record
          record.amountPaid += paymentAmount;
          record.balanceDue -= paymentAmount;
          
          if (!record.payments) record.payments = [];
          record.payments.push({
            date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
            amount: paymentAmount
          });

          // Sync printData so the downloaded PDF stays accurate
          if (record.printData) {
            record.printData.amtPaid = record.amountPaid;
            record.printData.balanceDue = record.balanceDue;
            record.printData.payments = record.payments;
          }

          await Storage.set(STORAGE_KEYS.HISTORY, historyStore);
          renderHistory();
        });
        actionTd.appendChild(recordPaymentBtn);
      } else {
        const paidSpan = document.createElement("span");
        paidSpan.textContent = "✅ Paid";
        paidSpan.style.color = "var(--success)";
        paidSpan.style.fontWeight = "bold";
        actionTd.appendChild(paidSpan);
      }

      const delBtn = document.createElement("button");
      delBtn.className = "secondary small";
      delBtn.textContent = "🗑️";
      delBtn.style.marginLeft = "8px";
      delBtn.style.padding = "4px 8px";
      delBtn.addEventListener("click", async () => {
        if (confirm("Delete this invoice record from history?")) {
          historyStore = historyStore.filter(h => h.id !== record.id);
          await Storage.set(STORAGE_KEYS.HISTORY, historyStore);
          renderHistory();
        }
      });
      actionTd.appendChild(delBtn);

      if (record.printData) {
        const viewBtn = document.createElement("button");
        viewBtn.className = "secondary small";
        viewBtn.textContent = "👁️ View";
        viewBtn.style.marginLeft = "8px";
        viewBtn.style.padding = "4px 8px";
        viewBtn.addEventListener("click", () => {
          currentViewRecord = record;
          
          window.EquiBillRender.printInvoice(modalPrintContainer, record.printData);
          
          // Inject extra fields into modal print DOM
          const pTable = modalPrintContainer.querySelector('.print-summary-table');
          if (pTable) {
            let extraHtml = '';
            if (record.printData.discountAmount > 0) {
              extraHtml += `<tr><td style="padding: 4px 0; color:#555;">Discount:</td><td style="text-align: right; font-weight: bold; color:#d9534f;">- ${bizCurrency}${record.printData.discountAmount.toFixed(2)}</td></tr>`;
            }
            
            // Build Payments display
            const payments = record.printData.payments || [];
            if (payments.length > 0) {
              extraHtml += `<tr><td colspan="2" style="padding: 10px 0 2px 0; color:#555; font-size: 0.9em; font-weight: bold; border-bottom: 1px dashed #ddd;">Payment History:</td></tr>`;
              payments.forEach(p => {
                extraHtml += `<tr><td style="padding: 2px 0; color:#777; font-size: 0.85em;">- Paid on ${p.date}:</td><td style="text-align: right; font-weight: bold; font-size: 0.85em; color: var(--success);">${bizCurrency}${p.amount.toFixed(2)}</td></tr>`;
              });
            }

            extraHtml += `
              <tr><td style="padding: 8px 0 4px 0; color:#555;">Total Amount Paid:</td><td style="text-align: right; font-weight: bold; padding-top: 8px;">${bizCurrency}${record.printData.amtPaid.toFixed(2)}</td></tr>
              <tr><td style="padding: 4px 0; color:#555; font-size:1.1em;"><strong>Balance Due:</strong></td><td style="text-align: right; font-weight: bold; font-size:1.1em;">${bizCurrency}${Math.max(0, record.printData.balanceDue).toFixed(2)}</td></tr>
            `;
            const tbody = pTable.querySelector('tbody') || pTable;
            tbody.insertAdjacentHTML('beforeend', extraHtml);
          }

          invoiceModal.classList.add("show");
        });
        actionTd.appendChild(viewBtn);
      }

      tr.appendChild(dateTd);
      tr.appendChild(idTd);
      tr.appendChild(clientTd);
      tr.appendChild(totalTd);
      tr.appendChild(balanceTd);
      tr.appendChild(actionTd);

      historyBody.appendChild(tr);
    });
  };

  if (clientSearchInput) clientSearchInput.addEventListener("input", renderHistory);
  if (startDateFilter) startDateFilter.addEventListener("change", renderHistory);
  if (endDateFilter) endDateFilter.addEventListener("change", renderHistory);
  if (historySortSelect) historySortSelect.addEventListener("change", renderHistory);

  await loadState();

})();
