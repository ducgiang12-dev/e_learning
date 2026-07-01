package site.smartlearnvn.client.presentation.learning

import androidx.compose.runtime.State
import androidx.compose.runtime.mutableStateOf
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.launch
import site.smartlearnvn.client.domain.model.LessonDetail
import site.smartlearnvn.client.domain.repository.CourseRepository
import javax.inject.Inject

@HiltViewModel
class LearningViewModel @Inject constructor(
    private val courseRepository: CourseRepository,
    savedStateHandle: SavedStateHandle
) : ViewModel() {

    val courseId: String = checkNotNull(savedStateHandle["courseId"])
    private val lessonId: String = checkNotNull(savedStateHandle["lessonId"])

    private val _state = mutableStateOf(LearningState())
    val state: State<LearningState> = _state

    private var lastSavedProgress = 0
    private var hasShownCompletion = false

    init {
        getLessonDetail()
    }

    private fun getLessonDetail() {
        viewModelScope.launch {
            _state.value = _state.value.copy(isLoading = true)
            val result = courseRepository.getLessonDetail(courseId, lessonId)
            if (result.isSuccess) {
                val lessonDetails = result.getOrNull()
                val isAlreadyCompleted = lessonDetails?.isWatched == true
                _state.value = _state.value.copy(
                    isLoading = false,
                    lesson = lessonDetails,
                    isCompleted = isAlreadyCompleted,
                    progress = if (isAlreadyCompleted) 1f else 0f
                )
                if (isAlreadyCompleted) {
                    hasShownCompletion = true
                    lastSavedProgress = 100
                }
            } else {
                _state.value = _state.value.copy(
                    isLoading = false,
                    error = result.exceptionOrNull()?.message
                )
            }
        }
    }
    
    fun updatePlaybackStatus(currentTimeSec: Float, totalDurationSec: Float) {
        if (totalDurationSec <= 0) return
        val currentProgress = (currentTimeSec / totalDurationSec) // 0.0 to 1.0
        val progressPercent = (currentProgress * 100).toInt()

        // Check if just reached completion
        val wasCompleted = _state.value.isCompleted
        val isNowCompleted = wasCompleted || progressPercent >= 90
        
        // Update local state for UI
        _state.value = _state.value.copy(
            progress = currentProgress,
            isCompleted = isNowCompleted,
            showCompletionAnimation = isNowCompleted && !wasCompleted && !hasShownCompletion
        )
        
        // Mark completion shown
        if (isNowCompleted && !hasShownCompletion) {
            hasShownCompletion = true
        }
        
        // Debounced sync to server (every 10% or at 90%)
        if (kotlin.math.abs(progressPercent - lastSavedProgress) >= 10 || 
            (progressPercent >= 90 && lastSavedProgress < 90)) {
            syncProgressToServer(progressPercent)
            lastSavedProgress = progressPercent
        }
    }
    
    private fun syncProgressToServer(progress: Int) {
        viewModelScope.launch {
            try {
                android.util.Log.d("LearningVM", "Syncing progress: $progress%")
                courseRepository.updateLessonProgress(courseId, lessonId, progress)
            } catch (e: Exception) {
                android.util.Log.e("LearningVM", "Failed to sync progress", e)
            }
        }
    }
    
    fun dismissCompletionAnimation() {
        _state.value = _state.value.copy(showCompletionAnimation = false)
    }
}

data class LearningState(
    val lesson: LessonDetail? = null,
    val isLoading: Boolean = false,
    val error: String? = null,
    val progress: Float = 0f,
    val isCompleted: Boolean = false,
    val showCompletionAnimation: Boolean = false
)

