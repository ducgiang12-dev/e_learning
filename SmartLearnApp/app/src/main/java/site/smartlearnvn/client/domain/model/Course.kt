package site.smartlearnvn.client.domain.model

data class Course(
    val courseId: String,
    val title: String,
    val description: String,
    val difficulty: String,
    val thumbnailUrl: String?,
    val isEnrolled: Boolean
)
