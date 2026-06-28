const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const { pool } = require('../db');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret_key';
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || 'dummy_id';
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || 'dummy_secret';
const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

// Password Validation Rule
const isValidPassword = (password) => {
  const minLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[\W_]/.test(password);
  return minLength && hasUpper && hasLower && hasNumber && hasSpecial;
};

// --- Passport Configuration ---
passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const result = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
    done(null, result.rows[0]);
  } catch (err) {
    done(err, null);
  }
});

passport.use(new GoogleStrategy({
    clientID: GOOGLE_CLIENT_ID,
    clientSecret: GOOGLE_CLIENT_SECRET,
    callbackURL: `${BASE_URL}/api/auth/google/callback`
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
      const email = profile.emails[0].value;
      const googleId = profile.id;
      const fullName = profile.displayName;
      const profilePic = profile.photos[0] ? profile.photos[0].value : null;

      // Check if user exists by Google ID
      let result = await pool.query('SELECT * FROM users WHERE google_id = $1', [googleId]);
      
      if (result.rows.length > 0) {
        return done(null, result.rows[0]);
      }

      // Check if user exists by Email to link accounts
      result = await pool.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()]);
      
      if (result.rows.length > 0) {
        const user = result.rows[0];
        // Link google account
        const update = await pool.query(
          'UPDATE users SET google_id = $1, auth_provider = $2, profile_picture = COALESCE(profile_picture, $3) WHERE id = $4 RETURNING *',
          [googleId, 'google', profilePic, user.id]
        );
        return done(null, update.rows[0]);
      }

      // Generate a username from email if not exists
      const username = email.split('@')[0] + '_' + Math.floor(Math.random() * 10000);

      // Create new user
      const insert = await pool.query(
        'INSERT INTO users (username, email, full_name, google_id, auth_provider, profile_picture, email_verified) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
        [username, email.toLowerCase(), fullName, googleId, 'google', profilePic, true]
      );

      done(null, insert.rows[0]);
    } catch (err) {
      done(err, null);
    }
  }
));


// --- Routes ---

router.post('/register', async (req, res) => {
  const { username, email, fullName, password } = req.body;
  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Username, email, and password required' });
  }

  if (!isValidPassword(password)) {
    return res.status(400).json({ error: 'Password does not meet requirements' });
  }

  try {
    const existingUsername = await pool.query('SELECT id FROM users WHERE username = $1', [username.toLowerCase()]);
    if (existingUsername.rows.length > 0) return res.status(400).json({ error: 'Username already exists' });

    const existingEmail = await pool.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
    if (existingEmail.rows.length > 0) return res.status(400).json({ error: 'Email already exists' });

    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(password, salt);

    const result = await pool.query(
      'INSERT INTO users (username, email, full_name, password_hash) VALUES ($1, $2, $3, $4) RETURNING id, username, email',
      [username.toLowerCase(), email.toLowerCase(), fullName || null, hash]
    );

    const user = result.rows[0];
    const token = jwt.sign({ id: user.id, username: user.username, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

    res.json({ token, user: { id: user.id, username: user.username, email: user.email } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/login', async (req, res) => {
  const { username, password } = req.body; // username can be username or email
  if (!username || !password) return res.status(400).json({ error: 'Username/Email and password required' });

  try {
    const result = await pool.query('SELECT * FROM users WHERE username = $1 OR email = $1', [username.toLowerCase()]);
    if (result.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    const user = result.rows[0];
    if (!user.password_hash) {
      return res.status(400).json({ error: 'Please sign in with Google' });
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: user.id, username: user.username, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, username: user.username, email: user.email } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Google OAuth
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

router.get('/google/callback', passport.authenticate('google', { failureRedirect: '/login.html' }), (req, res) => {
  // Successful authentication, issue JWT and redirect
  const user = req.user;
  const token = jwt.sign({ id: user.id, username: user.username, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
  
  // Pass the token to the frontend via URL hash or query param so JS can save it
  res.redirect(`/index.html?token=${token}`);
});


const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: 'No token provided' });
  
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

router.get('/me', authMiddleware, async (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
module.exports.authMiddleware = authMiddleware;
