import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { CloudflareR2Provider } from './r2.provider';
import * as S3 from '@aws-sdk/client-s3';

// Mock AWS SDK
vi.mock('@aws-sdk/client-s3', () => ({
  S3Client: vi.fn(),
  PutObjectCommand: vi.fn(),
  DeleteObjectCommand: vi.fn(),
}));

describe('CloudflareR2Provider', () => {
  let provider: CloudflareR2Provider;

  beforeEach(() => {
    // Save original env vars
    const originalEnv = { ...import.meta.env };

    // Set fake env vars BEFORE importing
    import.meta.env.VITE_R2_ACCOUNT_ID = 'test-account-id';
    import.meta.env.VITE_R2_ACCESS_KEY_ID = 'test-key-id';
    import.meta.env.VITE_R2_SECRET_ACCESS_KEY = 'test-secret-key';
    import.meta.env.VITE_R2_BUCKET_DOMAIN = 'test.r2.dev';
    import.meta.env.VITE_R2_REGION = 'eu';

    return () => {
      // Restore original env after test
      Object.assign(import.meta.env, originalEnv);
    };
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('constructor', () => {
    it('should initialize with valid credentials', () => {
      expect(() => {
        provider = new CloudflareR2Provider();
      }).not.toThrow();
    });

    it('should throw error if VITE_R2_ACCOUNT_ID is missing', () => {
      import.meta.env.VITE_R2_ACCOUNT_ID = '';
      expect(() => {
        new CloudflareR2Provider();
      }).toThrow('[R2] Missing required configuration');
    });

    it('should throw error if VITE_R2_ACCESS_KEY_ID is missing', () => {
      import.meta.env.VITE_R2_ACCESS_KEY_ID = '';
      expect(() => {
        new CloudflareR2Provider();
      }).toThrow('[R2] Missing required configuration');
    });

    it('should throw error if VITE_R2_SECRET_ACCESS_KEY is missing', () => {
      import.meta.env.VITE_R2_SECRET_ACCESS_KEY = '';
      expect(() => {
        new CloudflareR2Provider();
      }).toThrow('[R2] Missing required configuration');
    });

    it('should use default region "auto" if VITE_R2_REGION is not set', () => {
      import.meta.env.VITE_R2_REGION = '';
      provider = new CloudflareR2Provider();
      expect(provider).toBeDefined();
    });
  });

  describe('getPublicUrl', () => {
    beforeEach(() => {
      provider = new CloudflareR2Provider();
    });

    it('should return correct public URL format', () => {
      const url = provider.getPublicUrl('interventions', 'photo-123.jpg');
      expect(url).toBe('https://test.r2.dev/interventions/photo-123.jpg');
    });

    it('should handle nested paths', () => {
      const url = provider.getPublicUrl('documents', 'quotes/quote-456.pdf');
      expect(url).toBe('https://test.r2.dev/documents/quotes/quote-456.pdf');
    });

    it('should throw error if VITE_R2_BUCKET_DOMAIN is missing', () => {
      import.meta.env.VITE_R2_BUCKET_DOMAIN = '';
      provider = new CloudflareR2Provider();
      expect(() => {
        provider.getPublicUrl('interventions', 'photo.jpg');
      }).toThrow('[R2] Missing VITE_R2_BUCKET_DOMAIN configuration');
    });
  });

  describe('upload', () => {
    beforeEach(() => {
      provider = new CloudflareR2Provider();
    });

    it('should upload file successfully and return public URL', async () => {
      // Mock the File with arrayBuffer method
      const mockFile = {
        arrayBuffer: vi.fn().mockResolvedValue(new ArrayBuffer(10)),
        type: 'image/jpeg',
      } as any;

      // Mock the S3 send method
      const mockSend = vi.fn().mockResolvedValue({ ETag: 'test-etag' });
      (provider as any).s3Client = { send: mockSend };

      const url = await provider.upload('interventions', 'photo-123.jpg', mockFile);

      expect(url).toBe('https://test.r2.dev/interventions/photo-123.jpg');
      expect(mockSend).toHaveBeenCalled();
    });

    it('should handle upload errors', async () => {
      const mockFile = {
        arrayBuffer: vi.fn().mockResolvedValue(new ArrayBuffer(10)),
        type: 'image/jpeg',
      } as any;

      const mockSend = vi.fn().mockRejectedValue(
        new Error('Upload failed')
      );
      (provider as any).s3Client = { send: mockSend };

      await expect(
        provider.upload('interventions', 'photo-123.jpg', mockFile)
      ).rejects.toThrow('[R2] Failed to upload file to R2');
    });
  });

  describe('delete', () => {
    beforeEach(() => {
      provider = new CloudflareR2Provider();
    });

    it('should delete file successfully', async () => {
      const mockSend = vi.fn().mockResolvedValue({});
      (provider as any).s3Client = { send: mockSend };

      await expect(
        provider.delete('interventions', 'photo-123.jpg')
      ).resolves.toBeUndefined();

      expect(mockSend).toHaveBeenCalled();
    });

    it('should handle delete errors', async () => {
      const mockSend = vi.fn().mockRejectedValue(
        new Error('Delete failed')
      );
      (provider as any).s3Client = { send: mockSend };

      await expect(
        provider.delete('interventions', 'photo-123.jpg')
      ).rejects.toThrow('[R2] Failed to delete file from R2');
    });
  });
});




