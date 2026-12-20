class AppError extends Error {
  constructor(message, code) {
    super(message);
    this.name = 'AppError';
    this.code = code;
  }
}

class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 'NotFound');
    this.name = 'NotFoundError';
  }
}

class ConflictError extends AppError {
  constructor(message = 'Conflict') {
    super(message, 'Conflict');
    this.name = 'ConflictError';
  }
}

class DomainError extends AppError {
  constructor(message = 'Business rule violation') {
    super(message, 'DomainError');
    this.name = 'DomainError';
  }
}

module.exports = { AppError, NotFoundError, ConflictError, DomainError };
