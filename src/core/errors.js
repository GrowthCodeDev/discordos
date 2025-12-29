export class OsError extends Error {
  constructor(message, code = 'OS_ERROR', meta = {}) {
    super(message);
    this.name = 'OsError';
    this.code = code;
    this.meta = meta;
  }
}
