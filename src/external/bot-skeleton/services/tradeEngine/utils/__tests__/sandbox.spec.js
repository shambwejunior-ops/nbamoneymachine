import JSInterpreter from '@deriv/js-interpreter';
import { guardFunctions, stripFunctions } from '../sandbox';

const runInSandbox = (code, api) => {
    const interpreter = new JSInterpreter(code, (js_interpreter, scope) =>
        js_interpreter.setProperty(scope, 'Bot', js_interpreter.nativeToPseudo(guardFunctions(api)))
    );
    interpreter.run();
    return interpreter.pseudoToNative(interpreter.value);
};

describe('stripFunctions', () => {
    it('[BSS-002] removes functions at any depth', () => {
        const fn = () => {};
        expect(stripFunctions(fn)).toBeUndefined();
        expect(stripFunctions([1, fn, { a: fn, b: 2 }])).toEqual([1, undefined, { a: undefined, b: 2 }]);
    });

    it('[BSS-002] keeps plain values, dates and regular expressions', () => {
        const date = new Date(0);
        const regexp = /a/g;
        expect(stripFunctions({ a: 'x', b: null, c: undefined, d: [1.5, true] })).toEqual({
            a: 'x',
            b: null,
            c: undefined,
            d: [1.5, true],
        });
        expect(stripFunctions(date)).toBe(date);
        expect(stripFunctions(regexp)).toBe(regexp);
    });
});

describe('guardFunctions', () => {
    it.each(['__lookupGetter__', 'constructor', 'toString'])(
        '[BSS-002] does not hand native %s to a strategy',
        name => {
            const api = { read: (obj, key) => obj[key], readAll: (list, key) => list.map(item => item[key]) };

            expect(runInSandbox(`typeof Bot.read({ a: 1 }, '${name}')`, api)).toBe('undefined');
            expect(runInSandbox(`typeof Bot.readAll([{ a: 1 }], '${name}')[0]`, api)).toBe('undefined');
        }
    );

    it('[BSS-002] does not expose the interpreter as `this`', () => {
        let context = 'not called';
        const api = {
            read() {
                context = this;
            },
        };
        runInSandbox('Bot.read()', api);
        expect(context).toBeUndefined();
    });

    it('[BSS-002] keeps nested functions callable and returns normal values', () => {
        const api = { sum: (a, b) => a + b, nested: { candle: () => ({ open: 1, list: [1, 2] }) } };

        expect(runInSandbox('Bot.sum(1, 2)', api)).toBe(3);
        expect(runInSandbox('Bot.nested.candle()', api)).toEqual({ open: 1, list: [1, 2] });
    });
});
