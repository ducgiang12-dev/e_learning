package site.smartlearnvn.client.presentation.exercise

import androidx.compose.runtime.State
import androidx.compose.runtime.mutableStateOf
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.launch
import site.smartlearnvn.client.data.model.ExerciseDto
import site.smartlearnvn.client.domain.repository.CourseRepository
import javax.inject.Inject

data class LessonExercisesState(
    val exercises: List<ExerciseDto> = emptyList(),
    val isLoading: Boolean = false,
    val error: String? = null
)

@HiltViewModel
class LessonExercisesViewModel @Inject constructor(
    private val courseRepository: CourseRepository,
    savedStateHandle: SavedStateHandle
) : ViewModel() {

    val lessonId: String = checkNotNull(savedStateHandle["lessonId"])

    private val _state = mutableStateOf(LessonExercisesState())
    val state: State<LessonExercisesState> = _state

    init {
        loadExercises()
    }

    fun loadExercises() {
        _state.value = _state.value.copy(isLoading = true, error = null)
        viewModelScope.launch {
            val result = courseRepository.getExercises(lessonId)
            result.onSuccess { exercises ->
                _state.value = _state.value.copy(
                    exercises = exercises,
                    isLoading = false
                )
            }.onFailure { e ->
                _state.value = _state.value.copy(
                    isLoading = false,
                    error = e.message
                )
            }
        }
    }
}
