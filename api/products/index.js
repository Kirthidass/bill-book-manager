import { query } from '../db.js';

export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    if (req.method === 'GET') {
      // Get all products with optional filters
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

      // Sorting
      const validSortColumns = ['name', 'price', 'stock', 'created_at', 'category'];
      const sortColumn = validSortColumns.includes(sortBy) ? sortBy : 'created_at';
      const sortOrder = order === 'asc' ? 'ASC' : 'DESC';
      sql += ` ORDER BY ${sortColumn} ${sortOrder}`;

      const products = await query(sql, params);
      return res.status(200).json(products);
    }

    if (req.method === 'POST') {
      // Add new product
      const { name, sku, category, unit, price, cost, stock, minStock } = req.body;

      if (!name) {
        return res.status(400).json({ error: 'Product name is required' });
      }

      const sql = `
        INSERT INTO products (name, sku, category, unit, price, cost, stock, minStock)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `;
      
      const result = await query(sql, [
        name,
        sku || null,
        category || null,
        unit || 'pcs',
        price || 0,
        cost || 0,
        stock || 0,
        minStock || 10
      ]);

      return res.status(201).json({
        id: result.insertId,
        message: 'Product created successfully'
      });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('Products API Error:', error);
    return res.status(500).json({ error: 'Internal server error', details: error.message });
  }
}
