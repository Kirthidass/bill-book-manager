import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { 
  TrendingUp, 
  TrendingDown, 
  Package, 
  FileText, 
  DollarSign,
  ShoppingCart,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react'
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts'
import { analyticsAPI, productsAPI } from '../services/api'
import { formatCurrency, formatNumber, formatDate } from '../utils/helpers'
import { PageLoader } from '../components/LoadingSpinner'
import { useToast } from '../components/Toaster'

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']

function StatCard({ title, value, subtitle, icon: Icon, trend, trendValue, color = 'primary' }) {
  const colors = {
    primary: 'bg-primary-50 text-primary-600',
    success: 'bg-emerald-50 text-emerald-600',
    warning: 'bg-amber-50 text-amber-600',
    danger: 'bg-red-50 text-red-600',
  }

  return (
    <div className="card">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-secondary-500">{title}</p>
          <p className="text-2xl font-bold text-secondary-900 mt-1">{value}</p>
          {subtitle && (
            <p className="text-sm text-secondary-500 mt-1">{subtitle}</p>
          )}
          {trend && (
            <div className={`flex items-center gap-1 mt-2 text-sm font-medium ${
              trend === 'up' ? 'text-emerald-600' : 'text-red-600'
            }`}>
              {trend === 'up' ? (
                <ArrowUpRight className="w-4 h-4" />
              ) : (
                <ArrowDownRight className="w-4 h-4" />
              )}
              {trendValue}
            </div>
          )}
        </div>
        <div className={`p-3 rounded-xl ${colors[color]}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  )
}

function Dashboard() {
  const [analytics, setAnalytics] = useState(null)
  const [lowStock, setLowStock] = useState([])
  const [loading, setLoading] = useState(true)
  const toast = useToast()

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      const [analyticsData, lowStockData] = await Promise.all([
        analyticsAPI.get({ period: 'month' }),
        productsAPI.getLowStock()
      ])
      setAnalytics(analyticsData)
      setLowStock(lowStockData)
    } catch (error) {
      toast.error('Failed to load dashboard data')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <PageLoader />
  }

  const { overview, inventory, salesByDate, salesByPayment, topProducts, recentBills } = analytics || {}

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-secondary-900">Dashboard</h1>
        <p className="text-secondary-500 mt-1">Welcome back! Here's what's happening with your business.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Revenue"
          value={formatCurrency(overview?.totalRevenue)}
          subtitle="This month"
          icon={DollarSign}
          color="success"
        />
        <StatCard
          title="Total Orders"
          value={formatNumber(overview?.totalBills)}
          subtitle="This month"
          icon={ShoppingCart}
          color="primary"
        />
        <StatCard
          title="Products Sold"
          value={formatNumber(overview?.totalItemsSold)}
          subtitle="This month"
          icon={Package}
          color="primary"
        />
        <StatCard
          title="Avg Order Value"
          value={formatCurrency(overview?.averageOrderValue)}
          subtitle="This month"
          icon={TrendingUp}
          color="success"
        />
      </div>

      {/* Alerts */}
      {(inventory?.lowStock > 0 || inventory?.outOfStock > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {inventory?.outOfStock > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-4">
              <div className="p-3 bg-red-100 rounded-xl">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-red-900">{inventory.outOfStock} Products Out of Stock</p>
                <p className="text-sm text-red-700">Restock these items to avoid lost sales</p>
              </div>
              <Link 
                to="/products?filter=outOfStock" 
                className="text-red-700 hover:text-red-800 font-medium text-sm flex items-center gap-1"
              >
                View <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}
          {inventory?.lowStock > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-4">
              <div className="p-3 bg-amber-100 rounded-xl">
                <AlertTriangle className="w-6 h-6 text-amber-600" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-amber-900">{inventory.lowStock} Products Low on Stock</p>
                <p className="text-sm text-amber-700">Consider restocking soon</p>
              </div>
              <Link 
                to="/products?filter=lowStock" 
                className="text-amber-700 hover:text-amber-800 font-medium text-sm flex items-center gap-1"
              >
                View <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales Chart */}
        <div className="lg:col-span-2 card">
          <h3 className="text-lg font-semibold text-secondary-900 mb-4">Sales Overview</h3>
          {salesByDate && salesByDate.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={[...salesByDate].reverse()}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis 
                  dataKey="date" 
                  tickFormatter={(value) => formatDate(value, 'dd MMM')}
                  stroke="#94a3b8"
                  fontSize={12}
                />
                <YAxis 
                  tickFormatter={(value) => `₹${value >= 1000 ? `${(value/1000).toFixed(0)}k` : value}`}
                  stroke="#94a3b8"
                  fontSize={12}
                />
                <Tooltip 
                  formatter={(value) => [formatCurrency(value), 'Revenue']}
                  labelFormatter={(label) => formatDate(label, 'dd MMM yyyy')}
                  contentStyle={{ 
                    borderRadius: '12px', 
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                  }}
                />
                <Area 
                  type="monotone" 
                  dataKey="revenue" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill="url(#colorRevenue)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-secondary-500">
              No sales data available
            </div>
          )}
        </div>

        {/* Payment Methods */}
        <div className="card">
          <h3 className="text-lg font-semibold text-secondary-900 mb-4">Payment Methods</h3>
          {salesByPayment && salesByPayment.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={salesByPayment}
                  dataKey="total"
                  nameKey="method"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {salesByPayment.map((entry, index) => (
                    <Cell key={entry.method} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => formatCurrency(value)} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-secondary-500">
              No payment data available
            </div>
          )}
        </div>
      </div>

      {/* Bottom Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Products */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-secondary-900">Top Selling Products</h3>
            <Link to="/reports" className="text-primary-600 hover:text-primary-700 text-sm font-medium">
              View All
            </Link>
          </div>
          {topProducts && topProducts.length > 0 ? (
            <div className="space-y-3">
              {topProducts.slice(0, 5).map((product, index) => (
                <div key={product.id} className="flex items-center gap-4 p-3 rounded-xl hover:bg-secondary-50 transition-colors">
                  <div className="w-8 h-8 bg-primary-100 text-primary-700 rounded-lg flex items-center justify-center font-semibold text-sm">
                    {index + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-secondary-900 truncate">{product.name}</p>
                    <p className="text-sm text-secondary-500">{product.quantity} units sold</p>
                  </div>
                  <p className="font-semibold text-secondary-900">{formatCurrency(product.revenue)}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-secondary-500 text-center py-8">No products sold yet</p>
          )}
        </div>

        {/* Recent Bills */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-secondary-900">Recent Bills</h3>
            <Link to="/billing" className="text-primary-600 hover:text-primary-700 text-sm font-medium">
              View All
            </Link>
          </div>
          {recentBills && recentBills.length > 0 ? (
            <div className="space-y-3">
              {recentBills.map((bill) => (
                <div key={bill.id} className="flex items-center gap-4 p-3 rounded-xl hover:bg-secondary-50 transition-colors">
                  <div className="w-10 h-10 bg-secondary-100 rounded-lg flex items-center justify-center">
                    <FileText className="w-5 h-5 text-secondary-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-secondary-900 truncate">{bill.customer}</p>
                    <p className="text-sm text-secondary-500">
                      {formatDate(bill.date)} • {bill.items} items
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-secondary-900">{formatCurrency(bill.total)}</p>
                    <p className="text-xs text-secondary-500">{bill.paymentMethod}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-secondary-500 text-center py-8">No bills created yet</p>
          )}
        </div>
      </div>

      {/* Inventory Summary */}
      <div className="card">
        <h3 className="text-lg font-semibold text-secondary-900 mb-4">Inventory Summary</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
          <div className="text-center">
            <p className="text-3xl font-bold text-secondary-900">{formatNumber(inventory?.totalProducts)}</p>
            <p className="text-sm text-secondary-500 mt-1">Total Products</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-secondary-900">{formatNumber(inventory?.totalStock)}</p>
            <p className="text-sm text-secondary-500 mt-1">Total Stock</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-secondary-900">{formatCurrency(inventory?.stockValue)}</p>
            <p className="text-sm text-secondary-500 mt-1">Stock Value</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-amber-600">{formatNumber(inventory?.lowStock)}</p>
            <p className="text-sm text-secondary-500 mt-1">Low Stock</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-red-600">{formatNumber(inventory?.outOfStock)}</p>
            <p className="text-sm text-secondary-500 mt-1">Out of Stock</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
