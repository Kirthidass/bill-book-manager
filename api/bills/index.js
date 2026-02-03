import { query, getPool } from '../db.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    if (req.method === 'GET') {
      // Get all bills with optional filters
      const { startDate, endDate, paymentMethod, sortBy, order } = req.query;
      
      let sql = `
        SELECT b.*, 
          JSON_ARRAYAGG(
            JSON_OBJECT(
              'id', bi.id,
              'productId', bi.productId,
              'productName', bi.productName,
              'quantity', bi.quantity,
              'price', bi.price,
              'total', bi.total
            )
          ) as items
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

      // Sorting
      const validSortColumns = ['date', 'total', 'customerName', 'created_at'];
      const sortColumn = validSortColumns.includes(sortBy) ? sortBy : 'created_at';
      const sortOrder = order === 'asc' ? 'ASC' : 'DESC';
      sql += ` ORDER BY b.${sortColumn} ${sortOrder}`;

      const bills = await query(sql, params);
      
      // Parse items JSON
      const formattedBills = bills.map(bill => ({
        ...bill,
        items: bill.items ? JSON.parse(bill.items).filter(item => item.id !== null) : []
      }));

      return res.status(200).json(formattedBills);
    }

    if (req.method === 'POST') {
      // Create new bill
      const { customerName, customerPhone, date, items, paymentMethod } = req.body;

      if (!items || items.length === 0) {
        return res.status(400).json({ error: 'Bill must have at least one item' });
      }

      const pool = getPool();
      const connection = await pool.getConnection();

      try {
        await connection.beginTransaction();

        // Calculate total
        const total = items.reduce((sum, item) => sum + (item.quantity * item.price), 0);

        // Insert bill
        const [billResult] = await connection.execute(
          `INSERT INTO bills (customerName, customerPhone, date, total, paymentMethod)
           VALUES (?, ?, ?, ?, ?)`,
          [
            customerName || 'Walk-in Customer',
            customerPhone || null,
            date || new Date().toISOString().split('T')[0],
            total,
            paymentMethod || 'Cash'
          ]
        );

        const billId = billResult.insertId;

        // Insert bill items and update stock
        for (const item of items) {
          // Insert bill item
          await connection.execute(
            `INSERT INTO bill_items (billId, productId, productName, quantity, price, total)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [billId, item.productId, item.productName, item.quantity, item.price, item.quantity * item.price]
          );

          // Deduct from stock
          await connection.execute(
            'UPDATE products SET stock = stock - ? WHERE id = ?',
            [item.quantity, item.productId]
          );
        }

        await connection.commit();
        connection.release();

        return res.status(201).json({
          id: billId,
          total,
          message: 'Bill created successfully'
        });
      } catch (error) {
        await connection.rollback();
        connection.release();
        throw error;
      }
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('Bills API Error:', error);
    return res.status(500).json({ error: 'Internal server error', details: error.message });
  }
}
