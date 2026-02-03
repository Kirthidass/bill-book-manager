import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

async function initializeDatabase() {
  console.log('🚀 Initializing Bill Book Manager Database...\n');

  const config = {
    host: process.env.TIDB_HOST,
    port: parseInt(process.env.TIDB_PORT) || 4000,
    user: process.env.TIDB_USER,
    password: process.env.TIDB_PASSWORD,
    ssl: {
      minVersion: 'TLSv1.2',
      rejectUnauthorized: true
    }
  };

  let connection;

  try {
    // Connect without database first
    connection = await mysql.createConnection(config);
    console.log('✅ Connected to TiDB Cloud');

    // Create database if not exists
    const dbName = process.env.TIDB_DATABASE || 'billbook_db';
    await connection.execute(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    console.log(`✅ Database '${dbName}' ready`);

    // Use the database
    await connection.execute(`USE \`${dbName}\``);

    // Drop existing tables to ensure fresh schema
    await connection.execute('DROP TABLE IF EXISTS bill_items');
    await connection.execute('DROP TABLE IF EXISTS bills');
    await connection.execute('DROP TABLE IF EXISTS order_items');
    await connection.execute('DROP TABLE IF EXISTS orders');
    await connection.execute('DROP TABLE IF EXISTS products');
    console.log('🗑️  Dropped existing tables');

    // Create products table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS products (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        sku VARCHAR(100) UNIQUE,
        category VARCHAR(100),
        unit VARCHAR(50) DEFAULT 'pcs',
        price DECIMAL(10, 2) DEFAULT 0,
        cost DECIMAL(10, 2) DEFAULT 0,
        stock INT DEFAULT 0,
        minStock INT DEFAULT 10,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_category (category),
        INDEX idx_stock (stock)
      )
    `);
    console.log('✅ Products table created');

    // Create bills table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS bills (
        id INT AUTO_INCREMENT PRIMARY KEY,
        customerName VARCHAR(255) DEFAULT 'Walk-in Customer',
        customerPhone VARCHAR(20),
        date DATE NOT NULL,
        total DECIMAL(10, 2) DEFAULT 0,
        paymentMethod VARCHAR(50) DEFAULT 'Cash',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_date (date),
        INDEX idx_payment (paymentMethod)
      )
    `);
    console.log('✅ Bills table created');

    // Create bill_items table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS bill_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        billId INT NOT NULL,
        productId INT,
        productName VARCHAR(255) NOT NULL,
        quantity INT NOT NULL DEFAULT 1,
        price DECIMAL(10, 2) NOT NULL DEFAULT 0,
        total DECIMAL(10, 2) NOT NULL DEFAULT 0,
        FOREIGN KEY (billId) REFERENCES bills(id) ON DELETE CASCADE,
        INDEX idx_billId (billId),
        INDEX idx_productId (productId)
      )
    `);
    console.log('✅ Bill Items table created');

    // Create orders table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS orders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        orderNumber VARCHAR(50) UNIQUE NOT NULL,
        supplierName VARCHAR(255) NOT NULL,
        supplierContact VARCHAR(100),
        orderDate DATE NOT NULL,
        expectedDelivery DATE,
        status VARCHAR(50) DEFAULT 'Pending',
        total DECIMAL(10, 2) DEFAULT 0,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_orderNumber (orderNumber),
        INDEX idx_status (status),
        INDEX idx_orderDate (orderDate)
      )
    `);
    console.log('✅ Orders table created');

    // Create order_items table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS order_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        orderId INT NOT NULL,
        productId INT,
        productName VARCHAR(255) NOT NULL,
        quantity INT NOT NULL DEFAULT 1,
        unitPrice DECIMAL(10, 2) NOT NULL DEFAULT 0,
        total DECIMAL(10, 2) NOT NULL DEFAULT 0,
        received INT DEFAULT 0,
        FOREIGN KEY (orderId) REFERENCES orders(id) ON DELETE CASCADE,
        INDEX idx_orderId (orderId),
        INDEX idx_productId (productId)
      )
    `);
    console.log('✅ Order Items table created');

    // Insert sample data
    console.log('\n📦 Adding sample products...');
    
    const sampleProducts = [
      ['Laptop', 'LAP-001', 'Electronics', 'pcs', 45999.00, 40000.00, 25, 5],
      ['Wireless Mouse', 'MOU-001', 'Electronics', 'pcs', 599.00, 400.00, 50, 10],
      ['USB Cable', 'USB-001', 'Accessories', 'pcs', 199.00, 100.00, 100, 20],
      ['Notebook', 'NB-001', 'Stationery', 'pcs', 49.00, 30.00, 200, 30],
      ['Pen Pack', 'PEN-001', 'Stationery', 'pack', 99.00, 60.00, 150, 25],
      ['Headphones', 'HP-001', 'Electronics', 'pcs', 1499.00, 1000.00, 30, 10],
      ['Phone Cover', 'PC-001', 'Accessories', 'pcs', 299.00, 150.00, 75, 15],
      ['Keyboard', 'KB-001', 'Electronics', 'pcs', 899.00, 600.00, 40, 10],
      ['Monitor Stand', 'MS-001', 'Accessories', 'pcs', 799.00, 500.00, 20, 5],
      ['Printer Paper', 'PP-001', 'Stationery', 'pack', 399.00, 300.00, 60, 15]
    ];

    for (const product of sampleProducts) {
      try {
        await connection.execute(
          `INSERT INTO products (name, sku, category, unit, price, cost, stock, minStock) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE name = name`,
          product
        );
      } catch (e) {
        // Skip duplicates
      }
    }
    console.log('✅ Sample products added');

    console.log('\n🧾 Adding sample bills...');
    
    // Add sample bills
    const dates = [
      new Date().toISOString().split('T')[0],
      new Date(Date.now() - 86400000).toISOString().split('T')[0],
      new Date(Date.now() - 172800000).toISOString().split('T')[0]
    ];

    const billsData = [
      ['John Doe', '9876543210', dates[0], 46797.00, 'UPI'],
      ['Jane Smith', '9876543211', dates[1], 1697.00, 'Card'],
      ['Walk-in Customer', null, dates[2], 498.00, 'Cash']
    ];

    for (const bill of billsData) {
      const [result] = await connection.execute(
        `INSERT INTO bills (customerName, customerPhone, date, total, paymentMethod) 
         VALUES (?, ?, ?, ?, ?)`,
        bill
      );
      
      const billId = result.insertId;
      
      // Add items to first bill
      if (billId === 1) {
        await connection.execute(
          `INSERT INTO bill_items (billId, productId, productName, quantity, price, total) VALUES (?, ?, ?, ?, ?, ?)`,
          [billId, 1, 'Laptop', 1, 45999.00, 45999.00]
        );
        await connection.execute(
          `INSERT INTO bill_items (billId, productId, productName, quantity, price, total) VALUES (?, ?, ?, ?, ?, ?)`,
          [billId, 2, 'Wireless Mouse', 1, 599.00, 599.00]
        );
        await connection.execute(
          `INSERT INTO bill_items (billId, productId, productName, quantity, price, total) VALUES (?, ?, ?, ?, ?, ?)`,
          [billId, 3, 'USB Cable', 1, 199.00, 199.00]
        );
      } else if (billId === 2) {
        await connection.execute(
          `INSERT INTO bill_items (billId, productId, productName, quantity, price, total) VALUES (?, ?, ?, ?, ?, ?)`,
          [billId, 6, 'Headphones', 1, 1499.00, 1499.00]
        );
        await connection.execute(
          `INSERT INTO bill_items (billId, productId, productName, quantity, price, total) VALUES (?, ?, ?, ?, ?, ?)`,
          [billId, 3, 'USB Cable', 1, 199.00, 199.00]
        );
      } else {
        await connection.execute(
          `INSERT INTO bill_items (billId, productId, productName, quantity, price, total) VALUES (?, ?, ?, ?, ?, ?)`,
          [billId, 4, 'Notebook', 5, 49.00, 245.00]
        );
        await connection.execute(
          `INSERT INTO bill_items (billId, productId, productName, quantity, price, total) VALUES (?, ?, ?, ?, ?, ?)`,
          [billId, 5, 'Pen Pack', 2, 99.00, 198.00]
        );
      }
    }
    console.log('✅ Sample bills added');

    console.log('\n📦 Adding sample orders...');
    
    // Add sample orders
    const orderDates = [
      new Date().toISOString().split('T')[0],
      new Date(Date.now() - 86400000 * 2).toISOString().split('T')[0],
      new Date(Date.now() - 86400000 * 5).toISOString().split('T')[0]
    ];

    const ordersData = [
      ['ORD-001', 'Tech Suppliers Inc', 'contact@techsuppliers.com', orderDates[0], new Date(Date.now() + 86400000 * 7).toISOString().split('T')[0], 'Pending', 'Urgent restock for laptops and accessories'],
      ['ORD-002', 'Stationery World', '9123456789', orderDates[1], new Date(Date.now() + 86400000 * 5).toISOString().split('T')[0], 'Shipped', 'Monthly stationery order'],
      ['ORD-003', 'Electronics Hub', 'sales@electronichub.com', orderDates[2], orderDates[0], 'Delivered', 'Headphones and keyboard stock']
    ];

    for (const order of ordersData) {
      const [result] = await connection.execute(
        `INSERT INTO orders (orderNumber, supplierName, supplierContact, orderDate, expectedDelivery, status, notes) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        order
      );
      
      const orderId = result.insertId;
      
      // Add items to first order
      if (orderId === 1) {
        await connection.execute(
          `INSERT INTO order_items (orderId, productId, productName, quantity, unitPrice, total, received) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [orderId, 1, 'Laptop', 10, 40000.00, 400000.00, 0]
        );
        await connection.execute(
          `INSERT INTO order_items (orderId, productId, productName, quantity, unitPrice, total, received) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [orderId, 2, 'Wireless Mouse', 20, 400.00, 8000.00, 0]
        );
        
        // Update order total
        await connection.execute(
          `UPDATE orders SET total = ? WHERE id = ?`,
          [408000.00, orderId]
        );
      } else if (orderId === 2) {
        await connection.execute(
          `INSERT INTO order_items (orderId, productId, productName, quantity, unitPrice, total, received) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [orderId, 4, 'Notebook', 100, 30.00, 3000.00, 50]
        );
        await connection.execute(
          `INSERT INTO order_items (orderId, productId, productName, quantity, unitPrice, total, received) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [orderId, 5, 'Pen Pack', 75, 60.00, 4500.00, 75]
        );
        
        await connection.execute(
          `UPDATE orders SET total = ? WHERE id = ?`,
          [7500.00, orderId]
        );
      } else {
        await connection.execute(
          `INSERT INTO order_items (orderId, productId, productName, quantity, unitPrice, total, received) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [orderId, 6, 'Headphones', 15, 1000.00, 15000.00, 15]
        );
        await connection.execute(
          `INSERT INTO order_items (orderId, productId, productName, quantity, unitPrice, total, received) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [orderId, 8, 'Keyboard', 10, 600.00, 6000.00, 10]
        );
        
        await connection.execute(
          `UPDATE orders SET total = ? WHERE id = ?`,
          [21000.00, orderId]
        );
      }
    }
    console.log('✅ Sample orders added');

    console.log('\n✨ Database initialization complete!');
    console.log('\n📌 Connection Details:');
    console.log(`   Host: ${process.env.TIDB_HOST}`);
    console.log(`   Database: ${dbName}`);
    console.log('\n🎉 You can now start the application!\n');

  } catch (error) {
    console.error('❌ Database initialization failed:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

initializeDatabase();
