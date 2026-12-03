const AppError = require('../utils/appError');
const catchAsync = require('../middleware/catchAsync');
const path = require('path');
const sendStoredFile = require('../utils/sendStoredFile');
const { findAvatarStorageKey } = require('../models/userModel');

const publicMedia = new Map([
  ['ameer-hamzah-daiyan', { key: 'building-team/ameer-hamzah-daiyan.png', mimeType: 'image/png' }],
  ['mohiul-islam-miraz', { key: 'building-team/mohiul-islam-miraz.jpg', mimeType: 'image/jpeg' }],
]);

exports.getBuildingTeamImage = catchAsync(async (req, res, next) => {
  const media = publicMedia.get(req.params.name);
  if (!media) return next(new AppError('Image not found.', 404));

  await sendStoredFile(res, media.key, {
    mimeType: media.mimeType,
    notFoundMessage: 'Image is missing from disk.',
  });
});

exports.getAvatar = catchAsync(async (req, res, next) => {
  const storageKey = await findAvatarStorageKey(req.params.userId);
  if (!storageKey) return next(new AppError('Profile image not found.', 404));

  const mimeType = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
  }[path.extname(storageKey).toLowerCase()];
  if (!mimeType) return next(new AppError('Profile image type is invalid.', 404));

  await sendStoredFile(res, storageKey, {
    mimeType,
    notFoundMessage: 'Profile image is missing from disk.',
  });
});
