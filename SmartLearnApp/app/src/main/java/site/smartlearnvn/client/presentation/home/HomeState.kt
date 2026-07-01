package site.smartlearnvn.client.presentation.home

import site.smartlearnvn.client.domain.model.Course

data class HomeState(
    val courses: List<Course> = emptyList(),
    val isLoading: Boolean = false,
    val error: String? = null,
    val userName: String = "Student"
)
