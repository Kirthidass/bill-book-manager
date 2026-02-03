import { query } from '../db.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const { id } = req.query;

  if (!id) {
    return res.status(400).json({ error: 'Product ID is required' });
  }

  try {
    if (req.method === 'GET') {
      const products = await query('SELECT * FROM products WHERE id = ?', [id]);
      
      if (products.length === 0) {
        return res.status(404).json({ error: 'Product not found' });
      }

      return res.status(200).json(products[0]);
    }

    if (req.method === 'PUT') {
      const { name, sku, category, unit, price, cost, stock, minStock } = req.body;

      if (!name) {
        return res.status(400).json({ error: 'Product name is required' });
      }

      const sql = `
        UPDATE products 
        SET name = ?, sku = ?, category = ?, unit = ?, 
            price = ?, cost = ?, stock = ?, minStock = ?
        WHERE id = ?
      `;

      const result = await query(sql, [
        name,
        sku || null,
        category || null,
        unit || 'pcs',
        price || 0,
        cost || 0,
        stock || 0,
        minStock || 10,
        id
      ]);

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Product not found' });
      }

      return res.status(200).json({ message: 'Product updated successfully' });
    }

    if (req.method === 'DELETE') {
      const result = await query('DELETE FROM products WHERE id = ?', [id]);
      
      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Product not found' });
      }

      return res.status(200).json({ message: 'Product deleted successfully' });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('Product API Error:', error);
    return res.status(500).json({ error: 'Internal server error', details: error.message });
  }
}
