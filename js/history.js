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
    if (historyStore.length === 0) {
      emptyHistoryMsg.style.display = "block";
      return;
    }
    emptyHistoryMsg.style.display = "none";

    historyStore.forEach(record => {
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
        const markPaidBtn = document.createElement("button");
        markPaidBtn.className = "primary small";
        markPaidBtn.textContent = "Mark Paid";
        markPaidBtn.style.padding = "4px 8px";
        markPaidBtn.addEventListener("click", async () => {
          if (confirm(`Mark balance of ${bizCurrency}${record.balanceDue.toFixed(2)} as fully paid?`)) {
            record.amountPaid += record.balanceDue;
            record.balanceDue = 0;
            await Storage.set(STORAGE_KEYS.HISTORY, historyStore);
            renderHistory();
          }
        });
        actionTd.appendChild(markPaidBtn);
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

      tr.appendChild(dateTd);
      tr.appendChild(idTd);
      tr.appendChild(clientTd);
      tr.appendChild(totalTd);
      tr.appendChild(balanceTd);
      tr.appendChild(actionTd);

      historyBody.appendChild(tr);
    });
  };

  await loadState();

})();
