package site.smartlearnvn.client.domain.repository

import kotlinx.coroutines.flow.Flow
import site.smartlearnvn.client.domain.model.User

interface AuthRepository {
    suspend fun login(email: String, password: String): Result<User>
    suspend fun register(name: String, email: String, password: String): Result<User>
    suspend fun getCurrentUser(): Result<User>
    suspend fun logout()
    fun isUserLoggedIn(): Flow<Boolean>
}
