package site.smartlearnvn.client.presentation.exercise

import androidx.compose.runtime.State
import androidx.compose.runtime.mutableStateOf
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.async
import kotlinx.coroutines.launch
import site.smartlearnvn.client.data.model.ExerciseDetail
import site.smartlearnvn.client.data.model.ProgrammingLanguage
import site.smartlearnvn.client.data.model.Submission
import site.smartlearnvn.client.domain.repository.CourseRepository
import site.smartlearnvn.client.domain.repository.AiRepository
import site.smartlearnvn.client.data.model.CodeReviewRequest
import site.smartlearnvn.client.data.model.CodeReviewData
import site.smartlearnvn.client.data.model.TestCaseResult
import javax.inject.Inject

@HiltViewModel
class CodeEditorViewModel @Inject constructor(
    private val courseRepository: CourseRepository,
    private val aiRepository: AiRepository,
    savedStateHandle: SavedStateHandle
) : ViewModel() {

    private val exerciseId: String = checkNotNull(savedStateHandle["exerciseId"])

    private val _state = mutableStateOf(CodeEditorState())
    val state: State<CodeEditorState> = _state

    init {
        loadData()
    }

    private fun loadData() {
        viewModelScope.launch {
            _state.value = _state.value.copy(isLoading = true)
            
            // Fetch exercise, languages, and submissions in parallel
            val exerciseDeferred = async { courseRepository.getExerciseDetail(exerciseId) }
            val languagesDeferred = async { courseRepository.getLanguages() }
            val submissionsDeferred = async { courseRepository.getSubmissions(exerciseId) }
            
            val exerciseResult = exerciseDeferred.await()
            val languagesResult = languagesDeferred.await()
            val submissionsResult = submissionsDeferred.await()
            
            val exercise = exerciseResult.getOrNull()
            val languages = languagesResult.getOrNull() ?: getDefaultLanguages()
            val submissions = submissionsResult.getOrNull() ?: emptyList()
            
            if (exercise != null) {
                _state.value = _state.value.copy(
                    isLoading = false,
                    exercise = exercise,
                    languages = languages,
                    submissions = submissions,
                    code = exercise.sampleCode ?: "",
                    selectedLanguage = languages.firstOrNull() ?: ProgrammingLanguage("python", "Python", listOf("3.10"))
                )
            } else {
                _state.value = _state.value.copy(
                    isLoading = false,
                    error = exerciseResult.exceptionOrNull()?.message ?: "Failed to load exercise"
                )
            }
        }
    }

    private fun getDefaultLanguages(): List<ProgrammingLanguage> {
        return listOf(
            ProgrammingLanguage("python", "Python", listOf("3.10")),
            ProgrammingLanguage("javascript", "JavaScript", listOf("18")),
            ProgrammingLanguage("java", "Java", listOf("17")),
            ProgrammingLanguage("cpp", "C++", listOf("14")),
            ProgrammingLanguage("c", "C", listOf("11"))
        )
    }

    fun onCodeChange(newCode: String) {
        _state.value = _state.value.copy(code = newCode)
    }

    fun onLanguageChange(language: ProgrammingLanguage) {
        _state.value = _state.value.copy(selectedLanguage = language)
    }

    fun onTabChange(tabIndex: Int) {
        _state.value = _state.value.copy(selectedTab = tabIndex)
    }

    fun resetCode() {
        _state.value = _state.value.copy(
            code = _state.value.exercise?.sampleCode ?: ""
        )
    }

    fun submitCode() {
        val exercise = state.value.exercise ?: return
        val code = state.value.code
        val language = state.value.selectedLanguage?.value ?: "python"

        if (code.isBlank()) {
            _state.value = _state.value.copy(error = "Vui lòng nhập code")
            return
        }

        viewModelScope.launch {
            _state.value = _state.value.copy(isSubmitting = true, submitResult = null, error = null)
            
            val result = courseRepository.submitExerciseCode(exerciseId, code, language)
            
            if (result.isSuccess) {
                val submission = result.getOrNull()
                _state.value = _state.value.copy(
                    isSubmitting = false,
                    submitResult = submission,
                    submissions = listOfNotNull(submission) + _state.value.submissions
                )
            } else {
                _state.value = _state.value.copy(
                    isSubmitting = false,
                    error = result.exceptionOrNull()?.message ?: "Failed to submit"
                )
            }
        }
    }

    fun refreshSubmissions() {
        viewModelScope.launch {
            val result = courseRepository.getSubmissions(exerciseId)
            if (result.isSuccess) {
                _state.value = _state.value.copy(
                    submissions = result.getOrNull() ?: emptyList()
                )
            }
        }
    }

    fun requestAIReview() {
        val exercise = state.value.exercise ?: return
        val currentSubmission = state.value.submitResult ?: return
        val code = state.value.code
        val language = state.value.selectedLanguage?.value ?: "python"

        viewModelScope.launch {
            _state.value = _state.value.copy(isReviewing = true, reviewResult = null, reviewError = null, showReviewSheet = true)

            val request = CodeReviewRequest(
                code = code,
                language = language,
                exerciseId = exercise.exerciseId,
                submissionStatus = currentSubmission.status ?: "pending",
                errorMessage = currentSubmission.errorMessage,
                testCaseResults = currentSubmission.executionResult
            )

            val result = aiRepository.reviewCode(request)
            result.onSuccess { data ->
                _state.value = _state.value.copy(
                    isReviewing = false,
                    reviewResult = data
                )
            }.onFailure { error ->
                _state.value = _state.value.copy(
                    isReviewing = false,
                    reviewError = error.message ?: "Failed to get AI review"
                )
            }
        }
    }

    fun closeReviewSheet() {
        _state.value = _state.value.copy(showReviewSheet = false)
    }

    // Helper functions
    fun getDifficultyText(difficulty: Int?): Pair<String, Long> {
        return when (difficulty) {
            1 -> "Rất Dễ" to 0xFF4CAF50
            2 -> "Dễ" to 0xFF8BC34A
            3 -> "Trung Bình" to 0xFFFF9800
            4 -> "Khó" to 0xFFFF5722
            5 -> "Rất Khó" to 0xFFF44336
            else -> "Trung Bình" to 0xFFFF9800
        }
    }

    fun getStatusText(status: String?): Pair<String, Long> {
        return when (status?.lowercase()) {
            "passed" -> "✓ Đã Pass" to 0xFF4CAF50
            "failed" -> "✗ Chưa Pass" to 0xFFF44336
            else -> "○ Chưa làm" to 0xFF9E9E9E
        }
    }
}

data class CodeEditorState(
    val exercise: ExerciseDetail? = null,
    val languages: List<ProgrammingLanguage> = emptyList(),
    val submissions: List<Submission> = emptyList(),
    val selectedLanguage: ProgrammingLanguage? = null,
    val code: String = "",
    val isLoading: Boolean = false,
    val isSubmitting: Boolean = false,
    val error: String? = null,
    val submitResult: Submission? = null,
    val selectedTab: Int = 0, // 0 = Đề Bài, 1 = Code Editor
    // AI Review states
    val isReviewing: Boolean = false,
    val reviewResult: CodeReviewData? = null,
    val reviewError: String? = null,
    val showReviewSheet: Boolean = false
)
