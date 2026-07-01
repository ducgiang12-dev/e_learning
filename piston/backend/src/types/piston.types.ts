export interface PistonExecuteRequest {
  language: string;
  version: string;
  files: Array<{
    name?: string;
    content: string;
  }>;
  stdin?: string;
  args?: string[];
  compile_timeout?: number;
  run_timeout?: number;
  compile_cpu_time?: number;
  run_cpu_time?: number;
  compile_memory_limit?: number;
  run_memory_limit?: number;
}

export interface PistonExecuteResponse {
  language: string;
  version: string;
  compile?: {
    stdout: string;
    stderr: string;
    code: number;
    signal: string | null;
    output: string;
    wall_time: number;
    cpu_time: number;
    memory: number;
  };
  run: {
    stdout: string;
    stderr: string;
    code: number;
    signal: string | null;
    output: string;
    wall_time: number;
    cpu_time: number;
    memory: number;
  };
}

export interface PistonRuntime {
  language: string;
  version: string;
  aliases: string[];
  runtime?: string;
}

export interface TestCaseResult {
  test_case_id: string;
  passed: boolean;
  actual_output: string;
  expected_output: string;
  execution_time_ms: number;
  memory_usage_mb: number;
  error_message?: string;
  is_hidden: boolean;
  input?: string; // Input data from test case
  points?: number; // Points for this test case (from TestCase)
}


