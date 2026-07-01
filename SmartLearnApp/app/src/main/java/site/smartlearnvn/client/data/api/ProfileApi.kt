package site.smartlearnvn.client.data.api

import retrofit2.Response
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.PUT
import site.smartlearnvn.client.data.model.ChangePasswordRequest
import site.smartlearnvn.client.data.model.ChangePasswordResponse
import site.smartlearnvn.client.data.model.ProfileResponse
import site.smartlearnvn.client.data.model.StatisticsResponse
import site.smartlearnvn.client.data.model.UpdateProfileRequest

interface ProfileApi {
    @GET("users/me")
    suspend fun getProfile(): Response<ProfileResponse>

    @GET("users/me/statistics")
    suspend fun getStatistics(): Response<StatisticsResponse>

    @PUT("users/me")
    suspend fun updateProfile(@Body request: UpdateProfileRequest): Response<ProfileResponse>

    @PUT("users/me/password")
    suspend fun changePassword(@Body request: ChangePasswordRequest): Response<ChangePasswordResponse>

    @retrofit2.http.POST("upload/image")
    @retrofit2.http.Multipart
    suspend fun uploadImage(@retrofit2.http.Part image: okhttp3.MultipartBody.Part): Response<site.smartlearnvn.client.data.model.UploadImageResponse>

    @retrofit2.http.POST("users/me/avatar")
    @retrofit2.http.Multipart
    suspend fun updateAvatar1Step(@retrofit2.http.Part image: okhttp3.MultipartBody.Part): Response<ProfileResponse>
}

