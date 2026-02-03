import { useState, useEffect } from 'react'
import { 
  Calendar, 
  TrendingUp, 
  DollarSign, 
  Package, 
  ShoppingCart,
  Download,
  Filter,
  BarChart2,
  PieChart as PieChartIcon
} from 'lucide-react'
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line
} from 'recharts'
import { analyticsAPI } from '../services/api'
import { formatCurrency, formatNumber, formatDate } from '../utils/helpers'
import { PageLoader } from '../components/LoadingSpinner'
import { useToast } from '../components/Toaster'

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16']

function StatCard({ title, value, subtitle, icon: Icon, color = 'primary' }) {
  const colors = {
    primary: 'bg-primary-50 text-primary-600',
    success: 'bg-emerald-50 text-emerald-600',
    warning: 'bg-amber-50 text-amber-600',
    danger: 'bg-red-50 text-red-600',
    purple: 'bg-purple-50 text-purple-600',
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
        </div>
        <div className={`p-3 rounded-xl ${colors[color]}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  )
}

function Reports() {
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState('month')
  const [dateRange, setDateRange] = useState({ start: '', end: '' })
  const [activeChart, setActiveChart] = useState('revenue')
  const toast = useToast()

  useEffect(() => {
    loadData()
  }, [period, dateRange])

  async function loadData() {
    try {
      setLoading(true)
      const params = dateRange.start && dateRange.end 
        ? { startDate: dateRange.start, endDate: dateRange.end }
        : { period }
      const data = await analyticsAPI.get(params)
      setAnalytics(data)
    } catch (error) {
      toast.error('Failed to load analytics')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  function handlePeriodChange(newPeriod) {
    setPeriod(newPeriod)
    setDateRange({ start: '', end: '' })
  }

  function handleDateChange(field, value) {
    setDateRange(prev => ({ ...prev, [field]: value }))
  }

  function exportData() {
    if (!analytics) return

    const csvContent = [
      ['Sales Report'],
      ['Generated on:', new Date().toLocaleString()],
      [''],
      ['Overview'],
      ['Total Bills', analytics.overview.totalBills],
      ['Total Revenue', analytics.overview.totalRevenue],
      ['Average Order Value', analytics.overview.averageOrderValue],
      ['Total Items Sold', analytics.overview.totalItemsSold],
      ['Profit', analytics.overview.profit],
      [''],
      ['Sales by Date'],
      ['Date', 'Orders', 'Revenue'],
      ...analytics.salesByDate.map(row => [row.date, row.orders, row.revenue]),
      [''],
      ['Top Products'],
      ['Product', 'Quantity', 'Revenue'],
      ...analytics.topProducts.map(row => [row.name, row.quantity, row.revenue]),
    ]

    const csv = csvContent.map(row => Array.isArray(row) ? row.join(',') : row).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `sales-report-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Report exported successfully')
  }

  if (loading) {
    return <PageLoader />
  }

  const { overview, inventory, salesByDate, salesByPayment, topProducts, salesByCategory } = analytics || {}

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Reports & Analytics</h1>
          <p className="text-secondary-500 mt-1">Detailed insights into your business performance</p>
        </div>
        <button onClick={exportData} className="btn-secondary">
          <Download className="w-5 h-5" />
          Export Report
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
          <div className="flex flex-wrap gap-2">
            {['today', 'week', 'month', 'year'].map(p => (
              <button
                key={p}
                onClick={() => handlePeriodChange(p)}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  period === p && !dateRange.start
                    ? 'bg-primary-600 text-white'
                    : 'bg-secondary-100 text-secondary-600 hover:bg-secondary-200'
                }`}
              >
                {p.charAt(0).toUpperCase() + p.slice(1)}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-secondary-400" />
            <input
              type="date"
              value={dateRange.start}
              onChange={(e) => handleDateChange('start', e.target.value)}
              className="input-field w-auto"
            />
            <span className="text-secondary-400">to</span>
            <input
              type="date"
              value={dateRange.end}
              onChange={(e) => handleDateChange('end', e.target.value)}
              className="input-field w-auto"
            />
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Revenue"
          value={formatCurrency(overview?.totalRevenue)}
          icon={DollarSign}
          color="success"
        />
        <StatCard
          title="Total Orders"
          value={formatNumber(overview?.totalBills)}
          icon={ShoppingCart}
          color="primary"
        />
        <StatCard
          title="Net Profit"
          value={formatCurrency(overview?.profit)}
          subtitle={`${overview?.profitMargin}% margin`}
          icon={TrendingUp}
          color="purple"
        />
        <StatCard
          title="Avg Order Value"
          value={formatCurrency(overview?.averageOrderValue)}
          icon={Package}
          color="warning"
        />
      </div>

      {/* Main Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Chart */}
        <div className="lg:col-span-2 card">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-secondary-900">Sales Trend</h3>
            <div className="flex gap-2">
              <button
                onClick={() => setActiveChart('revenue')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  activeChart === 'revenue'
                    ? 'bg-primary-100 text-primary-700'
                    : 'text-secondary-500 hover:bg-secondary-100'
                }`}
              >
                Revenue
              </button>
              <button
                onClick={() => setActiveChart('orders')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  activeChart === 'orders'
                    ? 'bg-primary-100 text-primary-700'
                    : 'text-secondary-500 hover:bg-secondary-100'
                }`}
              >
                Orders
              </button>
            </div>
          </div>
          {salesByDate && salesByDate.length > 0 ? (
            <ResponsiveContainer width="100%" height={350}>
              <AreaChart data={[...salesByDate].reverse()}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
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
                  tickFormatter={(value) => 
                    activeChart === 'revenue' 
                      ? `₹${value >= 1000 ? `${(value/1000).toFixed(0)}k` : value}`
                      : value
                  }
                  stroke="#94a3b8"
                  fontSize={12}
                />
                <Tooltip 
                  formatter={(value) => [
                    activeChart === 'revenue' ? formatCurrency(value) : value,
                    activeChart === 'revenue' ? 'Revenue' : 'Orders'
                  ]}
                  labelFormatter={(label) => formatDate(label, 'dd MMM yyyy')}
                  contentStyle={{ 
                    borderRadius: '12px', 
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                  }}
                />
                <Area 
                  type="monotone" 
                  dataKey={activeChart === 'revenue' ? 'revenue' : 'orders'} 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill="url(#colorValue)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[350px] flex items-center justify-center text-secondary-500">
              No data available for this period
            </div>
          )}
        </div>

        {/* Payment Methods Pie Chart */}
        <div className="card">
          <h3 className="text-lg font-semibold text-secondary-900 mb-6">Payment Methods</h3>
          {salesByPayment && salesByPayment.length > 0 ? (
            <ResponsiveContainer width="100%" height={350}>
              <PieChart>
                <Pie
                  data={salesByPayment}
                  dataKey="total"
                  nameKey="method"
                  cx="50%"
                  cy="45%"
                  outerRadius={100}
                  label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}
                >
                  {salesByPayment.map((entry, index) => (
                    <Cell key={entry.method} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => formatCurrency(value)} />
                <Legend 
                  verticalAlign="bottom" 
                  height={50}
                  formatter={(value) => <span className="text-secondary-700">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[350px] flex items-center justify-center text-secondary-500">
              No payment data available
            </div>
          )}
        </div>
      </div>

      {/* Category & Products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales by Category */}
        <div className="card">
          <h3 className="text-lg font-semibold text-secondary-900 mb-6">Sales by Category</h3>
          {salesByCategory && salesByCategory.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={salesByCategory} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis 
                  type="number" 
                  tickFormatter={(value) => `₹${value >= 1000 ? `${(value/1000).toFixed(0)}k` : value}`}
                  stroke="#94a3b8"
                  fontSize={12}
                />
                <YAxis 
                  type="category" 
                  dataKey="category" 
                  width={100}
                  stroke="#94a3b8"
                  fontSize={12}
                />
                <Tooltip 
                  formatter={(value, name) => [
                    name === 'revenue' ? formatCurrency(value) : value,
                    name === 'revenue' ? 'Revenue' : 'Quantity'
                  ]}
                  contentStyle={{ 
                    borderRadius: '12px', 
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                  }}
                />
                <Bar dataKey="revenue" fill="#3b82f6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-secondary-500">
              No category data available
            </div>
          )}
        </div>

        {/* Top Selling Products */}
        <div className="card">
          <h3 className="text-lg font-semibold text-secondary-900 mb-6">Top Selling Products</h3>
          {topProducts && topProducts.length > 0 ? (
            <div className="space-y-4">
              {topProducts.slice(0, 8).map((product, index) => {
                const maxRevenue = Math.max(...topProducts.map(p => p.revenue))
                const percentage = (product.revenue / maxRevenue) * 100
                
                return (
                  <div key={product.id} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="w-6 h-6 bg-primary-100 text-primary-700 rounded-lg flex items-center justify-center text-sm font-semibold">
                          {index + 1}
                        </span>
                        <span className="font-medium text-secondary-900 truncate max-w-[200px]">
                          {product.name}
                        </span>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-secondary-900">{formatCurrency(product.revenue)}</p>
                        <p className="text-xs text-secondary-500">{product.quantity} sold</p>
                      </div>
                    </div>
                    <div className="h-2 bg-secondary-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-primary-500 to-primary-600 rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-secondary-500">
              No product data available
            </div>
          )}
        </div>
      </div>

      {/* Inventory Overview */}
      <div className="card">
        <h3 className="text-lg font-semibold text-secondary-900 mb-6">Inventory Overview</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
          <div className="text-center p-4 bg-secondary-50 rounded-xl">
            <p className="text-3xl font-bold text-secondary-900">{formatNumber(inventory?.totalProducts)}</p>
            <p className="text-sm text-secondary-500 mt-1">Total Products</p>
          </div>
          <div className="text-center p-4 bg-secondary-50 rounded-xl">
            <p className="text-3xl font-bold text-secondary-900">{formatNumber(inventory?.totalStock)}</p>
            <p className="text-sm text-secondary-500 mt-1">Total Stock</p>
          </div>
          <div className="text-center p-4 bg-emerald-50 rounded-xl">
            <p className="text-3xl font-bold text-emerald-600">{formatCurrency(inventory?.stockValue)}</p>
            <p className="text-sm text-emerald-700 mt-1">Stock Value</p>
          </div>
          <div className="text-center p-4 bg-amber-50 rounded-xl">
            <p className="text-3xl font-bold text-amber-600">{formatNumber(inventory?.lowStock)}</p>
            <p className="text-sm text-amber-700 mt-1">Low Stock</p>
          </div>
          <div className="text-center p-4 bg-red-50 rounded-xl">
            <p className="text-3xl font-bold text-red-600">{formatNumber(inventory?.outOfStock)}</p>
            <p className="text-sm text-red-700 mt-1">Out of Stock</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Reports
