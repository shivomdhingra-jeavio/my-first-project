/** Fixed messages, no personal data, no constructor arguments. */
export class DuplicateEmailError extends Error {
  constructor() {
    super('Another employee already uses this email.');
    this.name = 'DuplicateEmailError';
    Object.setPrototypeOf(this, DuplicateEmailError.prototype);
  }
}

export class EmployeeNotFoundError extends Error {
  constructor() {
    super('Employee not found.');
    this.name = 'EmployeeNotFoundError';
    Object.setPrototypeOf(this, EmployeeNotFoundError.prototype);
  }
}
