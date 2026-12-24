package app.dartly.posedetector

import android.net.Uri
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class DetectionOptions : Record {
  @Field val maxFps: Double = 120.0
  @Field val maxDurationMs: Double = 15_000.0
  @Field val joints: List<String> = emptyList()
}

class PoseDetectorModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("PoseDetector")

    Events("onProgress")

    AsyncFunction("detectPosesAsync") Coroutine { uri: Uri, options: DetectionOptions ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      withContext(Dispatchers.Default) {
        val result = VideoPoseReader(context, uri, options).read { progress ->
          sendEvent("onProgress", mapOf("progress" to progress))
        }
        mapOf(
          "width" to result.width,
          "height" to result.height,
          "frames" to result.frames
        )
      }
    }
  }
}

internal class NoVideoTrackException :
  CodedException("The selected file has no readable video track")

internal class VideoDecodingException(cause: Throwable) :
  CodedException("The video could not be decoded: ${cause.message}", cause)
