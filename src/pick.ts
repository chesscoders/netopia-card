/**
 * Picks the specified properties from an object and returns a new object with those properties.
 * @param object The source object from which to pick properties.
 * @param paths An array of property names to be picked from the source object.
 * @returns A new object containing only the picked properties.
 */
export function pick<T extends object, K extends keyof T>(
  object: T,
  paths: readonly K[]
): Pick<T, K> {
  const result = {} as Pick<T, K>;

  for (const field of paths) {
    if (Object.prototype.hasOwnProperty.call(object, field)) {
      result[field] = object[field];
    }
  }

  return result;
}
