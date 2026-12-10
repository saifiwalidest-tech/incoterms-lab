import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import App from './App';

describe('INCOTERMS LAB UI Integration', () => {
  it('renders App, switches languages AR/EN, opens AI Tutor, and navigates to Brain Challenge & Cases', async () => {
    render(<App />);
    expect(screen.getAllByText(/INCOTERMS/i).length).toBeGreaterThan(0);

    const langSelect = screen.getByLabelText('Language');
    fireEvent.change(langSelect, { target: { value: 'en' } });
    expect(screen.getByText('Start Learning')).toBeTruthy();
    fireEvent.change(langSelect, { target: { value: 'ar' } });
    expect(screen.getByText('ابدأ التعلم')).toBeTruthy();

    fireEvent.click(screen.getByText('اسأل المدرّب الذكي'));
    expect(screen.getByRole('dialog')).toBeTruthy();

    fireEvent.click(screen.getAllByText('تحدي العقول')[0]);
    expect(await screen.findByText(/INCOTERMS BRAIN CHALLENGE/i)).toBeTruthy();
  });
});
