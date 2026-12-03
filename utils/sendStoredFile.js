const AppError = require('./appError');
const { getOriginalFilename, readStoredFile } = require('../config/fileStorage');

async function sendStoredFile(res, key, {
  mimeType = 'application/octet-stream',
  filename,
  disposition = 'inline',
  notFoundMessage = 'Stored file is missing from disk.',
}) {
  let file;
  try {
    file = await readStoredFile(key);
  } catch (error) {
    if (error.code === 'ENOENT') throw new AppError(notFoundMessage, 404);
    throw error;
  }

  res.setHeader('Content-Type', mimeType);
  if (filename) {
    res.setHeader(
      'Content-Disposition',
      `${disposition}; filename="${getOriginalFilename(filename)}"`
    );
  } else {
    res.setHeader('Content-Disposition', disposition);
  }
  res.send(file);
}

module.exports = sendStoredFile;
