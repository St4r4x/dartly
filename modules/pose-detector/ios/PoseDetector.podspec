Pod::Spec.new do |s|
  s.name           = 'PoseDetector'
  s.version        = '1.0.0'
  s.summary        = 'On-device body pose detection for recorded videos'
  s.description    = 'Runs Apple Vision body pose detection on every frame of a local video.'
  s.author         = 'Dartly'
  s.homepage       = 'https://github.com/st4r4x/dartly'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks = 'AVFoundation', 'Vision'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
