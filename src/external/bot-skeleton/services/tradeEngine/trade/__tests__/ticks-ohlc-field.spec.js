import Ticks from '../Ticks';

jest.mock('../../../api/api-base', () => ({ api_base: {} }));

const candles = [
    { open: 1, high: 3, low: 0.5, close: 2, epoch: 100 },
    { open: 2, high: 4, low: 1.5, close: 3, epoch: 160 },
];

const createEngine = () => {
    class Engine {
        constructor() {
            this.symbol = 'R_100';
            this.options = {};
            this.$scope = { ticksService: { request: jest.fn(() => Promise.resolve(candles)) } };
        }
    }
    const TicksEngine = Ticks(Engine);
    return new TicksEngine();
};

describe('Ticks getOhlc field', () => {
    it.each(['__lookupGetter__', 'constructor', '__proto__', 'length'])(
        '[BSS-003] gives undefined for every candle when field is %s',
        async field => {
            const values = await createEngine().getOhlc({ field });
            expect(values).toHaveLength(candles.length);
            expect(values.every(value => value === undefined)).toBe(true);
        }
    );

    it('[BSS-003] gives the close values when field is close', async () => {
        expect(await createEngine().getOhlc({ field: 'close' })).toEqual([2, 3]);
    });
});
