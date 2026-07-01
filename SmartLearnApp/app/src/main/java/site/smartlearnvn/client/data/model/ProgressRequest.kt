package site.smartlearnvn.client.data.model

import com.google.gson.annotations.SerializedName

data class ProgressRequest(
    @SerializedName("watchProgress") val watchProgress: Int
)
