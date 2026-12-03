const AppError = require('../utils/appError');
const catchAsync = require('../middleware/catchAsync');
const sendStoredFile = require('../utils/sendStoredFile');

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
