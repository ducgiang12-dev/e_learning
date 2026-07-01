package site.smartlearnvn.client.data.model

import com.google.gson.annotations.SerializedName

data class SubmissionRequest(
    @SerializedName("exercise_id") val exerciseId: String,
    @SerializedName("source_code") val sourceCode: String,
    @SerializedName("language_id") val languageId: Int
)

data class SubmissionResponse(
    @SerializedName("submission_id") val submissionId: String,
    @SerializedName("status") val status: String,
    @SerializedName("output") val output: String?,
    @SerializedName("score") val score: Double?,
    @SerializedName("passed") val passed: Boolean?,
    @SerializedName("execution_result") val executionResult: List<TestCaseResultDto>?
)

data class TestCaseResultDto(
    @SerializedName("testCaseId") val testCaseId: String?,
    @SerializedName("input") val input: String?,
    @SerializedName("expectedOutput") val expectedOutput: String?,
    @SerializedName("actualOutput") val actualOutput: String?,
    @SerializedName("isPassed") val isPassed: Boolean,
    @SerializedName("errorMessage") val errorMessage: String?
)

data class SubmissionHistoryResponse(
    val success: Boolean,
    val data: List<SubmissionHistoryItem>?,
    val message: String? = null
)

data class SubmissionHistoryItem(
    @SerializedName("submission_id") val submissionId: String,
    @SerializedName("exercise_id") val exerciseId: String,
    @SerializedName("source_code") val sourceCode: String,
    @SerializedName("programming_language") val programmingLanguage: String,
    @SerializedName("status") val status: String,
    @SerializedName("score") val score: Double?,
    @SerializedName("passed_test_cases") val passedTestCases: Int?,
    @SerializedName("total_test_cases") val totalTestCases: Int?,
    @SerializedName("attempt_number") val attemptNumber: Int?,
    @SerializedName("error_message") val errorMessage: String?,
    @SerializedName("execution_time_ms") val executionTimeMs: Double?,
    @SerializedName("memory_usage_mb") val memoryUsageMb: Double?,
    @SerializedName("submission_date") val submissionDate: String,
    @SerializedName("execution_result") val executionResult: List<TestCaseResultDto>?
)
