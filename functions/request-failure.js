/**
 * What went wrong with a request, without the request. The axios error also holds the card
 * number, the security code and the API key, and logging an error prints its cause.
 */
class RequestFailure extends Error {
  constructor({ name, message, code, response }) {
    super(message);
    this.name = name;
    this.code = code;

    if (response) {
      const { status, statusText, data } = response;
      this.response = { status, statusText, data };
    }
  }
}

module.exports = RequestFailure;
