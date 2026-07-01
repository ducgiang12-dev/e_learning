package site.smartlearnvn.client.presentation.exercise

import androidx.compose.runtime.State
import androidx.compose.runtime.mutableStateOf
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.launch
import site.smartlearnvn.client.data.model.ExerciseDto
import site.smartlearnvn.client.domain.repository.CourseRepository
import javax.inject.Inject

data class ExerciseListState(
    val exercises: List<ExerciseDto> = emptyList(),
    val courses: List<site.smartlearnvn.client.domain.model.Course> = emptyList(),
    val isLoading: Boolean = false,
    val error: String? = null,
    val selectedCourse: String? = null,
    val selectedDifficulty: String? = null,
    val selectedStatus: String? = null
)

@HiltViewModel
class ExerciseListViewModel @Inject constructor(
    private val courseRepository: CourseRepository
) : ViewModel() {

    private val _state = mutableStateOf(ExerciseListState())
    val state: State<ExerciseListState> = _state

    init {
        loadCourses()
        loadExercises()
    }

    private fun loadCourses() {
        viewModelScope.launch {
            // Fetch enrolled courses roughly (or all courses and filter, simpler for now)
            val result = courseRepository.getCourses(1, 100) 
            result.onSuccess { courses ->
                 // Ideally filtering by isEnrolled if backend supports it or filtering locally
                 // For now, let's assume all courses are relevant context or filter locally
                 _state.value = _state.value.copy(courses = courses.filter { it.isEnrolled })
            }
        }
    }

    fun loadExercises() {
        _state.value = _state.value.copy(isLoading = true, error = null)
        viewModelScope.launch {
            val result = courseRepository.getAllExercises(
                courseId = _state.value.selectedCourse,
                difficulty = _state.value.selectedDifficulty,
                status = _state.value.selectedStatus
            )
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

    fun onCourseFilterChanged(courseId: String?) {
        _state.value = _state.value.copy(selectedCourse = courseId)
        loadExercises()
    }

    fun onDifficultyFilterChanged(difficulty: String?) {
        _state.value = _state.value.copy(selectedDifficulty = difficulty)
        loadExercises()
    }

    fun onStatusFilterChanged(status: String?) {
        _state.value = _state.value.copy(selectedStatus = status)
        loadExercises()
    }
}
