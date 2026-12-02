const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../src/app');
const setupTestDB = require('../utils/setupTestDB');
const { Booking, Tour } = require('../../src/models');
const { overview } = require('../../src/services/dashboard.service');
const { userOne, admin, insertUsers } = require('../fixtures/user.fixture');
const { userOneAccessToken, adminAccessToken } = require('../fixtures/token.fixture');

setupTestDB();
const now = new Date('2026-12-02T05:00:00Z');
const tourId = mongoose.Types.ObjectId();
const booking = (overrides = {}) => ({
  userId: userOne._id,
  tourId,
  numberOfPeople: 2,
  startDate: new Date('2027-01-15'),
  endDate: new Date('2027-01-18'),
  totalPrice: 1000000,
  status: 'confirmed',
  paymentStatus: 'paid',
  createdAt: new Date('2026-12-01T20:00:00Z'),
  updatedAt: now,
  ...overrides,
});

beforeEach(async () => {
  await insertUsers([admin, userOne]);
  await Tour.create({ _id: tourId, name: 'Đà Nẵng', destination: 'Đà Nẵng', pricePerPerson: 500000 });
});

test('only admins can access dashboard and period is validated', async () => {
  await request(app).get('/v1/admin/dashboard').expect(401);
  await request(app).get('/v1/admin/dashboard').set('Authorization', `Bearer ${userOneAccessToken}`).expect(403);
  await request(app).get('/v1/admin/dashboard?period=bad').set('Authorization', `Bearer ${adminAccessToken}`).expect(400);
  const result = await request(app)
    .get('/v1/admin/dashboard')
    .set('Authorization', `Bearer ${adminAccessToken}`)
    .expect(200);
  expect(result.body.summary).toEqual({ bookings: 0, booked: 0, paid: 0, travelers: 0 });
  expect(result.body.monthly).toHaveLength(6);
});

test('paid totals exclude cancelled, unpaid and refunded bookings; totals exclude cancellations', async () => {
  await Booking.collection.insertMany([
    booking(),
    booking({ status: 'pending', paymentStatus: 'unpaid', totalPrice: 2000000 }),
    booking({ status: 'cancelled', totalPrice: 9000000 }),
    booking({ paymentStatus: 'refunded', totalPrice: 3000000 }),
  ]);
  const result = await overview('30', now);
  expect(result.summary).toEqual({ bookings: 4, booked: 6000000, paid: 1000000, travelers: 6 });
  expect(result.statuses.find((entry) => entry.status === 'pending').count).toBe(1);
  expect(result.popular[0].bookings).toBe(3);
  // 20:00 UTC on Dec 1 belongs to Dec 2 in Vietnam.
  expect(result.monthly.find((entry) => entry.key === '2026-12').paid).toBe(1000000);
  expect(result.bookingTrend.find((entry) => entry.key === '2026-12-02').count).toBe(4);
  expect(result.bookingTrend.find((entry) => entry.key === '2026-12-01').count).toBe(0);
  expect(result.bookingTrend.reduce((sum, point) => sum + point.count, 0)).toBe(4);
  expect(result.bookingTrend).toHaveLength(31);
});

test('period filters do not truncate all-time pending queue; no future-created bookings are counted', async () => {
  await Booking.collection.insertMany([
    booking(),
    booking({ status: 'pending', paymentStatus: 'unpaid', createdAt: new Date('2026-09-01') }),
    booking({ createdAt: new Date('2027-01-01') }),
  ]);
  expect((await overview('30', now)).summary.bookings).toBe(1);
  const result = await overview('all', now);
  expect(result.summary.bookings).toBe(2);
  expect(result.pendingAllTime).toBe(1);
  expect(result.recent).toHaveLength(2);
  expect(result.bookingTrend).toHaveLength(6);
  expect(result.bookingTrend.find((entry) => entry.key === '2026-09').count).toBe(1);
});

test('missing referenced customer or tour does not break recent bookings', async () => {
  await Booking.collection.insertOne(booking({ userId: mongoose.Types.ObjectId(), tourId: mongoose.Types.ObjectId() }));
  const result = await overview('30', now);
  expect(result.recent[0].customer).toBe('Khách hàng đã xóa');
  expect(result.recent[0].tour).toBe('Tour đã xóa');
});
