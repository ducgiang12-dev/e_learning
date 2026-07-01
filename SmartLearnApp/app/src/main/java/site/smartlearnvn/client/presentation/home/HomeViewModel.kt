package site.smartlearnvn.client.presentation.home

import androidx.compose.runtime.State
import androidx.compose.runtime.mutableStateOf
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.launch
import site.smartlearnvn.client.domain.model.Course
import site.smartlearnvn.client.domain.repository.AuthRepository
import site.smartlearnvn.client.domain.repository.CourseRepository
import javax.inject.Inject

@HiltViewModel
class HomeViewModel @Inject constructor(
    private val courseRepository: CourseRepository,
    private val authRepository: AuthRepository
) : ViewModel() {

    private val _state = mutableStateOf(HomeState())
    val state: State<HomeState> = _state

    init {
        getCourses()
        getCurrentUser()
    }

    fun getCourses() {
        viewModelScope.launch {
            _state.value = _state.value.copy(isLoading = true)
            val result = courseRepository.getCourses(1, 20)
            if (result.isSuccess) {
                _state.value = _state.value.copy(
                    isLoading = false,
                    courses = result.getOrNull() ?: emptyList()
                )
            } else {
                _state.value = _state.value.copy(
                    isLoading = false,
                    error = result.exceptionOrNull()?.message
                )
            }
        }
    }

    private fun getCurrentUser() {
        viewModelScope.launch {
            val result = authRepository.getCurrentUser()
            if (result.isSuccess) {
                _state.value = _state.value.copy(userName = result.getOrNull()?.fullName ?: "Student")
            }
        }
    }
}
