package site.smartlearnvn.client.data.model

import com.google.gson.annotations.SerializedName

data class LessonDetailDto(
    @SerializedName("lesson_id") val lessonId: String,
    @SerializedName("title") val title: String,
    @SerializedName("content") val content: String?,
    @SerializedName("video_url") val videoUrl: String?,
    @SerializedName("video_provider") val videoProvider: String?, // youtube, local
    @SerializedName(value = "is_watched", alternate = ["is_completed", "completed", "is_done"]) val isWatched: Boolean = false
)
