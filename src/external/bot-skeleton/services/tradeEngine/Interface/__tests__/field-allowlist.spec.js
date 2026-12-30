import getCandleInterface from '../CandleInterface';
import getIndicatorsInterface from '../IndicatorsInterface';

const candles = Array.from({ length: 60 }, (_, i) => ({ open: 1, high: 90, low: 1, close: 2 + i, epoch: 100 + i }));
const closes = candles.map(({ close }) => close);
const config = {
    periods: 20,
    stdDevUp: 2,
    stdDevDown: 2,
    fastEmaPeriod: 12,
    slowEmaPeriod: 26,
    signalEmaPeriod: 9,
};
const { candleField, candleValues } = getCandleInterface();
const { bb, bba, macda } = getIndicatorsInterface({ getPipSize: () => 2 });
const isAllUndefined = list => list.length > 0 && list.every(value => value === undefined);

describe('Bot functions that read a field by name', () => {
    it.each(['__lookupGetter__', 'constructor', '__proto__', 'length'])('[BSS-003] do not return %s', field => {
        expect(candleField(candles[0], field)).toBeUndefined();
        expect(isAllUndefined(candleValues(candles, field))).toBe(true);
        expect(bb(closes, config, field)).toBeUndefined();
        expect(isAllUndefined(bba(closes, config, field))).toBe(true);
        expect(isAllUndefined(macda(closes, config, field))).toBe(true);
    });

    it.each(['open', 'high', 'low', 'close', 'epoch'])('[BSS-003] return the candle %s', field => {
        expect(candleField(candles[5], field)).toBe(candles[5][field]);
        expect(candleValues(candles, field)).toEqual(candles.map(candle => candle[field]));
    });

    it.each([0, 1, 2, '1'])('[BSS-003] return indicator result %s', field => {
        expect(typeof bb(closes, config, field)).toBe('number');
        expect(typeof bba(closes, config, field)[0]).toBe('number');
        expect(typeof macda(closes, config, field)[0]).toBe('number');
    });
});
