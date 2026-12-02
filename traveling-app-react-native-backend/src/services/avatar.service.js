const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const sharp = require('sharp');
const httpStatus = require('http-status');
const { User } = require('../models');
const ApiError = require('../utils/ApiError');
const logger = require('../config/logger');

const directory = path.resolve(process.env.AVATAR_STORAGE_DIR || path.join(__dirname, '../../uploads/avatars'));
const prefix = '/uploads/avatars/';
const removeManaged = async (url) => {
  if (!url || !/^\/uploads\/avatars\/[a-f0-9]{36}\.jpg$/.test(url)) return;
  try {
    await fs.unlink(path.join(directory, path.basename(url)));
  } catch (error) {
    if (error.code !== 'ENOENT') logger.warn('Unable to remove a replaced avatar');
  }
};

const setAvatar = async (userId, file, name) => {
  if (!file) throw new ApiError(httpStatus.BAD_REQUEST, 'Vui lòng chọn ảnh đại diện.');
  let image;
  try {
    const source = sharp(file.buffer, { limitInputPixels: 4096 * 4096 });
    const metadata = await source.metadata();
    if (!['jpeg', 'png', 'webp'].includes(metadata.format)) throw new Error('Unsupported image');
    image = await source
      .rotate()
      .resize(512, 512, { fit: 'cover' })
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: 85 })
      .toBuffer();
  } catch (error) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'Ảnh không hợp lệ. Hãy chọn ảnh JPEG, PNG hoặc WebP.');
  }
  const filename = `${crypto.randomBytes(18).toString('hex')}.jpg`;
  const avatarUrl = prefix + filename;
  await fs.mkdir(directory, { recursive: true });
  await fs.writeFile(path.join(directory, filename), image, { flag: 'wx' });
  let previous;
  try {
    previous = await User.findByIdAndUpdate(userId, { $set: { avatarUrl, ...(name ? { name } : {}) } });
    if (!previous) throw new ApiError(httpStatus.NOT_FOUND, 'Không tìm thấy tài khoản.');
  } catch (error) {
    await removeManaged(avatarUrl);
    throw error;
  }
  await removeManaged(previous.avatarUrl);
  previous.avatarUrl = avatarUrl;
  if (name) previous.name = name;
  return previous;
};

const deleteAvatar = async (userId, name) => {
  const previous = await User.findByIdAndUpdate(userId, {
    $unset: { avatarUrl: 1 },
    ...(name ? { $set: { name } } : {}),
  });
  if (!previous) throw new ApiError(httpStatus.NOT_FOUND, 'Không tìm thấy tài khoản.');
  await removeManaged(previous.avatarUrl);
  previous.avatarUrl = undefined;
  if (name) previous.name = name;
  return previous;
};

module.exports = { directory, setAvatar, deleteAvatar };
