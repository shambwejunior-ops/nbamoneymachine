import { expectCandle, expectCandles, getCandleField } from '../utils/sanitize';

const getCandleInterface = () => {
    return {
        isCandleBlack: candle => expectCandle(candle) && candle.close < candle.open,
        candleValues: (ohlc, field) => expectCandles(ohlc).map(o => getCandleField(o, field)),
        candleField: (candle, field) => getCandleField(expectCandle(candle), field),
    };
};

export default getCandleInterface;
