package site.smartlearnvn.client.data.model

import com.google.gson.annotations.SerializedName

// Response mới: data là Map<lessonId, progressItem>
data class AllLessonsProgressResponse(
    val success: Boolean,
    val data: Map<String, LessonProgressItem>?
)

data class LessonProgressItem(
    @SerializedName("is_completed") val isCompleted: Boolean,
    @SerializedName("watch_progress") val watchProgress: Int
)
