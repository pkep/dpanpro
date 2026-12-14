import type { IStorageProvider } from '@/services/interfaces/storage.interface';

export class LazyCloudflareR2Provider implements IStorageProvider {
  private providerPromise: Promise<IStorageProvider> | null = null;

  private async provider(): Promise<IStorageProvider> {
    if (!this.providerPromise) {
      this.providerPromise = import('./r2.provider').then((m) => new m.CloudflareR2Provider());
    }
    return this.providerPromise;
  }

  async upload(bucket: string, path: string, file: File): Promise<string> {
    return (await this.provider()).upload(bucket, path, file);
  }

  async delete(bucket: string, path: string): Promise<void> {
    return (await this.provider()).delete(bucket, path);
  }

  getPublicUrl(bucket: string, path: string): string {
    const domain = import.meta.env.VITE_R2_BUCKET_DOMAIN;
    if (!domain) throw new Error('[R2] Missing VITE_R2_BUCKET_DOMAIN configuration');
    return `https://${domain}/${bucket}/${path}`;
  }
}
