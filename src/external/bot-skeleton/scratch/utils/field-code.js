/**
 * Imported strategies can put any text in a block field, a block ID or a variable name.
 * Use these functions to put such a value in generated code. Do not interpolate it directly.
 */

/** Returns the value as an escaped string literal, quotes included. */
export const toStringCode = value =>
    window.Blockly.JavaScript.javascriptGenerator
        .quote_(String(value))
        .replace(/\r/g, '\\r')
        .replace(/\u2028/g, '\\u2028')
        .replace(/\u2029/g, '\\u2029');

/** Returns the value as a number literal, or `undefined` if it is not a plain number. */
export const toNumberCode = value => (/^-?\d+(\.\d+)?$/.test(String(value)) ? String(value) : 'undefined');
