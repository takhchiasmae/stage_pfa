import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { toast } from 'sonner';
import Upload from '../../components/Upload';
import apiClient from '../../api/axios';

vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

vi.mock('../../api/axios', () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
  },
}));

describe('Upload component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('displays 100 Mo max upload limit', () => {
    render(
      <MemoryRouter>
        <Upload />
      </MemoryRouter>
    );
    expect(screen.getByText(/Taille max : 100 Mo/i)).toBeInTheDocument();
  });

  it('rejects unsupported file extensions', () => {
    const { container } = render(
      <MemoryRouter>
        <Upload />
      </MemoryRouter>
    );
    const input = container.querySelector('input[type="file"]');
    const badFile = new File(['hello'], 'notes.txt', { type: 'text/plain' });

    fireEvent.change(input, { target: { files: [badFile] } });
    expect(toast.error).toHaveBeenCalledWith('Formats acceptés : ZIP, PDF ou DOCX.');
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it('rejects files larger than 100 Mo', () => {
    const { container } = render(
      <MemoryRouter>
        <Upload />
      </MemoryRouter>
    );
    const input = container.querySelector('input[type="file"]');
    const oversizedFile = new File(['dummy'], 'huge.pdf', { type: 'application/pdf' });
    Object.defineProperty(oversizedFile, 'size', { value: 101 * 1024 * 1024 });

    fireEvent.change(input, { target: { files: [oversizedFile] } });
    expect(toast.error).toHaveBeenCalledWith('Le fichier dépasse la taille maximale autorisée (100 Mo).');
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it('uploads a valid PDF file to /api/v1/ged/documents/upload', async () => {
    apiClient.post.mockResolvedValueOnce({
      data: { id: 42, status: 'raw_zip' },
    });

    const { container } = render(
      <MemoryRouter>
        <Upload />
      </MemoryRouter>
    );
    const input = container.querySelector('input[type="file"]');
    const validFile = new File(['%PDF-1.4'], 'ao_test.pdf', { type: 'application/pdf' });

    fireEvent.change(input, { target: { files: [validFile] } });

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/api/v1/ged/documents/upload',
        expect.any(FormData),
        expect.objectContaining({
          headers: { 'Content-Type': 'multipart/form-data' },
        })
      );
    });
  });
});
