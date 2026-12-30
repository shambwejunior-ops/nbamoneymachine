/**
 * Removes functions from a value before it goes to a strategy.
 * A native function in the interpreter gives a strategy a way out of the sandbox.
 */
export const stripFunctions = value => {
    if (typeof value === 'function') return undefined;
    if (value === null || typeof value !== 'object') return value;
    if (value instanceof Date || value instanceof RegExp) return value;
    if (Array.isArray(value)) return value.map(stripFunctions);

    // No prototype, so a key such as `__proto__` is only data.
    const result = Object.create(null);
    // The interpreter also copies inherited keys (see `nativeToPseudo`).
    // eslint-disable-next-line guard-for-in, no-restricted-syntax
    for (const key in value) {
        result[key] = stripFunctions(value[key]);
    }
    return result;
};

/**
 * Wraps each function that a strategy can call, so that:
 * - it cannot return a function to the strategy
 * - it does not get the interpreter as `this` (`nativeToPseudo` sets that)
 */
export const guardFunctions = value => {
    if (typeof value === 'function') return (...args) => stripFunctions(value(...args));
    if (value === null || typeof value !== 'object') return value;
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, guardFunctions(item)]));
};
