require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const Hub = require('./models/Hub');

const hubs = [
  { name: 'Ahmedabad Central', city: 'Ahmedabad', pincode: '380001', isOperational: true },
  { name: 'Vadodara Hub', city: 'Vadodara', pincode: '390001', isOperational: true },
  { name: 'Surat Hub', city: 'Surat', pincode: '395003', isOperational: false }
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    for (const hub of hubs) {
      await Hub.updateOne(
        { name: hub.name, city: hub.city },
        { $setOnInsert: hub },
        { upsert: true, runValidators: true, timestamps: { updatedAt: false } }
      );
    }
    console.log('Seed hubs are ready');
  } catch (error) {
    console.error('Seeding failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
