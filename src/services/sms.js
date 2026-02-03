// SMS Service - Twilio Integration for Bill Book Manager
// This module calls the backend API to send SMS via Twilio

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

// Validate phone number format
export const isValidPhoneNumber = (phone) => {
  if (!phone) return false
  const cleanPhone = phone.replace(/[\s\-\(\)]/g, '')
  // Support Indian numbers (+91), US numbers (+1), and other international formats
  const phoneRegex = /^\+?[1-9]\d{9,14}$/
  return phoneRegex.test(cleanPhone)
}

// Format phone number to E.164 format
const formatPhoneNumber = (phone) => {
  let cleanPhone = phone.replace(/[\s\-\(\)]/g, '')
  // If no country code, assume Indian number
  if (!cleanPhone.startsWith('+')) {
    if (cleanPhone.startsWith('91') && cleanPhone.length === 12) {
      cleanPhone = '+' + cleanPhone
    } else if (cleanPhone.length === 10) {
      cleanPhone = '+91' + cleanPhone
    } else {
      cleanPhone = '+' + cleanPhone
    }
  }
  return cleanPhone
}

// Format order message based on status
const formatOrderMessage = (order, status) => {
  const orderNumber = order.id || order.order_number || order.orderNumber || 'N/A'
  const customerName = order.customer_name || order.supplierName || 'Valued Customer'
  const totalAmount = order.total_amount || order.total || 0
  
  let message = ''
  
  if (status === 'Shipped') {
    message = `Dear ${customerName}, Your order #${orderNumber} has been shipped! Track your delivery. Total: ₹${totalAmount}. Thank you for choosing Agarwinz Enterprises!`
  } else if (status === 'Delivered') {
    message = `Dear ${customerName}, Your order #${orderNumber} has been delivered! Total: ₹${totalAmount}. Thank you for choosing Agarwinz Enterprises!`
  } else if (status === 'Cancelled') {
    message = `Dear ${customerName}, Your order #${orderNumber} has been cancelled. If you have questions, please contact us. Thank you for choosing Agarwinz Enterprises.`
  } else {
    message = `Dear ${customerName}, Your order #${orderNumber} is confirmed! Total: ₹${totalAmount}. Thank you for choosing Agarwinz Enterprises!`
  }
  
  return message
}

// Send SMS for order confirmation
export const sendOrderConfirmationSMS = async (order, status = 'Pending') => {
  // Check multiple possible phone field names
  const phoneNumber = order.customer_phone || order.phone || order.supplierContact
  
  if (!phoneNumber || !isValidPhoneNumber(phoneNumber)) {
    console.warn('⚠️ Invalid or missing phone number for SMS')
    return { success: false, message: 'Invalid phone number' }
  }
  
  const formattedPhone = formatPhoneNumber(phoneNumber)
  const message = formatOrderMessage(order, status)
  
  try {
    // Call backend API to send SMS
    const response = await fetch(`${API_BASE}/sms/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: formattedPhone,
        message: message
      })
    })
    
    const data = await response.json()
    
    if (data.success) {
      console.log('✅ SMS sent successfully:', data.sid)
      return { success: true, message: 'SMS sent successfully', sid: data.sid }
    } else {
      console.warn('⚠️ SMS not sent:', data.message)
      return { success: false, message: data.message }
    }
  } catch (error) {
    console.error('❌ Failed to send SMS:', error)
    return {
      success: false,
      message: error.message || 'SMS sending failed',
      error: error
    }
  }
}

// Send custom SMS
export const sendCustomSMS = async (phoneNumber, message) => {
  if (!phoneNumber || !isValidPhoneNumber(phoneNumber)) {
    return { success: false, message: 'Invalid phone number' }
  }
  
  const formattedPhone = formatPhoneNumber(phoneNumber)
  
  try {
    // Call backend API to send SMS
    const response = await fetch(`${API_BASE}/sms/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: formattedPhone,
        message: message
      })
    })
    
    const data = await response.json()
    
    if (data.success) {
      console.log('✅ Custom SMS sent:', data.sid)
      return { success: true, message: 'SMS sent successfully', sid: data.sid }
    } else {
      console.warn('⚠️ Custom SMS not sent:', data.message)
      return { success: false, message: data.message }
    }
  } catch (error) {
    console.error('❌ Failed to send custom SMS:', error)
    return {
      success: false,
      message: error.message || 'SMS sending failed',
      error: error
    }
  }
}

export default {
  sendOrderConfirmationSMS,
  sendCustomSMS,
  isValidPhoneNumber
}
