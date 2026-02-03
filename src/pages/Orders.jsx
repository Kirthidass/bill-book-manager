import { useState, useEffect, useCallback } from 'react'
import { Plus, Search, Truck, CheckCircle2, Clock, XCircle, Edit2, Trash2, Package, MessageSquare } from 'lucide-react'
import { Modal } from '../components/Modal'
import { useToast } from '../components/Toaster'
import api from '../services/api'
import { sendOrderConfirmationSMS } from '../services/sms'

export default function Orders() {
  const [orders, setOrders] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingOrder, setEditingOrder] = useState(null)
  const [formData, setFormData] = useState({
    orderNumber: '',
    supplierName: '',
    supplierContact: '',
    orderDate: new Date().toISOString().split('T')[0],
    expectedDelivery: '',
    notes: '',
    items: []
  })

  const toast = useToast()
  const showSuccess = toast.success
  const showError = toast.error

  const loadOrders = useCallback(async () => {
    try {
      setLoading(true)
      const data = await api.orders.getAll({ status: statusFilter })
      setOrders(data)
    } catch (error) {
      showError('Failed to load orders')
      console.error('Load orders error:', error)
    } finally {
      setLoading(false)
    }
  }, [statusFilter, showError])

  const loadProducts = useCallback(async () => {
    try {
      const data = await api.products.getAll()
      setProducts(data)
    } catch (error) {
      console.error('Failed to load products:', error)
    }
  }, [])

  useEffect(() => {
    loadOrders()
    loadProducts()
  }, [loadOrders, loadProducts])

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (formData.items.length === 0) {
      showError('Please add at least one item')
      return
    }

    // Validate all items have required fields
    const hasInvalidItems = formData.items.some(item => !item.productId || !item.quantity || !item.unitPrice)
    if (hasInvalidItems) {
      showError('Please complete all item fields')
      return
    }

    try {
      // Convert productId to number for each item
      const orderData = {
        ...formData,
        items: formData.items.map(item => ({
          ...item,
          productId: parseInt(item.productId),
          quantity: parseInt(item.quantity),
          unitPrice: parseFloat(item.unitPrice)
        }))
      }

      let createdOrder;
      
      if (editingOrder) {
        createdOrder = await api.orders.update(editingOrder.id, orderData)
        showSuccess('Order updated successfully')
      } else {
        createdOrder = await api.orders.create(orderData)
        showSuccess('Order created successfully')
        
        // Send SMS notification for new orders
        if (orderData.supplierContact && orderData.supplierContact.trim()) {
          try {
            const smsResult = await sendOrderConfirmationSMS({
              ...createdOrder,
              ...orderData,
              status: 'Pending'
            })
            
            if (smsResult && smsResult.success) {
              showSuccess(`SMS notification sent to ${orderData.supplierContact}`)
              console.log('✅ SMS sent:', smsResult.messageContent)
            }
          } catch (smsError) {
            console.error('⚠️ SMS sending failed:', smsError)
          }
        }
      }
      
      setShowModal(false)
      resetForm()
      await loadOrders()
    } catch (error) {
      showError(error.message || 'Failed to save order')
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this order?')) return

    try {
      await api.orders.delete(id)
      showSuccess('Order deleted successfully')
      loadOrders()
    } catch (error) {
      showError('Failed to delete order')
    }
  }

  const handleStatusChange = async (order, newStatus) => {
    try {
      await api.orders.update(order.id, { status: newStatus })
      showSuccess(`Order status updated to ${newStatus}`)
      
      // Send SMS notification for important status changes
      if (order.supplierContact && order.supplierContact.trim()) {
        if (newStatus === 'Shipped' || newStatus === 'Delivered' || newStatus === 'Cancelled') {
          try {
            const smsResult = await sendOrderConfirmationSMS({
              ...order,
              status: newStatus
            })
            
            if (smsResult && smsResult.success) {
              showSuccess(`📱 SMS sent to ${order.supplierContact}`)
              console.log('✅ SMS Notification Sent:')
              console.log('   To:', order.supplierContact)
              console.log('   Status:', newStatus)
              console.log('   Message:', smsResult.messageContent)
            } else {
              console.warn('⚠️ SMS sending failed:', smsResult?.message)
            }
          } catch (smsError) {
            console.error('❌ SMS Error:', smsError.message)
          }
        }
      }
      
      await loadOrders()
    } catch (error) {
      showError('Failed to update order status')
      console.error('Status update error:', error)
    }
  }

  const addItem = () => {
    setFormData({
      ...formData,
      items: [
        ...formData.items,
        { productId: '', productName: '', quantity: 1, unitPrice: 0 }
      ]
    })
  }

  const updateItem = (index, field, value) => {
    const newItems = [...formData.items]
    newItems[index][field] = value

    if (field === 'productId' && value) {
      const product = products.find(p => p.id === parseInt(value))
      if (product) {
        newItems[index].productName = product.name
        newItems[index].unitPrice = product.cost || product.price
      }
    }

    setFormData({ ...formData, items: newItems })
  }

  const removeItem = (index) => {
    setFormData({
      ...formData,
      items: formData.items.filter((_, i) => i !== index)
    })
  }

  const resetForm = () => {
    setFormData({
      orderNumber: '',
      supplierName: '',
      supplierContact: '',
      orderDate: new Date().toISOString().split('T')[0],
      expectedDelivery: '',
      notes: '',
      items: []
    })
    setEditingOrder(null)
  }

  const openEditModal = (order) => {
    setEditingOrder(order)
    setFormData({
      orderNumber: order.orderNumber,
      supplierName: order.supplierName,
      supplierContact: order.supplierContact || '',
      orderDate: order.orderDate,
      expectedDelivery: order.expectedDelivery || '',
      notes: order.notes || '',
      items: order.items.map(item => ({
        productId: item.productId,
        productName: item.productName,
        quantity: item.quantity,
        unitPrice: item.unitPrice
      }))
    })
    setShowModal(true)
  }

  const filteredOrders = orders.filter(order =>
    order.orderNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
    order.supplierName.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const getStatusColor = (status) => {
    switch (status) {
      case 'Pending': return 'text-yellow-700 bg-yellow-50 border-yellow-200'
      case 'Shipped': return 'text-blue-700 bg-blue-50 border-blue-200'
      case 'Delivered': return 'text-green-700 bg-green-50 border-green-200'
      case 'Cancelled': return 'text-red-700 bg-red-50 border-red-200'
      default: return 'text-secondary-700 bg-secondary-50 border-secondary-200'
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Pending': return <Clock className="w-4 h-4" />
      case 'Shipped': return <Truck className="w-4 h-4" />
      case 'Delivered': return <CheckCircle2 className="w-4 h-4" />
      case 'Cancelled': return <XCircle className="w-4 h-4" />
      default: return <Package className="w-4 h-4" />
    }
  }

  const calculateTotal = (items) => {
    return items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-secondary-400">Loading orders...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Order Management</h1>
          <p className="text-secondary-600 mt-1">Track and manage supplier orders</p>
        </div>
        <button
          onClick={() => {
            resetForm()
            setShowModal(true)
          }}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          New Order
        </button>
      </div>

      <div className="bg-white rounded-xl border border-secondary-200 p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-400" />
            <input
              type="text"
              placeholder="Search orders..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-secondary-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-secondary-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="">All Status</option>
            <option value="Pending">Pending</option>
            <option value="Shipped">Shipped</option>
            <option value="Delivered">Delivered</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      <div className="space-y-4">
        {filteredOrders.length === 0 ? (
          <div className="bg-white rounded-xl border border-secondary-200 p-8 text-center">
            <Package className="w-12 h-12 text-secondary-300 mx-auto mb-3" />
            <p className="text-secondary-600">No orders found</p>
          </div>
        ) : (
          filteredOrders.map((order) => (
            <div
              key={order.id}
              className="bg-white rounded-xl border border-secondary-200 p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-start gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-secondary-900">
                          {order.orderNumber}
                        </h3>
                        <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(order.status)}`}>
                          {getStatusIcon(order.status)}
                          {order.status}
                        </span>
                      </div>
                      <div className="space-y-1 text-sm text-secondary-600">
                        <p><span className="font-medium">Supplier:</span> {order.supplierName}</p>
                        {order.supplierContact && (
                          <p><span className="font-medium">Contact:</span> {order.supplierContact}</p>
                        )}
                        <p><span className="font-medium">Order Date:</span> {new Date(order.orderDate).toLocaleDateString()}</p>
                        {order.expectedDelivery && (
                          <p><span className="font-medium">Expected:</span> {new Date(order.expectedDelivery).toLocaleDateString()}</p>
                        )}
                      </div>
                      
                      <div className="mt-3 space-y-1">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="text-sm text-secondary-600">
                            <span className="font-medium">{item.productName}</span> - 
                            <span> Qty: {item.quantity}</span>
                            {item.received > 0 && (
                              <span className="text-green-600"> (Received: {item.received})</span>
                            )}
                          </div>
                        ))}
                      </div>

                      {order.notes && (
                        <p className="mt-2 text-sm text-secondary-500 italic">{order.notes}</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-3">
                  <div className="text-right">
                    <p className="text-2xl font-bold text-secondary-900">
                      ₹{order.total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </p>
                    <p className="text-sm text-secondary-500">{order.items.length} items</p>
                  </div>

                  <div className="flex gap-2">
                    {order.status === 'Pending' && (
                      <button
                        onClick={() => handleStatusChange(order, 'Shipped')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-sm bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        Mark Shipped
                      </button>
                    )}
                    {order.status === 'Shipped' && (
                      <button
                        onClick={() => handleStatusChange(order, 'Delivered')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-sm bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Mark Delivered
                      </button>
                    )}
                    {order.supplierContact && (
                      <button
                        onClick={async () => {
                          console.log('🔘 Manual SMS button clicked for order:', order.orderNumber)
                          try {
                            const result = await sendOrderConfirmationSMS(order)
                            console.log('📨 SMS Result:', result)
                            
                            if (result && result.success) {
                              showSuccess(`📱 SMS sent to ${order.supplierContact}`)
                              console.log('✅ Toast shown: SMS sent successfully')
                            } else {
                              showError(`Failed: ${result?.message || 'Unknown error'}`)
                              console.error('❌ SMS failed:', result)
                            }
                          } catch (error) {
                            showError('SMS Error: ' + error.message)
                            console.error('🔥 Exception in SMS:', error)
                          }
                        }}
                        className="p-2 text-primary-600 hover:bg-primary-50 rounded-lg transition-colors border border-primary-200"
                        title="Send SMS notification"
                      >
                        <MessageSquare className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={() => openEditModal(order)}
                      className="p-2 text-secondary-600 hover:bg-secondary-100 rounded-lg transition-colors"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(order.id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false)
          resetForm()
        }}
        title={editingOrder ? 'Edit Order' : 'New Order'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-1">
                Order Number *
              </label>
              <input
                type="text"
                required
                value={formData.orderNumber}
                onChange={(e) => setFormData({ ...formData, orderNumber: e.target.value })}
                className="w-full px-3 py-2 border border-secondary-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="ORD-001"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-1">
                Supplier Name *
              </label>
              <input
                type="text"
                required
                value={formData.supplierName}
                onChange={(e) => setFormData({ ...formData, supplierName: e.target.value })}
                className="w-full px-3 py-2 border border-secondary-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-1">
                Supplier Contact (Phone/Email)
              </label>
              <input
                type="text"
                value={formData.supplierContact}
                onChange={(e) => setFormData({ ...formData, supplierContact: e.target.value })}
                className="w-full px-3 py-2 border border-secondary-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="e.g., 9876543210 or email@example.com"
              />
              <p className="text-xs text-secondary-500 mt-1">
                <MessageSquare className="w-3 h-3 inline mr-1" />
                SMS notifications will be sent to this number
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-1">
                Order Date *
              </label>
              <input
                type="date"
                required
                value={formData.orderDate}
                onChange={(e) => setFormData({ ...formData, orderDate: e.target.value })}
                className="w-full px-3 py-2 border border-secondary-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-secondary-700 mb-1">
              Expected Delivery
            </label>
            <input
              type="date"
              value={formData.expectedDelivery}
              onChange={(e) => setFormData({ ...formData, expectedDelivery: e.target.value })}
              className="w-full px-3 py-2 border border-secondary-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-secondary-700 mb-1">
              Notes
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={2}
              className="w-full px-3 py-2 border border-secondary-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-secondary-700">
                Order Items *
              </label>
              <button
                type="button"
                onClick={addItem}
                className="text-sm text-primary-600 hover:text-primary-700 font-medium"
              >
                + Add Item
              </button>
            </div>
            
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {formData.items.map((item, index) => (
                <div key={index} className="grid grid-cols-12 gap-2 p-3 bg-secondary-50 rounded-lg">
                  <div className="col-span-5">
                    <select
                      value={item.productId}
                      onChange={(e) => updateItem(index, 'productId', e.target.value)}
                      className="w-full px-2 py-1.5 text-sm border border-secondary-200 rounded focus:outline-none focus:ring-1 focus:ring-primary-500"
                    >
                      <option value="">Select Product</option>
                      {products.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number"
                      placeholder="Qty"
                      min="1"
                      required
                      value={item.quantity}
                      onChange={(e) => updateItem(index, 'quantity', parseInt(e.target.value) || 0)}
                      className="w-full px-2 py-1.5 text-sm border border-secondary-200 rounded focus:outline-none focus:ring-1 focus:ring-primary-500"
                    />
                  </div>
                  <div className="col-span-3">
                    <input
                      type="number"
                      placeholder="Price"
                      min="0"
                      step="0.01"
                      required
                      value={item.unitPrice}
                      onChange={(e) => updateItem(index, 'unitPrice', parseFloat(e.target.value) || 0)}
                      className="w-full px-2 py-1.5 text-sm border border-secondary-200 rounded focus:outline-none focus:ring-1 focus:ring-primary-500"
                    />
                  </div>
                  <div className="col-span-2 flex items-center justify-between">
                    <span className="text-sm font-medium text-secondary-700">
                      ₹{(item.quantity * item.unitPrice).toFixed(2)}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeItem(index)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {formData.items.length > 0 && (
              <div className="mt-2 flex justify-between items-center p-3 bg-primary-50 rounded-lg">
                <span className="font-medium text-secondary-700">Total Amount:</span>
                <span className="text-lg font-bold text-primary-700">
                  ₹{calculateTotal(formData.items).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </span>
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => {
                setShowModal(false)
                resetForm()
              }}
              className="flex-1 px-4 py-2 border border-secondary-200 text-secondary-700 rounded-xl hover:bg-secondary-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition-colors"
            >
              {editingOrder ? 'Update Order' : 'Create Order'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
