import AVFoundation
import ExpoModulesCore
import Vision

/// Runs body pose detection on the frames of a local video, in order.
struct VideoPoseReader {
  struct Result {
    let width: Double
    let height: Double
    /// One row per frame: [t, x0, y0, confidence0, x1, y1, confidence1, ...]
    let frames: [[Double]]
  }

  let url: URL
  let maxFps: Double
  let maxDurationMs: Double
  let joints: [String]

  func read(onProgress: (Double) -> Void) async throws -> Result {
    let asset = AVURLAsset(url: url)
    guard let track = try await asset.loadTracks(withMediaType: .video).first else {
      throw NoVideoTrackException()
    }
    let (naturalSize, transform) = try await track.load(.naturalSize, .preferredTransform)
    let duration = try await asset.load(.duration)

    let orientation = Self.orientation(of: transform)
    let isRotated = orientation == .right || orientation == .left
    let size = isRotated
      ? CGSize(width: naturalSize.height, height: naturalSize.width)
      : naturalSize

    let reader = try AVAssetReader(asset: asset)
    let output = AVAssetReaderTrackOutput(track: track, outputSettings: [
      kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_420YpCbCr8BiPlanarFullRange
    ])
    output.alwaysCopiesSampleData = false
    reader.add(output)
    let limit = CMTimeMinimum(duration, CMTime(value: Int64(maxDurationMs), timescale: 1000))
    reader.timeRange = CMTimeRange(start: .zero, duration: limit)
    guard reader.startReading() else {
      throw VideoDecodingException(reader.error?.localizedDescription ?? "unknown error")
    }

    let jointNames = joints.map { Self.visionNames[$0] }
    // One millisecond of tolerance: frame timestamps are never perfectly regular.
    let minInterval = 1000 / maxFps - 1
    let totalMs = limit.seconds * 1000
    var frames: [[Double]] = []
    var lastTime = -Double.infinity
    var lastProgress = 0.0

    while let sample = output.copyNextSampleBuffer() {
      try Task.checkCancellation()
      let time = CMSampleBufferGetPresentationTimeStamp(sample).seconds * 1000
      guard time - lastTime >= minInterval, let pixels = CMSampleBufferGetImageBuffer(sample) else {
        continue
      }
      lastTime = time
      let row = try autoreleasepool {
        try Self.detect(in: pixels, orientation: orientation, size: size, joints: jointNames)
      }
      frames.append([time] + row)

      let progress = min(1, time / totalMs)
      if progress - lastProgress >= 0.02 {
        lastProgress = progress
        onProgress(progress)
      }
    }
    if reader.status == .failed {
      throw VideoDecodingException(reader.error?.localizedDescription ?? "unknown error")
    }
    return Result(width: size.width, height: size.height, frames: frames)
  }

  private static func detect(
    in pixels: CVPixelBuffer,
    orientation: CGImagePropertyOrientation,
    size: CGSize,
    joints: [VNHumanBodyPoseObservation.JointName?]
  ) throws -> [Double] {
    let request = VNDetectHumanBodyPoseRequest()
    try VNImageRequestHandler(cvPixelBuffer: pixels, orientation: orientation).perform([request])

    // Several people may be in the frame: keep the one detected with the most confidence.
    let person = request.results?.max { $0.confidence < $1.confidence }
    let points = try person?.recognizedPoints(.all) ?? [:]
    return joints.flatMap { name -> [Double] in
      guard let name, let point = points[name], point.confidence > 0 else {
        return [0, 0, 0]
      }
      // Vision's origin is at the bottom left, the app's is at the top left.
      return [point.location.x * size.width, (1 - point.location.y) * size.height, Double(point.confidence)]
    }
  }

  private static func orientation(of transform: CGAffineTransform) -> CGImagePropertyOrientation {
    let degrees = Int((atan2(transform.b, transform.a) * 180 / .pi).rounded())
    switch degrees {
    case 90: return .right
    case -90, 270: return .left
    case 180, -180: return .down
    default: return .up
    }
  }

  private static let visionNames: [String: VNHumanBodyPoseObservation.JointName] = [
    "nose": .nose,
    "leftShoulder": .leftShoulder,
    "rightShoulder": .rightShoulder,
    "leftElbow": .leftElbow,
    "rightElbow": .rightElbow,
    "leftWrist": .leftWrist,
    "rightWrist": .rightWrist,
    "leftHip": .leftHip,
    "rightHip": .rightHip,
    "leftKnee": .leftKnee,
    "rightKnee": .rightKnee,
    "leftAnkle": .leftAnkle,
    "rightAnkle": .rightAnkle
  ]
}
