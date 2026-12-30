import JSInterpreter from '@deriv/js-interpreter';
import { javascriptGenerator } from 'blockly/javascript';

jest.mock('../utils', () => ({}));
jest.mock('../dbot-store', () => ({
    __esModule: true,
    default: {
        instance: {
            client: { currency: 'USD', loginid: 'VRTC1', is_logged_in: true },
            setContractUpdateConfig: () => {},
        },
    },
}));

const QUOTE_PAYLOAD = "x'}); injected = true; ({a:'";
const NUMBER_PAYLOAD = '1); injected = true; (1';

const createBlock = (fields, overrides = {}) => ({
    id: 'block_id',
    type: 'test',
    getFieldValue: name => fields[name] ?? null,
    getInputTargetBlock: () => ({ type: 'text' }),
    getInput: () => null,
    getChildByType: type => createBlock(fields, { type }),
    childValueToCode: () => '1',
    ...overrides,
});

const generate = (type, block) => {
    const code = javascriptGenerator.forBlock[type](block);
    return Array.isArray(code) ? code[0] : code;
};

// Runs the generated code with recording stubs, so the tests check behaviour and not the exact code text.
const execute = code => {
    const calls = [];
    const names = [...new Set([...code.matchAll(/Bot\.(\w+)/g)].map(match => match[1]))];
    const Bot = Object.fromEntries(names.map(name => [name, (...args) => calls.push([name, ...args]) && undefined]));
    const interpreter = new JSInterpreter(
        `var injected = false; var result; var BinaryBotPrivateLimitations = {}; var BinaryBotPrivateHasCalledTradeOptions;
        var BinaryBotPrivateInit, BinaryBotPrivateStart, BinaryBotPrivateBeforePurchase, BinaryBotPrivateDuringPurchase, BinaryBotPrivateAfterPurchase;
        ${code}
        ;[BinaryBotPrivateInit, BinaryBotPrivateStart, BinaryBotPrivateBeforePurchase, BinaryBotPrivateDuringPurchase, BinaryBotPrivateAfterPurchase]
            .forEach(function(f) { if (f) f(); });
        injected;`,
        (js_interpreter, scope) => js_interpreter.setProperty(scope, 'Bot', js_interpreter.nativeToPseudo(Bot))
    );
    interpreter.run();
    return { injected: interpreter.value, calls };
};

beforeAll(() => {
    window.Blockly = {
        Blocks: {},
        Colours: {},
        Categories: {},
        Variables: {},
        JavaScript: { javascriptGenerator, variableDB_: { getName: () => 'result' } },
        Procedures: { CATEGORY_NAME: 'PROCEDURE' },
    };
    jest.spyOn(javascriptGenerator, 'valueToCode').mockReturnValue('1');
    jest.spyOn(javascriptGenerator, 'statementToCode').mockReturnValue('');

    /* eslint-disable global-require */
    require('../blocks/Binary/Tools/Misc/notify');
    require('../blocks/Binary/Tools/Misc/console');
    require('../blocks/Binary/Tools/Misc/balance');
    require('../blocks/Binary/Tools/Candle/read_ohlc_obj');
    require('../blocks/Binary/Tools/Candle/ohlc_values_in_list');
    require('../blocks/Binary/Tick Analysis/ohlc_values');
    require('../blocks/Binary/Tick Analysis/readOhlc');
    require('../blocks/Binary/Tick Analysis/get_ohlc');
    require('../blocks/Binary/Tick Analysis/ohlc');
    require('../blocks/Binary/Tick Analysis/check_direction');
    require('../blocks/Binary/Before Purchase/purchase');
    require('../blocks/Binary/Before Purchase/payout');
    require('../blocks/Binary/Before Purchase/ask_price');
    require('../blocks/Binary/Before Purchase/before_purchase');
    require('../blocks/Binary/During Purchase/during_purchase');
    require('../blocks/Binary/After Purchase/after_purchase');
    require('../blocks/Binary/After Purchase/check_result');
    require('../blocks/Binary/After Purchase/read_details');
    require('../blocks/Binary/Indicators/bb_statement');
    require('../blocks/Binary/Indicators/bba_statement');
    require('../blocks/Binary/Indicators/macda_statement');
    require('../blocks/Binary/Trade Definition/trade_definition');
    require('../blocks/Binary/Trade Definition/trade_definition_tradeoptions');
    require('../blocks/Binary/Trade Definition/trade_definition_multiplier');
    require('../blocks/Binary/Trade Definition/trade_definition_accumulator');
    require('../blocks/Advanced/List/lists_sort');
    require('../blocks/Advanced/Functions/procedures_defnoreturn');
    /* eslint-enable global-require */
});

