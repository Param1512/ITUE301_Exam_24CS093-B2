const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');

const router = express.Router();

function publicCustomer(customer) {
  return {
    id: customer.id,
    name: customer.name,
    email: customer.email,
    phone: customer.phone ?? null,
    role: customer.role
  };
}

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body || {};
    if (typeof name !== 'string' || !name.trim() ||
        typeof email !== 'string' || !email.trim() ||
        typeof password !== 'string' || !password.trim() ||
        Buffer.byteLength(password, 'utf8') > 72) {
      return res.status(400).json({
        success: false,
        message: 'Name, email and password are required. Password must be at most 72 bytes.'
      });
    }

    const hash = await bcrypt.hash(password, 10);
    const customer = await Customer.create({ name, email, password: hash, phone, role: 'customer' });
    res.status(201).json({ success: true, customer: publicCustomer(customer) });
  } catch (error) {
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' ||
        !password || Buffer.byteLength(password, 'utf8') > 72) {
      return res.status(400).json({ success: false, message: 'Valid email and password are required' });
    }

    const customer = await Customer.findOne({ email: email.trim().toLowerCase() }).select('+password');
    if (!customer || !await bcrypt.compare(password, customer.password)) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const token = jwt.sign({ id: customer.id, role: customer.role }, process.env.JWT_SECRET, {
      expiresIn: '1h'
    });
    res.json({ success: true, token, customer: publicCustomer(customer) });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
