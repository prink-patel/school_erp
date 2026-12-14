import { Body, Controller, Delete, Get, Headers, Param, Patch, Post, Query } from '@nestjs/common';
import { z } from 'zod';
import { PrismaService } from './database/prisma.service.js';

const createBookSchema = z.object({
  schoolId: z.string().min(1),
  isbn: z.string().optional(),
  title: z.string().trim().min(2).max(200),
  author: z.string().trim().min(2).max(120),
  totalCopies: z.number().int().min(1).default(1),
});

@Controller()
export class OperationsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('health')
  health() {
    return { status: 'ok', service: 'library-inventory-service', timestamp: new Date().toISOString() };
  }

  @Post('operations/books')
  createBook(@Headers('x-tenant-id') tenantId: string, @Body() body: unknown) {
    const parsed = createBookSchema.parse(body);
    return this.prisma.book.create({
      data: { tenantId, ...parsed, availableCopies: parsed.totalCopies },
    });
  }

  @Get('operations/books')
  listBooks(@Headers('x-tenant-id') tenantId: string, @Query('schoolId') schoolId?: string) {
    return this.prisma.book.findMany({
      where: { tenantId, ...(schoolId ? { schoolId } : {}) },
      orderBy: { title: 'asc' },
    });
  }

  @Patch('operations/books/:id')
  async updateBook(
    @Headers('x-tenant-id') tenantId: string,
    @Param('id') id: string,
    @Body() body: { title?: string; author?: string; totalCopies?: number; availableCopies?: number },
  ) {
    await this.prisma.book.updateMany({ where: { id, tenantId }, data: body });
    return { updated: true, id };
  }

  @Delete('operations/books/:id')
  async deleteBook(@Headers('x-tenant-id') tenantId: string, @Param('id') id: string) {
    await this.prisma.book.deleteMany({ where: { id, tenantId } });
    return { deleted: true, id };
  }
}
