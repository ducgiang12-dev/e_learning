import axios, { AxiosInstance } from 'axios';
import { config } from '../config/env';
import {
  PistonExecuteRequest,
  PistonExecuteResponse,
  PistonRuntime,
} from '../types/piston.types';
import {
  PistonAPIError,
  LanguageNotSupportedError,
} from '../utils/piston-errors';
import { logger } from '../utils/logger';

export class PistonService {
  private apiUrl: string;
  private axiosInstance: AxiosInstance;
  private cachedRuntimes: PistonRuntime[] | null = null;
  private cacheExpiry: number = 0;
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  constructor() {
    this.apiUrl = config.piston.apiUrl;
    const axiosConfig: any = {
      baseURL: this.apiUrl,
      timeout: 60000, // 60 seconds timeout (increased to handle slow Piston API)
      headers: {
        'Content-Type': 'application/json',
      },
    };

    // For HTTPS endpoints, allow self-signed certificates (needed for smartlearnvn.site)
    if (this.apiUrl.startsWith('https')) {
      const https = require('https');
      axiosConfig.httpsAgent = new https.Agent({ rejectUnauthorized: false });
    }

    this.axiosInstance = axios.create(axiosConfig);
  }

  /**
   * Map language name from frontend to Piston API format
   */
  private mapLanguageToPiston(language: string): string {
    const languageMap: Record<string, string> = {
      python: 'python',
      java: 'java',
      javascript: 'javascript',
      js: 'javascript',
      cpp: 'cpp',
      'c++': 'cpp',
      c: 'c',
      csharp: 'csharp',
      'c#': 'csharp',
      cs: 'csharp',
      php: 'php',
      go: 'go',
      golang: 'go',
    };

    const normalized = language.toLowerCase().trim();
    return languageMap[normalized] || normalized;
  }

  /**
   * Get the default version for a language
   */
  private getDefaultVersion(language: string): string {
    const versionMap: Record<string, string> = {
      python: '3.11.0',
      java: '15.0.2',
      javascript: '20.11.1',
      cpp: '10.2.0',
      c: '10.2.0',
      csharp: '5.0.201',
      php: '8.2.3',
      go: '1.16.2',
    };

    return versionMap[language] || '*';
  }

  /**
   * Get available runtimes from Piston API
   */
  async getRuntimes(): Promise<PistonRuntime[]> {
    // Return cached runtimes if still valid
    if (this.cachedRuntimes && Date.now() < this.cacheExpiry) {
      return this.cachedRuntimes;
    }

    try {
      const response = await this.axiosInstance.get<PistonRuntime[]>('/api/v2/runtimes');
      this.cachedRuntimes = response.data;
      this.cacheExpiry = Date.now() + this.CACHE_DURATION;
      return response.data;
    } catch (error: any) {
      if (axios.isAxiosError(error)) {
        throw new PistonAPIError(
          `Failed to fetch runtimes: ${error.message}`,
          error.response?.status,
          error.response?.data
        );
      }
      throw new PistonAPIError(`Failed to fetch runtimes: ${error.message}`);
    }
  }

  /**
   * Check if a language is supported
   */
  async isLanguageSupported(language: string, version?: string): Promise<boolean> {
    const runtimes = await this.getRuntimes();
    const mappedLanguage = this.mapLanguageToPiston(language);
    
    const runtime = runtimes.find(
      (rt) => rt.language === mappedLanguage || rt.aliases.includes(mappedLanguage)
    );

    if (!runtime) {
      return false;
    }

    if (version && version !== '*') {
      return runtime.version === version || version === '*';
    }

    return true;
  }

  /**
   * Get runtime info for a language
   */
  async getRuntimeInfo(language: string, version?: string): Promise<PistonRuntime | null> {
    const runtimes = await this.getRuntimes();
    const mappedLanguage = this.mapLanguageToPiston(language);
    const targetVersion = version || this.getDefaultVersion(mappedLanguage);

    const runtime = runtimes.find(
      (rt) =>
        (rt.language === mappedLanguage || rt.aliases.includes(mappedLanguage)) &&
        (rt.version === targetVersion || targetVersion === '*')
    );

    return runtime || null;
  }

