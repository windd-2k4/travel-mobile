const fs = require('fs');
const os = require('os');
const path = require('path');

const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'travel-avatar-tests-'));
process.env.AVATAR_STORAGE_DIR = directory;

const request = require('supertest');
const sharp = require('sharp');
const app = require('../../src/app');
const setupTestDB = require('../utils/setupTestDB');
const { User } = require('../../src/models');
const { userOne, userTwo, admin, insertUsers } = require('../fixtures/user.fixture');
const { userOneAccessToken, adminAccessToken } = require('../fixtures/token.fixture');

setupTestDB();
let picture;
beforeAll(async () => {
  picture = await sharp({ create: { width: 800, height: 600, channels: 3, background: '#267a67' } })
    .withMetadata({ orientation: 6 })
    .png()
    .toBuffer();
});
beforeEach(async () => insertUsers([userOne, userTwo, admin]));
afterAll(() => {
  // This directory was created by this suite, never the application's upload directory.
  if (
    path.dirname(directory) !== path.resolve(os.tmpdir()) ||
    !path.basename(directory).startsWith('travel-avatar-tests-')
  ) {
    throw new Error('Unexpected test avatar directory');
  }
  fs.rmSync(directory, { recursive: true, force: true });
});

const upload = (token = userOneAccessToken) =>
  request(app).put('/v1/users/me/avatar').set('Authorization', `Bearer ${token}`);

test('upload requires authentication', async () => {
  await request(app).put('/v1/users/me/avatar').attach('avatar', picture, 'photo.png').expect(401);
});

test('normal users upload only their own avatar; server normalizes the image and persists it across login', async () => {
  const result = await upload().field('name', '  Avatar User  ').attach('avatar', picture, '../../photo.png').expect(200);
  expect(result.body).toMatchObject({ id: userOne._id.toString(), name: 'Avatar User', role: 'user' });
  expect(result.body).not.toHaveProperty('password');
  expect(result.body.avatarUrl).toMatch(/^\/uploads\/avatars\/[a-f0-9]{36}\.jpg$/);
  expect((await User.findById(userTwo._id)).avatarUrl).toBeUndefined();
  expect((await User.findById(userOne._id)).avatarUrl).toBe(result.body.avatarUrl);
  const image = await request(app).get(result.body.avatarUrl).expect(200);
  expect(image.headers['content-type']).toMatch(/image\/jpeg/);
  expect(image.headers['cross-origin-resource-policy']).toBe('cross-origin');
  expect(image.headers['x-content-type-options']).toBe('nosniff');
  const metadata = await sharp(image.body).metadata();
  expect(metadata).toMatchObject({ width: 512, height: 512, format: 'jpeg' });
  expect(metadata.exif).toBeUndefined();
  const login = await request(app).post('/v1/auth/login').send({ email: userOne.email, password: 'password1' }).expect(200);
  expect(login.body.user.avatarUrl).toBe(result.body.avatarUrl);
});

test('admins upload avatars through the same self-service endpoint', async () => {
  const result = await upload(adminAccessToken).attach('avatar', picture, 'admin.png').expect(200);
  expect(result.body.id).toBe(admin._id.toString());
  expect(result.body.role).toBe('admin');
});

test('replacing or removing an avatar removes only the managed old image', async () => {
  const first = await upload().attach('avatar', picture, 'first.png').expect(200);
  const second = await upload().attach('avatar', picture, 'second.png').expect(200);
  expect(second.body.avatarUrl).not.toBe(first.body.avatarUrl);
  await request(app).get(first.body.avatarUrl).expect(404);
  const removed = await request(app)
    .delete('/v1/users/me/avatar')
    .set('Authorization', `Bearer ${userOneAccessToken}`)
    .send({ name: 'Still here' })
    .expect(200);
  expect(removed.body).not.toHaveProperty('avatarUrl');
  expect(removed.body.name).toBe('Still here');
  await request(app).get(second.body.avatarUrl).expect(404);
  expect((await User.findById(userOne._id)).avatarUrl).toBeUndefined();
});

test('missing, corrupt, non-image and oversized files are rejected without changing the profile', async () => {
  await upload().expect(400);
  await upload()
    .attach('avatar', Buffer.from('not an image'), { filename: 'fake.jpg', contentType: 'image/jpeg' })
    .expect(400);
  await upload()
    .attach('avatar', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'), {
      filename: 'fake.png',
      contentType: 'image/png',
    })
    .expect(400);
  await upload()
    .attach('avatar', Buffer.from('document'), { filename: 'fake.pdf', contentType: 'application/pdf' })
    .expect(400);
  await upload()
    .attach('avatar', Buffer.alloc(5 * 1024 * 1024 + 1), { filename: 'large.jpg', contentType: 'image/jpeg' })
    .expect(413);
  expect((await User.findById(userOne._id)).avatarUrl).toBeUndefined();
});

test('avatar endpoints reject role changes, targeting another account and invalid names', async () => {
  await upload().field('role', 'admin').attach('avatar', picture, 'photo.png').expect(400);
  await upload().field('userId', userTwo._id.toString()).attach('avatar', picture, 'photo.png').expect(400);
  await upload().field('name', ' ').attach('avatar', picture, 'photo.png').expect(400);
  await request(app)
    .put(`/v1/users/${userTwo._id}/avatar`)
    .set('Authorization', `Bearer ${userOneAccessToken}`)
    .attach('avatar', picture, 'photo.png')
    .expect(404);
  expect((await User.findById(userOne._id)).role).toBe('user');
  expect((await User.findById(userTwo._id)).avatarUrl).toBeUndefined();
});
