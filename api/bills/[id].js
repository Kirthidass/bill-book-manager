import { query, getPool } from '../db.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const { id } = req.query;

  if (!id) {
    return res.status(400).json({ error: 'Bill ID is required' });
  }

  try {
    if (req.method === 'GET') {
      // Get single bill with items
      const bills = await query(
        `SELECT b.*, 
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
        WHERE b.id = ?
        GROUP BY b.id`,
        [id]
      );

      if (bills.length === 0) {
        return res.status(404).json({ error: 'Bill not found' });
      }

      const bill = {
        ...bills[0],
        items: bills[0].items ? JSON.parse(bills[0].items).filter(item => item.id !== null) : []
      };

      return res.status(200).json(bill);
    }

    if (req.method === 'DELETE') {
      const pool = getPool();
      const connection = await pool.getConnection();

      try {
        await connection.beginTransaction();

        // Get bill items first to restore stock
        const [items] = await connection.execute(
          'SELECT productId, quantity FROM bill_items WHERE billId = ?',
          [id]
        );

        // Restore stock for each item
        for (const item of items) {
          await connection.execute(
            'UPDATE products SET stock = stock + ? WHERE id = ?',
            [item.quantity, item.productId]
          );
        }

        // Delete bill (cascade will delete items)
        const [result] = await connection.execute(
          'DELETE FROM bills WHERE id = ?',
          [id]
        );

        if (result.affectedRows === 0) {
          await connection.rollback();
          connection.release();
          return res.status(404).json({ error: 'Bill not found' });
        }

        await connection.commit();
        connection.release();

        return res.status(200).json({ message: 'Bill deleted and stock restored' });
      } catch (error) {
        await connection.rollback();
        connection.release();
        throw error;
      }
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('Bill API Error:', error);
    return res.status(500).json({ error: 'Internal server error', details: error.message });
  }
}
