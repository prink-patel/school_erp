import { Body, Controller, Get, Headers, Param, Patch, Post, Query } from '@nestjs/common';
import { createTenantSchema, paginationQuerySchema } from '@shivvilon/validation';
import { z } from 'zod';
import { ZodValidationPipe } from '../../../common/zod-validation.pipe.js';
import { TenantsService } from '../application/tenants.service.js';

const createTenantBodySchema = createTenantSchema.extend({
  planCode: z.enum(['STARTER', 'PRO', 'ENTERPRISE']).optional(),
});

const toggleModuleSchema = z.object({
  moduleCode: z.string().trim().min(2).max(50),
  isEnabled: z.boolean(),
});

@Controller('tenants')
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @Post()
  create(
    @Body(new ZodValidationPipe(createTenantBodySchema))
    body: z.infer<typeof createTenantBodySchema>,
    @Headers('x-correlation-id') correlationId = 'system',
  ) {
    return this.tenantsService.createTenant({
      ...body,
      correlationId,
    });
  }

  @Get()
  list(
    @Query(new ZodValidationPipe(paginationQuerySchema))
    query: z.infer<typeof paginationQuerySchema>,
  ) {
    return this.tenantsService.listTenants(query.page, query.limit);
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.tenantsService.getTenantById(id);
  }

  @Patch(':id/modules')
  toggleModule(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(toggleModuleSchema)) body: z.infer<typeof toggleModuleSchema>,
  ) {
    return this.tenantsService.updateModuleFlag(id, body.moduleCode, body.isEnabled);
  }
}
