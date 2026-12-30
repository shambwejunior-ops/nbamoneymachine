import { MARTINGALE } from '@/constants/quick-strategies';
import { render, screen } from '@testing-library/react';
import StrategyDescription from '../strategy-description';

jest.mock('@/hooks/useStore', () => ({
    useStore: () => ({ ui: { is_dark_mode_on: false } }),
}));

describe('<StrategyDescription />', () => {
    it.each(['text', 'text_italic'])('should render the HTML in a %s item as elements', type => {
        const item = { type, content: ['<strong>Initial stake:</strong> The starting trade amount.'] };
        const { container } = render(<StrategyDescription item={item} font_size='s' />);

        expect(screen.getByText('Initial stake:').tagName).toBe('STRONG');
        expect(container).toHaveTextContent('Initial stake: The starting trade amount.');
    });

    it('should render every Martingale text without leaving markup in the output', () => {
        const items = MARTINGALE().filter(({ type }) => type === 'text');
        const { container } = render(
            <>
                {items.map((item, index) => (
                    <StrategyDescription key={index} item={item} font_size='s' />
                ))}
            </>
        );

        expect(items.length).toBeGreaterThan(0);
        expect(container.querySelectorAll('strong').length).toBeGreaterThan(0);
        expect(container.textContent).not.toMatch(/<\/?[a-z][^>]*>/i);
    });
});
