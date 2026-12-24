import ExpoModulesCore

struct DetectionOptions: Record {
  @Field var maxFps: Double = 120
  @Field var maxDurationMs: Double = 15_000
  @Field var joints: [String] = []
}

public final class PoseDetectorModule: Module {
  public func definition() -> ModuleDefinition {
    Name("PoseDetector")

    Events("onProgress")

    AsyncFunction("detectPosesAsync") { (uri: URL, options: DetectionOptions) async throws -> [String: Any] in
      let result = try await VideoPoseReader(
        url: uri,
        maxFps: options.maxFps,
        maxDurationMs: options.maxDurationMs,
        joints: options.joints
      ).read { [weak self] progress in
        self?.sendEvent("onProgress", ["progress": progress])
      }
      return [
        "width": result.width,
        "height": result.height,
        "frames": result.frames
      ]
    }
  }
}

internal final class NoVideoTrackException: Exception {
  override var reason: String {
    "The selected file has no readable video track"
  }
}

internal final class VideoDecodingException: GenericException<String> {
  override var reason: String {
    "The video could not be decoded: \(param)"
  }
}
