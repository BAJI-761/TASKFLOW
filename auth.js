/* ============================================================
   TASKFLOW — AUTHENTICATION MODULE (LOCAL SIMULATION)
   ============================================================ */

const AUTH = {
  USERS_KEY: 'taskflow_users',
  SESSION_KEY: 'taskflow_session',

  getUsers() {
    try {
      return JSON.parse(localStorage.getItem(this.USERS_KEY)) || [];
    } catch {
      return [];
    }
  },

  saveUsers(users) {
    localStorage.setItem(this.USERS_KEY, JSON.stringify(users));
  },

  getSession() {
    try {
      let session = sessionStorage.getItem(this.SESSION_KEY);
      if (!session) {
        session = localStorage.getItem(this.SESSION_KEY);
      }
      return session ? JSON.parse(session) : null;
    } catch {
      return null;
    }
  },

  setSession(user, remember) {
    const sessionData = JSON.stringify({
      userId: user.id,
      name: user.name,
      email: user.email,
      loggedInAt: Date.now()
    });
    
    if (remember) {
      localStorage.setItem(this.SESSION_KEY, sessionData);
    } else {
      sessionStorage.setItem(this.SESSION_KEY, sessionData);
    }
  },

  clearSession() {
    sessionStorage.removeItem(this.SESSION_KEY);
    localStorage.removeItem(this.SESSION_KEY);
  },

  signUp(name, email, password) {
    const users = this.getUsers();
    
    if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
      throw new Error('EMAIL ALREADY REGISTERED');
    }

    const newUser = {
      id: Date.now().toString(),
      name: name.trim(),
      email: email.toLowerCase().trim(),
      // In a real app, never store plain text passwords. 
      // Obfuscating here slightly just to show awareness.
      passwordHash: btoa(password) 
    };

    users.push(newUser);
    this.saveUsers(users);
    
    // Auto-login after signup
    this.setSession(newUser, true);
    return true;
  },

  signIn(email, password, remember) {
    const users = this.getUsers();
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase().trim());
    
    if (!user) {
      throw new Error('USER NOT FOUND');
    }

    if (user.passwordHash !== btoa(password)) {
      throw new Error('INVALID CREDENTIALS');
    }

    this.setSession(user, remember);
    return true;
  },

  signOut() {
    this.clearSession();
    window.location.href = 'index.html';
  },

  isAuthenticated() {
    return this.getSession() !== null;
  },

  requireAuth() {
    if (!this.isAuthenticated()) {
      window.location.href = 'signin.html';
    }
  },

  requireGuest() {
    if (this.isAuthenticated()) {
      window.location.href = 'app.html';
    }
  }
};
