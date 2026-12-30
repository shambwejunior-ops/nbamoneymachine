import { createInterpreter } from '../interpreter';

jest.mock('@/components/shared', () => ({ isMultiplierContract: () => false }));
jest.mock('../../../../constants/messages', () => ({ unrecoverable_errors: [] }));
jest.mock('../../../api/api-base', () => ({ api_base: {} }));
jest.mock('../cliTools', () => ({
    createScope: () => ({ observer: { register: () => {}, emit: () => {} }, stopped: false }),
}));

const mock_report = jest.fn();
// These stubs return whatever property the strategy names, with no allowlist, to test the interpreter boundary alone.
jest.mock('../../Interface', () => ({
    __esModule: true,
    default: () => {
        const read = (value, key) => value[key];
        const readAsync = async (value, key) => value[key];
        return {
            tradeEngine: {},
            getInterface: () => ({
                getTicksInterface: { readTicks: readAsync },
                read,
                report: value => mock_report(value),
                purchase: readAsync,
                sellAtMarket: readAsync,
                start: () => {},
                getPurchaseReference: () => 'reference',
                watch: async () => true,
                sleep: async () => {},
                alert: () => {},
                prompt: () => () => {},
                console: { log: () => () => {} },
            }),
        };
    },
}));

const run = async expression => {
    await createInterpreter().run(`Bot.report(${expression});`);
    return mock_report.mock.calls[0][0];
};

describe('Interpreter', () => {
    beforeEach(() => mock_report.mockClear());

    it.each([
        "Bot.read({ a: 1 }, '__lookupGetter__')",
        "Bot.read({ a: 1 }, 'constructor')",
        "Bot.readTicks({ a: 1 }, '__lookupGetter__')",
        "Bot.purchase({ a: 1 }, 'constructor')",
        "Bot.sellAtMarket({ a: 1 }, 'constructor')",
        'prompt()',
        'console.log()',
    ])('[BSS-002] does not give a native function to the strategy: %s', async expression => {
        expect(await run(`typeof ${expression}`)).toBe('undefined');
    });

    it('[BSS-002] returns normal values from sync and async functions', async () => {
        expect(await run("Bot.read({ a: [1, { b: 'x' }] }, 'a')")).toEqual([1, { b: 'x' }]);
        mock_report.mockClear();
        expect(await run("Bot.readTicks({ a: { close: 1.5 } }, 'a').close")).toBe(1.5);
        mock_report.mockClear();
        expect(await run('getPurchaseReference()')).toBe('reference');
    });
});
