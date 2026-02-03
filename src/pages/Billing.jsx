import { useState, useEffect, useMemo } from 'react'
import { 
  Plus, 
  Search, 
  Trash2, 
  FileText,
  ShoppingCart,
  User,
  Phone,
  Calendar,
  CreditCard,
  Printer,
  X,
  Minus,
  Eye,
  Filter
} from 'lucide-react'
import { productsAPI, billsAPI } from '../services/api'
import { formatCurrency, formatNumber, formatDate } from '../utils/helpers'
import { Modal } from '../components/Modal'
import { PageLoader, EmptyState } from '../components/LoadingSpinner'
import { useToast } from '../components/Toaster'

function BillForm({ products, onSubmit, onCancel, loading }) {
  const [formData, setFormData] = useState({
    customerName: '',
    customerPhone: '',
    date: new Date().toISOString().split('T')[0],
    paymentMethod: 'Cash',
    items: []
  })
  const [searchProduct, setSearchProduct] = useState('')
  const [showProductList, setShowProductList] = useState(false)

  const filteredProducts = useMemo(() => {
    if (!searchProduct) return products.filter(p => p.stock > 0)
    const search = searchProduct.toLowerCase()
    return products.filter(p => 
      p.stock > 0 && (
        p.name.toLowerCase().includes(search) ||
        (p.sku && p.sku.toLowerCase().includes(search))
      )
    )
  }, [products, searchProduct])

  const total = useMemo(() => {
    return formData.items.reduce((sum, item) => sum + (item.quantity * item.price), 0)
  }, [formData.items])

  function addItem(product) {
    const existingIndex = formData.items.findIndex(item => item.productId === product.id)
    
    if (existingIndex > -1) {
      const newItems = [...formData.items]
      if (newItems[existingIndex].quantity < product.stock) {
        newItems[existingIndex].quantity += 1
        setFormData(prev => ({ ...prev, items: newItems }))
      }
    } else {
      setFormData(prev => ({
        ...prev,
        items: [...prev.items, {
          productId: product.id,
          productName: product.name,
          price: product.price,
          quantity: 1,
          maxStock: product.stock
        }]
      }))
    }
    setSearchProduct('')
    setShowProductList(false)
  }

  function updateQuantity(index, quantity) {
    const newItems = [...formData.items]
    const maxStock = newItems[index].maxStock
    newItems[index].quantity = Math.min(Math.max(1, quantity), maxStock)
    setFormData(prev => ({ ...prev, items: newItems }))
  }

  function removeItem(index) {
    setFormData(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }))
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (formData.items.length === 0) {
      return
    }
    onSubmit(formData)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Customer Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-secondary-700 mb-1">
            <User className="w-4 h-4 inline mr-1" />
            Customer Name
          </label>
          <input
            type="text"
            value={formData.customerName}
            onChange={(e) => setFormData(prev => ({ ...prev, customerName: e.target.value }))}
            className="input-field"
            placeholder="Walk-in Customer"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-secondary-700 mb-1">
            <Phone className="w-4 h-4 inline mr-1" />
            Phone Number
          </label>
          <input
            type="tel"
            value={formData.customerPhone}
            onChange={(e) => setFormData(prev => ({ ...prev, customerPhone: e.target.value }))}
            className="input-field"
            placeholder="Optional"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-secondary-700 mb-1">
            <Calendar className="w-4 h-4 inline mr-1" />
            Date
          </label>
          <input
            type="date"
            value={formData.date}
            onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
            className="input-field"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-secondary-700 mb-1">
            <CreditCard className="w-4 h-4 inline mr-1" />
            Payment Method
          </label>
          <select
            value={formData.paymentMethod}
            onChange={(e) => setFormData(prev => ({ ...prev, paymentMethod: e.target.value }))}
            className="input-field"
          >
            <option value="Cash">Cash</option>
            <option value="Card">Card</option>
            <option value="UPI">UPI</option>
            <option value="Bank Transfer">Bank Transfer</option>
          </select>
        </div>
      </div>

      {/* Product Search */}
      <div>
        <label className="block text-sm font-medium text-secondary-700 mb-1">
          Add Products
        </label>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-400" />
          <input
            type="text"
            value={searchProduct}
            onChange={(e) => { setSearchProduct(e.target.value); setShowProductList(true) }}
            onFocus={() => setShowProductList(true)}
            className="input-field pl-10"
            placeholder="Search products to add..."
          />
          {showProductList && (
            <div className="absolute z-10 top-full left-0 right-0 mt-1 bg-white border border-secondary-200 rounded-xl shadow-xl max-h-60 overflow-y-auto">
              {filteredProducts.length === 0 ? (
                <div className="p-4 text-center text-secondary-500">
                  No products found
                </div>
              ) : (
                filteredProducts.slice(0, 10).map(product => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => addItem(product)}
                    className="w-full p-3 flex items-center justify-between hover:bg-secondary-50 transition-colors border-b border-secondary-100 last:border-0"
                  >
                    <div className="text-left">
                      <p className="font-medium text-secondary-900">{product.name}</p>
                      <p className="text-sm text-secondary-500">
                        {product.sku && `${product.sku} • `}Stock: {product.stock}
                      </p>
                    </div>
                    <p className="font-semibold text-secondary-900">{formatCurrency(product.price)}</p>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Items List */}
      <div className="border border-secondary-200 rounded-xl overflow-hidden">
        <div className="bg-secondary-50 px-4 py-3 border-b border-secondary-200">
          <h4 className="font-medium text-secondary-700">Bill Items</h4>
        </div>
        {formData.items.length === 0 ? (
          <div className="p-8 text-center text-secondary-500">
            <ShoppingCart className="w-12 h-12 mx-auto mb-3 text-secondary-300" />
            <p>No items added yet</p>
            <p className="text-sm">Search and add products above</p>
          </div>
        ) : (
          <div className="divide-y divide-secondary-100">
            {formData.items.map((item, index) => (
              <div key={item.productId} className="p-4 flex items-center gap-4">
                <div className="flex-1">
                  <p className="font-medium text-secondary-900">{item.productName}</p>
                  <p className="text-sm text-secondary-500">{formatCurrency(item.price)} each</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateQuantity(index, item.quantity - 1)}
                    className="p-1.5 rounded-lg hover:bg-secondary-100 text-secondary-600"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="number"
                    value={item.quantity}
                    onChange={(e) => updateQuantity(index, parseInt(e.target.value) || 1)}
                    className="w-16 text-center input-field py-1"
                    min="1"
                    max={item.maxStock}
                  />
                  <button
                    type="button"
                    onClick={() => updateQuantity(index, item.quantity + 1)}
                    className="p-1.5 rounded-lg hover:bg-secondary-100 text-secondary-600"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <p className="font-semibold text-secondary-900 w-24 text-right">
                  {formatCurrency(item.quantity * item.price)}
                </p>
                <button
                  type="button"
                  onClick={() => removeItem(index)}
                  className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Total */}
      <div className="bg-secondary-50 rounded-xl p-4">
        <div className="flex items-center justify-between text-lg">
          <span className="font-medium text-secondary-700">Total Amount</span>
          <span className="text-2xl font-bold text-secondary-900">{formatCurrency(total)}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3 justify-end pt-4 border-t border-secondary-100">
        <button
          type="button"
          onClick={onCancel}
          className="btn-secondary"
          disabled={loading}
        >
          Cancel
        </button>
        <button
          type="submit"
          className="btn-success"
          disabled={loading || formData.items.length === 0}
        >
          {loading ? 'Creating...' : 'Create Bill'}
        </button>
      </div>
    </form>
  )
}

function BillView({ bill, onClose }) {
  function handlePrint() {
    window.print()
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center border-b border-secondary-200 pb-6">
        <h2 className="text-2xl font-bold text-secondary-900">INVOICE</h2>
        <p className="text-secondary-500">Bill #{bill.id}</p>
      </div>

      {/* Bill Details */}
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <p className="text-secondary-500">Customer</p>
          <p className="font-medium text-secondary-900">{bill.customerName || 'Walk-in Customer'}</p>
          {bill.customerPhone && <p className="text-secondary-600">{bill.customerPhone}</p>}
        </div>
        <div className="text-right">
          <p className="text-secondary-500">Date</p>
          <p className="font-medium text-secondary-900">{formatDate(bill.date)}</p>
          <p className="text-secondary-600">{bill.paymentMethod}</p>
        </div>
      </div>

      {/* Items */}
      <div className="border border-secondary-200 rounded-xl overflow-hidden">
        <table className="w-full">
          <thead className="bg-secondary-50">
            <tr>
              <th className="text-left p-3 text-secondary-600 font-medium">Item</th>
              <th className="text-center p-3 text-secondary-600 font-medium">Qty</th>
              <th className="text-right p-3 text-secondary-600 font-medium">Price</th>
              <th className="text-right p-3 text-secondary-600 font-medium">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-secondary-100">
            {bill.items?.map((item, i) => (
              <tr key={i}>
                <td className="p-3 text-secondary-900">{item.productName}</td>
                <td className="p-3 text-center text-secondary-600">{item.quantity}</td>
                <td className="p-3 text-right text-secondary-600">{formatCurrency(item.price)}</td>
                <td className="p-3 text-right font-medium text-secondary-900">{formatCurrency(item.total)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-secondary-50">
            <tr>
              <td colSpan="3" className="p-3 text-right font-semibold text-secondary-700">
                Grand Total
              </td>
              <td className="p-3 text-right text-xl font-bold text-secondary-900">
                {formatCurrency(bill.total)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Actions */}
      <div className="flex gap-3 justify-end pt-4 border-t border-secondary-100 no-print">
        <button onClick={handlePrint} className="btn-secondary">
          <Printer className="w-4 h-4" />
          Print
        </button>
        <button onClick={onClose} className="btn-primary">
          Close
        </button>
      </div>
    </div>
  )
}

function Billing() {
  const [bills, setBills] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [dateFilter, setDateFilter] = useState({ start: '', end: '' })
  const [paymentFilter, setPaymentFilter] = useState('')
  const [sortOrder, setSortOrder] = useState('desc')
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [viewBill, setViewBill] = useState(null)
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const toast = useToast()

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      const [billsData, productsData] = await Promise.all([
        billsAPI.getAll({ sortBy: 'date', order: sortOrder }),
        productsAPI.getAll()
      ])
      setBills(billsData)
      setProducts(productsData)
    } catch (error) {
      toast.error('Failed to load data')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const filteredBills = useMemo(() => {
    let filtered = [...bills]

    // Search filter
    if (search) {
      const searchLower = search.toLowerCase()
      filtered = filtered.filter(b => 
        (b.customerName && b.customerName.toLowerCase().includes(searchLower)) ||
        b.id.toString().includes(search)
      )
    }

    // Date filter
    if (dateFilter.start) {
      filtered = filtered.filter(b => b.date >= dateFilter.start)
    }
    if (dateFilter.end) {
      filtered = filtered.filter(b => b.date <= dateFilter.end)
    }

    // Payment filter
    if (paymentFilter) {
      filtered = filtered.filter(b => b.paymentMethod === paymentFilter)
    }

    // Sort
    filtered.sort((a, b) => {
      const comparison = new Date(b.date) - new Date(a.date)
      return sortOrder === 'asc' ? -comparison : comparison
    })

    return filtered
  }, [bills, search, dateFilter, paymentFilter, sortOrder])

  async function handleCreateBill(data) {
    try {
      setSaving(true)
      const result = await billsAPI.create(data)
      toast.success(`Bill #${result.id} created successfully`)
      setCreateModalOpen(false)
      loadData()
    } catch (error) {
      toast.error(error.message || 'Failed to create bill')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteBill(id) {
    try {
      await billsAPI.delete(id)
      toast.success('Bill deleted and stock restored')
      setDeleteConfirm(null)
      loadData()
    } catch (error) {
      toast.error(error.message || 'Failed to delete bill')
    }
  }

  if (loading) {
    return <PageLoader />
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Billing</h1>
          <p className="text-secondary-500 mt-1">Create and manage invoices</p>
        </div>
        <button onClick={() => setCreateModalOpen(true)} className="btn-primary">
          <Plus className="w-5 h-5" />
          Create Bill
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-400" />
            <input
              type="text"
              placeholder="Search by customer or bill ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-10"
            />
          </div>
          <div className="flex flex-wrap gap-3 items-center">
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={dateFilter.start}
                onChange={(e) => setDateFilter(prev => ({ ...prev, start: e.target.value }))}
                className="input-field w-auto"
                placeholder="From"
              />
              <span className="text-secondary-400">to</span>
              <input
                type="date"
                value={dateFilter.end}
                onChange={(e) => setDateFilter(prev => ({ ...prev, end: e.target.value }))}
                className="input-field w-auto"
                placeholder="To"
              />
            </div>
            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="input-field w-auto"
            >
              <option value="">All Payments</option>
              <option value="Cash">Cash</option>
              <option value="Card">Card</option>
              <option value="UPI">UPI</option>
              <option value="Bank Transfer">Bank Transfer</option>
            </select>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="input-field w-auto"
            >
              <option value="desc">Newest First</option>
              <option value="asc">Oldest First</option>
            </select>
          </div>
        </div>
      </div>

      {/* Bills List */}
      {filteredBills.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No bills found"
          description={search || dateFilter.start || dateFilter.end || paymentFilter
            ? "Try adjusting your filters"
            : "Create your first bill to get started"
          }
          action={
            !search && !dateFilter.start && !dateFilter.end && !paymentFilter && (
              <button onClick={() => setCreateModalOpen(true)} className="btn-primary">
                <Plus className="w-5 h-5" />
                Create Bill
              </button>
            )
          }
        />
      ) : (
        <div className="grid gap-4">
          {filteredBills.map(bill => (
            <div key={bill.id} className="card hover:shadow-md transition-shadow">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex items-center gap-4 flex-1">
                  <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center">
                    <FileText className="w-6 h-6 text-primary-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-secondary-900">Bill #{bill.id}</p>
                      <span className="px-2 py-0.5 bg-secondary-100 text-secondary-600 rounded text-xs">
                        {bill.paymentMethod}
                      </span>
                    </div>
                    <p className="text-secondary-600">{bill.customerName || 'Walk-in Customer'}</p>
                    <p className="text-sm text-secondary-500">
                      {formatDate(bill.date)} • {bill.items?.length || 0} items
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <p className="text-xl font-bold text-secondary-900">{formatCurrency(bill.total)}</p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setViewBill(bill)}
                      className="p-2 text-secondary-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                      title="View"
                    >
                      <Eye className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => setDeleteConfirm(bill)}
                      className="p-2 text-secondary-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Summary */}
      {filteredBills.length > 0 && (
        <div className="card bg-secondary-50">
          <div className="flex flex-wrap gap-6 justify-between items-center">
            <p className="text-secondary-600">
              Showing {filteredBills.length} of {bills.length} bills
            </p>
            <div className="flex gap-6">
              <div>
                <p className="text-sm text-secondary-500">Total Bills</p>
                <p className="text-xl font-bold text-secondary-900">{filteredBills.length}</p>
              </div>
              <div>
                <p className="text-sm text-secondary-500">Total Amount</p>
                <p className="text-xl font-bold text-secondary-900">
                  {formatCurrency(filteredBills.reduce((sum, b) => sum + parseFloat(b.total || 0), 0))}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Bill Modal */}
      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Create New Bill"
        size="lg"
      >
        <BillForm
          products={products}
          onSubmit={handleCreateBill}
          onCancel={() => setCreateModalOpen(false)}
          loading={saving}
        />
      </Modal>

      {/* View Bill Modal */}
      <Modal
        isOpen={!!viewBill}
        onClose={() => setViewBill(null)}
        title="Bill Details"
      >
        {viewBill && <BillView bill={viewBill} onClose={() => setViewBill(null)} />}
      </Modal>

      {/* Delete Confirmation */}
      <Modal
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        title="Delete Bill"
        size="sm"
      >
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Trash2 className="w-8 h-8 text-red-600" />
          </div>
          <h3 className="text-lg font-semibold text-secondary-900 mb-2">
            Delete Bill #{deleteConfirm?.id}?
          </h3>
          <p className="text-secondary-500 mb-6">
            This will restore the stock for all items in this bill.
          </p>
          <div className="flex gap-3 justify-center">
            <button 
              onClick={() => setDeleteConfirm(null)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button 
              onClick={() => handleDeleteBill(deleteConfirm?.id)}
              className="btn-danger"
            >
              Delete Bill
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default Billing
