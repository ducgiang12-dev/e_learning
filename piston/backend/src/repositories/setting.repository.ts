import { query } from '../config/database';
import { PaginationParams, PaginatedResult, getOffset } from '../utils/helpers';

export interface Setting {
  setting_id: string;
  setting_key: string;
  setting_value: string | null;
  description: string | null;
  last_modified: Date;
  modifier_id: string | null;
}

export class SettingRepository {
  async findAll(pagination?: PaginationParams, filters?: {
    search?: string;
  }): Promise<PaginatedResult<Setting>> {
    if (!pagination) {
      pagination = { page: 1, limit: 1000 };
    }
    
    const offset = getOffset(pagination.page, pagination.limit);
    let whereConditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (filters?.search) {
      whereConditions.push(`(setting_key ILIKE $${paramIndex} OR description ILIKE $${paramIndex})`);
      params.push(`%${filters.search}%`);
      paramIndex++;
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Count total
    const countResult = await query(
      `SELECT COUNT(*) as total FROM system_settings ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].total, 10);

    // Get data
    params.push(pagination.limit, offset);
    const dataResult = await query(
      `SELECT * FROM system_settings ${whereClause} ORDER BY setting_key ASC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      params
    );

    return {
      data: dataResult.rows,
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total,
        totalPages: Math.ceil(total / pagination.limit),
      },
    };
  }

  async findByKey(settingKey: string): Promise<Setting | null> {
    const result = await query(
      'SELECT * FROM system_settings WHERE setting_key = $1',
      [settingKey]
    );
    return result.rows[0] || null;
  }

  async findById(settingId: string): Promise<Setting | null> {
    const result = await query(
      'SELECT * FROM system_settings WHERE setting_id = $1',
      [settingId]
    );
    return result.rows[0] || null;
  }

  async create(settingData: {
    setting_key: string;
    setting_value?: string | null;
    description?: string | null;
    modifier_id?: string | null;
  }): Promise<Setting> {
    const result = await query(
      `INSERT INTO system_settings (setting_key, setting_value, description, modifier_id)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        settingData.setting_key,
        settingData.setting_value || null,
        settingData.description || null,
        settingData.modifier_id || null,
      ]
    );
    return result.rows[0];
  }

  async update(settingId: string, settingData: {
    setting_key?: string;
    setting_value?: string | null;
    description?: string | null;
    modifier_id?: string | null;
  }): Promise<Setting | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    const allowedFields = ['setting_key', 'setting_value', 'description', 'modifier_id'];

    Object.entries(settingData).forEach(([key, value]) => {
      if (allowedFields.includes(key) && value !== undefined) {
        fields.push(`${key} = $${paramIndex}`);
        values.push(value);
        paramIndex++;
      }
    });

    if (fields.length === 0) {
      return this.findById(settingId);
    }

    // Always update last_modified
    fields.push('last_modified = CURRENT_TIMESTAMP');

    values.push(settingId);
    const result = await query(
      `UPDATE system_settings SET ${fields.join(', ')} WHERE setting_id = $${paramIndex} RETURNING *`,
      values
    );
    return result.rows[0] || null;
  }

  async updateByKey(settingKey: string, settingValue: string | null, modifierId?: string | null): Promise<Setting | null> {
    const result = await query(
      `UPDATE system_settings 
       SET setting_value = $1, modifier_id = $2, last_modified = CURRENT_TIMESTAMP
       WHERE setting_key = $3
       RETURNING *`,
      [settingValue, modifierId || null, settingKey]
    );
    return result.rows[0] || null;
  }

  async delete(settingId: string): Promise<void> {
    await query('DELETE FROM system_settings WHERE setting_id = $1', [settingId]);
  }

  async deleteByKey(settingKey: string): Promise<void> {
    await query('DELETE FROM system_settings WHERE setting_key = $1', [settingKey]);
  }
}












