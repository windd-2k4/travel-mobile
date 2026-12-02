const express = require('express');
const rateLimit = require('express-rate-limit');
const validate = require('../../middlewares/validate');
const catchAsync = require('../../utils/catchAsync');
const validation = require('../../validations/chat.validation');
const chat = require('../../services/chat.service');
const auth = require('../../middlewares/auth');

const router = express.Router();

router.get('/status', (req, res) => res.send(chat.getStatus()));
router.get(
  '/history',
  auth(),
  catchAsync(async (req, res) => res.send({ messages: await chat.getHistory(req.user.id) }))
);
router.delete(
  '/history',
  auth(),
  catchAsync(async (req, res) => {
    await chat.clearHistory(req.user.id);
    res.status(204).send();
  })
);
router.get(
  '/metrics',
  auth('getUsers'),
  catchAsync(async (req, res) => res.send(await chat.getMetrics()))
);
router.post(
  '/messages/me',
  auth(),
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    message: { message: 'Bạn đã gửi nhiều tin nhắn. Vui lòng thử lại sau ít phút.' },
  }),
  validate(validation.authenticatedMessage),
  catchAsync(async (req, res) => res.send(await chat.respondForUser(req.user.id, req.body.message)))
);
// Public travel advice, including guests. Never exposes bookings or user records.
router.post(
  '/messages',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: { message: 'Bạn đã gửi nhiều tin nhắn. Vui lòng thử lại sau ít phút.' },
  }),
  validate(validation.message),
  catchAsync(async (req, res) => {
    res.send(await chat.respond(req.body.message, req.body.history));
  })
);

module.exports = router;
