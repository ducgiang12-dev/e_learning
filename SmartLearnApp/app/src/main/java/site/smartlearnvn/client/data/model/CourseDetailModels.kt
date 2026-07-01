package site.smartlearnvn.client.data.model

import com.google.gson.annotations.SerializedName

data class CourseDetailDto(
    @SerializedName("course_id") val courseId: String,
    @SerializedName("course_name") val courseName: String,
    @SerializedName("description") val description: String?,
    @SerializedName("programming_language") val programmingLanguage: String?,
    @SerializedName("difficulty_level") val difficultyLevel: String,
    @SerializedName("thumbnail_url") val thumbnailUrl: String?,
    @SerializedName("isEnrolled") val isEnrolled: Boolean = false,
    @SerializedName("lessons") val lessons: List<LessonDto>? = emptyList()
)

data class LessonDto(
    @SerializedName("lesson_id") val lessonId: String,
    @SerializedName("title") val title: String,
    @SerializedName("is_preview") val isPreview: Boolean,
    @SerializedName("video_duration") val videoDuration: Int,
    @SerializedName("order_index") val orderIndex: Int,
    @SerializedName(value = "is_watched", alternate = ["is_completed", "completed"]) val isWatched: Boolean = false
)
