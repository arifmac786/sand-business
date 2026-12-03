export class ApiResponse {
  constructor(statusCode, data = {}, message = "Operation successful") {
    this.statusCode = statusCode;
    this.body = {
      success: true,
      message,
      data
    };
  }
}
