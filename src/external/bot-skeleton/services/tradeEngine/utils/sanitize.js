import { localize } from '@deriv-com/translations';
import { createError } from '../../../utils/error';

const isPositiveNumber = num => Number.isFinite(num) && num > 0;

const isPositiveInteger = num => isPositiveNumber(num) && Number.isInteger(num);

export const expectPositiveInteger = (num, msg) => {
    if (!isPositiveInteger(num)) {
        throw createError('PositiveIntegerExpected', msg);
    }
    return num;
};

export const getTickDelay = tick_value => {
    if (!Number.isFinite(tick_value)) {
        throw createError(
            'PositiveIntegerExpected',
            localize('Invalid Input {{ input_value }}.', { input_value: tick_value })
        );
    }
    return tick_value <= 0 ? 0 : Math.ceil(tick_value);
};

const expectOptions = options => {
    const { symbol, contractTypes } = options;

    if (!symbol) {
        throw createError('OptionError', localize('Underlying market is not selected'));
    }

    if (!contractTypes[0]) {
        throw createError('OptionError', localize('Contract type is not selected'));
    }
};

export const expectInitArg = args => {
    const [token, options] = args;

    if (!token) {
        throw createError('LoginError', localize('Please log in'));
    }

    expectOptions(options);

    return args;
};

const isCandle = candle =>
    candle instanceof Object &&
    ['open', 'high', 'low', 'close'].every(key => isPositiveNumber(candle[key])) &&
    isPositiveInteger(candle.epoch);

export const expectCandle = candle => {
    if (!isCandle(candle)) {
        throw createError('CandleExpected', localize('Given candle is not valid'));
    }
    return candle;
};

export const expectCandles = candles => {
    if (!(candles instanceof Array) || !candles.every(c => isCandle(c))) {
        throw createError('CandleListExpected', localize('Given candle list is not valid'));
    }
    return candles;
};

const CANDLE_FIELDS = ['open', 'high', 'low', 'close', 'epoch'];
const INDICATOR_RESULTS = ['0', '1', '2'];

// The strategy supplies the field name, so read only known fields.
export const getCandleField = (candle, field) => (CANDLE_FIELDS.includes(field) ? candle[field] : undefined);

export const getIndicatorResult = (result, field) =>
    INDICATOR_RESULTS.includes(String(field)) ? result[field] : undefined;
