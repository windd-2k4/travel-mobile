const User = require('../src/models/user.model');

// Read credentials from the ignored local .env; never commit personal login details.
const getDemoAccounts = () => [
  {
    name: 'Travel Mobile Admin',
    email: (process.env.SEED_ADMIN_EMAIL || 'admin@travel-mobile.local').trim().toLowerCase(),
    password: process.env.SEED_ADMIN_PASSWORD || 'Admin1234',
    role: 'admin',
    isEmailVerified: true,
    legacyEmail: 'admin@travel-mobile.local',
  },
  {
    name: 'Nguyễn Minh Anh',
    email: (process.env.SEED_USER_EMAIL || 'user@travel-mobile.local').trim().toLowerCase(),
    password: process.env.SEED_USER_PASSWORD || 'User1234',
    role: 'user',
    isEmailVerified: true,
    legacyEmail: 'user@travel-mobile.local',
  },
];

const seedDemoAccounts = async () => {
  const definitions = getDemoAccounts();
  if (definitions[0].email === definitions[1].email) throw new Error('Admin and user demo emails must be different');
  // Validate both sets of credentials before changing either account.
  await Promise.all(definitions.map(({ legacyEmail, ...data }) => new User(data).validate()));
  const accounts = [];
  // Sequential saves keep the two identity migrations deterministic.
  // eslint-disable-next-line no-restricted-syntax
  for (const { legacyEmail, ...data } of definitions) {
    // eslint-disable-next-line no-await-in-loop
    let user = await User.findOne({ email: data.email });
    // Reuse original demo IDs to retain bookings, reviews and notifications.
    // eslint-disable-next-line no-await-in-loop
    if (!user) user = await User.findOne({ email: legacyEmail });
    if (user) {
      user.email = data.email;
      user.password = data.password;
      user.role = data.role;
      user.isEmailVerified = data.isEmailVerified;
    } else user = new User(data);
    // save() applies the existing bcrypt password hook.
    // eslint-disable-next-line no-await-in-loop
    accounts.push(await user.save());
  }
  return { admin: accounts[0], customer: accounts[1] };
};

module.exports = { seedDemoAccounts };