describe('generators do not let imported values add code', () => {
    it.each([
        ['notify', 'NOTIFICATION_SOUND'],
        ['notify', 'NOTIFICATION_TYPE'],
        ['console', 'CONSOLE_TYPE'],
        ['balance', 'BALANCE_TYPE'],
        ['read_ohlc_obj', 'OHLCFIELD_LIST'],
        ['ohlc_values_in_list', 'OHLCFIELD_LIST'],
        ['ohlc_values', 'OHLCFIELD_LIST'],
        ['ohlc_values', 'CANDLEINTERVAL_LIST'],
        ['read_ohlc', 'OHLCFIELD_LIST'],
        ['read_ohlc', 'CANDLEINTERVAL_LIST'],
        ['get_ohlc', 'CANDLEINTERVAL_LIST'],
        ['ohlc', 'CANDLEINTERVAL_LIST'],
        ['check_direction', 'CHECK_DIRECTION'],
        ['payout', 'PURCHASE_LIST'],
        ['ask_price', 'PURCHASE_LIST'],
        ['purchase', 'PURCHASE_LIST'],
        ['contract_check_result', 'CHECK_RESULT'],
        ['read_details', 'DETAIL_INDEX'],
        ['bb_statement', 'BBRESULT_LIST'],
        ['bba_statement', 'BBRESULT_LIST'],
        ['macda_statement', 'MACDFIELDS_LIST'],
        ['trade_definition', 'SYMBOL_LIST'],
        ['trade_definition', 'CANDLEINTERVAL_LIST'],
        ['trade_definition_tradeoptions', 'DURATIONTYPE_LIST'],
        ['trade_definition_multiplier', 'MULTIPLIERTYPE_LIST'],
        ['trade_definition_accumulator', 'GROWTHRATE_LIST'],
    ])('[BSS-004] %s: %s', (type, field) => {
        [
            QUOTE_PAYLOAD,
            NUMBER_PAYLOAD,
            "x'); injected = true; ('",
            '1}); injected = true; ({a:1',
            '1, a: injected = true',
            "x', a: injected = true, b: '",
            'injected = true',
        ].forEach(payload => {
            const block = createBlock({ [field]: payload, TYPE_LIST: 'CALL', TRADETYPE_LIST: 'callput' });
            const code = generate(type, block);
            // A payload that only breaks the syntax adds no code, so only a successful run can be an injection.
            let result;
            try {
                result = execute(code);
            } catch (error) {
                result = { injected: false };
            }
            expect(result.injected).toBe(false);
        });
    });

    it.each(['BARRIEROFFSET', 'SECONDBARRIEROFFSET'])('[BSS-004] trade options: %s type', input => {
        const block = createBlock(
            { [`${input}TYPE_LIST`]: "+', a: injected = true, b: '" },
            { getInput: name => name === input }
        );
        expect(execute(generate('trade_definition_tradeoptions', block)).injected).toBe(false);
    });

    it.each(['notify', 'before_purchase', 'during_purchase', 'after_purchase', 'trade_definition'])(
        '[BSS-004] %s: block id',
        type => {
            ["x'}); injected = true; ({a:'", "x'); injected = true; ('"].forEach(id => {
                const block = createBlock({ TYPE_LIST: 'CALL', TRADETYPE_LIST: 'callput' }, { id });
                let result;
                try {
                    result = execute(generate(type, block));
                } catch (error) {
                    result = { injected: false };
                }
                expect(result.injected).toBe(false);
            });
        }
    );

    it('[BSS-004] notify: variable name stays as text', () => {
        const name = "it's\\ x', a: injected = true, b: '";
        window.Blockly.derivWorkspace = { getVariableById: () => ({ name }) };
        const block = createBlock(
            { NOTIFICATION_TYPE: 'info', NOTIFICATION_SOUND: 'silent' },
            { getInputTargetBlock: () => createBlock({ VAR: 'id' }, { type: 'variables_get' }) }
        );
        const { injected, calls } = execute(generate('notify', block));
        expect(injected).toBe(false);
        expect(calls[0][1].variable_name).toBe(name);
    });
});

