export interface IStorageProvider {
  upload(bucket: string, path: string, file: File): Promise<string>;
  delete(bucket: string, path: string): Promise<void>;
  getPublicUrl(bucket: string, path: string): string;
}

export interface IStorageService {
  uploadFile(bucket: string, file: File, folder?: string): Promise<string>;
  uploadFiles(bucket: string, files: File[], folder?: string): Promise<string[]>;
  deleteFile(bucket: string, fileUrl: string): Promise<void>;
}
