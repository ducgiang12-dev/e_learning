package site.smartlearnvn.client.presentation.register

import androidx.compose.runtime.State
import androidx.compose.runtime.mutableStateOf
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.launch
import site.smartlearnvn.client.domain.repository.AuthRepository
import javax.inject.Inject

@HiltViewModel
class RegisterViewModel @Inject constructor(
    private val repository: AuthRepository
) : ViewModel() {

    private val _state = mutableStateOf(RegisterState())
    val state: State<RegisterState> = _state

    fun onEvent(event: RegisterEvent) {
        when (event) {
            is RegisterEvent.NameChanged -> {
                _state.value = _state.value.copy(fullName = event.name)
            }
            is RegisterEvent.EmailChanged -> {
                _state.value = _state.value.copy(email = event.email)
            }
            is RegisterEvent.PasswordChanged -> {
                _state.value = _state.value.copy(password = event.password)
            }
            is RegisterEvent.ConfirmPasswordChanged -> {
                _state.value = _state.value.copy(confirmPassword = event.confirmPassword)
            }
            is RegisterEvent.RegisterClicked -> {
                register()
            }
        }
    }

    private fun register() {
        val email = state.value.email
        val password = state.value.password
        val name = state.value.fullName
        val confirm = state.value.confirmPassword

        if (email.isBlank() || password.isBlank() || name.isBlank()) {
            _state.value = _state.value.copy(error = "Vui lòng điền đầy đủ thông tin")
            return
        }

        if (password != confirm) {
            _state.value = _state.value.copy(error = "Mật khẩu xác nhận không khớp")
            return
        }

        _state.value = _state.value.copy(isLoading = true, error = null)

        viewModelScope.launch {
            val result = repository.register(name, email, password)
            result.onSuccess {
                _state.value = _state.value.copy(isLoading = false, isSuccess = true)
            }.onFailure { error ->
                _state.value = _state.value.copy(isLoading = false, error = error.message ?: "Đăng ký thất bại")
            }
        }
    }
}
