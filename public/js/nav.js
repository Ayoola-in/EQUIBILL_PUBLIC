document.addEventListener("DOMContentLoaded", () => {
  const navContainer = document.createElement('div');
  navContainer.innerHTML = `
    <nav class="bottom-nav no-print">
      <a href="index.html" class="nav-item" id="nav-dashboard">
        <span class="nav-icon">📦</span>
        <span>Inventory</span>
      </a>
      <a href="invoice.html" class="nav-item" id="nav-invoice">
        <span class="nav-icon">🧾</span>
        <span>Invoice</span>
      </a>
      <a href="history.html" class="nav-item" id="nav-history">
        <span class="nav-icon">📖</span>
        <span>History</span>
      </a>
      <a href="analytics.html" class="nav-item" id="nav-analytics">
        <span class="nav-icon">📊</span>
        <span>Analytics</span>
      </a>
      <a href="settings.html" class="nav-item" id="nav-settings">
        <span class="nav-icon">⚙️</span>
        <span>Settings</span>
      </a>
    </nav>
  `;

  // We only want to inject the nav if it doesn't already exist
  if (!document.querySelector('.bottom-nav')) {
    document.body.appendChild(navContainer.firstElementChild);
  }

  // Highlight active link based on current path
  const currentPath = window.location.pathname;
  if (currentPath.includes('invoice.html')) {
    document.getElementById('nav-invoice').classList.add('active');
  } else if (currentPath.includes('history.html')) {
    document.getElementById('nav-history').classList.add('active');
  } else if (currentPath.includes('analytics.html')) {
    const el = document.getElementById('nav-analytics');
    if (el) el.classList.add('active');
  } else if (currentPath.includes('settings.html')) {
    document.getElementById('nav-settings').classList.add('active');
  } else {
    const el = document.getElementById('nav-dashboard');
    if (el) el.classList.add('active');
  }
});
