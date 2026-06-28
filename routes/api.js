const express = require('express');
const multer = require('multer');
const path = require('path');
const { pool } = require('../db');
const { authMiddleware } = require('./auth');

const router = express.Router();

// Multer setup for image uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage: storage });

router.use(authMiddleware);

// Upload endpoint
router.post('/upload', upload.single('logo'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const url = `/uploads/${req.file.filename}`;
  res.json({ url });
});

// Sync GET: Fetch all user data
router.get('/sync', async (req, res) => {
  const userId = req.user.id;
  try {
    const settingsRes = await pool.query('SELECT * FROM user_settings WHERE user_id = $1', [userId]);
    const equipmentRes = await pool.query('SELECT * FROM equipment WHERE user_id = $1 AND deleted = false', [userId]);
    const customersRes = await pool.query('SELECT * FROM customers WHERE user_id = $1 AND deleted = false', [userId]);
    const invoicesRes = await pool.query('SELECT * FROM invoices WHERE user_id = $1 AND deleted = false ORDER BY timestamp DESC', [userId]);

    res.json({
      settings: settingsRes.rows[0] || {},
      equipment: equipmentRes.rows.map(r => ({ ...r, price: parseFloat(r.price) })),
      customers: customersRes.rows,
      history: invoicesRes.rows.map(r => ({ ...r, final_total: parseFloat(r.final_total), amount_paid: parseFloat(r.amount_paid), balance_due: parseFloat(r.balance_due), timestamp: parseInt(r.timestamp, 10) }))
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error during sync' });
  }
});

// Sync POST: Apply mutations from client queue
router.post('/sync', async (req, res) => {
  const userId = req.user.id;
  const mutations = req.body.mutations || [];
  
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    for (const mut of mutations) {
      const { type, entity, data } = mut;
      
      if (entity === 'settings') {
        const { biz_name, biz_contact, biz_logo, biz_currency, tax_rate } = data;
        await client.query(`
          INSERT INTO user_settings (user_id, biz_name, biz_contact, biz_logo_url, biz_currency, tax_rate, updated_at)
          VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP)
          ON CONFLICT (user_id) DO UPDATE 
          SET biz_name = $2, biz_contact = $3, biz_logo_url = $4, biz_currency = $5, tax_rate = $6, updated_at = CURRENT_TIMESTAMP
        `, [userId, biz_name, biz_contact, biz_logo, biz_currency, tax_rate]);
      } 
      else if (entity === 'equipment') {
        if (type === 'CREATE' || type === 'UPDATE') {
          await client.query(`
            INSERT INTO equipment (id, user_id, name, price, deleted, updated_at)
            VALUES ($1, $2, $3, $4, false, CURRENT_TIMESTAMP)
            ON CONFLICT (id) DO UPDATE 
            SET name = $3, price = $4, deleted = false, updated_at = CURRENT_TIMESTAMP
          `, [data.id, userId, data.name, data.price]);
        } else if (type === 'DELETE') {
          await client.query('UPDATE equipment SET deleted = true, updated_at = CURRENT_TIMESTAMP WHERE id = $1 AND user_id = $2', [data.id, userId]);
        }
      }
      else if (entity === 'customers') {
        if (type === 'CREATE' || type === 'UPDATE') {
          await client.query(`
            INSERT INTO customers (id, user_id, name, address, org, dept, deleted, updated_at)
            VALUES ($1, $2, $3, $4, $5, $6, false, CURRENT_TIMESTAMP)
            ON CONFLICT (id) DO UPDATE 
            SET name = $3, address = $4, org = $5, dept = $6, deleted = false, updated_at = CURRENT_TIMESTAMP
          `, [data.id, userId, data.name, data.address, data.org, data.dept]);
        } else if (type === 'DELETE') {
          await client.query('UPDATE customers SET deleted = true, updated_at = CURRENT_TIMESTAMP WHERE id = $1 AND user_id = $2', [data.id, userId]);
        }
      }
      else if (entity === 'invoices') {
        if (type === 'CREATE') {
          await client.query(`
            INSERT INTO invoices (id, user_id, short_id, client_name, date_str, timestamp, final_total, amount_paid, balance_due, payments, print_data, deleted, updated_at)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, false, CURRENT_TIMESTAMP)
            ON CONFLICT (id) DO NOTHING
          `, [data.id, userId, data.shortId, data.clientName, data.dateStr, data.timestamp, data.finalTotal, data.amountPaid, data.balanceDue, JSON.stringify(data.payments), JSON.stringify(data.printData)]);
        }
      }
    }

    await client.query('COMMIT');
    res.json({ success: true, processedCount: mutations.length });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Server error applying mutations' });
  } finally {
    client.release();
  }
});

module.exports = router;
