package site.smartlearnvn.client.data.api

import retrofit2.Response
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST
import site.smartlearnvn.client.data.model.ApiResponse
import site.smartlearnvn.client.data.model.AuthData
import site.smartlearnvn.client.data.model.LoginRequest
import site.smartlearnvn.client.data.model.UserDto

interface AuthApi {
    @POST("auth/login")
    suspend fun login(@Body request: LoginRequest): Response<ApiResponse<AuthData>>

    @GET("users/me")
    suspend fun getCurrentUser(): Response<ApiResponse<UserDto>>

    @POST("auth/register")
    suspend fun register(@Body request: site.smartlearnvn.client.data.model.RegisterRequest): Response<ApiResponse<AuthData>>
}
