import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

function resolveEnvPath() {
  if (process.env.DOTENV_CONFIG_PATH && fs.existsSync(process.env.DOTENV_CONFIG_PATH)) {
    return process.env.DOTENV_CONFIG_PATH;
  }

  try {
    if (process.resourcesPath) {
      const inResources = path.join(process.resourcesPath, '.env');
      if (fs.existsSync(inResources)) return inResources;
    }
  } catch {
    // ignore
  }

  try {
    const nextToExe = path.join(path.dirname(process.execPath), '.env');
    if (fs.existsSync(nextToExe)) return nextToExe;
  } catch {
    // ignore
  }

  const inProject = path.join(projectRoot, '.env');
  if (fs.existsSync(inProject)) return inProject;

  return undefined;
}

export async function startServer({ port = 5000, serveFrontend = false } = {}) {
  const envPath = resolveEnvPath();
  if (envPath) dotenv.config({ path: envPath });
  else dotenv.config();

  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());

  // Database connection pool
  const pool = mysql.createPool({
    host: process.env.TIDB_HOST,
    port: parseInt(process.env.TIDB_PORT) || 4000,
    user: process.env.TIDB_USER,
    password: process.env.TIDB_PASSWORD,
    database: process.env.TIDB_DATABASE,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    ssl: {
      minVersion: 'TLSv1.2',
      rejectUnauthorized: true,
    },
  });

  // Helper function
  async function query(sql, params = []) {
    const [results] = await pool.execute(sql, params);
    return results;
  }

  // ==================== PRODUCTS API ====================

  // Get all products
  app.get('/api/products', async (req, res) => {
    try {
      const { category, search, sortBy, order } = req.query;
      let sql = 'SELECT * FROM products WHERE 1=1';
      const params = [];

      if (category) {
        sql += ' AND category = ?';
        params.push(category);
      }

      if (search) {
        sql += ' AND (name LIKE ? OR sku LIKE ?)';
        params.push(`%${search}%`, `%${search}%`);
      }

      const validSortColumns = ['name', 'price', 'stock', 'created_at', 'category'];
      const sortColumn = validSortColumns.includes(sortBy) ? sortBy : 'created_at';
      const sortOrder = order === 'asc' ? 'ASC' : 'DESC';
      sql += ` ORDER BY ${sortColumn} ${sortOrder}`;

      const products = await query(sql, params);
      res.json(products);
    } catch (error) {
      console.error('Error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Create product
  app.post('/api/products', async (req, res) => {
    try {
      const { name, sku, category, unit, price, cost, stock, minStock } = req.body;
      if (!name) return res.status(400).json({ error: 'Product name is required' });

      const result = await query(
        `INSERT INTO products (name, sku, category, unit, price, cost, stock, minStock) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [name, sku || null, category || null, unit || 'pcs', price || 0, cost || 0, stock || 0, minStock || 10]
      );
      res.status(201).json({ id: result.insertId, message: 'Product created successfully' });
    } catch (error) {
      console.error('Error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Get single product
  app.get('/api/products/:id', async (req, res) => {
    try {
      const products = await query('SELECT * FROM products WHERE id = ?', [req.params.id]);
      if (products.length === 0) return res.status(404).json({ error: 'Product not found' });
      res.json(products[0]);
    } catch (error) {
      console.error('Error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Update product
  app.put('/api/products/:id', async (req, res) => {
    try {
      const { name, sku, category, unit, price, cost, stock, minStock } = req.body;
      if (!name) return res.status(400).json({ error: 'Product name is required' });

      const result = await query(
        `UPDATE products SET name=?, sku=?, category=?, unit=?, price=?, cost=?, stock=?, minStock=? WHERE id=?`,
        [
          name,
          sku || null,
          category || null,
          unit || 'pcs',
          price || 0,
          cost || 0,
          stock || 0,
          minStock || 10,
          req.params.id,
        ]
      );
      if (result.affectedRows === 0) return res.status(404).json({ error: 'Product not found' });
      res.json({ message: 'Product updated successfully' });
    } catch (error) {
      console.error('Error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Delete product
  app.delete('/api/products/:id', async (req, res) => {
    try {
      const result = await query('DELETE FROM products WHERE id = ?', [req.params.id]);
      if (result.affectedRows === 0) return res.status(404).json({ error: 'Product not found' });
      res.json({ message: 'Product deleted successfully' });
    } catch (error) {
      console.error('Error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Low stock alerts
  app.get('/api/products/alerts/low-stock', async (req, res) => {
    try {
      const products = await query('SELECT * FROM products WHERE stock <= minStock AND stock > 0 ORDER BY stock ASC');
      res.json(products);
    } catch (error) {
      console.error('Error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Out of stock alerts
  app.get('/api/products/alerts/out-of-stock', async (req, res) => {
    try {
      const products = await query('SELECT * FROM products WHERE stock = 0 ORDER BY name ASC');
      res.json(products);
    } catch (error) {
      console.error('Error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Categories
  app.get('/api/categories', async (req, res) => {
    try {
      const categories = await query('SELECT DISTINCT category FROM products WHERE category IS NOT NULL ORDER BY category');
      res.json(categories.map(row => row.category));
    } catch (error) {
      console.error('Error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // ==================== BILLS API ====================

  // Get all bills
  app.get('/api/bills', async (req, res) => {
    try {
      const { startDate, endDate, paymentMethod, sortBy, order } = req.query;
      let sql = `
        SELECT b.*, 
          JSON_ARRAYAGG(JSON_OBJECT('id', bi.id, 'productId', bi.productId, 'productName', bi.productName, 'quantity', bi.quantity, 'price', bi.price, 'total', bi.total)) as items
        FROM bills b
        LEFT JOIN bill_items bi ON b.id = bi.billId
        WHERE 1=1
      `;
      const params = [];

      if (startDate) {
        sql += ' AND b.date >= ?';
        params.push(startDate);
      }
      if (endDate) {
        sql += ' AND b.date <= ?';
        params.push(endDate);
      }
      if (paymentMethod) {
        sql += ' AND b.paymentMethod = ?';
        params.push(paymentMethod);
      }

      sql += ' GROUP BY b.id';

      const validSortColumns = ['date', 'total', 'customerName', 'created_at'];
      const sortColumn = validSortColumns.includes(sortBy) ? sortBy : 'created_at';
      const sortOrder = order === 'asc' ? 'ASC' : 'DESC';
      sql += ` ORDER BY b.${sortColumn} ${sortOrder}`;

      const bills = await query(sql, params);
      const formattedBills = bills.map(bill => {
        let items = bill.items;
        // Handle case where items might be a string or already parsed object
        if (typeof items === 'string') {
          try {
            items = JSON.parse(items);
          } catch (e) {
            items = [];
          }
        }
        // Filter out null items and ensure it's an array
        items = Array.isArray(items) ? items.filter(item => item && item.id !== null) : [];
        return { ...bill, items };
      });
      res.json(formattedBills);
    } catch (error) {
      console.error('Error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Create bill
  app.post('/api/bills', async (req, res) => {
    const connection = await pool.getConnection();
    try {
      const { customerName, customerPhone, date, items, paymentMethod } = req.body;
      if (!items || items.length === 0) return res.status(400).json({ error: 'Bill must have at least one item' });

      await connection.beginTransaction();

      const total = items.reduce((sum, item) => sum + item.quantity * item.price, 0);

      const [billResult] = await connection.execute(
        `INSERT INTO bills (customerName, customerPhone, date, total, paymentMethod) VALUES (?, ?, ?, ?, ?)`,
        [
          customerName || 'Walk-in Customer',
          customerPhone || null,
          date || new Date().toISOString().split('T')[0],
          total,
          paymentMethod || 'Cash',
        ]
      );

      const billId = billResult.insertId;

      for (const item of items) {
        await connection.execute(
          `INSERT INTO bill_items (billId, productId, productName, quantity, price, total) VALUES (?, ?, ?, ?, ?, ?)`,
          [billId, item.productId, item.productName, item.quantity, item.price, item.quantity * item.price]
        );
        await connection.execute('UPDATE products SET stock = stock - ? WHERE id = ?', [item.quantity, item.productId]);
      }

      await connection.commit();
      res.status(201).json({ id: billId, total, message: 'Bill created successfully' });
    } catch (error) {
      await connection.rollback();
      console.error('Error:', error);
      res.status(500).json({ error: 'Internal server error' });
    } finally {
      connection.release();
    }
  });

  // Get single bill
  app.get('/api/bills/:id', async (req, res) => {
    try {
      const bills = await query(
        `
        SELECT b.*, JSON_ARRAYAGG(JSON_OBJECT('id', bi.id, 'productId', bi.productId, 'productName', bi.productName, 'quantity', bi.quantity, 'price', bi.price, 'total', bi.total)) as items
        FROM bills b LEFT JOIN bill_items bi ON b.id = bi.billId WHERE b.id = ? GROUP BY b.id
      `,
        [req.params.id]
      );

      if (bills.length === 0) return res.status(404).json({ error: 'Bill not found' });

      let items = bills[0].items;
      // Handle case where items might be a string or already parsed object
      if (typeof items === 'string') {
        try {
          items = JSON.parse(items);
        } catch (e) {
          items = [];
        }
      }
      items = Array.isArray(items) ? items.filter(item => item && item.id !== null) : [];
      const bill = { ...bills[0], items };
      res.json(bill);
    } catch (error) {
      console.error('Error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Delete bill
  app.delete('/api/bills/:id', async (req, res) => {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [items] = await connection.execute('SELECT productId, quantity FROM bill_items WHERE billId = ?', [req.params.id]);
      for (const item of items) {
        await connection.execute('UPDATE products SET stock = stock + ? WHERE id = ?', [item.quantity, item.productId]);
      }

      const [result] = await connection.execute('DELETE FROM bills WHERE id = ?', [req.params.id]);
      if (result.affectedRows === 0) {
        await connection.rollback();
        return res.status(404).json({ error: 'Bill not found' });
      }

      await connection.commit();
      res.json({ message: 'Bill deleted and stock restored' });
    } catch (error) {
      await connection.rollback();
      console.error('Error:', error);
      res.status(500).json({ error: 'Internal server error' });
    } finally {
      connection.release();
    }
  });

  // ==================== SMS API ====================

  // Initialize Twilio
  let twilioClient = null;
  const twilioAccountSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioAuthToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioPhone = process.env.TWILIO_PHONE_NUMBER;

  if (twilioAccountSid && twilioAuthToken) {
    try {
      const { default: twilio } = await import('twilio');
      twilioClient = twilio(twilioAccountSid, twilioAuthToken);
      console.log('✅ Twilio client initialized');
    } catch (err) {
      console.warn('⚠️ Twilio not available:', err.message);
    }
  }

  // Send SMS endpoint
  app.post('/api/sms/send', async (req, res) => {
    try {
      const { to, message } = req.body;

      if (!to || !message) {
        return res.status(400).json({ success: false, message: 'Phone number and message are required' });
      }

      if (!twilioClient) {
        console.warn('⚠️ Twilio not configured');
        return res.json({ success: false, message: 'SMS service not configured' });
      }

      const response = await twilioClient.messages.create({
        body: message,
        from: twilioPhone,
        to: to
      });

      console.log('✅ SMS sent:', response.sid);
      res.json({ success: true, message: 'SMS sent successfully', sid: response.sid });
    } catch (error) {
      console.error('❌ SMS Error:', error.message);
      res.status(500).json({ success: false, message: error.message });
    }
  });

  // ==================== ORDERS API ====================

  // Get all orders
  app.get('/api/orders', async (req, res) => {
    try {
      const { startDate, endDate, status, sortBy, order } = req.query;
      let sql = `
        SELECT o.*, 
          JSON_ARRAYAGG(JSON_OBJECT('id', oi.id, 'productId', oi.productId, 'productName', oi.productName, 'quantity', oi.quantity, 'unitPrice', oi.unitPrice, 'total', oi.total, 'received', oi.received)) as items
        FROM orders o
        LEFT JOIN order_items oi ON o.id = oi.orderId
        WHERE 1=1
      `;
      const params = [];

      if (startDate) {
        sql += ' AND o.orderDate >= ?';
        params.push(startDate);
      }
      if (endDate) {
        sql += ' AND o.orderDate <= ?';
        params.push(endDate);
      }
      if (status) {
        sql += ' AND o.status = ?';
        params.push(status);
      }

      sql += ' GROUP BY o.id';

      const validSortColumns = ['orderDate', 'total', 'status', 'orderNumber', 'expectedDelivery'];
      const sortColumn = validSortColumns.includes(sortBy) ? sortBy : 'created_at';
      const sortOrder = order === 'asc' ? 'ASC' : 'DESC';
      sql += ` ORDER BY o.${sortColumn} ${sortOrder}`;

      const orders = await query(sql, params);
      const formattedOrders = orders.map(orderItem => {
        let items = orderItem.items;
        if (typeof items === 'string') {
          try {
            items = JSON.parse(items);
          } catch (e) {
            items = [];
          }
        }
        items = Array.isArray(items) ? items.filter(item => item && item.id !== null) : [];
        return { ...orderItem, items };
      });
      res.json(formattedOrders);
    } catch (error) {
      console.error('Error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Create order
  app.post('/api/orders', async (req, res) => {
    const connection = await pool.getConnection();
    try {
      const { orderNumber, supplierName, supplierContact, orderDate, expectedDelivery, items, notes } = req.body;
      
      console.log('📦 Creating order:', { orderNumber, supplierName, itemCount: items?.length });
      
      if (!items || items.length === 0) {
        console.error('❌ Validation failed: No items');
        return res.status(400).json({ error: 'Order must have at least one item' });
      }
      
      if (!orderNumber || !supplierName) {
        console.error('❌ Validation failed: Missing required fields');
        return res.status(400).json({ error: 'Order number and supplier name are required' });
      }

      await connection.beginTransaction();

      const total = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);

      const [orderResult] = await connection.execute(
        `INSERT INTO orders (orderNumber, supplierName, supplierContact, orderDate, expectedDelivery, total, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          orderNumber,
          supplierName,
          supplierContact || null,
          orderDate || new Date().toISOString().split('T')[0],
          expectedDelivery || null,
          total,
          'Pending',
          notes || null,
        ]
      );

      const orderId = orderResult.insertId;

      for (const item of items) {
        const itemTotal = item.quantity * item.unitPrice;
        await connection.execute(
          `INSERT INTO order_items (orderId, productId, productName, quantity, unitPrice, total, received) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [orderId, item.productId || null, item.productName, item.quantity, item.unitPrice, itemTotal, 0]
        );
      }

      await connection.commit();

      const [newOrder] = await connection.execute(
        `SELECT o.*, JSON_ARRAYAGG(JSON_OBJECT('id', oi.id, 'productId', oi.productId, 'productName', oi.productName, 'quantity', oi.quantity, 'unitPrice', oi.unitPrice, 'total', oi.total, 'received', oi.received)) as items
        FROM orders o LEFT JOIN order_items oi ON o.id = oi.orderId WHERE o.id = ? GROUP BY o.id`,
        [orderId]
      );

      let items_formatted = newOrder[0].items;
      if (typeof items_formatted === 'string') items_formatted = JSON.parse(items_formatted);
      items_formatted = Array.isArray(items_formatted) ? items_formatted.filter(item => item && item.id !== null) : [];

      res.status(201).json({ ...newOrder[0], items: items_formatted });
    } catch (error) {
      await connection.rollback();
      console.error('❌ Order creation error:', error.message);
      console.error('Stack:', error.stack);
      res.status(500).json({ error: 'Internal server error: ' + error.message });
    } finally {
      connection.release();
    }
  });

  // Get single order
  app.get('/api/orders/:id', async (req, res) => {
    try {
      const orders = await query(
        `SELECT o.*, JSON_ARRAYAGG(JSON_OBJECT('id', oi.id, 'productId', oi.productId, 'productName', oi.productName, 'quantity', oi.quantity, 'unitPrice', oi.unitPrice, 'total', oi.total, 'received', oi.received)) as items
        FROM orders o LEFT JOIN order_items oi ON o.id = oi.orderId WHERE o.id = ? GROUP BY o.id`,
        [req.params.id]
      );

      if (orders.length === 0) return res.status(404).json({ error: 'Order not found' });

      let items = orders[0].items;
      if (typeof items === 'string') {
        try {
          items = JSON.parse(items);
        } catch (e) {
          items = [];
        }
      }
      items = Array.isArray(items) ? items.filter(item => item && item.id !== null) : [];
      res.json({ ...orders[0], items });
    } catch (error) {
      console.error('Error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Update order
  app.put('/api/orders/:id', async (req, res) => {
    const connection = await pool.getConnection();
    try {
      const { status, expectedDelivery, notes, items } = req.body;

      await connection.beginTransaction();

      const [existing] = await connection.execute('SELECT id, status FROM orders WHERE id = ?', [req.params.id]);
      if (existing.length === 0) {
        await connection.rollback();
        connection.release();
        return res.status(404).json({ error: 'Order not found' });
      }

      const updates = [];
      const params = [];

      if (status !== undefined) {
        updates.push('status = ?');
        params.push(status);

        if (status === 'Delivered') {
          await connection.execute('UPDATE order_items oi SET oi.received = oi.quantity WHERE oi.orderId = ?', [req.params.id]);

          const [orderItems] = await connection.execute(
            'SELECT productId, quantity FROM order_items WHERE orderId = ? AND productId IS NOT NULL',
            [req.params.id]
          );

          for (const item of orderItems) {
            await connection.execute('UPDATE products SET stock = stock + ? WHERE id = ?', [item.quantity, item.productId]);
          }
        }
      }

      if (expectedDelivery !== undefined) {
        updates.push('expectedDelivery = ?');
        params.push(expectedDelivery);
      }

      if (notes !== undefined) {
        updates.push('notes = ?');
        params.push(notes);
      }

      if (items && items.length > 0) {
        const total = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
        updates.push('total = ?');
        params.push(total);

        await connection.execute('DELETE FROM order_items WHERE orderId = ?', [req.params.id]);

        for (const item of items) {
          const itemTotal = item.quantity * item.unitPrice;
          await connection.execute(
            `INSERT INTO order_items (orderId, productId, productName, quantity, unitPrice, total, received) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [req.params.id, item.productId || null, item.productName, item.quantity, item.unitPrice, itemTotal, item.received || 0]
          );
        }
      }

      if (updates.length > 0) {
        params.push(req.params.id);
        await connection.execute(`UPDATE orders SET ${updates.join(', ')} WHERE id = ?`, params);
      }

      await connection.commit();

      const [updatedOrder] = await connection.execute(
        `SELECT o.*, JSON_ARRAYAGG(JSON_OBJECT('id', oi.id, 'productId', oi.productId, 'productName', oi.productName, 'quantity', oi.quantity, 'unitPrice', oi.unitPrice, 'total', oi.total, 'received', oi.received)) as items
        FROM orders o LEFT JOIN order_items oi ON o.id = oi.orderId WHERE o.id = ? GROUP BY o.id`,
        [req.params.id]
      );

      let items_formatted = updatedOrder[0].items;
      if (typeof items_formatted === 'string') items_formatted = JSON.parse(items_formatted);
      items_formatted = Array.isArray(items_formatted) ? items_formatted.filter(item => item && item.id !== null) : [];

      res.json({ ...updatedOrder[0], items: items_formatted });
    } catch (error) {
      await connection.rollback();
      console.error('Error:', error);
      res.status(500).json({ error: 'Internal server error' });
    } finally {
      connection.release();
    }
  });

  // Delete order
  app.delete('/api/orders/:id', async (req, res) => {
    try {
      const result = await query('DELETE FROM orders WHERE id = ?', [req.params.id]);
      if (result.affectedRows === 0) return res.status(404).json({ error: 'Order not found' });
      res.json({ message: 'Order deleted successfully' });
    } catch (error) {
      console.error('Error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // ==================== ANALYTICS API ====================

  app.get('/api/analytics', async (req, res) => {
    try {
      const { startDate, endDate, period } = req.query;
      let dateFilter = '';
      const params = [];

      if (startDate && endDate) {
        dateFilter = 'WHERE b.date BETWEEN ? AND ?';
        params.push(startDate, endDate);
      } else if (period) {
        const today = new Date().toISOString().split('T')[0];
        let startDateValue;

        switch (period) {
          case 'today':
            startDateValue = today;
            break;
          case 'week': {
            const weekAgo = new Date();
            weekAgo.setDate(weekAgo.getDate() - 7);
            startDateValue = weekAgo.toISOString().split('T')[0];
            break;
          }
          case 'month': {
            const monthAgo = new Date();
            monthAgo.setMonth(monthAgo.getMonth() - 1);
            startDateValue = monthAgo.toISOString().split('T')[0];
            break;
          }
          case 'year': {
            const yearAgo = new Date();
            yearAgo.setFullYear(yearAgo.getFullYear() - 1);
            startDateValue = yearAgo.toISOString().split('T')[0];
            break;
          }
        }
        if (startDateValue) {
          dateFilter = 'WHERE b.date BETWEEN ? AND ?';
          params.push(startDateValue, today);
        }
      }

      const [overallStats] = await query(
        `
        SELECT COUNT(b.id) as totalBills, COALESCE(SUM(b.total), 0) as totalRevenue,
          COALESCE(AVG(b.total), 0) as averageOrderValue, COALESCE(SUM(items.totalQuantity), 0) as totalItemsSold
        FROM bills b LEFT JOIN (SELECT billId, SUM(quantity) as totalQuantity FROM bill_items GROUP BY billId) items ON b.id = items.billId ${dateFilter}
      `,
        params
      );

      const salesByDate = await query(
        `
        SELECT DATE(b.date) as date, COUNT(b.id) as orders, SUM(b.total) as revenue
        FROM bills b ${dateFilter} GROUP BY DATE(b.date) ORDER BY date DESC LIMIT 30
      `,
        params
      );

      const salesByPayment = await query(
        `
        SELECT b.paymentMethod, COUNT(b.id) as count, SUM(b.total) as total
        FROM bills b ${dateFilter} GROUP BY b.paymentMethod ORDER BY total DESC
      `,
        params
      );

      const topProducts = await query(
        `
        SELECT bi.productName, bi.productId, SUM(bi.quantity) as totalQuantity, SUM(bi.total) as totalRevenue
        FROM bill_items bi INNER JOIN bills b ON bi.billId = b.id ${dateFilter}
        GROUP BY bi.productId, bi.productName ORDER BY totalQuantity DESC LIMIT 10
      `,
        params
      );

      const salesByCategory = await query(
        `
        SELECT COALESCE(p.category, 'Uncategorized') as category, SUM(bi.quantity) as totalQuantity, SUM(bi.total) as totalRevenue
        FROM bill_items bi INNER JOIN bills b ON bi.billId = b.id LEFT JOIN products p ON bi.productId = p.id ${dateFilter}
        GROUP BY p.category ORDER BY totalRevenue DESC
      `,
        params
      );

      const [inventoryStats] = await query(
        `
        SELECT COUNT(*) as totalProducts, SUM(stock) as totalStock, SUM(stock * cost) as stockValue,
          COUNT(CASE WHEN stock = 0 THEN 1 END) as outOfStock, COUNT(CASE WHEN stock <= minStock AND stock > 0 THEN 1 END) as lowStock
        FROM products
      `
      );

      const recentBills = await query(
        `
        SELECT b.id, b.customerName, b.date, b.total, b.paymentMethod, COUNT(bi.id) as itemCount
        FROM bills b LEFT JOIN bill_items bi ON b.id = bi.billId ${dateFilter}
        GROUP BY b.id ORDER BY b.created_at DESC LIMIT 5
      `,
        params
      );

      const [profitData] = await query(
        `
        SELECT COALESCE(SUM(bi.total), 0) as revenue, COALESCE(SUM(bi.quantity * p.cost), 0) as cost,
          COALESCE(SUM(bi.total) - SUM(bi.quantity * p.cost), 0) as profit
        FROM bill_items bi INNER JOIN bills b ON bi.billId = b.id LEFT JOIN products p ON bi.productId = p.id ${dateFilter}
      `,
        params
      );

      res.json({
        overview: {
          totalBills: overallStats.totalBills || 0,
          totalRevenue: parseFloat(overallStats.totalRevenue) || 0,
          averageOrderValue: parseFloat(overallStats.averageOrderValue) || 0,
          totalItemsSold: overallStats.totalItemsSold || 0,
          profit: parseFloat(profitData.profit) || 0,
          profitMargin: profitData.revenue > 0 ? ((profitData.profit / profitData.revenue) * 100).toFixed(2) : 0,
        },
        inventory: {
          totalProducts: inventoryStats.totalProducts || 0,
          totalStock: inventoryStats.totalStock || 0,
          stockValue: parseFloat(inventoryStats.stockValue) || 0,
          outOfStock: inventoryStats.outOfStock || 0,
          lowStock: inventoryStats.lowStock || 0,
        },
        salesByDate: salesByDate.map(row => ({ date: row.date, orders: row.orders, revenue: parseFloat(row.revenue) })),
        salesByPayment: salesByPayment.map(row => ({ method: row.paymentMethod, count: row.count, total: parseFloat(row.total) })),
        topProducts: topProducts.map(row => ({ id: row.productId, name: row.productName, quantity: row.totalQuantity, revenue: parseFloat(row.totalRevenue) })),
        salesByCategory: salesByCategory.map(row => ({ category: row.category, quantity: row.totalQuantity, revenue: parseFloat(row.totalRevenue) })),
        recentBills: recentBills.map(row => ({
          id: row.id,
          customer: row.customerName,
          date: row.date,
          total: parseFloat(row.total),
          paymentMethod: row.paymentMethod,
          items: row.itemCount,
        })),
      });
    } catch (error) {
      console.error('Error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  if (serveFrontend) {
    const distCandidates = [
      // electron-builder extraResources convention
      process.resourcesPath ? path.join(process.resourcesPath, 'dist') : null,
      // dev / fallback
      path.join(projectRoot, 'dist'),
    ].filter(Boolean);

    const distPath = distCandidates.find(p => {
      try {
        return fs.existsSync(path.join(p, 'index.html'));
      } catch {
        return false;
      }
    });

    if (distPath) {
      app.use(express.static(distPath));
      app.get('*', (req, res) => res.sendFile(path.join(distPath, 'index.html')));
    } else {
      console.warn('serveFrontend=true but dist/index.html not found; UI will not load');
    }
  }

  return new Promise((resolve, reject) => {
    const server = app.listen(port, () => {
      console.log(`🚀 Server running on http://localhost:${port}`);
      resolve({ app, server, pool, port });
    });

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`❌ Port ${port} is already in use. Please close other instances or use a different port.`);
        process.exit(1);
      } else {
        console.error('Server error:', err);
        reject(err);
      }
    });
  });
}
