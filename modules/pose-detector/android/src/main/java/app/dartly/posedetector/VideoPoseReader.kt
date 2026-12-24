package app.dartly.posedetector

import android.content.Context
import android.media.Image
import android.media.MediaCodec
import android.media.MediaCodecInfo
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaMetadataRetriever
import android.net.Uri
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.pose.PoseDetection
import com.google.mlkit.vision.pose.PoseDetector
import com.google.mlkit.vision.pose.PoseLandmark
import com.google.mlkit.vision.pose.accurate.AccuratePoseDetectorOptions
import kotlin.coroutines.coroutineContext
import kotlinx.coroutines.ensureActive

/** Runs body pose detection on the frames of a local video, in order. */
internal class VideoPoseReader(
  private val context: Context,
  private val uri: Uri,
  private val options: DetectionOptions
) {
  /** One row per frame: [t, x0, y0, confidence0, x1, y1, confidence1, ...] */
  class Result(val width: Int, val height: Int, val frames: List<List<Double>>)

  private val landmarkIds = options.joints.map { LANDMARKS[it] }

  suspend fun read(onProgress: (Double) -> Unit): Result {
    val extractor = MediaExtractor()
    val detector = PoseDetection.getClient(
      AccuratePoseDetectorOptions.Builder()
        .setDetectorMode(AccuratePoseDetectorOptions.STREAM_MODE)
        .build()
    )
    try {
      extractor.setDataSource(context, uri, null)
      val trackIndex = (0 until extractor.trackCount).firstOrNull {
        extractor.getTrackFormat(it).getString(MediaFormat.KEY_MIME)?.startsWith("video/") == true
      } ?: throw NoVideoTrackException()
      extractor.selectTrack(trackIndex)
      val format = extractor.getTrackFormat(trackIndex)
      return decode(extractor, format, detector, onProgress)
    } catch (e: IllegalStateException) {
      // MediaCodec reports unsupported or corrupt streams this way.
      throw VideoDecodingException(e)
    } catch (e: java.io.IOException) {
      throw VideoDecodingException(e)
    } finally {
      detector.close()
      extractor.release()
    }
  }

  private suspend fun decode(
    extractor: MediaExtractor,
    format: MediaFormat,
    detector: PoseDetector,
    onProgress: (Double) -> Unit
  ): Result {
    val rotation = format.intOrNull(MediaFormat.KEY_ROTATION) ?: 0
    val rotated = rotation == 90 || rotation == 270
    val rawWidth = format.getInteger(MediaFormat.KEY_WIDTH)
    val rawHeight = format.getInteger(MediaFormat.KEY_HEIGHT)
    val durationMs = if (format.containsKey(MediaFormat.KEY_DURATION)) {
      format.getLong(MediaFormat.KEY_DURATION) / 1000.0
    } else {
      options.maxDurationMs
    }
    val timeScale = realTimeScale(format, durationMs)
    val totalMs = minOf(durationMs * timeScale, options.maxDurationMs)
    // One millisecond of tolerance: frame timestamps are never perfectly regular.
    val minInterval = 1000 / options.maxFps - 1

    format.setInteger(
      MediaFormat.KEY_COLOR_FORMAT,
      MediaCodecInfo.CodecCapabilities.COLOR_FormatYUV420Flexible
    )
    val codec = MediaCodec.createDecoderByType(format.getString(MediaFormat.KEY_MIME)!!)
    val frames = mutableListOf<List<Double>>()
    var lastTime = Double.NEGATIVE_INFINITY
    var lastProgress = 0.0

    try {
      codec.configure(format, null, null, 0)
      codec.start()
      val info = MediaCodec.BufferInfo()
      var inputDone = false
      var outputDone = false

      while (!outputDone) {
        coroutineContext.ensureActive()

        if (!inputDone) {
          val index = codec.dequeueInputBuffer(TIMEOUT_US)
          if (index >= 0) {
            val size = extractor.readSampleData(codec.getInputBuffer(index)!!, 0)
            if (size < 0) {
              codec.queueInputBuffer(index, 0, 0, 0, MediaCodec.BUFFER_FLAG_END_OF_STREAM)
              inputDone = true
            } else {
              codec.queueInputBuffer(index, 0, size, extractor.sampleTime, 0)
              extractor.advance()
            }
          }
        }

        val index = codec.dequeueOutputBuffer(info, TIMEOUT_US)
        if (index < 0) continue
        val time = info.presentationTimeUs / 1000.0 * timeScale
        if (info.size > 0 && time <= options.maxDurationMs && time - lastTime >= minInterval) {
          codec.getOutputImage(index)?.use { image ->
            frames.add(listOf(time) + detect(detector, image, rotation))
            lastTime = time
          }
          val progress = minOf(1.0, time / totalMs)
          if (progress - lastProgress >= 0.02) {
            lastProgress = progress
            onProgress(progress)
          }
        }
        codec.releaseOutputBuffer(index, false)
        outputDone = info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0 ||
          time > options.maxDurationMs
      }
      codec.stop()
    } finally {
      codec.release()
    }

    return Result(
      width = if (rotated) rawHeight else rawWidth,
      height = if (rotated) rawWidth else rawHeight,
      frames = frames
    )
  }

  private fun detect(detector: PoseDetector, image: Image, rotation: Int): List<Double> {
    val pose = Tasks.await(detector.process(InputImage.fromMediaImage(image, rotation)))
    return landmarkIds.flatMap { id ->
      val landmark = id?.let(pose::getPoseLandmark)
      if (landmark == null) {
        listOf(0.0, 0.0, 0.0)
      } else {
        listOf(
          landmark.position.x.toDouble(),
          landmark.position.y.toDouble(),
          landmark.inFrameLikelihood.toDouble()
        )
      }
    }
  }

  /**
   * Many Android phones store slow motion already stretched: 240 fps captured, played at 30 fps.
   * Returns the factor that turns file time back into real time.
   */
  private fun realTimeScale(format: MediaFormat, durationMs: Double): Double {
    val retriever = MediaMetadataRetriever()
    try {
      retriever.setDataSource(context, uri)
      val captureFps = retriever
        .extractMetadata(MediaMetadataRetriever.METADATA_KEY_CAPTURE_FRAMERATE)
        ?.toDoubleOrNull() ?: return 1.0
      val playbackFps = format.intOrNull(MediaFormat.KEY_FRAME_RATE)?.toDouble() ?: return 1.0
      if (durationMs <= 0 || playbackFps <= 0) return 1.0
      return if (captureFps > playbackFps * 1.5) playbackFps / captureFps else 1.0
    } finally {
      retriever.release()
    }
  }

  private fun MediaFormat.intOrNull(key: String): Int? =
    if (containsKey(key)) getInteger(key) else null

  private companion object {
    const val TIMEOUT_US = 10_000L

    val LANDMARKS = mapOf(
      "nose" to PoseLandmark.NOSE,
      "leftShoulder" to PoseLandmark.LEFT_SHOULDER,
      "rightShoulder" to PoseLandmark.RIGHT_SHOULDER,
      "leftElbow" to PoseLandmark.LEFT_ELBOW,
      "rightElbow" to PoseLandmark.RIGHT_ELBOW,
      "leftWrist" to PoseLandmark.LEFT_WRIST,
      "rightWrist" to PoseLandmark.RIGHT_WRIST,
      "leftHip" to PoseLandmark.LEFT_HIP,
      "rightHip" to PoseLandmark.RIGHT_HIP,
      "leftKnee" to PoseLandmark.LEFT_KNEE,
      "rightKnee" to PoseLandmark.RIGHT_KNEE,
      "leftAnkle" to PoseLandmark.LEFT_ANKLE,
      "rightAnkle" to PoseLandmark.RIGHT_ANKLE
    )
  }
}
