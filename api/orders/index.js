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
      // Get all orders with optional filters
      const { startDate, endDate, status, sortBy, order } = req.query;
      
      let sql = `
        SELECT o.*, 
          JSON_ARRAYAGG(
            JSON_OBJECT(
              'id', oi.id,
              'productId', oi.productId,
              'productName', oi.productName,
              'quantity', oi.quantity,
              'unitPrice', oi.unitPrice,
              'total', oi.total,
              'received', oi.received
            )
          ) as items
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

      // Sorting
      const validSortColumns = ['orderDate', 'total', 'status', 'orderNumber', 'expectedDelivery'];
      const sortColumn = validSortColumns.includes(sortBy) ? sortBy : 'created_at';
      const sortOrder = order === 'asc' ? 'ASC' : 'DESC';
      sql += ` ORDER BY o.${sortColumn} ${sortOrder}`;

      const orders = await query(sql, params);
      
      // Parse items JSON
      const formattedOrders = orders.map(orderItem => ({
        ...orderItem,
        items: orderItem.items ? JSON.parse(orderItem.items).filter(item => item.id !== null) : []
      }));

      return res.status(200).json(formattedOrders);
    }

    if (req.method === 'POST') {
      // Create new order
      const { orderNumber, supplierName, supplierContact, orderDate, expectedDelivery, items, notes } = req.body;

      if (!items || items.length === 0) {
        return res.status(400).json({ error: 'Order must have at least one item' });
      }

      if (!orderNumber || !supplierName) {
        return res.status(400).json({ error: 'Order number and supplier name are required' });
      }

      const pool = getPool();
      const connection = await pool.getConnection();

      try {
        await connection.beginTransaction();

        // Calculate total
        const total = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);

        // Insert order
        const [orderResult] = await connection.execute(
          `INSERT INTO orders (orderNumber, supplierName, supplierContact, orderDate, expectedDelivery, total, status, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            orderNumber,
            supplierName,
            supplierContact || null,
            orderDate || new Date().toISOString().split('T')[0],
            expectedDelivery || null,
            total,
            'Pending',
            notes || null
          ]
        );

        const orderId = orderResult.insertId;

        // Insert order items
        for (const item of items) {
          const itemTotal = item.quantity * item.unitPrice;
          await connection.execute(
            `INSERT INTO order_items (orderId, productId, productName, quantity, unitPrice, total, received)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
              orderId,
              item.productId || null,
              item.productName,
              item.quantity,
              item.unitPrice,
              itemTotal,
              0
            ]
          );
        }

        await connection.commit();

        // Fetch the created order with items
        const [newOrder] = await connection.execute(
          `SELECT o.*, 
            JSON_ARRAYAGG(
              JSON_OBJECT(
                'id', oi.id,
                'productId', oi.productId,
                'productName', oi.productName,
                'quantity', oi.quantity,
                'unitPrice', oi.unitPrice,
                'total', oi.total,
                'received', oi.received
              )
            ) as items
          FROM orders o
          LEFT JOIN order_items oi ON o.id = oi.orderId
          WHERE o.id = ?
          GROUP BY o.id`,
          [orderId]
        );

        const formattedOrder = {
          ...newOrder[0],
          items: newOrder[0].items ? JSON.parse(newOrder[0].items).filter(item => item.id !== null) : []
        };

        return res.status(201).json(formattedOrder);
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('Orders API error:', error);
    return res.status(500).json({ error: error.message });
  }
}
