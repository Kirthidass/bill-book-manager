# Bill Book Manager - Complete Business Management System

A professional desktop application for inventory, billing, and order management built with Electron, React, Express.js, and TiDB Cloud database. Perfect for small to medium businesses.

![Bill Book Manager](https://img.shields.io/badge/version-1.0.0-blue.svg)
![License](https://img.shields.io/badge/license-ISC-green.svg)

## ✨ Features

### 📦 Product Management
- Add, edit, and delete products
- Track SKU, categories, and units
- Manage pricing (selling price & cost)
- Real-time stock tracking
- Minimum stock level configuration
- Low stock and out-of-stock alerts
- Automatic inventory notifications

### 🛒 Order Management (NEW!)
- Create and track supplier orders
- Multi-item order support
- Order status tracking (Pending → Shipped → Delivered)
- Supplier contact management
- Expected delivery date tracking
- Automatic stock updates on delivery
- SMS notifications on status changes
- Order search and filtering

### 🧾 Billing System
- Create and manage invoices/bills
- Multiple items per bill
- Customer information management
- Multiple payment methods (Cash, Card, UPI, Bank Transfer)
- Automatic stock deduction
- Bill deletion with stock restoration
- Print-ready bill format

### 📊 Analytics & Reporting
- Interactive sales dashboard
- Revenue tracking with charts
- Product performance metrics
- Sales by payment method
- Category-wise analysis
- Date range filtering
- Inventory statistics
- Real-time alerts

### 💬 SMS Notifications
- Order confirmation SMS
- Status update notifications
- Customizable message templates
- Mock implementation (ready for Twilio/AWS SNS/MSG91 integration)

## 🛠️ Tech Stack

- **Frontend:** React 18, Tailwind CSS, Recharts, React Router
- **Backend:** Express.js, Node.js
- **Desktop:** Electron 33
- **Database:** TiDB Cloud (MySQL-compatible, serverless)
- **Build Tool:** Vite 5
- **Icons:** Lucide React
- **Deployment:** Electron Builder (Windows executable)

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ installed
- TiDB Cloud account ([Sign up free](https://tidbcloud.com/))
- Git
- Windows OS (for building .exe)

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd billbook-manager
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure TiDB Cloud

1. Log in to [TiDB Cloud Console](https://tidbcloud.com/)
2. Create a new cluster (Serverless tier is free)
3. Get your connection details:
   - Host
   - Port (usually 4000)
   - Username
   - Password

### 4. Set Up Environment Variables

Create a `.env` file in the root directory:

```env
TIDB_HOST=your-tidb-host.tidbcloud.com
TIDB_PORT=4000
TIDB_USER=your_username
TIDB_PASSWORD=your_password
TIDB_DATABASE=billbook_db
```

### 5. Initialize Database

```bash
npm run init-db
```

This creates the required tables (products, bills, orders) and adds sample data.

### 6. Start Desktop Application

**Recommended (Clean Start):**
```bash
npm run start
```
This automatically cleans up ports and starts the app.

**Manual Start:**
```bash
npm run desktop:dev
```

The Electron app will launch automatically with:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

### 7. Build Windows Executable

```bash
npm run dist:win
```

The executable will be created in: `release/win-unpacked/Bill Book Manager.exe`

## 📖 Usage Guide

### Managing Products
1. Navigate to **Products** section
2. Click **Add Product** button
3. Fill in product details (name, SKU, category, price, stock, min stock)
4. Click **Save** to create the product
5. Edit or delete products using action buttons on each card
6. Monitor inventory alerts in the notification bell icon

### Creating Orders
1. Go to **Orders** section
2. Click **New Order**
3. Enter order details:
   - Order number (e.g., ORD-001)
   - Supplier name
   - Supplier contact (phone for SMS notifications)
   - Order date and expected delivery
4. Add order items:
   - Select product from dropdown
   - Enter quantity and unit price
   - Add multiple items as needed
5. Review total amount
6. Click **Create Order**
7. Track order status (Pending → Shipped → Delivered)
8. SMS notifications sent automatically on status changes

### Creating Bills
1. Navigate to **Billing** section
2. Click **New Bill**
3. Enter customer information
4. Add products to the bill:
   - Select product from dropdown
   - Quantity auto-adjusts stock
5. Choose payment method
6. Click **Save Bill**
7. Stock is automatically deducted

### Viewing Analytics
1. Go to **Dashboard** or **Reports** section
2. View sales metrics, charts, and statistics
3. Filter by date range or period
4. Analyze product performance and revenue trends
5. Monitor inventory status

### SMS Notifications Setup (Production)
The app includes mock SMS implementation. To enable real SMS:

1. Choose SMS provider (Twilio, AWS SNS, MSG91, Fast2SMS)
2. Edit `src/services/sms.js`
3. Uncomment and configure API integration
4. Add API credentials to `.env` file
5. Test with real phone numbers

## 🚀 Deployment

### Desktop Distribution
The app is built as a standalone Windows executable:

- No internet required (except for database connection)
- Runs on Windows 10/11
- Portable installation
- Auto-updates can be configured with electron-updater

### Option 2: Deploy via GitHub

1. Push your code to GitHub
2. Connect your repo to Vercel
3. Configure environment variables in Vercel Dashboard
4. Deploy automatically on push

### Environment Variables for Vercel

Add these in your Vercel project settings:

| Variable | Description |
|----------|-------------|
| `TIDB_HOST` | TiDB Cloud hostname |
| `TIDB_PORT` | TiDB port (default: 4000) |
| `TIDB_USER` | Database username |
| `TIDB_PASSWORD` | Database password |
| `TIDB_DATABASE` | Database name |

## 📁 Project Structure

```
billbook-manager/
├── api/                    # Vercel Serverless Functions
│   ├── db.js              # Database connection
│   ├── analytics.js       # Analytics API
│   ├── categories.js      # Categories API
│   ├── products/          # Products CRUD
│   │   ├── index.js
│   │   ├── [id].js
│   │   └── alerts/
│   │       ├── low-stock.js
│   │       └── out-of-stock.js
│   └── bills/             # Bills CRUD
│       ├── index.js
│       └── [id].js
├── src/                   # React Frontend
│   ├── components/        # Reusable components
│   ├── pages/            # Page components
│   ├── services/         # API services
│   ├── utils/            # Utility functions
│   ├── App.jsx           # Main App component
│   └── main.jsx          # Entry point
├── server/               # Local development server
│   ├── index.js          # Express server
│   └── init-db.js        # Database initialization
├── public/               # Static assets
├── index.html            # HTML template
├── package.json          # Dependencies
├── vite.config.js        # Vite configuration
├── tailwind.config.js    # Tailwind configuration
└── vercel.json           # Vercel configuration
```

## 🔌 API Endpoints

### Products

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/products` | Get all products |
| POST | `/api/products` | Create product |
| GET | `/api/products/:id` | Get product by ID |
| PUT | `/api/products/:id` | Update product |
| DELETE | `/api/products/:id` | Delete product |
| GET | `/api/products/alerts/low-stock` | Low stock products |
| GET | `/api/products/alerts/out-of-stock` | Out of stock products |

### Bills

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/bills` | Get all bills |
| POST | `/api/bills` | Create bill |
| GET | `/api/bills/:id` | Get bill by ID |
| DELETE | `/api/bills/:id` | Delete bill |

### Analytics

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/analytics` | Get sales analytics |

### Query Parameters

**Products:**
- `category` - Filter by category
- `search` - Search by name/SKU
- `sortBy` - Sort field (name, price, stock, category, created_at)
- `order` - Sort order (asc, desc)

**Bills:**
- `startDate` - Filter from date
- `endDate` - Filter to date
- `paymentMethod` - Filter by payment method
- `sortBy` - Sort field (date, total, customerName, created_at)
- `order` - Sort order (asc, desc)

**Analytics:**
- `period` - Predefined period (today, week, month, year)
- `startDate` - Custom start date
- `endDate` - Custom end date

## 🗄️ Database Schema

### Products Table
```sql
CREATE TABLE products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  sku VARCHAR(100) UNIQUE,
  category VARCHAR(100),
  unit VARCHAR(50) DEFAULT 'pcs',
  price DECIMAL(10, 2) DEFAULT 0,
  cost DECIMAL(10, 2) DEFAULT 0,
  stock INT DEFAULT 0,
  minStock INT DEFAULT 10,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Bills Table
```sql
CREATE TABLE bills (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customerName VARCHAR(255),
  customerPhone VARCHAR(20),
  date DATE NOT NULL,
  total DECIMAL(10, 2) DEFAULT 0,
  paymentMethod VARCHAR(50) DEFAULT 'Cash',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Bill Items Table
```sql
CREATE TABLE bill_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  billId INT NOT NULL,
  productId INT,
  productName VARCHAR(255) NOT NULL,
  quantity INT DEFAULT 1,
  price DECIMAL(10, 2) DEFAULT 0,
  total DECIMAL(10, 2) DEFAULT 0,
  FOREIGN KEY (billId) REFERENCES bills(id) ON DELETE CASCADE
);
```

## 🐛 Troubleshooting

### Port Already in Use Error
**Problem:** Error: listen EADDRINUSE: address already in use ::5000

**Solution:**
```bash
# Use the clean start script
npm run start

# Or manually kill processes
Get-Process | Where-Object {$_.ProcessName -match "node|electron"} | Stop-Process -Force
```

### App Won't Start
**Problem:** Electron app closes immediately or shows errors

**Solution:**
1. Ensure ports 3000 and 5000 are free
2. Kill all node/electron processes
3. Check TiDB credentials in `.env` file
4. Run database initialization: `npm run init-db`
5. Use clean start: `npm run start`

### Database Connection Error
**Problem:** Cannot connect to TiDB Cloud

**Solution:**
1. Verify `.env` file exists and has correct credentials
2. Check TiDB Cloud cluster is running
3. Verify SSL settings in `server/start.js`
4. Test connection with: `npm run init-db`

### SMS Not Sending
**Problem:** SMS notifications not working

**Solution:**
- SMS is currently mocked for development
- Check console for SMS logs
- To enable real SMS, integrate Twilio/AWS SNS in `src/services/sms.js`
- Add API credentials to configuration

### Build Errors
**Problem:** electron-builder fails with symbolic link errors

**Solution:**
- These warnings are non-critical (macOS files)
- Executable still builds successfully
- Check `release/win-unpacked/` folder for output

### Stock Not Updating
**Problem:** Product stock doesn't update after creating bill/order

**Solution:**
1. Check product has valid ID
2. Verify database triggers are working
3. Check console for API errors
4. Ensure order status is "Delivered" for stock updates

## 📋 Development Tips

### Recommended VS Code Extensions
- ESLint
- Prettier
- Tailwind CSS IntelliSense
- Thunder Client (API testing)

### Development Workflow
1. Always use `npm run start` for clean startup
2. Check console for any warnings
3. Test all CRUD operations after changes
4. Rebuild after modifying Electron main process
5. Run `npm run init-db` if database schema changes

### Performance Optimization
- Database indexes on frequently queried fields
- React memo for expensive components
- Lazy loading for routes
- Optimized bundle with Vite code splitting

## 🎨 Screenshots

The application includes:
- **Dashboard** - Overview with stats, charts, and recent activity
- **Products** - Full CRUD with filtering and sorting
- **Orders** - Supplier order management with status tracking
- **Billing** - Create invoices with product search
- **Reports** - Detailed analytics with date filtering
- **Notifications** - Real-time inventory alerts

## 🔐 Security

- Environment variables for sensitive data
- SSL/TLS encryption for database connections  
- Parameterized SQL queries (SQL injection prevention)
- CORS configuration for API security
- Context isolation in Electron
- Secure IPC communication

## 🚀 Future Enhancements

- [ ] PDF invoice generation
- [ ] Email notifications
- [ ] Multi-user support with authentication
- [ ] Barcode scanner integration
- [ ] Mobile app version
- [ ] Cloud backup and sync
- [ ] Advanced reporting and forecasting
- [ ] Multi-language support

## 📜 License

ISC License

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 💬 Support

For support, email your-email@example.com or open an issue in the GitHub repository.

## 📞 Contact

Project Link: [https://github.com/yourusername/bill-book-manager](https://github.com/yourusername/bill-book-manager)

---

**Built with ❤️ for small businesses**
