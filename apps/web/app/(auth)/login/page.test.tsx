import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { expect, test, vi, describe } from 'vitest';
import LoginPage from './page';

describe('LoginPage', () => {
  test('deve renderizar o formulário de login corretamente', () => {
    render(<LoginPage />);
    
    expect(screen.getByText('Bem-vindo de volta')).toBeDefined();
    expect(screen.getByPlaceholderText('exemplo@email.com')).toBeDefined();
    expect(screen.getByPlaceholderText('••••••••')).toBeDefined();
    expect(screen.getByRole('button', { name: /Entrar no Portal/i })).toBeDefined();
  });

  test('deve exibir erros de validação quando os campos estiverem vazios', async () => {
    render(<LoginPage />);
    
    const submitButton = screen.getByRole('button', { name: /Entrar no Portal/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('O e-mail é obrigatório')).toBeDefined();
      expect(screen.getByText('A senha deve ter pelo menos 8 caracteres')).toBeDefined();
    });
  });

  test('deve alternar a visibilidade da senha ao clicar no ícone', () => {
    render(<LoginPage />);
    
    const passwordInput = screen.getByPlaceholderText('••••••••');
    const toggleButton = screen.getByRole('button', { name: '' }); // Ícone de olho

    expect(passwordInput.getAttribute('type')).toBe('password');
    
    fireEvent.click(toggleButton);
    expect(passwordInput.getAttribute('type')).toBe('text');
    
    fireEvent.click(toggleButton);
    expect(passwordInput.getAttribute('type')).toBe('password');
  });
});
