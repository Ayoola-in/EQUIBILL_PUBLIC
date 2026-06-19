document.addEventListener("DOMContentLoaded", () => {
  const TOUR_KEY = 'equibill_tour_completed';

  // Only run the tour on the dashboard (index.html) and if not completed
  if (window.location.pathname.endsWith('index.html') || window.location.pathname === '/') {
    if (!localStorage.getItem(TOUR_KEY) && localStorage.getItem('equibill_session')) {
      setTimeout(initTour, 500); // Wait for DOM to settle
    }
  }

  function initTour() {
    const steps = [
      {
        elementId: 'itemName', // Targets the input field container conceptually
        title: 'Welcome to EquiBill! 🎉',
        text: 'Start by adding your equipment or services to your inventory here.'
      },
      {
        elementId: 'nav-invoice',
        title: 'Create Invoices 🧾',
        text: 'Once you have items, come here to build professional bills for your clients.'
      },
      {
        elementId: 'nav-history',
        title: 'Track Payments 📖',
        text: 'View past invoices, record partial payments, and download receipts here.'
      },
      {
        elementId: 'nav-settings',
        title: 'Customize Your App ⚙️',
        text: 'Upload your logo, set your currency, and toggle dark mode in Settings.'
      }
    ];

    let currentStepIndex = 0;

    // Create Overlay
    const overlay = document.createElement('div');
    overlay.className = 'tour-overlay';
    document.body.appendChild(overlay);

    // Create Tooltip
    const tooltip = document.createElement('div');
    tooltip.className = 'tour-tooltip';
    tooltip.innerHTML = `
      <h4 id="tourTitle"></h4>
      <p id="tourText"></p>
      <div class="tour-actions">
        <button id="tourSkipBtn" class="secondary small">Skip</button>
        <button id="tourNextBtn" class="primary small">Next</button>
      </div>
    `;
    document.body.appendChild(tooltip);

    const titleEl = document.getElementById('tourTitle');
    const textEl = document.getElementById('tourText');
    const skipBtn = document.getElementById('tourSkipBtn');
    const nextBtn = document.getElementById('tourNextBtn');

    skipBtn.addEventListener('click', endTour);
    nextBtn.addEventListener('click', () => {
      currentStepIndex++;
      if (currentStepIndex >= steps.length) {
        endTour();
      } else {
        showStep(currentStepIndex);
      }
    });

    // Start
    overlay.classList.add('show');
    showStep(currentStepIndex);

    function showStep(index) {
      // Remove highlight from previous
      document.querySelectorAll('.tour-highlight').forEach(el => el.classList.remove('tour-highlight'));
      
      const step = steps[index];
      const targetEl = document.getElementById(step.elementId);
      
      if (!targetEl) {
        // If element not found, just skip to next
        nextBtn.click();
        return;
      }

      targetEl.classList.add('tour-highlight');
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });

      titleEl.textContent = step.title;
      textEl.textContent = step.text;

      if (index === steps.length - 1) {
        nextBtn.textContent = 'Finish';
      }

      // Position tooltip near the target
      tooltip.classList.add('show');
      setTimeout(() => {
        const rect = targetEl.getBoundingClientRect();
        let top = rect.bottom + 20;
        let left = rect.left;

        // If bottom is too close to screen edge, put it above
        if (top + tooltip.offsetHeight > window.innerHeight) {
          top = rect.top - tooltip.offsetHeight - 20;
        }
        
        // If left is too far right, adjust
        if (left + tooltip.offsetWidth > window.innerWidth) {
          left = window.innerWidth - tooltip.offsetWidth - 20;
        }
        
        // Ensure not negative
        top = Math.max(10, top);
        left = Math.max(10, left);

        tooltip.style.top = top + 'px';
        tooltip.style.left = left + 'px';
      }, 350); // slight delay for smooth scroll to finish
    }

    function endTour() {
      localStorage.setItem(TOUR_KEY, 'true');
      overlay.classList.remove('show');
      tooltip.classList.remove('show');
      document.querySelectorAll('.tour-highlight').forEach(el => el.classList.remove('tour-highlight'));
      
      setTimeout(() => {
        overlay.remove();
        tooltip.remove();
      }, 300);
    }
  }
});
