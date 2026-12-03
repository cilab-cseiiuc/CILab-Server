const catchAsync = require('../middleware/catchAsync');
const sendStoredFile = require('../utils/sendStoredFile');
const {
  findPublishedUploads,
  searchPublishedUploads,
  findPublishedUploadById,
} = require('../models/uploadModel');
const AppError = require('../utils/appError');

function serializeResearchUpload(upload) {
  const fileRoute = upload.upload_type === 'paper' ? 'pdf' : 'presentation';
  const metadata = upload.metadata || {};
  return {
    ...upload,
    // is_featured is only written to metadata during moderation, so default it to false when absent.
    metadata: upload.upload_type === 'paper'
      ? { ...metadata, is_featured: metadata.is_featured === true }
      : metadata,
    file_url: `/api/research/${upload.id}/${fileRoute}`,
  };
}

exports.list = catchAsync(async (req, res) => {
  const uploads = await findPublishedUploads();
  res.json({
    success: true,
    papers: uploads.filter((upload) => upload.upload_type === 'paper').map(serializeResearchUpload),
    presentations: uploads
      .filter((upload) => upload.upload_type === 'presentation')
      .map(serializeResearchUpload),
  });
});

exports.search = catchAsync(async (req, res, next) => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (!query) return next(new AppError('A search query is required.', 400));
  if (query.length > 200) return next(new AppError('Search query is too long.', 400));

  const uploads = await searchPublishedUploads(query);
  res.json({
    success: true,
    papers: uploads.filter((upload) => upload.upload_type === 'paper').map(serializeResearchUpload),
    presentations: uploads
      .filter((upload) => upload.upload_type === 'presentation')
      .map(serializeResearchUpload),
  });
});

exports.downloadPaper = catchAsync(async (req, res, next) => {
  const upload = await findPublishedUploadById(req.params.id);
  if (!upload) return next(new AppError('Paper not found.', 404));

  await sendStoredFile(res, upload.storage_key, {
    mimeType: upload.mime_type || 'application/pdf',
    filename: upload.original_filename || 'paper.pdf',
    disposition: 'attachment',
    notFoundMessage: 'Unable to retrieve the paper from disk.',
  });
});

exports.previewPaper = catchAsync(async (req, res, next) => {
  const upload = await findPublishedUploadById(req.params.id);
  if (!upload) return next(new AppError('Paper not found.', 404));

  await sendStoredFile(res, upload.storage_key, {
    mimeType: upload.mime_type || 'application/pdf',
    notFoundMessage: 'Unable to retrieve the paper from disk.',
  });
});

async function deliverPresentation(req, res, next, disposition) {
  const upload = await findPublishedUploadById(req.params.id);
  if (!upload) return next(new AppError('Presentation not found.', 404));

  await sendStoredFile(res, upload.storage_key, {
    mimeType: upload.mime_type || 'application/octet-stream',
    filename: disposition === 'attachment' ? upload.original_filename || 'presentation' : undefined,
    disposition,
    notFoundMessage: 'Unable to retrieve the presentation from disk.',
  });
}

exports.downloadPresentation = catchAsync((req, res, next) =>
  deliverPresentation(req, res, next, 'attachment'));

exports.previewPresentation = catchAsync((req, res, next) =>
  deliverPresentation(req, res, next, 'inline'));
