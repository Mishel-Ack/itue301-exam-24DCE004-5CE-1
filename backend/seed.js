require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Hub = require('./models/Hub');
const Customer = require('./models/Customer');
const Parcel = require('./models/Parcel');

const hubs = [
  { name: 'Ahmedabad Central Hub', city: 'Ahmedabad', pincode: '380001', isOperational: true },
  { name: 'Surat Gateway',         city: 'Surat',      pincode: '395003', isOperational: true },
  { name: 'Vadodara Depot',        city: 'Vadodara',   pincode: '390001', isOperational: false },
  { name: 'Mumbai North Hub',      city: 'Mumbai',     pincode: '400001', isOperational: true },
  { name: 'Pune Express Centre',   city: 'Pune',       pincode: '411001', isOperational: true },
  { name: 'Rajkot Sorting Hub',    city: 'Rajkot',     pincode: '360001', isOperational: true },
];

const destinations = [
  'Delhi', 'Bangalore', 'Chennai', 'Kolkata', 'Hyderabad',
  'Jaipur', 'Lucknow', 'Chandigarh', 'Bhopal', 'Nagpur',
  'Indore', 'Coimbatore', 'Visakhapatnam', 'Patna', 'Kochi',
  'Mysuru', 'Agra', 'Varanasi', 'Madurai', 'Srinagar'
];

const statuses = ['booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];
const serviceTypes = ['standard', 'express'];

function computeCharge(weightKg, serviceType) {
  const base = 50 + 20 * weightKg;
  return Math.round(serviceType === 'express' ? base * 1.5 : base);
}

function randomFrom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomWeight() {
  return Math.round((Math.random() * 19.9 + 0.1) * 10) / 10;
}

function randomDate(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - Math.floor(Math.random() * daysAgo));
  d.setHours(Math.floor(Math.random() * 24), Math.floor(Math.random() * 60));
  return d;
}

async function seed() {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI missing');
  await mongoose.connect(process.env.MONGO_URI);

  // ── Hubs ────────────────────────────────────────────────────────────────
  const savedHubs = [];
  for (const hub of hubs) {
    const h = await Hub.findOneAndUpdate({ name: hub.name }, hub, {
      upsert: true, new: true, setDefaultsOnInsert: true
    });
    savedHubs.push(h);
  }
  const operationalHubs = savedHubs.filter(h => h.isOperational);
  console.log(`✔  ${savedHubs.length} hubs seeded (${operationalHubs.length} operational)`);

  // ── Accounts ─────────────────────────────────────────────────────────────
  const agentHash    = await bcrypt.hash('Agent@123', 10);
  const customerHash = await bcrypt.hash('Customer@123', 10);
  const extraHash    = await bcrypt.hash('Test@1234', 10);

  const agentDoc = await Customer.findOneAndUpdate(
    { email: 'agent@swiftparcel.test' },
    { name: 'Depot Agent', email: 'agent@swiftparcel.test', password: agentHash, phone: '9876543210', role: 'agent' },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const customerDoc = await Customer.findOneAndUpdate(
    { email: 'customer@swiftparcel.test' },
    { name: 'Asha Patel', email: 'customer@swiftparcel.test', password: customerHash, phone: '9123456780', role: 'customer' },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  // Extra customers so parcels look realistic
  const extraCustomers = [
    { name: 'Rohan Mehta',   email: 'rohan@swiftparcel.test',   phone: '9000000001' },
    { name: 'Priya Shah',    email: 'priya@swiftparcel.test',    phone: '9000000002' },
    { name: 'Kabir Verma',   email: 'kabir@swiftparcel.test',    phone: '9000000003' },
    { name: 'Nisha Desai',   email: 'nisha@swiftparcel.test',    phone: '9000000004' },
    { name: 'Arjun Joshi',   email: 'arjun@swiftparcel.test',    phone: '9000000005' },
  ];

  const allCustomers = [customerDoc];
  for (const c of extraCustomers) {
    const doc = await Customer.findOneAndUpdate(
      { email: c.email },
      { ...c, password: extraHash, role: 'customer' },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    allCustomers.push(doc);
  }
  console.log(`✔  ${allCustomers.length} customer accounts ready`);

  // ── Parcels ──────────────────────────────────────────────────────────────
  // Clear existing parcels so re-runs are clean
  await Parcel.deleteMany({});

  const parcels = [];
  const total = 60;

  for (let i = 0; i < total; i++) {
    const customer   = randomFrom(allCustomers);
    const hub        = randomFrom(operationalHubs);
    const destination = randomFrom(destinations);
    const weightKg   = randomWeight();
    const serviceType = randomFrom(serviceTypes);
    const charge     = computeCharge(weightKg, serviceType);
    const status     = randomFrom(statuses);
    const createdAt  = randomDate(60);

    parcels.push({
      trackingId:      `SP${Date.now()}${String(i).padStart(4, '0')}`,
      customerId:      customer._id,
      originHubId:     hub._id,
      destinationCity: destination,
      weightKg,
      serviceType,
      charge,
      status,
      createdAt,
      updatedAt: createdAt,
    });

    // small delay to guarantee unique timestamp-based trackingIds
    await new Promise(r => setTimeout(r, 2));
  }

  await Parcel.insertMany(parcels, { timestamps: false });
  console.log(`✔  ${total} parcels seeded`);

  // Status breakdown
  const breakdown = {};
  for (const p of parcels) breakdown[p.status] = (breakdown[p.status] || 0) + 1;
  console.log('   Status breakdown:', breakdown);

  console.log('\n── Test credentials ──────────────────────────────────────');
  console.log('  Customer : customer@swiftparcel.test  /  Customer@123');
  console.log('  Agent    : agent@swiftparcel.test     /  Agent@123');
  console.log('─────────────────────────────────────────────────────────\n');

  await mongoose.disconnect();
}

seed().catch(async err => {
  console.error(err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
