(function() {
  "use strict";

  const AUTH_SESSION_KEY = 'equibill_token';
  const API_URL = '/api/auth';

  const registerUser = async (username, email, fullName, password) => {
    if (!navigator.onLine) throw new Error("Internet connection required for registration");
    
    const response = await fetch(`${API_URL}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, fullName, password })
    });
    
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Registration failed");
    
    localStorage.setItem(AUTH_SESSION_KEY, data.token);
    return data;
  };

  const loginUser = async (username, password) => {
    if (!navigator.onLine) throw new Error("Internet connection required for login");
    
    const response = await fetch(`${API_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Login failed");
    
    localStorage.setItem(AUTH_SESSION_KEY, data.token);
    
    // Trigger initial sync after login
    if (window.EquiBillStorage && window.EquiBillStorage.pullFromServer) {
      await window.EquiBillStorage.pullFromServer();
    }
    
    return data;
  };

  const logoutUser = () => {
    localStorage.removeItem(AUTH_SESSION_KEY);
    // Clear local db on logout to protect data
    if (window.EquiBillStorage) window.EquiBillStorage.Storage.clear();
    window.location.href = "login.html";
  };

  const getSession = () => {
    return localStorage.getItem(AUTH_SESSION_KEY);
  };

  window.EquiBillAuth = {
    registerUser,
    loginUser,
    logoutUser,
    getSession
  };

  // Check for token in URL parameters (for Google OAuth)
  const urlParams = new URLSearchParams(window.location.search);
  const tokenFromUrl = urlParams.get('token');
  if (tokenFromUrl) {
    localStorage.setItem(AUTH_SESSION_KEY, tokenFromUrl);
    // Remove token from URL for security
    window.history.replaceState({}, document.title, window.location.pathname);
    // Trigger initial sync after oauth login
    if (window.EquiBillStorage && window.EquiBillStorage.pullFromServer) {
      window.EquiBillStorage.pullFromServer().then(() => {
        if (window.location.pathname.includes('login') || window.location.pathname.includes('signup')) {
            window.location.href = "index.html";
        }
      });
    } else {
        if (window.location.pathname.includes('login') || window.location.pathname.includes('signup')) {
            window.location.href = "index.html";
        }
    }
  }

})();
