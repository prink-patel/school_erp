import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import {
  computeDynamicParameters,
  type DynamicCalculationResult,
  type DynamicParameterDef,
} from '@shivvilon/shared-types';
import { PrismaService } from '../../../database/prisma.service.js';

@Injectable()
export class ParametersService {
  constructor(private readonly prisma: PrismaService) {}

  async listParameters(tenantId: string, schoolId?: string, module?: string) {
    return this.prisma.dynamicParameter.findMany({
      where: {
        tenantId,
        ...(schoolId ? { schoolId } : {}),
        ...(module ? { module } : {}),
      },
      orderBy: [{ module: 'asc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async createParameter(input: {
    tenantId: string;
    schoolId: string;
    module: string;
    key: string;
    label: string;
    inputType?: string;
    calculationType?: string;
    defaultValue?: number;
    formula?: string;
    weightage?: number;
    sortOrder?: number;
    isActive?: boolean;
  }) {
    const cleanKey = input.key.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
    const existing = await this.prisma.dynamicParameter.findUnique({
      where: {
        tenantId_schoolId_module_key: {
          tenantId: input.tenantId,
          schoolId: input.schoolId,
          module: input.module,
          key: cleanKey,
        },
      },
    });
    if (existing) {
      throw new ConflictException({
        code: 'PARAM_KEY_EXISTS',
        message: `Parameter key "${cleanKey}" already exists for ${input.module}`,
      });
    }

    return this.prisma.dynamicParameter.create({
      data: {
        tenantId: input.tenantId,
        schoolId: input.schoolId,
        module: input.module,
        key: cleanKey,
        label: input.label.trim(),
        inputType: input.inputType ?? 'NUMBER',
        calculationType: input.calculationType ?? 'INPUT',
        defaultValue: input.defaultValue ?? 0,
        formula: input.formula?.trim() || null,
        weightage: input.weightage ?? null,
        sortOrder: input.sortOrder ?? 1,
        isActive: input.isActive ?? true,
      },
    });
  }

  async updateParameter(
    tenantId: string,
    id: string,
    input: {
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
    const existing = await this.prisma.dynamicParameter.findFirst({ where: { id, tenantId } });
    if (!existing) {
      throw new NotFoundException({ code: 'PARAM_NOT_FOUND', message: 'Parameter not found' });
    }
    return this.prisma.dynamicParameter.update({
      where: { id },
      data: {
        ...(input.label !== undefined ? { label: input.label.trim() } : {}),
        ...(input.inputType !== undefined ? { inputType: input.inputType } : {}),
        ...(input.calculationType !== undefined ? { calculationType: input.calculationType } : {}),
        ...(input.defaultValue !== undefined ? { defaultValue: input.defaultValue } : {}),
        ...(input.formula !== undefined ? { formula: input.formula?.trim() || null } : {}),
        ...(input.weightage !== undefined ? { weightage: input.weightage } : {}),
        ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });
  }

  async deleteParameter(tenantId: string, id: string) {
    const existing = await this.prisma.dynamicParameter.findFirst({ where: { id, tenantId } });
    if (!existing) {
      throw new NotFoundException({ code: 'PARAM_NOT_FOUND', message: 'Parameter not found' });
    }
    await this.prisma.dynamicParameter.delete({ where: { id } });
    return { deleted: true, id };
  }

  async evaluate(
    tenantId: string,
    schoolId: string,
    module: string,
    inputs: Record<string, number>,
  ): Promise<DynamicCalculationResult> {
    const rows = await this.listParameters(tenantId, schoolId, module);
    const defs: DynamicParameterDef[] = rows.map((r) => ({
      id: r.id,
      key: r.key,
      label: r.label,
      module: r.module as DynamicParameterDef['module'],
      inputType: r.inputType as DynamicParameterDef['inputType'],
      calculationType: r.calculationType as DynamicParameterDef['calculationType'],
      defaultValue: r.defaultValue,
      formula: r.formula,
      weightage: r.weightage,
      sortOrder: r.sortOrder,
      isActive: r.isActive,
    }));
    return computeDynamicParameters(defs, inputs);
  }
}
