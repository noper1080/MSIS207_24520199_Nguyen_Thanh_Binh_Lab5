/** Unknown routes answer JSON like every other error. */
export function notFound(req, res) {
  res.status(404).json({ error: 'Not found' });
}

/** Last middleware: every error becomes `{ error }`; no stack traces or secrets leak. */
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') {
    return res.status(400).json({ error: 'Invalid request body' });
  }
  console.error(`Unhandled error: ${err.name}`);
  res.status(500).json({ error: 'Internal server error' });
}
