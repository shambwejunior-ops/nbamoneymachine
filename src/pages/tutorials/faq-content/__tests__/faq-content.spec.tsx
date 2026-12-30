import { fireEvent, render, screen } from '@testing-library/react';
import FAQContent from '..';

jest.mock('@/hooks/useStore', () => ({
    useStore: () => ({ dashboard: { faq_title: '', setFaqTitle: jest.fn() } }),
}));

describe('<FAQContent />', () => {
    it('should render the HTML in an answer as elements', () => {
        const faq_list = [
            {
                title: 'What is Deriv Bot?',
                description: [
                    {
                        type: 'text',
                        content: 'Read <a href="https://deriv.com" target="_blank" class="link">the guide</a> <strong>first</strong>.',
                    },
                ],
            },
        ];
        render(<FAQContent faq_list={faq_list} handleTabChange={jest.fn()} />);
        fireEvent.click(screen.getByText('What is Deriv Bot?'));

        const link = screen.getByRole('link', { name: 'the guide' });
        expect(link).toHaveAttribute('href', 'https://deriv.com');
        expect(link).toHaveAttribute('target', '_blank');
        expect(link).toHaveClass('link');
        expect(screen.getByText('first').tagName).toBe('STRONG');
    });
});
