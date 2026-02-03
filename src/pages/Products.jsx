import { useState, useEffect, useMemo } from 'react'
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Package,
  Filter,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  AlertTriangle,
  X
} from 'lucide-react'
import { productsAPI, categoriesAPI } from '../services/api'
import { formatCurrency, formatNumber, debounce } from '../utils/helpers'
import { Modal } from '../components/Modal'
import { PageLoader, EmptyState } from '../components/LoadingSpinner'
import { useToast } from '../components/Toaster'

function ProductForm({ product, onSubmit, onCancel, loading }) {
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    category: '',
    unit: 'pcs',
    price: '',
    cost: '',
    stock: '',
    minStock: '10',
    ...product
  })

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit({
      ...formData,
      price: parseFloat(formData.price) || 0,
      cost: parseFloat(formData.cost) || 0,
      stock: parseInt(formData.stock) || 0,
      minStock: parseInt(formData.minStock) || 10,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-secondary-700 mb-1">
            Product Name *
          </label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            className="input-field"
            placeholder="Enter product name"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-secondary-700 mb-1">
            SKU
          </label>
          <input
            type="text"
            name="sku"
            value={formData.sku}
            onChange={handleChange}
            className="input-field"
            placeholder="e.g., PRD-001"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-secondary-700 mb-1">
            Category
          </label>
          <input
            type="text"
            name="category"
            value={formData.category}
            onChange={handleChange}
            className="input-field"
            placeholder="e.g., Electronics"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-secondary-700 mb-1">
            Unit
          </label>
          <select
            name="unit"
            value={formData.unit}
            onChange={handleChange}
            className="input-field"
          >
            <option value="pcs">Pieces (pcs)</option>
            <option value="kg">Kilogram (kg)</option>
            <option value="g">Gram (g)</option>
            <option value="l">Liter (l)</option>
            <option value="ml">Milliliter (ml)</option>
            <option value="m">Meter (m)</option>
            <option value="box">Box</option>
            <option value="pack">Pack</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-secondary-700 mb-1">
            Selling Price (₹)
          </label>
          <input
            type="number"
            name="price"
            value={formData.price}
            onChange={handleChange}
            className="input-field"
            placeholder="0.00"
            min="0"
            step="0.01"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-secondary-700 mb-1">
            Cost Price (₹)
          </label>
          <input
            type="number"
            name="cost"
            value={formData.cost}
            onChange={handleChange}
            className="input-field"
            placeholder="0.00"
            min="0"
            step="0.01"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-secondary-700 mb-1">
            Current Stock
          </label>
          <input
            type="number"
            name="stock"
            value={formData.stock}
            onChange={handleChange}
            className="input-field"
            placeholder="0"
            min="0"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-secondary-700 mb-1">
            Minimum Stock Level
          </label>
          <input
            type="number"
            name="minStock"
            value={formData.minStock}
            onChange={handleChange}
            className="input-field"
            placeholder="10"
            min="0"
          />
        </div>
      </div>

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
          className="btn-primary"
          disabled={loading}
        >
          {loading ? 'Saving...' : product ? 'Update Product' : 'Add Product'}
        </button>
      </div>
    </form>
  )
}

