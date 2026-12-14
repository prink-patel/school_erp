import { Body, Controller, Delete, Get, Headers, Param, Patch, Post, Query } from '@nestjs/common';
import { z } from 'zod';
import { ZodValidationPipe } from '../../../common/zod-validation.pipe.js';
import { ParametersService } from '../application/parameters.service.js';

const createParamSchema = z.object({
  schoolId: z.string().min(1),
  module: z.enum(['EXAMINATIONS', 'FEES', 'HR_PAYROLL', 'STUDENT_PROGRESS', 'CUSTOM']),
  key: z.string().trim().min(1).max(60),
  label: z.string().trim().min(1).max(120),
  inputType: z.enum(['NUMBER', 'PERCENTAGE', 'CURRENCY']).optional(),
  calculationType: z.enum(['INPUT', 'FIXED', 'PERCENTAGE', 'FORMULA']).optional(),
  defaultValue: z.number().optional(),
  formula: z.string().max(300).optional(),
  weightage: z.number().optional(),
  sortOrder: z.number().int().min(1).max(999).optional(),
  isActive: z.boolean().optional(),
});

const evaluateSchema = z.object({
  schoolId: z.string().min(1),
  module: z.enum(['EXAMINATIONS', 'FEES', 'HR_PAYROLL', 'STUDENT_PROGRESS', 'CUSTOM']),
  inputs: z.record(z.string(), z.number()),
});

@Controller('schools/parameters')
export class ParametersController {
  constructor(private readonly parametersService: ParametersService) {}

  @Get()
  list(
    @Headers('x-tenant-id') tenantId: string,
    @Query('schoolId') schoolId?: string,
    @Query('module') module?: string,
  ) {
    return this.parametersService.listParameters(tenantId, schoolId, module);
  }

  @Post()
  create(
    @Headers('x-tenant-id') tenantId: string,
    @Body(new ZodValidationPipe(createParamSchema)) body: z.infer<typeof createParamSchema>,
  ) {
    return this.parametersService.createParameter({ tenantId, ...body });
  }

  @Post('evaluate')
  evaluate(
    @Headers('x-tenant-id') tenantId: string,
    @Body(new ZodValidationPipe(evaluateSchema)) body: z.infer<typeof evaluateSchema>,
  ) {
    return this.parametersService.evaluate(tenantId, body.schoolId, body.module, body.inputs);
  }

  @Patch(':id')
  update(
    @Headers('x-tenant-id') tenantId: string,
    @Param('id') id: string,
    @Body()
    body: {
      label?: string;
      inputType?: string;
      calculationType?: string;
      defaultValue?: number;
      formula?: string | null;
      weightage?: number | null;
      sortOrder?: number;
      isActive?: boolean;
    },
  ) {
    return this.parametersService.updateParameter(tenantId, id, body);
  }

  @Delete(':id')
  remove(@Headers('x-tenant-id') tenantId: string, @Param('id') id: string) {
    return this.parametersService.deleteParameter(tenantId, id);
  }
}
