import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import * as fs from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);
  private readonly useCloudinary: boolean;
  private readonly folder: string;
  private readonly cloudName: string;
  private readonly apiKey: string;
  private readonly apiSecret: string;
  private readonly uploadDir: string;
  private readonly apiPublicUrl: string;

  constructor(private readonly config: ConfigService) {
    this.cloudName = this.config.get<string>('CLOUDINARY_CLOUD_NAME', '').trim();
    this.apiKey = this.config.get<string>('CLOUDINARY_API_KEY', '').trim();
    this.apiSecret = this.config.get<string>('CLOUDINARY_API_SECRET', '').trim();
    this.folder = this.config.get<string>('CLOUDINARY_FOLDER', 'pachyauri');
    this.apiPublicUrl = this.config
      .get<string>('API_PUBLIC_URL', 'http://localhost:4000')
      .replace(/\/$/, '');
    this.uploadDir = path.resolve(process.cwd(), 'uploads');
    if (this.cloudName && this.apiKey && this.apiSecret) {
      cloudinary.config({
        cloud_name: this.cloudName,
        api_key: this.apiKey,
        api_secret: this.apiSecret,
      });
      this.useCloudinary = true;
      this.logger.log('Media storage initialized with Cloudinary.');
    } else {
      if (this.config.get<string>('VERCEL') === '1') {
        throw new Error(
          'Cloudinary credentials are required when deploying on Vercel.',
        );
      }

      this.uploadDir = path.resolve(process.cwd(), 'uploads');
      if (!fs.existsSync(this.uploadDir)) {
        fs.mkdirSync(this.uploadDir, { recursive: true });
      }
      this.useCloudinary = false;
      this.logger.warn(
        'Cloudinary credentials missing; using local /uploads fallback.',
      );
    }
  }

  getUploadSignature(resourceType: 'image' | 'video' = 'image'):
    | { mode: 'backend' }
    | {
        mode: 'cloudinary';
        cloudName: string;
        apiKey: string;
        folder: string;
        timestamp: number;
        signature: string;
        resourceType: 'image' | 'video';
      } {
    if (!this.useCloudinary) {
      return { mode: 'backend' };
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const signature = cloudinary.utils.api_sign_request(
      {
        folder: this.folder,
        timestamp,
      },
      this.apiSecret,
    );

    return {
      mode: 'cloudinary',
      cloudName: this.cloudName,
      apiKey: this.apiKey,
      folder: this.folder,
      timestamp,
      signature,
      resourceType,
    };
  }

  async uploadFile(file: Express.Multer.File): Promise<{
    url: string;
    publicId: string;
    storage: 'cloudinary' | 'local';
    resourceType: 'image' | 'video';
  }> {
    const isVideo = file.mimetype.startsWith('video/');

    if (this.useCloudinary) {
      const result = await new Promise<UploadApiResponse>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: this.folder,
            resource_type: isVideo ? 'video' : 'image',
            ...(isVideo
              ? {}
              : { transformation: [{ quality: 'auto', fetch_format: 'auto' }] }),
          },
          (error, res) => {
            if (error || !res) {
              return reject(error ?? new Error('Cloudinary upload failed'));
            }
            resolve(res);
          },
        );
        stream.end(file.buffer);
      });

      return {
        url: result.secure_url,
        publicId: result.public_id,
        storage: 'cloudinary',
        resourceType: isVideo ? 'video' : 'image',
      };
    }

    const fallbackExt = isVideo ? '.mp4' : '.jpg';
    const ext = path.extname(file.originalname || fallbackExt).toLowerCase() || fallbackExt;
    const filename = `${Date.now()}-${randomUUID().slice(0, 8)}${ext}`;
    const fullPath = path.join(this.uploadDir, filename);
    await fs.promises.writeFile(fullPath, file.buffer);

    return {
      url: `${this.apiPublicUrl}/uploads/${filename}`,
      publicId: filename,
      storage: 'local',
      resourceType: isVideo ? 'video' : 'image',
    };
  }
}
