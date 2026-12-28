/**
 * Validates a field with given constraints and type checks.
 * @param field The field to be validated.
 * @param name The name of the field, used for error messages.
 * @throws Throws an error if the field fails validation.
 */
export function validateField<T>(field: T, name = 'Value'): asserts field is NonNullable<T> {
  if (field == null) {
    throw new Error(`${name} is required`);
  }

  if (typeof field === 'string' && field.trim().length === 0) {
    throw new Error(`${name} cannot be empty or just whitespace`);
  }

  if (typeof field === 'number' && isNaN(field)) {
    throw new Error(`Invalid ${name}`);
  }
}
