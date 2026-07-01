package site.smartlearnvn.client.domain.model

data class LessonDetail(
    val lessonId: String,
    val title: String,
    val content: String,
    val videoUrl: String?,
    val videoProvider: String,
    val isWatched: Boolean
)
