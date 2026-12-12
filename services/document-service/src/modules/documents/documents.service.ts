import { randomUUID } from 'node:crypto';
import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import {
  LocalStorageAdapter,
  signDownloadToken,
  verifyDownloadToken,
} from '../../infrastructure/storage/local-storage.adapter.js';

@Injectable()
export class DocumentsService {
  private readonly storage = new LocalStorageAdapter();

  constructor(private readonly prisma: PrismaService) {}

  async uploadBase64Document(input: {
    tenantId: string;
    schoolId?: string;
    ownerType: string;
    ownerId: string;
    category: string;
    fileName: string;
    mimeType: string;
    contentBase64: string;
    uploadedBy: string;
  }) {
    const buffer = Buffer.from(input.contentBase64, 'base64');
    const docId = randomUUID();
    const safeName = input.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storageKey = `tenants/${input.tenantId}/${input.ownerType.toLowerCase()}/${input.ownerId}/${docId}-${safeName}`;

    await this.storage.putObject(storageKey, buffer);

    return this.prisma.documentRecord.create({
      data: {
        id: docId,
        tenantId: input.tenantId,
        schoolId: input.schoolId,
        ownerType: input.ownerType,
        ownerId: input.ownerId,
        category: input.category,
        fileName: safeName,
        mimeType: input.mimeType,
        sizeBytes: buffer.byteLength,
        storageKey,
        uploadedBy: input.uploadedBy,
      },
    });
  }

  async listByOwner(tenantId: string, ownerType: string, ownerId: string) {
    return this.prisma.documentRecord.findMany({
      where: { tenantId, ownerType, ownerId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createSignedDownloadUrl(tenantId: string, documentId: string) {
    const doc = await this.prisma.documentRecord.findFirst({
      where: { id: documentId, tenantId, deletedAt: null },
    });
    if (!doc) {
      throw new NotFoundException({ code: 'DOCUMENT_NOT_FOUND', message: 'Document not found' });
    }
    const expiresAt = Math.floor(Date.now() / 1000) + 300;
    const sig = signDownloadToken({ documentId: doc.id, tenantId, expiresAtEpochSec: expiresAt });
    return {
      documentId: doc.id,
      fileName: doc.fileName,
      expiresAt,
      downloadPath: `/api/v1/documents/${doc.id}/download?tenantId=${tenantId}&exp=${expiresAt}&sig=${sig}`,
    };
  }

  async downloadWithToken(params: {
    documentId: string;
    tenantId: string;
    expiresAtEpochSec: number;
    signature: string;
  }) {
    const valid = verifyDownloadToken(params);
    if (!valid) {
      throw new ForbiddenException({
        code: 'INVALID_DOWNLOAD_TOKEN',
        message: 'Download link is invalid or expired',
      });
    }

    const doc = await this.prisma.documentRecord.findFirst({
      where: { id: params.documentId, tenantId: params.tenantId, deletedAt: null },
    });
    if (!doc) {
      throw new NotFoundException({ code: 'DOCUMENT_NOT_FOUND', message: 'Document not found' });
    }

    const data = await this.storage.getObject(doc.storageKey);
    return { doc, data };
  }
}
