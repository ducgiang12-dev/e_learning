package site.smartlearnvn.client.domain.repository

import site.smartlearnvn.client.data.model.UpdateProfileRequest
import site.smartlearnvn.client.data.model.UserProfile
import site.smartlearnvn.client.data.model.UserStatistics

interface ProfileRepository {
    suspend fun getProfile(): Result<UserProfile>
    suspend fun getStatistics(): Result<UserStatistics>
    suspend fun updateProfile(request: UpdateProfileRequest): Result<UserProfile>
    suspend fun changePassword(currentPassword: String, newPassword: String): Result<String>
    suspend fun uploadAvatar(image: okhttp3.MultipartBody.Part): Result<site.smartlearnvn.client.data.model.UploadImageData>
    suspend fun updateAvatar1Step(image: okhttp3.MultipartBody.Part): Result<UserProfile>
}

