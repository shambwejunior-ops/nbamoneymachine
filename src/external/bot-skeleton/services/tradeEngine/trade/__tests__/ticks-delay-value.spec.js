import { unrecoverable_errors } from '../../../../constants/messages';
import Ticks from '../Ticks';

jest.mock('../../../api/api-base', () => ({ api_base: {} }));

const createEngine = () => {
    const ticksService = {
        monitor: jest.fn(),
        stopMonitor: jest.fn(),
    };
    class Engine {
        constructor() {
            this.symbol = 'R_100';
            this.$scope = { ticksService };
        }
    }
    const TicksEngine = Ticks(Engine);
    const tick = () => ticksService.monitor.mock.calls[0][0].callback([{ quote: 1 }]);
    return { engine: new TicksEngine(), ticksService, tick };
};

const isSettled = async promise => {
    let settled = false;
    promise.then(() => {
        settled = true;
    });
    await Promise.resolve();
    await Promise.resolve();
    return settled;
};

describe('Ticks getDelayTickValue', () => {
    it.each([
        [3, 3],
        [2.5, 3],
    ])('[BSS-001] resolves %s on tick %s and not before', async (value, resolve_tick) => {
        const { engine, ticksService, tick } = createEngine();
        const promise = engine.getDelayTickValue(value);
        await Promise.resolve();
        expect(ticksService.monitor).toHaveBeenCalledTimes(1);

        for (let i = 1; i < resolve_tick; i++) tick();
        expect(await isSettled(promise)).toBe(false);

        tick();
        await expect(promise).resolves.toHaveLength(0);
        expect(ticksService.stopMonitor).toHaveBeenCalled();
    });

    it.each([0, -5])('[BSS-001] resolves %s at once with no delay', async value => {
        const { engine, ticksService } = createEngine();
        await expect(engine.getDelayTickValue(value)).resolves.toEqual([]);
        expect(ticksService.stopMonitor).toHaveBeenCalled();
        expect(ticksService.monitor).toHaveBeenCalledTimes(1);
    });

    it.each([NaN, Infinity, -Infinity, undefined, null, false, '', '0', '-5', '5', 'abc'])(
        '[BSS-001] rejects %p with PositiveIntegerExpected and never monitors',
        async value => {
            const { engine, ticksService } = createEngine();
            await expect(engine.getDelayTickValue(value)).rejects.toMatchObject({ code: 'PositiveIntegerExpected' });
            expect(ticksService.monitor).not.toHaveBeenCalled();
        }
    );

    it('[BSS-001] stops the bot on PositiveIntegerExpected instead of restarting it', () => {
        expect(unrecoverable_errors).toContain('PositiveIntegerExpected');
    });
});
