package site.smartlearnvn.client.data.model

import com.google.gson.annotations.SerializedName

// Profile API Response
data class ProfileResponse(
    val success: Boolean,
    val data: UserProfile?
)

data class UserProfile(
    @SerializedName("user_id") val userId: String,
    val username: String,
    val email: String,
    @SerializedName("full_name") val fullName: String?,
    @SerializedName("avatar_url") val avatarUrl: String?,
    @SerializedName("programming_level") val programmingLevel: String?,
    @SerializedName("favorite_language") val favoriteLanguage: String?,
    val bio: String?,
    @SerializedName("created_at") val createdAt: String?
)

// Statistics API Response
data class StatisticsResponse(
    val success: Boolean,
    val data: UserStatistics?
)

data class UserStatistics(
    @SerializedName("enrolled_courses") val enrolledCourses: Int = 0,
    @SerializedName("completed_courses") val completedCourses: Int = 0,
    @SerializedName("completed_lessons") val completedLessons: Int = 0,
    @SerializedName("total_lessons_in_enrolled") val totalLessonsInEnrolled: Int = 0,
    @SerializedName("total_exercises_attempted") val totalExercisesAttempted: Int = 0,
    @SerializedName("passed_exercises") val passedExercises: Int = 0,
    @SerializedName("average_score") val averageScore: Double = 0.0,
    @SerializedName("total_learning_time_minutes") val totalLearningTimeMinutes: Int = 0
)

// Update Profile Request
data class UpdateProfileRequest(
    @SerializedName("full_name") val fullName: String? = null,
    @SerializedName("phone_number") val phoneNumber: String? = null,
    @SerializedName("programming_level") val programmingLevel: String? = null,
    @SerializedName("favorite_language") val favoriteLanguage: String? = null,
    val bio: String? = null,
    @SerializedName("avatar_url") val avatarUrl: String? = null
)

// Change Password Request/Response
data class ChangePasswordRequest(
    @SerializedName("current_password") val currentPassword: String,
    @SerializedName("new_password") val newPassword: String
)

data class ChangePasswordResponse(
    val success: Boolean,
    val message: String?,
    val error: ErrorDetail?  // Uses ErrorDetail from AuthModels
)

// Upload Image Response
data class UploadImageResponse(
    val status: String,
    val data: UploadImageData?
)

data class UploadImageData(
    val filename: String,
    val path: String,
    val size: Long
)
