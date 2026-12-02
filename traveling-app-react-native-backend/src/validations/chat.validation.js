const Joi = require('joi');

module.exports.message = {
  body: Joi.object({
    message: Joi.string().trim().min(1).max(2000).required(),
    history: Joi.array()
      .items(
        Joi.object({
          role: Joi.string().valid('user', 'assistant').required(),
          content: Joi.string().trim().min(1).max(4000).required(),
        })
      )
      .max(12)
      .default([]),
  }),
};

module.exports.authenticatedMessage = {
  body: Joi.object({ message: Joi.string().trim().min(1).max(2000).required() }),
};
