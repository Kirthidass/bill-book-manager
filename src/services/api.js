const API_BASE = '/api'

// Generic fetch wrapper with error handling
async function fetchAPI(endpoint, options = {}) {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error || 'API request failed')
  }

  return data
}

// Products API
export const productsAPI = {
  getAll: (params = {}) => {
    const searchParams = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value) searchParams.append(key, value)
    })
    const query = searchParams.toString()
    return fetchAPI(`/products${query ? `?${query}` : ''}`)
  },

  getById: (id) => fetchAPI(`/products/${id}`),

  create: (product) => fetchAPI('/products', {
    method: 'POST',
    body: JSON.stringify(product),
  }),

  update: (id, product) => fetchAPI(`/products/${id}`, {
    method: 'PUT',
    body: JSON.stringify(product),
  }),

  delete: (id) => fetchAPI(`/products/${id}`, {
    method: 'DELETE',
  }),

  getLowStock: () => fetchAPI('/products/alerts/low-stock'),
  
  getOutOfStock: () => fetchAPI('/products/alerts/out-of-stock'),
}

// Bills API
export const billsAPI = {
  getAll: (params = {}) => {
    const searchParams = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value) searchParams.append(key, value)
    })
    const query = searchParams.toString()
    return fetchAPI(`/bills${query ? `?${query}` : ''}`)
  },

  getById: (id) => fetchAPI(`/bills/${id}`),

  create: (bill) => fetchAPI('/bills', {
    method: 'POST',
    body: JSON.stringify(bill),
  }),

  delete: (id) => fetchAPI(`/bills/${id}`, {
    method: 'DELETE',
  }),
}

// Orders API
export const ordersAPI = {
  getAll: (params = {}) => {
    const searchParams = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value) searchParams.append(key, value)
    })
    const query = searchParams.toString()
    return fetchAPI(`/orders${query ? `?${query}` : ''}`)
  },

  getById: (id) => fetchAPI(`/orders/${id}`),

  create: (order) => fetchAPI('/orders', {
    method: 'POST',
    body: JSON.stringify(order),
  }),

  update: (id, order) => fetchAPI(`/orders/${id}`, {
    method: 'PUT',
    body: JSON.stringify(order),
  }),

  delete: (id) => fetchAPI(`/orders/${id}`, {
    method: 'DELETE',
  }),
}

// Analytics API
export const analyticsAPI = {
  get: (params = {}) => {
    const searchParams = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value) searchParams.append(key, value)
    })
    const query = searchParams.toString()
    return fetchAPI(`/analytics${query ? `?${query}` : ''}`)
  },
}

// Categories API
export const categoriesAPI = {
  getAll: () => fetchAPI('/categories'),
}

export default {
  products: productsAPI,
  bills: billsAPI,
  orders: ordersAPI,
  analytics: analyticsAPI,
  categories: categoriesAPI,
}
