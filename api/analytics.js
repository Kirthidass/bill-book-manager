import { query } from './db.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { startDate, endDate, period } = req.query;
    
    // Build date filter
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
        case 'week':
          const weekAgo = new Date();
          weekAgo.setDate(weekAgo.getDate() - 7);
          startDateValue = weekAgo.toISOString().split('T')[0];
          break;
        case 'month':
          const monthAgo = new Date();
          monthAgo.setMonth(monthAgo.getMonth() - 1);
          startDateValue = monthAgo.toISOString().split('T')[0];
          break;
        case 'year':
          const yearAgo = new Date();
          yearAgo.setFullYear(yearAgo.getFullYear() - 1);
          startDateValue = yearAgo.toISOString().split('T')[0];
          break;
        default:
          startDateValue = null;
      }

      if (startDateValue) {
        dateFilter = 'WHERE b.date BETWEEN ? AND ?';
        params.push(startDateValue, today);
      }
    }

    // Get overall statistics
    const [overallStats] = await query(`
      SELECT 
        COUNT(DISTINCT b.id) as totalBills,
        COALESCE(SUM(b.total), 0) as totalRevenue,
        COALESCE(AVG(b.total), 0) as averageOrderValue,
        COALESCE(SUM(bi.quantity), 0) as totalItemsSold
      FROM bills b
      LEFT JOIN bill_items bi ON b.id = bi.billId
      ${dateFilter}
    `, params);

    // Get sales by date
    const salesByDate = await query(`
      SELECT 
        DATE(b.date) as date,
        COUNT(b.id) as orders,
        SUM(b.total) as revenue
      FROM bills b
      ${dateFilter}
      GROUP BY DATE(b.date)
      ORDER BY date DESC
      LIMIT 30
    `, params);

    // Get sales by payment method
    const salesByPayment = await query(`
      SELECT 
        b.paymentMethod,
        COUNT(b.id) as count,
        SUM(b.total) as total
      FROM bills b
      ${dateFilter}
      GROUP BY b.paymentMethod
      ORDER BY total DESC
    `, params);

    // Get top selling products
    const topProducts = await query(`
      SELECT 
        bi.productName,
        bi.productId,
        SUM(bi.quantity) as totalQuantity,
        SUM(bi.total) as totalRevenue
      FROM bill_items bi
      INNER JOIN bills b ON bi.billId = b.id
      ${dateFilter}
      GROUP BY bi.productId, bi.productName
      ORDER BY totalQuantity DESC
      LIMIT 10
    `, params);

    // Get sales by category
    const salesByCategory = await query(`
      SELECT 
        COALESCE(p.category, 'Uncategorized') as category,
        SUM(bi.quantity) as totalQuantity,
        SUM(bi.total) as totalRevenue
      FROM bill_items bi
      INNER JOIN bills b ON bi.billId = b.id
      LEFT JOIN products p ON bi.productId = p.id
      ${dateFilter}
      GROUP BY p.category
      ORDER BY totalRevenue DESC
    `, params);

    // Get inventory stats
    const [inventoryStats] = await query(`
      SELECT 
        COUNT(*) as totalProducts,
        SUM(stock) as totalStock,
        SUM(stock * cost) as stockValue,
        COUNT(CASE WHEN stock = 0 THEN 1 END) as outOfStock,
        COUNT(CASE WHEN stock <= minStock AND stock > 0 THEN 1 END) as lowStock
      FROM products
    `);

    // Get recent bills
    const recentBills = await query(`
      SELECT 
        b.id,
        b.customerName,
        b.date,
        b.total,
        b.paymentMethod,
        COUNT(bi.id) as itemCount
      FROM bills b
      LEFT JOIN bill_items bi ON b.id = bi.billId
      ${dateFilter}
      GROUP BY b.id
      ORDER BY b.created_at DESC
      LIMIT 5
    `, params);

    // Calculate profit (if cost data available)
    const [profitData] = await query(`
      SELECT 
        COALESCE(SUM(bi.total), 0) as revenue,
        COALESCE(SUM(bi.quantity * p.cost), 0) as cost,
        COALESCE(SUM(bi.total) - SUM(bi.quantity * p.cost), 0) as profit
      FROM bill_items bi
      INNER JOIN bills b ON bi.billId = b.id
      LEFT JOIN products p ON bi.productId = p.id
      ${dateFilter}
    `, params);

    return res.status(200).json({
      overview: {
        totalBills: overallStats.totalBills || 0,
        totalRevenue: parseFloat(overallStats.totalRevenue) || 0,
        averageOrderValue: parseFloat(overallStats.averageOrderValue) || 0,
        totalItemsSold: overallStats.totalItemsSold || 0,
        profit: parseFloat(profitData.profit) || 0,
        profitMargin: profitData.revenue > 0 
          ? ((profitData.profit / profitData.revenue) * 100).toFixed(2) 
          : 0
      },
      inventory: {
        totalProducts: inventoryStats.totalProducts || 0,
        totalStock: inventoryStats.totalStock || 0,
        stockValue: parseFloat(inventoryStats.stockValue) || 0,
        outOfStock: inventoryStats.outOfStock || 0,
        lowStock: inventoryStats.lowStock || 0
      },
      salesByDate: salesByDate.map(row => ({
        date: row.date,
        orders: row.orders,
        revenue: parseFloat(row.revenue)
      })),
      salesByPayment: salesByPayment.map(row => ({
        method: row.paymentMethod,
        count: row.count,
        total: parseFloat(row.total)
      })),
      topProducts: topProducts.map(row => ({
        id: row.productId,
        name: row.productName,
        quantity: row.totalQuantity,
        revenue: parseFloat(row.totalRevenue)
      })),
      salesByCategory: salesByCategory.map(row => ({
        category: row.category,
        quantity: row.totalQuantity,
        revenue: parseFloat(row.totalRevenue)
      })),
      recentBills: recentBills.map(row => ({
        id: row.id,
        customer: row.customerName,
        date: row.date,
        total: parseFloat(row.total),
        paymentMethod: row.paymentMethod,
        items: row.itemCount
      }))
    });
  } catch (error) {
    console.error('Analytics API Error:', error);
    return res.status(500).json({ error: 'Internal server error', details: error.message });
  }
}
