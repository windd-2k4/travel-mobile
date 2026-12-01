const express = require('express');
const rateLimit = require('express-rate-limit');
const validate = require('../../middlewares/validate');
const catchAsync = require('../../utils/catchAsync');
const validation = require('../../validations/chat.validation');
const chat = require('../../services/chat.service');

const router = express.Router();

router.get('/status', (req, res) => res.send(chat.getStatus()));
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
