package site.smartlearnvn.client.presentation.profile

import androidx.compose.runtime.State
import androidx.compose.runtime.mutableStateOf
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.launch
import site.smartlearnvn.client.data.model.SubmissionHistoryItem
import site.smartlearnvn.client.domain.repository.CourseRepository
import site.smartlearnvn.client.domain.repository.AiRepository
import site.smartlearnvn.client.data.model.CodeReviewRequest
import site.smartlearnvn.client.data.model.CodeReviewData
import javax.inject.Inject

@HiltViewModel
class SubmissionHistoryViewModel @Inject constructor(
    private val courseRepository: CourseRepository,
    private val aiRepository: AiRepository
) : ViewModel() {

    private val _state = mutableStateOf(SubmissionHistoryState())
    val state: State<SubmissionHistoryState> = _state

    init {
        loadHistory()
    }

    fun loadHistory() {
        viewModelScope.launch {
            _state.value = _state.value.copy(isLoading = true, error = null)
            val result = courseRepository.getSubmissionHistory()
            result.onSuccess { items ->
                _state.value = _state.value.copy(
                    items = items,
                    isLoading = false
                )
            }.onFailure { error ->
                _state.value = _state.value.copy(
                    isLoading = false,
                    error = error.message ?: "Failed to load submission history"
                )
            }
        }
    }

    fun requestAIReview(item: SubmissionHistoryItem) {
        viewModelScope.launch {
            _state.value = _state.value.copy(
                isReviewing = true, 
                reviewResult = null, 
                reviewError = null, 
                showReviewSheet = true
            )

            // Fetch exercise detail to get the problem_description
            val exerciseResult = courseRepository.getExerciseDetail(item.exerciseId)
            val description = exerciseResult.getOrNull()?.problemDescription ?: "No description provided."

            val request = CodeReviewRequest(
                code = item.sourceCode,
                language = item.programmingLanguage,
                exerciseId = item.exerciseId,
                submissionStatus = item.status,
                errorMessage = item.errorMessage,
                testCaseResults = null // not available in history item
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
}

data class SubmissionHistoryState(
    val items: List<SubmissionHistoryItem> = emptyList(),
    val isLoading: Boolean = false,
    val error: String? = null,
    // AI Review states
    val isReviewing: Boolean = false,
    val reviewResult: CodeReviewData? = null,
    val reviewError: String? = null,
    val showReviewSheet: Boolean = false
)
