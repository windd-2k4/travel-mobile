/* eslint-disable no-console */
const mongoose = require('mongoose');
const config = require('../src/config/config');
const { seedDemoAccounts } = require('./demoAccounts');

const seed = async () => {
  await mongoose.connect(config.mongoose.url, config.mongoose.options);
  const { admin, customer } = await seedDemoAccounts();
  // Print only identities and roles, never password hashes, passwords or tokens.
  console.table([admin, customer].map((user) => ({ id: String(user._id), email: user.email, role: user.role })));
  console.log('Demo accounts updated. Existing bookings and catalog data were preserved.');
};
seed()
  .catch(() => {
    console.error('Account seed failed. Check SEED_* settings and database connectivity.');
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
