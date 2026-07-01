package site.smartlearnvn.client.domain.model

data class CourseDetail(
    val courseId: String,
    val title: String,
    val description: String,
    val difficulty: String,
    val thumbnailUrl: String?,
    val isEnrolled: Boolean,
    val lessons: List<Lesson>
)

data class Lesson(
    val lessonId: String,
    val title: String,
    val isPreview: Boolean,
    val durationSeconds: Int,
    val orderIndex: Int
)
