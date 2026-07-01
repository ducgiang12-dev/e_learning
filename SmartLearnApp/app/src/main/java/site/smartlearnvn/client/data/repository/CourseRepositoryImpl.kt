package site.smartlearnvn.client.data.repository

import android.util.Log
import com.google.gson.Gson
import site.smartlearnvn.client.data.api.CourseApi
import site.smartlearnvn.client.data.model.ErrorResponse
import site.smartlearnvn.client.domain.model.Course
import site.smartlearnvn.client.domain.repository.CourseRepository
import javax.inject.Inject

class CourseRepositoryImpl @Inject constructor(
    private val courseApi: CourseApi
) : CourseRepository {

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

    override suspend fun getCourses(page: Int, limit: Int): Result<List<Course>> {
        return try {
            val response = courseApi.getCourses(page, limit)
            if (response.isSuccessful && response.body()?.success == true) {
                val data = response.body()?.data
                val courses = data?.map { dto ->
                    Course(
                        courseId = dto.courseId,
                        title = dto.courseName,
                        description = dto.description ?: "",
                        difficulty = dto.difficultyLevel,
                        thumbnailUrl = dto.thumbnailUrl,
                        isEnrolled = dto.isEnrolled ?: false
                    )
                } ?: emptyList()
                Result.success(courses)
            } else {
                Result.failure(Exception(response.message()))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    override suspend fun getCourseDetail(courseId: String): Result<site.smartlearnvn.client.domain.model.CourseDetail> {
        return try {
            val response = courseApi.getCourseDetail(courseId)
            // Fetch lessons separately
            val lessonsResponse = courseApi.getCourseLessons(courseId)
            val lessonsList = if (lessonsResponse.isSuccessful && lessonsResponse.body()?.success == true) {
                lessonsResponse.body()?.data ?: emptyList()
            } else {
                emptyList()
            }

            if (response.isSuccessful && response.body()?.success == true) {
                val dto = response.body()?.data
                dto?.let {
                    // Use lessons from separate API if available, otherwise use from dto
                    val finalLessons = if (lessonsList.isNotEmpty()) lessonsList else (it.lessons ?: emptyList())

                    val detail = site.smartlearnvn.client.domain.model.CourseDetail(
                        courseId = it.courseId,
                        title = it.courseName,
                        description = it.description ?: "",
                        difficulty = it.difficultyLevel,
                        thumbnailUrl = it.thumbnailUrl,
                        isEnrolled = it.isEnrolled,
                        lessons = finalLessons.map { l ->
                            site.smartlearnvn.client.domain.model.Lesson(
                                lessonId = l.lessonId,
                                title = l.title,
                                isPreview = l.isPreview,
                                durationSeconds = l.videoDuration,
                                orderIndex = l.orderIndex
                            )
                        }
                    )
                    Result.success(detail)
                } ?: Result.failure(Exception("No data"))
            } else {
                Result.failure(Exception(response.message()))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    override suspend fun enrollCourse(courseId: String): Result<Boolean> {
        return try {
            Log.d("CourseRepo", "Enrolling course: $courseId")
            val response = courseApi.enrollCourse(courseId)
            Log.d("CourseRepo", "Enroll response code: ${response.code()}")
            
            if (response.isSuccessful && response.body()?.success == true) {
                Log.d("CourseRepo", "Enroll success")
                Result.success(true)
            } else {
                val errorBody = response.errorBody()?.string()
                Log.e("CourseRepo", "Enroll failed: code=${response.code()}, error=$errorBody")
                val errorMessage = parseError(errorBody)
                Result.failure(Exception(errorMessage))
            }
        } catch (e: Exception) {
            Log.e("CourseRepo", "Enroll exception", e)
            Result.failure(e)
        }
    }

    override suspend fun getLessonDetail(courseId: String, lessonId: String): Result<site.smartlearnvn.client.domain.model.LessonDetail> {
        return try {
            val response = courseApi.getLessonDetail(courseId, lessonId)
            if (response.isSuccessful && response.body()?.success == true) {
                val dto = response.body()?.data
                dto?.let {
                    val detail = site.smartlearnvn.client.domain.model.LessonDetail(
                        lessonId = it.lessonId,
                        title = it.title,
                        content = it.content ?: "",
                        videoUrl = it.videoUrl,
                        videoProvider = it.videoProvider ?: "youtube",
                        isWatched = it.isWatched
                    )
                    Result.success(detail)
                } ?: Result.failure(Exception("No data"))
            } else {
                Result.failure(Exception(response.message()))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    override suspend fun updateLessonProgress(courseId: String, lessonId: String, progress: Int): Result<Boolean> {
        return try {
            val request = site.smartlearnvn.client.data.model.ProgressRequest(progress)
            val response = courseApi.updateProgress(courseId, lessonId, request)
            if (response.isSuccessful) {
                Result.success(true)
            } else {
                Result.failure(Exception(response.message()))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    override suspend fun submitCode(exerciseId: String, sourceCode: String, languageId: Int): Result<site.smartlearnvn.client.data.model.SubmissionResponse> {
        return try {
            val request = site.smartlearnvn.client.data.model.SubmissionRequest(exerciseId, sourceCode, languageId)
            val response = courseApi.submitCode(request)
            if (response.isSuccessful && response.body()?.success == true) {
                val data = response.body()?.data
                if (data != null) Result.success(data) else Result.failure(Exception("No data"))
            } else {
                Result.failure(Exception(response.message()))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    override suspend fun getExercises(lessonId: String): Result<List<site.smartlearnvn.client.data.model.ExerciseDto>> {
        return try {
            val response = courseApi.getExercises(lessonId)
            if (response.isSuccessful) {
                Result.success(response.body()?.data ?: emptyList())
            } else {
                Result.failure(Exception("Failed to get exercises: ${response.code()}"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    override suspend fun getAllExercises(
        courseId: String?,
        difficulty: String?,
        status: String?
    ): Result<List<site.smartlearnvn.client.data.model.ExerciseDto>> {
        return try {
            val response = courseApi.getAllExercises(courseId, difficulty, status)
            if (response.isSuccessful && response.body()?.success == true) {
                Result.success(response.body()?.data ?: emptyList())
            } else {
                Result.failure(Exception(response.message()))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    override suspend fun getExerciseDetail(exerciseId: String): Result<site.smartlearnvn.client.data.model.ExerciseDetail> {
        return try {
            val response = courseApi.getExerciseDetail(exerciseId)
            if (response.isSuccessful && response.body()?.success == true) {
                val data = response.body()?.data
                if (data != null) Result.success(data) else Result.failure(Exception("No data"))
            } else {
                Result.failure(Exception(response.message()))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    override suspend fun getLessonsProgress(courseId: String): Result<Map<String, site.smartlearnvn.client.data.model.LessonProgressItem>> {
        return try {
            val response = courseApi.getLessonsProgress(courseId)
            if (response.isSuccessful && response.body()?.success == true) {
                Result.success(response.body()?.data ?: emptyMap())
            } else {
                Result.failure(Exception(response.message()))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    override suspend fun getLanguages(): Result<List<site.smartlearnvn.client.data.model.ProgrammingLanguage>> {
        return try {
            val response = courseApi.getLanguages()
            if (response.isSuccessful && response.body()?.success == true) {
                Result.success(response.body()?.data ?: emptyList())
            } else {
                Result.failure(Exception(response.message()))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    override suspend fun getSubmissions(exerciseId: String): Result<List<site.smartlearnvn.client.data.model.Submission>> {
        return try {
            val response = courseApi.getSubmissions(exerciseId)
            if (response.isSuccessful && response.body()?.success == true) {
                Result.success(response.body()?.data ?: emptyList())
            } else {
                Result.failure(Exception(response.message()))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    override suspend fun getSubmissionHistory(): Result<List<site.smartlearnvn.client.data.model.SubmissionHistoryItem>> {
        return try {
            val response = courseApi.getSubmissionHistory()
            if (response.isSuccessful) {
                val body = response.body()
                if (body?.success == true) {
                    Result.success(body.data ?: emptyList())
                } else {
                    Result.failure(Exception(body?.message ?: "Unknown error from server"))
                }
            } else {
                val errorBody = response.errorBody()?.string()
                val errorMessage = parseError(errorBody)
                Result.failure(Exception(errorMessage))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    override suspend fun submitExerciseCode(
        exerciseId: String,
        sourceCode: String,
        language: String
    ): Result<site.smartlearnvn.client.data.model.Submission> {
        return try {
            val request = site.smartlearnvn.client.data.model.SubmitCodeRequest(sourceCode, language)
            val response = courseApi.submitExerciseCode(exerciseId, request)
            if (response.isSuccessful && response.body()?.success == true) {
                val data = response.body()?.data
                if (data != null) Result.success(data) else Result.failure(Exception("No data"))
            } else {
                Result.failure(Exception(response.message()))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
}

