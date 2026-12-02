const mongoose = require('mongoose');
const setupTestDB = require('../utils/setupTestDB');
const { User, Booking } = require('../../src/models');
const { seedDemoAccounts } = require('../../scripts/demoAccounts');

setupTestDB();
const keys = ['SEED_ADMIN_EMAIL', 'SEED_ADMIN_PASSWORD', 'SEED_USER_EMAIL', 'SEED_USER_PASSWORD'];
let original;
beforeEach(() => {
  original = keys.map((key) => process.env[key]);
  process.env.SEED_ADMIN_EMAIL = 'demo-admin@example.com';
  process.env.SEED_ADMIN_PASSWORD = 'DemoPassword123';
  process.env.SEED_USER_EMAIL = 'demo-user@example.com';
  process.env.SEED_USER_PASSWORD = 'DemoPassword123';
});
afterEach(() => {
  keys.forEach((key, index) => {
    if (original[index] === undefined) delete process.env[key];
    else process.env[key] = original[index];
  });
});

test('migrates original demo accounts without changing booking ownership and hashes passwords', async () => {
  const admin = await User.create({
    name: 'Admin',
    email: 'admin@travel-mobile.local',
    password: 'Original123',
    role: 'admin',
  });
  const customer = await User.create({
    name: 'Customer',
    email: 'user@travel-mobile.local',
    password: 'Original123',
    role: 'user',
  });
  const bookingId = mongoose.Types.ObjectId();
  await Booking.collection.insertOne({ _id: bookingId, userId: customer._id });
  const result = await seedDemoAccounts();
  expect(String(result.admin._id)).toBe(String(admin._id));
  expect(String(result.customer._id)).toBe(String(customer._id));
  expect(result.admin.role).toBe('admin');
  expect(result.customer.role).toBe('user');
  expect(await result.admin.isPasswordMatch('DemoPassword123')).toBe(true);
  expect(await result.customer.isPasswordMatch('DemoPassword123')).toBe(true);
  expect(result.customer.password).not.toBe('DemoPassword123');
  expect(String((await Booking.findById(bookingId)).userId)).toBe(String(customer._id));
  await seedDemoAccounts();
  expect(await User.countDocuments()).toBe(2);
  expect(await Booking.countDocuments()).toBe(1);
});

test('validates both accounts before any updates', async () => {
  await User.create({ name: 'Admin', email: 'admin@travel-mobile.local', password: 'Original123', role: 'admin' });
  process.env.SEED_USER_PASSWORD = 'short';
  await expect(seedDemoAccounts()).rejects.toThrow();
  expect(await User.countDocuments()).toBe(1);
  expect(await User.findOne({ email: 'admin@travel-mobile.local' })).not.toBeNull();
  expect(await User.findOne({ email: 'demo-admin@example.com' })).toBeNull();
});
