import JSInterpreter from '@deriv/js-interpreter';
import { javascriptGenerator } from 'blockly/javascript';
import { toStringCode } from '../field-code';

const run = code => {
    const interpreter = new JSInterpreter(code);
    interpreter.run();
    return interpreter.value;
};

describe('toStringCode', () => {
    beforeAll(() => {
        window.Blockly = { JavaScript: { javascriptGenerator } };
    });

    it.each([
        ['carriage return', '\r'],
        ['line separator', '\u2028'],
        ['paragraph separator', '\u2029'],
    ])('[BSS-004] keeps a %s as text in the interpreter', (_name, character) => {
        const value = `a${character}b'"\\`;
        expect(run(`var s = ${toStringCode(value)}; s;`)).toBe(value);
    });
});
