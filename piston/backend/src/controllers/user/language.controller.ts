import { Request, Response, NextFunction } from 'express';
import { PistonService } from '../../services/piston.service';
import { logger } from '../../utils/logger';

export class UserLanguageController {
  private pistonService: PistonService;

  constructor() {
    this.pistonService = new PistonService();
  }

  getLanguages = async (req: Request, res: Response, next: NextFunction) => {
    try {
      logger.info('[UserLanguageController] Fetching available languages from Piston API');
      
      const runtimes = await this.pistonService.getRuntimes();
      
      const languagesMap = new Map<string, { name: string; versions: string[]; aliases: string[] }>();
      
      for (const runtime of runtimes) {
        const languageName = runtime.language.toLowerCase();
        
        if (!languagesMap.has(languageName)) {
          languagesMap.set(languageName, {
            name: runtime.language,
            versions: [],
            aliases: runtime.aliases || [],
          });
        }
        
        const lang = languagesMap.get(languageName)!;
        if (!lang.versions.includes(runtime.version)) {
          lang.versions.push(runtime.version);
        }
      }
      
      const languages = Array.from(languagesMap.values()).map((lang) => ({
        value: lang.name.toLowerCase(),
        label: lang.name.charAt(0).toUpperCase() + lang.name.slice(1),
        versions: lang.versions.sort(),
        aliases: lang.aliases,
      }));
      
      languages.sort((a, b) => a.label.localeCompare(b.label));
      
      logger.info(`[UserLanguageController] Returning ${languages.length} languages`);
      
      res.status(200).json({
        success: true,
        data: languages,
      });
    } catch (error: any) {
      logger.error(`[UserLanguageController] Error fetching languages: ${error.message}`, error);
      next(error);
    }
  };
}


