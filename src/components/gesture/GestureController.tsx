import { useEffect, useRef } from 'react';
import { GestureRecognizer, FilesetResolver, DrawingUtils } from '@mediapipe/tasks-vision';
import { GestureStatusInfo, TreeState } from '../../types';

interface GestureControllerProps {
  enabled: boolean;
  showPreview: boolean;
  onTreeState: (state: TreeState) => void;
  onNextTheme: () => void;
  onToggleSnow: () => void;
  onLaunchFirework: () => void;
  onMove: (vx: number, vy: number) => void;
  onStatusChange: (status: GestureStatusInfo) => void;
}

export function GestureController({
  enabled,
  showPreview,
  onTreeState,
  onNextTheme,
  onToggleSnow,
  onLaunchFirework,
  onMove,
  onStatusChange,
}: GestureControllerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const showPreviewRef = useRef(showPreview);
  showPreviewRef.current = showPreview;

  // Cooldown refs so single-shot gestures don't fire repeatedly every frame
  const cooldownRef = useRef({
    theme: 0,
    snow: 0,
    firework: 0,
  });

  const callbacksRef = useRef({
    onTreeState,
    onNextTheme,
    onToggleSnow,
    onLaunchFirework,
    onMove,
    onStatusChange,
  });
  callbacksRef.current = {
    onTreeState,
    onNextTheme,
    onToggleSnow,
    onLaunchFirework,
    onMove,
    onStatusChange,
  };

  useEffect(() => {
    if (!enabled) {
      callbacksRef.current.onMove(0, 0);
      callbacksRef.current.onStatusChange({
        enabled: false,
        state: 'IDLE',
        message: '手势未开启',
        detectedGesture: null,
      });
      return;
    }

    let cancelled = false;
    let rafId = 0;
    let recognizer: GestureRecognizer | null = null;
    let mediaStream: MediaStream | null = null;

    const cleanup = () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (recognizer) {
        try {
          recognizer.close();
        } catch {
          // ignore
        }
        recognizer = null;
      }
      if (mediaStream) {
        mediaStream.getTracks().forEach((t) => t.stop());
        mediaStream = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      callbacksRef.current.onMove(0, 0);
    };

    const init = async () => {
      callbacksRef.current.onStatusChange({
        enabled: true,
        state: 'LOADING',
        message: '正在加载 AI 手势模型...',
        detectedGesture: null,
      });

      try {
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm'
        );
        if (cancelled) return;

        recognizer = await GestureRecognizer.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task',
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numHands: 1,
        });
        if (cancelled) {
          recognizer.close();
          return;
        }

        callbacksRef.current.onStatusChange({
          enabled: true,
          state: 'LOADING',
          message: '正在请求摄像头权限...',
          detectedGesture: null,
        });

        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('当前浏览器不支持摄像头访问（请使用 HTTPS 或 localhost）');
        }

        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { width: 480, height: 360, facingMode: 'user' },
          audio: false,
        });
        if (cancelled) {
          cleanup();
          return;
        }

        const video = videoRef.current;
        if (!video) return;
        video.srcObject = mediaStream;
        await video.play();

        callbacksRef.current.onStatusChange({
          enabled: true,
          state: 'ACTIVE',
          message: '手势识别已就绪',
          detectedGesture: null,
        });

        let lastVideoTime = -1;
        const predict = () => {
          if (cancelled || !recognizer || !videoRef.current) return;
          const v = videoRef.current;
          if (v.readyState >= 2 && v.videoWidth > 0 && v.currentTime !== lastVideoTime) {
            lastVideoTime = v.currentTime;
            const now = performance.now();
            const results = recognizer.recognizeForVideo(v, now);

            // Optional skeleton preview drawing
            const canvas = canvasRef.current;
            if (canvas) {
              const ctx = canvas.getContext('2d');
              if (ctx && showPreviewRef.current) {
                if (canvas.width !== v.videoWidth || canvas.height !== v.videoHeight) {
                  canvas.width = v.videoWidth;
                  canvas.height = v.videoHeight;
                }
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                if (results.landmarks?.length) {
                  const drawer = new DrawingUtils(ctx);
                  for (const lm of results.landmarks) {
                    drawer.drawConnectors(lm, GestureRecognizer.HAND_CONNECTIONS, {
                      color: '#ffd56b',
                      lineWidth: 2,
                    });
                    drawer.drawLandmarks(lm, {
                      color: '#ff595e',
                      lineWidth: 1,
                      radius: 3,
                    });
                  }
                }
              } else if (ctx) {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
              }
            }

            if (results.landmarks && results.landmarks.length > 0) {
              const lm = results.landmarks[0];
              const palm = lm[9];

              // Smooth 2D hand position -> camera orbit velocity
              const dx = 0.5 - palm.x;
              const dy = palm.y - 0.5;
              const vx = Math.abs(dx) > 0.08 ? dx * 2.2 : 0;
              const vy = Math.abs(dy) > 0.12 ? dy * 1.4 : 0;
              callbacksRef.current.onMove(vx, vy);

              // Check built-in gesture label + landmark finger counting for 3-finger fireworks
              const topGesture = results.gestures?.[0]?.[0];
              const gName = topGesture && topGesture.score > 0.48 ? topGesture.categoryName : '';

              const indexUp = lm[8].y < lm[6].y - 0.03;
              const middleUp = lm[12].y < lm[10].y - 0.03;
              const ringUp = lm[16].y < lm[14].y - 0.03;
              const pinkyUp = lm[20].y < lm[18].y - 0.02;
              const isThreeFingers = indexUp && middleUp && ringUp && !pinkyUp;

              let label: string | null = null;
              if (gName === 'Closed_Fist') {
                callbacksRef.current.onTreeState('FORMED');
                label = '✊ 聚合圣诞树';
              } else if (gName === 'Open_Palm') {
                callbacksRef.current.onTreeState('CHAOS');
                label = '🖐️ 星尘散开';
              } else if (gName === 'Pointing_Up') {
                label = '☝️ 切换主题';
                if (now - cooldownRef.current.theme > 1400) {
                  cooldownRef.current.theme = now;
                  callbacksRef.current.onNextTheme();
                }
              } else if (gName === 'Victory') {
                label = '✌️ 飘雪开关';
                if (now - cooldownRef.current.snow > 1400) {
                  cooldownRef.current.snow = now;
                  callbacksRef.current.onToggleSnow();
                }
              } else if (isThreeFingers || gName === 'ILoveYou') {
                label = '🤟 绽放烟花';
                if (now - cooldownRef.current.firework > 1100) {
                  cooldownRef.current.firework = now;
                  callbacksRef.current.onLaunchFirework();
                }
              }

              callbacksRef.current.onStatusChange({
                enabled: true,
                state: 'ACTIVE',
                message: label || '手势追踪中',
                detectedGesture: label,
              });
            } else {
              callbacksRef.current.onMove(0, 0);
              callbacksRef.current.onStatusChange({
                enabled: true,
                state: 'ACTIVE',
                message: '请将手置于镜头前',
                detectedGesture: null,
              });
            }
          }
          rafId = requestAnimationFrame(predict);
        };

        rafId = requestAnimationFrame(predict);
      } catch (err) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : '手势识别初始化失败';
        callbacksRef.current.onStatusChange({
          enabled: true,
          state: 'ERROR',
          message: msg,
          detectedGesture: null,
        });
      }
    };

    init();
    return cleanup;
  }, [enabled]);

  return (
    <div
      className={`fixed top-20 right-4 z-30 transition-all duration-300 pointer-events-none ${
        enabled && showPreview
          ? 'opacity-100 scale-100'
          : 'opacity-0 scale-95 w-px h-px overflow-hidden'
      }`}
    >
      <div className="relative w-52 h-36 rounded-2xl overflow-hidden border border-amber-300/35 bg-black/75 backdrop-blur-md shadow-2xl">
        <video
          ref={videoRef}
          className="w-full h-full object-cover opacity-80 -scale-x-100"
          playsInline
          muted
          autoPlay
        />
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full object-cover -scale-x-100"
        />
        <div className="absolute bottom-1.5 left-2 right-2 flex items-center justify-between text-[10px] text-amber-200/90 font-medium drop-shadow">
          <span>AI 手势镜头</span>
          <span>✊聚 🖐️散 ☝️色 ✌️雪 🤟花</span>
        </div>
      </div>
    </div>
  );
}
