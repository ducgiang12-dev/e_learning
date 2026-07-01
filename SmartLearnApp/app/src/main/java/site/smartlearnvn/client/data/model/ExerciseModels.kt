package site.smartlearnvn.client.data.model

import com.google.gson.annotations.SerializedName

// Exercise List Item (for list screen)
data class ExerciseDto(
    @SerializedName("exercise_id") val exerciseId: String,
    @SerializedName("title") val title: String,
    @SerializedName("problem_description") val problemDescription: String = "",
    @SerializedName("initial_code") val initialCode: String? = null,
    @SerializedName("difficulty") val difficulty: Any? = null, // Can be Int or String
    @SerializedName("points") val points: Double? = null,
    @SerializedName("max_score") val maxScore: Double? = null,
    @SerializedName("submission_status") val submissionStatus: String? = null, // "passed", "failed", null
    @SerializedName("best_score") val bestScore: Double? = null
)

// Exercise Detail Response
data class ExerciseDetailResponse(
    val success: Boolean,
    val data: ExerciseDetail?
)

data class ExerciseDetail(
    @SerializedName("exercise_id") val exerciseId: String,
    @SerializedName("lesson_id") val lessonId: String? = null,
    @SerializedName("course_id") val courseId: String? = null,
    @SerializedName("title") val title: String,
    @SerializedName("topic") val topic: String? = null,
    @SerializedName("problem_description") val problemDescription: String,
    @SerializedName("sample_code") val sampleCode: String? = null,
    @SerializedName("sample_input") val sampleInput: String? = null,
    @SerializedName("sample_output") val sampleOutput: String? = null,
    @SerializedName("expected_output") val expectedOutput: String? = null,
    @SerializedName("difficulty") val difficulty: Int = 1,
    @SerializedName("max_score") val maxScore: Int = 100,
    @SerializedName("max_attempts") val maxAttempts: Int? = null,
    @SerializedName("time_limit_minutes") val timeLimitMinutes: Int? = null,
    @SerializedName("due_date") val dueDate: String? = null,
    @SerializedName("submission_status") val submissionStatus: String? = null,
    @SerializedName("best_score") val bestScore: Int? = null,
    @SerializedName("submission_count") val submissionCount: Int? = null,
    @SerializedName("course_name") val courseName: String? = null,
    @SerializedName("lesson_title") val lessonTitle: String? = null
)

// Languages Response
data class LanguagesResponse(
    val success: Boolean,
    val data: List<ProgrammingLanguage>?
)

data class ProgrammingLanguage(
    val value: String,
    val label: String,
    val versions: List<String> = emptyList(),
    val aliases: List<String> = emptyList()
)

// Submissions History Response
data class SubmissionsHistoryResponse(
    val success: Boolean,
    val data: List<Submission>?
)

data class Submission(
    @SerializedName("submission_id") val submissionId: String,
    @SerializedName("user_id") val userId: String? = null,
    @SerializedName("exercise_id") val exerciseId: String? = null,
    @SerializedName("source_code") val sourceCode: String? = null,
    @SerializedName("programming_language") val programmingLanguage: String? = null,
    @SerializedName("submission_date") val submissionDate: String? = null,
    @SerializedName("attempt_number") val attemptNumber: Int = 0,
    @SerializedName("score") val score: Double? = null,
    @SerializedName("status") val status: String? = null,
    @SerializedName("execution_time_ms") val executionTimeMs: Double? = null,
    @SerializedName("memory_usage_mb") val memoryUsageMb: Double? = null,
    @SerializedName("passed_test_cases") val passedTestCases: Int = 0,
    @SerializedName("total_test_cases") val totalTestCases: Int = 0,
    @SerializedName("is_completed") val isCompleted: Boolean = false,
    @SerializedName("error_message") val errorMessage: String? = null,
    @SerializedName("execution_result") val executionResult: List<TestCaseResult>? = null
)

data class TestCaseResult(
    @SerializedName("testCaseId") val testCaseId: String? = null,
    @SerializedName("input") val input: String? = null,
    @SerializedName("expectedOutput") val expectedOutput: String? = null,
    @SerializedName("actualOutput") val actualOutput: String? = null,
    @SerializedName("isPassed") val isPassed: Boolean = false,
    @SerializedName("executionTimeMs") val executionTimeMs: Double? = null,
    @SerializedName("memoryUsageMb") val memoryUsageMb: Double? = null,
    @SerializedName("errorMessage") val errorMessage: String? = null,
    @SerializedName("points") val points: Double? = null
)

// Submit Request/Response
data class SubmitCodeRequest(
    @SerializedName("source_code") val sourceCode: String,
    @SerializedName("programming_language") val programmingLanguage: String
)

data class SubmitCodeResponse(
    val success: Boolean,
    val data: Submission?
)
