import { query, getPool } from '../db.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const { id } = req.query;

  if (!id) {
    return res.status(400).json({ error: 'Order ID is required' });
  }

  try {
    if (req.method === 'GET') {
      // Get single order with items
      const orders = await query(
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
        [id]
      );

      if (orders.length === 0) {
        return res.status(404).json({ error: 'Order not found' });
      }

      const formattedOrder = {
        ...orders[0],
        items: orders[0].items ? JSON.parse(orders[0].items).filter(item => item.id !== null) : []
      };

      return res.status(200).json(formattedOrder);
    }

    if (req.method === 'PUT') {
      // Update order
      const { status, expectedDelivery, notes, items } = req.body;

      const pool = getPool();
      const connection = await pool.getConnection();

      try {
        await connection.beginTransaction();

        // Check if order exists
        const [existing] = await connection.execute(
          'SELECT id, status FROM orders WHERE id = ?',
          [id]
        );

        if (existing.length === 0) {
          await connection.rollback();
          connection.release();
          return res.status(404).json({ error: 'Order not found' });
        }

        // Update order fields
        const updates = [];
        const params = [];

        if (status !== undefined) {
          updates.push('status = ?');
          params.push(status);

          // If status is changed to "Delivered", mark all items as fully received
          if (status === 'Delivered') {
            await connection.execute(
              'UPDATE order_items oi SET oi.received = oi.quantity WHERE oi.orderId = ?',
              [id]
            );

            // Update product stock for delivered items
            const [orderItems] = await connection.execute(
              'SELECT productId, quantity FROM order_items WHERE orderId = ? AND productId IS NOT NULL',
              [id]
            );

            for (const item of orderItems) {
              await connection.execute(
                'UPDATE products SET stock = stock + ? WHERE id = ?',
                [item.quantity, item.productId]
              );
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

        // Update items if provided
        if (items && items.length > 0) {
          const total = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
          updates.push('total = ?');
          params.push(total);

          // Delete existing items
          await connection.execute('DELETE FROM order_items WHERE orderId = ?', [id]);

          // Insert new items
          for (const item of items) {
            const itemTotal = item.quantity * item.unitPrice;
            await connection.execute(
              `INSERT INTO order_items (orderId, productId, productName, quantity, unitPrice, total, received)
               VALUES (?, ?, ?, ?, ?, ?, ?)`,
              [
                id,
                item.productId || null,
                item.productName,
                item.quantity,
                item.unitPrice,
                itemTotal,
                item.received || 0
              ]
            );
          }
        }

        if (updates.length > 0) {
          params.push(id);
          await connection.execute(
            `UPDATE orders SET ${updates.join(', ')} WHERE id = ?`,
            params
          );
        }

        await connection.commit();

        // Fetch updated order
        const [updatedOrder] = await connection.execute(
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
          [id]
        );

        const formattedOrder = {
          ...updatedOrder[0],
          items: updatedOrder[0].items ? JSON.parse(updatedOrder[0].items).filter(item => item.id !== null) : []
        };

        return res.status(200).json(formattedOrder);
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    }

    if (req.method === 'DELETE') {
      // Delete order (cascade will delete order_items)
      const result = await query('DELETE FROM orders WHERE id = ?', [id]);

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Order not found' });
      }

      return res.status(200).json({ message: 'Order deleted successfully' });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('Order API error:', error);
    return res.status(500).json({ error: error.message });
  }
}
