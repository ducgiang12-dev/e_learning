export class PistonAPIError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public response?: any
  ) {
    super(message);
    this.name = 'PistonAPIError';
    Object.setPrototypeOf(this, PistonAPIError.prototype);
  }
}

export class CodeExecutionError extends Error {
  constructor(
    message: string,
    public stderr?: string,
    public exitCode?: number
  ) {
    super(message);
    this.name = 'CodeExecutionError';
    Object.setPrototypeOf(this, CodeExecutionError.prototype);
  }
}

export class LanguageNotSupportedError extends Error {
  constructor(
    message: string,
    public language: string
  ) {
    super(message);
    this.name = 'LanguageNotSupportedError';
    Object.setPrototypeOf(this, LanguageNotSupportedError.prototype);
  }
}

export class CodeTimeoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CodeTimeoutError';
    Object.setPrototypeOf(this, CodeTimeoutError.prototype);
  }
}
