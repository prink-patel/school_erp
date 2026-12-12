import { Body, Controller, Get, Headers, Param, Post, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { z } from 'zod';
import { DocumentsService } from './documents.service.js';

const uploadSchema = z.object({
  schoolId: z.string().uuid().optional(),
  ownerType: z.enum(['STUDENT', 'APPLICATION', 'EMPLOYEE', 'SCHOOL']),
  ownerId: z.string().min(1),
  category: z.enum(['BIRTH_CERTIFICATE', 'PHOTO', 'TC', 'MARKSHEET', 'ID_CARD', 'OTHER']),
  fileName: z.string().min(1).max(200),
  mimeType: z.string().min(3).max(100),
  contentBase64: z.string().min(1),
});

@Controller('documents')
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post()
  upload(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-user-id') userId: string,
    @Body() body: unknown,
  ) {
    const parsed = uploadSchema.parse(body);
    return this.documentsService.uploadBase64Document({
      tenantId,
      uploadedBy: userId ?? 'system',
      ...parsed,
    });
  }

  @Get()
  list(
    @Headers('x-tenant-id') tenantId: string,
    @Query('ownerType') ownerType: string,
    @Query('ownerId') ownerId: string,
  ) {
    return this.documentsService.listByOwner(tenantId, ownerType, ownerId);
  }

  @Get(':id/signed-url')
  getSignedUrl(@Headers('x-tenant-id') tenantId: string, @Param('id') id: string) {
    return this.documentsService.createSignedDownloadUrl(tenantId, id);
  }

  @Get(':id/download')
  async download(
    @Param('id') id: string,
    @Query('tenantId') tenantId: string,
    @Query('exp') exp: string,
    @Query('sig') sig: string,
    @Res() res: Response,
  ) {
    const { doc, data } = await this.documentsService.downloadWithToken({
      documentId: id,
      tenantId,
      expiresAtEpochSec: Number(exp),
      signature: sig,
    });
    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${doc.fileName}"`);
    res.send(data);
  }
}
