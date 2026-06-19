(async function () {
  "use strict";

  const Storage = window.EquiBillStorage.Storage;

  const STORAGE_KEYS = {
    HISTORY: "equibill_history",
    BIZ_NAME: "equibill_biz_name",
    BIZ_LOGO: "equibill_biz_logo",
    BIZ_CURRENCY: "equibill_biz_currency"
  };

  let historyStore = [];
  let bizName = "EquiBill";
  let bizLogo = "";
  let bizCurrency = "₦";

  const appLogoImg = document.getElementById("appLogoImg");
  const appTitleText = document.getElementById("appTitleText");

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

    renderCharts();
  };

  const renderCharts = () => {
    const revCtx = document.getElementById('revenueChart');
    const outCtx = document.getElementById('outstandingChart');
    
    if (!revCtx || !outCtx) return;
    
    const monthlyRevData = {};
    const monthlyOutData = {};

    historyStore.forEach(record => {
      const date = new Date(record.timestamp);
      const monthYear = date.toLocaleDateString("en-US", { month: "short", year: "numeric" });
      
      if (!monthlyRevData[monthYear]) monthlyRevData[monthYear] = 0;
      monthlyRevData[monthYear] += record.finalTotal;

      if (!monthlyOutData[monthYear]) monthlyOutData[monthYear] = 0;
      monthlyOutData[monthYear] += record.balanceDue;
    });

    const sortedKeys = Object.keys(monthlyRevData).sort((a, b) => new Date(a) - new Date(b));
    const labels = sortedKeys.length > 0 ? sortedKeys : ['No Data'];
    
    const revData = sortedKeys.length > 0 ? sortedKeys.map(k => monthlyRevData[k]) : [0];
    const outData = sortedKeys.length > 0 ? sortedKeys.map(k => monthlyOutData[k]) : [0];

    new Chart(revCtx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: `Revenue (${bizCurrency})`,
          data: revData,
          backgroundColor: 'rgba(79, 70, 229, 0.6)',
          borderColor: 'rgba(79, 70, 229, 1)',
          borderWidth: 1,
          borderRadius: 4
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true } }
      }
    });

    new Chart(outCtx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: `Outstanding Balance (${bizCurrency})`,
          data: outData,
          backgroundColor: 'rgba(239, 68, 68, 0.6)',
          borderColor: 'rgba(239, 68, 68, 1)',
          borderWidth: 1,
          borderRadius: 4
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true } }
      }
    });
  };

  await loadState();

})();