describe('generators outside Binary do not let imported values add code', () => {
    const runPlain = code => {
        const interpreter = new JSInterpreter(code);
        interpreter.run();
        return interpreter.value;
    };

    it('[BSS-004] lists_sort: TYPE', () => {
        javascriptGenerator.valueToCode.mockReturnValueOnce('[2, 1]');
        jest.spyOn(javascriptGenerator, 'provideFunction_').mockReturnValue('listsGetSortCompare');
        const code = generate('lists_sort', createBlock({ TYPE: '"+(injected = true)+"', DIRECTION: '1' }));
        expect(
            runPlain(
                `var injected = false; function listsGetSortCompare() { return function() { return 0; }; }
                ${code}; injected;`
            )
        ).toBe(false);
    });

    describe('procedures_defnoreturn', () => {
        beforeEach(() => {
            Object.assign(window.Blockly.JavaScript, {
                STATEMENT_PREFIX: 'highlightBlock(%1);\n',
                INFINITE_LOOP_TRAP: 'trap(%1);\n',
                INDENT: '  ',
                prefixLines: (text, prefix) => prefix + text,
            });
            javascriptGenerator.definitions_ = {};
            jest.spyOn(javascriptGenerator, 'scrub_').mockImplementation((_block, code) => code);
        });

        afterEach(() => {
            ['STATEMENT_PREFIX', 'INFINITE_LOOP_TRAP', 'INDENT', 'prefixLines'].forEach(
                key => delete window.Blockly.JavaScript[key]
            );
        });

        it.each(["x'); injected = true; ('", "x$'); injected = true; ('", "$&$'$`$$"])(
            '[BSS-004] block id %j stays text',
            id => {
                javascriptGenerator.forBlock.procedures_defnoreturn(createBlock({ NAME: 'f' }, { id, arguments: [] }));
                const result = runPlain(
                    `var injected = false; var ids = [];
                    function highlightBlock(id) { ids.push(id); }
                    function trap(id) { ids.push(id); }
                    ${javascriptGenerator.definitions_['%result']}
                    result();
                    injected ? 'injected' : ids.join('|');`
                );
                expect(result).toBe(`${id}|${id}`);
            }
        );
    });
});

describe('generators keep valid values', () => {
    const run = (type, fields, overrides) => execute(generate(type, createBlock(fields, overrides))).calls;

    it('[BSS-004] passes quoted and numeric values through', () => {
        expect(run('notify', { NOTIFICATION_TYPE: 'success', NOTIFICATION_SOUND: 'job-done' })).toEqual([
            [
                'notify',
                {
                    className: 'journal__text--success',
                    message: 1,
                    sound: 'job-done',
                    block_id: 'block_id',
                    variable_name: 'null',
                },
            ],
        ]);
        expect(run('ohlc_values', { OHLCFIELD_LIST: 'close', CANDLEINTERVAL_LIST: '60' })).toEqual([
            ['getOhlc', { field: 'close', granularity: 60 }],
        ]);
        expect(run('ohlc', { CANDLEINTERVAL_LIST: 'default' })).toEqual([['getOhlc', { granularity: undefined }]]);
        expect(run('read_details', { DETAIL_INDEX: '11' })).toEqual([['readDetails', 11]]);
        expect(run('macda_statement', { MACDFIELDS_LIST: '2' })[0][3]).toBe(2);
        expect(run('check_direction', { CHECK_DIRECTION: '' })).toEqual([['checkDirection', '']]);
        expect(run('trade_definition_multiplier', { MULTIPLIERTYPE_LIST: '100' })[0][1].multiplier).toBe(100);
        expect(run('trade_definition_accumulator', { GROWTHRATE_LIST: '0.03' })[0][1].growth_rate).toBe(0.03);
    });

    it.each([
        ['+', '+1'],
        ['-', '-1'],
        ['absolute', '1'],
    ])('[BSS-004] builds a %s barrier', (offset_type, expected) => {
        const [[, options]] = run(
            'trade_definition_tradeoptions',
            { BARRIEROFFSETTYPE_LIST: offset_type, DURATIONTYPE_LIST: 't' },
            { getInput: name => name === 'BARRIEROFFSET' }
        );
        expect(options.barrierOffset).toBe(expected);
        expect(options.duration_unit).toBe('t');
    });
});
