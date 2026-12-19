const express = require('express');
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const { getUserId } = require('../session');
const router = express.Router();

router.post('/', async (req, res) => {
  try {
    const { customerName, email, address, phone, city, pincode, paymentMethod, items } = req.body;
    if (!Array.isArray(items) || items.length === 0 ||
        items.some(item => !item || !Number.isInteger(item.quantity) || item.quantity < 1)) {
      return res.status(400).json({ message: 'Add at least one item with a positive whole quantity.' });
    }
    if (paymentMethod && !['cod', 'upi', 'card'].includes(paymentMethod)) {
      return res.status(400).json({ message: 'Invalid payment method.' });
    }
    for (const item of items) {
      if (!item.product || !await Product.exists({ _id: item.product })) {
        return res.status(400).json({ message: 'Product not found.' });
      }
    }
    const userId = getUserId(req);
    const order = await Order.create({ user: userId || undefined, customerName, email, address, phone, city, pincode, paymentMethod, items });
    if (userId) {
      try {
        await User.updateOne({ _id: userId }, { $set: { cart: [] } });
      } catch (error) {
        console.error('Order saved, but cart could not be cleared.');
      }
    }
    res.status(201).json(order);
  } catch (error) {
    res.status(400).json({ message: 'Could not save order. Check the fields.' });
  }
});

// Show only the status for an order ID.
router.get('/:id', async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).select('status');
    if (!order) return res.status(404).json({ message: 'Order not found.' });
    res.json({ status: order.status || 'Received' });
  } catch (error) {
    res.status(400).json({ message: 'Invalid order ID.' });
  }
});

module.exports = router;