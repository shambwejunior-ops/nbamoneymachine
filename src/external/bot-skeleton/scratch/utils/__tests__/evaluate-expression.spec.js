jest.mock('@/components/bot-notification/bot-notification', () => ({ botNotification: jest.fn() }));
jest.mock('@/components/bot-notification/bot-notification-utils', () => ({ notification_message: {} }));
jest.mock('../../dbot-store', () => ({ __esModule: true, default: { instance: {} } }));
jest.mock('../../../utils/workspace', () => ({ removeLimitedBlocks: jest.fn() }));

const PAYLOADS = ['(window.__ifx = 1, 1)', '(() => { window.__ifx = 1; return 1 })()'];

describe('evaluateExpression', () => {
    let evaluateExpression;

    beforeAll(() => {
        global.Blockly = {
            Blocks: {},
            Colours: { Base: {} },
            Categories: {},
            JavaScript: { javascriptGenerator: { forBlock: {} } },
        };
        ({ evaluateExpression } = require('../index'));
        require('../../blocks/Binary/Tools/Time/tickdelay');
    });

    beforeEach(() => {
        delete window.__ifx;
    });

    it.each(PAYLOADS)('[BSS-001] returns invalid input for %s without running it', payload => {
        expect(evaluateExpression(payload)).toBe('invalid_input');
        expect(window.__ifx).toBeUndefined();
    });

    it.each([
        ['5', 5],
        [' 3 ', 3],
        ['2.5', 2.5],
    ])('[BSS-001] returns the number for %j', (value, expected) => {
        expect(evaluateExpression(value)).toBe(expected);
    });

    it.each(['', 'abc', 'Infinity', 'NaN', '2+3'])('[BSS-001] returns invalid input for %j', value => {
        expect(evaluateExpression(value)).toBe('invalid_input');
    });

    describe('tick_delay required value check', () => {
        const createBlock = type => ({
            getInputTargetBlock: name => (name === 'TICKDELAYVALUE' && type ? { type } : null),
        });
        const check = (block, value) =>
            window.Blockly.Blocks.tick_delay.getRequiredValueInputs.call(block).TICKDELAYVALUE(value);

        it.each([
            ['math_number', '5'],
            ['math_number_positive', '2.5'],
        ])('[BSS-001] accepts the number in a %s block', (type, value) => {
            const block = createBlock(type);
            expect(check(block, value)).toBeFalsy();
            expect(block.error_message).toBeUndefined();
        });

        it('[BSS-001] rejects a negative number', () => {
            const block = createBlock('math_number');
            expect(check(block, '-1')).toBe(true);
            expect(block.error_message).toContain('Values cannot be negative');
        });

        it.each([
            ['text', "'5'"],
            ['math_number', 'abc'],
            [undefined, '5'],
        ])('[BSS-001] rejects a %s block with value %j as invalid input', (type, value) => {
            const block = createBlock(type);
            expect(check(block, value)).toBe(true);
            expect(block.error_message).toContain('Invalid Input');
        });

        it.each([undefined, 'math_number', 'math_arithmetic'])(
            '[BSS-001] accepts an empty input with a %s block',
            type => {
                const block = createBlock(type);
                expect(check(block, '')).toBe(false);
                expect(block.error_message).toBeUndefined();
            }
        );

        it('[BSS-001] generates a delay of 1 tick for an empty input', () => {
            const generator = window.Blockly.JavaScript.javascriptGenerator;
            generator.statementToCode = jest.fn(() => '');
            generator.valueToCode = jest.fn(() => '');
            expect(generator.forBlock.tick_delay({})).toContain('Bot.getDelayTickValue(1)');
        });

        it.each([
            ['math_arithmetic', '(1 + 2)'],
            ['variables_get', 'x'],
        ])('[BSS-001] accepts a %s block without evaluating it', (type, value) => {
            const block = createBlock(type);
            expect(check(block, value)).toBeFalsy();
            expect(block.error_message).toBeUndefined();
        });

        it.each([
            ['text', "eval('window.__ifx=1')"],
            ['math_number', '(window.__ifx = 1, 1)'],
        ])('[BSS-001] never runs the code of a %s block', (type, value) => {
            check(createBlock(type), value);
            expect(window.__ifx).toBeUndefined();
        });

        it('[BSS-001] accepts a function call block without running it', () => {
            const block = createBlock('procedures_callreturn');
            expect(check(block, "eval('window.__ifx=1')")).toBeFalsy();
            expect(window.__ifx).toBeUndefined();
        });
    });
});
