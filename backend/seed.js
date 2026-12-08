require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Hub = require('./models/Hub');
const Customer = require('./models/Customer');

const hubs = [
  { name: 'Ahmedabad Central Hub', city: 'Ahmedabad', pincode: '380001', isOperational: true },
  { name: 'Surat Gateway', city: 'Surat', pincode: '395003', isOperational: true },
  { name: 'Vadodara Depot', city: 'Vadodara', pincode: '390001', isOperational: false }
];

async function seed() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is missing. Copy backend/.env.example to backend/.env');
  }

  await mongoose.connect(process.env.MONGO_URI);

  for (const hub of hubs) {
    await Hub.findOneAndUpdate({ name: hub.name }, hub, { upsert: true, new: true, setDefaultsOnInsert: true });
  }

  const agentEmail = 'agent@swiftparcel.test';
  const customerEmail = 'customer@swiftparcel.test';
  const agentHash = await bcrypt.hash('Agent@123', 10);
  const customerHash = await bcrypt.hash('Customer@123', 10);

  await Customer.findOneAndUpdate(
    { email: agentEmail },
    {
      name: 'Depot Agent',
      email: agentEmail,
      password: agentHash,
      phone: '9876543210',
      role: 'agent'
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await Customer.findOneAndUpdate(
    { email: customerEmail },
    {
      name: 'Asha Patel',
      email: customerEmail,
      password: customerHash,
      phone: '9123456780',
      role: 'customer'
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  console.log('Seeded 3 hubs (Vadodara Depot is not operational).');
  console.log('Agent login (role set directly in MongoDB): agent@swiftparcel.test / Agent@123');
  console.log('Customer login: customer@swiftparcel.test / Customer@123');
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error(err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
