package site.smartlearnvn.client.data.repository

import android.util.Log
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import com.google.gson.Gson
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import site.smartlearnvn.client.data.api.AuthApi
import site.smartlearnvn.client.data.model.ErrorResponse
import site.smartlearnvn.client.data.model.UserDto
import site.smartlearnvn.client.domain.model.User
import site.smartlearnvn.client.domain.repository.AuthRepository
import javax.inject.Inject

class AuthRepositoryImpl @Inject constructor(
    private val authApi: AuthApi,
    private val dataStore: DataStore<Preferences>
) : AuthRepository {

    private val TOKEN_KEY = stringPreferencesKey("auth_token")
    private val gson = Gson()

    private fun parseError(errorBody: String?): String {
        if (errorBody.isNullOrEmpty()) return "Unknown error"
        return try {
            val errorResponse = gson.fromJson(errorBody, ErrorResponse::class.java)
            errorResponse.error?.message ?: errorResponse.message ?: "Unknown error"
        } catch (e: Exception) {
            errorBody
        }
    }

    override suspend fun login(email: String, password: String): Result<User> {
        return try {
            val request = site.smartlearnvn.client.data.model.LoginRequest(email, password)
            Log.d("AuthRepo", "Login request: email=$email")
            val response = authApi.login(request)
            Log.d("AuthRepo", "Login response code: ${response.code()}")
            
            if (response.isSuccessful && response.body()?.success == true) {
                val data = response.body()?.data
                data?.let {
                    saveToken(it.token)
                    Log.d("AuthRepo", "Login success, token saved")
                    Result.success(it.user.toDomain())
                } ?: Result.failure(Exception("No data received"))
            } else {
                val errorBody = response.errorBody()?.string()
                Log.e("AuthRepo", "Login failed: code=${response.code()}, error=$errorBody")
                val errorMessage = parseError(errorBody)
                Result.failure(Exception(errorMessage))
            }
        } catch (e: Exception) {
            Log.e("AuthRepo", "Login exception", e)
            Result.failure(e)
        }
    }

    override suspend fun register(name: String, email: String, password: String): Result<User> {
        return try {
            // Username must be at least 3 characters
            var username = email.substringBefore("@")
            if (username.length < 3) {
                username = username.padEnd(3, (('0'..'9').random()))
            }
            val request = site.smartlearnvn.client.data.model.RegisterRequest(username, email, password, name)
            Log.d("AuthRepo", "Register request: username=$username, email=$email, fullName=$name")
            val response = authApi.register(request)
            Log.d("AuthRepo", "Register response code: ${response.code()}")
            
            if (response.isSuccessful && response.body()?.success == true) {
                val data = response.body()?.data
                data?.let {
                    saveToken(it.token)
                    Log.d("AuthRepo", "Register success, token saved")
                    Result.success(it.user.toDomain())
                } ?: Result.failure(Exception("No data received"))
            } else {
                val errorBody = response.errorBody()?.string()
                Log.e("AuthRepo", "Register failed: code=${response.code()}, error=$errorBody")
                val errorMessage = parseError(errorBody)
                Result.failure(Exception(errorMessage))
            }
        } catch (e: Exception) {
            Log.e("AuthRepo", "Register exception", e)
            Result.failure(e)
        }
    }

    override suspend fun getCurrentUser(): Result<User> {
        return try {
            val response = authApi.getCurrentUser()
            if (response.isSuccessful && response.body()?.success == true) {
                val data = response.body()?.data
                data?.let {
                    Result.success(it.toDomain())
                } ?: Result.failure(Exception("No user data"))
            } else {
                Result.failure(Exception(response.message()))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    override suspend fun logout() {
        dataStore.edit { preferences ->
            preferences.remove(TOKEN_KEY)
        }
    }

    override fun isUserLoggedIn(): Flow<Boolean> {
        return dataStore.data.map { preferences ->
            !preferences[TOKEN_KEY].isNullOrEmpty()
        }
    }

    private suspend fun saveToken(token: String) {
        dataStore.edit { preferences ->
            preferences[TOKEN_KEY] = token
        }
    }

    private fun UserDto.toDomain(): User {
        return User(
            userId = userId,
            username = username,
            email = email,
            fullName = fullName,
            role = role,
            avatarUrl = avatarUrl
        )
    }
}
