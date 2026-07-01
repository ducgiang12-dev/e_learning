package site.smartlearnvn.client.presentation.course_detail

import androidx.compose.runtime.State
import androidx.compose.runtime.mutableStateOf
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.launch
import site.smartlearnvn.client.domain.model.CourseDetail
import site.smartlearnvn.client.domain.repository.CourseRepository
import javax.inject.Inject

@HiltViewModel
class CourseDetailViewModel @Inject constructor(
    private val courseRepository: CourseRepository,
    savedStateHandle: SavedStateHandle
) : ViewModel() {

    private val courseId: String = checkNotNull(savedStateHandle["courseId"])

    private val _state = mutableStateOf(CourseDetailState())
    val state: State<CourseDetailState> = _state

    init {
        getCourseDetail()
    }

    fun getCourseDetail() {
        viewModelScope.launch {
            _state.value = _state.value.copy(isLoading = true)
            
            // Fetch course detail and lesson progress in parallel
            val courseResult = courseRepository.getCourseDetail(courseId)
            val progressResult = courseRepository.getLessonsProgress(courseId)
            
            // Debug logging
            android.util.Log.d("CourseDetailVM", "Progress API result: isSuccess=${progressResult.isSuccess}")
            if (progressResult.isSuccess) {
                val progressMap = progressResult.getOrNull()
                android.util.Log.d("CourseDetailVM", "Progress map size: ${progressMap?.size ?: 0}")
                progressMap?.forEach { (lessonId, item) ->
                    android.util.Log.d("CourseDetailVM", "Lesson $lessonId: isCompleted=${item.isCompleted}, progress=${item.watchProgress}")
                }
            } else {
                android.util.Log.e("CourseDetailVM", "Progress API error: ${progressResult.exceptionOrNull()?.message}")
            }
            
            if (courseResult.isSuccess) {
                val completedMap = mutableMapOf<String, Boolean>()
                if (progressResult.isSuccess) {
                    // API trả về Map<lessonId, LessonProgressItem>
                    progressResult.getOrNull()?.forEach { (lessonId, progressItem) ->
                        completedMap[lessonId] = progressItem.isCompleted
                    }
                }
                
                // Debug logging for lessons
                val lessons = courseResult.getOrNull()?.lessons
                android.util.Log.d("CourseDetailVM", "Lessons in course: ${lessons?.size ?: 0}")
                lessons?.forEach { l ->
                    android.util.Log.d("CourseDetailVM", "Lesson ID: ${l.lessonId}, completed?: ${completedMap[l.lessonId]}")
                }
                
                _state.value = _state.value.copy(
                    isLoading = false,
                    course = courseResult.getOrNull(),
                    completedLessons = completedMap
                )
            } else {
                _state.value = _state.value.copy(
                    isLoading = false,
                    error = courseResult.exceptionOrNull()?.message
                )
            }
        }
    }

    fun enrollCourse() {
        viewModelScope.launch {
            _state.value = _state.value.copy(isEnrolling = true)
            val result = courseRepository.enrollCourse(courseId)
            if (result.isSuccess) {
                 // Refresh detail to get updated status and logic
                 getCourseDetail()
                 _state.value = _state.value.copy(isEnrolling = false)
            } else {
                _state.value = _state.value.copy(
                    isEnrolling = false,
                    error = result.exceptionOrNull()?.message
                )
            }
        }
    }
}

data class CourseDetailState(
    val course: CourseDetail? = null,
    val isLoading: Boolean = false,
    val isEnrolling: Boolean = false,
    val error: String? = null,
    val completedLessons: Map<String, Boolean> = emptyMap()
)
