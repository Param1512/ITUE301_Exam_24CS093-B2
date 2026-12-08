require('dotenv').config({ quiet: true });
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const requestLogger = require('./middleware/requestLogger');
const errorHandler = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const hubRoutes = require('./routes/hubRoutes');
const parcelRoutes = require('./routes/parcelRoutes');
const Customer = require('./models/Customer');
const Parcel = require('./models/Parcel');
const parcelEvents = require('./events/parcelEvents');
const notificationListener = require('./listeners/notificationListener');

const app = express();

app.use(requestLogger);
app.use(express.json());
app.use(cors());

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/hubs', hubRoutes);
app.use('/api/v1/parcels', parcelRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});
app.use(errorHandler);

async function start() {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is required');
    }
    await mongoose.connect(process.env.MONGO_URI);
    await Promise.all([Customer.init(), Parcel.init()]);
    parcelEvents.on('parcel-booked', notificationListener);
    const port = process.env.PORT || 5000;
    app.listen(port, () => console.log(`SwiftParcel API listening on port ${port}`));
  } catch (error) {
    console.error('Server startup failed:', error.message);
    await mongoose.disconnect();
    process.exitCode = 1;
  }
}

start();