function Products() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [stockFilter, setStockFilter] = useState('')
  const [sortBy, setSortBy] = useState('created_at')
  const [sortOrder, setSortOrder] = useState('desc')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const toast = useToast()

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      const [productsData, categoriesData] = await Promise.all([
        productsAPI.getAll(),
        categoriesAPI.getAll()
      ])
      setProducts(productsData)
      setCategories(categoriesData)
    } catch (error) {
      toast.error('Failed to load products')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const filteredProducts = useMemo(() => {
    let filtered = [...products]

    // Search filter
    if (search) {
      const searchLower = search.toLowerCase()
      filtered = filtered.filter(p => 
        p.name.toLowerCase().includes(searchLower) ||
        (p.sku && p.sku.toLowerCase().includes(searchLower))
      )
    }

    // Category filter
    if (categoryFilter) {
      filtered = filtered.filter(p => p.category === categoryFilter)
    }

    // Stock filter
    if (stockFilter === 'outOfStock') {
      filtered = filtered.filter(p => p.stock === 0)
    } else if (stockFilter === 'lowStock') {
      filtered = filtered.filter(p => p.stock > 0 && p.stock <= p.minStock)
    } else if (stockFilter === 'inStock') {
      filtered = filtered.filter(p => p.stock > p.minStock)
    }

    // Sorting
    filtered.sort((a, b) => {
      let comparison = 0
      switch (sortBy) {
        case 'name':
          comparison = a.name.localeCompare(b.name)
          break
        case 'price':
          comparison = (a.price || 0) - (b.price || 0)
          break
        case 'stock':
          comparison = (a.stock || 0) - (b.stock || 0)
          break
        case 'category':
          comparison = (a.category || '').localeCompare(b.category || '')
          break
        default:
          comparison = new Date(b.created_at) - new Date(a.created_at)
      }
      return sortOrder === 'asc' ? comparison : -comparison
    })

    return filtered
  }, [products, search, categoryFilter, stockFilter, sortBy, sortOrder])

  async function handleSaveProduct(data) {
    try {
      setSaving(true)
      if (editingProduct) {
        await productsAPI.update(editingProduct.id, data)
        toast.success('Product updated successfully')
      } else {
        await productsAPI.create(data)
        toast.success('Product added successfully')
      }
      setModalOpen(false)
      setEditingProduct(null)
      loadData()
    } catch (error) {
      toast.error(error.message || 'Failed to save product')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteProduct(id) {
    try {
      await productsAPI.delete(id)
      toast.success('Product deleted successfully')
      setDeleteConfirm(null)
      loadData()
    } catch (error) {
      toast.error(error.message || 'Failed to delete product')
    }
  }

  function openEditModal(product) {
    setEditingProduct(product)
    setModalOpen(true)
  }

  function openAddModal() {
    setEditingProduct(null)
    setModalOpen(true)
  }

  function handleSort(column) {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(column)
      setSortOrder('asc')
    }
  }

  function SortIcon({ column }) {
    if (sortBy !== column) {
      return <ArrowUpDown className="w-4 h-4 text-secondary-400" />
    }
    return sortOrder === 'asc' 
      ? <ArrowUp className="w-4 h-4 text-primary-600" />
      : <ArrowDown className="w-4 h-4 text-primary-600" />
  }

  function getStockStatus(product) {
    if (product.stock === 0) {
      return { label: 'Out of Stock', color: 'bg-red-100 text-red-700' }
    }
    if (product.stock <= product.minStock) {
      return { label: 'Low Stock', color: 'bg-amber-100 text-amber-700' }
    }
    return { label: 'In Stock', color: 'bg-emerald-100 text-emerald-700' }
  }

  if (loading) {
    return <PageLoader />
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Products</h1>
          <p className="text-secondary-500 mt-1">Manage your inventory and product catalog</p>
        </div>
        <button onClick={openAddModal} className="btn-primary">
          <Plus className="w-5 h-5" />
          Add Product
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-400" />
            <input
              type="text"
              placeholder="Search products by name or SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-10"
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="input-field w-auto"
            >
              <option value="">All Categories</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value)}
              className="input-field w-auto"
            >
              <option value="">All Stock</option>
              <option value="inStock">In Stock</option>
              <option value="lowStock">Low Stock</option>
              <option value="outOfStock">Out of Stock</option>
            </select>
          </div>
        </div>
      </div>

      {/* Products Table */}
      {filteredProducts.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No products found"
          description={search || categoryFilter || stockFilter 
            ? "Try adjusting your filters" 
            : "Add your first product to get started"
          }
          action={
            !search && !categoryFilter && !stockFilter && (
              <button onClick={openAddModal} className="btn-primary">
                <Plus className="w-5 h-5" />
                Add Product
              </button>
            )
          }
        />
      ) : (
        <div className="table-container bg-white">
          <table className="w-full">
            <thead>
              <tr className="table-header">
                <th className="text-left p-4">
                  <button 
                    onClick={() => handleSort('name')}
                    className="flex items-center gap-2 hover:text-secondary-900"
                  >
                    Product <SortIcon column="name" />
                  </button>
                </th>
                <th className="text-left p-4">SKU</th>
                <th className="text-left p-4">
                  <button 
                    onClick={() => handleSort('category')}
                    className="flex items-center gap-2 hover:text-secondary-900"
                  >
                    Category <SortIcon column="category" />
                  </button>
                </th>
                <th className="text-right p-4">
                  <button 
                    onClick={() => handleSort('price')}
                    className="flex items-center gap-2 hover:text-secondary-900 ml-auto"
                  >
                    Price <SortIcon column="price" />
                  </button>
                </th>
                <th className="text-right p-4">
                  <button 
                    onClick={() => handleSort('stock')}
                    className="flex items-center gap-2 hover:text-secondary-900 ml-auto"
                  >
                    Stock <SortIcon column="stock" />
                  </button>
                </th>
                <th className="text-center p-4">Status</th>
                <th className="text-right p-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-secondary-100">
              {filteredProducts.map(product => {
                const status = getStockStatus(product)
                return (
                  <tr key={product.id} className="hover:bg-secondary-50 transition-colors">
                    <td className="p-4">
                      <div>
                        <p className="font-medium text-secondary-900">{product.name}</p>
                        <p className="text-sm text-secondary-500">{product.unit}</p>
                      </div>
                    </td>
                    <td className="p-4 text-secondary-600">
                      {product.sku || '-'}
                    </td>
                    <td className="p-4">
                      {product.category ? (
                        <span className="px-2.5 py-1 bg-secondary-100 text-secondary-700 rounded-lg text-sm">
                          {product.category}
                        </span>
                      ) : '-'}
                    </td>
                    <td className="p-4 text-right font-medium text-secondary-900">
                      {formatCurrency(product.price)}
                    </td>
                    <td className="p-4 text-right">
                      <span className="font-medium text-secondary-900">{formatNumber(product.stock)}</span>
                      <span className="text-secondary-500 text-sm"> / {product.minStock}</span>
                    </td>
                    <td className="p-4 text-center">
                      <span className={`px-2.5 py-1 rounded-lg text-xs font-medium ${status.color}`}>
                        {status.label}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEditModal(product)}
                          className="p-2 text-secondary-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(product)}
                          className="p-2 text-secondary-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Summary */}
      <div className="flex items-center justify-between text-sm text-secondary-500">
        <p>Showing {filteredProducts.length} of {products.length} products</p>
      </div>

      {/* Add/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); setEditingProduct(null) }}
        title={editingProduct ? 'Edit Product' : 'Add New Product'}
      >
        <ProductForm
          product={editingProduct}
          onSubmit={handleSaveProduct}
          onCancel={() => { setModalOpen(false); setEditingProduct(null) }}
          loading={saving}
        />
      </Modal>

      {/* Delete Confirmation */}
      <Modal
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        title="Delete Product"
        size="sm"
      >
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-8 h-8 text-red-600" />
          </div>
          <h3 className="text-lg font-semibold text-secondary-900 mb-2">
            Delete "{deleteConfirm?.name}"?
          </h3>
          <p className="text-secondary-500 mb-6">
            This action cannot be undone. The product will be permanently removed.
          </p>
          <div className="flex gap-3 justify-center">
            <button 
              onClick={() => setDeleteConfirm(null)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button 
              onClick={() => handleDeleteProduct(deleteConfirm?.id)}
              className="btn-danger"
            >
              Delete Product
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default Products
