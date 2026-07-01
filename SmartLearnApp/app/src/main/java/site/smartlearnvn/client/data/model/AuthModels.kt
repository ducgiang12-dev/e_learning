package site.smartlearnvn.client.data.model

import com.google.gson.annotations.SerializedName

data class ApiResponse<T>(
    @SerializedName("success") val success: Boolean,
    @SerializedName("data") val data: T?,
    @SerializedName("message") val message: String? = null
)

// Error response from API
data class ErrorResponse(
    @SerializedName("success") val success: Boolean = false,
    @SerializedName("error") val error: ErrorDetail? = null,
    @SerializedName("message") val message: String? = null
)

data class ErrorDetail(
    @SerializedName("message") val message: String?
)

data class LoginRequest(
    @SerializedName("email") val email: String,
    @SerializedName("password") val password: String
)

data class RegisterRequest(
    @SerializedName("username") val username: String,
    @SerializedName("email") val email: String,
    @SerializedName("password") val password: String,
    @SerializedName("full_name") val fullName: String
)

data class AuthData(
    @SerializedName("user") val user: UserDto,
    @SerializedName("token") val token: String
)

data class UserDto(
    @SerializedName("user_id") val userId: String,
    @SerializedName("username") val username: String,
    @SerializedName("email") val email: String,
    @SerializedName("full_name") val fullName: String?,
    @SerializedName("role") val role: String?,
    @SerializedName("avatar_url") val avatarUrl: String?
)

