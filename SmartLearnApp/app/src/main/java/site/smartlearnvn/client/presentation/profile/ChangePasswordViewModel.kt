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
import site.smartlearnvn.client.domain.repository.ProfileRepository
import javax.inject.Inject

sealed class ChangePasswordState {
    object Ready : ChangePasswordState()
    object Loading : ChangePasswordState()
    data class Success(val message: String) : ChangePasswordState()
    data class Error(val message: String) : ChangePasswordState()
}

@HiltViewModel
class ChangePasswordViewModel @Inject constructor(
    private val profileRepository: ProfileRepository
) : ViewModel() {

    private val _uiState = MutableStateFlow<ChangePasswordState>(ChangePasswordState.Ready)
    val uiState: StateFlow<ChangePasswordState> = _uiState.asStateFlow()

    var currentPassword by mutableStateOf("")
    var newPassword by mutableStateOf("")
    var confirmPassword by mutableStateOf("")

    // Validation errors
    var currentPasswordError by mutableStateOf<String?>(null)
    var newPasswordError by mutableStateOf<String?>(null)
    var confirmPasswordError by mutableStateOf<String?>(null)

    fun changePassword() {
        // Reset errors
        currentPasswordError = null
        newPasswordError = null
        confirmPasswordError = null

        // Validate
        var isValid = true

        if (currentPassword.isBlank()) {
            currentPasswordError = "Vui lòng nhập mật khẩu hiện tại"
            isValid = false
        }

        if (newPassword.length < 6) {
            newPasswordError = "Mật khẩu mới phải có ít nhất 6 ký tự"
            isValid = false
        }

        if (newPassword != confirmPassword) {
            confirmPasswordError = "Mật khẩu xác nhận không khớp"
            isValid = false
        }

        if (currentPassword == newPassword && currentPassword.isNotBlank()) {
            newPasswordError = "Mật khẩu mới không được trùng với mật khẩu hiện tại"
            isValid = false
        }

        if (!isValid) return

        viewModelScope.launch {
            _uiState.value = ChangePasswordState.Loading

            profileRepository.changePassword(currentPassword, newPassword)
                .onSuccess { message ->
                    // Clear form
                    currentPassword = ""
                    newPassword = ""
                    confirmPassword = ""
                    _uiState.value = ChangePasswordState.Success(message)
                }
                .onFailure { error ->
                    _uiState.value = ChangePasswordState.Error(
                        error.message ?: "Đổi mật khẩu thất bại"
                    )
                }
        }
    }

    fun resetState() {
        _uiState.value = ChangePasswordState.Ready
    }
}
