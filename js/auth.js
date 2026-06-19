(function() {
  "use strict";

  const AUTH_USERS_KEY = 'equibill_users';
  const AUTH_SESSION_KEY = 'equibill_session';

  // Helper to hash passwords (very basic local hash for demo)
  const hashPassword = async (password) => {
    const msgBuffer = new TextEncoder().encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  };

  const getUsers = () => {
    const data = localStorage.getItem(AUTH_USERS_KEY);
    return data ? JSON.parse(data) : [];
  };

  const saveUsers = (users) => {
    localStorage.setItem(AUTH_USERS_KEY, JSON.stringify(users));
  };

  const registerUser = async (username, password) => {
    const users = getUsers();
    if (users.find(u => u.username.toLowerCase() === username.toLowerCase())) {
      throw new Error("Username already exists");
    }
    const hash = await hashPassword(password);
    users.push({
      username,
      passwordHash: hash,
      createdAt: Date.now()
    });
    saveUsers(users);
  };

  const loginUser = async (username, password) => {
    const users = getUsers();
    const user = users.find(u => u.username.toLowerCase() === username.toLowerCase());
    if (!user) {
      throw new Error("Invalid username or password");
    }
    const hash = await hashPassword(password);
    if (user.passwordHash !== hash) {
      throw new Error("Invalid username or password");
    }
    // Set session
    localStorage.setItem(AUTH_SESSION_KEY, user.username);
  };

  const logoutUser = () => {
    localStorage.removeItem(AUTH_SESSION_KEY);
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

})();
