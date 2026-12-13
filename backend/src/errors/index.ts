/** Errors we expect and translate into clean HTTP responses by the error-handler middleware. */
export class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly code: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = new.target.name;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Invalid request', details?: unknown) {
    super(message, 400, 'VALIDATION_ERROR', details);
  }
}
export class UnauthorizedError extends AppError {
  constructor(message = 'Please log in to continue') {
    super(message, 401, 'UNAUTHORIZED');
  }
}
export class InvalidCredentialsError extends AppError {
  constructor() {
    super('Email or password is incorrect', 401, 'INVALID_CREDENTIALS');
  }
}
export class ForbiddenError extends AppError {
  constructor(message = 'You do not have permission to do that') {
    super(message, 403, 'FORBIDDEN');
  }
}
export class NotFoundError extends AppError {
  constructor(what = 'Resource') {
    super(`${what} not found`, 404, 'NOT_FOUND');
  }
}
export class EmailAlreadyRegisteredError extends AppError {
  constructor() {
    super('An account with this email already exists', 409, 'EMAIL_TAKEN');
  }
}
export class EventCodeTakenError extends AppError {
  constructor(code: string) {
    super(`Event code "${code}" is already in use. Choose a different code.`, 409, 'EVENT_CODE_TAKEN');
  }
}
export class InsufficientSeatsError extends AppError {
  constructor(public readonly seatsLeft: number) {
    super(
      seatsLeft === 0 ? 'This event is sold out' : `Only ${seatsLeft} seat${seatsLeft === 1 ? '' : 's'} left`,
      409,
      'INSUFFICIENT_SEATS',
    );
  }
}
export class EventStartedError extends AppError {
  constructor(action: 'book' | 'cancel') {
    super(
      action === 'book' ? 'This event has already started, so it can no longer be booked' : 'This event has already started, so the booking can no longer be cancelled',
      409,
      'EVENT_STARTED',
    );
  }
}
export class BookingAlreadyCancelledError extends AppError {
  constructor() {
    super('This booking is already cancelled', 409, 'ALREADY_CANCELLED');
  }
}
export class EventHasBookingsError extends AppError {
  constructor(count: number) {
    super(`This event has ${count} confirmed booking${count === 1 ? '' : 's'}. Cancel them before deleting the event.`, 409, 'EVENT_HAS_BOOKINGS');
  }
}
