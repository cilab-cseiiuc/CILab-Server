const { randomUUID } = require('crypto');
const AppError = require('../utils/appError');
const catchAsync = require('../middleware/catchAsync');
const sendStoredFile = require('../utils/sendStoredFile');
const { saveBuffer, removeStoredFile } = require('../config/fileStorage');
const {
  createUpload,
  findUploadsByUser,
  getUploadStatsByUser,
  updateUploadByUser,
  deleteUploadByUser,
} = require('../models/uploadModel');

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function list(value) {
  if (Array.isArray(value)) return value.map(text).filter(Boolean);
  return text(value).split(',').map((item) => item.trim()).filter(Boolean);
}

function getMetadata(req, type) {
  return type === 'paper'
    ? {
        authors_name: list(req.body.authors_name),
        authors_email: list(req.body.authors_email),
        paper_category: text(req.body.paper_category),
        publication_type: text(req.body.publication_type),
        publication_venue: text(req.body.publication_venue),
        publisher: text(req.body.publisher),
        indexed_in: list(req.body.indexed_in),
        publication_date: text(req.body.publication_date),
        paper_tags: text(req.body.paper_tags),
        paper_url: text(req.body.paper_url),
        paper_abstract: text(req.body.paper_abstract),
      }
    : {
        presenter_name: list(req.body.presenter_name),
        presenter_email: list(req.body.presenter_email),
        presentation_category: text(req.body.presentation_category),
        presentation_event: text(req.body.presentation_event),
        presentation_date: text(req.body.presentation_date),
        presentation_tags: text(req.body.presentation_tags),
        event_name: text(req.body.event_name),
        paper_url: text(req.body.paper_url),
        presentation_description: text(req.body.presentation_description),
      };
}

async function handleUpload(req, res, next, type) {
  if (!req.file) return next(new AppError('A file is required.', 400));
  const title = text(req.body[type === 'paper' ? 'paper_title' : 'presentation_title']);
  if (!title) return next(new AppError(`${type === 'paper' ? 'Paper' : 'Presentation'} title is required.`, 400));

  const fileKey = await saveBuffer(req.file.buffer, `cilab/${type}s`, req.file.originalname);
  const metadata = getMetadata(req, type);

  let upload;
  try {
    upload = await createUpload({
      id: randomUUID(),
      userId: req.user.id,
      type,
      title,
      metadata,
      originalFilename: req.file.originalname,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      storageKey: fileKey,
      status: req.user.app_role === 'ADMIN' ? 'approved' : 'pending',
      reviewedBy: req.user.app_role === 'ADMIN' ? req.user.id : null,
    });
  } catch (error) {
    await removeStoredFile(fileKey);
    throw error;
  }

  const uploadDetails = { ...upload };
  delete uploadDetails.storage_key;
  uploadDetails.file_url = `/api/uploads/${upload.id}/file`;
  res.status(201).json({
    success: true,
    message: `${type === 'paper' ? 'Paper' : 'Presentation'} uploaded successfully.`,
    upload: uploadDetails,
  });
}

exports.uploadPaper = catchAsync((req, res, next) => handleUpload(req, res, next, 'paper'));
exports.uploadPresentation = catchAsync((req, res, next) => handleUpload(req, res, next, 'presentation'));
exports.getMyUploads = catchAsync(async (req, res) => {
  const uploads = await findUploadsByUser(req.user.id, req.user.email);
  res.json({
    success: true,
    uploads: uploads.map((upload) => {
      const uploadDetails = { ...upload, file_url: `/api/uploads/${upload.id}/file` };
      delete uploadDetails.storage_key;
      return uploadDetails;
    }),
  });
});

exports.downloadMyUpload = catchAsync(async (req, res, next) => {
  const uploads = await findUploadsByUser(req.user.id, req.user.email);
  const upload = uploads.find((item) => item.id === req.params.id);
  if (!upload) return next(new AppError('Upload not found.', 404));

  await sendStoredFile(res, upload.storage_key, {
    mimeType: upload.mime_type || 'application/octet-stream',
    filename: upload.original_filename,
    notFoundMessage: 'Uploaded file is missing from storage.',
  });
});
exports.getMyUploadStats = catchAsync(async (req, res) => {
  const stats = await getUploadStatsByUser(req.user.id, req.user.email);
  res.json({ success: true, stats });
});

exports.updateMyUpload = catchAsync(async (req, res, next) => {
  const upload = await findUploadsByUser(req.user.id, req.user.email);
  const existing = upload.find((item) => item.id === req.params.id);
  if (!existing) return next(new AppError('Upload not found.', 404));
  const replacementFile = req.files?.paper_file?.[0] || req.files?.presentation_file?.[0];
  if (replacementFile && existing.upload_type === 'paper' && replacementFile.mimetype !== 'application/pdf') {
    return next(new AppError('Only PDF files can replace a paper.', 400));
  }

  const type = existing.upload_type;
  const title = text(req.body[type === 'paper' ? 'paper_title' : 'presentation_title']);
  const categoryOrType = type === 'paper'
    ? text(req.body.paper_category)
    : text(req.body.presentation_event);
  if (!title) {
    return next(new AppError(`${type === 'paper' ? 'Paper' : 'Presentation'} title is required.`, 400));
  }
  if (!categoryOrType) {
    return next(new AppError(`${type === 'paper' ? 'Paper category' : 'Presentation event'} is required.`, 400));
  }

  let replacement = null;
  if (replacementFile) {
    const fileKey = await saveBuffer(
      replacementFile.buffer,
      `cilab/${existing.upload_type}s`,
      replacementFile.originalname
    );
    replacement = {
      originalFilename: replacementFile.originalname,
      mimeType: replacementFile.mimetype,
      fileSize: replacementFile.size,
      storageKey: fileKey,
    };
  }

  let updated;
  try {
    updated = await updateUploadByUser(
      req.params.id,
      req.user.id,
      req.user.email,
      title,
      getMetadata(req, type),
      replacement,
      req.user.app_role === 'ADMIN',
      req.user.app_role === 'ADMIN' ? req.user.id : null
    );
  } catch (error) {
    if (replacement) {
      await removeStoredFile(replacement.storageKey);
    }
    throw error;
  }
  if (!updated) {
    if (replacement) {
      await removeStoredFile(replacement.storageKey);
    }
    return next(new AppError('Unable to update this upload.', 404));
  }

  if (replacement && existing.storage_key !== updated.storage_key) {
    try {
      await removeStoredFile(existing.storage_key);
    } catch (error) {
      console.error('Unable to remove the previous upload from disk after replacement.', error);
    }
  }
  const updatedDetails = { ...updated };
  delete updatedDetails.storage_key;
  res.json({
    success: true,
    message: 'Upload updated successfully.',
    upload: { ...updatedDetails, file_url: `/api/uploads/${updated.id}/file` },
  });
});

exports.deleteMyUpload = catchAsync(async (req, res, next) => {
  const uploads = await findUploadsByUser(req.user.id, req.user.email);
  const existing = uploads.find((item) => item.id === req.params.id);
  if (!existing) return next(new AppError('Upload not found.', 404));

  await removeStoredFile(existing.storage_key);
  await deleteUploadByUser(req.params.id, req.user.id, req.user.email);
  res.json({ success: true, message: 'Upload deleted successfully.' });
});
