package site.smartlearnvn.client.data.repository

import android.util.Log
import site.smartlearnvn.client.data.api.ProfileApi
import site.smartlearnvn.client.data.model.ChangePasswordRequest
import site.smartlearnvn.client.data.model.UpdateProfileRequest
import site.smartlearnvn.client.data.model.UserProfile
import site.smartlearnvn.client.data.model.UserStatistics
import site.smartlearnvn.client.domain.repository.ProfileRepository
import javax.inject.Inject

class ProfileRepositoryImpl @Inject constructor(
    private val profileApi: ProfileApi
) : ProfileRepository {

    private val baseImageUrl = "https://smartlearnvn.site"
    
    private fun processAvatarUrl(profile: UserProfile?): UserProfile? {
        if (profile == null) return null
        val avatarUrl = profile.avatarUrl
        return if (!avatarUrl.isNullOrEmpty() && !avatarUrl.startsWith("http")) {
            profile.copy(avatarUrl = "$baseImageUrl$avatarUrl")
        } else {
            profile
        }
    }

    override suspend fun getProfile(): Result<UserProfile> {
        return try {
            Log.d("ProfileRepo", "Fetching profile...")
            val response = profileApi.getProfile()
            Log.d("ProfileRepo", "Profile response code: ${response.code()}")
            
            if (response.isSuccessful && response.body()?.success == true) {
                val data = response.body()?.data
                Log.d("ProfileRepo", "Profile data: $data")
                if (data != null) {
                    Result.success(processAvatarUrl(data)!!)
                } else {
                    Result.failure(Exception("No profile data"))
                }
            } else {
                val errorBody = response.errorBody()?.string()
                Log.e("ProfileRepo", "Profile error: code=${response.code()}, error=$errorBody")
                Result.failure(Exception(response.message()))
            }
        } catch (e: Exception) {
            Log.e("ProfileRepo", "Profile exception", e)
            Result.failure(e)
        }
    }

    override suspend fun getStatistics(): Result<UserStatistics> {
        return try {
            Log.d("ProfileRepo", "Fetching statistics...")
            val response = profileApi.getStatistics()
            Log.d("ProfileRepo", "Statistics response code: ${response.code()}")
            
            if (response.isSuccessful && response.body()?.success == true) {
                val data = response.body()?.data
                Log.d("ProfileRepo", "Statistics data: enrolled=${data?.enrolledCourses}, completed=${data?.completedCourses}, lessons=${data?.completedLessons}/${data?.totalLessonsInEnrolled}, exercises=${data?.passedExercises}/${data?.totalExercisesAttempted}")
                if (data != null) {
                    Result.success(data)
                } else {
                    // Return default stats if no data
                    Log.d("ProfileRepo", "No stats data, returning default")
                    Result.success(UserStatistics())
                }
            } else {
                val errorBody = response.errorBody()?.string()
                Log.e("ProfileRepo", "Statistics error: code=${response.code()}, error=$errorBody")
                Result.failure(Exception(response.message()))
            }
        } catch (e: Exception) {
            Log.e("ProfileRepo", "Statistics exception", e)
            Result.failure(e)
        }
    }

    override suspend fun updateProfile(request: UpdateProfileRequest): Result<UserProfile> {
        return try {
            Log.d("ProfileRepo", "Updating profile: $request")
            val response = profileApi.updateProfile(request)
            Log.d("ProfileRepo", "Update profile response code: ${response.code()}")
            
            if (response.isSuccessful && response.body()?.success == true) {
                val data = response.body()?.data
                Log.d("ProfileRepo", "Update profile success: $data")
                if (data != null) {
                    Result.success(processAvatarUrl(data)!!)
                } else {
                    Result.failure(Exception("Cập nhật thất bại"))
                }
            } else {
                val errorBody = response.errorBody()?.string()
                Log.e("ProfileRepo", "Update profile error: code=${response.code()}, error=$errorBody")
                Result.failure(Exception("Cập nhật thất bại"))
            }
        } catch (e: Exception) {
            Log.e("ProfileRepo", "Update profile exception", e)
            Result.failure(e)
        }
    }

    override suspend fun changePassword(currentPassword: String, newPassword: String): Result<String> {
        return try {
            Log.d("ProfileRepo", "Changing password...")
            val request = ChangePasswordRequest(currentPassword, newPassword)
            val response = profileApi.changePassword(request)
            Log.d("ProfileRepo", "Change password response code: ${response.code()}")
            
            if (response.isSuccessful && response.body()?.success == true) {
                Log.d("ProfileRepo", "Change password success")
                Result.success(response.body()?.message ?: "Đổi mật khẩu thành công")
            } else {
                val errorMessage = response.body()?.error?.message 
                    ?: response.body()?.message 
                    ?: "Đổi mật khẩu thất bại"
                Log.e("ProfileRepo", "Change password error: $errorMessage")
                Result.failure(Exception(errorMessage))
            }
        } catch (e: Exception) {
            Log.e("ProfileRepo", "Change password exception", e)
            Result.failure(e)
        }
    }

    override suspend fun uploadAvatar(image: okhttp3.MultipartBody.Part): Result<site.smartlearnvn.client.data.model.UploadImageData> {
        return try {
            Log.d("ProfileRepo", "Uploading avatar...")
            val response = profileApi.uploadImage(image)
            Log.d("ProfileRepo", "Upload avatar response code: ${response.code()}")
            
            if (response.isSuccessful && response.body()?.status == "success") {
                val data = response.body()?.data
                if (data != null) {
                    val processedData = if (!data.path.startsWith("http")) {
                        data.copy(path = "$baseImageUrl${data.path}")
                    } else {
                        data
                    }
                    Result.success(processedData)
                } else {
                    Result.failure(Exception("Upload success but no data returned"))
                }
            } else {
                val errorBody = response.errorBody()?.string()
                Log.e("ProfileRepo", "Upload avatar error: code=${response.code()}, error=$errorBody")
                Result.failure(Exception(response.message()))
            }
        } catch (e: Exception) {
            Log.e("ProfileRepo", "Upload avatar exception", e)
            Result.failure(e)
        }
    }

    override suspend fun updateAvatar1Step(image: okhttp3.MultipartBody.Part): Result<UserProfile> {
        return try {
            Log.d("ProfileRepo", "Updating avatar (1-step)...")
            val response = profileApi.updateAvatar1Step(image)
            Log.d("ProfileRepo", "Update avatar 1-step response code: ${response.code()}")
            
            if (response.isSuccessful && response.body()?.success == true) {
                val data = response.body()?.data
                if (data != null) {
                    Result.success(processAvatarUrl(data)!!)
                } else {
                    Result.failure(Exception("Update success but no data returned"))
                }
            } else {
                val errorBody = response.errorBody()?.string()
                Log.e("ProfileRepo", "Update avatar 1-step error: code=${response.code()}, error=$errorBody")
                Result.failure(Exception(response.message()))
            }
        } catch (e: Exception) {
            Log.e("ProfileRepo", "Update avatar 1-step exception", e)
            Result.failure(e)
        }
    }
}
