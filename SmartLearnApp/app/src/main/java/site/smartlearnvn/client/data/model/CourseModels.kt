package site.smartlearnvn.client.data.model

import com.google.gson.annotations.SerializedName

data class CourseDto(
    @SerializedName("course_id") val courseId: String,
    @SerializedName("course_name") val courseName: String,
    @SerializedName("description") val description: String?,
    @SerializedName("programming_language") val programmingLanguage: String?,
    @SerializedName("difficulty_level") val difficultyLevel: String, // basic, intermediate, advanced
    @SerializedName("thumbnail_url") val thumbnailUrl: String?,
    @SerializedName("duration") val duration: Int?, // in seconds or minutes depending on API, usually seconds or minutes. API doc says "duration: INTEGER (Nullable)"
    @SerializedName("isEnrolled") val isEnrolled: Boolean? = false
)

data class PaginationDto(
    @SerializedName("page") val page: Int,
    @SerializedName("limit") val limit: Int,
    @SerializedName("total") val total: Int,
    @SerializedName("totalPages") val totalPages: Int
)

data class CourseListResponse(
    @SerializedName("data") val data: List<CourseDto>,
    @SerializedName("pagination") val pagination: PaginationDto
)
