import { SettingRepository, Setting } from '../repositories/setting.repository';
import { NotFoundError, ValidationError } from '../utils/errors';
import { PaginationParams, PaginatedResult } from '../utils/helpers';

export class SettingService {
  private settingRepository: SettingRepository;

  constructor() {
    this.settingRepository = new SettingRepository();
  }

  async getAllSettings(pagination?: PaginationParams, filters?: {
    search?: string;
  }): Promise<PaginatedResult<Setting>> {
    return this.settingRepository.findAll(pagination, filters);
  }

  async getSettingById(settingId: string): Promise<Setting> {
    const setting = await this.settingRepository.findById(settingId);
    if (!setting) {
      throw new NotFoundError('Setting');
    }
    return setting;
  }

  async getSettingByKey(settingKey: string): Promise<Setting | null> {
    return this.settingRepository.findByKey(settingKey);
  }

  async createSetting(settingData: {
    setting_key: string;
    setting_value?: string | null;
    description?: string | null;
    modifier_id?: string | null;
  }): Promise<Setting> {
    // Check if key already exists
    const existing = await this.settingRepository.findByKey(settingData.setting_key);
    if (existing) {
      throw new ValidationError('Setting key already exists');
    }

    return this.settingRepository.create(settingData);
  }

  async updateSetting(settingId: string, settingData: {
    setting_key?: string;
    setting_value?: string | null;
    description?: string | null;
    modifier_id?: string | null;
  }): Promise<Setting> {
    const setting = await this.settingRepository.findById(settingId);
    if (!setting) {
      throw new NotFoundError('Setting');
    }

    // If setting_key is being changed, check if new key already exists
    if (settingData.setting_key && settingData.setting_key !== setting.setting_key) {
      const existing = await this.settingRepository.findByKey(settingData.setting_key);
      if (existing) {
        throw new ValidationError('Setting key already exists');
      }
    }

    const updated = await this.settingRepository.update(settingId, settingData);
    if (!updated) {
      throw new NotFoundError('Setting');
    }
    return updated;
  }

  async updateSettingByKey(settingKey: string, settingValue: string | null, modifierId?: string | null): Promise<Setting> {
    const existing = await this.settingRepository.findByKey(settingKey);
    if (!existing) {
      throw new NotFoundError('Setting');
    }

    const updated = await this.settingRepository.updateByKey(settingKey, settingValue, modifierId);
    if (!updated) {
      throw new NotFoundError('Setting');
    }
    return updated;
  }

  async deleteSetting(settingId: string): Promise<void> {
    const setting = await this.settingRepository.findById(settingId);
    if (!setting) {
      throw new NotFoundError('Setting');
    }
    await this.settingRepository.delete(settingId);
  }

  async deleteSettingByKey(settingKey: string): Promise<void> {
    const setting = await this.settingRepository.findByKey(settingKey);
    if (!setting) {
      throw new NotFoundError('Setting');
    }
    await this.settingRepository.deleteByKey(settingKey);
  }
}












