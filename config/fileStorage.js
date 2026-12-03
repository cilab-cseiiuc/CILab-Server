const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');

const uploadsDirectory = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : path.resolve(__dirname, '..', '..', 'public_html', 'uploads');

const accessRules = `<IfModule mod_authz_core.c>
  Require all denied
</IfModule>
<IfModule !mod_authz_core.c>
  Order deny,allow
  Deny from all
</IfModule>
`;

async function ensureUploadsDirectory() {
  await fs.mkdir(uploadsDirectory, { recursive: true });
  const accessFile = path.join(uploadsDirectory, '.htaccess');
  try {
    await fs.writeFile(accessFile, accessRules, { flag: 'wx' });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    const existingRules = await fs.readFile(accessFile, 'utf8');
    const hasDenyRule = existingRules.split(/\r?\n/).some((line) =>
      /^\s*(?:Require\s+all\s+denied|Deny\s+from\s+all)\s*(?:#.*)?$/i.test(line)
    );
    if (!hasDenyRule) {
      await fs.appendFile(accessFile, `\n${accessRules}`);
    }
  }
}

function getOriginalFilename(filename) {
  const basename = String(filename || 'upload').split(/[\\/]/).pop() || 'upload';
  return basename.replace(/[?#%"'\r\n]/g, '_');
}

async function saveBuffer(buffer, folder, originalFilename) {
  const segments = folder.split('/');
  if (!segments.length || segments.some((segment) => !/^[a-z0-9_-]+$/i.test(segment))) {
    throw new Error('Invalid upload folder.');
  }

  await ensureUploadsDirectory();
  const extension = path.extname(getOriginalFilename(originalFilename)).toLowerCase();
  const safeExtension = /^\.[a-z0-9]{1,10}$/.test(extension) ? extension : '';
  const key = path.posix.join(...segments, `${crypto.randomUUID()}${safeExtension}`);
  const filePath = resolveStoredFile(key);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, buffer, { flag: 'wx' });
  return key;
}

function resolveStoredFile(key) {
  if (typeof key !== 'string' || !key || key.includes('\\') || key.includes('\0') || path.posix.isAbsolute(key)) {
    throw new Error('Invalid stored file path.');
  }
  if (key.split('/').some((segment) => !segment || segment === '.' || segment === '..' || /[:*?"<>|]/.test(segment))) {
    throw new Error('Invalid stored file path.');
  }

  const filePath = path.resolve(uploadsDirectory, ...key.split('/'));
  const relativePath = path.relative(uploadsDirectory, filePath);
  if (!relativePath || relativePath.startsWith(`..${path.sep}`) || relativePath === '..' || path.isAbsolute(relativePath)) {
    throw new Error('Stored file path is outside the uploads directory.');
  }
  return filePath;
}

async function readStoredFile(key) {
  return fs.readFile(resolveStoredFile(key));
}

async function removeStoredFile(key) {
  try {
    await fs.unlink(resolveStoredFile(key));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

module.exports = {
  ensureUploadsDirectory,
  getOriginalFilename,
  saveBuffer,
  readStoredFile,
  removeStoredFile,
};
