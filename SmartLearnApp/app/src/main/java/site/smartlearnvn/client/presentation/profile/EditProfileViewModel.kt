package site.smartlearnvn.client.presentation.profile

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import site.smartlearnvn.client.data.model.UpdateProfileRequest
import site.smartlearnvn.client.domain.repository.ProfileRepository
import javax.inject.Inject

sealed class EditProfileState {
    object Loading : EditProfileState()
    object Ready : EditProfileState()
    object Saving : EditProfileState()
    data class Success(val message: String) : EditProfileState()
    data class Error(val message: String) : EditProfileState()
}

@HiltViewModel
class EditProfileViewModel @Inject constructor(
    private val profileRepository: ProfileRepository
) : ViewModel() {

    private val _uiState = MutableStateFlow<EditProfileState>(EditProfileState.Loading)
    val uiState: StateFlow<EditProfileState> = _uiState.asStateFlow()

    // Form fields
    var fullName by mutableStateOf("")
    var phoneNumber by mutableStateOf("")
    var programmingLevel by mutableStateOf("")
    var favoriteLanguage by mutableStateOf("")
    var bio by mutableStateOf("")
    var email by mutableStateOf("")

    init {
        loadProfile()
    }

    fun loadProfile() {
        viewModelScope.launch {
            _uiState.value = EditProfileState.Loading
            profileRepository.getProfile()
                .onSuccess { profile ->
                    fullName = profile.fullName ?: ""
                    phoneNumber = ""  // API might not return this
                    programmingLevel = profile.programmingLevel ?: ""
                    favoriteLanguage = profile.favoriteLanguage ?: ""
                    bio = profile.bio ?: ""
                    email = profile.email
                    _uiState.value = EditProfileState.Ready
                }
                .onFailure { error ->
                    _uiState.value = EditProfileState.Error(error.message ?: "Lỗi tải profile")
                }
        }
    }

    fun saveProfile() {
        viewModelScope.launch {
            _uiState.value = EditProfileState.Saving

            val request = UpdateProfileRequest(
                fullName = fullName.ifBlank { null },
                phoneNumber = phoneNumber.ifBlank { null },
                programmingLevel = programmingLevel.ifBlank { null },
                favoriteLanguage = favoriteLanguage.ifBlank { null },
                bio = bio.ifBlank { null }
            )

            profileRepository.updateProfile(request)
                .onSuccess {
                    _uiState.value = EditProfileState.Success("Cập nhật thành công!")
                }
                .onFailure { error ->
                    _uiState.value = EditProfileState.Error(error.message ?: "Cập nhật thất bại")
                }
        }
    }

    fun resetState() {
        _uiState.value = EditProfileState.Ready
    }
}