  /**
   * Execute code using Piston API
   */
  async executeCode(params: {
    language: string;
    version?: string;
    code: string;
    stdin?: string;
    filename?: string;
    compileTimeout?: number;
    runTimeout?: number;
    memoryLimit?: number;
  }): Promise<PistonExecuteResponse> {
    const mappedLanguage = this.mapLanguageToPiston(params.language);

    // Check if language is supported
    const runtimeInfo = await this.getRuntimeInfo(mappedLanguage, params.version);
    if (!runtimeInfo) {
      throw new LanguageNotSupportedError(
        `Language '${params.language}' is not supported`,
        params.language
      );
    }

    // Use wildcard version like curl command, or use provided version
    const version = params.version || '*';

    // Determine filename based on language
    const filename = params.filename || this.getDefaultFilename(mappedLanguage);

    const request: PistonExecuteRequest = {
      language: runtimeInfo.language,
      version: version,
      files: [
        {
          name: filename,
          content: params.code,
        },
      ],
    };

    if (params.stdin) {
      request.stdin = params.stdin;
    }

    // Don't send timeout fields - let Piston API use defaults (like curl command)
    // This matches the successful curl command format that doesn't include timeout fields
    // Piston API will use its default timeout values

    if (params.memoryLimit) {
      request.run_memory_limit = params.memoryLimit;
      request.compile_memory_limit = params.memoryLimit;
    }

    try {
      logger.info('[PistonService] Calling Piston API /api/v2/execute', {
        language: request.language,
        version: request.version,
        hasStdin: !!request.stdin,
        stdinLength: request.stdin?.length,
        stdinPreview: request.stdin?.substring(0, 100),
        codeLength: request.files[0]?.content?.length,
        codePreview: request.files[0]?.content?.substring(0, 200),
        fullRequestUrl: `${this.apiUrl}/api/v2/execute`,
        note: 'Using Piston API default timeouts (no timeout fields in request)',
      });

      const response = await this.axiosInstance.post<PistonExecuteResponse>(
        '/api/v2/execute',
        request
      );

      logger.info('[PistonService] Piston API response received', {
        hasCompile: !!response.data.compile,
        compileCode: response.data.compile?.code,
        compileStderr: response.data.compile?.stderr?.substring(0, 500),
        runCode: response.data.run?.code,
        runStdout: response.data.run?.stdout?.substring(0, 500),
        runStderr: response.data.run?.stderr?.substring(0, 500),
        runWallTime: response.data.run?.wall_time,
        runMemory: response.data.run?.memory,
        runSignal: response.data.run?.signal,
        fullResponse: JSON.stringify(response.data, null, 2).substring(0, 1000),
      });

      return response.data;
    } catch (error: any) {
      logger.error('[PistonService] Piston API call failed', {
        errorMessage: error.message,
        errorCode: error.code,
        statusCode: error.response?.status,
        statusText: error.response?.statusText,
        responseData: error.response?.data,
        requestUrl: `${this.apiUrl}/api/v2/execute`,
      });

      if (axios.isAxiosError(error)) {
        // Check if it's a timeout error
        if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT' || error.message?.includes('timeout')) {
          logger.error('[PistonService] Timeout detected - axios timeout or Piston API timeout', {
            errorCode: error.code,
            errorMessage: error.message,
            timeout: 60000, // axios timeout setting
          });
          throw new PistonAPIError(
            'Piston API request timeout - the code execution took too long or the API is not responding',
            error.response?.status || 408,
            error.response?.data
          );
        }
        const errorMessage = error.response?.data?.message || error.message;
        throw new PistonAPIError(
          `Failed to execute code: ${errorMessage}`,
          error.response?.status,
          error.response?.data
        );
      }
      throw new PistonAPIError(`Failed to execute code: ${error.message}`);
    }
  }

  /**
   * Get default filename for a language
   */
  private getDefaultFilename(language: string): string {
    const filenameMap: Record<string, string> = {
      python: 'main.py',
      java: 'Main.java',
      javascript: 'main.js',
      cpp: 'main.cpp',
      c: 'main.c',
      csharp: 'Program.cs',
      php: 'main.php',
      go: 'main.go',
    };

    return filenameMap[language] || 'main';
  }
}


