package site.smartlearnvn.client.presentation.profile

import androidx.compose.runtime.State
import androidx.compose.runtime.mutableStateOf
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.async
import kotlinx.coroutines.launch
import site.smartlearnvn.client.data.model.UserProfile
import site.smartlearnvn.client.data.model.UserStatistics
import site.smartlearnvn.client.domain.repository.ProfileRepository
import javax.inject.Inject

import okhttp3.MediaType.Companion.toMediaTypeOrNull

@HiltViewModel
class ProfileViewModel @Inject constructor(
    private val profileRepository: ProfileRepository
) : ViewModel() {

    private val _state = mutableStateOf(ProfileState())
    val state: State<ProfileState> = _state

    init {
        loadProfileData()
    }

    fun loadProfileData() {
        viewModelScope.launch {
            _state.value = _state.value.copy(isLoading = true, error = null)
            
            // Fetch both in parallel
            val profileDeferred = async { profileRepository.getProfile() }
            val statsDeferred = async { profileRepository.getStatistics() }
            
            val profileResult = profileDeferred.await()
            val statsResult = statsDeferred.await()
            
            if (profileResult.isSuccess) {
                _state.value = _state.value.copy(
                    profile = profileResult.getOrNull()
                )
            }
            
            if (statsResult.isSuccess) {
                _state.value = _state.value.copy(
                    statistics = statsResult.getOrNull()
                )
            }
            
            val hasError = profileResult.isFailure && statsResult.isFailure
            _state.value = _state.value.copy(
                isLoading = false,
                error = if (hasError) profileResult.exceptionOrNull()?.message else null
            )
        }
    }
    
    // Format learning time
    fun formatLearningTime(minutes: Int): String {
        return if (minutes < 60) {
            "$minutes phút"
        } else {
            val hours = minutes / 60
            val mins = minutes % 60
            if (mins > 0) "$hours giờ $mins phút" else "$hours giờ"
        }
    }
    
    // Calculate percentage
    fun calculatePercentage(current: Int, total: Int): Float {
        return if (total > 0) (current.toFloat() / total.toFloat()) else 0f
    }
    
    // Get level display text
    fun getLevelDisplay(level: String?): String {
        return when (level?.lowercase()) {
            "beginner" -> "🌱 Người mới"
            "intermediate" -> "🌿 Trung cấp"
            "advanced" -> "🌳 Nâng cao"
            else -> "🌱 Người mới"
        }
    }

    fun uploadAvatar(uri: android.net.Uri, context: android.content.Context) {
        viewModelScope.launch {
            _state.value = _state.value.copy(isLoading = true, error = null)
            try {
                // Read from Uri and write to a temporary file
                val inputStream = context.contentResolver.openInputStream(uri)
                val file = java.io.File(context.cacheDir, "avatar_${System.currentTimeMillis()}.jpg")
                val outputStream = java.io.FileOutputStream(file)
                inputStream?.copyTo(outputStream)
                inputStream?.close()
                outputStream.close()

                val requestFile = okhttp3.RequestBody.create("image/*".toMediaTypeOrNull(), file)
                val body = okhttp3.MultipartBody.Part.createFormData("image", file.name, requestFile)

                val updateResult = profileRepository.updateAvatar1Step(body)
                updateResult.onSuccess { updatedProfile ->
                    _state.value = _state.value.copy(
                        profile = updatedProfile,
                        isLoading = false
                    )
                }.onFailure { error ->
                    _state.value = _state.value.copy(isLoading = false, error = error.message)
                }
            } catch (e: Exception) {
                _state.value = _state.value.copy(isLoading = false, error = e.message)
            }
        }
    }
}

data class ProfileState(
    val profile: UserProfile? = null,
    val statistics: UserStatistics? = null,
    val isLoading: Boolean = false,
    val error: String? = null
)
