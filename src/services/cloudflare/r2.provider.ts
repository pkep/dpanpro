/**
 * Cloudflare R2 Storage Provider
 * Implements IStorageProvider using AWS SDK (S3-compatible)
 * Requires: @aws-sdk/client-s3
 */
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import type { IStorageProvider } from '@/services/interfaces/storage.interface';

export class CloudflareR2Provider implements IStorageProvider {
  private s3Client: S3Client;
  private r2AccountId: string;
  private r2AccessKeyId: string;
  private r2SecretAccessKey: string;
  private r2BucketDomain: string;
  private r2Region: string;

  constructor() {
    // Read env vars from import.meta.env in constructor
    // This allows tests to modify env vars before instantiating
    this.r2AccountId = import.meta.env.VITE_R2_ACCOUNT_ID;
    this.r2AccessKeyId = import.meta.env.VITE_R2_ACCESS_KEY_ID;
    this.r2SecretAccessKey = import.meta.env.VITE_R2_SECRET_ACCESS_KEY;
    this.r2BucketDomain = import.meta.env.VITE_R2_BUCKET_DOMAIN;
    this.r2Region = import.meta.env.VITE_R2_REGION || 'auto';

    if (!this.r2AccountId || !this.r2AccessKeyId || !this.r2SecretAccessKey) {
      throw new Error('[R2] Missing required configuration: VITE_R2_ACCOUNT_ID, VITE_R2_ACCESS_KEY_ID, VITE_R2_SECRET_ACCESS_KEY');
    }

    this.s3Client = new S3Client({
      region: this.r2Region,
      endpoint: `https://${this.r2AccountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: this.r2AccessKeyId,
        secretAccessKey: this.r2SecretAccessKey,
      },
    });
  }

  async upload(bucket: string, path: string, file: File): Promise<string> {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const command = new PutObjectCommand({
        Bucket: bucket,
        Key: path,
        Body: new Uint8Array(arrayBuffer),
        ContentType: file.type,
      });

      await this.s3Client.send(command);
      return this.getPublicUrl(bucket, path);
    } catch (error) {
      throw new Error(`[R2] Failed to upload file to R2: ${error}`);
    }
  }

  async delete(bucket: string, path: string): Promise<void> {
    try {
      const command = new DeleteObjectCommand({
        Bucket: bucket,
        Key: path,
      });

      await this.s3Client.send(command);
    } catch (error) {
      throw new Error(`[R2] Failed to delete file from R2: ${error}`);
    }
  }

  getPublicUrl(bucket: string, path: string): string {
    if (!this.r2BucketDomain) {
      throw new Error('[R2] Missing VITE_R2_BUCKET_DOMAIN configuration');
    }
    return `https://${this.r2BucketDomain}/${bucket}/${path}`;
  }
}




