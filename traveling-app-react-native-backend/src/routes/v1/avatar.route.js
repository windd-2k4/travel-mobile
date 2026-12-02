const multer = require('multer');
const Joi = require('joi');
const httpStatus = require('http-status');
const auth = require('../../middlewares/auth');
const validate = require('../../middlewares/validate');
const catchAsync = require('../../utils/catchAsync');
const ApiError = require('../../utils/ApiError');
const avatar = require('../../services/avatar.service');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 1, parts: 3, fieldSize: 4096 },
  fileFilter(req, file, done) {
    const valid = ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype);
    done(valid ? null : new ApiError(httpStatus.BAD_REQUEST, 'Chỉ hỗ trợ ảnh JPEG, PNG hoặc WebP.'), valid);
  },
}).single('avatar');
const receive = (req, res, next) =>
  upload(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      return next(
        new ApiError(
          error.code === 'LIMIT_FILE_SIZE' ? 413 : 400,
          error.code === 'LIMIT_FILE_SIZE' ? 'Ảnh phải nhỏ hơn hoặc bằng 5 MB.' : 'Yêu cầu tải ảnh không hợp lệ.'
        )
      );
    }
    return next(error);
  });
const body = { body: Joi.object().keys({ name: Joi.string().trim().min(1).max(100) }) };

module.exports = (router) => {
  router
    .route('/me/avatar')
    .put(
      auth(),
      receive,
      validate(body),
      catchAsync(async (req, res) => {
        const user = await avatar.setAvatar(req.user.id, req.file, req.body.name);
        res.send(user);
      })
    )
    .delete(
      auth(),
      validate(body),
      catchAsync(async (req, res) => {
        const user = await avatar.deleteAvatar(req.user.id, req.body.name);
        res.send(user);
      })
    );
};
