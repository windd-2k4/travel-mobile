const express = require('express');
const Joi = require('joi');
const auth = require('../../middlewares/auth');
const validate = require('../../middlewares/validate');
const catchAsync = require('../../utils/catchAsync');
const dashboard = require('../../services/dashboard.service');

const router = express.Router();
router.get(
  '/',
  auth('getUsers', 'manageBookings'),
  validate({ query: Joi.object({ period: Joi.string().valid('30', '90', 'all').default('30') }) }),
  catchAsync(async (req, res) => {
    res.send(await dashboard.overview(req.query.period));
  })
);
module.exports = router;
