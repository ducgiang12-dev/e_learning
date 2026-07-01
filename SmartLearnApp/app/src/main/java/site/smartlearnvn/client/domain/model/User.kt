package site.smartlearnvn.client.domain.model

data class User(
    val userId: String,
    val username: String,
    val email: String,
    val fullName: String?,
    val role: String?,
    val avatarUrl: String?
)
