import { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, NavLink, Navigate } from 'react-router-dom'
import { 
  LayoutDashboard, 
  Package, 
  FileText, 
  BarChart3,
  ShoppingCart, 
  Menu, 
  X,
  Bell,
  Settings,
  AlertTriangle,
  PackageX
} from 'lucide-react'
import Dashboard from './pages/Dashboard'
import Products from './pages/Products'
import Billing from './pages/Billing'
import Reports from './pages/Reports'
import Orders from './pages/Orders'
import { Toaster } from './components/Toaster'
import { Modal } from './components/Modal'
import api from './services/api'

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [notificationOpen, setNotificationOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [alerts, setAlerts] = useState({ lowStock: [], outOfStock: [] })

  const navigation = [
    { name: 'Dashboard', href: '/', icon: LayoutDashboard },
    { name: 'Products', href: '/products', icon: Package },
    { name: 'Orders', href: '/orders', icon: ShoppingCart },
    { name: 'Billing', href: '/billing', icon: FileText },
    { name: 'Reports', href: '/reports', icon: BarChart3 },
  ]

  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        const [lowStock, outOfStock] = await Promise.all([
          api.products.getLowStock(),
          api.products.getOutOfStock()
        ])
        setAlerts({ lowStock, outOfStock })
      } catch (error) {
        console.error('Failed to fetch alerts:', error)
      }
    }
    fetchAlerts()
    const interval = setInterval(fetchAlerts, 60000) // Refresh every minute
    return () => clearInterval(interval)
  }, [])

  const totalAlerts = alerts.lowStock.length + alerts.outOfStock.length

  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Toaster>
        <div className="min-h-screen bg-secondary-50">
          {/* Mobile sidebar backdrop */}
          {sidebarOpen && (
            <div 
              className="fixed inset-0 bg-black/50 z-40 lg:hidden"
              onClick={() => setSidebarOpen(false)}
            />
          )}

          {/* Sidebar */}
          <aside className={`
            fixed top-0 left-0 z-50 h-full w-64 bg-white border-r border-secondary-200 
            transform transition-transform duration-200 ease-in-out
            lg:translate-x-0
            ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
          `}>
            {/* Logo */}
            <div className="h-16 flex items-center justify-between px-6 border-b border-secondary-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center">
                  <FileText className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h1 className="font-bold text-secondary-900">Bill Book</h1>
                  <p className="text-xs text-secondary-500">Manager</p>
                </div>
              </div>
              <button 
                className="lg:hidden p-1 text-secondary-400 hover:text-secondary-600"
                onClick={() => setSidebarOpen(false)}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Navigation */}
            <nav className="p-4 space-y-1">
              {navigation.map((item) => (
                <NavLink
                  key={item.name}
                  to={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) => `
                    flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all duration-200
                    ${isActive 
                      ? 'bg-primary-50 text-primary-700' 
                      : 'text-secondary-600 hover:bg-secondary-50 hover:text-secondary-900'
                    }
                  `}
                >
                  <item.icon className="w-5 h-5" />
                  {item.name}
                </NavLink>
              ))}
            </nav>

            {/* Footer */}
            <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-secondary-100">
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-secondary-50">
                <div className="w-10 h-10 bg-gradient-to-br from-secondary-400 to-secondary-600 rounded-full flex items-center justify-center text-white font-semibold">
                  A
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-secondary-900 truncate">Admin</p>
                  <p className="text-xs text-secondary-500">Business Owner</p>
                </div>
              </div>
            </div>
          </aside>

          {/* Main content */}
          <div className="lg:pl-64">
            {/* Header */}
            <header className="h-16 bg-white border-b border-secondary-100 flex items-center justify-between px-4 lg:px-8 sticky top-0 z-30">
              <button 
                className="lg:hidden p-2 text-secondary-600 hover:text-secondary-900 hover:bg-secondary-100 rounded-lg"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu className="w-6 h-6" />
              </button>

              <div className="flex-1 lg:flex-none" />

              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setNotificationOpen(true)}
                  className="p-2 text-secondary-500 hover:text-secondary-700 hover:bg-secondary-100 rounded-lg relative"
                >
                  <Bell className="w-5 h-5" />
                  {totalAlerts > 0 && (
                    <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
                  )}
                </button>
                <button 
                  onClick={() => setSettingsOpen(true)}
                  className="p-2 text-secondary-500 hover:text-secondary-700 hover:bg-secondary-100 rounded-lg"
                >
                  <Settings className="w-5 h-5" />
                </button>
              </div>
            </header>

            {/* Page content */}
            <main className="p-4 lg:p-8">
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/products" element={<Products />} />
                <Route path="/orders" element={<Orders />} />
                <Route path="/billing" element={<Billing />} />
                <Route path="/reports" element={<Reports />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
          </div>
        </div>

        {/* Notifications Modal */}
        <Modal
          isOpen={notificationOpen}
          onClose={() => setNotificationOpen(false)}
          title="Inventory Alerts"
          size="md"
        >
          <div className="space-y-4">
            {totalAlerts === 0 ? (
              <div className="text-center py-8 text-secondary-500">
                <Package className="w-12 h-12 mx-auto mb-3 text-secondary-300" />
                <p>No inventory alerts</p>
              </div>
            ) : (
              <>
                {alerts.outOfStock.length > 0 && (
                  <div>
                    <h3 className="flex items-center gap-2 text-red-700 font-semibold mb-2">
                      <PackageX className="w-5 h-5" />
                      Out of Stock ({alerts.outOfStock.length})
                    </h3>
                    <div className="space-y-2">
                      {alerts.outOfStock.map(product => (
                        <div key={product.id} className="p-3 bg-red-50 border border-red-200 rounded-lg">
                          <div className="font-medium text-secondary-900">{product.name}</div>
                          <div className="text-sm text-secondary-600">SKU: {product.sku || 'N/A'}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {alerts.lowStock.length > 0 && (
                  <div>
                    <h3 className="flex items-center gap-2 text-yellow-700 font-semibold mb-2">
                      <AlertTriangle className="w-5 h-5" />
                      Low Stock ({alerts.lowStock.length})
                    </h3>
                    <div className="space-y-2">
                      {alerts.lowStock.map(product => (
                        <div key={product.id} className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                          <div className="flex justify-between items-start">
                            <div>
                              <div className="font-medium text-secondary-900">{product.name}</div>
                              <div className="text-sm text-secondary-600">SKU: {product.sku || 'N/A'}</div>
                            </div>
                            <div className="text-right">
                              <div className="text-sm font-medium text-yellow-700">
                                {product.stock} / {product.minStock}
                              </div>
                              <div className="text-xs text-secondary-500">Current / Min</div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </Modal>

        {/* Settings Modal */}
        <Modal
          isOpen={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          title="Settings"
          size="md"
        >
          <div className="space-y-6">
            <div>
              <h3 className="font-semibold text-secondary-900 mb-3">Application Info</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-secondary-600">App Name:</span>
                  <span className="font-medium">Bill Book Manager</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-secondary-600">Version:</span>
                  <span className="font-medium">1.0.0</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-secondary-600">Database:</span>
                  <span className="font-medium">TiDB Cloud</span>
                </div>
              </div>
            </div>

            <div className="border-t border-secondary-200 pt-6">
              <h3 className="font-semibold text-secondary-900 mb-3">Quick Actions</h3>
              <div className="space-y-2">
                <button className="w-full px-4 py-2 text-left text-sm bg-secondary-50 hover:bg-secondary-100 rounded-lg transition-colors">
                  Export Data
                </button>
                <button className="w-full px-4 py-2 text-left text-sm bg-secondary-50 hover:bg-secondary-100 rounded-lg transition-colors">
                  Backup Database
                </button>
                <button className="w-full px-4 py-2 text-left text-sm bg-secondary-50 hover:bg-secondary-100 rounded-lg transition-colors">
                  Clear Cache
                </button>
              </div>
            </div>

            <div className="border-t border-secondary-200 pt-6">
              <p className="text-xs text-secondary-500 text-center">
                © 2026 Bill Book Manager. All rights reserved.
              </p>
            </div>
          </div>
        </Modal>
      </Toaster>
    </Router>
  )
}

export default App
